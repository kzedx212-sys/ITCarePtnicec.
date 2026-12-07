import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Cpu,
  Eye,
  Plus,
  Search,
  Settings,
  Shield,
  Tag,
  Trash2,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { apiRequest } from '../lib/api.ts';
import type {
  EquipmentItem,
  LocationItem,
  ProblemCategory,
  RepairRequest,
  SiteSettings,
  UserAccount,
  UserRole,
} from '../types.ts';
import { AnimatedCounter } from '../components/AnimatedCounter.tsx';
import { ROLE_LABELS, StatusLabel } from '../components/StatusLabel.tsx';
import { RepairDetailModal } from '../components/RepairDetailModal.tsx';

interface AdminTechRow {
  id: number;
  userId: number;
  employeeCode: string;
  specialty: string;
  availabilityStatus: string;
  activeJobsCount: number;
  completedJobsCount: number;
  fullName: string;
  email: string;
  phone: string;
}

interface AdminDashboardData {
  stats: {
    total: number;
    PENDING: number;
    IN_PROGRESS: number;
    UNDER_REVIEW: number;
    COMPLETED: number;
    CANCELLED: number;
  };
  categoryStats: Array<{ name: string; total: number }>;
  dailyStats: Array<{ date: string; total: number }>;
  repairs: RepairRequest[];
  users: UserAccount[];
  technicians: AdminTechRow[];
  categories: ProblemCategory[];
  locations: LocationItem[];
  equipment: EquipmentItem[];
  siteSettings: SiteSettings | null;
}

interface AdminDashboardPageProps {
  onSettingsUpdated: () => void;
}

export function AdminDashboardPage({
  onSettingsUpdated,
}: AdminDashboardPageProps) {
  const { user, refreshNotifications } = useAuth();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [activeTab, setActiveTab] = useState<
    'repairs' | 'users' | 'catalog' | 'settings'
  >('repairs');

  // Filter repairs
  const [repairSearch, setRepairSearch] = useState('');
  const [repairStatusFilter, setRepairStatusFilter] = useState('ALL');

  // Assign Modal
  const [assigningRepair, setAssigningRepair] = useState<RepairRequest | null>(
    null
  );
  const [selectedTechId, setSelectedTechId] = useState('');
  const [assignNote, setAssignNote] = useState('');

  // Detail Modal
  const [detailRepair, setDetailRepair] = useState<RepairRequest | null>(null);

  // Add User Modal / Form
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserCode, setNewUserCode] = useState('');
  const [newUserDept, setNewUserDept] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('TECHNICIAN');
  const [newUserSpecialty, setNewUserSpecialty] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');

  // Catalog forms
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catPriority, setCatPriority] = useState('MEDIUM');
  const [catSla, setCatSla] = useState('24');

  const [locBuilding, setLocBuilding] = useState('');
  const [locFloor, setLocFloor] = useState('');
  const [locRoomName, setLocRoomName] = useState('');
  const [locRoomCode, setLocRoomCode] = useState('');

  const [eqCode, setEqCode] = useState('');
  const [eqName, setEqName] = useState('');
  const [eqType, setEqType] = useState('Desktop PC');
  const [eqBrand, setEqBrand] = useState('');

  // Site settings form
  const [siteName, setSiteName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [serviceHours, setServiceHours] = useState('');
  const [announcementText, setAnnouncementText] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<AdminDashboardData>('/api/admin/dashboard');
      setData(res);
      if (res.siteSettings) {
        setSiteName(res.siteSettings.siteName);
        setOrganizationName(res.siteSettings.organizationName);
        setSupportEmail(res.siteSettings.supportEmail);
        setSupportPhone(res.siteSettings.supportPhone);
        setServiceHours(res.siteSettings.serviceHours);
        setAnnouncementText(res.siteSettings.announcementText);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'ไม่สามารถโหลดแดชบอร์ดผู้ดูแลได้'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      loadDashboard();
    }
  }, [user, loadDashboard]);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningRepair || !selectedTechId) return;
    try {
      await apiRequest(`/api/repairs/${assigningRepair.id}/assign`, {
        method: 'PATCH',
        body: JSON.stringify({
          technicianId: Number(selectedTechId),
          note: assignNote,
        }),
      });
      setAssigningRepair(null);
      setAssignNote('');
      showToast('มอบหมายงานให้ช่างเรียบร้อยแล้ว');
      await loadDashboard();
      await refreshNotifications();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'มอบหมายงานไม่สำเร็จ');
    }
  };

  const handleCloseJob = async (repairId: number) => {
    try {
      await apiRequest(`/api/repairs/${repairId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'COMPLETED',
          note: 'ผู้ดูแลระบบตรวจสอบความเรียบร้อยและปิดงานซ่อมเสร็จสิ้น',
        }),
      });
      showToast('ปิดงานซ่อมเสร็จสมบูรณ์แล้ว');
      await loadDashboard();
      await refreshNotifications();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'ปิดงานไม่สำเร็จ');
    }
  };

  const handleOpenDetail = async (id: number) => {
    const full = await apiRequest<RepairRequest>(`/api/repairs/${id}`);
    setDetailRepair(full);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          email: newUserEmail,
          fullName: newUserName,
          memberCode: newUserCode,
          department: newUserDept,
          phone: newUserPhone,
          role: newUserRole,
          specialty: newUserSpecialty,
          password: newUserPassword,
        }),
      });
      setNewUserEmail('');
      setNewUserName('');
      setNewUserCode('');
      setNewUserDept('');
      setNewUserPhone('');
      setNewUserSpecialty('');
      setNewUserPassword('');
      showToast('เพิ่มบัญชีผู้ใช้งานใหม่เรียบร้อยแล้ว');
      await loadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'เพิ่มผู้ใช้งานไม่สำเร็จ');
    }
  };

  const handleRoleChange = async (userId: number, role: UserRole) => {
    try {
      await apiRequest(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      showToast('อัปเดตสิทธิ์ผู้ใช้งานเรียบร้อยแล้ว');
      await loadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'อัปเดตสิทธิ์ไม่สำเร็จ');
    }
  };

  const handleToggleActive = async (target: UserAccount) => {
    try {
      await apiRequest(`/api/admin/users/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !target.isActive }),
      });
      showToast('อัปเดตสถานะบัญชีเรียบร้อยแล้ว');
      await loadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'อัปเดตสถานะบัญชีไม่สำเร็จ');
    }
  };

  const handleDeleteUser = async (userId: number) => {
    try {
      await apiRequest(`/api/admin/users/${userId}`, { method: 'DELETE' });
      showToast('ลบบัญชีผู้ใช้งานแล้ว');
      await loadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'ลบผู้ใช้งานไม่สำเร็จ');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          name: catName,
          description: catDesc,
          priorityDefault: catPriority,
          slaHours: Number(catSla),
        }),
      });
      setCatName('');
      setCatDesc('');
      showToast('เพิ่มประเภทปัญหาเรียบร้อยแล้ว');
      await loadDashboard();
      onSettingsUpdated();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'เพิ่มประเภทปัญหาไม่สำเร็จ');
    }
  };

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/locations', {
        method: 'POST',
        body: JSON.stringify({
          building: locBuilding,
          floor: locFloor,
          roomName: locRoomName,
          roomCode: locRoomCode,
        }),
      });
      setLocBuilding('');
      setLocFloor('');
      setLocRoomName('');
      setLocRoomCode('');
      showToast('เพิ่มสถานที่และห้องเรียบร้อยแล้ว');
      await loadDashboard();
      onSettingsUpdated();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'เพิ่มสถานที่ไม่สำเร็จ');
    }
  };

  const handleAddEquipment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/equipment', {
        method: 'POST',
        body: JSON.stringify({
          assetCode: eqCode,
          name: eqName,
          equipmentType: eqType,
          brandModel: eqBrand,
        }),
      });
      setEqCode('');
      setEqName('');
      setEqBrand('');
      showToast('เพิ่มข้อมูลอุปกรณ์เรียบร้อยแล้ว');
      await loadDashboard();
      onSettingsUpdated();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'เพิ่มอุปกรณ์ไม่สำเร็จ');
    }
  };

  const handleSaveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/site-settings', {
        method: 'PATCH',
        body: JSON.stringify({
          siteName,
          organizationName,
          supportEmail,
          supportPhone,
          serviceHours,
          announcementText,
        }),
      });
      showToast('บันทึกข้อมูลเว็บไซต์เรียบร้อยแล้ว');
      onSettingsUpdated();
      await loadDashboard();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'บันทึกข้อมูลเว็บไซต์ไม่สำเร็จ');
    }
  };

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="glass-panel mx-auto max-w-xl rounded-2xl p-8 text-center">
        <Shield className="mx-auto h-10 w-10 text-[#FF6B1A]" />
        <h2 className="mt-3 font-display text-xl font-bold text-white">
          พื้นที่สำหรับผู้ดูแลระบบ (Admin)
        </h2>
        <p className="mt-2 text-sm text-neutral-400">
          กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแลระบบเพื่อจัดการคำร้อง ช่างซ่อม และตั้งค่าระบบ
        </p>
      </div>
    );
  }

  const stats = data?.stats || {
    total: 0,
    PENDING: 0,
    IN_PROGRESS: 0,
    UNDER_REVIEW: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  };

  const filteredRepairs = (data?.repairs || []).filter((r) => {
    const matchStatus =
      repairStatusFilter === 'ALL' || r.status === repairStatusFilter;
    const q = repairSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      r.ticketCode.toLowerCase().includes(q) ||
      r.reporterName.toLowerCase().includes(q) ||
      r.equipmentCode.toLowerCase().includes(q) ||
      r.problemTitle.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const maxDaily = Math.max(1, ...(data?.dailyStats || []).map((d) => d.total));
  const maxCat = Math.max(1, ...(data?.categoryStats || []).map((c) => c.total));

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
          แดชบอร์ดผู้ดูแลระบบ
        </h1>
        <p className="mt-1 text-sm text-neutral-400">
          ภาพรวมการแจ้งซ่อม สถิติประสิทธิภาพ การมอบหมายงานช่าง และการจัดการฐานข้อมูลระบบ
        </p>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-3 text-sm text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* 5 Stat Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <div className="glass-panel rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>ทั้งหมด</span>
            <ClipboardList className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-white">
            <AnimatedCounter value={stats.total} />
          </p>
        </div>
        <div className="glass-panel rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-amber-400">
            <span>รอรับเรื่อง</span>
            <Clock className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-white">
            <AnimatedCounter value={stats.PENDING} />
          </p>
        </div>
        <div className="glass-panel rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#FF6B1A]">
            <span>กำลังดำเนินการ</span>
            <Wrench className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-white">
            <AnimatedCounter value={stats.IN_PROGRESS} />
          </p>
        </div>
        <div className="glass-panel rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-sky-400">
            <span>รอตรวจสอบ</span>
            <Eye className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-white">
            <AnimatedCounter value={stats.UNDER_REVIEW} />
          </p>
        </div>
        <div className="glass-panel rounded-xl p-4 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-xs text-emerald-400">
            <span>ซ่อมเสร็จแล้ว</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-white">
            <AnimatedCounter value={stats.COMPLETED} />
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Daily Repair Stats Chart */}
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="font-display text-base font-bold text-white">
            สถิติการแจ้งซ่อมตามวันที่
          </h2>
          <p className="mt-0.5 text-xs text-neutral-400">
            จำนวนคำร้องแจ้งซ่อมย้อนหลัง 7 ช่วงวันล่าสุด
          </p>

          <div className="mt-6 flex h-44 items-end gap-3 border-b border-white/10 pb-2">
            {(data?.dailyStats || []).map((d) => {
              const pct = Math.max(12, Math.round((d.total / maxDaily) * 100));
              return (
                <div
                  key={d.date}
                  className="flex flex-1 flex-col items-center gap-2"
                >
                  <span className="font-mono text-xs font-semibold text-white tabular-nums">
                    {d.total}
                  </span>
                  <div className="flex h-28 w-full items-end justify-center">
                    <div
                      style={{ height: `${pct}%` }}
                      className="w-full max-w-[36px] rounded-t-md bg-gradient-to-t from-[#F4510B] to-[#FF6B1A] transition-all"
                    />
                  </div>
                  <span className="font-mono text-[10px] text-neutral-400 tabular-nums">
                    {d.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Problem Categories Breakdown Chart */}
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="font-display text-base font-bold text-white">
            ประเภทปัญหาและอุปกรณ์ที่พบบ่อย
          </h2>
          <p className="mt-0.5 text-xs text-neutral-400">
            สัดส่วนคำร้องแบ่งตามหมวดหมู่ปัญหา
          </p>

          <div className="mt-5 space-y-3.5">
            {(data?.categoryStats || []).slice(0, 5).map((c) => {
              const pct = Math.round((c.total / maxCat) * 100);
              return (
                <div key={c.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-200">{c.name}</span>
                    <span className="font-mono font-semibold text-[#FF6B1A] tabular-nums">
                      {c.total} งาน
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/8">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-[#FF6B1A]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/5 p-1 w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('repairs')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'repairs'
              ? 'bg-[#FF6B1A] text-white'
              : 'text-neutral-300 hover:text-white'
          }`}
        >
          <ClipboardList className="h-3.5 w-3.5" />
          <span>จัดการรายการแจ้งซ่อม</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'users'
              ? 'bg-[#FF6B1A] text-white'
              : 'text-neutral-300 hover:text-white'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>บัญชีผู้ใช้และช่าง ({data?.users.length || 0})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'catalog'
              ? 'bg-[#FF6B1A] text-white'
              : 'text-neutral-300 hover:text-white'
          }`}
        >
          <Cpu className="h-3.5 w-3.5" />
          <span>ประเภทปัญหา / สถานที่ / อุปกรณ์</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            activeTab === 'settings'
              ? 'bg-[#FF6B1A] text-white'
              : 'text-neutral-300 hover:text-white'
          }`}
        >
          <Settings className="h-3.5 w-3.5" />
          <span>ตั้งค่าข้อมูลเว็บไซต์</span>
        </button>
      </div>

      {/* TAB 1: Repair Requests Management */}
      {activeTab === 'repairs' && (
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
              <input
                type="text"
                value={repairSearch}
                onChange={(e) => setRepairSearch(e.target.value)}
                placeholder="ค้นหาหมายเลขคำร้อง, ผู้แจ้ง, รหัสเครื่อง..."
                className="w-full rounded-lg border border-white/12 bg-black/40 py-2 pl-9 pr-3 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>

            <select
              value={repairStatusFilter}
              onChange={(e) => setRepairStatusFilter(e.target.value)}
              className="rounded-lg border border-white/12 bg-[#161619] px-3 py-2 text-sm text-white focus:border-[#FF6B1A] focus:outline-none"
            >
              <option value="ALL">ทุกสถานะ</option>
              <option value="PENDING">รอรับเรื่อง</option>
              <option value="IN_PROGRESS">กำลังดำเนินการ</option>
              <option value="UNDER_REVIEW">รอการตรวจสอบ</option>
              <option value="COMPLETED">ดำเนินการเสร็จสิ้น</option>
              <option value="CANCELLED">ยกเลิก</option>
            </select>
          </div>

          {loading ? (
            <div className="h-32 animate-pulse rounded-xl bg-white/5" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-neutral-400">
                    <th className="py-3 pr-3 font-medium">หมายเลขคำร้อง</th>
                    <th className="py-3 pr-3 font-medium">ผู้แจ้ง</th>
                    <th className="py-3 pr-3 font-medium">อุปกรณ์ / ปัญหา</th>
                    <th className="py-3 pr-3 font-medium">ช่างผู้รับผิดชอบ</th>
                    <th className="py-3 pr-3 font-medium">สถานะ</th>
                    <th className="py-3 text-right font-medium">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredRepairs.map((r) => (
                    <tr key={r.id} className="hover:bg-white/[0.03]">
                      <td className="py-3.5 pr-3 font-mono text-xs font-semibold text-[#FF6B1A] tabular-nums">
                        {r.ticketCode}
                      </td>
                      <td className="py-3.5 pr-3">
                        <p className="font-medium text-white">{r.reporterName}</p>
                        <p className="text-xs text-neutral-500">{r.department}</p>
                      </td>
                      <td className="py-3.5 pr-3">
                        <p className="line-clamp-1 max-w-xs text-neutral-200">
                          {r.problemTitle}
                        </p>
                        <p className="font-mono text-xs text-neutral-400">
                          {r.equipmentType} · {r.equipmentCode}
                        </p>
                      </td>
                      <td className="py-3.5 pr-3 text-xs text-neutral-300">
                        {r.technician ? (
                          <span>{r.technician.fullName}</span>
                        ) : (
                          <span className="text-amber-400">ยังไม่ได้มอบหมาย</span>
                        )}
                      </td>
                      <td className="py-3.5 pr-3">
                        <StatusLabel status={r.status} />
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(r.id)}
                            className="rounded-md border border-white/15 px-2.5 py-1.5 text-xs text-neutral-200 hover:bg-white/10"
                          >
                            รายละเอียด
                          </button>
                          {r.status !== 'COMPLETED' && r.status !== 'CANCELLED' && (
                            <button
                              type="button"
                              onClick={() => {
                                setAssigningRepair(r);
                                setSelectedTechId(
                                  r.technicianId
                                    ? String(r.technicianId)
                                    : String(data?.technicians[0]?.id || '')
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-md bg-[#FF6B1A] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#F4510B]"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              <span>มอบหมายงาน</span>
                            </button>
                          )}
                          {r.status === 'UNDER_REVIEW' && (
                            <button
                              type="button"
                              onClick={() => handleCloseJob(r.id)}
                              className="rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                            >
                              ปิดงานเสร็จสิ้น
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Users & Technicians */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          {/* Technicians Summary Table */}
          <div className="glass-panel rounded-2xl p-5">
            <h2 className="mb-3 font-display text-lg font-bold text-white">
              ตารางข้อมูลช่างซ่อมบำรุง
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-neutral-400">
                    <th className="py-2.5 pr-3 font-medium">รหัสช่าง</th>
                    <th className="py-2.5 pr-3 font-medium">ชื่อ-นามสกุล</th>
                    <th className="py-2.5 pr-3 font-medium">ความเชี่ยวชาญ</th>
                    <th className="py-2.5 pr-3 font-medium text-right">งานค้าง</th>
                    <th className="py-2.5 font-medium text-right">ซ่อมเสร็จแล้ว</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(data?.technicians || []).map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 pr-3 font-mono text-xs text-[#FF6B1A]">
                        {t.employeeCode}
                      </td>
                      <td className="py-3 pr-3 font-medium text-white">
                        {t.fullName}
                      </td>
                      <td className="py-3 pr-3 text-neutral-300">{t.specialty}</td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums text-amber-400">
                        {t.activeJobsCount}
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums text-emerald-400">
                        {t.completedJobsCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add User / Technician Form */}
          <form
            onSubmit={handleCreateUser}
            className="glass-panel rounded-2xl p-5 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-white">
              เพิ่มบัญชีผู้ใช้งาน / ช่างซ่อมใหม่
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="text"
                required
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                placeholder="ชื่อ-นามสกุล *"
                className="rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
              <input
                type="email"
                required
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                placeholder="อีเมล *"
                className="rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
              <input
                type="text"
                value={newUserCode}
                onChange={(e) => setNewUserCode(e.target.value)}
                placeholder="รหัสพนักงาน/นักศึกษา"
                className="rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
              <input
                type="password"
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                placeholder="รหัสผ่าน (อย่างน้อย 6 ตัว)"
                className="rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
              <input
                type="text"
                value={newUserDept}
                onChange={(e) => setNewUserDept(e.target.value)}
                placeholder="แผนก/หน่วยงาน"
                className="rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
              <input
                type="tel"
                value={newUserPhone}
                onChange={(e) => setNewUserPhone(e.target.value)}
                placeholder="เบอร์โทรศัพท์"
                className="rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
              <select
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                className="rounded-lg border border-white/12 bg-[#161619] px-3 py-2 text-sm text-white focus:border-[#FF6B1A] focus:outline-none"
              >
                <option value="USER">ผู้แจ้งปัญหา (USER)</option>
                <option value="TECHNICIAN">ช่างซ่อม (TECHNICIAN)</option>
                <option value="ADMIN">ผู้ดูแลระบบ (ADMIN)</option>
              </select>
              {newUserRole === 'TECHNICIAN' && (
                <input
                  type="text"
                  value={newUserSpecialty}
                  onChange={(e) => setNewUserSpecialty(e.target.value)}
                  placeholder="ความเชี่ยวชาญของช่าง"
                  className="rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
                />
              )}
            </div>
            <button
              type="submit"
              className="neon-glow-btn inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#F4510B]"
            >
              <Plus className="h-4 w-4" />
              <span>เพิ่มบัญชีผู้ใช้</span>
            </button>
          </form>

          {/* All Users Table */}
          <div className="glass-panel rounded-2xl p-5">
            <h2 className="mb-3 font-display text-lg font-bold text-white">
              ตารางข้อมูลผู้ใช้งานและสิทธิ์การเข้าถึง
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-neutral-400">
                    <th className="py-2.5 pr-3 font-medium">ชื่อ-นามสกุล</th>
                    <th className="py-2.5 pr-3 font-medium">อีเมล</th>
                    <th className="py-2.5 pr-3 font-medium">รหัส / แผนก</th>
                    <th className="py-2.5 pr-3 font-medium">สิทธิ์การใช้งาน</th>
                    <th className="py-2.5 pr-3 font-medium">สถานะ</th>
                    <th className="py-2.5 text-right font-medium">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(data?.users || []).map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-3 font-medium text-white">
                        {u.fullName}
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs text-neutral-300">
                        {u.email}
                      </td>
                      <td className="py-3 pr-3 text-xs text-neutral-400">
                        {u.memberCode || '-'} · {u.department || '-'}
                      </td>
                      <td className="py-3 pr-3">
                        <select
                          value={u.role}
                          onChange={(e) =>
                            handleRoleChange(u.id, e.target.value as UserRole)
                          }
                          disabled={u.id === user.id}
                          className="rounded border border-white/15 bg-[#161619] px-2.5 py-1 text-xs text-white focus:border-[#FF6B1A] focus:outline-none disabled:opacity-60"
                        >
                          <option value="USER">{ROLE_LABELS.USER}</option>
                          <option value="TECHNICIAN">
                            {ROLE_LABELS.TECHNICIAN}
                          </option>
                          <option value="ADMIN">{ROLE_LABELS.ADMIN}</option>
                        </select>
                      </td>
                      <td className="py-3 pr-3 text-xs">
                        <span
                          className={
                            u.isActive ? 'text-emerald-400' : 'text-rose-400'
                          }
                        >
                          {u.isActive ? 'ใช้งานปกติ' : 'ถูกระงับ'}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {u.id !== user.id && (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(u)}
                              className="rounded border border-white/15 px-2.5 py-1 text-xs text-neutral-300 hover:bg-white/10"
                            >
                              {u.isActive ? 'ระงับ' : 'เปิดใช้'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u.id)}
                              aria-label="ลบผู้ใช้"
                              className="rounded border border-rose-500/30 p-1.5 text-rose-400 hover:bg-rose-500/15"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Catalog (Categories, Locations, Equipment) */}
      {activeTab === 'catalog' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Categories */}
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-base font-semibold text-white">
              <Tag className="h-4 w-4 text-[#FF6B1A]" />
              <span>ประเภทปัญหา</span>
            </div>
            <form onSubmit={handleAddCategory} className="space-y-2.5">
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="ชื่อประเภทปัญหา *"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
              <input
                type="text"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="คำอธิบายสั้นๆ"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={catPriority}
                  onChange={(e) => setCatPriority(e.target.value)}
                  className="rounded-lg border border-white/12 bg-[#161619] px-2.5 py-2 text-xs text-white"
                >
                  <option value="LOW">ปกติ</option>
                  <option value="MEDIUM">ปานกลาง</option>
                  <option value="HIGH">สูง</option>
                  <option value="URGENT">เร่งด่วนมาก</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={catSla}
                  onChange={(e) => setCatSla(e.target.value)}
                  placeholder="SLA (ชม.)"
                  className="rounded-lg border border-white/12 bg-black/40 px-2.5 py-2 font-mono text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-[#FF6B1A] py-2 text-xs font-semibold text-white hover:bg-[#F4510B]"
              >
                เพิ่มประเภทปัญหา
              </button>
            </form>
            <div className="divide-y divide-white/8 pt-2">
              {(data?.categories || []).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-white">{c.name}</p>
                    <p className="text-neutral-500">SLA {c.slaHours} ชม.</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/categories/${c.id}`, {
                        method: 'DELETE',
                      });
                      await loadDashboard();
                      onSettingsUpdated();
                    }}
                    className="text-neutral-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Locations */}
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-base font-semibold text-white">
              <Building2 className="h-4 w-4 text-[#FF6B1A]" />
              <span>สถานที่และห้อง</span>
            </div>
            <form onSubmit={handleAddLocation} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={locRoomCode}
                  onChange={(e) => setLocRoomCode(e.target.value)}
                  placeholder="รหัสห้อง (LAB-303)"
                  className="rounded-lg border border-white/12 bg-black/40 px-3 py-2 font-mono text-xs text-white placeholder-neutral-500"
                />
                <input
                  type="text"
                  required
                  value={locFloor}
                  onChange={(e) => setLocFloor(e.target.value)}
                  placeholder="ชั้น (เช่น ชั้น 3)"
                  className="rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-xs text-white placeholder-neutral-500"
                />
              </div>
              <input
                type="text"
                required
                value={locBuilding}
                onChange={(e) => setLocBuilding(e.target.value)}
                placeholder="ชื่ออาคาร *"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white placeholder-neutral-500"
              />
              <input
                type="text"
                required
                value={locRoomName}
                onChange={(e) => setLocRoomName(e.target.value)}
                placeholder="ชื่อห้อง / สถานที่ *"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white placeholder-neutral-500"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#FF6B1A] py-2 text-xs font-semibold text-white hover:bg-[#F4510B]"
              >
                เพิ่มสถานที่และห้อง
              </button>
            </form>
            <div className="divide-y divide-white/8 pt-2">
              {(data?.locations || []).map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-white">
                      <span className="font-mono text-[#FF6B1A]">{l.roomCode}</span> ·{' '}
                      {l.roomName}
                    </p>
                    <p className="text-neutral-500">
                      {l.building} {l.floor}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/locations/${l.id}`, {
                        method: 'DELETE',
                      });
                      await loadDashboard();
                      onSettingsUpdated();
                    }}
                    className="text-neutral-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Equipment */}
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-base font-semibold text-white">
              <Cpu className="h-4 w-4 text-[#FF6B1A]" />
              <span>ทะเบียนอุปกรณ์ไอที</span>
            </div>
            <form onSubmit={handleAddEquipment} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={eqCode}
                  onChange={(e) => setEqCode(e.target.value)}
                  placeholder="รหัสเครื่อง (PC-01)"
                  className="rounded-lg border border-white/12 bg-black/40 px-3 py-2 font-mono text-xs text-white placeholder-neutral-500"
                />
                <select
                  value={eqType}
                  onChange={(e) => setEqType(e.target.value)}
                  className="rounded-lg border border-white/12 bg-[#161619] px-2.5 py-2 text-xs text-white"
                >
                  <option value="Desktop PC">Desktop PC</option>
                  <option value="Laptop">Laptop</option>
                  <option value="Monitor">Monitor</option>
                  <option value="Printer">Printer</option>
                  <option value="Projector">Projector</option>
                  <option value="Network Device">Network Device</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={eqName}
                onChange={(e) => setEqName(e.target.value)}
                placeholder="ชื่ออุปกรณ์ *"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white placeholder-neutral-500"
              />
              <input
                type="text"
                value={eqBrand}
                onChange={(e) => setEqBrand(e.target.value)}
                placeholder="ยี่ห้อ / รุ่น"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white placeholder-neutral-500"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#FF6B1A] py-2 text-xs font-semibold text-white hover:bg-[#F4510B]"
              >
                เพิ่มทะเบียนอุปกรณ์
              </button>
            </form>
            <div className="divide-y divide-white/8 pt-2">
              {(data?.equipment || []).map((eq) => (
                <div
                  key={eq.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-white">
                      <span className="font-mono text-[#FF6B1A]">
                        {eq.assetCode}
                      </span>{' '}
                      · {eq.name}
                    </p>
                    <p className="text-neutral-500">
                      {eq.equipmentType} · {eq.brandModel || '-'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/equipment/${eq.id}`, {
                        method: 'DELETE',
                      });
                      await loadDashboard();
                      onSettingsUpdated();
                    }}
                    className="text-neutral-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Site Settings */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSiteSettings}
          className="glass-panel max-w-3xl space-y-4 rounded-2xl p-6"
        >
          <h2 className="font-display text-lg font-bold text-white">
            จัดการข้อมูลเว็บไซต์และประกาศระบบ
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-neutral-300">
                ชื่อระบบ / แบรนด์
              </label>
              <input
                type="text"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-300">
                ชื่อหน่วยงาน / สถานศึกษา
              </label>
              <input
                type="text"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-300">
                อีเมลติดต่อศูนย์ไอที
              </label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-neutral-300">
                เบอร์โทรศัพท์ติดต่อ
              </label>
              <input
                type="text"
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-neutral-300">
                เวลาทำการ
              </label>
              <input
                type="text"
                value={serviceHours}
                onChange={(e) => setServiceHours(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-neutral-300">
                ข้อความประกาศบนหน้าแรก
              </label>
              <textarea
                rows={2}
                value={announcementText}
                onChange={(e) => setAnnouncementText(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>
          <button
            type="submit"
            className="neon-glow-btn rounded-lg bg-[#FF6B1A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#F4510B]"
          >
            บันทึกข้อมูลเว็บไซต์
          </button>
        </form>
      )}

      {/* Assign Technician Modal */}
      {assigningRepair && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAssignSubmit}
            className="glass-panel relative w-full max-w-md rounded-2xl p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setAssigningRepair(null)}
              className="absolute right-4 top-4 text-neutral-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <p className="font-mono text-xs text-[#FF6B1A]">
              {assigningRepair.ticketCode}
            </p>
            <h3 className="mt-1 font-display text-lg font-bold text-white">
              มอบหมายงานให้ช่างซ่อม
            </h3>
            <p className="mt-1 text-xs text-neutral-400">
              {assigningRepair.problemTitle}
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-300">
                  เลือกช่างผู้รับผิดชอบ *
                </label>
                <select
                  required
                  value={selectedTechId}
                  onChange={(e) => setSelectedTechId(e.target.value)}
                  className="w-full rounded-lg border border-white/12 bg-[#161619] px-3 py-2.5 text-sm text-white"
                >
                  <option value="">-- เลือกช่างซ่อม --</option>
                  {(data?.technicians || []).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} ({t.employeeCode}) — งานค้าง {t.activeJobsCount}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-300">
                  คำแนะนำเพิ่มเติมสำหรับช่าง
                </label>
                <textarea
                  rows={2}
                  value={assignNote}
                  onChange={(e) => setAssignNote(e.target.value)}
                  placeholder="ระบุข้อมูลเพิ่มเติม..."
                  className="w-full rounded-lg border border-white/12 bg-black/40 p-3 text-sm text-white"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssigningRepair(null)}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-neutral-300"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="neon-glow-btn rounded-lg bg-[#FF6B1A] px-4 py-2 text-xs font-semibold text-white"
              >
                ยืนยันการมอบหมาย
              </button>
            </div>
          </form>
        </div>
      )}

      <RepairDetailModal
        repair={detailRepair}
        onClose={() => setDetailRepair(null)}
      />
    </div>
  );
}
