import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// 1. users – ข้อมูลผู้ใช้งาน
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  fullName: text('full_name').notNull(),
  memberCode: text('member_code').default(''),
  phone: text('phone').default(''),
  department: text('department').default(''),
  role: text('role').notNull().default('USER'), // USER | TECHNICIAN | ADMIN
  isActive: boolean('is_active').notNull().default(true),
  avatarUrl: text('avatar_url').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. technicians – ข้อมูลช่างซ่อม
export const technicians = pgTable('technicians', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  employeeCode: text('employee_code').notNull(),
  specialty: text('specialty').notNull(),
  availabilityStatus: text('availability_status').notNull().default('AVAILABLE'), // AVAILABLE | BUSY | OFF_DUTY
  activeJobsCount: integer('active_jobs_count').notNull().default(0),
  completedJobsCount: integer('completed_jobs_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 6. locations – ข้อมูลสถานที่และห้อง
export const locations = pgTable('locations', {
  id: serial('id').primaryKey(),
  building: text('building').notNull(),
  floor: text('floor').notNull(),
  roomName: text('room_name').notNull(),
  roomCode: text('room_code').notNull().unique(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 5. problem_categories – ประเภทปัญหา
export const problemCategories = pgTable('problem_categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description').default(''),
  priorityDefault: text('priority_default').notNull().default('MEDIUM'), // LOW | MEDIUM | HIGH | URGENT
  slaHours: integer('sla_hours').notNull().default(24),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 4. equipment – ข้อมูลอุปกรณ์
export const equipment = pgTable('equipment', {
  id: serial('id').primaryKey(),
  assetCode: text('asset_code').notNull().unique(),
  name: text('name').notNull(),
  equipmentType: text('equipment_type').notNull(),
  brandModel: text('brand_model').default(''),
  serialNumber: text('serial_number').default(''),
  locationId: integer('location_id').references(() => locations.id, {
    onDelete: 'set null',
  }),
  status: text('status').notNull().default('NORMAL'), // NORMAL | UNDER_REPAIR | RETIRED
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 3. repair_requests – ข้อมูลคำร้องแจ้งซ่อม
export const repairRequests = pgTable('repair_requests', {
  id: serial('id').primaryKey(),
  ticketCode: text('ticket_code').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  technicianId: integer('technician_id').references(() => technicians.id, {
    onDelete: 'set null',
  }),
  equipmentId: integer('equipment_id').references(() => equipment.id, {
    onDelete: 'set null',
  }),
  categoryId: integer('category_id').references(() => problemCategories.id, {
    onDelete: 'set null',
  }),
  locationId: integer('location_id').references(() => locations.id, {
    onDelete: 'set null',
  }),
  reporterName: text('reporter_name').notNull(),
  reporterCode: text('reporter_code').notNull(),
  reporterPhone: text('reporter_phone').notNull(),
  department: text('department').notNull(),
  equipmentType: text('equipment_type').notNull(),
  equipmentCode: text('equipment_code').notNull(),
  locationText: text('location_text').notNull(),
  problemTitle: text('problem_title').notNull(),
  problemDescription: text('problem_description').notNull(),
  reportedDate: text('reported_date').notNull(), // YYYY-MM-DD
  status: text('status').notNull().default('PENDING'), // PENDING | IN_PROGRESS | UNDER_REVIEW | COMPLETED | CANCELLED
  priority: text('priority').notNull().default('MEDIUM'),
  diagnosisNote: text('diagnosis_note').default(''),
  repairSolution: text('repair_solution').default(''),
  replacedParts: text('replaced_parts').default(''),
  workDateTime: text('work_date_time').default(''),
  assignedAt: timestamp('assigned_at'),
  startedAt: timestamp('started_at'),
  submittedReviewAt: timestamp('submitted_review_at'),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 7. repair_updates – ประวัติการเปลี่ยนสถานะ
export const repairUpdates = pgTable('repair_updates', {
  id: serial('id').primaryKey(),
  repairRequestId: integer('repair_request_id')
    .references(() => repairRequests.id, { onDelete: 'cascade' })
    .notNull(),
  updatedByUserId: integer('updated_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  updatedByName: text('updated_by_name').notNull(),
  updatedByRole: text('updated_by_role').notNull(),
  previousStatus: text('previous_status'),
  newStatus: text('new_status').notNull(),
  note: text('note').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 8. repair_images – รูปภาพประกอบการซ่อม
export const repairImages = pgTable('repair_images', {
  id: serial('id').primaryKey(),
  repairRequestId: integer('repair_request_id')
    .references(() => repairRequests.id, { onDelete: 'cascade' })
    .notNull(),
  uploadedByUserId: integer('uploaded_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  imageStage: text('image_stage').notNull().default('BEFORE'), // BEFORE | AFTER
  imageData: text('image_data').notNull(),
  fileName: text('file_name').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 9. notifications – ข้อมูลการแจ้งเตือน
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  repairRequestId: integer('repair_request_id').references(
    () => repairRequests.id,
    { onDelete: 'cascade' }
  ),
  ticketCode: text('ticket_code').default(''),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').notNull().default('STATUS_CHANGE'),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 10. site_settings – การตั้งค่าข้อมูลเว็บไซต์สำหรับผู้ดูแลระบบ
export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  siteName: text('site_name').notNull().default('ITCare Nexus'),
  organizationName: text('organization_name')
    .notNull()
    .default('ศูนย์บริการซ่อมบำรุงคอมพิวเตอร์และเทคโนโลยีสารสนเทศ'),
  supportEmail: text('support_email').notNull().default('support@itcare.local'),
  supportPhone: text('support_phone').notNull().default('02-555-0199 ต่อ 101'),
  serviceHours: text('service_hours')
    .notNull()
    .default('จันทร์ - ศุกร์ เวลา 08:30 - 17:30 น.'),
  announcementText: text('announcement_text')
    .notNull()
    .default('ระบบแจ้งปัญหาคอมพิวเตอร์ออนไลน์ เปิดให้บริการแจ้งซ่อมและติดตามสถานะตลอด 24 ชั่วโมง'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  technicianProfile: one(technicians, {
    fields: [users.id],
    references: [technicians.userId],
  }),
  repairRequests: many(repairRequests),
  notifications: many(notifications),
}));

export const techniciansRelations = relations(technicians, ({ one, many }) => ({
  user: one(users, {
    fields: [technicians.userId],
    references: [users.id],
  }),
  assignedRepairs: many(repairRequests),
}));

export const locationsRelations = relations(locations, ({ many }) => ({
  equipment: many(equipment),
  repairRequests: many(repairRequests),
}));

export const problemCategoriesRelations = relations(
  problemCategories,
  ({ many }) => ({
    repairRequests: many(repairRequests),
  })
);

export const equipmentRelations = relations(equipment, ({ one, many }) => ({
  location: one(locations, {
    fields: [equipment.locationId],
    references: [locations.id],
  }),
  repairRequests: many(repairRequests),
}));

export const repairRequestsRelations = relations(
  repairRequests,
  ({ one, many }) => ({
    reporter: one(users, {
      fields: [repairRequests.userId],
      references: [users.id],
    }),
    technician: one(technicians, {
      fields: [repairRequests.technicianId],
      references: [technicians.id],
    }),
    equipmentItem: one(equipment, {
      fields: [repairRequests.equipmentId],
      references: [equipment.id],
    }),
    category: one(problemCategories, {
      fields: [repairRequests.categoryId],
      references: [problemCategories.id],
    }),
    location: one(locations, {
      fields: [repairRequests.locationId],
      references: [locations.id],
    }),
    updates: many(repairUpdates),
    images: many(repairImages),
    notifications: many(notifications),
  })
);

export const repairUpdatesRelations = relations(repairUpdates, ({ one }) => ({
  repairRequest: one(repairRequests, {
    fields: [repairUpdates.repairRequestId],
    references: [repairRequests.id],
  }),
  updatedBy: one(users, {
    fields: [repairUpdates.updatedByUserId],
    references: [users.id],
  }),
}));

export const repairImagesRelations = relations(repairImages, ({ one }) => ({
  repairRequest: one(repairRequests, {
    fields: [repairImages.repairRequestId],
    references: [repairRequests.id],
  }),
  uploadedBy: one(users, {
    fields: [repairImages.uploadedByUserId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  repairRequest: one(repairRequests, {
    fields: [notifications.repairRequestId],
    references: [repairRequests.id],
  }),
}));
