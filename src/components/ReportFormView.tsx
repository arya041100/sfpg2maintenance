import React, { useState } from 'react';
import {
  Check,
  FileDown,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DUGAAN_PENYEBAB_OPTIONS,
  GROUP_PEKERJAAN_OPTIONS,
  GroupPekerjaanCode,
  JENIS_PEKERJAAN_OPTIONS,
  MaintenanceReport,
  PekerjaanDilakukanRow,
  createEmptyReport,
} from '../types/report';
import { exportSingleReportToPdf } from '../utils/exportUtils';

interface ReportFormViewProps {
  initialReport?: MaintenanceReport | null;
  defaultAuthor: string;
  onSave: (report: MaintenanceReport, isEdit: boolean) => void;
  onCancel: () => void;
}

function padReportToPaperRows(report: MaintenanceReport): MaintenanceReport {
  const clone: MaintenanceReport = JSON.parse(JSON.stringify(report));
  while (clone.pekerjaanDiminta.length < 5) {
    clone.pekerjaanDiminta.push('');
  }
  while (clone.pekerjaanDilakukan.length < 8) {
    clone.pekerjaanDilakukan.push({
      id: `row-pad-${Date.now()}-${clone.pekerjaanDilakukan.length + 1}`,
      index: '',
      nama: '',
      jam: 0,
      aktivitas: '',
      status: 'SELESAI',
    });
  }
  while (clone.pekerjaanTambahan.length < 7) {
    clone.pekerjaanTambahan.push('');
  }
  return clone;
}

const CircleBadge: React.FC<{ letter: string }> = ({ letter }) => (
  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-slate-900 text-xs font-bold text-slate-900 leading-none shrink-0 bg-white">
    {letter}
  </span>
);

export const ReportFormView: React.FC<ReportFormViewProps> = ({
  initialReport,
  defaultAuthor,
  onSave,
  onCancel,
}) => {
  const isEditing = Boolean(initialReport);
  const [form, setForm] = useState<MaintenanceReport>(() =>
    padReportToPaperRows(
      initialReport ?? createEmptyReport(defaultAuthor)
    )
  );
  const [validationError, setValidationError] = useState('');
  const [showRefModal, setShowRefModal] = useState(false);

  const updateField = <K extends keyof MaintenanceReport>(
    key: K,
    value: MaintenanceReport[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const updatePelaksanaan = (
    key: keyof MaintenanceReport['pelaksanaanKerja'],
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      pelaksanaanKerja: { ...prev.pelaksanaanKerja, [key]: value },
    }));
  };

  const updateJamOrang = (key: keyof MaintenanceReport['jamOrang'], value: string) => {
    const num = value === '' ? 0 : Math.max(0, Number(value));
    setForm((prev) => ({
      ...prev,
      jamOrang: { ...prev.jamOrang, [key]: Number.isNaN(num) ? 0 : num },
    }));
  };

  const updateDtUnit = (key: keyof MaintenanceReport['downTimeUnit'], value: string) => {
    const num = value === '' ? 0 : Math.max(0, Number(value));
    setForm((prev) => ({
      ...prev,
      downTimeUnit: { ...prev.downTimeUnit, [key]: Number.isNaN(num) ? 0 : num },
    }));
  };

  const updateDtNonUnit = (
    key: keyof MaintenanceReport['downTimeNonUnit'],
    value: string
  ) => {
    const num = value === '' ? 0 : Math.max(0, Number(value));
    setForm((prev) => ({
      ...prev,
      downTimeNonUnit: { ...prev.downTimeNonUnit, [key]: Number.isNaN(num) ? 0 : num },
    }));
  };

  const updateDiminta = (index: number, value: string) => {
    setForm((prev) => {
      const next = [...prev.pekerjaanDiminta];
      next[index] = value;
      return { ...prev, pekerjaanDiminta: next };
    });
  };

  const updateDilakukan = (
    index: number,
    field: keyof PekerjaanDilakukanRow,
    value: string | number
  ) => {
    setForm((prev) => {
      const next = prev.pekerjaanDilakukan.map((row, i) =>
        i === index ? { ...row, [field]: value } : row
      );
      return { ...prev, pekerjaanDilakukan: next };
    });
  };

  const updateTambahan = (index: number, value: string) => {
    setForm((prev) => {
      const next = [...prev.pekerjaanTambahan];
      next[index] = value;
      return { ...prev, pekerjaanTambahan: next };
    });
  };

  const addExtraRow = (section: 'B' | 'C' | 'D') => {
    if (section === 'B') {
      setForm((prev) => ({ ...prev, pekerjaanDiminta: [...prev.pekerjaanDiminta, ''] }));
    } else if (section === 'C') {
      setForm((prev) => ({
        ...prev,
        pekerjaanDilakukan: [
          ...prev.pekerjaanDilakukan,
          {
            id: `row-${Date.now()}-${prev.pekerjaanDilakukan.length + 1}`,
            index: '',
            nama: '',
            jam: 0,
            aktivitas: '',
            status: 'SELESAI',
          },
        ],
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        pekerjaanTambahan: [...prev.pekerjaanTambahan, ''],
      }));
    }
  };

  const handleFillSample = () => {
    const today = new Date().toISOString().slice(0, 10);
    setForm(
      padReportToPaperRows({
        ...createEmptyReport(defaultAuthor),
        seksi: 'Workshop Traktor',
        regu: 'Regu A',
        tanggal: today,
        kodeUnit: 'TR-4142',
        lokasi: 'Wilayah PG 2 — Blok 19C',
        namaUnit: 'Traktor John Deere 6155M',
        noSpk: `SPK/MT/${today.slice(2, 4)}${today.slice(5, 7)}/${String(
          Math.floor(100 + Math.random() * 899)
        )}`,
        typeUnit: '4WD Heavy Tractor',
        hmKm: '6.850 HM',
        customer: 'Plantation Group 2',
        group: 'I',
        statusBiaya: 'Reguler',
        pelaksanaanKerja: {
          kerusakanTanggal: today,
          kerusakanJam: '07:20',
          informasiTanggal: today,
          informasiJam: '07:45',
          mulaiTanggal: today,
          mulaiJam: '08:30',
          selesaiTanggal: today,
          selesaiJam: '14:30',
          downTimeTanggal: today,
          downTimeJam: '7.2',
        },
        jamOrang: { rencana: 6, realSdhi: 6, estSisa: 0, actual: 6 },
        downTimeUnit: { ts: 1, tm: 0.5, tt: 0, th: 0, int: 0.5, bkl: 0, dlr: 0 },
        downTimeNonUnit: { r5: 0.5, lp: 0.5, ap: 0.5, kw: 0, tr: 0.5 },
        pekerjaanDiminta: [
          'Penggantian hose hidrolik three-point hitch yang bocor',
          'Pengecekan tekanan pompa hidrolik utama dan filter hidrolik',
          'Top-up oli hidrolik 25 liter',
          '',
          '',
        ],
        pekerjaanDilakukan: [
          {
            id: 'sample-1',
            index: '21102',
            nama: 'Dedi Kurniawan',
            jam: 3.5,
            aktivitas:
              'Lepas hose bocor, crimping hose tekanan tinggi baru dan pemasangan fitting',
            status: 'SELESAI',
          },
          {
            id: 'sample-2',
            index: '21088',
            nama: 'Rizky Pratama',
            jam: 2.5,
            aktivitas:
              'Ganti filter oli hidrolik, tambah oli, dan uji angkat implement beban penuh',
            status: 'SELESAI',
          },
        ],
        pekerjaanTambahan: ['Pembersihan strainer tangki hidrolik'],
        statusSection: {
          driverOperator: 'Ada',
          rekomendasiSetelahPerbaikan: 'Jalan',
          statusPekerjaanAkhir: 'Selesai',
          statusUnitSaatPerbaikan: 'Jalan',
          sdTanggal: today,
          sdJam: '14:30',
          catatan: 'Uji angkat implement berjalan normal tanpa kebocoran oli.',
        },
        dugaanPenyebab: 1,
        jenisPekerjaan: 3,
        pengesahan: {
          diterima: 'Hendra Wijaya',
          mengetahui: 'Ir. Bambang Suryono',
          diperiksa: 'Slamet Riyadi',
          dibuat: defaultAuthor || 'Agus Setiawan',
        },
      })
    );
    setValidationError('');
  };

  const validateAndBuild = (): MaintenanceReport | null => {
    if (!form.noSpk.trim() || !form.kodeUnit.trim() || !form.namaUnit.trim()) {
      setValidationError(
        'Mohon lengkapi Kode Unit, Nama Unit, dan No. SPK sebelum menyimpan laporan.'
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return null;
    }
    if (!form.tanggal) {
      setValidationError('Mohon tentukan Tanggal laporan.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return null;
    }

    setValidationError('');
    return {
      ...form,
      updatedAt: new Date().toISOString(),
    };
  };

  const handleSubmit = (e: React.FormEvent, alsoExportPdf = false) => {
    e.preventDefault();
    const built = validateAndBuild();
    if (!built) return;
    onSave(built, isEditing);
    if (alsoExportPdf) {
      exportSingleReportToPdf(built);
    }
  };

  const cellInput =
    'w-full h-full bg-transparent px-1.5 py-0.5 text-[11px] sm:text-xs text-slate-900 placeholder:text-slate-300 focus:outline-none focus:bg-emerald-50/70 transition-colors';
  const cellNum =
    'w-full h-full min-h-[42px] bg-transparent px-1 text-center font-mono text-xs text-slate-900 tabular-nums focus:outline-none focus:bg-emerald-50/70 transition-colors';

  const checkBoxCell = (checked: boolean) => (
    <span className="inline-flex items-center justify-center w-full h-full text-slate-900">
      {checked ? <Check className="w-3.5 h-3.5 stroke-[2.75]" /> : null}
    </span>
  );

  return (
    <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-4 pb-10">
      {/* Compact Toolbar Above Paper Form */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900 tracking-tight">
            {isEditing ? 'Edit Laporan Pekerjaan' : 'Input Laporan Pekerjaan (F/FS/MT/219)'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Klik langsung pada setiap kotak formulir di bawah untuk mengisi laporan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRefModal(true)}
            className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
            <span>Foto Form Asli</span>
          </button>

          {!isEditing && (
            <button
              type="button"
              onClick={handleFillSample}
              className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
              <span>Isi Contoh</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setForm(createEmptyReport(defaultAuthor));
              setValidationError('');
            }}
            className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {validationError && (
        <div
          role="alert"
          className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
        >
          {validationError}
        </div>
      )}

      {/* Horizontal scroll wrapper on very small mobile screens so paper grid stays exact */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[920px] max-w-[1060px] mx-auto bg-white border-2 border-slate-900 shadow-sm text-slate-900 font-sans select-none sm:select-auto">
          {/* ========================================================== */}
          {/* 1. HEADER DOKUMEN (EXACT F/FS/MT/219 LAYOUT)               */}
          {/* ========================================================== */}
          <div className="grid grid-cols-12 border-b border-slate-900">
            {/* Left Company Info */}
            <div className="col-span-3 border-r border-slate-900 flex flex-col items-center justify-center text-center px-2 py-2.5 leading-tight">
              <p className="font-bold text-[11px] tracking-tight">PT. GREAT GIANT PINEAPPLE</p>
              <p className="font-semibold text-[9.5px]">MAINTENANCE FARM. SERV. DEPT.</p>
              <p className="font-semibold text-[9.5px]">TERBANGGI BESAR KM.77</p>
              <p className="font-semibold text-[9.5px]">LAMPUNG TENGAH</p>
            </div>

            {/* Center Title */}
            <div className="col-span-6 border-r border-slate-900 flex flex-col items-center justify-center text-center px-4 py-2">
              <h2 className="font-serif font-bold text-[17px] tracking-wide leading-snug text-slate-950">
                LAPORAN PENYELESAIAN PEKERJAAN &amp;
                <br />
                REKOMENDASI UNIT
              </h2>
            </div>

            {/* Right Doc Metadata */}
            <div className="col-span-3 text-[10.5px]">
              <table className="w-full h-full border-collapse">
                <tbody>
                  <tr className="border-b border-slate-900">
                    <td className="px-2 py-0.5 font-semibold border-r border-slate-900 w-[34%]">
                      NO.DOC
                    </td>
                    <td className="px-2 py-0.5 font-mono font-semibold">{form.noDoc}</td>
                  </tr>
                  <tr className="border-b border-slate-900">
                    <td className="px-2 py-0.5 font-semibold border-r border-slate-900">REVISI</td>
                    <td className="px-2 py-0.5 font-mono">{form.revisi}</td>
                  </tr>
                  <tr className="border-b border-slate-900">
                    <td className="px-2 py-0.5 font-semibold border-r border-slate-900">PAGE</td>
                    <td className="px-2 py-0.5 font-mono">1 of 1</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-0.5 font-semibold border-r border-slate-900">DATE</td>
                    <td className="px-2 py-0.5">{form.tanggalDokumen}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* ========================================================== */}
          {/* 2. IDENTITY, PELAKSANAAN KERJA & STATUS BIAYA              */}
          {/* ========================================================== */}
          <table className="w-full border-collapse text-[10.5px] border-b border-slate-900">
            <tbody>
              {/* Row 1: SEKSI | REGU | TANGGAL | STATUS BIAYA (rowSpan 2) */}
              <tr className="h-7 border-b border-slate-900">
                <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap w-[10%]">
                  SEKSI :
                </td>
                <td className="border-r border-slate-900 w-[18%]">
                  <input
                    type="text"
                    value={form.seksi}
                    onChange={(e) => updateField('seksi', e.target.value)}
                    className={cellInput}
                  />
                </td>
                <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap w-[9%]">
                  REGU :
                </td>
                <td className="border-r border-slate-900 w-[13%]">
                  <input
                    type="text"
                    value={form.regu}
                    onChange={(e) => updateField('regu', e.target.value)}
                    className={cellInput}
                  />
                </td>
                <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap w-[9%]">
                  TANGGAL :
                </td>
                <td colSpan={5} className="border-r border-slate-900">
                  <input
                    type="date"
                    required
                    value={form.tanggal}
                    onChange={(e) => updateField('tanggal', e.target.value)}
                    className={`${cellInput} font-mono`}
                  />
                </td>
                <td
                  rowSpan={2}
                  colSpan={2}
                  className="text-center font-bold text-[10.5px] leading-tight px-1 align-middle w-[12%]"
                >
                  STATUS
                  <br />
                  BIAYA
                </td>
              </tr>

              {/* Row 2: KODE UNIT | LOKASI | PELAKSANAAN KERJA */}
              <tr className="h-7 border-b border-slate-900">
                <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                  KODE UNIT :
                </td>
                <td className="border-r border-slate-900">
                  <input
                    type="text"
                    required
                    value={form.kodeUnit}
                    onChange={(e) => updateField('kodeUnit', e.target.value)}
                    className={`${cellInput} font-mono font-semibold`}
                  />
                </td>
                <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                  LOKASI :
                </td>
                <td className="border-r border-slate-900">
                  <input
                    type="text"
                    value={form.lokasi}
                    onChange={(e) => updateField('lokasi', e.target.value)}
                    className={cellInput}
                  />
                </td>
                <td
                  colSpan={6}
                  className="border-r border-slate-900 text-center font-bold text-[10.5px] tracking-wide"
                >
                  PELAKSANAAN KERJA
                </td>
              </tr>

              {/* Row 3: NAMA UNIT | NO. SPK | WAKTU/ITEM | KERUSAKAN | INFORMASI | MULAI | SELESAI | DOWN TIME | 1 Investasi */}
              <tr className="h-8 border-b border-slate-900">
                <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                  NAMA UNIT :
                </td>
                <td className="border-r border-slate-900">
                  <input
                    type="text"
                    required
                    value={form.namaUnit}
                    onChange={(e) => updateField('namaUnit', e.target.value)}
                    className={cellInput}
                  />
                </td>
                <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                  NO. SPK :
                </td>
                <td className="border-r border-slate-900">
                  <input
                    type="text"
                    required
                    value={form.noSpk}
                    onChange={(e) => updateField('noSpk', e.target.value)}
                    className={`${cellInput} font-mono font-semibold`}
                  />
                </td>
                {/* Diagonal WAKTU / ITEM cell */}
                <td
                  className="border-r border-slate-900 relative p-0 w-[9%] align-middle"
                  style={{
                    backgroundImage:
                      'linear-gradient(to top right, transparent calc(50% - 0.5px), #0f172a 50%, transparent calc(50% + 0.5px))',
                  }}
                >
                  <span className="absolute top-0.5 left-1 text-[8px] font-bold">WAKTU</span>
                  <span className="absolute bottom-0.5 right-1 text-[8px] font-bold">ITEM</span>
                </td>
                <td className="border-r border-slate-900 text-center font-bold text-[8.5px] leading-tight w-[6.5%]">
                  KERUSA
                  <br />
                  KAN
                </td>
                <td className="border-r border-slate-900 text-center font-bold text-[8.5px] leading-tight w-[6.5%]">
                  INFOR
                  <br />
                  MASI
                </td>
                <td className="border-r border-slate-900 text-center font-bold text-[8.5px] leading-tight w-[6.5%]">
                  MULAI
                </td>
                <td className="border-r border-slate-900 text-center font-bold text-[8.5px] leading-tight w-[6.5%]">
                  SELESAI
                </td>
                <td className="border-r border-slate-900 text-center font-bold text-[8.5px] leading-tight w-[6.5%]">
                  DOWN
                  <br />
                  TIME
                </td>
                <td className="border-r border-slate-900 text-center font-semibold w-[2.5%]">
                  1
                </td>
                <td
                  onClick={() => updateField('statusBiaya', 'Investasi')}
                  className={`px-1.5 cursor-pointer transition-colors ${
                    form.statusBiaya === 'Investasi'
                      ? 'bg-emerald-100 font-bold text-emerald-950'
                      : 'hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span>Investasi</span>
                    {form.statusBiaya === 'Investasi' && (
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    )}
                  </div>
                </td>
              </tr>

              {/* Row 4: TYPE UNIT | HM/KM | TANGGAL | 5 dates | 2 Reguler */}
              <tr className="h-7 border-b border-slate-900">
                <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                  TYPE UNIT :
                </td>
                <td className="border-r border-slate-900">
                  <input
                    type="text"
                    value={form.typeUnit}
                    onChange={(e) => updateField('typeUnit', e.target.value)}
                    className={cellInput}
                  />
                </td>
                <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                  HM / KM :
                </td>
                <td className="border-r border-slate-900">
                  <input
                    type="text"
                    value={form.hmKm}
                    onChange={(e) => updateField('hmKm', e.target.value)}
                    className={`${cellInput} font-mono`}
                  />
                </td>
                <td className="border-r border-slate-900 px-1.5 font-semibold text-[9.5px]">
                  TANGGAL
                </td>
                {(
                  [
                    'kerusakanTanggal',
                    'informasiTanggal',
                    'mulaiTanggal',
                    'selesaiTanggal',
                    'downTimeTanggal',
                  ] as const
                ).map((field) => (
                  <td key={field} className="border-r border-slate-900 p-0">
                    <input
                      type="text"
                      value={form.pelaksanaanKerja[field]}
                      onChange={(e) => updatePelaksanaan(field, e.target.value)}
                      className="w-full h-7 bg-transparent px-0.5 text-center font-mono text-[9.5px] focus:outline-none focus:bg-emerald-50/70"
                    />
                  </td>
                ))}
                <td className="border-r border-slate-900 text-center font-semibold">2</td>
                <td
                  onClick={() => updateField('statusBiaya', 'Reguler')}
                  className={`px-1.5 cursor-pointer transition-colors ${
                    form.statusBiaya === 'Reguler'
                      ? 'bg-emerald-100 font-bold text-emerald-950'
                      : 'hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span>Reguler</span>
                    {form.statusBiaya === 'Reguler' && (
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    )}
                  </div>
                </td>
              </tr>

              {/* Row 5: CUSTOMER | GROUP | JAM | 5 times */}
              <tr className="h-7">
                <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                  CUSTOMER :
                </td>
                <td className="border-r border-slate-900">
                  <input
                    type="text"
                    value={form.customer}
                    onChange={(e) => updateField('customer', e.target.value)}
                    className={cellInput}
                  />
                </td>
                <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                  GROUP :
                </td>
                <td className="border-r border-slate-900">
                  <select
                    value={form.group}
                    onChange={(e) =>
                      updateField('group', e.target.value as GroupPekerjaanCode)
                    }
                    className={`${cellInput} font-mono font-semibold cursor-pointer`}
                  >
                    {GROUP_PEKERJAAN_OPTIONS.map((g) => (
                      <option key={g.code} value={g.code}>
                        {g.code} - {g.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="border-r border-slate-900 px-1.5 font-semibold text-[9.5px]">
                  JAM
                </td>
                {(
                  [
                    'kerusakanJam',
                    'informasiJam',
                    'mulaiJam',
                    'selesaiJam',
                    'downTimeJam',
                  ] as const
                ).map((field) => (
                  <td key={field} className="border-r border-slate-900 p-0">
                    <input
                      type="text"
                      value={form.pelaksanaanKerja[field]}
                      onChange={(e) => updatePelaksanaan(field, e.target.value)}
                      className="w-full h-7 bg-transparent px-0.5 text-center font-mono text-[9.5px] focus:outline-none focus:bg-emerald-50/70"
                    />
                  </td>
                ))}
                <td colSpan={2} className="bg-slate-50/40" />
              </tr>
            </tbody>
          </table>

          {/* ========================================================== */}
          {/* 3. BAGIAN (A) JAM ORANG | DOWN TIME UNIT | NON UNIT        */}
          {/* ========================================================== */}
          <table className="w-full border-collapse text-[10px] border-b border-slate-900">
            <tbody>
              <tr className="h-7 border-b border-slate-900">
                <td colSpan={4} className="border-r border-slate-900 px-2">
                  <div className="flex items-center gap-2">
                    <CircleBadge letter="A" />
                    <span className="font-bold text-[11px] flex-1 text-center tracking-wide">
                      JAM ORANG
                    </span>
                  </div>
                </td>
                <td
                  colSpan={7}
                  className="border-r border-slate-900 text-center font-bold text-[11px] tracking-wide"
                >
                  DOWN TIME UNIT
                </td>
                <td
                  colSpan={5}
                  className="border-r border-slate-900 text-center font-bold text-[11px] tracking-wide"
                >
                  DOWN TIME NON UNIT
                </td>
                <td
                  rowSpan={4}
                  className="px-2 py-1.5 align-top text-[9px] leading-[1.45] w-[14%]"
                >
                  <p className="font-bold underline mb-0.5">Catatan :</p>
                  <p>5R : 5R Lokasi Kerja</p>
                  <p>LP : Buat Laporan</p>
                  <p>AP : Ambil Part</p>
                  <p>KW : Kawal Unit</p>
                  <p>TR : Transport</p>
                </td>
              </tr>

              {/* Sub-header row */}
              <tr className="h-5 border-b border-slate-900 text-center font-bold text-[9.5px]">
                <td rowSpan={2} className="border-r border-slate-900 w-[6%]">
                  RENCANA
                </td>
                <td rowSpan={2} className="border-r border-slate-900 w-[5.5%]">
                  REAL
                  <br />
                  SDHI
                </td>
                <td rowSpan={2} className="border-r border-slate-900 w-[5.5%]">
                  EST
                  <br />
                  SISA
                </td>
                <td rowSpan={2} className="border-r border-slate-900 w-[6%]">
                  ACTUAL
                </td>
                <td colSpan={7} className="border-r border-slate-900 tracking-wide">
                  HAMBATAN
                </td>
                <td rowSpan={2} className="border-r border-slate-900 w-[4.5%]">
                  5R
                </td>
                <td rowSpan={2} className="border-r border-slate-900 w-[4.5%]">
                  LP
                </td>
                <td rowSpan={2} className="border-r border-slate-900 w-[4.5%]">
                  AP
                </td>
                <td rowSpan={2} className="border-r border-slate-900 w-[4.5%]">
                  KW
                </td>
                <td rowSpan={2} className="border-r border-slate-900 w-[4.5%]">
                  TR
                </td>
              </tr>

              {/* Hambatan code row */}
              <tr className="h-5 border-b border-slate-900 text-center font-bold text-[9.5px]">
                {(['TS', 'TM', 'TT', 'TH', 'INT', 'BKL', 'DLR'] as const).map((code) => (
                  <td key={code} className="border-r border-slate-900 w-[4.6%]">
                    {code}
                  </td>
                ))}
              </tr>

              {/* Fillable Numeric Row */}
              <tr className="h-12">
                {(['rencana', 'realSdhi', 'estSisa', 'actual'] as const).map((k) => (
                  <td key={k} className="border-r border-slate-900 p-0">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={form.jamOrang[k] === 0 ? '' : form.jamOrang[k]}
                      onChange={(e) => updateJamOrang(k, e.target.value)}
                      className={cellNum}
                    />
                  </td>
                ))}
                {(['ts', 'tm', 'tt', 'th', 'int', 'bkl', 'dlr'] as const).map((k) => (
                  <td key={k} className="border-r border-slate-900 p-0">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={form.downTimeUnit[k] === 0 ? '' : form.downTimeUnit[k]}
                      onChange={(e) => updateDtUnit(k, e.target.value)}
                      className={cellNum}
                    />
                  </td>
                ))}
                {(['r5', 'lp', 'ap', 'kw', 'tr'] as const).map((k) => (
                  <td key={k} className="border-r border-slate-900 p-0">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={form.downTimeNonUnit[k] === 0 ? '' : form.downTimeNonUnit[k]}
                      onChange={(e) => updateDtNonUnit(k, e.target.value)}
                      className={cellNum}
                    />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>

          {/* ========================================================== */}
          {/* 4. BAGIAN (B) PEKERJAAN YANG DIMINTA (5 ROWS)              */}
          {/* ========================================================== */}
          <div className="border-b border-slate-900">
            <div className="h-8 border-b border-slate-900 flex items-center px-2 relative">
              <CircleBadge letter="B" />
              <span className="font-bold text-xs tracking-wide text-center flex-1">
                PEKERJAAN YANG DIMINTA
              </span>
              <button
                type="button"
                onClick={() => addExtraRow('B')}
                title="Tambah baris"
                className="text-[10px] font-medium text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Baris</span>
              </button>
            </div>
            <table className="w-full border-collapse text-xs">
              <tbody>
                {form.pekerjaanDiminta.map((val, idx) => (
                  <tr
                    key={idx}
                    className={`h-7 ${
                      idx < form.pekerjaanDiminta.length - 1 ? 'border-b border-slate-900' : ''
                    }`}
                  >
                    <td className="w-8 border-r border-slate-900 text-center font-mono text-[11px]">
                      {idx + 1}
                    </td>
                    <td className="p-0">
                      <input
                        type="text"
                        value={val}
                        onChange={(e) => updateDiminta(idx, e.target.value)}
                        className={cellInput}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ========================================================== */}
          {/* 5. BAGIAN (C) PEKERJAAN YANG DILAKUKAN (8 ROWS)            */}
          {/* ========================================================== */}
          <div className="border-b border-slate-900">
            <div className="h-8 border-b border-slate-900 flex items-center px-2">
              <CircleBadge letter="C" />
              <span className="font-bold text-xs tracking-wide text-center flex-1">
                PEKERJAAN YANG DILAKUKAN
              </span>
              <button
                type="button"
                onClick={() => addExtraRow('C')}
                title="Tambah baris aktivitas"
                className="text-[10px] font-medium text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Baris</span>
              </button>
            </div>
            <table className="w-full border-collapse text-[10.5px]">
              <thead>
                <tr className="border-b border-slate-900 text-center font-bold">
                  <th rowSpan={2} className="w-8 border-r border-slate-900 py-1">
                    NO
                  </th>
                  <th colSpan={3} className="border-r border-slate-900 border-b border-slate-900 py-0.5">
                    PELAKSANA
                  </th>
                  <th rowSpan={2} className="border-r border-slate-900 py-1">
                    AKTIVITAS
                  </th>
                  <th colSpan={2} className="border-b border-slate-900 py-0.5 w-[13%]">
                    STATUS
                  </th>
                </tr>
                <tr className="border-b border-slate-900 text-center font-bold text-[9.5px]">
                  <th className="w-[7%] border-r border-slate-900 py-0.5">INDEX</th>
                  <th className="w-[14%] border-r border-slate-900 py-0.5">NAMA</th>
                  <th className="w-[5.5%] border-r border-slate-900 py-0.5">JAM</th>
                  <th className="w-[6.5%] border-r border-slate-900 py-0.5">SELESAI</th>
                  <th className="w-[6.5%] py-0.5">TIDAK</th>
                </tr>
              </thead>
              <tbody>
                {form.pekerjaanDilakukan.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={`h-7 ${
                      idx < form.pekerjaanDilakukan.length - 1
                        ? 'border-b border-slate-900'
                        : ''
                    }`}
                  >
                    <td className="border-r border-slate-900 text-center font-mono text-[11px]">
                      {idx + 1}
                    </td>
                    <td className="border-r border-slate-900 p-0">
                      <input
                        type="text"
                        value={row.index}
                        onChange={(e) => updateDilakukan(idx, 'index', e.target.value)}
                        className={`${cellInput} text-center font-mono`}
                      />
                    </td>
                    <td className="border-r border-slate-900 p-0">
                      <input
                        type="text"
                        value={row.nama}
                        onChange={(e) => updateDilakukan(idx, 'nama', e.target.value)}
                        className={cellInput}
                      />
                    </td>
                    <td className="border-r border-slate-900 p-0">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={row.jam || ''}
                        onChange={(e) =>
                          updateDilakukan(
                            idx,
                            'jam',
                            e.target.value === '' ? 0 : Math.max(0, Number(e.target.value))
                          )
                        }
                        className={`${cellInput} text-center font-mono tabular-nums`}
                      />
                    </td>
                    <td className="border-r border-slate-900 p-0">
                      <input
                        type="text"
                        value={row.aktivitas}
                        onChange={(e) => updateDilakukan(idx, 'aktivitas', e.target.value)}
                        className={cellInput}
                      />
                    </td>
                    <td
                      onClick={() => updateDilakukan(idx, 'status', 'SELESAI')}
                      title="Klik untuk menandai SELESAI"
                      className={`border-r border-slate-900 p-0 cursor-pointer text-center transition-colors ${
                        row.aktivitas.trim() || row.nama.trim()
                          ? row.status === 'SELESAI'
                            ? 'bg-emerald-100/80'
                            : 'hover:bg-slate-100'
                          : 'hover:bg-slate-100'
                      }`}
                    >
                      {row.aktivitas.trim() || row.nama.trim()
                        ? checkBoxCell(row.status === 'SELESAI')
                        : null}
                    </td>
                    <td
                      onClick={() => updateDilakukan(idx, 'status', 'TIDAK')}
                      title="Klik untuk menandai TIDAK"
                      className={`p-0 cursor-pointer text-center transition-colors ${
                        row.aktivitas.trim() || row.nama.trim()
                          ? row.status === 'TIDAK'
                            ? 'bg-red-100/80'
                            : 'hover:bg-slate-100'
                          : 'hover:bg-slate-100'
                      }`}
                    >
                      {row.aktivitas.trim() || row.nama.trim()
                        ? checkBoxCell(row.status === 'TIDAK')
                        : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ========================================================== */}
          {/* 6. BAGIAN (D) PEKERJAAN TAMBAHAN DI LUAR MO (7 ROWS)       */}
          {/* ========================================================== */}
          <div className="border-b border-slate-900">
            <div className="h-8 border-b border-slate-900 flex items-center px-2">
              <CircleBadge letter="D" />
              <span className="font-bold text-xs tracking-wide text-center flex-1">
                PEKERJAAN TAMBAHAN DI LUAR MO
              </span>
              <button
                type="button"
                onClick={() => addExtraRow('D')}
                title="Tambah baris"
                className="text-[10px] font-medium text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Baris</span>
              </button>
            </div>
            <table className="w-full border-collapse text-xs">
              <tbody>
                {form.pekerjaanTambahan.map((val, idx) => (
                  <tr
                    key={idx}
                    className={`h-7 ${
                      idx < form.pekerjaanTambahan.length - 1
                        ? 'border-b border-slate-900'
                        : ''
                    }`}
                  >
                    <td className="w-8 border-r border-slate-900 text-center font-mono text-[11px]">
                      {idx + 1}
                    </td>
                    <td className="p-0">
                      <input
                        type="text"
                        value={val}
                        onChange={(e) => updateTambahan(idx, e.target.value)}
                        className={cellInput}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ========================================================== */}
          {/* 7. BAGIAN (E) STATUS | (F) DUGAAN PENYEBAB | JENIS KERJA   */}
          {/* ========================================================== */}
          <div className="grid grid-cols-12 border-b border-slate-900 text-[10.5px]">
            {/* Left: (E) STATUS (5 cols) */}
            <div className="col-span-5 border-r border-slate-900 flex flex-col">
              <div className="h-8 border-b border-slate-900 flex items-center px-2">
                <CircleBadge letter="E" />
                <span className="font-bold text-xs tracking-wide flex-1 text-center">
                  STATUS
                </span>
              </div>

              <table className="w-full border-collapse">
                <tbody>
                  {/* 1. Driver/Operator */}
                  <tr className="h-7 border-b border-slate-900">
                    <td className="w-7 border-r border-slate-900 text-center">1</td>
                    <td className="border-r border-slate-900 px-1.5">Driver/Operator</td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          driverOperator: 'Ada',
                        })
                      }
                      className="w-12 border-r border-slate-900 px-1.5 cursor-pointer hover:bg-slate-100"
                    >
                      Ada
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          driverOperator: 'Ada',
                        })
                      }
                      className={`w-8 border-r border-slate-900 cursor-pointer text-center ${
                        form.statusSection.driverOperator === 'Ada'
                          ? 'bg-emerald-100'
                          : 'hover:bg-slate-100'
                      }`}
                    >
                      {checkBoxCell(form.statusSection.driverOperator === 'Ada')}
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          driverOperator: 'Tidak Ada',
                        })
                      }
                      className="w-16 border-r border-slate-900 px-1.5 cursor-pointer hover:bg-slate-100 whitespace-nowrap"
                    >
                      Tidak Ada
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          driverOperator: 'Tidak Ada',
                        })
                      }
                      className={`w-8 cursor-pointer text-center ${
                        form.statusSection.driverOperator === 'Tidak Ada'
                          ? 'bg-emerald-100'
                          : 'hover:bg-slate-100'
                      }`}
                    >
                      {checkBoxCell(form.statusSection.driverOperator === 'Tidak Ada')}
                    </td>
                  </tr>

                  {/* 2. Rekomendasi setelah Perbaikan */}
                  <tr className="h-7 border-b border-slate-900">
                    <td className="border-r border-slate-900 text-center">2</td>
                    <td className="border-r border-slate-900 px-1.5 whitespace-nowrap">
                      Rekomendasi setelah Perbaikan
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          rekomendasiSetelahPerbaikan: 'Jalan',
                        })
                      }
                      className="border-r border-slate-900 px-1.5 cursor-pointer hover:bg-slate-100"
                    >
                      Jalan
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          rekomendasiSetelahPerbaikan: 'Jalan',
                        })
                      }
                      className={`border-r border-slate-900 cursor-pointer text-center ${
                        form.statusSection.rekomendasiSetelahPerbaikan === 'Jalan'
                          ? 'bg-emerald-100'
                          : 'hover:bg-slate-100'
                      }`}
                    >
                      {checkBoxCell(
                        form.statusSection.rekomendasiSetelahPerbaikan === 'Jalan'
                      )}
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          rekomendasiSetelahPerbaikan: 'Down',
                        })
                      }
                      className="border-r border-slate-900 px-1.5 cursor-pointer hover:bg-slate-100"
                    >
                      Down
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          rekomendasiSetelahPerbaikan: 'Down',
                        })
                      }
                      className={`cursor-pointer text-center ${
                        form.statusSection.rekomendasiSetelahPerbaikan === 'Down'
                          ? 'bg-red-100'
                          : 'hover:bg-slate-100'
                      }`}
                    >
                      {checkBoxCell(
                        form.statusSection.rekomendasiSetelahPerbaikan === 'Down'
                      )}
                    </td>
                  </tr>

                  {/* 3. Status Pekerjaan Akhir */}
                  <tr className="h-7 border-b border-slate-900">
                    <td className="border-r border-slate-900 text-center">3</td>
                    <td className="border-r border-slate-900 px-1.5">
                      Status Pekerjaan Akhir
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          statusPekerjaanAkhir: 'Selesai',
                        })
                      }
                      className="border-r border-slate-900 px-1.5 cursor-pointer hover:bg-slate-100"
                    >
                      Selesai
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          statusPekerjaanAkhir: 'Selesai',
                        })
                      }
                      className={`border-r border-slate-900 cursor-pointer text-center ${
                        form.statusSection.statusPekerjaanAkhir === 'Selesai'
                          ? 'bg-emerald-100'
                          : 'hover:bg-slate-100'
                      }`}
                    >
                      {checkBoxCell(form.statusSection.statusPekerjaanAkhir === 'Selesai')}
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          statusPekerjaanAkhir: 'Down',
                        })
                      }
                      className="border-r border-slate-900 px-1.5 cursor-pointer hover:bg-slate-100"
                    >
                      Down
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          statusPekerjaanAkhir: 'Down',
                        })
                      }
                      className={`cursor-pointer text-center ${
                        form.statusSection.statusPekerjaanAkhir === 'Down'
                          ? 'bg-red-100'
                          : 'hover:bg-slate-100'
                      }`}
                    >
                      {checkBoxCell(form.statusSection.statusPekerjaanAkhir === 'Down')}
                    </td>
                  </tr>

                  {/* 4. Status Unit Saat Perbaikan */}
                  <tr className="h-7 border-b border-slate-900">
                    <td className="border-r border-slate-900 text-center">4</td>
                    <td className="border-r border-slate-900 px-1.5">
                      Status Unit Saat Perbaikan
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          statusUnitSaatPerbaikan: 'Jalan',
                        })
                      }
                      className="border-r border-slate-900 px-1.5 cursor-pointer hover:bg-slate-100"
                    >
                      Jalan
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          statusUnitSaatPerbaikan: 'Jalan',
                        })
                      }
                      className={`border-r border-slate-900 cursor-pointer text-center ${
                        form.statusSection.statusUnitSaatPerbaikan === 'Jalan'
                          ? 'bg-emerald-100'
                          : 'hover:bg-slate-100'
                      }`}
                    >
                      {checkBoxCell(form.statusSection.statusUnitSaatPerbaikan === 'Jalan')}
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          statusUnitSaatPerbaikan: 'Sisa',
                        })
                      }
                      className="border-r border-slate-900 px-1.5 cursor-pointer hover:bg-slate-100"
                    >
                      Sisa
                    </td>
                    <td
                      onClick={() =>
                        updateField('statusSection', {
                          ...form.statusSection,
                          statusUnitSaatPerbaikan: 'Sisa',
                        })
                      }
                      className={`cursor-pointer text-center ${
                        form.statusSection.statusUnitSaatPerbaikan === 'Sisa'
                          ? 'bg-emerald-100'
                          : 'hover:bg-slate-100'
                      }`}
                    >
                      {checkBoxCell(form.statusSection.statusUnitSaatPerbaikan === 'Sisa')}
                    </td>
                  </tr>

                  {/* 5. s/d Tanggal & Jam */}
                  <tr className="h-7 border-b border-slate-900">
                    <td className="border-r border-slate-900 text-center">5</td>
                    <td className="border-r border-slate-900 px-1.5">s/d Tanggal</td>
                    <td colSpan={2} className="border-r border-slate-900 p-0">
                      <input
                        type="date"
                        value={form.statusSection.sdTanggal}
                        onChange={(e) =>
                          updateField('statusSection', {
                            ...form.statusSection,
                            sdTanggal: e.target.value,
                          })
                        }
                        className="w-full h-7 bg-transparent px-1 font-mono text-[10px] focus:outline-none focus:bg-emerald-50/70"
                      />
                    </td>
                    <td className="border-r border-slate-900 px-1.5 font-medium">Jam</td>
                    <td className="p-0">
                      <input
                        type="text"
                        value={form.statusSection.sdJam}
                        onChange={(e) =>
                          updateField('statusSection', {
                            ...form.statusSection,
                            sdJam: e.target.value,
                          })
                        }
                        className="w-full h-7 bg-transparent px-1 font-mono text-[10px] text-center focus:outline-none focus:bg-emerald-50/70"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Catatan Box inside Section E */}
              <div className="p-2 flex-1 flex flex-col">
                <span className="font-bold underline text-[10.5px] mb-1">Catatan :</span>
                <textarea
                  value={form.statusSection.catatan}
                  onChange={(e) =>
                    updateField('statusSection', {
                      ...form.statusSection,
                      catatan: e.target.value,
                    })
                  }
                  rows={3}
                  placeholder="Tulis catatan hasil pemeriksaan / rekomendasi unit di sini..."
                  className="w-full flex-1 bg-transparent resize-none text-[11px] leading-relaxed focus:outline-none focus:bg-emerald-50/50 rounded-sm p-1"
                />
              </div>
            </div>

            {/* Middle: (F) DUGAAN PENYEBAB (4 cols) */}
            <div className="col-span-4 border-r border-slate-900 flex flex-col">
              <div className="h-8 border-b border-slate-900 flex items-center px-2">
                <CircleBadge letter="F" />
                <span className="font-bold text-xs tracking-wide flex-1 text-center">
                  DUGAAN PENYEBAB
                </span>
              </div>
              <table className="w-full border-collapse flex-1">
                <tbody>
                  {DUGAAN_PENYEBAB_OPTIONS.map((opt, idx) => {
                    const checked = form.dugaanPenyebab === opt.id;
                    return (
                      <tr
                        key={opt.id}
                        onClick={() => updateField('dugaanPenyebab', opt.id)}
                        className={`h-7 cursor-pointer transition-colors ${
                          idx < DUGAAN_PENYEBAB_OPTIONS.length - 1
                            ? 'border-b border-slate-900'
                            : ''
                        } ${checked ? 'bg-emerald-100/80 font-semibold' : 'hover:bg-slate-100'}`}
                      >
                        <td className="w-7 border-r border-slate-900 text-center">
                          {opt.id}
                        </td>
                        <td className="px-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="leading-tight">{opt.label}</span>
                            {checked && <Check className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Right: JENIS PEKERJAAN (3 cols) */}
            <div className="col-span-3 flex flex-col">
              <div className="h-8 border-b border-slate-900 flex items-center justify-center px-2">
                <span className="font-bold text-xs tracking-wide text-center">
                  JENIS PEKERJAAN
                </span>
              </div>
              <table className="w-full border-collapse flex-1">
                <tbody>
                  {JENIS_PEKERJAAN_OPTIONS.map((opt, idx) => {
                    const checked = form.jenisPekerjaan === opt.id;
                    return (
                      <tr
                        key={opt.id}
                        onClick={() => updateField('jenisPekerjaan', opt.id)}
                        className={`h-7 cursor-pointer transition-colors ${
                          idx < JENIS_PEKERJAAN_OPTIONS.length - 1
                            ? 'border-b border-slate-900'
                            : ''
                        } ${checked ? 'bg-emerald-100/80 font-semibold' : 'hover:bg-slate-100'}`}
                      >
                        <td className="w-7 border-r border-slate-900 text-center">
                          {opt.id}
                        </td>
                        <td className="px-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="leading-tight">{opt.label}</span>
                            {checked && <Check className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ========================================================== */}
          {/* 8. FOOTER: KETERANGAN GROUP PEKERJAAN                      */}
          {/* ========================================================== */}
          <div className="text-[10px]">
            <div className="py-1 text-center font-bold border-b border-slate-900 text-[10.5px]">
              Keterangan Group Pekerjaan (diisi kode)
            </div>
            <div className="grid grid-cols-3">
              <div className="border-r border-slate-900">
                {GROUP_PEKERJAAN_OPTIONS.slice(0, 5).map((g, i) => (
                  <div
                    key={g.code}
                    className={`px-2.5 py-0.5 ${i < 4 ? 'border-b border-slate-900' : ''}`}
                  >
                    <span className="font-bold">{g.code}</span> : {g.label}
                  </div>
                ))}
              </div>
              <div className="border-r border-slate-900">
                {GROUP_PEKERJAAN_OPTIONS.slice(5, 8).map((g) => (
                  <div key={g.code} className="px-2.5 py-0.5 border-b border-slate-900">
                    <span className="font-bold">{g.code}</span> : {g.label}
                  </div>
                ))}
              </div>
              <div>
                {GROUP_PEKERJAAN_OPTIONS.slice(8, 11).map((g) => (
                  <div key={g.code} className="px-2.5 py-0.5 border-b border-slate-900">
                    <span className="font-bold">{g.code}</span> : {g.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Save Action Bar */}
      <div className="max-w-[1060px] mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-10 px-5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer whitespace-nowrap"
        >
          Batal
        </button>

        <button
          type="button"
          onClick={(e) => handleSubmit(e, true)}
          className="h-10 px-5 rounded-lg border border-slate-900 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <FileDown className="w-4 h-4" />
          <span>Simpan &amp; Export PDF</span>
        </button>

        <button
          type="submit"
          className="h-10 px-6 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Save className="w-4 h-4" />
          <span>{isEditing ? 'Simpan Perubahan' : 'Simpan Laporan'}</span>
        </button>
      </div>

      {/* Reference Paper Form Lightbox Modal */}
      {showRefModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4"
          onClick={() => setShowRefModal(false)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h4 className="font-display font-semibold text-sm text-slate-900">
                  Foto Formulir Fisik F/FS/MT/219
                </h4>
                <p className="text-xs text-slate-500">
                  PT. Great Giant Pineapple — Maintenance Farm. Serv. Dept.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRefModal(false)}
                aria-label="Tutup pratinjau"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto bg-slate-100 flex justify-center">
              <img
                src="/assets/aistudio/image_55ab790a.png"
                alt="Formulir Fisik Laporan Penyelesaian Pekerjaan dan Rekomendasi Unit F/FS/MT/219"
                referrerPolicy="no-referrer"
                className="max-w-full h-auto rounded-lg border border-slate-300"
              />
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
