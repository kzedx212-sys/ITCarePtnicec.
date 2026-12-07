import React, { useCallback, useEffect, useState } from 'react';
import {
  ClipboardPlus,
  History,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MonitorCheck,
  Search,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { apiRequest } from './lib/api.ts';
import type { PublicOverview } from './types.ts';
import { CircuitBackground } from './components/CircuitBackground.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { NotificationBell } from './components/NotificationBell.tsx';
import { ROLE_LABELS } from './components/StatusLabel.tsx';
import { AppPage, HomePage } from './pages/HomePage.tsx';
import { ReportProblemPage } from './pages/ReportProblemPage.tsx';
import { TrackingStatusPage } from './pages/TrackingStatusPage.tsx';
import { RepairHistoryPage } from './pages/RepairHistoryPage.tsx';
import { TechnicianDashboardPage } from './pages/TechnicianDashboardPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';

function MainShell() {
  const { user, setAuthModalOpen, logout } = useAuth();
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [trackingCode, setTrackingCode] = useState<string>('REP-2026-0001');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [overview, setOverview] = useState<PublicOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    try {
      const data = await apiRequest<PublicOverview>('/api/public/overview');
      setOverview(data);
    } catch (err) {
      console.error('Failed to load overview:', err);
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleNavigate = (page: AppPage, ticketCode?: string) => {
    if (ticketCode) {
      setTrackingCode(ticketCode);
    }
    setCurrentPage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: Array<{
    id: AppPage;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
  }> = [
    { id: 'home', label: 'หน้าแรก', icon: Home, visible: true },
    { id: 'report', label: 'แจ้งปัญหาใหม่', icon: ClipboardPlus, visible: true },
    { id: 'tracking', label: 'ติดตามสถานะ', icon: Search, visible: true },
    { id: 'history', label: 'ประวัติการแจ้งซ่อม', icon: History, visible: true },
    {
      id: 'tech-dashboard',
      label: 'จัดการงานช่าง',
      icon: Wrench,
      visible: user?.role === 'TECHNICIAN' || user?.role === 'ADMIN',
    },
    {
      id: 'admin-dashboard',
      label: 'แดชบอร์ดผู้ดูแล',
      icon: LayoutDashboard,
      visible: user?.role === 'ADMIN',
    },
    { id: 'profile', label: 'ข้อมูลส่วนตัว', icon: User, visible: true },
  ];

  const visibleNav = navItems.filter((item) => item.visible);
  const siteBrandName = overview?.siteSettings?.siteName || 'ITCare Nexus';

  return (
    <div className="relative min-h-screen bg-[#151515] text-white">
      <CircuitBackground />

      <div className="relative z-10 flex min-h-screen">
        {/* Desktop Left Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-white/10 bg-[#151515]/95 backdrop-blur-md">
          <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-6">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF6B1A] text-white">
              <MonitorCheck className="h-4 w-4" />
            </div>
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap"
            >
              ITCarePtnicec.
            </button>
          </div>

          <nav className="flex-1 space-y-1 px-3 py-5" aria-label="เมนูหลัก">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#FF6B1A] text-white shadow-[0_0_18px_rgba(255,107,26,0.28)]'
                      : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Sidebar Account Footer */}
          <div className="border-t border-white/10 p-4">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FF6B1A]/15 text-sm font-bold text-[#FF6B1A]">
                    {user.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">
                      {user.fullName}
                    </p>
                    <p className="truncate text-xs text-neutral-400">
                      {ROLE_LABELS[user.role]}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/12 py-2 text-xs font-medium text-neutral-300 transition-colors hover:bg-white/5 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>ออกจากระบบ</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="neon-glow-btn flex w-full items-center justify-center gap-2 rounded-lg bg-[#FF6B1A] py-2.5 text-sm font-semibold text-white hover:bg-[#F4510B]"
              >
                <LogIn className="h-4 w-4" />
                <span>เข้าสู่ระบบ</span>
              </button>
            )}
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex flex-1 flex-col lg:pl-64">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-white/10 bg-[#151515]/90 px-4 backdrop-blur-md sm:h-16 sm:px-8">
            {/* Left: Mobile Menu + Brand Wordmark */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="เปิดเมนูนำทาง"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-neutral-200 hover:bg-white/5 lg:hidden"
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 lg:hidden"
              >
                {siteBrandName}
              </button>

              <span className="hidden text-sm font-medium text-neutral-300 lg:inline whitespace-nowrap">
                {visibleNav.find((n) => n.id === currentPage)?.label}
              </span>
            </div>

            {/* Center: Tablet/Desktop Quick Links */}
            <nav
              className="hidden md:flex lg:hidden items-center gap-5 text-sm font-medium text-neutral-300"
              aria-label="เมนูลัด"
            >
              {visibleNav.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`transition-colors whitespace-nowrap shrink-0 ${
                    currentPage === item.id
                      ? 'text-[#FF6B1A]'
                      : 'hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Right: Notification Bell + Primary Action */}
            <div className="flex items-center gap-2.5 shrink-0">
              <NotificationBell
                onSelectTicket={(code) => handleNavigate('tracking', code)}
              />

              {currentPage !== 'report' && (
                <button
                  type="button"
                  onClick={() => handleNavigate('report')}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B1A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#F4510B] whitespace-nowrap shrink-0"
                >
                  <ClipboardPlus className="h-3.5 w-3.5" />
                  <span>แจ้งปัญหาใหม่</span>
                </button>
              )}

              {!user && (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#FF6B1A]/60 whitespace-nowrap shrink-0 lg:hidden"
                >
                  <LogIn className="h-3.5 w-3.5 text-[#FF6B1A]" />
                  <span>เข้าสู่ระบบ</span>
                </button>
              )}
            </div>
          </header>

          {/* Mobile / Tablet Slide-Down Menu Drawer */}
          {mobileMenuOpen && (
            <div className="fixed inset-x-0 top-14 z-40 border-b border-white/10 bg-[#18181b]/98 p-4 backdrop-blur-lg lg:hidden">
              <div className="space-y-1">
                {visibleNav.map((item) => {
                  const Icon = item.icon;
                  const active = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium ${
                        active
                          ? 'bg-[#FF6B1A] text-white'
                          : 'text-neutral-200 hover:bg-white/5'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 border-t border-white/10 pt-3">
                {user ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {user.fullName}
                      </p>
                      <p className="text-xs text-neutral-400">
                        {ROLE_LABELS[user.role]}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setMobileMenuOpen(false);
                      }}
                      className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-neutral-200"
                    >
                      ออกจากระบบ
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setAuthModalOpen(true);
                    }}
                    className="w-full rounded-lg bg-[#FF6B1A] py-2.5 text-sm font-semibold text-white"
                  >
                    เข้าสู่ระบบ / สมัครสมาชิก
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Page Viewport */}
          <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-6 pb-20 sm:px-8 sm:pt-8 lg:pb-8">
            {currentPage === 'home' && (
              <HomePage
                overview={overview}
                loading={overviewLoading}
                onNavigate={handleNavigate}
              />
            )}
            {currentPage === 'report' && (
              <ReportProblemPage
                overview={overview}
                onNavigate={handleNavigate}
                onCreated={loadOverview}
              />
            )}
            {currentPage === 'tracking' && (
              <TrackingStatusPage initialTicketCode={trackingCode} />
            )}
            {currentPage === 'history' && <RepairHistoryPage />}
            {currentPage === 'tech-dashboard' && <TechnicianDashboardPage />}
            {currentPage === 'admin-dashboard' && (
              <AdminDashboardPage onSettingsUpdated={loadOverview} />
            )}
            {currentPage === 'profile' && (
              <ProfilePage onNavigate={handleNavigate} />
            )}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation (Compact 48px bar, stays well under 15% height cap) */}
      <nav
        aria-label="เมนูหลักมือถือ"
        className="fixed inset-x-0 bottom-0 z-30 grid h-14 grid-cols-4 border-t border-white/10 bg-[#151515]/95 backdrop-blur-md md:hidden"
      >
        {[
          { id: 'home' as AppPage, label: 'หน้าแรก', icon: Home },
          { id: 'report' as AppPage, label: 'แจ้งซ่อม', icon: ClipboardPlus },
          { id: 'tracking' as AppPage, label: 'ติดตาม', icon: Search },
          { id: 'history' as AppPage, label: 'ประวัติ', icon: History },
        ].map((item) => {
          const Icon = item.icon;
          const active = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                active ? 'text-[#FF6B1A]' : 'text-neutral-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainShell />
    </AuthProvider>
  );
}
