import React, { useState } from 'react';
import { Lock, LogIn, Mail, Phone, Building2, User, UserPlus, X, IdCard } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [memberCode, setMemberCode] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!authModalOpen) return null;

  const handleGoogle = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginWithGoogle();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
      } else {
        await registerWithEmail({
          email,
          password,
          fullName,
          memberCode,
          phone,
          department,
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'ดำเนินการไม่สำเร็จ';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="glass-panel relative w-full max-w-md rounded-xl p-6 shadow-2xl">
        <button
          type="button"
          onClick={() => setAuthModalOpen(false)}
          aria-label="ปิดหน้าต่าง"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5">
          <h2
            id="auth-modal-title"
            className="font-display text-xl font-bold text-white"
          >
            {mode === 'login' ? 'เข้าสู่ระบบใช้งาน' : 'สมัครสมาชิกใหม่'}
          </h2>
          <p className="mt-1 text-sm text-neutral-400">
            ระบบแจ้งปัญหาและแจ้งซ่อมคอมพิวเตอร์องค์กร
          </p>
        </div>

        {/* Segmented Tab */}
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-white/5 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition-colors ${
              mode === 'login'
                ? 'bg-[#FF6B1A] text-white'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            <LogIn className="h-4 w-4" />
            <span>เข้าสู่ระบบ</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition-colors ${
              mode === 'register'
                ? 'bg-[#FF6B1A] text-white'
                : 'text-neutral-300 hover:text-white'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            <span>สมัครสมาชิก</span>
          </button>
        </div>

        {/* Google Sign-In */}
        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogle}
          className="flex w-full items-center justify-center gap-3 rounded-lg border border-white/15 bg-white px-4 py-2.5 text-sm font-semibold text-[#151515] transition-colors hover:bg-neutral-100 disabled:opacity-60"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>เข้าสู่ระบบด้วยบัญชี Google</span>
        </button>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-xs text-neutral-500">หรือใช้อีเมลองค์กร</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <>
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
                    placeholder="เช่น พิมพ์ชนก ใจดี"
                    className="w-full rounded-lg border border-white/12 bg-black/40 py-2 pl-9 pr-3 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                      placeholder="STD-660142"
                      className="w-full rounded-lg border border-white/12 bg-black/40 py-2 pl-9 pr-3 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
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
                      placeholder="081-234-5678"
                      className="w-full rounded-lg border border-white/12 bg-black/40 py-2 pl-9 pr-3 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
                    />
                  </div>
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
                    placeholder="เช่น คณะวิทยาศาสตร์ / ฝ่ายการเงิน"
                    className="w-full rounded-lg border border-white/12 bg-black/40 py-2 pl-9 pr-3 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-300">
              อีเมล *
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@organization.ac.th"
                className="w-full rounded-lg border border-white/12 bg-black/40 py-2 pl-9 pr-3 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-300">
              รหัสผ่าน *
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="อย่างน้อย 6 ตัวอักษร"
                className="w-full rounded-lg border border-white/12 bg-black/40 py-2 pl-9 pr-3 text-sm text-white placeholder-neutral-500 focus:border-[#FF6B1A] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="neon-glow-btn mt-2 w-full rounded-lg bg-[#FF6B1A] py-2.5 text-sm font-semibold text-white hover:bg-[#F4510B] disabled:opacity-60"
          >
            {submitting
              ? 'กำลังดำเนินการ...'
              : mode === 'login'
              ? 'เข้าสู่ระบบ'
              : 'สร้างบัญชีผู้ใช้งาน'}
          </button>
        </form>
      </div>
    </div>
  );
}
