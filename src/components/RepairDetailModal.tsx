import React from 'react';
import {
  Calendar,
  Cpu,
  MapPin,
  Phone,
  User,
  Wrench,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import type { RepairRequest } from '../types.ts';
import {
  formatThaiDateTime,
  PRIORITY_META,
  ROLE_LABELS,
  StatusLabel,
} from './StatusLabel.tsx';

interface RepairDetailModalProps {
  repair: RepairRequest | null;
  onClose: () => void;
}

export function RepairDetailModal({ repair, onClose }: RepairDetailModalProps) {
  if (!repair) return null;

  const beforeImages = (repair.images || []).filter(
    (img) => img.imageStage !== 'AFTER'
  );
  const afterImages = (repair.images || []).filter(
    (img) => img.imageStage === 'AFTER'
  );
  const priorityMeta = PRIORITY_META[repair.priority] || PRIORITY_META.MEDIUM;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="glass-panel relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดรายละเอียด"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="border-b border-white/10 pb-4 pr-10">
          <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-400">
            <span className="font-mono font-semibold text-[#FF6B1A] tabular-nums">
              {repair.ticketCode}
            </span>
            <span aria-hidden="true">·</span>
            <StatusLabel status={repair.status} />
            <span aria-hidden="true">·</span>
            <span className={priorityMeta.textColor}>
              ความเร่งด่วน: {priorityMeta.label}
            </span>
          </div>
          <h2 className="mt-2 font-display text-xl font-bold text-white">
            {repair.problemTitle}
          </h2>
        </div>

        {/* Info Grid */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2.5 rounded-lg border border-white/8 bg-white/[0.02] p-4 text-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-400">
              <User className="h-3.5 w-3.5 text-[#FF6B1A]" />
              <span>ข้อมูลผู้แจ้งปัญหา</span>
            </div>
            <p className="font-medium text-white">
              {repair.reporterName}{' '}
              <span className="font-mono text-xs text-neutral-400">
                ({repair.reporterCode})
              </span>
            </p>
            <p className="text-xs text-neutral-300">แผนก: {repair.department}</p>
            <p className="flex items-center gap-1.5 text-xs text-neutral-300">
              <Phone className="h-3.5 w-3.5 text-neutral-500" />
              <span className="font-mono">{repair.reporterPhone}</span>
            </p>
            <p className="flex items-center gap-1.5 text-xs text-neutral-400">
              <Calendar className="h-3.5 w-3.5 text-neutral-500" />
              <span>วันที่แจ้ง: {repair.reportedDate}</span>
            </p>
          </div>

          <div className="space-y-2.5 rounded-lg border border-white/8 bg-white/[0.02] p-4 text-sm">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-400">
              <Cpu className="h-3.5 w-3.5 text-[#FF6B1A]" />
              <span>อุปกรณ์และสถานที่</span>
            </div>
            <p className="font-medium text-white">
              {repair.equipmentType}{' '}
              <span className="font-mono text-xs text-[#FF6B1A]">
                ({repair.equipmentCode})
              </span>
            </p>
            <p className="flex items-start gap-1.5 text-xs text-neutral-300">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-500" />
              <span>{repair.locationText}</span>
            </p>
            <p className="flex items-center gap-1.5 text-xs text-neutral-300">
              <Wrench className="h-3.5 w-3.5 text-neutral-500" />
              <span>
                ช่างผู้รับผิดชอบ:{' '}
                {repair.technician ? (
                  <strong className="text-white">
                    {repair.technician.fullName} ({repair.technician.employeeCode})
                  </strong>
                ) : (
                  <span className="text-neutral-500">รอมอบหมาย</span>
                )}
              </span>
            </p>
          </div>
        </div>

        {/* Problem Description */}
        <div className="mt-4 rounded-lg border border-white/8 bg-white/[0.02] p-4">
          <h3 className="text-xs font-semibold text-neutral-400">
            รายละเอียดอาการเสีย
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-neutral-200">
            {repair.problemDescription}
          </p>
        </div>

        {/* Technician Work Result */}
        {(repair.diagnosisNote || repair.repairSolution || repair.replacedParts) && (
          <div className="mt-4 rounded-lg border border-[#FF6B1A]/25 bg-[#FF6B1A]/5 p-4 space-y-2">
            <h3 className="text-xs font-semibold text-[#FF6B1A]">
              บันทึกการตรวจสอบและการซ่อมบำรุง
            </h3>
            {repair.diagnosisNote && (
              <p className="text-sm text-neutral-200">
                <span className="text-neutral-400">ผลการตรวจสอบ: </span>
                {repair.diagnosisNote}
              </p>
            )}
            {repair.repairSolution && (
              <p className="text-sm text-neutral-200">
                <span className="text-neutral-400">วิธีการแก้ไข: </span>
                {repair.repairSolution}
              </p>
            )}
            {repair.replacedParts && (
              <p className="text-sm text-neutral-200">
                <span className="text-neutral-400">อะไหล่/อุปกรณ์ที่เปลี่ยน: </span>
                {repair.replacedParts}
              </p>
            )}
            {repair.workDateTime && (
              <p className="text-xs text-neutral-400">
                วันและเวลาที่ดำเนินการ: {repair.workDateTime}
              </p>
            )}
          </div>
        )}

        {/* Images */}
        {(beforeImages.length > 0 || afterImages.length > 0) && (
          <div className="mt-5 space-y-4">
            {beforeImages.length > 0 && (
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-neutral-400">
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>ภาพประกอบอาการเสีย ({beforeImages.length})</span>
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {beforeImages.map((img) => (
                    <img
                      key={img.id}
                      src={img.imageData}
                      alt={img.fileName || 'ภาพประกอบอาการเสีย'}
                      referrerPolicy="no-referrer"
                      className="h-32 w-full rounded-lg border border-white/10 object-cover"
                    />
                  ))}
                </div>
              </div>
            )}

            {afterImages.length > 0 && (
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>ภาพหลังดำเนินการซ่อม ({afterImages.length})</span>
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {afterImages.map((img) => (
                    <img
                      key={img.id}
                      src={img.imageData}
                      alt={img.fileName || 'ภาพหลังซ่อม'}
                      referrerPolicy="no-referrer"
                      className="h-32 w-full rounded-lg border border-emerald-500/20 object-cover"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Timeline */}
        <div className="mt-6">
          <h3 className="mb-3 text-xs font-semibold text-neutral-400">
            ประวัติความคืบหน้า (Timeline)
          </h3>
          <div className="space-y-3 border-l border-white/15 pl-4">
            {(repair.updates || []).map((u) => (
              <div key={u.id} className="relative">
                <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-sm bg-[#FF6B1A]" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusLabel status={u.newStatus} />
                  <span className="font-mono text-[11px] text-neutral-500 tabular-nums">
                    {formatThaiDateTime(u.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-neutral-200">{u.note}</p>
                <p className="mt-0.5 text-xs text-neutral-500">
                  โดย {u.updatedByName} (
                  {ROLE_LABELS[u.updatedByRole as keyof typeof ROLE_LABELS] ||
                    u.updatedByRole}
                  )
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
