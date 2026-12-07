import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Cpu,
  FileCheck2,
  LogIn,
  Mail,
  MonitorCog,
  Phone,
  Search,
  Send,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { PublicOverview } from '../types.ts';
import { AnimatedCounter } from '../components/AnimatedCounter.tsx';
import { StatusLabel } from '../components/StatusLabel.tsx';

export type AppPage =
  | 'home'
  | 'report'
  | 'tracking'
  | 'history'
  | 'tech-dashboard'
  | 'admin-dashboard'
  | 'profile';

interface HomePageProps {
  overview: PublicOverview | null;
  loading: boolean;
  onNavigate: (page: AppPage, ticketCode?: string) => void;
}

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'เข้าสู่ระบบ',
    desc: 'ยืนยันตัวตนด้วยบัญชี Google หรือรหัสนักศึกษา/พนักงานเพื่อความปลอดภัยของข้อมูล',
    icon: LogIn,
  },
  {
    step: '02',
    title: 'เลือกหมายเลขเครื่องหรืออุปกรณ์',
    desc: 'ระบุรหัสครุภัณฑ์หรือเลือกเครื่องคอมพิวเตอร์และอุปกรณ์ไอทีจากห้องปฏิบัติการ',
    icon: Cpu,
  },
  {
    step: '03',
    title: 'เลือกประเภทปัญหาและกรอกรายละเอียด',
    desc: 'ระบุอาการเสีย สถานที่ที่พบปัญหา และแนบรูปภาพประกอบเพื่อให้ช่างประเมินได้ทันที',
    icon: ClipboardList,
  },
  {
    step: '04',
    title: 'ยืนยันการแจ้งปัญหา',
    desc: 'ตรวจสอบสรุปข้อมูลคำร้องก่อนกดส่งเพื่อออกหมายเลขติดตามคำร้องอัตโนมัติ',
    icon: FileCheck2,
  },
  {
    step: '05',
    title: 'ผู้ดูแลระบบตรวจสอบและมอบหมายช่าง',
    desc: 'เจ้าหน้าที่ตรวจสอบความเร่งด่วนและจ่ายงานให้ช่างผู้เชี่ยวชาญเฉพาะด้าน',
    icon: UserCheck,
  },
  {
    step: '06',
    title: 'ติดตามสถานะจนเสร็จสิ้น',
    desc: 'รับการแจ้งเตือนทุกขั้นตอนผ่านระบบและดู Timeline การซ่อมจนส่งมอบงานสมบูรณ์',
    icon: CheckCircle2,
  },
];

export function HomePage({ overview, loading, onNavigate }: HomePageProps) {
  const [quickCode, setQuickCode] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [hardwareImgFailed, setHardwareImgFailed] = useState(false);

  const stats = overview?.stats || {
    total: 0,
    PENDING: 0,
    IN_PROGRESS: 0,
    UNDER_REVIEW: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  };

  const settings = overview?.siteSettings;

  const handleQuickTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickCode.trim()) {
      onNavigate('tracking', quickCode.trim().toUpperCase());
    }
  };

  return (
    <div className="space-y-12 pb-12">
      {/* Announcement strip if set */}
      {settings?.announcementText && (
        <div className="rounded-xl border border-[#FF6B1A]/25 bg-[#FF6B1A]/8 px-4 py-3 text-sm text-neutral-200">
          <span className="font-semibold text-[#FF6B1A]">ประกาศระบบ: </span>
          <span>{settings.announcementText}</span>
        </div>
      )}

      {/* Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="glass-panel flex flex-col justify-between rounded-2xl p-6 sm:p-8 lg:col-span-7"
        >
          <div>
            <p className="text-sm font-medium text-[#FF6B1A]">
              {settings?.organizationName ||
                'ศูนย์บริการซ่อมบำรุงคอมพิวเตอร์และเทคโนโลยีสารสนเทศ'}
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl [text-wrap:balance]">
              ระบบแจ้งปัญหาคอมพิวเตอร์
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-neutral-300">
              แพลตฟอร์มแจ้งซ่อมคอมพิวเตอร์ อุปกรณ์ต่อพ่วง และระบบเครือข่ายสำหรับองค์กรและสถานศึกษา
              ส่งคำร้องพร้อมภาพประกอบ ตรวจสอบสถานะการซ่อมแบบ Timeline และรับการแจ้งเตือนทุกความคืบหน้าได้ในที่เดียว
            </p>
          </div>

          <div className="mt-8 space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('report')}
                className="neon-glow-btn inline-flex items-center gap-2 rounded-lg bg-[#FF6B1A] px-6 py-3 text-sm font-semibold text-white hover:bg-[#F4510B] whitespace-nowrap shrink-0"
              >
                <Send className="h-4 w-4" />
                <span>แจ้งปัญหาใหม่</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tracking')}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-[#FF6B1A]/60 hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <Search className="h-4 w-4 text-[#FF6B1A]" />
                <span>ติดตามสถานะ</span>
              </button>
            </div>

            {/* Quick Ticket Track Input */}
            <form
              onSubmit={handleQuickTrack}
              className="flex flex-col gap-2 border-t border-white/10 pt-5 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-neutral-500" />
                <input
                  type="text"
                  value={quickCode}
                  onChange={(e) => setQuickCode(e.target.value)}
                  placeholder="ค้นหาด่วนด้วยหมายเลขคำร้อง เช่น REP-2026-0001"
                  className="w-full rounded-lg border border-white/12 bg-black/40 py-2.5 pl-10 pr-4 font-mono text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#151515] transition-colors hover:bg-neutral-200 whitespace-nowrap shrink-0"
              >
                <span>ตรวจสอบ</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </motion.div>

        {/* Right Hero Visual */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="relative min-h-[280px] overflow-hidden rounded-2xl border border-white/10 bg-[#1B1B1E] lg:col-span-5"
        >
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_it_repair_workstation_1796615275319.jpg"
              alt="ศูนย์ปฏิบัติการซ่อมบำรุงและตรวจวิเคราะห์ฮาร์ดแวร์คอมพิวเตอร์"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="h-full w-full object-cover lg:h-full"
            />
          ) : (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center bg-gradient-to-br from-[#1f1f24] to-[#151515] p-6 text-center">
              <MonitorCog className="h-14 w-14 text-[#FF6B1A]" />
              <p className="mt-3 text-sm font-medium text-neutral-300">
                IT Hardware Diagnostic & Repair Center
              </p>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#151515]/90 via-[#151515]/25 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5">
            <p className="font-mono text-xs text-[#FF6B1A]">
              SERVICE DESK · HARDWARE & NETWORK
            </p>
            <p className="mt-1 text-sm font-semibold text-white">
              ทีมช่างผู้เชี่ยวชาญพร้อมตรวจวิเคราะห์และแก้ไขปัญหาอย่างเป็นระบบ
            </p>
          </div>
        </motion.div>
      </section>

      {/* 4-Column KPI Summary Row */}
      <section aria-label="สรุปจำนวนรายการแจ้งซ่อม">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="glass-panel rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-neutral-400">
              <span>รายการแจ้งซ่อมทั้งหมด</span>
              <ClipboardList className="h-4 w-4 text-neutral-400" />
            </div>
            <div className="mt-3 font-mono text-3xl font-bold text-white">
              {loading ? '...' : <AnimatedCounter value={stats.total} />}
            </div>
            <p className="mt-1 text-xs text-neutral-500">คำร้องทั้งหมดในระบบ</p>
          </div>

          <div className="glass-panel rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-amber-400">
              <span>รอรับเรื่อง</span>
              <Clock className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-3 font-mono text-3xl font-bold text-white">
              {loading ? '...' : <AnimatedCounter value={stats.PENDING} />}
            </div>
            <p className="mt-1 text-xs text-neutral-500">รอตรวจสอบและจ่ายงาน</p>
          </div>

          <div className="glass-panel rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-[#FF6B1A]">
              <span>กำลังดำเนินการ</span>
              <Wrench className="h-4 w-4 text-[#FF6B1A]" />
            </div>
            <div className="mt-3 font-mono text-3xl font-bold text-white">
              {loading ? (
                '...'
              ) : (
                <AnimatedCounter value={stats.IN_PROGRESS + stats.UNDER_REVIEW} />
              )}
            </div>
            <p className="mt-1 text-xs text-neutral-500">กำลังซ่อมและรอตรวจรับ</p>
          </div>

          <div className="glass-panel rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-emerald-400">
              <span>ดำเนินการเสร็จสิ้น</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-3 font-mono text-3xl font-bold text-white">
              {loading ? '...' : <AnimatedCounter value={stats.COMPLETED} />}
            </div>
            <p className="mt-1 text-xs text-neutral-500">ปิดงานซ่อมสมบูรณ์แล้ว</p>
          </div>
        </div>
      </section>

      {/* 6-Step Workflow Section */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-[#FF6B1A]">
              ขั้นตอนการทำงานมาตรฐาน
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              ขั้นตอนการแจ้งปัญหาและติดตามงานซ่อม 6 ขั้นตอน
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('report')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FF6B1A] hover:underline whitespace-nowrap shrink-0"
          >
            <span>เริ่มแจ้งปัญหาทันที</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="glass-panel rounded-xl p-5 transition-colors hover:border-[#FF6B1A]/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-[#FF6B1A]">
                      {item.step}.
                    </span>
                    <Icon className="h-4 w-4 text-neutral-400" />
                  </div>
                  <h3 className="mt-2.5 text-base font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-neutral-400">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Hardware visual showcase card */}
          <div className="glass-panel flex flex-col justify-between overflow-hidden rounded-xl lg:col-span-4">
            <div className="relative h-56 overflow-hidden bg-[#19191c]">
              {!hardwareImgFailed ? (
                <img
                  src="/src/assets/images/tech_diagnostic_hardware_1796615276311.jpg"
                  alt="อุปกรณ์คอมพิวเตอร์และเครือข่ายที่รองรับการแจ้งซ่อม"
                  referrerPolicy="no-referrer"
                  onError={() => setHardwareImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <Cpu className="h-12 w-12 text-[#FF6B1A]" />
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  รองรับอุปกรณ์ไอทีทุกประเภท
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-400">
                  ครอบคลุมทั้งเครื่องคอมพิวเตอร์ตั้งโต๊ะ โน้ตบุ๊ก จอภาพ โปรเจคเตอร์ เครื่องพิมพ์
                  และอุปกรณ์เครือข่าย พร้อมคลังรหัสครุภัณฑ์ในระบบ
                </p>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-xs">
                <div>
                  <span className="text-neutral-500">ประเภทปัญหา</span>
                  <p className="mt-0.5 font-mono text-lg font-bold text-white tabular-nums">
                    {overview?.categories.length ?? 6} หมวด
                  </p>
                </div>
                <div>
                  <span className="text-neutral-500">พื้นที่บริการ</span>
                  <p className="mt-0.5 font-mono text-lg font-bold text-white tabular-nums">
                    {overview?.locations.length ?? 6} ห้อง
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Repair Requests Summary */}
      <section className="glass-panel rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              รายการแจ้งซ่อมล่าสุดในระบบ
            </h2>
            <p className="mt-0.5 text-xs text-neutral-400">
              คลิกที่หมายเลขคำร้องเพื่อดู Timeline ความคืบหน้าการซ่อมแบบเรียลไทม์
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-sm font-medium text-[#FF6B1A] hover:underline whitespace-nowrap shrink-0"
          >
            ดูประวัติทั้งหมด
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-neutral-400">
                <th className="py-3 pr-4 font-medium">หมายเลขคำร้อง</th>
                <th className="py-3 pr-4 font-medium">อุปกรณ์ / รหัสเครื่อง</th>
                <th className="py-3 pr-4 font-medium">อาการเสีย</th>
                <th className="py-3 pr-4 font-medium">วันที่แจ้ง</th>
                <th className="py-3 text-right font-medium">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(overview?.recentRepairs || []).map((item) => (
                <tr
                  key={item.id}
                  onClick={() =>
                    item.ticketCode && onNavigate('tracking', item.ticketCode)
                  }
                  className="cursor-pointer transition-colors hover:bg-white/[0.03]"
                >
                  <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#FF6B1A] tabular-nums">
                    {item.ticketCode}
                  </td>
                  <td className="py-3.5 pr-4">
                    <span className="font-medium text-white">
                      {item.equipmentType}
                    </span>
                    <span className="ml-2 font-mono text-xs text-neutral-400">
                      {item.equipmentCode}
                    </span>
                  </td>
                  <td className="py-3.5 pr-4 text-neutral-300">
                    <span className="line-clamp-1">{item.problemTitle}</span>
                  </td>
                  <td className="py-3.5 pr-4 font-mono text-xs text-neutral-400 tabular-nums">
                    {item.reportedDate}
                  </td>
                  <td className="py-3.5 text-right">
                    {item.status && <StatusLabel status={item.status} />}
                  </td>
                </tr>
              ))}
              {(!overview || overview.recentRepairs.length === 0) && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-sm text-neutral-500"
                  >
                    ยังไม่มีรายการแจ้งซ่อมในระบบ
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-white/10 pt-8 text-sm text-neutral-400">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div>
            <p className="font-display text-base font-bold text-white">
              {settings?.siteName || 'ITCare Nexus'}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-400">
              {settings?.organizationName ||
                'ศูนย์บริการซ่อมบำรุงคอมพิวเตอร์และเทคโนโลยีสารสนเทศ'}
            </p>
          </div>
          <div className="space-y-1.5 text-xs">
            <p className="font-semibold text-neutral-200">ช่องทางติดต่อศูนย์ไอที</p>
            <p className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-[#FF6B1A]" />
              <span>{settings?.supportPhone || '02-555-0199 ต่อ 101'}</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-[#FF6B1A]" />
              <span>{settings?.supportEmail || 'support@itcare.local'}</span>
            </p>
          </div>
          <div className="space-y-1.5 text-xs">
            <p className="font-semibold text-neutral-200">เวลาทำการ</p>
            <p>{settings?.serviceHours || 'จันทร์ - ศุกร์ เวลา 08:30 - 17:30 น.'}</p>
            <p className="text-neutral-500">
              แจ้งซ่อมอิเล็กทรอนิกส์ได้ตลอด 24 ชั่วโมง
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
