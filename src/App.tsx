import React, { useEffect, useRef, useState } from 'react';
import {
  Menu,
  Plus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Database,
} from 'lucide-react';
import {
  onAuthStateChanged,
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
import {
  buildUserSessionFromProxy,
  isProxyAvailable,
  loadProxySession,
  ProxyAuthSession,
  proxyDeleteReport,
  proxyEnsureUserProfile,
  proxyListReports,
  proxySaveReport,
  proxySeedStarterReports,
  saveProxySession,
} from './services/proxyClient';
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
  const [proxySession, setProxySession] = useState<ProxyAuthSession | null>(null);
  const [user, setUser] = useState<UserSession | null>(null);
  const [reports, setReports] = useState<MaintenanceReport[]>([]);
  const [reportsLoaded, setReportsLoaded] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const pendingRegisterNameRef = useRef<string | null>(null);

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
        saveProxySession(null);
        setProxySession(null);
        const overrideName = pendingRegisterNameRef.current ?? undefined;
        pendingRegisterNameRef.current = null;
        setUser(buildUserSession(fbUser, overrideName));
        setAuthReady(true);
        try {
          const syncedSession = await ensureUserProfile(fbUser, overrideName);
          setUser(syncedSession);
        } catch (err) {
          console.error('Failed to sync user profile:', err);
          setSyncError('Profil akun belum tersinkronisasi ke cloud. Coba periksa koneksi internet.');
        }
      } else {
        const storedProxy = loadProxySession();
        if (storedProxy && (await isProxyAvailable())) {
          setProxySession(storedProxy);
          setUser(buildUserSessionFromProxy(storedProxy));
          setAuthReady(true);
          try {
            const { session: freshProxy, user: syncedUser } =
              await proxyEnsureUserProfile(storedProxy);
            setProxySession(freshProxy);
            setUser(syncedUser);
          } catch (err) {
            console.error('Proxy profile sync error:', err);
            setSyncError('Profil akun belum tersinkronisasi ke cloud. Coba periksa koneksi internet.');
          }
          return;
        }
        setProxySession(null);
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

  // Real-time Firestore listener gated on authReady & signed-in user (direct SDK or proxy polling)
  useEffect(() => {
    if (!authReady) return;
    if (firebaseUser) {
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
    }

    if (!proxySession) return;
    let cancelled = false;
    const syncProxyReports = async () => {
      const current = loadProxySession() ?? proxySession;
      if (!current) return;
      try {
        const { session: fresh, reports: rows } = await proxyListReports(current);
        if (cancelled) return;
        if (fresh.idToken !== current.idToken) {
          setProxySession(fresh);
        }
        setReports(rows);
        setReportsLoaded(true);
        setSyncError(null);
      } catch (err) {
        if (cancelled) return;
        console.error('Proxy report sync error:', err);
        setReportsLoaded(true);
        setSyncError('Gagal memuat sinkronisasi laporan melalui proxy server.');
      }
    };
    void syncProxyReports();
    const interval = window.setInterval(() => {
      void syncProxyReports();
    }, 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [authReady, firebaseUser?.uid, firebaseUser?.emailVerified, proxySession?.uid]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.type === 'error' ? 5500 : 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') =>
    setToast({ message: msg, type });

  const handleLogout = async () => {
    try {
      if (firebaseUser) {
        await signOut(auth);
      }
      saveProxySession(null);
      setProxySession(null);
      setUser(null);
      setReports([]);
      setReportsLoaded(false);
      setEditingReport(null);
      setInspectingReport(null);
      setActivePage('dashboard');
    } catch (err) {
      console.error('Sign out error:', err);
      showToast('Gagal keluar dari akun. Silakan coba lagi.', 'error');
    }
  };

  const handleProxyLogin = async (session: ProxyAuthSession) => {
    setProxySession(session);
    setUser(buildUserSessionFromProxy(session));
    setSyncError(null);
    setActivePage('dashboard');
    try {
      const { session: fresh, user: synced } = await proxyEnsureUserProfile(session);
      setProxySession(fresh);
      setUser(synced);
    } catch (err) {
      console.error('Proxy profile init error:', err);
    }
  };

  const refreshProxyReportsNow = async (session: ProxyAuthSession) => {
    const { session: fresh, reports: rows } = await proxyListReports(session);
    setProxySession(fresh);
    setReports(rows);
  };

  const handleSaveReport = async (report: MaintenanceReport, isEdit: boolean) => {
    if (!firebaseUser && !proxySession) return;
    try {
      if (firebaseUser) {
        await saveReportToFirestore(report, firebaseUser.uid, isEdit);
      } else if (proxySession) {
        const fresh = await proxySaveReport(proxySession, report, isEdit);
        await refreshProxyReportsNow(fresh);
      }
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
    if (!firebaseUser && !proxySession) return;
    const found = reports.find((r) => r.id === id);
    try {
      if (firebaseUser) {
        await deleteReportFromFirestore(id);
      } else if (proxySession) {
        const fresh = await proxyDeleteReport(proxySession, id);
        await refreshProxyReportsNow(fresh);
      }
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
    if ((!firebaseUser && !proxySession) || seeding) return;
    setSeeding(true);
    try {
      let count = 0;
      if (firebaseUser) {
        count = await seedStarterReportsToFirestore(firebaseUser.uid);
      } else if (proxySession) {
        const result = await proxySeedStarterReports(proxySession);
        count = result.count;
        await refreshProxyReportsNow(result.session);
      }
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
    if ((!firebaseUser && !proxySession) || report.group === group) return;
    const prevReport = report;
    const updated: MaintenanceReport = {
      ...report,
      group,
      updatedAt: new Date().toISOString(),
    };
    setInspectingReport(updated);
    try {
      if (firebaseUser) {
        await saveReportToFirestore(updated, firebaseUser.uid, true);
      } else if (proxySession) {
        const fresh = await proxySaveReport(proxySession, updated, true);
        await refreshProxyReportsNow(fresh);
      }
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

  if ((!firebaseUser && !proxySession) || !user) {
    return (
      <LoginView
        onAuthNotice={showToast}
        onPrepareRegisterName={(name) => {
          pendingRegisterNameRef.current = name;
        }}
        onProxyLogin={handleProxyLogin}
      />
    );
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
