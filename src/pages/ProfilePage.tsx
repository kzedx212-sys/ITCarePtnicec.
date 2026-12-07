import React, { useEffect, useState } from 'react';
import { Bell, Building2, IdCard, Phone, Save, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { apiRequest } from '../lib/api.ts';
import type { RepairRequest } from '../types.ts';
import { ROLE_LABELS, StatusLabel } from '../components/StatusLabel.tsx';
import type { AppPage } from './HomePage.tsx';

interface ProfilePageProps {
  onNavigate: (page: AppPage, ticketCode?: string) => void;
}

export function ProfilePage({ onNavigate }: ProfilePageProps) {
  const { user, setAuthModalOpen, updateProfile, notifications } = useAuth();
  const [fullName, setFullName] = useState('');
  const [memberCode, setMemberCode] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [myRepairs, setMyRepairs] = useState<RepairRequest[]>([]);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setMemberCode(user.memberCode || '');
      setPhone(user.phone || '');
      setDepartment(user.department || '');
      apiRequest<RepairRequest[]>('/api/repairs?scope=mine')
        .then(setMyRepairs)
        .catch(() => {});
    }
  }, [user]);

  if (!user) {
    return (
      <div className="glass-panel mx-auto max-w-lg rounded-2xl p-8 text-center">
        <User className="mx-auto h-10 w-10 text-[#FF6B1A]" />
        <h2 className="mt-3 font-display text-xl font-bold text-white">
          เข้าสู่ระบบเพื่อจัดการข้อมูลส่วนตัว
        </h2>
        <p className="mt-2 text-sm text-neutral-400">
          ดูประวัติการแจ้งซ่อมของคุณ แก้ไขข้อมูลติดต่อ และตรวจสอบการแจ้งเตือนทั้งหมด
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="neon-glow-btn mt-5 rounded-lg bg-[#FF6B1A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#F4510B]"
        >
          เข้าสู่ระบบ / สมัครสมาชิก
        </button>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      await updateProfile({ fullName, memberCode, phone, department });
      setSavedMsg('บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลได้');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      <div>
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
          ข้อมูลส่วนตัวและคำร้องของฉัน
        </h1>
        <p className="mt-1 text-sm text-neutral-400">
          {user.email} · บทบาท: {ROLE_LABELS[user.role]}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Form */}
        <form
          onSubmit={handleSave}
          className="glass-panel space-y-4 rounded-2xl p-6 lg:col-span-5"
        >
          <h2 className="font-display text-lg font-bold text-white">
            แก้ไขข้อมูลส่วนตัว
          </h2>

          {savedMsg && (
            <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              {savedMsg}
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-300">
              ชื่อ-นามสกุล *
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-black/40 py-2 pl-9 pr-3 text-sm text-white focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-300">
              รหัสนักศึกษา / พนักงาน
            </label>
            <div className="relative">
              <IdCard className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
              <input
                type="text"
                value={memberCode}
                onChange={(e) => setMemberCode(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-black/40 py-2 pl-9 pr-3 font-mono text-sm text-white focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-300">
              เบอร์โทรศัพท์
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-black/40 py-2 pl-9 pr-3 font-mono text-sm text-white focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-300">
              แผนก / คณะ / หน่วยงาน
            </label>
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-black/40 py-2 pl-9 pr-3 text-sm text-white focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="neon-glow-btn inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#FF6B1A] py-2.5 text-sm font-semibold text-white hover:bg-[#F4510B]"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลส่วนตัว'}</span>
          </button>
        </form>

        {/* My Repairs & Notifications */}
        <div className="space-y-6 lg:col-span-7">
          <div className="glass-panel rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-lg font-bold text-white">
                คำร้องแจ้งซ่อมของฉัน ({myRepairs.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('report')}
                className="text-xs font-semibold text-[#FF6B1A] hover:underline"
              >
                + แจ้งปัญหาใหม่
              </button>
            </div>

            {myRepairs.length === 0 ? (
              <p className="py-8 text-center text-sm text-neutral-400">
                คุณยังไม่มีรายการแจ้งซ่อม
              </p>
            ) : (
              <div className="divide-y divide-white/8">
                {myRepairs.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onNavigate('tracking', r.ticketCode)}
                    className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-white/[0.03]"
                  >
                    <div>
                      <p className="font-mono text-xs font-semibold text-[#FF6B1A]">
                        {r.ticketCode}
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-white">
                        {r.problemTitle}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {r.equipmentType} ({r.equipmentCode}) · {r.reportedDate}
                      </p>
                    </div>
                    <StatusLabel status={r.status} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <Bell className="h-4 w-4 text-[#FF6B1A]" />
              <h2 className="font-display text-lg font-bold text-white">
                ประวัติการแจ้งเตือนล่าสุด
              </h2>
            </div>
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-sm text-neutral-400">
                ยังไม่มีการแจ้งเตือน
              </p>
            ) : (
              <div className="divide-y divide-white/8">
                {notifications.slice(0, 6).map((n) => (
                  <div key={n.id} className="py-3 text-sm">
                    <p className="font-medium text-white">{n.title}</p>
                    <p className="mt-0.5 text-xs text-neutral-400">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
