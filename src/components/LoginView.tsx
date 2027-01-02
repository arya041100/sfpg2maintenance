import React, { useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  LogIn,
  UserPlus,
  User as UserIcon,
  Wrench,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth, googleProvider } from '../firebase';
import {
  isProxyAvailable,
  ProxyAuthSession,
  proxyRegisterWithEmail,
  proxySendPasswordReset,
  proxySignInWithEmail,
} from '../services/proxyClient';
import { formatHariTanggalId } from '../utils/exportUtils';
import { DatePickerButton } from './DatePickerButton';

type AuthMode = 'login' | 'register' | 'reset';

interface LoginViewProps {
  onAuthNotice?: (msg: string) => void;
  onPrepareRegisterName?: (fullName: string | null) => void;
  onProxyLogin?: (session: ProxyAuthSession) => void;
}

function mapFirebaseAuthError(error: unknown): string {
  if (error instanceof FirebaseError) {
    const currentHost =
      typeof window !== 'undefined' ? window.location.hostname : '';
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Alamat email atau kata sandi tidak sesuai. Silakan periksa kembali.';
      case 'auth/invalid-email':
        return 'Format alamat email tidak valid.';
      case 'auth/email-already-in-use':
        return 'Alamat email ini sudah terdaftar. Silakan pindah ke tab Masuk Akun.';
      case 'auth/weak-password':
        return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter.';
      case 'auth/operation-not-allowed':
        return 'Login Email/Password belum diaktifkan. Buka Firebase Console → Authentication → Sign-in method → Email/Password, aktifkan (Enable), lalu Save.';
      case 'auth/popup-closed-by-user':
        return 'Jendela login Google ditutup sebelum selesai.';
      case 'auth/cancelled-popup-request':
        return 'Permintaan login Google sebelumnya dibatalkan. Silakan coba klik sekali lagi.';
      case 'auth/popup-blocked':
        return 'Pop-up login diblokir oleh browser. Izinkan pop-up atau buka melalui Chrome/Edge (bukan browser bawaan WhatsApp).';
      case 'auth/network-request-failed':
        return 'Koneksi ke server login terputus atau diblokir jaringan/VPN. Coba aktifkan Secure DNS, ganti koneksi, atau masuk menggunakan Email & Kata Sandi di bawah.';
      case 'auth/web-storage-unsupported':
        return 'Browser memblokir penyimpanan sesi. Matikan mode penyamaran ketat / aktifkan cookie lalu muat ulang.';
      case 'auth/internal-error':
        return 'Gagal membuka layanan login Google di jaringan ini. Silakan coba lagi atau gunakan Email & Kata Sandi di bawah.';
      case 'auth/too-many-requests':
        return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba kembali.';
      case 'auth/unauthorized-domain':
        return `Domain "${currentHost}" belum diizinkan di Firebase Console (Authentication → Settings → Authorized domains).`;
      default:
        return `Gagal masuk (${error.code}). Silakan coba lagi atau gunakan Email & Kata Sandi di bawah.`;
    }
  }
  return 'Terjadi kendala saat autentikasi. Silakan coba lagi.';
}

const GgfMark: React.FC = () => (
  <svg
    viewBox="0 0 88 40"
    className="w-full h-full"
    aria-label="Logo GGF"
    role="img"
  >
    {/* Stylized sunburst / pineapple crown motif above F */}
    <circle cx="62" cy="11" r="2.2" fill="#22c55e" />
    <circle cx="68" cy="8.5" r="2.4" fill="#f59e0b" />
    <circle cx="74" cy="11.5" r="2.6" fill="#0ea5e9" />
    <circle cx="70" cy="14.5" r="1.9" fill="#84cc16" />
    <circle cx="64" cy="16" r="1.7" fill="#f97316" />
    {/* Bold GGF lettering */}
    <text
      x="6"
      y="30"
      fill="#047857"
      fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
      fontWeight="800"
      fontSize="23"
      letterSpacing="-0.8"
    >
      GGF
    </text>
    {/* Minimal Great Giant Foods tagline bars */}
    <g fill="#15803d" opacity="0.85">
      <rect x="61" y="21" width="18" height="2.2" rx="1" />
      <rect x="61" y="24.5" width="14" height="2.2" rx="1" />
      <rect x="61" y="28" width="16" height="2.2" rx="1" />
    </g>
  </svg>
);

const GoogleIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export const LoginView: React.FC<LoginViewProps> = ({
  onAuthNotice,
  onPrepareRegisterName,
  onProxyLogin,
}) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [suggestEmailFallback, setSuggestEmailFallback] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  });

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError('');
    setSuggestEmailFallback(false);
    setSuccessMsg('');
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setSuggestEmailFallback(false);
    setSuccessMsg('');
    setGoogleLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onAuthNotice?.('Berhasil masuk dengan akun Google.');
    } catch (err) {
      setError(mapFirebaseAuthError(err));
      if (
        err instanceof FirebaseError &&
        [
          'auth/network-request-failed',
          'auth/popup-blocked',
          'auth/internal-error',
          'auth/unauthorized-domain',
          'auth/web-storage-unsupported',
        ].includes(err.code)
      ) {
        setSuggestEmailFallback(true);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Mohon masukkan alamat email terlebih dahulu.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'reset') {
        try {
          await sendPasswordResetEmail(auth, trimmedEmail);
        } catch (resetErr) {
          if (
            resetErr instanceof FirebaseError &&
            resetErr.code === 'auth/network-request-failed' &&
            (await isProxyAvailable())
          ) {
            await proxySendPasswordReset(trimmedEmail);
          } else {
            throw resetErr;
          }
        }
        setSuccessMsg(
          'Link reset kata sandi telah dikirim ke email Anda. Periksa kotak masuk atau folder spam.'
        );
        return;
      }

      if (!password) {
        setError('Mohon masukkan kata sandi terlebih dahulu.');
        return;
      }

      if (mode === 'login') {
        try {
          await signInWithEmailAndPassword(auth, trimmedEmail, password);
          onAuthNotice?.('Berhasil masuk dan menyinkronkan data.');
        } catch (loginErr) {
          if (
            loginErr instanceof FirebaseError &&
            loginErr.code === 'auth/network-request-failed' &&
            onProxyLogin &&
            (await isProxyAvailable())
          ) {
            const proxySess = await proxySignInWithEmail(trimmedEmail, password);
            onProxyLogin(proxySess);
            onAuthNotice?.('Berhasil masuk dan menyinkronkan data.');
          } else {
            throw loginErr;
          }
        }
      } else {
        const trimmedName = fullName.trim();
        if (!trimmedName) {
          setError('Mohon isi nama lengkap untuk pendaftaran akun.');
          return;
        }
        if (password.length < 6) {
          setError('Kata sandi minimal 6 karakter.');
          return;
        }
        onPrepareRegisterName?.(trimmedName);
        try {
          const credential = await createUserWithEmailAndPassword(
            auth,
            trimmedEmail,
            password
          );
          await updateProfile(credential.user, { displayName: trimmedName });
          onAuthNotice?.('Akun berhasil dibuat dan langsung siap digunakan.');
        } catch (regErr) {
          if (
            regErr instanceof FirebaseError &&
            regErr.code === 'auth/network-request-failed' &&
            onProxyLogin &&
            (await isProxyAvailable())
          ) {
            const proxySess = await proxyRegisterWithEmail(
              trimmedName,
              trimmedEmail,
              password
            );
            onPrepareRegisterName?.(null);
            onProxyLogin(proxySess);
            onAuthNotice?.('Akun berhasil dibuat dan langsung siap digunakan.');
          } else {
            onPrepareRegisterName?.(null);
            throw regErr;
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && !(err instanceof FirebaseError)) {
        setError(err.message);
      } else {
        setError(mapFirebaseAuthError(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const isBusy = loading || googleLoading;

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
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/25 to-slate-950/65 pointer-events-none" />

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
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-5 py-8 sm:py-10">
        <div className="w-full max-w-[440px] bg-white rounded-[28px] border border-white/80 shadow-2xl p-6 sm:p-8">
          {/* Top GGF Brand Container */}
          <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl px-4 py-3 flex items-center justify-center gap-3.5 max-w-[330px] mx-auto mb-5">
            <div className="w-[66px] h-11 bg-white rounded-xl border border-slate-100 shadow-sm flex items-center justify-center shrink-0 px-1">
              <GgfMark />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-[22px] text-slate-900 tracking-tight leading-none whitespace-nowrap">
                  SF PG2
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold leading-tight whitespace-nowrap shrink-0">
                  Live Sync
                </span>
              </div>
              <p className="text-[11.5px] font-semibold text-emerald-700 mt-1 whitespace-nowrap">
                Smart Farm • Plantation Group 2
              </p>
            </div>
          </div>

          {/* Card Heading */}
          <h1 className="font-display text-[21px] sm:text-[22px] font-extrabold text-slate-900 text-center tracking-tight mb-5">
            Sistem Manajemen Kesiapan Unit
          </h1>

          {/* Mode Tabs: Masuk Akun / Daftar Akun */}
          {mode !== 'reset' && (
            <div
              className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100 border border-slate-200/70 mb-5"
              role="tablist"
              aria-label="Pilih mode autentikasi"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`h-10 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <LogIn
                  className={`w-4 h-4 shrink-0 ${
                    mode === 'login' ? 'text-orange-500' : 'text-orange-400'
                  }`}
                />
                <span>Masuk Akun</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`h-10 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <UserPlus
                  className={`w-4 h-4 shrink-0 ${
                    mode === 'register' ? 'text-emerald-600' : 'text-emerald-500'
                  }`}
                />
                <span>Daftar Akun</span>
              </button>
            </div>
          )}

          {/* Reset Header */}
          {mode === 'reset' && (
            <div className="mb-5 flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali</span>
              </button>
              <span className="text-sm font-bold text-slate-900">Reset Kata Sandi</span>
            </div>
          )}

          {/* Alerts */}
          {error && (
            <div
              role="alert"
              className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-[13px] text-red-700 flex items-start gap-2 leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div className="min-w-0 space-y-1.5">
                <p>{error}</p>
                {suggestEmailFallback && (
                  <button
                    type="button"
                    onClick={() => {
                      emailInputRef.current?.focus();
                      emailInputRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center',
                      });
                    }}
                    className="inline-flex items-center text-xs font-bold text-orange-700 hover:text-orange-800 underline underline-offset-2 cursor-pointer"
                  >
                    Lanjut login dengan Email &amp; Kata Sandi
                  </button>
                )}
              </div>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-4 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-[13px] text-emerald-800 flex items-start gap-2 leading-relaxed"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Google Quick Login Button */}
          {mode !== 'reset' && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isBusy}
                className="w-full h-12 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex items-center justify-center gap-2.5 text-[14.5px] font-bold text-slate-800 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {googleLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin text-slate-500" />
                ) : (
                  <GoogleIcon />
                )}
                <span>Masuk Cepat dengan Google</span>
              </button>

              {/* Divider */}
              <div className="my-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
                <span className="text-[11px] font-bold tracking-[0.06em] text-slate-400 uppercase whitespace-nowrap">
                  {mode === 'login'
                    ? 'ATAU MASUK DENGAN EMAIL'
                    : 'ATAU DAFTAR DENGAN EMAIL'}
                </span>
                <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
              </div>
            </>
          )}

          {/* Email / Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-[13px] font-semibold text-slate-700 mb-1.5"
                >
                  Nama Lengkap
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    autoComplete="name"
                    disabled={isBusy}
                    className="w-full h-12 pl-10 pr-4 rounded-2xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/15 focus:border-orange-500 transition-colors disabled:opacity-60"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-[13px] font-semibold text-slate-700 mb-1.5"
              >
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={emailInputRef}
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  autoComplete="email"
                  disabled={isBusy}
                  className="w-full h-12 pl-10 pr-4 rounded-2xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/15 focus:border-orange-500 transition-colors disabled:opacity-60"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="auth-password"
                    className="text-[13px] font-semibold text-slate-700"
                  >
                    Kata Sandi
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-[13px] font-semibold text-orange-600 hover:text-orange-700 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Lupa Kata Sandi?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={
                      mode === 'login' ? 'current-password' : 'new-password'
                    }
                    disabled={isBusy}
                    className="w-full h-12 pl-10 pr-11 rounded-2xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/15 focus:border-orange-500 transition-colors disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isBusy}
              className="w-full h-12 mt-2 rounded-2xl bg-orange-500 hover:bg-orange-600 active:scale-[0.99] text-white font-bold text-[15px] shadow-[0_8px_18px_-6px_rgba(249,115,22,0.55)] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : mode === 'register' ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              <span>
                {loading
                  ? 'Menghubungkan...'
                  : mode === 'register'
                    ? 'Daftar & Sinkronkan Data'
                    : mode === 'reset'
                      ? 'Kirim Link Reset Sandi'
                      : 'Masuk & Sinkronkan Data'}
              </span>
            </button>
          </form>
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
