import React from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  Wrench,
  XCircle,
} from 'lucide-react';
import type { PriorityLevel, RepairStatus, UserRole } from '../types.ts';

export const STATUS_META: Record<
  RepairStatus,
  {
    label: string;
    textColor: string;
    surfaceBg: string;
    barColor: string;
    stepIndex: number;
  }
> = {
  PENDING: {
    label: 'รอรับเรื่อง',
    textColor: 'text-amber-400',
    surfaceBg: 'bg-amber-500/10',
    barColor: 'bg-amber-400',
    stepIndex: 1,
  },
  IN_PROGRESS: {
    label: 'กำลังดำเนินการ',
    textColor: 'text-[#FF6B1A]',
    surfaceBg: 'bg-[#FF6B1A]/12',
    barColor: 'bg-[#FF6B1A]',
    stepIndex: 2,
  },
  UNDER_REVIEW: {
    label: 'รอการตรวจสอบ',
    textColor: 'text-sky-400',
    surfaceBg: 'bg-sky-500/12',
    barColor: 'bg-sky-400',
    stepIndex: 3,
  },
  COMPLETED: {
    label: 'ดำเนินการเสร็จสิ้น',
    textColor: 'text-emerald-400',
    surfaceBg: 'bg-emerald-500/12',
    barColor: 'bg-emerald-400',
    stepIndex: 4,
  },
  CANCELLED: {
    label: 'ยกเลิก',
    textColor: 'text-neutral-400',
    surfaceBg: 'bg-neutral-500/12',
    barColor: 'bg-neutral-500',
    stepIndex: 0,
  },
};

export const PRIORITY_META: Record<
  PriorityLevel,
  { label: string; textColor: string }
> = {
  LOW: { label: 'ปกติ', textColor: 'text-neutral-400' },
  MEDIUM: { label: 'ปานกลาง', textColor: 'text-sky-400' },
  HIGH: { label: 'สูง', textColor: 'text-[#FF6B1A]' },
  URGENT: { label: 'เร่งด่วนมาก', textColor: 'text-rose-400' },
};

export const ROLE_LABELS: Record<UserRole, string> = {
  USER: 'ผู้แจ้งปัญหา',
  TECHNICIAN: 'ช่างซ่อมบำรุง',
  ADMIN: 'ผู้ดูแลระบบ',
};

export function StatusLabel({ status }: { status: RepairStatus }) {
  const meta = STATUS_META[status] || STATUS_META.PENDING;
  const Icon =
    status === 'PENDING'
      ? Clock
      : status === 'IN_PROGRESS'
      ? Wrench
      : status === 'UNDER_REVIEW'
      ? Eye
      : status === 'COMPLETED'
      ? CheckCircle2
      : XCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.textColor}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}

export function formatThaiDateTime(value?: string | null): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatThaiDate(value?: string | null): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}
