import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  MapPin,
  Search,
  User,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { apiRequest } from '../lib/api.ts';
import type { RepairRequest } from '../types.ts';
import {
  formatThaiDateTime,
  ROLE_LABELS,
  STATUS_META,
  StatusLabel,
} from '../components/StatusLabel.tsx';

interface TrackingStatusPageProps {
  initialTicketCode?: string;
}

const SAMPLE_CODES = [
  'REP-2026-0001',
  'REP-2026-0002',
  'REP-2026-0003',
  'REP-2026-0004',
];

const PROGRESS_STAGES = [
  { key: 'PENDING', label: 'รอรับเรื่อง', icon: Clock },
  { key: 'IN_PROGRESS', label: 'กำลังดำเนินการ', icon: Wrench },
  { key: 'UNDER_REVIEW', label: 'รอการตรวจสอบ', icon: Eye },
  { key: 'COMPLETED', label: 'ดำเนินการเสร็จสิ้น', icon: CheckCircle2 },
] as const;

export function TrackingStatusPage({
  initialTicketCode = 'REP-2026-0001',
}: TrackingStatusPageProps) {
  const { user, refreshNotifications } = useAuth();
  const [searchInput, setSearchInput] = useState(initialTicketCode || 'REP-2026-0001');
  const [ticket, setTicket] = useState<RepairRequest | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const fetchTicket = async (code: string) => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<RepairRequest>(
        `/api/repairs/track/${encodeURIComponent(trimmed)}`
      );
      setTicket(data);
    } catch (err: unknown) {
      setTicket(null);
      setError(err instanceof Error ? err.message : 'ไม่พบคำร้องที่ค้นหา');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const target = initialTicketCode || 'REP-2026-0001';
    setSearchInput(target);
    fetchTicket(target);
  }, [initialTicketCode]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTicket(searchInput);
  };

  const handleCancelOwnTicket = async () => {
    if (!ticket) return;
    setCancelling(true);
    try {
      const updated = await apiRequest<RepairRequest>(
        `/api/repairs/${ticket.id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: 'CANCELLED',
            note: 'ผู้แจ้งขอยกเลิกคำร้องแจ้งซ่อม',
          }),
        }
      );
      setTicket(updated);
      await refreshNotifications();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถยกเลิกคำร้องได้');
    } finally {
      setCancelling(false);
    }
  };

  const activeStageIndex = ticket
    ? STATUS_META[ticket.status]?.stepIndex ?? 0
    : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      <div>
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
          ติดตามสถานะการแจ้งซ่อม
        </h1>
        <p className="mt-1 text-sm text-neutral-400">
          ค้นหาด้วยหมายเลขคำร้องเพื่อตรวจสอบความคืบหน้า ช่างผู้รับผิดชอบ และ Timeline การดำเนินงาน
        </p>
      </div>

      {/* Search Form */}
      <div className="glass-panel rounded-2xl p-5">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-neutral-500" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="กรอกหมายเลขคำร้อง เช่น REP-2026-0001"
              className="w-full rounded-lg border border-white/12 bg-black/45 py-2.5 pl-10 pr-4 font-mono text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="neon-glow-btn rounded-lg bg-[#FF6B1A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#F4510B] whitespace-nowrap shrink-0"
          >
            {loading ? 'กำลังค้นหา...' : 'ค้นหาสถานะ'}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-neutral-400">
          <span>ตัวอย่างหมายเลขคำร้อง:</span>
          {SAMPLE_CODES.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setSearchInput(code);
                fetchTicket(code);
              }}
              className={`rounded-md px-2.5 py-1 font-mono transition-colors ${
                searchInput.toUpperCase() === code
                  ? 'bg-[#FF6B1A]/20 text-[#FF6B1A]'
                  : 'bg-white/5 text-neutral-300 hover:bg-white/10'
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      {ticket && (
        <div className="space-y-6">
          {/* Header & Progress Bar */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-400">
                  <span className="font-mono text-sm font-bold text-[#FF6B1A] tabular-nums">
                    {ticket.ticketCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>แจ้งเมื่อ {ticket.reportedDate}</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-white">
                  {ticket.problemTitle}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-white/10 bg-white/5 px-3.5 py-2">
                  <StatusLabel status={ticket.status} />
                </div>
                {user &&
                  user.id === ticket.userId &&
                  ticket.status === 'PENDING' && (
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={handleCancelOwnTicket}
                      className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                    >
                      {cancelling ? 'กำลังยกเลิก...' : 'ยกเลิกคำร้อง'}
                    </button>
                  )}
              </div>
            </div>

            {/* 4-Stage Visual Progress */}
            {ticket.status === 'CANCELLED' ? (
              <div className="mt-5 flex items-center gap-3 rounded-xl border border-neutral-500/30 bg-neutral-500/10 p-4 text-sm text-neutral-300">
                <XCircle className="h-5 w-5 text-neutral-400" />
                <span>คำร้องแจ้งซ่อมนี้ถูกยกเลิกแล้ว</span>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {PROGRESS_STAGES.map((stage, idx) => {
                  const stageNum = idx + 1;
                  const reached = activeStageIndex >= stageNum;
                  const isCurrent = activeStageIndex === stageNum;
                  const Icon = stage.icon;
                  return (
                    <div
                      key={stage.key}
                      className={`rounded-xl border p-3.5 transition-colors ${
                        isCurrent
                          ? 'border-[#FF6B1A]/60 bg-[#FF6B1A]/12'
                          : reached
                          ? 'border-emerald-500/35 bg-emerald-500/10'
                          : 'border-white/8 bg-white/[0.02] opacity-55'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs text-neutral-400">
                          0{stageNum}
                        </span>
                        <Icon
                          className={`h-4 w-4 ${
                            isCurrent
                              ? 'text-[#FF6B1A]'
                              : reached
                              ? 'text-emerald-400'
                              : 'text-neutral-500'
                          }`}
                        />
                      </div>
                      <p className="mt-2 text-sm font-semibold text-white">
                        {stage.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Info Cards */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="glass-panel space-y-3 rounded-2xl p-6 text-sm">
              <h3 className="font-semibold text-white">ข้อมูลคำร้องและอุปกรณ์</h3>
              <div className="space-y-2 text-neutral-300">
                <p className="flex items-center gap-2">
                  <User className="h-4 w-4 text-[#FF6B1A]" />
                  <span>
                    ผู้แจ้ง: <strong className="text-white">{ticket.reporterName}</strong>{' '}
                    ({ticket.reporterCode})
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-[#FF6B1A]" />
                  <span>
                    อุปกรณ์:{' '}
                    <strong className="text-white">{ticket.equipmentType}</strong> ·{' '}
                    <span className="font-mono text-[#FF6B1A]">
                      {ticket.equipmentCode}
                    </span>
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B1A]" />
                  <span>สถานที่: {ticket.locationText}</span>
                </p>
              </div>
              <div className="border-t border-white/10 pt-3">
                <p className="text-xs text-neutral-400">รายละเอียดปัญหา</p>
                <p className="mt-1 leading-relaxed text-neutral-200">
                  {ticket.problemDescription}
                </p>
              </div>
            </div>

            <div className="glass-panel space-y-3 rounded-2xl p-6 text-sm">
              <h3 className="font-semibold text-white">
                ช่างผู้รับผิดชอบและบันทึกการแก้ไข
              </h3>
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FF6B1A]/15 text-[#FF6B1A]">
                  <Wrench className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-white">
                    {ticket.technician
                      ? ticket.technician.fullName
                      : 'ยังไม่ได้มอบหมายช่าง'}
                  </p>
                  <p className="text-xs text-neutral-400">
                    {ticket.technician
                      ? `${ticket.technician.employeeCode} · ${ticket.technician.specialty}`
                      : 'ผู้ดูแลระบบกำลังตรวจสอบและจัดสรรช่างผู้เชี่ยวชาญ'}
                  </p>
                </div>
              </div>

              {ticket.diagnosisNote && (
                <div>
                  <p className="text-xs text-neutral-400">ผลการตรวจสอบ</p>
                  <p className="mt-0.5 text-neutral-200">{ticket.diagnosisNote}</p>
                </div>
              )}
              {ticket.repairSolution && (
                <div>
                  <p className="text-xs text-neutral-400">วิธีการแก้ไข</p>
                  <p className="mt-0.5 text-neutral-200">{ticket.repairSolution}</p>
                </div>
              )}
              {ticket.replacedParts && (
                <div>
                  <p className="text-xs text-neutral-400">อุปกรณ์ / อะไหล่ที่เปลี่ยน</p>
                  <p className="mt-0.5 text-[#FF6B1A]">{ticket.replacedParts}</p>
                </div>
              )}
            </div>
          </div>

          {/* Timeline */}
          <div className="glass-panel rounded-2xl p-6">
            <h3 className="font-display text-lg font-bold text-white">
              Timeline ความคืบหน้าการซ่อม
            </h3>
            <div className="mt-5 space-y-5 border-l border-white/15 pl-5">
              {(ticket.updates || []).map((u) => (
                <div key={u.id} className="relative">
                  <span className="absolute -left-[26px] top-1.5 h-3 w-3 rounded-sm bg-[#FF6B1A]" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusLabel status={u.newStatus} />
                    <span className="font-mono text-xs text-neutral-400 tabular-nums">
                      {formatThaiDateTime(u.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-neutral-200">{u.note}</p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    ผู้ดำเนินการ: {u.updatedByName} (
                    {ROLE_LABELS[u.updatedByRole as keyof typeof ROLE_LABELS] ||
                      u.updatedByRole}
                    )
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Images if any */}
          {ticket.images && ticket.images.length > 0 && (
            <div className="glass-panel rounded-2xl p-6">
              <h3 className="mb-4 font-display text-lg font-bold text-white">
                รูปภาพประกอบการแจ้งซ่อมและหลังการซ่อม
              </h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {ticket.images.map((img) => (
                  <div
                    key={img.id}
                    className="overflow-hidden rounded-xl border border-white/10"
                  >
                    <img
                      src={img.imageData}
                      alt={img.fileName || 'ภาพประกอบ'}
                      referrerPolicy="no-referrer"
                      className="h-36 w-full object-cover"
                    />
                    <div className="bg-black/60 px-2.5 py-1.5 text-xs text-neutral-300">
                      {img.imageStage === 'AFTER' ? 'ภาพหลังซ่อม' : 'ภาพก่อนซ่อม'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
