import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { desc, eq, sql } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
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
} from './src/db/schema.ts';
import { ensureSeedData } from './src/db/seed.ts';
import {
  createNotificationForUsers,
  getAdminUserIds,
  getPublicOverviewData,
  getRepairById,
  getTicketByCode,
  listRepairRequests,
} from './src/db/repository.ts';
import {
  AuthRequest,
  getOrCreateGoogleUser,
  hashPassword,
  optionalAuth,
  requireAuth,
  requireRole,
  signSessionToken,
  verifyPassword,
} from './src/middleware/auth.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_IMAGE_PREFIXES = [
  'data:image/jpeg;base64,',
  'data:image/jpg;base64,',
  'data:image/png;base64,',
  'data:image/webp;base64,',
];

function validateImagesArray(input: unknown): Array<{ imageData: string; fileName: string }> {
  if (!Array.isArray(input)) return [];
  const valid: Array<{ imageData: string; fileName: string }> = [];
  for (const item of input.slice(0, 5)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const data = typeof rec.imageData === 'string' ? rec.imageData.trim() : '';
    const fileName =
      typeof rec.fileName === 'string' ? rec.fileName.slice(0, 120) : 'image.jpg';
    const isAllowed = ALLOWED_IMAGE_PREFIXES.some((p) => data.startsWith(p));
    if (isAllowed && data.length <= 3_500_000) {
      valid.push({ imageData: data, fileName });
    }
  }
  return valid;
}

const STATUS_LABELS_TH: Record<string, string> = {
  PENDING: 'รอรับเรื่อง',
  IN_PROGRESS: 'กำลังดำเนินการ',
  UNDER_REVIEW: 'รอการตรวจสอบ',
  COMPLETED: 'ดำเนินการเสร็จสิ้น',
  CANCELLED: 'ยกเลิก',
};

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  // Health Check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Public Overview (Home stats, workflow, categories, locations, equipment, siteSettings)
  app.get('/api/public/overview', async (_req: Request, res: Response) => {
    try {
      await ensureSeedData();
      const data = await getPublicOverviewData();
      res.json(data);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'เกิดข้อผิดพลาดในการโหลดข้อมูล';
      res.status(500).json({ error: msg });
    }
  });

  // Public Ticket Tracking by Ticket Code
  app.get('/api/repairs/track/:ticketCode', async (req: Request, res: Response) => {
    try {
      await ensureSeedData();
      const code = String(req.params.ticketCode || '').trim();
      if (!code) {
        return res.status(400).json({ error: 'กรุณาระบุหมายเลขคำร้อง' });
      }
      const ticket = await getTicketByCode(code);
      if (!ticket) {
        return res.status(404).json({ error: `ไม่พบคำร้องหมายเลข ${code}` });
      }
      res.json(ticket);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'ไม่สามารถค้นหาคำร้องได้';
      res.status(500).json({ error: msg });
    }
  });

  // Register (Email + Password)
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      await ensureSeedData();
      const { email, password, fullName, memberCode, phone, department } = req.body || {};

      if (typeof email !== 'string' || !email.includes('@')) {
        return res.status(400).json({ error: 'กรุณากรอกอีเมลที่ถูกต้อง' });
      }
      if (typeof password !== 'string' || password.length < 6) {
        return res.status(400).json({ error: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' });
      }
      if (typeof fullName !== 'string' || fullName.trim().length < 2) {
        return res.status(400).json({ error: 'กรุณากรอกชื่อ-นามสกุล' });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);

      if (existing.length > 0) {
        return res.status(409).json({ error: 'อีเมลนี้ถูกลงทะเบียนในระบบแล้ว' });
      }

      const uid = `local-${crypto.randomUUID()}`;
      const passwordHash = hashPassword(password);
      const role = normalizedEmail === 'kzedx212@gmail.com' ? 'ADMIN' : 'USER';

      const [created] = await db
        .insert(users)
        .values({
          uid,
          email: normalizedEmail,
          passwordHash,
          fullName: fullName.trim(),
          memberCode: typeof memberCode === 'string' ? memberCode.trim() : '',
          phone: typeof phone === 'string' ? phone.trim() : '',
          department:
            typeof department === 'string' && department.trim()
              ? department.trim()
              : 'ผู้ใช้งานทั่วไป',
          role,
        })
        .returning();

      const token = signSessionToken(created.uid, created.email);
      const { passwordHash: _ph, ...safeUser } = created;
      res.status(201).json({
        token,
        user: { ...safeUser, technicianProfile: null },
      });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ error: 'ไม่สามารถสมัครสมาชิกได้ กรุณาลองใหม่' });
    }
  });

  // Login (Email + Password)
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      await ensureSeedData();
      const { email, password } = req.body || {};
      if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ error: 'กรุณากรอกอีเมลและรหัสผ่าน' });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const rows = await db
        .select()
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);

      if (rows.length === 0 || !rows[0].passwordHash) {
        return res.status(401).json({
          error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง (หากสมัครผ่าน Google กรุณากดปุ่มเข้าสู่ระบบด้วย Google)',
        });
      }

      const userRow = rows[0];
      const storedHash = userRow.passwordHash;
      if (!storedHash || !verifyPassword(password, storedHash)) {
        return res.status(401).json({ error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
      }
      if (!userRow.isActive) {
        return res.status(403).json({ error: 'บัญชีนี้ถูกระงับการใช้งานชั่วคราว' });
      }

      const techRows = await db
        .select()
        .from(technicians)
        .where(eq(technicians.userId, userRow.id))
        .limit(1);

      const token = signSessionToken(userRow.uid, userRow.email);
      const { passwordHash: _ph, ...safeUser } = userRow;
      res.json({
        token,
        user: { ...safeUser, technicianProfile: techRows[0] || null },
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'ไม่สามารถเข้าสู่ระบบได้' });
    }
  });

  // Sync Google Firebase Auth user & optional profile update
  app.post('/api/auth/sync-google', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      await ensureSeedData();
      const user = req.dbUser!;
      res.json({ user });
    } catch (error) {
      console.error('Sync google error:', error);
      res.status(500).json({ error: 'ไม่สามารถซิงค์ข้อมูลผู้ใช้ได้' });
    }
  });

  // Current Authenticated User
  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      await ensureSeedData();
      const user = req.dbUser!;
      const unreadRows = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(notifications)
        .where(
          sql`${notifications.userId} = ${user.id} AND ${notifications.isRead} = false`
        );
      res.json({
        user,
        unreadNotifications: unreadRows[0]?.count || 0,
      });
    } catch (error) {
      console.error('Get me error:', error);
      res.status(500).json({ error: 'ไม่สามารถโหลดข้อมูลผู้ใช้ได้' });
    }
  });

  // Update Profile
  app.patch('/api/auth/profile', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const user = req.dbUser!;
      const { fullName, memberCode, phone, department } = req.body || {};

      if (typeof fullName !== 'string' || fullName.trim().length < 2) {
        return res.status(400).json({ error: 'กรุณากรอกชื่อ-นามสกุลให้ถูกต้อง' });
      }

      const [updated] = await db
        .update(users)
        .set({
          fullName: fullName.trim(),
          memberCode:
            typeof memberCode === 'string' ? memberCode.trim() : user.memberCode,
          phone: typeof phone === 'string' ? phone.trim() : user.phone,
          department:
            typeof department === 'string' ? department.trim() : user.department,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id))
        .returning();

      const { passwordHash: _ph, ...safe } = updated;
      res.json({
        user: { ...safe, technicianProfile: user.technicianProfile || null },
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ error: 'ไม่สามารถอัปเดตข้อมูลส่วนตัวได้' });
    }
  });

  // List Repair Requests (History, User Own, Tech Assigned, Admin All)
  app.get('/api/repairs', optionalAuth, async (req: AuthRequest, res: Response) => {
    try {
      await ensureSeedData();
      const { search, status, equipmentType, dateFrom, dateTo, scope, reporter } =
        req.query;

      let userIdFilter: number | undefined;
      let technicianIdFilter: number | undefined;

      if (scope === 'mine') {
        if (!req.dbUser) {
          return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบ' });
        }
        userIdFilter = req.dbUser.id;
      } else if (scope === 'assigned') {
        if (!req.dbUser) {
          return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบ' });
        }
        if (req.dbUser.technicianProfile) {
          technicianIdFilter = req.dbUser.technicianProfile.id;
        } else if (req.dbUser.role !== 'ADMIN') {
          return res.json([]);
        }
      }

      const items = await listRepairRequests({
        search: typeof search === 'string' ? search : undefined,
        status: typeof status === 'string' ? status : undefined,
        equipmentType:
          typeof equipmentType === 'string' ? equipmentType : undefined,
        dateFrom: typeof dateFrom === 'string' ? dateFrom : undefined,
        dateTo: typeof dateTo === 'string' ? dateTo : undefined,
        reporterName: typeof reporter === 'string' ? reporter : undefined,
        userId: userIdFilter,
        technicianId: technicianIdFilter,
      });

      res.json(items);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'ไม่สามารถโหลดข้อมูลการซ่อมได้';
      res.status(500).json({ error: msg });
    }
  });

  // Repair Detail by ID
  app.get('/api/repairs/:id', async (req: Request, res: Response) => {
    try {
      await ensureSeedData();
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'รหัสคำร้องไม่ถูกต้อง' });
      }
      const repair = await getRepairById(id);
      if (!repair) {
        return res.status(404).json({ error: 'ไม่พบข้อมูลคำร้องแจ้งซ่อม' });
      }
      res.json(repair);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'ไม่สามารถโหลดรายละเอียดได้';
      res.status(500).json({ error: msg });
    }
  });

  // Create New Repair Request
  app.post('/api/repairs', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      await ensureSeedData();
      const user = req.dbUser!;
      const body = req.body || {};

      const reporterName = String(body.reporterName || user.fullName || '').trim();
      const reporterCode = String(body.reporterCode || user.memberCode || '').trim();
      const reporterPhone = String(body.reporterPhone || user.phone || '').trim();
      const department = String(body.department || user.department || '').trim();
      const equipmentType = String(body.equipmentType || '').trim();
      const equipmentCode = String(body.equipmentCode || '').trim();
      const locationText = String(body.locationText || '').trim();
      const problemTitle = String(body.problemTitle || '').trim();
      const problemDescription = String(body.problemDescription || '').trim();
      const reportedDate =
        String(body.reportedDate || '').trim() ||
        new Date().toISOString().slice(0, 10);

      if (
        !reporterName ||
        !reporterCode ||
        !reporterPhone ||
        !department ||
        !equipmentType ||
        !equipmentCode ||
        !locationText ||
        !problemTitle ||
        !problemDescription
      ) {
        return res.status(400).json({
          error: 'กรุณากรอกข้อมูลการแจ้งปัญหาให้ครบถ้วนทุกช่องที่จำเป็น',
        });
      }

      const categoryId = body.categoryId ? Number(body.categoryId) : null;
      const locationId = body.locationId ? Number(body.locationId) : null;
      const equipmentId = body.equipmentId ? Number(body.equipmentId) : null;

      let priority = 'MEDIUM';
      if (categoryId) {
        const catRows = await db
          .select()
          .from(problemCategories)
          .where(eq(problemCategories.id, categoryId))
          .limit(1);
        if (catRows[0]) {
          priority = catRows[0].priorityDefault;
        }
      }

      // Generate unique ticketCode
      const year = new Date().getFullYear();
      const latestRows = await db
        .select({ id: repairRequests.id })
        .from(repairRequests)
        .orderBy(desc(repairRequests.id))
        .limit(1);
      const nextNum = (latestRows[0]?.id || 0) + 1;
      const ticketCode = `REP-${year}-${String(nextNum).padStart(4, '0')}`;

      const [created] = await db
        .insert(repairRequests)
        .values({
          ticketCode,
          userId: user.id,
          equipmentId: equipmentId && Number.isInteger(equipmentId) ? equipmentId : null,
          categoryId: categoryId && Number.isInteger(categoryId) ? categoryId : null,
          locationId: locationId && Number.isInteger(locationId) ? locationId : null,
          reporterName,
          reporterCode,
          reporterPhone,
          department,
          equipmentType,
          equipmentCode,
          locationText,
          problemTitle,
          problemDescription,
          reportedDate,
          status: 'PENDING',
          priority,
        })
        .returning();

      // Update equipment status if linked
      if (created.equipmentId) {
        await db
          .update(equipment)
          .set({ status: 'UNDER_REPAIR' })
          .where(eq(equipment.id, created.equipmentId));
      }

      // Save initial timeline update
      await db.insert(repairUpdates).values({
        repairRequestId: created.id,
        updatedByUserId: user.id,
        updatedByName: reporterName,
        updatedByRole: user.role,
        previousStatus: null,
        newStatus: 'PENDING',
        note: `ส่งคำร้องแจ้งซ่อมใหม่: ${problemTitle}`,
      });

      // Save attached images
      const validImages = validateImagesArray(body.images);
      if (validImages.length > 0) {
        await db.insert(repairImages).values(
          validImages.map((img) => ({
            repairRequestId: created.id,
            uploadedByUserId: user.id,
            imageStage: 'BEFORE',
            imageData: img.imageData,
            fileName: img.fileName,
          }))
        );
      }

      // Notify admins & reporter
      const adminIds = await getAdminUserIds();
      await createNotificationForUsers({
        userIds: adminIds.filter((id) => id !== user.id),
        repairRequestId: created.id,
        ticketCode: created.ticketCode,
        title: 'มีคำร้องแจ้งซ่อมใหม่',
        message: `${reporterName} แจ้งปัญหา "${problemTitle}" (${equipmentCode})`,
        type: 'NEW_REQUEST',
      });
      await createNotificationForUsers({
        userIds: [user.id],
        repairRequestId: created.id,
        ticketCode: created.ticketCode,
        title: `บันทึกคำร้อง ${created.ticketCode} สำเร็จ`,
        message: `ระบบได้รับเรื่องแจ้งซ่อม ${equipmentCode} แล้ว อยู่ระหว่างรอผู้ดูแลตรวจสอบและมอบหมายช่าง`,
        type: 'STATUS_CHANGE',
      });

      const full = await getRepairById(created.id);
      res.status(201).json(full);
    } catch (error) {
      console.error('Create repair request error:', error);
      res.status(500).json({ error: 'ไม่สามารถบันทึกคำร้องแจ้งซ่อมได้' });
    }
  });

  // Assign Technician (ADMIN only)
  app.patch(
    '/api/repairs/:id/assign',
    requireAuth,
    requireRole('ADMIN'),
    async (req: AuthRequest, res: Response) => {
      try {
        const admin = req.dbUser!;
        const id = Number(req.params.id);
        const technicianId = Number(req.body?.technicianId);
        const note = String(req.body?.note || '').trim();

        if (!Number.isInteger(id) || !Number.isInteger(technicianId)) {
          return res.status(400).json({ error: 'ข้อมูลคำร้องหรือช่างซ่อมไม่ถูกต้อง' });
        }

        const existingRows = await db
          .select()
          .from(repairRequests)
          .where(eq(repairRequests.id, id))
          .limit(1);

        if (existingRows.length === 0) {
          return res.status(404).json({ error: 'ไม่พบคำร้องแจ้งซ่อม' });
        }
        const existing = existingRows[0];

        const techRows = await db
          .select({
            id: technicians.id,
            userId: technicians.userId,
            employeeCode: technicians.employeeCode,
            fullName: users.fullName,
          })
          .from(technicians)
          .innerJoin(users, eq(technicians.userId, users.id))
          .where(eq(technicians.id, technicianId))
          .limit(1);

        if (techRows.length === 0) {
          return res.status(404).json({ error: 'ไม่พบข้อมูลช่างซ่อมที่เลือก' });
        }
        const tech = techRows[0];

        await db
          .update(repairRequests)
          .set({
            technicianId: tech.id,
            assignedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(repairRequests.id, id));

        await db
          .update(technicians)
          .set({
            activeJobsCount: sql`${technicians.activeJobsCount} + 1`,
          })
          .where(eq(technicians.id, tech.id));

        await db.insert(repairUpdates).values({
          repairRequestId: id,
          updatedByUserId: admin.id,
          updatedByName: admin.fullName,
          updatedByRole: 'ADMIN',
          previousStatus: existing.status,
          newStatus: existing.status,
          note:
            note ||
            `ผู้ดูแลระบบมอบหมายงานให้ช่าง ${tech.fullName} (${tech.employeeCode})`,
        });

        await createNotificationForUsers({
          userIds: [tech.userId],
          repairRequestId: id,
          ticketCode: existing.ticketCode,
          title: `ได้รับมอบหมายงานซ่อม ${existing.ticketCode}`,
          message: `งานซ่อม ${existing.equipmentCode}: ${existing.problemTitle} สถานที่: ${existing.locationText}`,
          type: 'ASSIGNED',
        });

        await createNotificationForUsers({
          userIds: [existing.userId],
          repairRequestId: id,
          ticketCode: existing.ticketCode,
          title: `คำร้อง ${existing.ticketCode} มีช่างรับผิดชอบแล้ว`,
          message: `ผู้ดูแลระบบได้มอบหมายช่าง ${tech.fullName} ดูแลคำร้องของคุณ`,
          type: 'ASSIGNED',
        });

        const updated = await getRepairById(id);
        res.json(updated);
      } catch (error) {
        console.error('Assign technician error:', error);
        res.status(500).json({ error: 'ไม่สามารถมอบหมายช่างได้' });
      }
    }
  );

  // Update Repair Status / Technician Work Log
  app.patch(
    '/api/repairs/:id/status',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      try {
        const actor = req.dbUser!;
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
          return res.status(400).json({ error: 'รหัสคำร้องไม่ถูกต้อง' });
        }

        const existingRows = await db
          .select()
          .from(repairRequests)
          .where(eq(repairRequests.id, id))
          .limit(1);

        if (existingRows.length === 0) {
          return res.status(404).json({ error: 'ไม่พบคำร้องแจ้งซ่อม' });
        }
        const existing = existingRows[0];

        const {
          status: nextStatusRaw,
          note,
          diagnosisNote,
          repairSolution,
          replacedParts,
          workDateTime,
          images,
        } = req.body || {};

        const nextStatus =
          typeof nextStatusRaw === 'string' && nextStatusRaw.trim()
            ? nextStatusRaw.trim().toUpperCase()
            : existing.status;

        const validStatuses = [
          'PENDING',
          'IN_PROGRESS',
          'UNDER_REVIEW',
          'COMPLETED',
          'CANCELLED',
        ];
        if (!validStatuses.includes(nextStatus)) {
          return res.status(400).json({ error: 'สถานะที่ระบุไม่ถูกต้อง' });
        }

        // Authorization checks
        const isAdmin = actor.role === 'ADMIN';
        const isTech = actor.role === 'TECHNICIAN';
        const isOwner = existing.userId === actor.id;

        if (!isAdmin && !isTech) {
          // Regular user can only cancel their own PENDING request
          if (!(isOwner && nextStatus === 'CANCELLED' && existing.status === 'PENDING')) {
            return res.status(403).json({ error: 'คุณไม่มีสิทธิ์อัปเดตสถานะงานนี้' });
          }
        }

        const updatePayload: Partial<typeof repairRequests.$inferInsert> = {
          status: nextStatus,
          updatedAt: new Date(),
        };

        if (typeof diagnosisNote === 'string') {
          updatePayload.diagnosisNote = diagnosisNote.trim();
        }
        if (typeof repairSolution === 'string') {
          updatePayload.repairSolution = repairSolution.trim();
        }
        if (typeof replacedParts === 'string') {
          updatePayload.replacedParts = replacedParts.trim();
        }
        if (typeof workDateTime === 'string') {
          updatePayload.workDateTime = workDateTime.trim();
        }

        // If a technician accepts/starts an unassigned or assigned job
        if (isTech && actor.technicianProfile && !existing.technicianId) {
          updatePayload.technicianId = actor.technicianProfile.id;
          updatePayload.assignedAt = new Date();
        }

        if (nextStatus === 'IN_PROGRESS' && !existing.startedAt) {
          updatePayload.startedAt = new Date();
        }
        if (nextStatus === 'UNDER_REVIEW' && !existing.submittedReviewAt) {
          updatePayload.submittedReviewAt = new Date();
        }
        if (nextStatus === 'COMPLETED') {
          updatePayload.completedAt = new Date();
        }

        await db
          .update(repairRequests)
          .set(updatePayload)
          .where(eq(repairRequests.id, id));

        // Update equipment status on completion or cancellation
        if (existing.equipmentId && (nextStatus === 'COMPLETED' || nextStatus === 'CANCELLED')) {
          await db
            .update(equipment)
            .set({ status: 'NORMAL' })
            .where(eq(equipment.id, existing.equipmentId));
        }

        // Update technician job counters when transitioning to COMPLETED
        const targetTechId = updatePayload.technicianId ?? existing.technicianId;
        if (targetTechId && existing.status !== 'COMPLETED' && nextStatus === 'COMPLETED') {
          await db
            .update(technicians)
            .set({
              activeJobsCount: sql`GREATEST(0, ${technicians.activeJobsCount} - 1)`,
              completedJobsCount: sql`${technicians.completedJobsCount} + 1`,
            })
            .where(eq(technicians.id, targetTechId));
        }

        // Save after-repair images if uploaded
        const validImages = validateImagesArray(images);
        if (validImages.length > 0) {
          await db.insert(repairImages).values(
            validImages.map((img) => ({
              repairRequestId: id,
              uploadedByUserId: actor.id,
              imageStage: 'AFTER',
              imageData: img.imageData,
              fileName: img.fileName,
            }))
          );
        }

        const statusLabel = STATUS_LABELS_TH[nextStatus] || nextStatus;
        const timelineNote =
          (typeof note === 'string' && note.trim()) ||
          (nextStatus !== existing.status
            ? `เปลี่ยนสถานะเป็น "${statusLabel}"`
            : 'บันทึกผลการตรวจสอบและรายละเอียดการซ่อม');

        await db.insert(repairUpdates).values({
          repairRequestId: id,
          updatedByUserId: actor.id,
          updatedByName: actor.fullName,
          updatedByRole: actor.role,
          previousStatus: existing.status,
          newStatus: nextStatus,
          note: timelineNote,
        });

        // Notifications on status change
        if (nextStatus !== existing.status) {
          const adminIds = await getAdminUserIds();
          const notifyTargets = new Set<number>([existing.userId]);
          if (nextStatus === 'UNDER_REVIEW' || nextStatus === 'CANCELLED') {
            for (const aid of adminIds) notifyTargets.add(aid);
          }
          notifyTargets.delete(actor.id);

          await createNotificationForUsers({
            userIds: Array.from(notifyTargets),
            repairRequestId: id,
            ticketCode: existing.ticketCode,
            title: `อัปเดตสถานะ ${existing.ticketCode}: ${statusLabel}`,
            message: timelineNote,
            type: 'STATUS_CHANGE',
          });
        }

        const full = await getRepairById(id);
        res.json(full);
      } catch (error) {
        console.error('Update repair status error:', error);
        res.status(500).json({ error: 'ไม่สามารถอัปเดตสถานะงานซ่อมได้' });
      }
    }
  );

  // Notifications
  app.get('/api/notifications', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const user = req.dbUser!;
      const rows = await db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, user.id))
        .orderBy(desc(notifications.createdAt))
        .limit(40);
      res.json(rows);
    } catch (error) {
      console.error('Fetch notifications error:', error);
      res.status(500).json({ error: 'ไม่สามารถโหลดการแจ้งเตือนได้' });
    }
  });

  app.patch(
    '/api/notifications/read-all',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      try {
        const user = req.dbUser!;
        await db
          .update(notifications)
          .set({ isRead: true })
          .where(eq(notifications.userId, user.id));
        res.json({ success: true });
      } catch (error) {
        console.error('Mark all notifications read error:', error);
        res.status(500).json({ error: 'ไม่สามารถอัปเดตการแจ้งเตือนได้' });
      }
    }
  );

  app.patch(
    '/api/notifications/:id/read',
    requireAuth,
    async (req: AuthRequest, res: Response) => {
      try {
        const user = req.dbUser!;
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
          return res.status(400).json({ error: 'รหัสการแจ้งเตือนไม่ถูกต้อง' });
        }
        await db
          .update(notifications)
          .set({ isRead: true })
          .where(
            sql`${notifications.id} = ${id} AND ${notifications.userId} = ${user.id}`
          );
        res.json({ success: true });
      } catch (error) {
        console.error('Mark notification read error:', error);
        res.status(500).json({ error: 'ไม่สามารถอัปเดตการแจ้งเตือนได้' });
      }
    }
  );

  // Technician Dashboard Data
  app.get(
    '/api/technician/dashboard',
    requireAuth,
    requireRole('TECHNICIAN', 'ADMIN'),
    async (req: AuthRequest, res: Response) => {
      try {
        await ensureSeedData();
        const actor = req.dbUser!;
        const allRepairs = await listRepairRequests({});

        const myTechId = actor.technicianProfile?.id;
        const assignedJobs = myTechId
          ? allRepairs.filter((r) => r.technicianId === myTechId)
          : allRepairs;
        const unassignedQueue = allRepairs.filter(
          (r) => !r.technicianId && r.status === 'PENDING'
        );

        res.json({
          technician: actor.technicianProfile || null,
          assignedJobs,
          unassignedQueue,
        });
      } catch (error) {
        console.error('Technician dashboard error:', error);
        res.status(500).json({ error: 'ไม่สามารถโหลดข้อมูลงานช่างได้' });
      }
    }
  );

  // Admin Dashboard Overview & Management
  app.get(
    '/api/admin/dashboard',
    requireAuth,
    requireRole('ADMIN'),
    async (_req: AuthRequest, res: Response) => {
      try {
        await ensureSeedData();
        const [allRepairs, allUsers, techRows, categories, locs, eqList, settingsRows] =
          await Promise.all([
            listRepairRequests({}),
            db
              .select({
                id: users.id,
                uid: users.uid,
                email: users.email,
                fullName: users.fullName,
                memberCode: users.memberCode,
                phone: users.phone,
                department: users.department,
                role: users.role,
                isActive: users.isActive,
                avatarUrl: users.avatarUrl,
                createdAt: users.createdAt,
              })
              .from(users)
              .orderBy(desc(users.createdAt)),
            db
              .select({
                id: technicians.id,
                userId: technicians.userId,
                employeeCode: technicians.employeeCode,
                specialty: technicians.specialty,
                availabilityStatus: technicians.availabilityStatus,
                activeJobsCount: technicians.activeJobsCount,
                completedJobsCount: technicians.completedJobsCount,
                fullName: users.fullName,
                email: users.email,
                phone: users.phone,
              })
              .from(technicians)
              .innerJoin(users, eq(technicians.userId, users.id))
              .orderBy(technicians.id),
            db.select().from(problemCategories).orderBy(problemCategories.id),
            db.select().from(locations).orderBy(locations.id),
            db.select().from(equipment).orderBy(equipment.assetCode),
            db.select().from(siteSettings).limit(1),
          ]);

        const stats = {
          total: allRepairs.length,
          PENDING: allRepairs.filter((r) => r.status === 'PENDING').length,
          IN_PROGRESS: allRepairs.filter((r) => r.status === 'IN_PROGRESS').length,
          UNDER_REVIEW: allRepairs.filter((r) => r.status === 'UNDER_REVIEW').length,
          COMPLETED: allRepairs.filter((r) => r.status === 'COMPLETED').length,
          CANCELLED: allRepairs.filter((r) => r.status === 'CANCELLED').length,
        };

        // Category breakdown
        const categoryCountsMap = new Map<string, number>();
        for (const r of allRepairs) {
          const catName =
            categories.find((c) => c.id === r.categoryId)?.name || r.equipmentType;
          categoryCountsMap.set(catName, (categoryCountsMap.get(catName) || 0) + 1);
        }
        const categoryStats = Array.from(categoryCountsMap.entries())
          .map(([name, total]) => ({ name, total }))
          .sort((a, b) => b.total - a.total);

        // Date breakdown (last 7 days or unique reported dates)
        const dateCountsMap = new Map<string, number>();
        for (const r of allRepairs) {
          dateCountsMap.set(
            r.reportedDate,
            (dateCountsMap.get(r.reportedDate) || 0) + 1
          );
        }
        const dailyStats = Array.from(dateCountsMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .slice(-7)
          .map(([date, total]) => ({ date, total }));

        res.json({
          stats,
          categoryStats,
          dailyStats,
          repairs: allRepairs,
          users: allUsers,
          technicians: techRows,
          categories,
          locations: locs,
          equipment: eqList,
          siteSettings: settingsRows[0] || null,
        });
      } catch (error) {
        console.error('Admin dashboard error:', error);
        res.status(500).json({ error: 'ไม่สามารถโหลดข้อมูลผู้ดูแลระบบได้' });
      }
    }
  );

  // Admin: Create User / Technician
  app.post(
    '/api/admin/users',
    requireAuth,
    requireRole('ADMIN'),
    async (req: AuthRequest, res: Response) => {
      try {
        const {
          email,
          fullName,
          memberCode,
          phone,
          department,
          role,
          password,
          specialty,
        } = req.body || {};

        if (typeof email !== 'string' || !email.includes('@')) {
          return res.status(400).json({ error: 'กรุณากรอกอีเมลที่ถูกต้อง' });
        }
        if (typeof fullName !== 'string' || fullName.trim().length < 2) {
          return res.status(400).json({ error: 'กรุณากรอกชื่อ-นามสกุล' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const validRole = ['USER', 'TECHNICIAN', 'ADMIN'].includes(role)
          ? role
          : 'USER';

        const existing = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, normalizedEmail))
          .limit(1);
        if (existing.length > 0) {
          return res.status(409).json({ error: 'อีเมลนี้มีอยู่ในระบบแล้ว' });
        }

        const passwordHash =
          typeof password === 'string' && password.length >= 6
            ? hashPassword(password)
            : null;

        const [created] = await db
          .insert(users)
          .values({
            uid: `admin-created-${crypto.randomUUID()}`,
            email: normalizedEmail,
            passwordHash,
            fullName: fullName.trim(),
            memberCode: typeof memberCode === 'string' ? memberCode.trim() : '',
            phone: typeof phone === 'string' ? phone.trim() : '',
            department: typeof department === 'string' ? department.trim() : '',
            role: validRole,
          })
          .returning();

        if (validRole === 'TECHNICIAN') {
          await db.insert(technicians).values({
            userId: created.id,
            employeeCode:
              typeof memberCode === 'string' && memberCode.trim()
                ? memberCode.trim()
                : `TECH-${String(created.id).padStart(3, '0')}`,
            specialty:
              typeof specialty === 'string' && specialty.trim()
                ? specialty.trim()
                : 'ซ่อมบำรุงคอมพิวเตอร์ทั่วไป',
            availabilityStatus: 'AVAILABLE',
          });
        }

        const { passwordHash: _ph, ...safe } = created;
        res.status(201).json(safe);
      } catch (error) {
        console.error('Admin create user error:', error);
        res.status(500).json({ error: 'ไม่สามารถเพิ่มผู้ใช้งานได้' });
      }
    }
  );

  // Admin: Update User Role / Status / Tech Info
  app.patch(
    '/api/admin/users/:id',
    requireAuth,
    requireRole('ADMIN'),
    async (req: AuthRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
          return res.status(400).json({ error: 'รหัสผู้ใช้ไม่ถูกต้อง' });
        }

        const existingRows = await db
          .select()
          .from(users)
          .where(eq(users.id, id))
          .limit(1);
        if (existingRows.length === 0) {
          return res.status(404).json({ error: 'ไม่พบผู้ใช้งาน' });
        }
        const existing = existingRows[0];

        const { role, isActive, fullName, department, phone, memberCode, specialty } =
          req.body || {};

        const nextRole =
          typeof role === 'string' && ['USER', 'TECHNICIAN', 'ADMIN'].includes(role)
            ? role
            : existing.role;

        const [updated] = await db
          .update(users)
          .set({
            role: nextRole,
            isActive: typeof isActive === 'boolean' ? isActive : existing.isActive,
            fullName:
              typeof fullName === 'string' && fullName.trim()
                ? fullName.trim()
                : existing.fullName,
            department:
              typeof department === 'string' ? department.trim() : existing.department,
            phone: typeof phone === 'string' ? phone.trim() : existing.phone,
            memberCode:
              typeof memberCode === 'string' ? memberCode.trim() : existing.memberCode,
            updatedAt: new Date(),
          })
          .where(eq(users.id, id))
          .returning();

        if (nextRole === 'TECHNICIAN') {
          const existingTech = await db
            .select()
            .from(technicians)
            .where(eq(technicians.userId, id))
            .limit(1);
          if (existingTech.length === 0) {
            await db.insert(technicians).values({
              userId: id,
              employeeCode:
                updated.memberCode || `TECH-${String(id).padStart(3, '0')}`,
              specialty:
                typeof specialty === 'string' && specialty.trim()
                  ? specialty.trim()
                  : 'ซ่อมบำรุงคอมพิวเตอร์และอุปกรณ์ไอที',
              availabilityStatus: 'AVAILABLE',
            });
          } else if (typeof specialty === 'string' && specialty.trim()) {
            await db
              .update(technicians)
              .set({ specialty: specialty.trim() })
              .where(eq(technicians.userId, id));
          }
        }

        const { passwordHash: _ph, ...safe } = updated;
        res.json(safe);
      } catch (error) {
        console.error('Admin update user error:', error);
        res.status(500).json({ error: 'ไม่สามารถอัปเดตข้อมูลผู้ใช้ได้' });
      }
    }
  );

  // Admin: Delete User
  app.delete(
    '/api/admin/users/:id',
    requireAuth,
    requireRole('ADMIN'),
    async (req: AuthRequest, res: Response) => {
      try {
        const actor = req.dbUser!;
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
          return res.status(400).json({ error: 'รหัสผู้ใช้ไม่ถูกต้อง' });
        }
        if (id === actor.id) {
          return res.status(400).json({ error: 'ไม่สามารถลบบัญชีของตนเองได้' });
        }
        await db.delete(users).where(eq(users.id, id));
        res.json({ success: true });
      } catch (error) {
        console.error('Admin delete user error:', error);
        res.status(500).json({ error: 'ไม่สามารถลบผู้ใช้งานได้' });
      }
    }
  );

  // Admin: Categories CRUD
  app.post(
    '/api/admin/categories',
    requireAuth,
    requireRole('ADMIN'),
    async (req: AuthRequest, res: Response) => {
      try {
        const { name, description, priorityDefault, slaHours } = req.body || {};
        if (typeof name !== 'string' || !name.trim()) {
          return res.status(400).json({ error: 'กรุณาระบุชื่อประเภทปัญหา' });
        }
        const [created] = await db
          .insert(problemCategories)
          .values({
            name: name.trim(),
            description: typeof description === 'string' ? description.trim() : '',
            priorityDefault: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(
              priorityDefault
            )
              ? priorityDefault
              : 'MEDIUM',
            slaHours: Number(slaHours) > 0 ? Number(slaHours) : 24,
          })
          .returning();
        res.status(201).json(created);
      } catch (error) {
        console.error('Create category error:', error);
        res.status(500).json({ error: 'ไม่สามารถเพิ่มประเภทปัญหาได้ (อาจมีชื่อซ้ำ)' });
      }
    }
  );

  app.delete(
    '/api/admin/categories/:id',
    requireAuth,
    requireRole('ADMIN'),
    async (req: AuthRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        await db.delete(problemCategories).where(eq(problemCategories.id, id));
        res.json({ success: true });
      } catch (error) {
        console.error('Delete category error:', error);
        res.status(500).json({ error: 'ไม่สามารถลบประเภทปัญหาได้' });
      }
    }
  );

  // Admin: Locations CRUD
  app.post(
    '/api/admin/locations',
    requireAuth,
    requireRole('ADMIN'),
    async (req: AuthRequest, res: Response) => {
      try {
        const { building, floor, roomName, roomCode } = req.body || {};
        if (!building || !floor || !roomName || !roomCode) {
          return res.status(400).json({ error: 'กรุณากรอกข้อมูลสถานที่และห้องให้ครบ' });
        }
        const [created] = await db
          .insert(locations)
          .values({
            building: String(building).trim(),
            floor: String(floor).trim(),
            roomName: String(roomName).trim(),
            roomCode: String(roomCode).trim().toUpperCase(),
          })
          .returning();
        res.status(201).json(created);
      } catch (error) {
        console.error('Create location error:', error);
        res.status(500).json({ error: 'ไม่สามารถเพิ่มสถานที่ได้ (รหัสห้องอาจซ้ำ)' });
      }
    }
  );

  app.delete(
    '/api/admin/locations/:id',
    requireAuth,
    requireRole('ADMIN'),
    async (req: AuthRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        await db.delete(locations).where(eq(locations.id, id));
        res.json({ success: true });
      } catch (error) {
        console.error('Delete location error:', error);
        res.status(500).json({ error: 'ไม่สามารถลบสถานที่ได้' });
      }
    }
  );

  // Admin: Equipment CRUD
  app.post(
    '/api/admin/equipment',
    requireAuth,
    requireRole('ADMIN'),
    async (req: AuthRequest, res: Response) => {
      try {
        const { assetCode, name, equipmentType, brandModel, serialNumber, locationId } =
          req.body || {};
        if (!assetCode || !name || !equipmentType) {
          return res.status(400).json({ error: 'กรุณากรอกรหัสเครื่อง ชื่อ และประเภทอุปกรณ์' });
        }
        const [created] = await db
          .insert(equipment)
          .values({
            assetCode: String(assetCode).trim().toUpperCase(),
            name: String(name).trim(),
            equipmentType: String(equipmentType).trim(),
            brandModel: typeof brandModel === 'string' ? brandModel.trim() : '',
            serialNumber: typeof serialNumber === 'string' ? serialNumber.trim() : '',
            locationId: locationId ? Number(locationId) : null,
            status: 'NORMAL',
          })
          .returning();
        res.status(201).json(created);
      } catch (error) {
        console.error('Create equipment error:', error);
        res.status(500).json({ error: 'ไม่สามารถเพิ่มอุปกรณ์ได้ (รหัสเครื่องอาจซ้ำ)' });
      }
    }
  );

  app.delete(
    '/api/admin/equipment/:id',
    requireAuth,
    requireRole('ADMIN'),
    async (req: AuthRequest, res: Response) => {
      try {
        const id = Number(req.params.id);
        await db.delete(equipment).where(eq(equipment.id, id));
        res.json({ success: true });
      } catch (error) {
        console.error('Delete equipment error:', error);
        res.status(500).json({ error: 'ไม่สามารถลบอุปกรณ์ได้' });
      }
    }
  );

  // Admin: Site Settings Update
  app.patch(
    '/api/admin/site-settings',
    requireAuth,
    requireRole('ADMIN'),
    async (req: AuthRequest, res: Response) => {
      try {
        const {
          siteName,
          organizationName,
          supportEmail,
          supportPhone,
          serviceHours,
          announcementText,
        } = req.body || {};

        const existing = await db.select().from(siteSettings).limit(1);
        if (existing.length === 0) {
          const [created] = await db
            .insert(siteSettings)
            .values({
              siteName: String(siteName || 'ITCare Nexus'),
              organizationName: String(organizationName || ''),
              supportEmail: String(supportEmail || ''),
              supportPhone: String(supportPhone || ''),
              serviceHours: String(serviceHours || ''),
              announcementText: String(announcementText || ''),
            })
            .returning();
          return res.json(created);
        }

        const [updated] = await db
          .update(siteSettings)
          .set({
            siteName: String(siteName || existing[0].siteName).trim(),
            organizationName: String(
              organizationName || existing[0].organizationName
            ).trim(),
            supportEmail: String(supportEmail || existing[0].supportEmail).trim(),
            supportPhone: String(supportPhone || existing[0].supportPhone).trim(),
            serviceHours: String(serviceHours || existing[0].serviceHours).trim(),
            announcementText: String(
              announcementText ?? existing[0].announcementText
            ).trim(),
            updatedAt: new Date(),
          })
          .where(eq(siteSettings.id, existing[0].id))
          .returning();
        res.json(updated);
      } catch (error) {
        console.error('Update site settings error:', error);
        res.status(500).json({ error: 'ไม่สามารถบันทึกข้อมูลเว็บไซต์ได้' });
      }
    }
  );

  // Vite Middleware (Dev) or Static Assets (Prod)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ITCare Nexus server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp();
