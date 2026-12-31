import React, { useMemo, useState } from 'react';
import {
  Eye,
  FileDown,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  MaintenanceReport,
  getJenisPekerjaanLabel,
  getTotalDownTimeUnit,
} from '../types/report';
import {
  exportReportsToExcel,
  exportSingleReportToPdf,
  exportSummaryToPdf,
  formatTanggalId,
} from '../utils/exportUtils';

interface ReportsTableViewProps {
  reports: MaintenanceReport[];
  initialDayFilter?: string;
  initialMonthFilter?: string;
  initialYearFilter?: string;
  onInspect: (report: MaintenanceReport) => void;
  onEdit: (report: MaintenanceReport) => void;
  onDelete: (id: string) => void;
  onCreateNew: () => void;
}

const MONTHS = [
  { value: 'ALL', label: 'Semua Bulan' },
  { value: '01', label: 'Januari' },
  { value: '02', label: 'Februari' },
  { value: '03', label: 'Maret' },
  { value: '04', label: 'April' },
  { value: '05', label: 'Mei' },
  { value: '06', label: 'Juni' },
  { value: '07', label: 'Juli' },
  { value: '08', label: 'Agustus' },
  { value: '09', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
];

export const ReportsTableView: React.FC<ReportsTableViewProps> = ({
  reports,
  initialDayFilter = 'ALL',
  initialMonthFilter = 'ALL',
  initialYearFilter = 'ALL',
  onInspect,
  onEdit,
  onDelete,
  onCreateNew,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [dayFilter, setDayFilter] = useState<string>(initialDayFilter);
  const [monthFilter, setMonthFilter] = useState<string>(initialMonthFilter);
  const [yearFilter, setYearFilter] = useState<string>(initialYearFilter);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Selesai' | 'Down'>('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    reports.forEach((r) => {
      if (r.tanggal && r.tanggal.length >= 4) {
        years.add(r.tanggal.slice(0, 4));
      }
    });
    const currentYear = String(new Date().getFullYear());
    years.add(currentYear);
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [reports]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...reports]
      .filter((r) => {
        if (yearFilter !== 'ALL' && r.tanggal?.slice(0, 4) !== yearFilter) {
          return false;
        }
        if (monthFilter !== 'ALL' && r.tanggal?.slice(5, 7) !== monthFilter) {
          return false;
        }
        if (dayFilter !== 'ALL' && r.tanggal?.slice(8, 10) !== dayFilter) {
          return false;
        }
        if (
          statusFilter !== 'ALL' &&
          r.statusSection.statusPekerjaanAkhir !== statusFilter
        ) {
          return false;
        }
        if (!q) return true;
        const searchable = [
          r.noSpk,
          r.kodeUnit,
          r.namaUnit,
          r.seksi,
          r.regu,
          r.customer,
          r.lokasi,
          r.typeUnit,
          formatTanggalId(r.tanggal),
          getJenisPekerjaanLabel(r.jenisPekerjaan),
          ...r.pekerjaanDilakukan.map((p) => `${p.nama} ${p.aktivitas}`),
        ]
          .join(' ')
          .toLowerCase();
        return searchable.includes(q);
      })
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  }, [reports, searchQuery, dayFilter, monthFilter, yearFilter, statusFilter]);

  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    dayFilter !== 'ALL' ||
    monthFilter !== 'ALL' ||
    yearFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  const filterSummaryText = useMemo(() => {
    const parts: string[] = [];
    if (dayFilter !== 'ALL') parts.push(`Tgl ${dayFilter}`);
    if (monthFilter !== 'ALL') {
      const m = MONTHS.find((x) => x.value === monthFilter);
      if (m) parts.push(`Bulan ${m.label}`);
    }
    if (yearFilter !== 'ALL') parts.push(`Tahun ${yearFilter}`);
    if (statusFilter !== 'ALL') parts.push(`Status ${statusFilter}`);
    if (searchQuery.trim()) parts.push(`Kata kunci "${searchQuery.trim()}"`);
    return parts.length > 0 ? parts.join(', ') : 'Semua Data';
  }, [dayFilter, monthFilter, yearFilter, statusFilter, searchQuery]);

  const targetDeleteReport = reports.find((r) => r.id === confirmDeleteId);

  return (
    <div className="space-y-5">
      {/* Header & Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Data Laporan Maintenance
          </h1>
          <p className="text-sm text-slate-500 mt-1 tabular-nums">
            Menampilkan <strong className="text-slate-800">{filteredReports.length}</strong> dari{' '}
            {reports.length} total laporan SPK
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportReportsToExcel(filteredReports)}
            disabled={filteredReports.length === 0}
            className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-sm font-medium text-slate-700 inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>Export Excel</span>
          </button>

          <button
            type="button"
            onClick={() => exportSummaryToPdf(filteredReports, filterSummaryText)}
            disabled={filteredReports.length === 0}
            className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-sm font-medium text-slate-700 inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileDown className="w-4 h-4 text-slate-600" />
            <span>Export PDF Rekap</span>
          </button>
        </div>
      </div>

      {/* Simple Search & Date/Month/Year Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] xl:max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari No. SPK, kode/nama unit, seksi, atau mekanik..."
            aria-label="Cari laporan"
            className="w-full h-9 pl-10 pr-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter tanggal"
            value={dayFilter}
            onChange={(e) => setDayFilter(e.target.value)}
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
            aria-label="Filter bulan"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700"
          >
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter tahun"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-700 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700"
          >
            <option value="ALL">Semua Tahun</option>
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <div
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
            role="tablist"
            aria-label="Filter status akhir"
          >
            {(
              [
                { id: 'ALL', label: 'Semua' },
                { id: 'Selesai', label: 'Selesai' },
                { id: 'Down', label: 'Down' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === opt.id}
                onClick={() => setStatusFilter(opt.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDayFilter('ALL');
                setMonthFilter('ALL');
                setYearFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="h-9 px-2.5 text-xs font-medium text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Responsive Table / Mobile Cards */}
      {filteredReports.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-700">
            Tidak ada laporan yang cocok dengan filter pencarian.
          </p>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            Coba ubah kata kunci pencarian atau tambah laporan pekerjaan baru.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="h-9 px-4 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Input Laporan Baru</span>
          </button>
        </div>
      ) : (
        <>
          {/* Desktop / Tablet Data Table */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">No. SPK</th>
                    <th className="py-3 px-4">Unit & Seksi</th>
                    <th className="py-3 px-4">Group / Jenis</th>
                    <th className="py-3 px-4 text-right">Jam Orang</th>
                    <th className="py-3 px-4 text-right">DT Unit</th>
                    <th className="py-3 px-4">Status / Rekomendasi</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredReports.map((r) => {
                    const dtUnit = getTotalDownTimeUnit(r.downTimeUnit);
                    const isSelesai = r.statusSection.statusPekerjaanAkhir === 'Selesai';
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                          {formatTanggalId(r.tanggal)}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                          {r.noSpk || '-'}
                        </td>
                        <td className="py-3 px-4 min-w-[210px]">
                          <p className="font-medium text-slate-900 text-sm leading-snug">
                            {r.namaUnit}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            <span className="font-mono text-slate-700">{r.kodeUnit}</span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span>{r.seksi}</span>
                          </p>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-700">
                          <span className="font-mono font-semibold text-slate-900">
                            {r.group}
                          </span>
                          <span className="mx-1.5 text-slate-300">/</span>
                          <span>{getJenisPekerjaanLabel(r.jenisPekerjaan)}</span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-800 whitespace-nowrap tabular-nums">
                          {r.jamOrang.actual.toFixed(1)} j
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                          {dtUnit.toFixed(1)} j
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-xs">
                          <span
                            className={`font-semibold ${
                              isSelesai ? 'text-emerald-700' : 'text-red-600'
                            }`}
                          >
                            {r.statusSection.statusPekerjaanAkhir}
                          </span>
                          <span className="mx-1.5 text-slate-300">·</span>
                          <span className="text-slate-600">
                            {r.statusSection.rekomendasiSetelahPerbaikan}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onInspect(r)}
                              title="Lihat Detail"
                              aria-label="Lihat detail laporan"
                              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => exportSingleReportToPdf(r)}
                              title="Unduh PDF Formulir F/FS/MT/219"
                              aria-label="Unduh PDF formulir"
                              className="p-1.5 rounded-md text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                              <FileDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEdit(r)}
                              title="Edit Laporan"
                              aria-label="Edit laporan"
                              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(r.id)}
                              title="Hapus Laporan"
                              aria-label="Hapus laporan"
                              className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List (< 768px) */}
          <div className="md:hidden space-y-3">
            {filteredReports.map((r) => {
              const dtUnit = getTotalDownTimeUnit(r.downTimeUnit);
              const isSelesai = r.statusSection.statusPekerjaanAkhir === 'Selesai';
              return (
                <div
                  key={r.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-slate-900">
                        {r.noSpk || '-'}
                      </p>
                      <p className="font-medium text-sm text-slate-900 mt-0.5">{r.namaUnit}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        <span className="font-mono">{r.kodeUnit}</span> · {r.seksi} ·{' '}
                        {formatTanggalId(r.tanggal)}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        isSelesai ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {r.statusSection.statusPekerjaanAkhir}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-100 font-mono tabular-nums">
                    <span>
                      {getJenisPekerjaanLabel(r.jenisPekerjaan)} · Grp {r.group}
                    </span>
                    <span>
                      JO: {r.jamOrang.actual}j · DT: {dtUnit}j
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onInspect(r)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
                    >
                      Detail
                    </button>
                    <button
                      type="button"
                      onClick={() => exportSingleReportToPdf(r)}
                      className="px-2.5 py-1.5 text-xs font-medium text-emerald-800 border border-emerald-200 bg-emerald-50 rounded-md cursor-pointer"
                    >
                      PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(r)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(r.id)}
                      className="px-2.5 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-md hover:bg-red-50 cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Delete Confirmation Dialog */}
      {confirmDeleteId && targetDeleteReport && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteId(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-sm w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h4 className="font-display font-bold text-base text-slate-900">
                Hapus Laporan?
              </h4>
              <p className="text-sm text-slate-600 mt-1.5">
                Laporan <span className="font-mono font-semibold">{targetDeleteReport.noSpk}</span>{' '}
                ({targetDeleteReport.kodeUnit}) akan dihapus permanen dari daftar.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="h-9 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDelete(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="h-9 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
