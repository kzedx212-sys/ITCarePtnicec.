import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { apiRequest, compressImageFile } from '../lib/api.ts';
import type { PublicOverview, RepairRequest } from '../types.ts';
import type { AppPage } from './HomePage.tsx';

interface ReportProblemPageProps {
  overview: PublicOverview | null;
  onNavigate: (page: AppPage, ticketCode?: string) => void;
  onCreated: () => void;
}

const EQUIPMENT_TYPES = [
  'Desktop PC',
  'Laptop',
  'Monitor',
  'Printer',
  'Projector',
  'Network Device',
  'อุปกรณ์ต่อพ่วงอื่นๆ',
];

export function ReportProblemPage({
  overview,
  onNavigate,
  onCreated,
}: ReportProblemPageProps) {
  const { user, setAuthModalOpen, refreshNotifications } = useAuth();

  const today = new Date().toISOString().slice(0, 10);

  const [reporterName, setReporterName] = useState('');
  const [reporterCode, setReporterCode] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [department, setDepartment] = useState('');
  const [equipmentId, setEquipmentId] = useState<string>('');
  const [equipmentType, setEquipmentType] = useState('Desktop PC');
  const [equipmentCode, setEquipmentCode] = useState('');
  const [locationId, setLocationId] = useState<string>('');
  const [locationText, setLocationText] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [problemTitle, setProblemTitle] = useState('');
  const [problemDescription, setProblemDescription] = useState('');
  const [reportedDate, setReportedDate] = useState(today);
  const [images, setImages] = useState<Array<{ imageData: string; fileName: string }>>([]);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdTicket, setCreatedTicket] = useState<RepairRequest | null>(null);

  useEffect(() => {
    if (user) {
      setReporterName((prev) => prev || user.fullName || '');
      setReporterCode((prev) => prev || user.memberCode || '');
      setReporterPhone((prev) => prev || user.phone || '');
      setDepartment((prev) => prev || user.department || '');
    }
  }, [user]);

  const handleSelectEquipment = (selectedId: string) => {
    setEquipmentId(selectedId);
    if (!selectedId) return;
    const item = overview?.equipment.find((e) => String(e.id) === selectedId);
    if (item) {
      setEquipmentType(item.equipmentType);
      setEquipmentCode(item.assetCode);
      if (item.locationId) {
        setLocationId(String(item.locationId));
        const loc = overview?.locations.find((l) => l.id === item.locationId);
        if (loc) {
          setLocationText(`${loc.building} ${loc.floor} - ${loc.roomName}`);
        }
      }
    }
  };

  const handleSelectLocation = (selectedId: string) => {
    setLocationId(selectedId);
    const loc = overview?.locations.find((l) => String(l.id) === selectedId);
    if (loc) {
      setLocationText(`${loc.building} ${loc.floor} - ${loc.roomName}`);
    }
  };

  const handleSelectCategory = (selectedId: string) => {
    setCategoryId(selectedId);
    const cat = overview?.categories.find((c) => String(c.id) === selectedId);
    if (cat && !problemTitle.trim()) {
      setProblemTitle(cat.name);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError('');
    try {
      const nextImages: Array<{ imageData: string; fileName: string }> = [];
      for (const file of Array.from(files).slice(0, 4 - images.length)) {
        if (!file.type.startsWith('image/')) continue;
        const compressed = await compressImageFile(file);
        nextImages.push(compressed);
      }
      setImages((prev) => [...prev, ...nextImages].slice(0, 4));
    } catch {
      setError('ไม่สามารถอัปโหลดรูปภาพได้ กรุณาเลือกไฟล์ JPG หรือ PNG');
    }
    e.target.value = '';
  };

  const handleReset = () => {
    setEquipmentId('');
    setEquipmentType('Desktop PC');
    setEquipmentCode('');
    setLocationId('');
    setLocationText('');
    setCategoryId('');
    setProblemTitle('');
    setProblemDescription('');
    setReportedDate(today);
    setImages([]);
    setError('');
  };

  const handleOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (
      !reporterName.trim() ||
      !reporterCode.trim() ||
      !reporterPhone.trim() ||
      !department.trim() ||
      !equipmentCode.trim() ||
      !locationText.trim() ||
      !problemTitle.trim() ||
      !problemDescription.trim()
    ) {
      setError('กรุณากรอกข้อมูลที่มีเครื่องหมาย * ให้ครบถ้วน');
      return;
    }
    setConfirmOpen(true);
  };

  const handleSubmitConfirmed = async () => {
    setSubmitting(true);
    setError('');
    try {
      const created = await apiRequest<RepairRequest>('/api/repairs', {
        method: 'POST',
        body: JSON.stringify({
          reporterName,
          reporterCode,
          reporterPhone,
          department,
          equipmentId: equipmentId ? Number(equipmentId) : null,
          equipmentType,
          equipmentCode,
          locationId: locationId ? Number(locationId) : null,
          locationText,
          categoryId: categoryId ? Number(categoryId) : null,
          problemTitle,
          problemDescription,
          reportedDate,
          images,
        }),
      });
      setConfirmOpen(false);
      setCreatedTicket(created);
      await refreshNotifications();
      onCreated();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'ไม่สามารถส่งคำร้องได้';
      setError(msg);
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  if (createdTicket) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <div className="glass-panel rounded-2xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-white">
            ส่งคำร้องแจ้งซ่อมสำเร็จ
          </h2>
          <p className="mt-2 text-sm text-neutral-300">
            ระบบได้บันทึกข้อมูลคำร้องแจ้งซ่อมและแจ้งเตือนไปยังผู้ดูแลระบบเรียบร้อยแล้ว
          </p>

          <div className="mt-6 rounded-xl border border-[#FF6B1A]/30 bg-[#FF6B1A]/8 p-5">
            <p className="text-xs text-neutral-400">หมายเลขคำร้องของคุณ</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#FF6B1A] tabular-nums">
              {createdTicket.ticketCode}
            </p>
            <p className="mt-2 text-sm text-neutral-200">
              {createdTicket.equipmentType} ({createdTicket.equipmentCode}) ·{' '}
              {createdTicket.problemTitle}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('tracking', createdTicket.ticketCode)}
              className="neon-glow-btn rounded-lg bg-[#FF6B1A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#F4510B]"
            >
              ติดตามสถานะคำร้องนี้
            </button>
            <button
              type="button"
              onClick={() => {
                setCreatedTicket(null);
                handleReset();
              }}
              className="rounded-lg border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/10"
            >
              แจ้งปัญหาเพิ่มเติม
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            แจ้งปัญหาและขอรับบริการซ่อมคอมพิวเตอร์
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            กรอกรายละเอียดอาการเสียและระบุหมายเลขเครื่อง เพื่อให้ช่างเข้าตรวจสอบได้อย่างแม่นยำ
          </p>
        </div>
      </div>

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#FF6B1A]/35 bg-[#FF6B1A]/10 p-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-[#FF6B1A]" />
            <p className="text-sm text-neutral-200">
              กรุณาเข้าสู่ระบบก่อนส่งคำร้องแจ้งซ่อม เพื่อรับการแจ้งเตือนและติดตามประวัติของคุณ
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="rounded-lg bg-[#FF6B1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F4510B] whitespace-nowrap shrink-0"
          >
            เข้าสู่ระบบ / สมัครสมาชิก
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleOpenConfirm} className="glass-panel space-y-8 rounded-2xl p-6 sm:p-8">
        {/* Section 1: Reporter Info */}
        <div className="space-y-4">
          <h2 className="border-b border-white/10 pb-2 text-base font-semibold text-white">
            1. ข้อมูลผู้แจ้งปัญหา
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                ชื่อผู้แจ้ง *
              </label>
              <input
                type="text"
                required
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="ชื่อ-นามสกุล ผู้แจ้งซ่อม"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                รหัสนักเรียน / นักศึกษา / พนักงาน *
              </label>
              <input
                type="text"
                required
                value={reporterCode}
                onChange={(e) => setReporterCode(e.target.value)}
                placeholder="เช่น STD-660142 หรือ EMP-2041"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 font-mono text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                เบอร์โทรศัพท์ติดต่อ *
              </label>
              <input
                type="tel"
                required
                value={reporterPhone}
                onChange={(e) => setReporterPhone(e.target.value)}
                placeholder="08X-XXX-XXXX"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 font-mono text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                แผนกหรือหน่วยงาน *
              </label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="เช่น คณะวิทยาศาสตร์ / ฝ่ายบัญชี"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Equipment & Location */}
        <div className="space-y-4">
          <h2 className="border-b border-white/10 pb-2 text-base font-semibold text-white">
            2. ข้อมูลอุปกรณ์และสถานที่
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                เลือกจากทะเบียนอุปกรณ์ในระบบ (ถ้ามี)
              </label>
              <select
                value={equipmentId}
                onChange={(e) => handleSelectEquipment(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-[#161619] px-3.5 py-2.5 text-sm text-white focus:border-[#FF6B1A] focus:outline-none"
              >
                <option value="">-- กรอกรหัสอุปกรณ์ด้วยตนเอง หรือเลือกจากรายการ --</option>
                {(overview?.equipment || []).map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.assetCode} — {eq.name} ({eq.equipmentType})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                ประเภทอุปกรณ์ *
              </label>
              <select
                value={equipmentType}
                onChange={(e) => setEquipmentType(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-[#161619] px-3.5 py-2.5 text-sm text-white focus:border-[#FF6B1A] focus:outline-none"
              >
                {EQUIPMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                หมายเลขเครื่อง / รหัสครุภัณฑ์ *
              </label>
              <input
                type="text"
                required
                value={equipmentCode}
                onChange={(e) => setEquipmentCode(e.target.value)}
                placeholder="เช่น PC-LAB301-14"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 font-mono text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                เลือกสถานที่ / ห้องจากรายการ
              </label>
              <select
                value={locationId}
                onChange={(e) => handleSelectLocation(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-[#161619] px-3.5 py-2.5 text-sm text-white focus:border-[#FF6B1A] focus:outline-none"
              >
                <option value="">-- เลือกอาคารและห้อง --</option>
                {(overview?.locations || []).map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    [{loc.roomCode}] {loc.building} {loc.floor} - {loc.roomName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                สถานที่หรือห้องที่พบปัญหา *
              </label>
              <input
                type="text"
                required
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                placeholder="เช่น อาคารเทคโนโลยี 1 ชั้น 3 ห้อง 301"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Problem Details & Photos */}
        <div className="space-y-4">
          <h2 className="border-b border-white/10 pb-2 text-base font-semibold text-white">
            3. รายละเอียดปัญหาและรูปภาพประกอบ
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                ประเภทปัญหา *
              </label>
              <select
                value={categoryId}
                onChange={(e) => handleSelectCategory(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-[#161619] px-3.5 py-2.5 text-sm text-white focus:border-[#FF6B1A] focus:outline-none"
              >
                <option value="">-- เลือกประเภทปัญหา --</option>
                {(overview?.categories || []).map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                วันที่แจ้งปัญหา *
              </label>
              <input
                type="date"
                required
                value={reportedDate}
                onChange={(e) => setReportedDate(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                สรุปอาการเสีย (หัวข้อปัญหา) *
              </label>
              <input
                type="text"
                required
                value={problemTitle}
                onChange={(e) => setProblemTitle(e.target.value)}
                placeholder="เช่น เปิดเครื่องไม่ติด มีเสียงเตือนจากเมนบอร์ด"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                รายละเอียดอาการเสียเพิ่มเติม *
              </label>
              <textarea
                rows={4}
                required
                value={problemDescription}
                onChange={(e) => setProblemDescription(e.target.value)}
                placeholder="อธิบายลักษณะอาการผิดปกติ ข้อความ Error ที่ปรากฏ หรือเหตุการณ์ก่อนเกิดปัญหา..."
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-neutral-300">
                แนบรูปภาพประกอบ (สูงสุด 4 รูป)
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-black/25 px-4 py-6 text-center transition-colors hover:border-[#FF6B1A]/60 hover:bg-white/[0.02]">
                <ImagePlus className="h-7 w-7 text-[#FF6B1A]" />
                <span className="mt-2 text-sm font-medium text-neutral-200">
                  คลิกเพื่อเลือกรูปภาพอาการเสีย
                </span>
                <span className="mt-1 text-xs text-neutral-500">
                  รองรับไฟล์ JPG, PNG, WebP (บีบอัดอัตโนมัติก่อนบันทึก)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {images.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {images.map((img, idx) => (
                    <div
                      key={`${img.fileName}-${idx}`}
                      className="group relative overflow-hidden rounded-lg border border-white/15"
                    >
                      <img
                        src={img.imageData}
                        alt={img.fileName}
                        referrerPolicy="no-referrer"
                        className="h-24 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="ลบรูปภาพ"
                        className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded bg-black/75 text-white hover:bg-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-6">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium text-neutral-300 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
            <span>ยกเลิก</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium text-neutral-300 hover:bg-white/5 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
            <span>ล้างข้อมูล</span>
          </button>
          <button
            type="submit"
            className="neon-glow-btn inline-flex items-center gap-2 rounded-lg bg-[#FF6B1A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#F4510B]"
          >
            <Send className="h-4 w-4" />
            <span>ส่งข้อมูล</span>
          </button>
        </div>
      </form>

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-panel w-full max-w-lg rounded-2xl p-6 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-white">
              ยืนยันการส่งคำร้องแจ้งปัญหา
            </h3>
            <p className="mt-1 text-xs text-neutral-400">
              กรุณาตรวจสอบความถูกต้องของข้อมูลก่อนยืนยันการส่งเข้าระบบ
            </p>

            <div className="mt-4 space-y-2.5 rounded-xl border border-white/10 bg-black/35 p-4 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-neutral-400">ผู้แจ้ง:</span>
                <span className="font-medium text-white">
                  {reporterName} ({reporterCode})
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-neutral-400">หน่วยงาน / โทร:</span>
                <span className="text-neutral-200">
                  {department} · {reporterPhone}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-neutral-400">อุปกรณ์:</span>
                <span className="font-mono text-[#FF6B1A]">
                  {equipmentType} ({equipmentCode})
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-neutral-400">สถานที่:</span>
                <span className="text-right text-neutral-200">{locationText}</span>
              </div>
              <div className="border-t border-white/10 pt-2">
                <span className="text-xs text-neutral-400">อาการเสีย:</span>
                <p className="mt-0.5 font-medium text-white">{problemTitle}</p>
                <p className="mt-1 text-xs text-neutral-300">
                  {problemDescription}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-neutral-300 hover:bg-white/5"
              >
                แก้ไขข้อมูล
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitConfirmed}
                className="neon-glow-btn rounded-lg bg-[#FF6B1A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#F4510B] disabled:opacity-60"
              >
                {submitting ? 'กำลังบันทึก...' : 'ยืนยันส่งคำร้อง'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
