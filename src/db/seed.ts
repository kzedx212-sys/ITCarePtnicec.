import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  equipment,
  locations,
  notifications,
  problemCategories,
  repairRequests,
  repairUpdates,
  siteSettings,
  technicians,
  users,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

async function runSeed(): Promise<void> {
  const [{ value: categoryCount }] = await db
    .select({ value: count() })
    .from(problemCategories);

  // Ensure site settings exist
  const [{ value: settingsCount }] = await db
    .select({ value: count() })
    .from(siteSettings);

  if (Number(settingsCount) === 0) {
    await db.insert(siteSettings).values({
      siteName: 'ITCare Nexus',
      organizationName: 'ศูนย์บริการซ่อมบำรุงคอมพิวเตอร์และเทคโนโลยีสารสนเทศ',
      supportEmail: 'support@itcare.local',
      supportPhone: '02-555-0199 ต่อ 101',
      serviceHours: 'จันทร์ - ศุกร์ เวลา 08:30 - 17:30 น.',
      announcementText:
        'ระบบแจ้งปัญหาคอมพิวเตอร์และอุปกรณ์ไอทีออนไลน์ พร้อมให้บริการแจ้งซ่อมและติดตามสถานะแบบเรียลไทม์',
    });
  }

  if (Number(categoryCount) > 0) {
    return;
  }

  // 1. Seed Locations
  const insertedLocations = await db
    .insert(locations)
    .values([
      {
        building: 'อาคารเทคโนโลยี 1',
        floor: 'ชั้น 3',
        roomName: 'ห้องปฏิบัติการคอมพิวเตอร์ 301',
        roomCode: 'LAB-301',
      },
      {
        building: 'อาคารเทคโนโลยี 1',
        floor: 'ชั้น 3',
        roomName: 'ห้องปฏิบัติการคอมพิวเตอร์ 302',
        roomCode: 'LAB-302',
      },
      {
        building: 'อาคารอำนวยการ',
        floor: 'ชั้น 2',
        roomName: 'สำนักงานการเงินและบัญชี',
        roomCode: 'OFF-204',
      },
      {
        building: 'อาคารศูนย์วิทยบริการ',
        floor: 'ชั้น 1',
        roomName: 'ห้องสมุดดิจิทัลและสืบค้น',
        roomCode: 'LIB-101',
      },
      {
        building: 'อาคารเรียนรวม 4',
        floor: 'ชั้น 4',
        roomName: 'ห้องบรรยายรวม 405',
        roomCode: 'LEC-405',
      },
      {
        building: 'อาคารศูนย์เทคโนโลยี',
        floor: 'ชั้น 1',
        roomName: 'ห้องควบคุมระบบเครือข่าย (NOC)',
        roomCode: 'NOC-102',
      },
    ])
    .onConflictDoNothing()
    .returning();

  // 2. Seed Problem Categories
  const insertedCategories = await db
    .insert(problemCategories)
    .values([
      {
        name: 'ฮาร์ดแวร์ขัดข้อง',
        description: 'เครื่องเปิดไม่ติด จอฟ้า เมนบอร์ด พาวเวอร์ซัพพลาย หรืออุปกรณ์ภายในเสียหาย',
        priorityDefault: 'HIGH',
        slaHours: 12,
      },
      {
        name: 'ซอฟต์แวร์และระบบปฏิบัติการ',
        description: 'Windows ไม่บูต โปรแกรมค้าง ไดรเวอร์มีปัญหา หรือขอติดตั้งโปรแกรมเฉพาะทาง',
        priorityDefault: 'MEDIUM',
        slaHours: 24,
      },
      {
        name: 'เครือข่ายและอินเทอร์เน็ต',
        description: 'Wi-Fi เชื่อมต่อไม่ได้ สาย LAN ไม่มีสัญญาณ IP ชน หรือความเร็วช้าผิดปกติ',
        priorityDefault: 'HIGH',
        slaHours: 8,
      },
      {
        name: 'จอภาพและโปรเจคเตอร์',
        description: 'หน้าจอไม่แสดงผล สีเพี้ยน โปรเจคเตอร์ไม่ติด หรือสาย HDMI/VGA ชำรุด',
        priorityDefault: 'MEDIUM',
        slaHours: 12,
      },
      {
        name: 'ปริ้นเตอร์และอุปกรณ์ต่อพ่วง',
        description: 'เครื่องพิมพ์กระดาษติด พิมพ์ไม่ออก เมาส์ คีย์บอร์ด หรือสแกนเนอร์ขัดข้อง',
        priorityDefault: 'LOW',
        slaHours: 24,
      },
      {
        name: 'ความปลอดภัยและไวรัส',
        description: 'พบมัลแวร์ ไวรัส บัญชีเข้าใช้งานไม่ได้ หรือระบบแจ้งเตือนภัยคุกคาม',
        priorityDefault: 'URGENT',
        slaHours: 4,
      },
    ])
    .onConflictDoNothing()
    .returning();

  // 3. Seed Equipment
  const locMap = new Map(insertedLocations.map((l) => [l.roomCode, l.id]));
  const insertedEquipment = await db
    .insert(equipment)
    .values([
      {
        assetCode: 'PC-LAB301-01',
        name: 'เครื่องคอมพิวเตอร์ตั้งโต๊ะ #01',
        equipmentType: 'Desktop PC',
        brandModel: 'Dell OptiPlex 7010 SFF',
        serialNumber: 'DL-7010-9921',
        locationId: locMap.get('LAB-301') ?? null,
        status: 'NORMAL',
      },
      {
        assetCode: 'PC-LAB301-14',
        name: 'เครื่องคอมพิวเตอร์ตั้งโต๊ะ #14',
        equipmentType: 'Desktop PC',
        brandModel: 'HP ProDesk 400 G9',
        serialNumber: 'HP-400G9-4412',
        locationId: locMap.get('LAB-301') ?? null,
        status: 'UNDER_REPAIR',
      },
      {
        assetCode: 'NB-OFF204-03',
        name: 'โน้ตบุ๊กสำนักงานฝ่ายบัญชี',
        equipmentType: 'Laptop',
        brandModel: 'Lenovo ThinkPad E14 Gen 5',
        serialNumber: 'LN-E14-8810',
        locationId: locMap.get('OFF-204') ?? null,
        status: 'UNDER_REPAIR',
      },
      {
        assetCode: 'PRN-OFF204-01',
        name: 'เครื่องพิมพ์เลเซอร์เครือข่าย',
        equipmentType: 'Printer',
        brandModel: 'HP LaserJet Pro MFP M428fdn',
        serialNumber: 'HP-M428-3012',
        locationId: locMap.get('OFF-204') ?? null,
        status: 'NORMAL',
      },
      {
        assetCode: 'PRJ-LEC405-01',
        name: 'โปรเจคเตอร์ห้องบรรยาย 405',
        equipmentType: 'Projector',
        brandModel: 'Epson EB-X51',
        serialNumber: 'EP-X51-7721',
        locationId: locMap.get('LEC-405') ?? null,
        status: 'UNDER_REPAIR',
      },
      {
        assetCode: 'NET-LIB101-02',
        name: 'จุดกระจายสัญญาณ Wi-Fi ห้องสมุด',
        equipmentType: 'Network Device',
        brandModel: 'Cisco Meraki MR46',
        serialNumber: 'CS-MR46-5104',
        locationId: locMap.get('LIB-101') ?? null,
        status: 'UNDER_REPAIR',
      },
    ])
    .onConflictDoNothing()
    .returning();

  // 4. Seed Users & Technicians
  const insertedUsers = await db
    .insert(users)
    .values([
      {
        uid: 'seed-admin-001',
        email: 'kzedx212@gmail.com',
        fullName: 'ธนวัฒน์ วัชรากร (ผู้ดูแลระบบ)',
        memberCode: 'ADM-001',
        phone: '081-900-1001',
        department: 'ศูนย์เทคโนโลยีสารสนเทศ',
        role: 'ADMIN',
      },
      {
        uid: 'seed-tech-001',
        email: 'somchai.tech@itcare.local',
        fullName: 'สมชาย วงศ์สุวรรณ',
        memberCode: 'TECH-001',
        phone: '082-345-6701',
        department: 'ฝ่ายซ่อมบำรุงฮาร์ดแวร์',
        role: 'TECHNICIAN',
        avatarUrl: '/src/assets/images/avatar_tech_lead_1796615275893.jpg',
      },
      {
        uid: 'seed-tech-002',
        email: 'nattapong.tech@itcare.local',
        fullName: 'ณัฐพงษ์ ศรีวิไล',
        memberCode: 'TECH-002',
        phone: '083-456-7802',
        department: 'ฝ่ายเครือข่ายและระบบ',
        role: 'TECHNICIAN',
      },
      {
        uid: 'seed-user-001',
        email: 'pimchanok.u@itcare.local',
        fullName: 'พิมพ์ชนก ใจดี',
        memberCode: 'STD-660142',
        phone: '089-112-3344',
        department: 'สาขาวิทยาการคอมพิวเตอร์',
        role: 'USER',
      },
      {
        uid: 'seed-user-002',
        email: 'tanakorn.u@itcare.local',
        fullName: 'ธนกร รัตนพงษ์',
        memberCode: 'EMP-2041',
        phone: '086-778-9900',
        department: 'ฝ่ายบัญชีและการเงิน',
        role: 'USER',
      },
    ])
    .onConflictDoNothing()
    .returning();

  const userByEmail = new Map(insertedUsers.map((u) => [u.email, u]));
  const tech1User = userByEmail.get('somchai.tech@itcare.local');
  const tech2User = userByEmail.get('nattapong.tech@itcare.local');
  const reporter1 = userByEmail.get('pimchanok.u@itcare.local');
  const reporter2 = userByEmail.get('tanakorn.u@itcare.local');

  const insertedTechs = await db
    .insert(technicians)
    .values([
      ...(tech1User
        ? [
            {
              userId: tech1User.id,
              employeeCode: 'TECH-001',
              specialty: 'ฮาร์ดแวร์คอมพิวเตอร์และโน้ตบุ๊ก',
              availabilityStatus: 'BUSY',
              activeJobsCount: 2,
              completedJobsCount: 18,
            },
          ]
        : []),
      ...(tech2User
        ? [
            {
              userId: tech2User.id,
              employeeCode: 'TECH-002',
              specialty: 'ระบบเครือข่าย โปรเจคเตอร์ และซอฟต์แวร์',
              availabilityStatus: 'AVAILABLE',
              activeJobsCount: 1,
              completedJobsCount: 14,
            },
          ]
        : []),
    ])
    .onConflictDoNothing()
    .returning();

  if (!reporter1 || !reporter2 || insertedTechs.length < 2) {
    return;
  }

  const tech1 = insertedTechs[0];
  const tech2 = insertedTechs[1];
  const catMap = new Map(insertedCategories.map((c) => [c.name, c.id]));
  const eqMap = new Map(insertedEquipment.map((e) => [e.assetCode, e.id]));

  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000);
  const formatYMD = (date: Date) => date.toISOString().slice(0, 10);

  // 5. Seed Sample Repair Requests across all 5 statuses
  const insertedRepairs = await db
    .insert(repairRequests)
    .values([
      {
        ticketCode: 'REP-2026-0001',
        userId: reporter1.id,
        technicianId: tech1.id,
        equipmentId: eqMap.get('PC-LAB301-01') ?? null,
        categoryId: catMap.get('ฮาร์ดแวร์ขัดข้อง') ?? null,
        locationId: locMap.get('LAB-301') ?? null,
        reporterName: reporter1.fullName,
        reporterCode: reporter1.memberCode || 'STD-660142',
        reporterPhone: reporter1.phone || '089-112-3344',
        department: reporter1.department || 'สาขาวิทยาการคอมพิวเตอร์',
        equipmentType: 'Desktop PC',
        equipmentCode: 'PC-LAB301-01',
        locationText: 'อาคารเทคโนโลยี 1 ชั้น 3 - ห้องปฏิบัติการคอมพิวเตอร์ 301',
        problemTitle: 'เครื่องคอมพิวเตอร์เปิดไม่ติดและมีเสียงเตือนจากเมนบอร์ด',
        problemDescription:
          'กดปุ่มเปิดเครื่องแล้วพัดลมหมุน 2 วินาทีแล้วดับ มีเสียง Beep ยาว 3 ครั้ง หน้าจอไม่แสดงภาพ',
        reportedDate: formatYMD(daysAgo(5)),
        status: 'COMPLETED',
        priority: 'HIGH',
        diagnosisNote: 'ตรวจสอบ RAM Slot 1 พบหน้าสัมผัสสกปรกและโมดูล RAM DDR4 8GB เสีย 1 แถว',
        repairSolution: 'ทำความสะอาดสล็อตหน่วยความจำ เปลี่ยนโมดูล RAM ใหม่ และทดสอบ Burn-in 2 ชั่วโมง',
        replacedParts: 'DDR4 8GB 3200MHz Kingston (1 แถว)',
        workDateTime: `${formatYMD(daysAgo(4))} 10:30 - 13:00 น.`,
        assignedAt: daysAgo(5),
        startedAt: daysAgo(4),
        submittedReviewAt: daysAgo(4),
        completedAt: daysAgo(3),
        createdAt: daysAgo(5),
        updatedAt: daysAgo(3),
      },
      {
        ticketCode: 'REP-2026-0002',
        userId: reporter2.id,
        technicianId: tech2.id,
        equipmentId: eqMap.get('PRN-OFF204-01') ?? null,
        categoryId: catMap.get('ปริ้นเตอร์และอุปกรณ์ต่อพ่วง') ?? null,
        locationId: locMap.get('OFF-204') ?? null,
        reporterName: reporter2.fullName,
        reporterCode: reporter2.memberCode || 'EMP-2041',
        reporterPhone: reporter2.phone || '086-778-9900',
        department: reporter2.department || 'ฝ่ายบัญชีและการเงิน',
        equipmentType: 'Printer',
        equipmentCode: 'PRN-OFF204-01',
        locationText: 'อาคารอำนวยการ ชั้น 2 - สำนักงานการเงินและบัญชี',
        problemTitle: 'เครื่องพิมพ์กระดาษติดบ่อยและขึ้นไฟแจ้งเตือน Error',
        problemDescription:
          'สั่งพิมพ์เอกสารใบเสร็จแล้วกระดาษค้างบริเวณชุดทำความร้อน มีรอยยับมุมขวาทุกครั้ง',
        reportedDate: formatYMD(daysAgo(2)),
        status: 'UNDER_REVIEW',
        priority: 'MEDIUM',
        diagnosisNote: 'ลูกยางดึงกระดาษเสื่อมสภาพและมีเศษกระดาษติดอยู่บริเวณ Fuser',
        repairSolution: 'นำเศษกระดาษที่ค้างออก ทำความสะอาดลูกยางและเปลี่ยน Pickup Roller ใหม่',
        replacedParts: 'HP Pickup Roller Kit (1 ชุด)',
        workDateTime: `${formatYMD(daysAgo(1))} 14:00 - 15:30 น.`,
        assignedAt: daysAgo(2),
        startedAt: daysAgo(1),
        submittedReviewAt: daysAgo(1),
        createdAt: daysAgo(2),
        updatedAt: daysAgo(1),
      },
      {
        ticketCode: 'REP-2026-0003',
        userId: reporter1.id,
        technicianId: tech1.id,
        equipmentId: eqMap.get('PC-LAB301-14') ?? null,
        categoryId: catMap.get('ซอฟต์แวร์และระบบปฏิบัติการ') ?? null,
        locationId: locMap.get('LAB-301') ?? null,
        reporterName: reporter1.fullName,
        reporterCode: reporter1.memberCode || 'STD-660142',
        reporterPhone: reporter1.phone || '089-112-3344',
        department: reporter1.department || 'สาขาวิทยาการคอมพิวเตอร์',
        equipmentType: 'Desktop PC',
        equipmentCode: 'PC-LAB301-14',
        locationText: 'อาคารเทคโนโลยี 1 ชั้น 3 - ห้องปฏิบัติการคอมพิวเตอร์ 301',
        problemTitle: 'ขึ้นจอฟ้า Blue Screen (CRITICAL_PROCESS_DIED) ระหว่างใช้งาน',
        problemDescription:
          'เปิดโปรแกรมพัฒนาซอฟต์แวร์ได้ประมาณ 10 นาทีแล้วเครื่องรีสตาร์ทเองพร้อมจอฟ้า',
        reportedDate: formatYMD(daysAgo(1)),
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        diagnosisNote: 'กำลังตรวจสอบสถานะ NVMe SSD และไฟล์ระบบ Windows ด้วย DISM/SFC',
        workDateTime: `${formatYMD(now)} 09:30 น.`,
        assignedAt: daysAgo(1),
        startedAt: now,
        createdAt: daysAgo(1),
        updatedAt: now,
      },
      {
        ticketCode: 'REP-2026-0004',
        userId: reporter2.id,
        technicianId: null,
        equipmentId: eqMap.get('NB-OFF204-03') ?? null,
        categoryId: catMap.get('ความปลอดภัยและไวรัส') ?? null,
        locationId: locMap.get('OFF-204') ?? null,
        reporterName: reporter2.fullName,
        reporterCode: reporter2.memberCode || 'EMP-2041',
        reporterPhone: reporter2.phone || '086-778-9900',
        department: reporter2.department || 'ฝ่ายบัญชีและการเงิน',
        equipmentType: 'Laptop',
        equipmentCode: 'NB-OFF204-03',
        locationText: 'อาคารอำนวยการ ชั้น 2 - สำนักงานการเงินและบัญชี',
        problemTitle: 'พบแจ้งเตือนไฟล์แปลกปลอมและเบราว์เซอร์เปิดหน้าต่างโฆษณาเอง',
        problemDescription:
          'หลังเสียบแฟลชไดรฟ์จากภายนอก ระบบแจ้งเตือนภัยคุกคามและเครื่องทำงานช้าลงมาก',
        reportedDate: formatYMD(now),
        status: 'PENDING',
        priority: 'URGENT',
        createdAt: now,
        updatedAt: now,
      },
      {
        ticketCode: 'REP-2026-0005',
        userId: reporter1.id,
        technicianId: tech2.id,
        equipmentId: eqMap.get('NET-LIB101-02') ?? null,
        categoryId: catMap.get('เครือข่ายและอินเทอร์เน็ต') ?? null,
        locationId: locMap.get('LIB-101') ?? null,
        reporterName: reporter1.fullName,
        reporterCode: reporter1.memberCode || 'STD-660142',
        reporterPhone: reporter1.phone || '089-112-3344',
        department: reporter1.department || 'สาขาวิทยาการคอมพิวเตอร์',
        equipmentType: 'Network Device',
        equipmentCode: 'NET-LIB101-02',
        locationText: 'อาคารศูนย์วิทยบริการ ชั้น 1 - ห้องสมุดดิจิทัลและสืบค้น',
        problemTitle: 'สัญญาณ Wi-Fi โซนสืบค้นหลุดบ่อยทุก 15 นาที',
        problemDescription:
          'นักศึกษาหลายคนเชื่อมต่อ Wi-Fi ได้แต่ไม่สามารถเข้าถึงอินเทอร์เน็ตได้ในโซนด้านใน',
        reportedDate: formatYMD(daysAgo(1)),
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        diagnosisNote: 'ตรวจสอบ Switch PoE พบพอร์ตเชื่อมต่อ AP มี Packet Loss 18% กำลังทดสอบเปลี่ยนสาย Patch Cord',
        workDateTime: `${formatYMD(now)} 11:00 น.`,
        assignedAt: daysAgo(1),
        startedAt: now,
        createdAt: daysAgo(1),
        updatedAt: now,
      },
      {
        ticketCode: 'REP-2026-0006',
        userId: reporter2.id,
        technicianId: null,
        equipmentId: eqMap.get('PRJ-LEC405-01') ?? null,
        categoryId: catMap.get('จอภาพและโปรเจคเตอร์') ?? null,
        locationId: locMap.get('LEC-405') ?? null,
        reporterName: reporter2.fullName,
        reporterCode: reporter2.memberCode || 'EMP-2041',
        reporterPhone: reporter2.phone || '086-778-9900',
        department: reporter2.department || 'ฝ่ายบัญชีและการเงิน',
        equipmentType: 'Projector',
        equipmentCode: 'PRJ-LEC405-01',
        locationText: 'อาคารเรียนรวม 4 ชั้น 4 - ห้องบรรยายรวม 405',
        problemTitle: 'โปรเจคเตอร์ไม่ขึ้นภาพจากโน้ตบุ๊ก (แจ้งซ้ำ)',
        problemDescription: 'พบว่าสาย HDMI ไม่ได้เสียบแน่นหลังตรวจสอบด้วยตนเอง จึงขอยกเลิกคำร้อง',
        reportedDate: formatYMD(daysAgo(3)),
        status: 'CANCELLED',
        priority: 'LOW',
        createdAt: daysAgo(3),
        updatedAt: daysAgo(3),
      },
    ])
    .onConflictDoNothing()
    .returning();

  // 6. Seed Repair Updates Timeline
  const adminUser = userByEmail.get('kzedx212@gmail.com');
  const repairMap = new Map(insertedRepairs.map((r) => [r.ticketCode, r]));

  const timelineRows: Array<typeof repairUpdates.$inferInsert> = [];

  const r1 = repairMap.get('REP-2026-0001');
  if (r1) {
    timelineRows.push(
      {
        repairRequestId: r1.id,
        updatedByUserId: reporter1.id,
        updatedByName: reporter1.fullName,
        updatedByRole: 'USER',
        previousStatus: null,
        newStatus: 'PENDING',
        note: 'ส่งคำร้องแจ้งซ่อมเข้าสู่ระบบเรียบร้อยแล้ว',
        createdAt: daysAgo(5),
      },
      {
        repairRequestId: r1.id,
        updatedByUserId: adminUser?.id ?? null,
        updatedByName: adminUser?.fullName || 'ผู้ดูแลระบบ',
        updatedByRole: 'ADMIN',
        previousStatus: 'PENDING',
        newStatus: 'IN_PROGRESS',
        note: 'มอบหมายงานให้ช่าง สมชาย วงศ์สุวรรณ (TECH-001) เข้าตรวจสอบ',
        createdAt: daysAgo(4),
      },
      {
        repairRequestId: r1.id,
        updatedByUserId: tech1User?.id ?? null,
        updatedByName: tech1User?.fullName || 'สมชาย วงศ์สุวรรณ',
        updatedByRole: 'TECHNICIAN',
        previousStatus: 'IN_PROGRESS',
        newStatus: 'UNDER_REVIEW',
        note: 'เปลี่ยนโมดูล RAM DDR4 8GB และทดสอบเสถียรภาพแล้ว ส่งงานรอผู้ดูแลตรวจสอบ',
        createdAt: daysAgo(4),
      },
      {
        repairRequestId: r1.id,
        updatedByUserId: adminUser?.id ?? null,
        updatedByName: adminUser?.fullName || 'ผู้ดูแลระบบ',
        updatedByRole: 'ADMIN',
        previousStatus: 'UNDER_REVIEW',
        newStatus: 'COMPLETED',
        note: 'ตรวจสอบความเรียบร้อยและปิดงานซ่อมเสร็จสมบูรณ์',
        createdAt: daysAgo(3),
      }
    );
  }

  const r2 = repairMap.get('REP-2026-0002');
  if (r2) {
    timelineRows.push(
      {
        repairRequestId: r2.id,
        updatedByUserId: reporter2.id,
        updatedByName: reporter2.fullName,
        updatedByRole: 'USER',
        previousStatus: null,
        newStatus: 'PENDING',
        note: 'สร้างคำร้องแจ้งซ่อมเครื่องพิมพ์สำนักงานการเงิน',
        createdAt: daysAgo(2),
      },
      {
        repairRequestId: r2.id,
        updatedByUserId: adminUser?.id ?? null,
        updatedByName: adminUser?.fullName || 'ผู้ดูแลระบบ',
        updatedByRole: 'ADMIN',
        previousStatus: 'PENDING',
        newStatus: 'IN_PROGRESS',
        note: 'มอบหมายงานให้ช่าง ณัฐพงษ์ ศรีวิไล (TECH-002)',
        createdAt: daysAgo(2),
      },
      {
        repairRequestId: r2.id,
        updatedByUserId: tech2User?.id ?? null,
        updatedByName: tech2User?.fullName || 'ณัฐพงษ์ ศรีวิไล',
        updatedByRole: 'TECHNICIAN',
        previousStatus: 'IN_PROGRESS',
        newStatus: 'UNDER_REVIEW',
        note: 'เปลี่ยนชุด Pickup Roller และทดสอบพิมพ์ 30 แผ่นผ่านปกติ รอตรวจรับงาน',
        createdAt: daysAgo(1),
      }
    );
  }

  const r3 = repairMap.get('REP-2026-0003');
  if (r3) {
    timelineRows.push(
      {
        repairRequestId: r3.id,
        updatedByUserId: reporter1.id,
        updatedByName: reporter1.fullName,
        updatedByRole: 'USER',
        previousStatus: null,
        newStatus: 'PENDING',
        note: 'แจ้งปัญหาจอฟ้า Blue Screen เครื่อง PC-LAB301-14',
        createdAt: daysAgo(1),
      },
      {
        repairRequestId: r3.id,
        updatedByUserId: tech1User?.id ?? null,
        updatedByName: tech1User?.fullName || 'สมชาย วงศ์สุวรรณ',
        updatedByRole: 'TECHNICIAN',
        previousStatus: 'PENDING',
        newStatus: 'IN_PROGRESS',
        note: 'รับงานและกำลังตรวจสอบสุขภาพ SSD และซ่อมแซมไฟล์ระบบ',
        createdAt: now,
      }
    );
  }

  const r4 = repairMap.get('REP-2026-0004');
  if (r4) {
    timelineRows.push({
      repairRequestId: r4.id,
      updatedByUserId: reporter2.id,
      updatedByName: reporter2.fullName,
      updatedByRole: 'USER',
      previousStatus: null,
      newStatus: 'PENDING',
      note: 'แจ้งเหตุด่วนพบไฟล์มัลแวร์บนโน้ตบุ๊กฝ่ายบัญชี รอเจ้าหน้าที่รับเรื่อง',
      createdAt: now,
    });
  }

  const r5 = repairMap.get('REP-2026-0005');
  if (r5) {
    timelineRows.push(
      {
        repairRequestId: r5.id,
        updatedByUserId: reporter1.id,
        updatedByName: reporter1.fullName,
        updatedByRole: 'USER',
        previousStatus: null,
        newStatus: 'PENDING',
        note: 'แจ้งปัญหาสัญญาณ Wi-Fi ห้องสมุดดิจิทัลหลุดบ่อย',
        createdAt: daysAgo(1),
      },
      {
        repairRequestId: r5.id,
        updatedByUserId: tech2User?.id ?? null,
        updatedByName: tech2User?.fullName || 'ณัฐพงษ์ ศรีวิไล',
        updatedByRole: 'TECHNICIAN',
        previousStatus: 'PENDING',
        newStatus: 'IN_PROGRESS',
        note: 'ตรวจสอบอุปกรณ์กระจายสัญญาณและท่อสาย LAN ที่ห้อง NOC',
        createdAt: now,
      }
    );
  }

  const r6 = repairMap.get('REP-2026-0006');
  if (r6) {
    timelineRows.push({
      repairRequestId: r6.id,
      updatedByUserId: reporter2.id,
      updatedByName: reporter2.fullName,
      updatedByRole: 'USER',
      previousStatus: 'PENDING',
      newStatus: 'CANCELLED',
      note: 'ผู้แจ้งขอยกเลิกคำร้องเนื่องจากแก้ไขสายเชื่อมต่อเบื้องต้นได้แล้ว',
      createdAt: daysAgo(3),
    });
  }

  if (timelineRows.length > 0) {
    await db.insert(repairUpdates).values(timelineRows);
  }

  // 7. Seed Initial Notifications for Admin & Sample Users
  if (adminUser && r4) {
    await db.insert(notifications).values([
      {
        userId: adminUser.id,
        repairRequestId: r4.id,
        ticketCode: r4.ticketCode,
        title: 'คำร้องแจ้งซ่อมใหม่ (เร่งด่วน)',
        message: `${r4.reporterName} แจ้งปัญหา ${r4.problemTitle} (${r4.equipmentCode})`,
        type: 'NEW_REQUEST',
        isRead: false,
      },
      ...(r2
        ? [
            {
              userId: adminUser.id,
              repairRequestId: r2.id,
              ticketCode: r2.ticketCode,
              title: 'ช่างส่งงานรอการตรวจสอบ',
              message: `คำร้อง ${r2.ticketCode} (${r2.equipmentCode}) ซ่อมเสร็จและส่งรอตรวจรับงานแล้ว`,
              type: 'UNDER_REVIEW',
              isRead: false,
            },
          ]
        : []),
    ]);
  }
}

export async function ensureSeedData(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      console.error('Seed data initialization failed:', err);
    });
  }
  await seedPromise;
}
