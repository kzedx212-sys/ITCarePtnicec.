import { and, desc, eq, gte, ilike, lte, or } from 'drizzle-orm';
import { db } from './index.ts';
import {
  equipment,
  locations,
  notifications,
  problemCategories,
  repairImages,
  repairRequests,
  repairUpdates,
  siteSettings,
  technicians,
  users,
} from './schema.ts';

export async function getPublicOverviewData() {
  try {
    const [allRepairs, allCategories, allLocations, allEquipment, settingsRows] =
      await Promise.all([
        db
          .select({
            id: repairRequests.id,
            ticketCode: repairRequests.ticketCode,
            equipmentType: repairRequests.equipmentType,
            equipmentCode: repairRequests.equipmentCode,
            problemTitle: repairRequests.problemTitle,
            locationText: repairRequests.locationText,
            reportedDate: repairRequests.reportedDate,
            status: repairRequests.status,
            priority: repairRequests.priority,
            createdAt: repairRequests.createdAt,
          })
          .from(repairRequests)
          .orderBy(desc(repairRequests.createdAt)),
        db
          .select()
          .from(problemCategories)
          .where(eq(problemCategories.isActive, true))
          .orderBy(problemCategories.id),
        db
          .select()
          .from(locations)
          .where(eq(locations.isActive, true))
          .orderBy(locations.id),
        db.select().from(equipment).orderBy(equipment.assetCode),
        db.select().from(siteSettings).limit(1),
      ]);

    const statusCounts = {
      total: allRepairs.length,
      PENDING: 0,
      IN_PROGRESS: 0,
      UNDER_REVIEW: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };

    for (const r of allRepairs) {
      if (r.status in statusCounts) {
        statusCounts[r.status as keyof typeof statusCounts] += 1;
      }
    }

    return {
      stats: statusCounts,
      recentRepairs: allRepairs.slice(0, 5),
      categories: allCategories,
      locations: allLocations,
      equipment: allEquipment,
      siteSettings: settingsRows[0] || null,
    };
  } catch (error) {
    console.error('Database query failed in getPublicOverviewData:', error);
    throw new Error('ไม่สามารถโหลดข้อมูลภาพรวมระบบได้', { cause: error });
  }
}

export async function getTicketByCode(ticketCode: string) {
  try {
    const normalized = ticketCode.trim().toUpperCase();
    const rows = await db
      .select()
      .from(repairRequests)
      .where(eq(repairRequests.ticketCode, normalized))
      .limit(1);

    if (rows.length === 0) return null;
    const repair = rows[0];

    const [updates, images, techRows, categoryRows] = await Promise.all([
      db
        .select()
        .from(repairUpdates)
        .where(eq(repairUpdates.repairRequestId, repair.id))
        .orderBy(repairUpdates.createdAt),
      db
        .select()
        .from(repairImages)
        .where(eq(repairImages.repairRequestId, repair.id))
        .orderBy(repairImages.createdAt),
      repair.technicianId
        ? db
            .select({
              id: technicians.id,
              employeeCode: technicians.employeeCode,
              specialty: technicians.specialty,
              fullName: users.fullName,
              phone: users.phone,
            })
            .from(technicians)
            .innerJoin(users, eq(technicians.userId, users.id))
            .where(eq(technicians.id, repair.technicianId))
            .limit(1)
        : Promise.resolve([]),
      repair.categoryId
        ? db
            .select()
            .from(problemCategories)
            .where(eq(problemCategories.id, repair.categoryId))
            .limit(1)
        : Promise.resolve([]),
    ]);

    return {
      ...repair,
      technician: techRows[0] || null,
      categoryName: categoryRows[0]?.name || repair.problemTitle,
      updates,
      images,
    };
  } catch (error) {
    console.error('Database query failed in getTicketByCode:', error);
    throw new Error('ไม่สามารถค้นหาข้อมูลคำร้องได้', { cause: error });
  }
}

export async function getRepairById(repairId: number) {
  try {
    const rows = await db
      .select()
      .from(repairRequests)
      .where(eq(repairRequests.id, repairId))
      .limit(1);

    if (rows.length === 0) return null;
    const repair = rows[0];

    const [updates, images, techRows, categoryRows] = await Promise.all([
      db
        .select()
        .from(repairUpdates)
        .where(eq(repairUpdates.repairRequestId, repair.id))
        .orderBy(repairUpdates.createdAt),
      db
        .select()
        .from(repairImages)
        .where(eq(repairImages.repairRequestId, repair.id))
        .orderBy(repairImages.createdAt),
      repair.technicianId
        ? db
            .select({
              id: technicians.id,
              userId: technicians.userId,
              employeeCode: technicians.employeeCode,
              specialty: technicians.specialty,
              fullName: users.fullName,
              phone: users.phone,
            })
            .from(technicians)
            .innerJoin(users, eq(technicians.userId, users.id))
            .where(eq(technicians.id, repair.technicianId))
            .limit(1)
        : Promise.resolve([]),
      repair.categoryId
        ? db
            .select()
            .from(problemCategories)
            .where(eq(problemCategories.id, repair.categoryId))
            .limit(1)
        : Promise.resolve([]),
    ]);

    return {
      ...repair,
      technician: techRows[0] || null,
      categoryName: categoryRows[0]?.name || repair.problemTitle,
      updates,
      images,
    };
  } catch (error) {
    console.error('Database query failed in getRepairById:', error);
    throw new Error('ไม่สามารถโหลดรายละเอียดคำร้องซ่อมได้', { cause: error });
  }
}

export async function listRepairRequests(filters: {
  search?: string;
  status?: string;
  equipmentType?: string;
  dateFrom?: string;
  dateTo?: string;
  userId?: number;
  technicianId?: number;
  reporterName?: string;
}) {
  try {
    const conditions = [];

    if (filters.status && filters.status !== 'ALL') {
      conditions.push(eq(repairRequests.status, filters.status));
    }
    if (filters.equipmentType && filters.equipmentType !== 'ALL') {
      conditions.push(eq(repairRequests.equipmentType, filters.equipmentType));
    }
    if (filters.dateFrom) {
      conditions.push(gte(repairRequests.reportedDate, filters.dateFrom));
    }
    if (filters.dateTo) {
      conditions.push(lte(repairRequests.reportedDate, filters.dateTo));
    }
    if (filters.userId) {
      conditions.push(eq(repairRequests.userId, filters.userId));
    }
    if (filters.technicianId) {
      conditions.push(eq(repairRequests.technicianId, filters.technicianId));
    }
    if (filters.reporterName) {
      conditions.push(
        ilike(repairRequests.reporterName, `%${filters.reporterName}%`)
      );
    }
    if (filters.search && filters.search.trim() !== '') {
      const q = `%${filters.search.trim()}%`;
      conditions.push(
        or(
          ilike(repairRequests.ticketCode, q),
          ilike(repairRequests.reporterName, q),
          ilike(repairRequests.equipmentCode, q),
          ilike(repairRequests.problemTitle, q),
          ilike(repairRequests.locationText, q)
        )!
      );
    }

    const rows = await db
      .select()
      .from(repairRequests)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(repairRequests.createdAt));

    const techList = await db
      .select({
        id: technicians.id,
        userId: technicians.userId,
        employeeCode: technicians.employeeCode,
        specialty: technicians.specialty,
        fullName: users.fullName,
      })
      .from(technicians)
      .innerJoin(users, eq(technicians.userId, users.id));

    const techMap = new Map(techList.map((t) => [t.id, t]));

    return rows.map((r) => ({
      ...r,
      technician: r.technicianId ? techMap.get(r.technicianId) || null : null,
    }));
  } catch (error) {
    console.error('Database query failed in listRepairRequests:', error);
    throw new Error('ไม่สามารถโหลดรายการแจ้งซ่อมได้', { cause: error });
  }
}

export async function createNotificationForUsers(params: {
  userIds: number[];
  repairRequestId?: number | null;
  ticketCode?: string;
  title: string;
  message: string;
  type: string;
}) {
  try {
    const uniqueIds = [...new Set(params.userIds.filter((id) => id > 0))];
    if (uniqueIds.length === 0) return;

    await db.insert(notifications).values(
      uniqueIds.map((uid) => ({
        userId: uid,
        repairRequestId: params.repairRequestId ?? null,
        ticketCode: params.ticketCode || '',
        title: params.title,
        message: params.message,
        type: params.type,
        isRead: false,
      }))
    );
  } catch (error) {
    console.error('Database query failed in createNotificationForUsers:', error);
  }
}

export async function getAdminUserIds(): Promise<number[]> {
  try {
    const rows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, 'ADMIN'));
    return rows.map((r) => r.id);
  } catch (error) {
    console.error('Failed to get admin user IDs:', error);
    return [];
  }
}
