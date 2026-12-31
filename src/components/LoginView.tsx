import React, { useState } from 'react';
import { Eye, EyeOff, Lock, User, Wrench, ArrowRight } from 'lucide-react';
import { UserSession } from '../types/report';
import { formatHariTanggalId } from '../utils/exportUtils';
import { DatePickerButton } from './DatePickerButton';

interface LoginViewProps {
  onLogin: (session: UserSession) => void;
}

interface DemoAccount {
  username: string;
  password: string;
  fullName: string;
  role: UserSession['role'];
  seksi: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    username: 'admin',
    password: '123',
    fullName: 'Agus Setiawan',
    role: 'Foreman',
    seksi: 'Workshop Traktor & Implement',
  },
  {
    username: 'supervisor',
    password: '123',
    fullName: 'Slamet Riyadi',
    role: 'Supervisor',
    seksi: 'Maintenance Farm. Serv. Dept.',
  },
  {
    username: 'mekanik',
    password: '123',
    fullName: 'Budi Santoso',
    role: 'Mekanik',
    seksi: 'Regu A — Workshop KM 77',
  },
];

export const LoginView: React.FC<LoginViewProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedUser = username.trim().toLowerCase();
    if (!trimmedUser || !password.trim()) {
      setError('Mohon isi nama pengguna dan kata sandi terlebih dahulu.');
      return;
    }

    const matched = DEMO_ACCOUNTS.find(
      (acc) => acc.username === trimmedUser && acc.password === password
    );

    if (matched) {
      onLogin({
        username: matched.username,
        fullName: matched.fullName,
        role: matched.role,
        seksi: matched.seksi,
        loggedInAt: new Date().toISOString(),
      });
      return;
    }

    // Simple flexible login: accept any non-empty password >= 3 chars for custom operator names
    if (password.trim().length >= 3) {
      const formattedName = trimmedUser
        .split(/[._\s-]+/)
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
      onLogin({
        username: trimmedUser,
        fullName: formattedName || 'Operator Maintenance',
        role: 'Foreman',
        seksi: 'Maintenance Farm. Serv. Dept.',
        loggedInAt: new Date().toISOString(),
      });
      return;
    }

    setError('Kata sandi minimal 3 karakter atau gunakan akun akses cepat di bawah.');
  };

  const handleQuickLogin = (account: DemoAccount) => {
    setUsername(account.username);
    setPassword(account.password);
    setError('');
    onLogin({
      username: account.username,
      fullName: account.fullName,
      role: account.role,
      seksi: account.seksi,
      loggedInAt: new Date().toISOString(),
    });
  };

  return (
    <div className="min-h-screen relative flex flex-col justify-between overflow-hidden bg-slate-900">
      {/* Full-Screen Background Photo */}
      <img
        src="/assets/aistudio/Screenshot_2026-10-27_102039_3298fce4.png"
        alt="Unit Boom Sprayer di Perkebunan Nanas PT. Great Giant Pineapple"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      {/* Subtle scrim for crisp readability across photo */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/65 via-slate-950/25 to-slate-950/70 pointer-events-none" />

      {/* Top Row: Brand & Date Picker Pill */}
      <header className="relative z-20 px-5 sm:px-8 pt-5 sm:pt-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center shrink-0 shadow-md">
            <Wrench className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-bold text-base sm:text-lg tracking-tight text-white drop-shadow-sm truncate">
              SFPG2 Maintenance
            </p>
            <p className="text-xs text-slate-100 drop-shadow-sm truncate">
              PT. Great Giant Pineapple · Terbanggi Besar KM.77
            </p>
          </div>
        </div>

        <DatePickerButton value={selectedDate} onChange={setSelectedDate} />
      </header>

      {/* Center Login Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-md bg-white/95 backdrop-blur-md border border-white/70 rounded-xl shadow-2xl p-7 sm:p-8">
          <div className="mb-7">
            <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Masuk ke Sistem
            </h2>
              <p className="text-sm text-slate-500 mt-1.5">
                Silakan masuk untuk menginput laporan dan memantau ringkasan maintenance unit.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Username / ID Karyawan
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: admin"
                    autoComplete="username"
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    autoComplete="current-password"
                    className="w-full h-11 pl-10 pr-11 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-11 mt-2 bg-emerald-700 hover:bg-emerald-800 text-white font-medium text-sm rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Masuk ke Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Simple Quick Demo Access */}
            <div className="mt-7 pt-6 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-500 mb-3">
                Akses Cepat Akun Demo (Sandi: <span className="font-mono text-slate-700">123</span>)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => handleQuickLogin(acc)}
                    className="px-3 py-2 text-left rounded-lg border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/40 transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-slate-900 truncate">{acc.role}</p>
                    <p className="text-[11px] font-mono text-slate-500 truncate">
                      {acc.username}
                    </p>
                  </button>
                ))}
              </div>
            </div>
        </div>
      </main>

      {/* Bottom Footer */}
      <footer className="relative z-10 px-5 sm:px-8 pb-5 sm:pb-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-100 drop-shadow-sm">
        <span>Maintenance Farm. Serv. Dept. · Lampung Tengah</span>
        <span className="font-mono tabular-nums">{formatHariTanggalId(new Date())}</span>
      </footer>
    </div>
  );
};
