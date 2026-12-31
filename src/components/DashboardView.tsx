import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
  Line,
  Cell,
} from 'recharts';
import {
  ArrowRight,
  FileDown,
  FileSpreadsheet,
  FileText,
  Plus,
  X,
} from 'lucide-react';
import {
  DUGAAN_PENYEBAB_OPTIONS,
  JENIS_PEKERJAAN_OPTIONS,
  MaintenanceReport,
  getJenisPekerjaanLabel,
  getTotalDownTimeUnit,
} from '../types/report';
import {
  exportReportsToExcel,
  exportSummaryToPdf,
  formatHariTanggalId,
  formatTanggalId,
} from '../utils/exportUtils';

interface DashboardViewProps {
  reports: MaintenanceReport[];
  onCreateNew: () => void;
  onOpenDataTable: (monthFilter?: string, yearFilter?: string) => void;
  onInspectReport: (report: MaintenanceReport) => void;
}

type ChartMetricMode = 'laporan' | 'jam' | 'status';

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const MONTH_FULL = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

interface MonthlyDatum {
  monthIndex: number; // 0-11
  monthKey: string; // '01'-'12'
  label: string;
  fullName: string;
  totalLaporan: number;
  selesai: number;
  down: number;
  jamOrang: number;
  downTimeUnit: number;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  reports,
  onCreateNew,
  onOpenDataTable,
  onInspectReport,
}) => {
  const availableYears = useMemo(() => {
    const years = new Set<string>();
    reports.forEach((r) => {
      if (r.tanggal && r.tanggal.length >= 4) {
        years.add(r.tanggal.slice(0, 4));
      }
    });
    const sorted = Array.from(years).sort((a, b) => b.localeCompare(a));
    if (sorted.length === 0) sorted.push(String(new Date().getFullYear()));
    return sorted;
  }, [reports]);

  const [selectedDay, setSelectedDay] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>(availableYears[0] ?? '2026');
  const [chartMode, setChartMode] = useState<ChartMetricMode>('laporan');
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number | null>(null);

  const yearReports = useMemo(() => {
    if (selectedYear === 'ALL') return reports;
    return reports.filter((r) => r.tanggal?.startsWith(selectedYear));
  }, [reports, selectedYear]);

  const activeReports = useMemo(() => {
    return yearReports.filter((r) => {
      if (selectedMonthIdx !== null) {
        const targetMonth = String(selectedMonthIdx + 1).padStart(2, '0');
        if (r.tanggal?.slice(5, 7) !== targetMonth) return false;
      }
      if (selectedDay !== 'ALL' && r.tanggal?.slice(8, 10) !== selectedDay) {
        return false;
      }
      return true;
    });
  }, [yearReports, selectedMonthIdx, selectedDay]);

  // KPI calculations
  const kpis = useMemo(() => {
    const total = activeReports.length;
    const selesai = activeReports.filter(
      (r) => r.statusSection.statusPekerjaanAkhir === 'Selesai'
    ).length;
    const down = total - selesai;
    const completionRate = total > 0 ? Math.round((selesai / total) * 100) : 0;
    const totalJamActual = activeReports.reduce((sum, r) => sum + r.jamOrang.actual, 0);
    const totalJamRencana = activeReports.reduce((sum, r) => sum + r.jamOrang.rencana, 0);
    const totalDownTime = activeReports.reduce(
      (sum, r) => sum + getTotalDownTimeUnit(r.downTimeUnit),
      0
    );
    const avgDownTime = total > 0 ? totalDownTime / total : 0;

    return {
      total,
      selesai,
      down,
      completionRate,
      totalJamActual,
      totalJamRencana,
      totalDownTime,
      avgDownTime,
    };
  }, [activeReports]);

  // Monthly 12-month series
  const monthlyData: MonthlyDatum[] = useMemo(() => {
    const buckets: MonthlyDatum[] = MONTH_SHORT.map((label, idx) => ({
      monthIndex: idx,
      monthKey: String(idx + 1).padStart(2, '0'),
      label,
      fullName: MONTH_FULL[idx],
      totalLaporan: 0,
      selesai: 0,
      down: 0,
      jamOrang: 0,
      downTimeUnit: 0,
    }));

    yearReports.forEach((r) => {
      if (!r.tanggal || r.tanggal.length < 7) return;
      const mIdx = Number(r.tanggal.slice(5, 7)) - 1;
      if (mIdx < 0 || mIdx > 11) return;
      const b = buckets[mIdx];
      b.totalLaporan += 1;
      if (r.statusSection.statusPekerjaanAkhir === 'Selesai') {
        b.selesai += 1;
      } else {
        b.down += 1;
      }
      b.jamOrang = Number((b.jamOrang + r.jamOrang.actual).toFixed(1));
      b.downTimeUnit = Number(
        (b.downTimeUnit + getTotalDownTimeUnit(r.downTimeUnit)).toFixed(1)
      );
    });

    return buckets;
  }, [yearReports]);

  // Jenis Pekerjaan distribution
  const jenisPekerjaanData = useMemo(() => {
    const counts = new Map<number, number>();
    activeReports.forEach((r) => {
      counts.set(r.jenisPekerjaan, (counts.get(r.jenisPekerjaan) ?? 0) + 1);
    });
    return JENIS_PEKERJAAN_OPTIONS.map((opt) => ({
      name: opt.label,
      jumlah: counts.get(opt.id) ?? 0,
    }))
      .filter((d) => d.jumlah > 0)
      .sort((a, b) => b.jumlah - a.jumlah);
  }, [activeReports]);

  // Dugaan Penyebab distribution
  const dugaanPenyebabData = useMemo(() => {
    const counts = new Map<number, number>();
    activeReports.forEach((r) => {
      counts.set(r.dugaanPenyebab, (counts.get(r.dugaanPenyebab) ?? 0) + 1);
    });
    const total = activeReports.length || 1;
    return DUGAAN_PENYEBAB_OPTIONS.map((opt) => {
      const count = counts.get(opt.id) ?? 0;
      return {
        id: opt.id,
        label: opt.label,
        count,
        pct: Math.round((count / total) * 100),
      };
    })
      .filter((d) => d.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [activeReports]);

  const recentReports = useMemo(() => {
    return [...activeReports]
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
      .slice(0, 5);
  }, [activeReports]);

  const handleBarClick = (data: unknown) => {
    const entry = data as { monthIndex?: number } | undefined;
    if (typeof entry?.monthIndex === 'number') {
      setSelectedMonthIdx((prev) => (prev === entry.monthIndex ? null : entry.monthIndex!));
    }
  };

  const activePeriodLabel = useMemo(() => {
    const parts: string[] = [];
    if (selectedDay !== 'ALL') parts.push(selectedDay);
    if (selectedMonthIdx !== null) parts.push(MONTH_FULL[selectedMonthIdx]);
    if (selectedYear !== 'ALL') parts.push(selectedYear);
    if (parts.length === 0) return 'Semua Periode';
    if (selectedDay === 'ALL' && selectedMonthIdx === null) return `Tahun ${selectedYear}`;
    return parts.join(' ');
  }, [selectedDay, selectedMonthIdx, selectedYear]);

  const hasSubFilter = selectedMonthIdx !== null || selectedDay !== 'ALL';
  const todayLabel = formatHariTanggalId(new Date());

  return (
    <div className="space-y-6">
      {/* Page Title & Quick Export Toolbar */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Ringkasan Maintenance Unit
            </h1>
            <p className="text-sm text-slate-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-medium text-slate-800 tabular-nums">{todayLabel}</span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span>
                Periode: <strong className="font-medium text-slate-700">{activePeriodLabel}</strong>
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportReportsToExcel(activeReports)}
              disabled={activeReports.length === 0}
              className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-sm font-medium text-slate-700 inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              <span>Export Excel</span>
            </button>

            <button
              type="button"
              onClick={() => exportSummaryToPdf(activeReports, activePeriodLabel)}
              disabled={activeReports.length === 0}
              className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-sm font-medium text-slate-700 inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileDown className="w-4 h-4 text-slate-600" />
              <span>Export PDF</span>
            </button>
          </div>
        </div>

        {/* Date / Month / Year Filter Strip */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-slate-600">
            Filter Tanggal, Bulan & Tahun
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter tanggal dashboard"
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
              className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700"
            >
              <option value="ALL">Semua Tgl</option>
              {Array.from({ length: 31 }, (_, i) => {
                const v = String(i + 1).padStart(2, '0');
                return (
                  <option key={v} value={v}>
                    Tgl {v}
                  </option>
                );
              })}
            </select>

            <select
              aria-label="Filter bulan dashboard"
              value={selectedMonthIdx === null ? 'ALL' : String(selectedMonthIdx)}
              onChange={(e) =>
                setSelectedMonthIdx(e.target.value === 'ALL' ? null : Number(e.target.value))
              }
              className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700"
            >
              <option value="ALL">Semua Bulan</option>
              {MONTH_FULL.map((mName, idx) => (
                <option key={mName} value={String(idx)}>
                  {mName}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter tahun dashboard"
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(e.target.value);
              }}
              className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  Tahun {yr}
                </option>
              ))}
              <option value="ALL">Semua Tahun</option>
            </select>

            {hasSubFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDay('ALL');
                  setSelectedMonthIdx(null);
                }}
                className="h-9 px-2.5 text-xs font-medium text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Active Date/Month Filter Notice */}
      {hasSubFilter && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-sm">
          <div className="text-emerald-900">
            Menampilkan ringkasan khusus{' '}
            <strong className="font-semibold">{activePeriodLabel}</strong>. Klik reset untuk
            melihat seluruh tahun.
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onOpenDataTable(
                  selectedMonthIdx !== null
                    ? String(selectedMonthIdx + 1).padStart(2, '0')
                    : 'ALL',
                  selectedYear
                )
              }
              className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 underline underline-offset-2 cursor-pointer whitespace-nowrap"
            >
              Buka di Tabel Data
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedDay('ALL');
                setSelectedMonthIdx(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:text-emerald-950 cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reset Filter</span>
            </button>
          </div>
        </div>
      )}

      {/* 3-Column KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Laporan SPK</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {kpis.total}
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            <span className="text-emerald-700 font-medium">{kpis.selesai} Selesai</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span className={kpis.down > 0 ? 'text-red-600 font-medium' : 'text-slate-500'}>
              {kpis.down} Down
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Tingkat Penyelesaian</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {kpis.completionRate}%
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            {kpis.selesai} dari {kpis.total} unit siap beroperasi
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Down Time Unit</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {kpis.totalDownTime.toFixed(1)}
            <span className="text-sm font-sans font-normal text-slate-500 ml-1.5">jam</span>
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            Rata-rata {kpis.avgDownTime.toFixed(1)} jam / laporan
          </p>
        </div>
      </div>

      {/* Interactive Monthly Summary Chart */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Grafik Ringkasan Bulanan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik pada batang bulan untuk memfilter ringkasan statistik bulan tersebut.
            </p>
          </div>

          <div
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start"
            role="tablist"
            aria-label="Mode tampilan grafik bulanan"
          >
            {(
              [
                { id: 'laporan', label: 'Jumlah Laporan' },
                { id: 'jam', label: 'Jam Orang & DT' },
                { id: 'status', label: 'Selesai vs Down' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={chartMode === tab.id}
                onClick={() => setChartMode(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  chartMode === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'laporan' ? (
              <BarChart
                data={monthlyData}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as MonthlyDatum;
                    return (
                      <div className="bg-slate-900 text-white px-3.5 py-2.5 rounded-lg text-xs shadow-lg">
                        <p className="font-semibold mb-1.5">{d.fullName}</p>
                        <div className="space-y-1 font-mono tabular-nums">
                          <p>Total Laporan: {d.totalLaporan}</p>
                          <p className="text-emerald-300">Selesai: {d.selesai}</p>
                          <p className="text-red-300">Down: {d.down}</p>
                          <p className="text-slate-300">Jam Orang: {d.jamOrang} jam</p>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="totalLaporan"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={42}
                  onClick={handleBarClick}
                  className="cursor-pointer"
                >
                  {monthlyData.map((entry) => {
                    const isSelected =
                      selectedMonthIdx === null || selectedMonthIdx === entry.monthIndex;
                    return (
                      <Cell
                        key={entry.monthKey}
                        fill={isSelected ? '#047857' : '#cbd5e1'}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            ) : chartMode === 'jam' ? (
              <ComposedChart
                data={monthlyData}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as MonthlyDatum;
                    return (
                      <div className="bg-slate-900 text-white px-3.5 py-2.5 rounded-lg text-xs shadow-lg">
                        <p className="font-semibold mb-1.5">{d.fullName}</p>
                        <div className="space-y-1 font-mono tabular-nums">
                          <p className="text-emerald-300">Jam Orang Aktual: {d.jamOrang} jam</p>
                          <p className="text-amber-300">Down Time Unit: {d.downTimeUnit} jam</p>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="jamOrang"
                  name="Jam Orang Aktual"
                  fill="#047857"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={32}
                  onClick={handleBarClick}
                  className="cursor-pointer"
                />
                <Line
                  type="monotone"
                  dataKey="downTimeUnit"
                  name="Down Time Unit"
                  stroke="#d97706"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#d97706', strokeWidth: 0 }}
                  activeDot={{ r: 6 }}
                />
              </ComposedChart>
            ) : (
              <BarChart
                data={monthlyData}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as MonthlyDatum;
                    return (
                      <div className="bg-slate-900 text-white px-3.5 py-2.5 rounded-lg text-xs shadow-lg">
                        <p className="font-semibold mb-1.5">{d.fullName}</p>
                        <div className="space-y-1 font-mono tabular-nums">
                          <p className="text-emerald-300">Selesai: {d.selesai} unit</p>
                          <p className="text-red-300">Down: {d.down} unit</p>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="selesai"
                  stackId="status"
                  fill="#047857"
                  radius={[0, 0, 0, 0]}
                  maxBarSize={42}
                  onClick={handleBarClick}
                  className="cursor-pointer"
                />
                <Bar
                  dataKey="down"
                  stackId="status"
                  fill="#dc2626"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={42}
                  onClick={handleBarClick}
                  className="cursor-pointer"
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Clean Chart Legend */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-5 text-xs text-slate-600">
          {chartMode === 'laporan' && (
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-emerald-700 inline-block" />
              Total Laporan SPK per Bulan
            </span>
          )}
          {chartMode === 'jam' && (
            <>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-xs bg-emerald-700 inline-block" />
                Jam Orang Aktual (Batang)
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-0.5 bg-amber-600 inline-block" />
                Down Time Unit / Hambatan (Garis)
              </span>
            </>
          )}
          {chartMode === 'status' && (
            <>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-xs bg-emerald-700 inline-block" />
                Status Pekerjaan Selesai
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-xs bg-red-600 inline-block" />
                Status Unit Down
              </span>
            </>
          )}
        </div>
      </section>

      {/* Secondary Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Jenis Pekerjaan Breakdown */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Distribusi Jenis Pekerjaan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">
            Klasifikasi Bagian F formulir F/FS/MT/219 pada periode terpilih.
          </p>

          {jenisPekerjaanData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-slate-400">
              Belum ada data pada periode ini.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={jenisPekerjaanData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={96}
                    tick={{ fontSize: 12, fill: '#334155' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    formatter={(val) => [`${val} laporan`, 'Jumlah']}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Bar
                    dataKey="jumlah"
                    fill="#1e293b"
                    radius={[0, 4, 4, 0]}
                    barSize={20}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Dugaan Penyebab Breakdown */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Dugaan Penyebab Kerusakan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">
            Peringkat faktor penyebab dari laporan masuk.
          </p>

          {dugaanPenyebabData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-slate-400">
              Belum ada data pada periode ini.
            </div>
          ) : (
            <div className="space-y-4">
              {dugaanPenyebabData.map((item) => (
                <div key={item.id}>
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <span className="font-medium text-slate-700 truncate">
                      {item.id}. {item.label}
                    </span>
                    <span className="font-mono text-slate-600 tabular-nums shrink-0">
                      {item.count} ({item.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-700 rounded-full"
                      style={{ width: `${Math.max(item.pct, 4)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Reports Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Laporan Terbaru
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              5 entri penyelesaian pekerjaan terakhir
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenDataTable()}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Lihat Semua Data</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentReports.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate-500 mb-4">
              Belum ada laporan yang tercatat untuk periode ini.
            </p>
            <button
              type="button"
              onClick={onCreateNew}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Input Laporan Pertama</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">No. SPK</th>
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4">Jenis Pekerjaan</th>
                  <th className="py-3 px-4 text-right">Jam Orang</th>
                  <th className="py-3 px-4">Status Akhir</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentReports.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {formatTanggalId(r.tanggal)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                      {r.noSpk || '-'}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900 text-sm">{r.namaUnit}</p>
                      <p className="text-xs text-slate-500 font-mono">
                        {r.kodeUnit} · {r.seksi}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {getJenisPekerjaanLabel(r.jenisPekerjaan)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-800 whitespace-nowrap tabular-nums">
                      {r.jamOrang.actual.toFixed(1)} j
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs font-semibold">
                      <span
                        className={
                          r.statusSection.statusPekerjaanAkhir === 'Selesai'
                            ? 'text-emerald-700'
                            : 'text-red-600'
                        }
                      >
                        {r.statusSection.statusPekerjaanAkhir}
                      </span>
                      <span className="text-slate-300 mx-1.5">/</span>
                      <span className="text-slate-600 font-normal">
                        {r.statusSection.rekomendasiSetelahPerbaikan}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectReport(r)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-emerald-700 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Detail</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
