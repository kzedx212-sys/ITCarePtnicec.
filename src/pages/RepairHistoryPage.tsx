import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Filter, RotateCcw, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { apiRequest } from '../lib/api.ts';
import type { RepairRequest } from '../types.ts';
import { StatusLabel } from '../components/StatusLabel.tsx';
import { RepairDetailModal } from '../components/RepairDetailModal.tsx';

const EQUIPMENT_TYPES = [
  'ALL',
  'Desktop PC',
  'Laptop',
  'Monitor',
  'Printer',
  'Projector',
  'Network Device',
  'อุปกรณ์ต่อพ่วงอื่นๆ',
];

const STATUS_FILTERS = [
  { value: 'ALL', label: 'ทุกสถานะ' },
  { value: 'PENDING', label: 'รอรับเรื่อง' },
  { value: 'IN_PROGRESS', label: 'กำลังดำเนินการ' },
  { value: 'UNDER_REVIEW', label: 'รอการตรวจสอบ' },
  { value: 'COMPLETED', label: 'ดำเนินการเสร็จสิ้น' },
  { value: 'CANCELLED', label: 'ยกเลิก' },
];

export function RepairHistoryPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<RepairRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [equipmentType, setEquipmentType] = useState('ALL');
  const [reporter, setReporter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [scope, setScope] = useState<'all' | 'mine'>('all');

  const [selectedRepair, setSelectedRepair] = useState<RepairRequest | null>(
    null
  );

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (status !== 'ALL') params.set('status', status);
      if (equipmentType !== 'ALL') params.set('equipmentType', equipmentType);
      if (reporter.trim()) params.set('reporter', reporter.trim());
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      if (scope === 'mine' && user) params.set('scope', 'mine');

      const data = await apiRequest<RepairRequest[]>(
        `/api/repairs?${params.toString()}`
      );
      setItems(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'ไม่สามารถโหลดประวัติการแจ้งซ่อมได้'
      );
    } finally {
      setLoading(false);
    }
  }, [search, status, equipmentType, reporter, dateFrom, dateTo, scope, user]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleOpenDetail = async (id: number) => {
    try {
      const full = await apiRequest<RepairRequest>(`/api/repairs/${id}`);
      setSelectedRepair(full);
    } catch {
      // fallback
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatus('ALL');
    setEquipmentType('ALL');
    setReporter('');
    setDateFrom('');
    setDateTo('');
    setScope('all');
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            ประวัติการแจ้งซ่อมทั้งหมด
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            ค้นหาและกรองประวัติการแจ้งซ่อมตามวันที่ สถานะ ประเภทอุปกรณ์ และชื่อผู้แจ้ง
          </p>
        </div>

        {user && (
          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-1">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                scope === 'all'
                  ? 'bg-[#FF6B1A] text-white'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              ประวัติทั้งหมด
            </button>
            <button
              type="button"
              onClick={() => setScope('mine')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                scope === 'mine'
                  ? 'bg-[#FF6B1A] text-white'
                  : 'text-neutral-300 hover:text-white'
              }`}
            >
              เฉพาะคำร้องของฉัน
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-neutral-300">
            <Filter className="h-4 w-4 text-[#FF6B1A]" />
            <span>ตัวกรองข้อมูล</span>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1 text-xs text-neutral-400 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>ล้างตัวกรอง</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาเลขคำร้อง, รหัสเครื่อง, อาการ..."
              className="w-full rounded-lg border border-white/12 bg-black/40 py-2 pl-9 pr-3 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="กรองตามสถานะ"
            className="rounded-lg border border-white/12 bg-[#161619] px-3 py-2 text-sm text-white focus:border-[#FF6B1A] focus:outline-none"
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            value={equipmentType}
            onChange={(e) => setEquipmentType(e.target.value)}
            aria-label="กรองตามประเภทอุปกรณ์"
            className="rounded-lg border border-white/12 bg-[#161619] px-3 py-2 text-sm text-white focus:border-[#FF6B1A] focus:outline-none"
          >
            {EQUIPMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === 'ALL' ? 'อุปกรณ์ทุกประเภท' : t}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={reporter}
            onChange={(e) => setReporter(e.target.value)}
            placeholder="ชื่อผู้แจ้ง..."
            className="rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
          />

          <div className="flex items-center gap-2">
            <Calendar className="hidden h-4 w-4 shrink-0 text-neutral-500 sm:block" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="ตั้งแต่วันที่"
              className="w-full rounded-lg border border-white/12 bg-black/40 px-2.5 py-2 font-mono text-xs text-white focus:border-[#FF6B1A] focus:outline-none"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="ถึงวันที่"
              className="w-full rounded-lg border border-white/12 bg-black/40 px-2.5 py-2 font-mono text-xs text-white focus:border-[#FF6B1A] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Results Table (Desktop) & Cards (Mobile) */}
      <div className="glass-panel rounded-2xl p-5">
        <div className="mb-4 flex items-center justify-between text-xs text-neutral-400">
          <span>
            พบทั้งหมด <strong className="font-mono text-white">{items.length}</strong> รายการ
          </span>
          <span>คลิกที่รายการเพื่อดูรายละเอียดและการซ่อม</span>
        </div>

        {loading ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-12 animate-pulse rounded-lg bg-white/5"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center text-sm text-neutral-400">
            ไม่พบประวัติการแจ้งซ่อมที่ตรงกับเงื่อนไขการค้นหา
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-neutral-400">
                    <th className="py-3 pr-4 font-medium">หมายเลขคำร้อง</th>
                    <th className="py-3 pr-4 font-medium">ผู้แจ้ง</th>
                    <th className="py-3 pr-4 font-medium">อุปกรณ์ / รหัสเครื่อง</th>
                    <th className="py-3 pr-4 font-medium">อาการเสีย</th>
                    <th className="py-3 pr-4 font-medium">ช่างผู้รับผิดชอบ</th>
                    <th className="py-3 pr-4 font-medium">วันที่แจ้ง</th>
                    <th className="py-3 text-right font-medium">สถานะ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {items.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => handleOpenDetail(item.id)}
                      className="cursor-pointer transition-colors hover:bg-white/[0.04]"
                    >
                      <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#FF6B1A] tabular-nums">
                        {item.ticketCode}
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-white">{item.reporterName}</p>
                        <p className="text-xs text-neutral-500">{item.department}</p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="text-neutral-200">{item.equipmentType}</p>
                        <p className="font-mono text-xs text-neutral-400">
                          {item.equipmentCode}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="line-clamp-1 max-w-xs text-neutral-200">
                          {item.problemTitle}
                        </p>
                        <p className="line-clamp-1 max-w-xs text-xs text-neutral-500">
                          {item.locationText}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-neutral-300">
                        {item.technician ? item.technician.fullName : 'รอมอบหมาย'}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-neutral-400 tabular-nums">
                        {item.reportedDate}
                      </td>
                      <td className="py-3.5 text-right">
                        <StatusLabel status={item.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenDetail(item.id)}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.02] p-4 text-left transition-colors hover:border-[#FF6B1A]/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#FF6B1A]">
                      {item.ticketCode}
                    </span>
                    <StatusLabel status={item.status} />
                  </div>
                  <p className="mt-2 font-semibold text-white">
                    {item.problemTitle}
                  </p>
                  <p className="mt-1 text-xs text-neutral-400">
                    {item.equipmentType} ({item.equipmentCode}) · {item.reporterName}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-neutral-500">
                    วันที่แจ้ง: {item.reportedDate}
                  </p>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <RepairDetailModal
        repair={selectedRepair}
        onClose={() => setSelectedRepair(null)}
      />
    </div>
  );
}
