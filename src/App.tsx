import React, { useEffect, useState } from 'react';
import { Menu, Plus, CheckCircle2 } from 'lucide-react';
import { MaintenanceReport, UserSession } from './types/report';
import { SEED_REPORTS } from './data/seedReports';
import { LoginView } from './components/LoginView';
import { ActivePage, Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { ReportFormView } from './components/ReportFormView';
import { ReportsTableView } from './components/ReportsTableView';
import { ReportDetailModal } from './components/ReportDetailModal';
import { DatePickerButton } from './components/DatePickerButton';

const STORAGE_REPORTS_KEY = 'ggp_mt_reports_v1';
const STORAGE_SESSION_KEY = 'ggp_mt_session_v1';

function loadInitialReports(): MaintenanceReport[] {
  try {
    const raw = localStorage.getItem(STORAGE_REPORTS_KEY);
    if (!raw) return SEED_REPORTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return SEED_REPORTS;
  } catch {
    return SEED_REPORTS;
  }
}

function loadInitialSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserSession;
  } catch {
    return null;
  }
}

export function App() {
  const [user, setUser] = useState<UserSession | null>(loadInitialSession);
  const [reports, setReports] = useState<MaintenanceReport[]>(loadInitialReports);
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [editingReport, setEditingReport] = useState<MaintenanceReport | null>(null);
  const [inspectingReport, setInspectingReport] = useState<MaintenanceReport | null>(null);
  const [tableInitialDay, setTableInitialDay] = useState<string>('ALL');
  const [tableInitialMonth, setTableInitialMonth] = useState<string>('ALL');
  const [tableInitialYear, setTableInitialYear] = useState<string>('ALL');
  const [tableKey, setTableKey] = useState<number>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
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

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REPORTS_KEY, JSON.stringify(reports));
    } catch {
      // Ignore storage quota errors
    }
  }, [reports]);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_SESSION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [user]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (msg: string) => setToastMessage(msg);

  const handleLogin = (session: UserSession) => {
    setUser(session);
    setActivePage('dashboard');
    showToast(`Selamat datang, ${session.fullName}`);
  };

  const handleLogout = () => {
    setUser(null);
    setEditingReport(null);
    setInspectingReport(null);
  };

  const handleSaveReport = (report: MaintenanceReport, isEdit: boolean) => {
    if (isEdit) {
      setReports((prev) => prev.map((r) => (r.id === report.id ? report : r)));
      showToast(`Perubahan laporan ${report.noSpk} berhasil disimpan.`);
    } else {
      setReports((prev) => [report, ...prev]);
      showToast(`Laporan baru ${report.noSpk} berhasil ditambahkan.`);
    }
    setEditingReport(null);
    setActivePage('data');
  };

  const handleDeleteReport = (id: string) => {
    const found = reports.find((r) => r.id === id);
    setReports((prev) => prev.filter((r) => r.id !== id));
    showToast(`Laporan ${found?.noSpk ?? ''} telah dihapus.`);
  };

  const handleStartNewReport = () => {
    setEditingReport(null);
    setActivePage('input');
  };

  const handleEditReport = (report: MaintenanceReport) => {
    setEditingReport(report);
    setActivePage('input');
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

  if (!user) {
    return <LoginView onLogin={handleLogin} />;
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
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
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
        />
      )}

      {/* Subtle Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2.5 text-sm max-w-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default App;
