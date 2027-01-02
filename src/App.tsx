import React, { useEffect, useState } from 'react';
import {
  Menu,
  Plus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MailWarning,
  Database,
  RefreshCw,
} from 'lucide-react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  User,
} from 'firebase/auth';
import { auth } from './firebase';
import {
  buildUserSession,
  deleteReportFromFirestore,
  ensureUserProfile,
  getReadableFirestoreError,
  saveReportToFirestore,
  seedStarterReportsToFirestore,
  subscribeReports,
} from './services/reportService';
import { GroupPekerjaanCode, MaintenanceReport, UserSession } from './types/report';
import { LoginView } from './components/LoginView';
import { ActivePage, Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { ReportFormView } from './components/ReportFormView';
import { ReportsTableView } from './components/ReportsTableView';
import { ReportDetailModal } from './components/ReportDetailModal';
import { DatePickerButton } from './components/DatePickerButton';

export function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [user, setUser] = useState<UserSession | null>(null);
  const [reports, setReports] = useState<MaintenanceReport[]>([]);
  const [reportsLoaded, setReportsLoaded] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [resendingVerify, setResendingVerify] = useState(false);
  const [checkingVerify, setCheckingVerify] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [editingReport, setEditingReport] = useState<MaintenanceReport | null>(null);
  const [inspectingReport, setInspectingReport] = useState<MaintenanceReport | null>(null);
  const [tableInitialDay, setTableInitialDay] = useState<string>('ALL');
  const [tableInitialMonth, setTableInitialMonth] = useState<string>('ALL');
  const [tableInitialYear, setTableInitialYear] = useState<string>('ALL');
  const [tableKey, setTableKey] = useState<number>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  });

  const reportDates = React.useMemo(
    () => new Set(reports.map((r) => r.tanggal).filter(Boolean)),
    [reports]
  );

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      setSyncError(null);
      if (fbUser) {
        setUser(buildUserSession(fbUser));
        setAuthReady(true);
        try {
          const syncedSession = await ensureUserProfile(fbUser);
          setUser(syncedSession);
        } catch (err) {
          console.error('Failed to sync user profile:', err);
          setSyncError(
            'Profil akun belum tersinkronisasi ke cloud. Pastikan email sudah terverifikasi.'
          );
        }
      } else {
        setUser(null);
        setReports([]);
        setReportsLoaded(false);
        setEditingReport(null);
        setInspectingReport(null);
        setAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, []);

  // Real-time Firestore listener gated on authReady & signed-in user
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    setReportsLoaded(false);
    setSyncError(null);
    const unsubscribe = subscribeReports(
      firebaseUser,
      (rows) => {
        setReports(rows);
        setReportsLoaded(true);
      },
      (err) => {
        console.error('Report subscription error:', err);
        setReportsLoaded(true);
        setSyncError('Gagal memuat sinkronisasi laporan dari Firestore.');
      }
    );
    return () => unsubscribe();
  }, [authReady, firebaseUser?.uid, firebaseUser?.emailVerified]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.type === 'error' ? 5500 : 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') =>
    setToast({ message: msg, type });

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setActivePage('dashboard');
    } catch (err) {
      console.error('Sign out error:', err);
      showToast('Gagal keluar dari akun. Silakan coba lagi.', 'error');
    }
  };

  const handleSaveReport = async (report: MaintenanceReport, isEdit: boolean) => {
    if (!firebaseUser) return;
    try {
      await firebaseUser.reload();
      const freshUser = auth.currentUser;
      if (freshUser && freshUser.emailVerified && !user?.emailVerified) {
        await freshUser.getIdToken(true);
        setFirebaseUser(freshUser);
        setUser(buildUserSession(freshUser));
      }
      if (freshUser && !freshUser.emailVerified) {
        showToast(
          'Verifikasi email Anda terlebih dahulu sebelum menyimpan ke cloud.',
          'error'
        );
        return;
      }
      await saveReportToFirestore(report, firebaseUser.uid, isEdit);
      showToast(
        isEdit
          ? `Perubahan laporan ${report.noSpk || report.id} berhasil disinkronkan.`
          : `Laporan baru ${report.noSpk || report.id} berhasil disimpan ke cloud.`,
        'success'
      );
      setEditingReport(null);
      setActivePage('data');
    } catch (err) {
      console.error('Save report error:', err);
      showToast(
        getReadableFirestoreError(err, 'Gagal menyimpan laporan ke database.'),
        'error'
      );
    }
  };

  const handleDeleteReport = async (id: string) => {
    if (!firebaseUser) return;
    if (!firebaseUser.emailVerified) {
      showToast(
        'Verifikasi email Anda terlebih dahulu sebelum menghapus laporan.',
        'error'
      );
      return;
    }
    const found = reports.find((r) => r.id === id);
    try {
      await deleteReportFromFirestore(id);
      showToast(`Laporan ${found?.noSpk ?? ''} telah dihapus dari cloud.`, 'success');
    } catch (err) {
      console.error('Delete report error:', err);
      showToast(
        getReadableFirestoreError(err, 'Gagal menghapus laporan dari database.'),
        'error'
      );
    }
  };

  const handleSeedStarterReports = async () => {
    if (!firebaseUser || !firebaseUser.emailVerified || seeding) return;
    setSeeding(true);
    try {
      const count = await seedStarterReportsToFirestore(firebaseUser.uid);
      showToast(`${count} laporan contoh berhasil dimuat ke database cloud.`, 'success');
    } catch (err) {
      console.error('Seed error:', err);
      showToast(
        getReadableFirestoreError(err, 'Gagal memuat data contoh ke Firestore.'),
        'error'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleResendVerification = async () => {
    if (!firebaseUser || resendingVerify) return;
    setResendingVerify(true);
    try {
      await sendEmailVerification(firebaseUser);
      showToast(
        'Email verifikasi telah dikirim ulang. Cek kotak masuk atau spam.',
        'success'
      );
    } catch (err) {
      console.error('Resend verification error:', err);
      showToast('Gagal mengirim ulang email verifikasi. Coba beberapa saat lagi.', 'error');
    } finally {
      setResendingVerify(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!firebaseUser || checkingVerify) return;
    setCheckingVerify(true);
    try {
      await firebaseUser.reload();
      const updated = auth.currentUser;
      if (updated && updated.emailVerified) {
        // Force refresh ID token so Firestore security rules immediately see email_verified: true
        await updated.getIdToken(true);
        setFirebaseUser(updated);
        const synced = await ensureUserProfile(updated);
        setUser(synced);
        showToast('Email berhasil terverifikasi! Live Sync aktif.', 'success');
      } else {
        showToast('Email belum terverifikasi. Silakan klik link di email Anda.', 'error');
      }
    } catch (err) {
      console.error('Refresh verification error:', err);
      showToast('Gagal memeriksa status verifikasi email.', 'error');
    } finally {
      setCheckingVerify(false);
    }
  };

  const handleStartNewReport = () => {
    setEditingReport(null);
    setActivePage('input');
  };

  const handleEditReport = (report: MaintenanceReport) => {
    setEditingReport(report);
    setActivePage('input');
  };

  const handleQuickUpdateGroup = async (
    report: MaintenanceReport,
    group: GroupPekerjaanCode
  ) => {
    if (!firebaseUser || report.group === group) return;
    const prevReport = report;
    const updated: MaintenanceReport = {
      ...report,
      group,
      updatedAt: new Date().toISOString(),
    };
    setInspectingReport(updated);
    try {
      await firebaseUser.reload();
      const freshUser = auth.currentUser;
      if (freshUser && freshUser.emailVerified && !user?.emailVerified) {
        await freshUser.getIdToken(true);
        setFirebaseUser(freshUser);
        setUser(buildUserSession(freshUser));
      }
      if (freshUser && !freshUser.emailVerified) {
        setInspectingReport(prevReport);
        showToast(
          'Verifikasi email Anda terlebih dahulu sebelum mengubah laporan di cloud.',
          'error'
        );
        return;
      }
      await saveReportToFirestore(updated, firebaseUser.uid, true);
      showToast(`Group pekerjaan diubah ke ${group}.`, 'success');
    } catch (err) {
      console.error('Quick update group error:', err);
      setInspectingReport(prevReport);
      showToast(
        getReadableFirestoreError(err, 'Gagal memperbarui group pekerjaan.'),
        'error'
      );
    }
  };

  const handleOpenDataTable = (
    monthFilter?: string,
    yearFilter?: string,
    dayFilter?: string
  ) => {
    setTableInitialDay(dayFilter ?? 'ALL');
    setTableInitialMonth(monthFilter ?? 'ALL');
    setTableInitialYear(yearFilter ?? 'ALL');
    setTableKey((k) => k + 1);
    setActivePage('data');
  };

  const handleFilterByExactDate = (isoDate: string) => {
    const parts = isoDate.split('-');
    if (parts.length === 3) {
      handleOpenDataTable(parts[1], parts[0], parts[2]);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
        <p className="text-sm font-medium">Memeriksa sesi akun...</p>
      </div>
    );
  }

  if (!firebaseUser || !user) {
    return <LoginView onAuthNotice={showToast} />;
  }

  const pageBreadcrumb =
    activePage === 'dashboard'
      ? 'Dashboard'
      : activePage === 'input'
        ? editingReport
          ? `Edit Laporan · ${editingReport.noSpk}`
          : 'Input Laporan Baru'
        : 'Data Laporan';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        activePage={activePage}
        onNavigate={(page) => {
          if (page === 'input') {
            setEditingReport(null);
          }
          if (page === 'data') {
            setTableInitialDay('ALL');
            setTableInitialMonth('ALL');
            setTableInitialYear('ALL');
            setTableKey((k) => k + 1);
          }
          setActivePage(page);
        }}
        user={user}
        onLogout={handleLogout}
        reportCount={reports.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Contextual Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                Maintenance Farm. Serv.
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">{pageBreadcrumb}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activePage !== 'input' && (
              <button
                type="button"
                onClick={handleStartNewReport}
                className="h-10 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden md:inline">Input Laporan</span>
              </button>
            )}
            <DatePickerButton
              value={selectedDateIso}
              onChange={setSelectedDateIso}
              onFilterByDate={handleFilterByExactDate}
              reportDates={reportDates}
            />
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto space-y-5">
          {/* Email Verification Gate Notice for Email/Password accounts */}
          {!firebaseUser.emailVerified && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-sm text-amber-900 min-w-0">
                <MailWarning className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Email <strong>{firebaseUser.email}</strong> belum terverifikasi. Verifikasi email
                  terlebih dahulu agar dapat menyimpan dan menghapus laporan ke cloud.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={resendingVerify}
                  className="h-8 px-3 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {resendingVerify ? 'Mengirim...' : 'Kirim Ulang'}
                </button>
                <button
                  type="button"
                  onClick={handleRefreshVerification}
                  disabled={checkingVerify}
                  className="h-8 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${checkingVerify ? 'animate-spin' : ''}`} />
                  <span>Cek Status</span>
                </button>
              </div>
            </div>
          )}

          {/* Sync Error Notice */}
          {syncError && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700"
            >
              {syncError}
            </div>
          )}

          {/* Optional Starter Seed Banner (Explicit User Action, <= 10 docs) */}
          {reportsLoaded &&
            firebaseUser.emailVerified &&
            reports.length === 0 &&
            activePage !== 'input' && (
              <div className="bg-white border border-slate-200 rounded-xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-sm text-slate-700">
                  <Database className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Belum ada laporan tersimpan di akun cloud Anda. Mulai input baru atau muat 10
                    laporan contoh.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSeedStarterReports}
                  disabled={seeding}
                  className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {seeding && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{seeding ? 'Memuat...' : 'Muat Data Contoh (10)'}</span>
                </button>
              </div>
            )}

          {activePage === 'dashboard' && (
            <DashboardView
              reports={reports}
              onCreateNew={handleStartNewReport}
              onOpenDataTable={handleOpenDataTable}
              onInspectReport={setInspectingReport}
            />
          )}

          {activePage === 'input' && (
            <ReportFormView
              key={editingReport?.id ?? 'new-report'}
              initialReport={editingReport}
              defaultAuthor={user.fullName}
              onSave={handleSaveReport}
              onCancel={() => {
                setEditingReport(null);
                setActivePage('data');
              }}
            />
          )}

          {activePage === 'data' && (
            <ReportsTableView
              key={tableKey}
              reports={reports}
              initialDayFilter={tableInitialDay}
              initialMonthFilter={tableInitialMonth}
              initialYearFilter={tableInitialYear}
              onInspect={setInspectingReport}
              onEdit={handleEditReport}
              onDelete={handleDeleteReport}
              onCreateNew={handleStartNewReport}
            />
          )}
        </main>
      </div>

      {/* Report Detail / PDF Print Modal */}
      {inspectingReport && (
        <ReportDetailModal
          report={inspectingReport}
          onClose={() => setInspectingReport(null)}
          onEdit={handleEditReport}
          onChangeGroup={handleQuickUpdateGroup}
        />
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg shadow-lg flex items-start gap-2.5 text-sm max-w-md ${
            toast.type === 'error'
              ? 'bg-red-700 text-white border border-red-600'
              : 'bg-slate-900 text-white'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-100 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default App;
