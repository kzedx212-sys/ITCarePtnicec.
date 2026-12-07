import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { formatThaiDateTime } from './StatusLabel.tsx';

interface NotificationBellProps {
  onSelectTicket: (ticketCode: string) => void;
}

export function NotificationBell({ onSelectTicket }: NotificationBellProps) {
  const {
    user,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!user) return null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="การแจ้งเตือน"
        className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-neutral-200 transition-colors hover:border-[#FF6B1A]/50 hover:text-white"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded bg-[#FF6B1A] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="glass-panel absolute right-0 z-50 mt-2 w-80 sm:w-96 rounded-xl shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <h3 className="text-sm font-semibold text-white">
              การแจ้งเตือน ({unreadCount} ใหม่)
            </h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllNotificationsRead()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#FF6B1A] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>อ่านทั้งหมด</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-neutral-400">
                ยังไม่มีการแจ้งเตือนในขณะนี้
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={async () => {
                    if (!n.isRead) {
                      await markNotificationRead(n.id);
                    }
                    if (n.ticketCode) {
                      onSelectTicket(n.ticketCode);
                    }
                    setOpen(false);
                  }}
                  className={`block w-full px-4 py-3 text-left transition-colors hover:bg-white/5 ${
                    n.isRead ? 'opacity-70' : 'bg-[#FF6B1A]/6'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-white">
                      {n.title}
                    </span>
                    {!n.isRead && (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-sm bg-[#FF6B1A]" />
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-neutral-300">
                    {n.message}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2 font-mono text-[11px] text-neutral-500">
                    {n.ticketCode && <span>{n.ticketCode}</span>}
                    {n.ticketCode && <span aria-hidden="true">·</span>}
                    <span>{formatThaiDateTime(n.createdAt)}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
