import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  ImagePlus,
  Play,
  Send,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { apiRequest, compressImageFile } from '../lib/api.ts';
import type { RepairRequest, TechnicianProfile } from '../types.ts';
import { StatusLabel } from '../components/StatusLabel.tsx';
import { RepairDetailModal } from '../components/RepairDetailModal.tsx';
import { AnimatedCounter } from '../components/AnimatedCounter.tsx';

export function TechnicianDashboardPage() {
  const { user, refreshNotifications } = useAuth();
  const [technician, setTechnician] = useState<TechnicianProfile | null>(null);
  const [assignedJobs, setAssignedJobs] = useState<RepairRequest[]>([]);
  const [unassignedQueue, setUnassignedQueue] = useState<RepairRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'assigned' | 'queue' | 'completed'>('assigned');

  // Work log modal state
  const [editingJob, setEditingJob] = useState<RepairRequest | null>(null);
  const [diagnosisNote, setDiagnosisNote] = useState('');
  const [repairSolution, setRepairSolution] = useState('');
  const [replacedParts, setReplacedParts] = useState('');
  const [workDateTime, setWorkDateTime] = useState('');
  const [workStatusNote, setWorkStatusNote] = useState('');
  const [afterImages, setAfterImages] = useState<
    Array<{ imageData: string; fileName: string }>
  >([]);
  const [saving, setSaving] = useState(false);

  const [detailRepair, setDetailRepair] = useState<RepairRequest | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{
        technician: TechnicianProfile | null;
        assignedJobs: RepairRequest[];
        unassignedQueue: RepairRequest[];
      }>('/api/technician/dashboard');
      setTechnician(data.technician);
      setAssignedJobs(data.assignedJobs);
      setUnassignedQueue(data.unassignedQueue);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดงานช่างได้');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && (user.role === 'TECHNICIAN' || user.role === 'ADMIN')) {
      loadDashboard();
    }
  }, [user, loadDashboard]);

  const handleQuickStatus = async (
    job: RepairRequest,
    nextStatus: 'IN_PROGRESS' | 'UNDER_REVIEW' | 'COMPLETED',
    note: string
  ) => {
    setError('');
    try {
      await apiRequest(`/api/repairs/${job.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, note }),
      });
      await loadDashboard();
      await refreshNotifications();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'อัปเดตสถานะไม่สำเร็จ');
    }
  };

  const openWorkModal = (job: RepairRequest) => {
    setEditingJob(job);
    setDiagnosisNote(job.diagnosisNote || '');
    setRepairSolution(job.repairSolution || '');
    setReplacedParts(job.replacedParts || '');
    setWorkDateTime(
      job.workDateTime ||
        new Intl.DateTimeFormat('th-TH', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date())
    );
    setWorkStatusNote('');
    setAfterImages([]);
  };

  const handleUploadAfterImages = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files) return;
    const list: Array<{ imageData: string; fileName: string }> = [];
    for (const file of Array.from(files).slice(0, 4 - afterImages.length)) {
      if (!file.type.startsWith('image/')) continue;
      const compressed = await compressImageFile(file);
      list.push(compressed);
    }
    setAfterImages((prev) => [...prev, ...list].slice(0, 4));
    e.target.value = '';
  };

  const handleSaveWork = async (targetStatus?: 'UNDER_REVIEW' | 'COMPLETED') => {
    if (!editingJob) return;
    setSaving(true);
    setError('');
    try {
      const nextStatus = targetStatus || editingJob.status;
      const defaultNote =
        targetStatus === 'UNDER_REVIEW'
          ? 'ช่างบันทึกผลการซ่อมและส่งงานรอการตรวจสอบ'
          : targetStatus === 'COMPLETED'
          ? 'ดำเนินการซ่อมและปิดงานเสร็จสิ้น'
          : 'บันทึกผลการตรวจสอบและรายละเอียดการแก้ไข';

      await apiRequest(`/api/repairs/${editingJob.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          diagnosisNote,
          repairSolution,
          replacedParts,
          workDateTime,
          note: workStatusNote.trim() || defaultNote,
          images: afterImages,
        }),
      });
      setEditingJob(null);
      await loadDashboard();
      await refreshNotifications();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'บันทึกผลการซ่อมไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  const openDetail = async (id: number) => {
    try {
      const full = await apiRequest<RepairRequest>(`/api/repairs/${id}`);
      setDetailRepair(full);
    } catch {
      // ignore
    }
  };

  if (!user || (user.role !== 'TECHNICIAN' && user.role !== 'ADMIN')) {
    return (
      <div className="glass-panel mx-auto max-w-xl rounded-2xl p-8 text-center">
        <Wrench className="mx-auto h-10 w-10 text-[#FF6B1A]" />
        <h2 className="mt-3 font-display text-xl font-bold text-white">
          พื้นที่สำหรับช่างซ่อมบำรุง
        </h2>
        <p className="mt-2 text-sm text-neutral-400">
          กรุณาเข้าสู่ระบบด้วยบัญชีที่มีสิทธิ์ช่างซ่อม (Technician) หรือผู้ดูแลระบบ (Admin)
        </p>
      </div>
    );
  }

  const activeAssigned = assignedJobs.filter(
    (j) => j.status !== 'COMPLETED' && j.status !== 'CANCELLED'
  );
  const completedHistory = assignedJobs.filter(
    (j) => j.status === 'COMPLETED' || j.status === 'CANCELLED'
  );

  const displayedJobs =
    tab === 'assigned'
      ? activeAssigned
      : tab === 'queue'
      ? unassignedQueue
      : completedHistory;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#FF6B1A]">
            {technician
              ? `${technician.employeeCode} · ${technician.specialty}`
              : 'ศูนย์ควบคุมงานช่างซ่อมบำรุง'}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            จัดการงานซ่อมของช่าง
          </h1>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-panel rounded-xl p-5">
          <span className="text-xs text-neutral-400">งานที่ได้รับมอบหมาย</span>
          <p className="mt-2 font-mono text-3xl font-bold text-white">
            <AnimatedCounter value={activeAssigned.length} />
          </p>
        </div>
        <div className="glass-panel rounded-xl p-5">
          <span className="text-xs text-[#FF6B1A]">กำลังซ่อมบำรุง</span>
          <p className="mt-2 font-mono text-3xl font-bold text-white">
            <AnimatedCounter
              value={
                activeAssigned.filter((j) => j.status === 'IN_PROGRESS').length
              }
            />
          </p>
        </div>
        <div className="glass-panel rounded-xl p-5">
          <span className="text-xs text-sky-400">รอผู้ดูแลตรวจสอบ</span>
          <p className="mt-2 font-mono text-3xl font-bold text-white">
            <AnimatedCounter
              value={
                activeAssigned.filter((j) => j.status === 'UNDER_REVIEW').length
              }
            />
          </p>
        </div>
        <div className="glass-panel rounded-xl p-5">
          <span className="text-xs text-emerald-400">งานซ่อมที่ปิดแล้ว</span>
          <p className="mt-2 font-mono text-3xl font-bold text-white">
            <AnimatedCounter value={completedHistory.length} />
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-white/5 p-1 w-fit">
        <button
          type="button"
          onClick={() => setTab('assigned')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'assigned'
              ? 'bg-[#FF6B1A] text-white'
              : 'text-neutral-300 hover:text-white'
          }`}
        >
          งานที่ได้รับมอบหมาย ({activeAssigned.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('queue')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'queue'
              ? 'bg-[#FF6B1A] text-white'
              : 'text-neutral-300 hover:text-white'
          }`}
        >
          งานรอรับเข้าคิว ({unassignedQueue.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('completed')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'completed'
              ? 'bg-[#FF6B1A] text-white'
              : 'text-neutral-300 hover:text-white'
          }`}
        >
          ประวัติการซ่อมของฉัน ({completedHistory.length})
        </button>
      </div>

      {/* Job List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-xl bg-white/5" />
          ))}
        </div>
      ) : displayedJobs.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-neutral-400">
          ไม่มีรายการงานซ่อมในหมวดหมู่นี้
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {displayedJobs.map((job) => (
            <div
              key={job.id}
              className="glass-panel rounded-2xl p-5 transition-colors hover:border-white/20"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="font-mono font-bold text-[#FF6B1A] tabular-nums">
                      {job.ticketCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <StatusLabel status={job.status} />
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-neutral-400">
                      แจ้งเมื่อ {job.reportedDate}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-white">
                    {job.problemTitle}
                  </h3>
                  <p className="text-sm text-neutral-300">
                    {job.problemDescription}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-neutral-400">
                    <span>
                      อุปกรณ์: <strong className="text-neutral-200">{job.equipmentType}</strong>{' '}
                      ({job.equipmentCode})
                    </span>
                    <span>สถานที่: {job.locationText}</span>
                    <span>ผู้แจ้ง: {job.reporterName}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openDetail(job.id)}
                    className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-neutral-200 hover:bg-white/10 whitespace-nowrap"
                  >
                    ดูรายละเอียด
                  </button>

                  {job.status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickStatus(
                          job,
                          'IN_PROGRESS',
                          `ช่าง ${user.fullName} รับงานและเริ่มดำเนินการตรวจสอบ`
                        )
                      }
                      className="neon-glow-btn inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B1A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#F4510B] whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>รับงาน / เริ่มดำเนินการ</span>
                    </button>
                  )}

                  {(job.status === 'IN_PROGRESS' || job.status === 'UNDER_REVIEW') && (
                    <button
                      type="button"
                      onClick={() => openWorkModal(job)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF6B1A]/50 bg-[#FF6B1A]/15 px-3.5 py-2 text-xs font-semibold text-[#FF6B1A] hover:bg-[#FF6B1A]/25 whitespace-nowrap"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      <span>บันทึกผลการซ่อม</span>
                    </button>
                  )}

                  {job.status === 'IN_PROGRESS' && (
                    <button
                      type="button"
                      onClick={() => openWorkModal(job)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500 whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>ส่งงานตรวจสอบ</span>
                    </button>
                  )}

                  {job.status === 'UNDER_REVIEW' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickStatus(
                          job,
                          'COMPLETED',
                          'ตรวจสอบผลการซ่อมเรียบร้อย ปิดงานเสร็จสมบูรณ์'
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 whitespace-nowrap"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>ปิดงานเมื่อซ่อมเสร็จ</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Technician Work Log Modal */}
      {editingJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-panel relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setEditingJob(null)}
              aria-label="ปิด"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <p className="font-mono text-xs text-[#FF6B1A]">
              {editingJob.ticketCode} · {editingJob.equipmentCode}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-white">
              บันทึกผลการตรวจสอบและซ่อมบำรุง
            </h2>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-300">
                  ผลการตรวจสอบ (Diagnosis)
                </label>
                <textarea
                  rows={2}
                  value={diagnosisNote}
                  onChange={(e) => setDiagnosisNote(e.target.value)}
                  placeholder="ระบุสาเหตุของปัญหาที่ตรวจพบ..."
                  className="w-full rounded-lg border border-white/12 bg-black/40 p-3 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-300">
                  วิธีการแก้ไข (Repair Solution)
                </label>
                <textarea
                  rows={2}
                  value={repairSolution}
                  onChange={(e) => setRepairSolution(e.target.value)}
                  placeholder="อธิบายขั้นตอนการแก้ไขหรือทดสอบการทำงาน..."
                  className="w-full rounded-lg border border-white/12 bg-black/40 p-3 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-300">
                    อุปกรณ์หรืออะไหล่ที่เปลี่ยน
                  </label>
                  <input
                    type="text"
                    value={replacedParts}
                    onChange={(e) => setReplacedParts(e.target.value)}
                    placeholder="เช่น RAM DDR4 8GB / ไม่มี"
                    className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-300">
                    วันและเวลาที่ดำเนินการ
                  </label>
                  <input
                    type="text"
                    value={workDateTime}
                    onChange={(e) => setWorkDateTime(e.target.value)}
                    className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2.5 text-sm text-white focus:border-[#FF6B1A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-300">
                  หมายเหตุถึงผู้แจ้ง / ผู้ตรวจสอบ
                </label>
                <input
                  type="text"
                  value={workStatusNote}
                  onChange={(e) => setWorkStatusNote(e.target.value)}
                  placeholder="สรุปข้อความสำหรับแจ้งใน Timeline..."
                  className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-300">
                  แนบภาพหลังซ่อม (สูงสุด 4 รูป)
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-white/20 bg-black/25 px-4 py-3 text-xs font-medium text-neutral-300 hover:border-[#FF6B1A]/60">
                  <ImagePlus className="h-4 w-4 text-[#FF6B1A]" />
                  <span>เลือกรูปภาพหลังซ่อม</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleUploadAfterImages}
                    className="hidden"
                  />
                </label>
                {afterImages.length > 0 && (
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {afterImages.map((img, i) => (
                      <div key={i} className="relative overflow-hidden rounded-lg">
                        <img
                          src={img.imageData}
                          alt={img.fileName}
                          referrerPolicy="no-referrer"
                          className="h-16 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setAfterImages((prev) =>
                              prev.filter((_, idx) => idx !== i)
                            )
                          }
                          className="absolute right-1 top-1 rounded bg-black/75 p-1 text-white"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveWork()}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
              >
                บันทึกข้อมูลไว้ก่อน
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveWork('UNDER_REVIEW')}
                className="neon-glow-btn rounded-lg bg-[#FF6B1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F4510B]"
              >
                {saving ? 'กำลังบันทึก...' : 'ส่งงานรอตรวจสอบ'}
              </button>
            </div>
          </div>
        </div>
      )}

      <RepairDetailModal
        repair={detailRepair}
        onClose={() => setDetailRepair(null)}
      />
    </div>
  );
}
