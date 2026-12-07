export type UserRole = 'USER' | 'TECHNICIAN' | 'ADMIN';

export type RepairStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'UNDER_REVIEW'
  | 'COMPLETED'
  | 'CANCELLED';

export type PriorityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface TechnicianProfile {
  id: number;
  userId: number;
  employeeCode: string;
  specialty: string;
  availabilityStatus: string;
  activeJobsCount: number;
  completedJobsCount: number;
}

export interface UserAccount {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  memberCode: string;
  phone: string;
  department: string;
  role: UserRole;
  isActive: boolean;
  avatarUrl: string;
  createdAt: string;
  technicianProfile?: TechnicianProfile | null;
}

export interface ProblemCategory {
  id: number;
  name: string;
  description: string;
  priorityDefault: PriorityLevel;
  slaHours: number;
  isActive: boolean;
}

export interface LocationItem {
  id: number;
  building: string;
  floor: string;
  roomName: string;
  roomCode: string;
  isActive: boolean;
}

export interface EquipmentItem {
  id: number;
  assetCode: string;
  name: string;
  equipmentType: string;
  brandModel: string;
  serialNumber: string;
  locationId: number | null;
  status: string;
}

export interface RepairUpdate {
  id: number;
  repairRequestId: number;
  updatedByUserId: number | null;
  updatedByName: string;
  updatedByRole: string;
  previousStatus: string | null;
  newStatus: RepairStatus;
  note: string;
  createdAt: string;
}

export interface RepairImage {
  id: number;
  repairRequestId: number;
  uploadedByUserId: number | null;
  imageStage: 'BEFORE' | 'AFTER';
  imageData: string;
  fileName: string;
  createdAt: string;
}

export interface RepairRequest {
  id: number;
  ticketCode: string;
  userId: number;
  technicianId: number | null;
  equipmentId: number | null;
  categoryId: number | null;
  locationId: number | null;
  reporterName: string;
  reporterCode: string;
  reporterPhone: string;
  department: string;
  equipmentType: string;
  equipmentCode: string;
  locationText: string;
  problemTitle: string;
  problemDescription: string;
  reportedDate: string;
  status: RepairStatus;
  priority: PriorityLevel;
  diagnosisNote: string;
  repairSolution: string;
  replacedParts: string;
  workDateTime: string;
  assignedAt: string | null;
  startedAt: string | null;
  submittedReviewAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  technician?: {
    id: number;
    userId?: number;
    employeeCode: string;
    specialty: string;
    fullName: string;
    phone?: string;
  } | null;
  categoryName?: string;
  updates?: RepairUpdate[];
  images?: RepairImage[];
}

export interface NotificationItem {
  id: number;
  userId: number;
  repairRequestId: number | null;
  ticketCode: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export interface SiteSettings {
  id: number;
  siteName: string;
  organizationName: string;
  supportEmail: string;
  supportPhone: string;
  serviceHours: string;
  announcementText: string;
}

export interface PublicOverview {
  stats: {
    total: number;
    PENDING: number;
    IN_PROGRESS: number;
    UNDER_REVIEW: number;
    COMPLETED: number;
    CANCELLED: number;
  };
  recentRepairs: Array<Partial<RepairRequest>>;
  categories: ProblemCategory[];
  locations: LocationItem[];
  equipment: EquipmentItem[];
  siteSettings: SiteSettings | null;
}
