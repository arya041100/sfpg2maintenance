import React from 'react';
import { Check, FileDown, FileSpreadsheet, Pencil, X } from 'lucide-react';
import {
  DUGAAN_PENYEBAB_OPTIONS,
  GROUP_PEKERJAAN_OPTIONS,
  JENIS_PEKERJAAN_OPTIONS,
  MaintenanceReport,
} from '../types/report';
import {
  exportReportsToExcel,
  exportSingleReportToPdf,
  formatTanggalId,
} from '../utils/exportUtils';

interface ReportDetailModalProps {
  report: MaintenanceReport;
  onClose: () => void;
  onEdit: (report: MaintenanceReport) => void;
}

const CircleBadge: React.FC<{ letter: string }> = ({ letter }) => (
  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-slate-900 text-xs font-bold text-slate-900 leading-none shrink-0 bg-white">
    {letter}
  </span>
);

const checkMark = (checked: boolean) =>
  checked ? <Check className="w-3.5 h-3.5 stroke-[2.75] mx-auto text-slate-900" /> : null;

export const ReportDetailModal: React.FC<ReportDetailModalProps> = ({
  report,
  onClose,
  onEdit,
}) => {
  const dimintaRows = Array.from(
    { length: Math.max(5, report.pekerjaanDiminta.length) },
    (_, i) => report.pekerjaanDiminta[i] ?? ''
  );

  const dilakukanRows = Array.from(
    { length: Math.max(8, report.pekerjaanDilakukan.length) },
    (_, i) => report.pekerjaanDilakukan[i] ?? null
  );

  const tambahanRows = Array.from(
    { length: Math.max(7, report.pekerjaanTambahan.length) },
    (_, i) => report.pekerjaanTambahan[i] ?? ''
  );

  const groupObj = GROUP_PEKERJAAN_OPTIONS.find((g) => g.code === report.group);
  const groupText = groupObj ? `${groupObj.code} - ${groupObj.label}` : report.group;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-slate-100 rounded-xl border border-slate-300 max-w-[1120px] w-full max-h-[94vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Action Bar */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white shrink-0">
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm sm:text-base text-slate-900 truncate">
              Hasil Laporan · <span className="font-mono">{report.noSpk || '-'}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {report.kodeUnit} — {report.namaUnit} · {formatTanggalId(report.tanggal)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => exportReportsToExcel([report], `SPK_${report.kodeUnit}`)}
              className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              onClick={() => exportSingleReportToPdf(report)}
              className="h-8 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(report);
              }}
              className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Exact F/FS/MT/219 Paper Sheet Body */}
        <div className="p-4 sm:p-6 overflow-auto flex-1">
          <div className="min-w-[880px] max-w-[1040px] mx-auto bg-white border-2 border-slate-900 shadow-sm text-slate-900 font-sans">
            {/* 1. HEADER DOKUMEN */}
            <div className="grid grid-cols-12 border-b border-slate-900">
              <div className="col-span-3 border-r border-slate-900 flex flex-col items-center justify-center text-center px-2 py-2.5 leading-tight">
                <p className="font-bold text-[11px] tracking-tight">PT. GREAT GIANT PINEAPPLE</p>
                <p className="font-semibold text-[9.5px]">MAINTENANCE FARM. SERV. DEPT.</p>
                <p className="font-semibold text-[9.5px]">TERBANGGI BESAR KM.77</p>
                <p className="font-semibold text-[9.5px]">LAMPUNG TENGAH</p>
              </div>
              <div className="col-span-6 border-r border-slate-900 flex items-center justify-center text-center px-4 py-2">
                <h2 className="font-serif font-bold text-[17px] tracking-wide leading-snug text-slate-950">
                  LAPORAN PENYELESAIAN PEKERJAAN &amp;
                  <br />
                  REKOMENDASI UNIT
                </h2>
              </div>
              <div className="col-span-3 text-[10.5px]">
                <table className="w-full h-full border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-900">
                      <td className="px-2 py-0.5 font-semibold border-r border-slate-900 w-[34%]">
                        NO.DOC
                      </td>
                      <td className="px-2 py-0.5 font-mono font-semibold">{report.noDoc}</td>
                    </tr>
                    <tr className="border-b border-slate-900">
                      <td className="px-2 py-0.5 font-semibold border-r border-slate-900">
                        REVISI
                      </td>
                      <td className="px-2 py-0.5 font-mono">{report.revisi}</td>
                    </tr>
                    <tr className="border-b border-slate-900">
                      <td className="px-2 py-0.5 font-semibold border-r border-slate-900">PAGE</td>
                      <td className="px-2 py-0.5 font-mono">1 of 1</td>
                    </tr>
                    <tr>
                      <td className="px-2 py-0.5 font-semibold border-r border-slate-900">DATE</td>
                      <td className="px-2 py-0.5">{report.tanggalDokumen}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* 2. IDENTITY, PELAKSANAAN KERJA & STATUS BIAYA */}
            <table className="w-full border-collapse text-[10.5px] border-b border-slate-900">
              <tbody>
                <tr className="h-7 border-b border-slate-900">
                  <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap w-[10%]">
                    SEKSI :
                  </td>
                  <td className="border-r border-slate-900 px-1.5 w-[18%]">{report.seksi}</td>
                  <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap w-[9%]">
                    REGU :
                  </td>
                  <td className="border-r border-slate-900 px-1.5 w-[13%]">{report.regu}</td>
                  <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap w-[9%]">
                    TANGGAL :
                  </td>
                  <td colSpan={5} className="border-r border-slate-900 px-2 font-medium">
                    {formatTanggalId(report.tanggal)}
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

                <tr className="h-7 border-b border-slate-900">
                  <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                    KODE UNIT :
                  </td>
                  <td className="border-r border-slate-900 px-1.5 font-mono font-semibold">
                    {report.kodeUnit}
                  </td>
                  <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                    LOKASI :
                  </td>
                  <td className="border-r border-slate-900 px-1.5">{report.lokasi}</td>
                  <td
                    colSpan={6}
                    className="border-r border-slate-900 text-center font-bold text-[10.5px] tracking-wide"
                  >
                    PELAKSANAAN KERJA
                  </td>
                </tr>

                <tr className="h-8 border-b border-slate-900">
                  <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                    NAMA UNIT :
                  </td>
                  <td className="border-r border-slate-900 px-1.5">{report.namaUnit}</td>
                  <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                    NO. SPK :
                  </td>
                  <td className="border-r border-slate-900 px-1.5 font-mono font-semibold">
                    {report.noSpk}
                  </td>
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
                    className={`px-1.5 ${
                      report.statusBiaya === 'Investasi' ? 'bg-emerald-100 font-bold' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span>Investasi</span>
                      {report.statusBiaya === 'Investasi' && (
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      )}
                    </div>
                  </td>
                </tr>

                <tr className="h-7 border-b border-slate-900">
                  <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                    TYPE UNIT :
                  </td>
                  <td className="border-r border-slate-900 px-1.5">{report.typeUnit}</td>
                  <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                    HM / KM :
                  </td>
                  <td className="border-r border-slate-900 px-1.5 font-mono">{report.hmKm}</td>
                  <td className="border-r border-slate-900 px-1.5 font-semibold text-[9.5px]">
                    TANGGAL
                  </td>
                  <td className="border-r border-slate-900 text-center font-mono text-[9px]">
                    {report.pelaksanaanKerja.kerusakanTanggal}
                  </td>
                  <td className="border-r border-slate-900 text-center font-mono text-[9px]">
                    {report.pelaksanaanKerja.informasiTanggal}
                  </td>
                  <td className="border-r border-slate-900 text-center font-mono text-[9px]">
                    {report.pelaksanaanKerja.mulaiTanggal}
                  </td>
                  <td className="border-r border-slate-900 text-center font-mono text-[9px]">
                    {report.pelaksanaanKerja.selesaiTanggal}
                  </td>
                  <td className="border-r border-slate-900 text-center font-mono text-[9px]">
                    {report.pelaksanaanKerja.downTimeTanggal}
                  </td>
                  <td className="border-r border-slate-900 text-center font-semibold">2</td>
                  <td
                    className={`px-1.5 ${
                      report.statusBiaya === 'Reguler' ? 'bg-emerald-100 font-bold' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span>Reguler</span>
                      {report.statusBiaya === 'Reguler' && (
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      )}
                    </div>
                  </td>
                </tr>

                <tr className="h-7">
                  <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                    CUSTOMER :
                  </td>
                  <td className="border-r border-slate-900 px-1.5">{report.customer}</td>
                  <td className="border-r border-slate-900 px-1.5 font-semibold whitespace-nowrap">
                    GROUP :
                  </td>
                  <td className="border-r border-slate-900 px-1.5 font-mono font-semibold">
                    {groupText}
                  </td>
                  <td className="border-r border-slate-900 px-1.5 font-semibold text-[9.5px]">
                    JAM
                  </td>
                  <td className="border-r border-slate-900 text-center font-mono text-[9.5px]">
                    {report.pelaksanaanKerja.kerusakanJam}
                  </td>
                  <td className="border-r border-slate-900 text-center font-mono text-[9.5px]">
                    {report.pelaksanaanKerja.informasiJam}
                  </td>
                  <td className="border-r border-slate-900 text-center font-mono text-[9.5px]">
                    {report.pelaksanaanKerja.mulaiJam}
                  </td>
                  <td className="border-r border-slate-900 text-center font-mono text-[9.5px]">
                    {report.pelaksanaanKerja.selesaiJam}
                  </td>
                  <td className="border-r border-slate-900 text-center font-mono text-[9.5px]">
                    {report.pelaksanaanKerja.downTimeJam}
                  </td>
                  <td colSpan={2} className="bg-slate-50/40" />
                </tr>
              </tbody>
            </table>

            {/* 3. BAGIAN (A) JAM ORANG | DOWN TIME UNIT | NON UNIT */}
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

                <tr className="h-5 border-b border-slate-900 text-center font-bold text-[9.5px]">
                  {(['TS', 'TM', 'TT', 'TH', 'INT', 'BKL', 'DLR'] as const).map((code) => (
                    <td key={code} className="border-r border-slate-900 w-[4.6%]">
                      {code}
                    </td>
                  ))}
                </tr>

                <tr className="h-12 text-center font-mono text-xs tabular-nums">
                  <td className="border-r border-slate-900">
                    {report.jamOrang.rencana || ''}
                  </td>
                  <td className="border-r border-slate-900">
                    {report.jamOrang.realSdhi || ''}
                  </td>
                  <td className="border-r border-slate-900">
                    {report.jamOrang.estSisa || ''}
                  </td>
                  <td className="border-r border-slate-900 font-semibold">
                    {report.jamOrang.actual || ''}
                  </td>
                  <td className="border-r border-slate-900">
                    {report.downTimeUnit.ts || ''}
                  </td>
                  <td className="border-r border-slate-900">
                    {report.downTimeUnit.tm || ''}
                  </td>
                  <td className="border-r border-slate-900">
                    {report.downTimeUnit.tt || ''}
                  </td>
                  <td className="border-r border-slate-900">
                    {report.downTimeUnit.th || ''}
                  </td>
                  <td className="border-r border-slate-900">
                    {report.downTimeUnit.int || ''}
                  </td>
                  <td className="border-r border-slate-900">
                    {report.downTimeUnit.bkl || ''}
                  </td>
                  <td className="border-r border-slate-900">
                    {report.downTimeUnit.dlr || ''}
                  </td>
                  <td className="border-r border-slate-900">
                    {report.downTimeNonUnit.r5 || ''}
                  </td>
                  <td className="border-r border-slate-900">
                    {report.downTimeNonUnit.lp || ''}
                  </td>
                  <td className="border-r border-slate-900">
                    {report.downTimeNonUnit.ap || ''}
                  </td>
                  <td className="border-r border-slate-900">
                    {report.downTimeNonUnit.kw || ''}
                  </td>
                  <td className="border-r border-slate-900">
                    {report.downTimeNonUnit.tr || ''}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* 4. BAGIAN (B) PEKERJAAN YANG DIMINTA */}
            <div className="border-b border-slate-900">
              <div className="h-8 border-b border-slate-900 flex items-center px-2">
                <CircleBadge letter="B" />
                <span className="font-bold text-xs tracking-wide text-center flex-1">
                  PEKERJAAN YANG DIMINTA
                </span>
              </div>
              <table className="w-full border-collapse text-xs">
                <tbody>
                  {dimintaRows.map((val, idx) => (
                    <tr
                      key={idx}
                      className={`h-7 ${
                        idx < dimintaRows.length - 1 ? 'border-b border-slate-900' : ''
                      }`}
                    >
                      <td className="w-8 border-r border-slate-900 text-center font-mono text-[11px]">
                        {idx + 1}
                      </td>
                      <td className="px-2">{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 5. BAGIAN (C) PEKERJAAN YANG DILAKUKAN */}
            <div className="border-b border-slate-900">
              <div className="h-8 border-b border-slate-900 flex items-center px-2">
                <CircleBadge letter="C" />
                <span className="font-bold text-xs tracking-wide text-center flex-1">
                  PEKERJAAN YANG DILAKUKAN
                </span>
              </div>
              <table className="w-full border-collapse text-[10.5px]">
                <thead>
                  <tr className="border-b border-slate-900 text-center font-bold">
                    <th rowSpan={2} className="w-8 border-r border-slate-900 py-1">
                      NO
                    </th>
                    <th
                      colSpan={3}
                      className="border-r border-slate-900 border-b border-slate-900 py-0.5"
                    >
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
                  {dilakukanRows.map((row, idx) => {
                    const filled = Boolean(row && (row.aktivitas.trim() || row.nama.trim()));
                    return (
                      <tr
                        key={idx}
                        className={`h-7 ${
                          idx < dilakukanRows.length - 1 ? 'border-b border-slate-900' : ''
                        }`}
                      >
                        <td className="border-r border-slate-900 text-center font-mono text-[11px]">
                          {idx + 1}
                        </td>
                        <td className="border-r border-slate-900 text-center font-mono px-1">
                          {filled ? row?.index : ''}
                        </td>
                        <td className="border-r border-slate-900 px-1.5">
                          {filled ? row?.nama : ''}
                        </td>
                        <td className="border-r border-slate-900 text-center font-mono tabular-nums">
                          {filled && row?.jam ? row.jam : ''}
                        </td>
                        <td className="border-r border-slate-900 px-2">
                          {filled ? row?.aktivitas : ''}
                        </td>
                        <td
                          className={`border-r border-slate-900 text-center ${
                            filled && row?.status === 'SELESAI' ? 'bg-emerald-100/80' : ''
                          }`}
                        >
                          {filled ? checkMark(row?.status === 'SELESAI') : null}
                        </td>
                        <td
                          className={`text-center ${
                            filled && row?.status === 'TIDAK' ? 'bg-red-100/80' : ''
                          }`}
                        >
                          {filled ? checkMark(row?.status === 'TIDAK') : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 6. BAGIAN (D) PEKERJAAN TAMBAHAN DI LUAR MO */}
            <div className="border-b border-slate-900">
              <div className="h-8 border-b border-slate-900 flex items-center px-2">
                <CircleBadge letter="D" />
                <span className="font-bold text-xs tracking-wide text-center flex-1">
                  PEKERJAAN TAMBAHAN DI LUAR MO
                </span>
              </div>
              <table className="w-full border-collapse text-xs">
                <tbody>
                  {tambahanRows.map((val, idx) => (
                    <tr
                      key={idx}
                      className={`h-7 ${
                        idx < tambahanRows.length - 1 ? 'border-b border-slate-900' : ''
                      }`}
                    >
                      <td className="w-8 border-r border-slate-900 text-center font-mono text-[11px]">
                        {idx + 1}
                      </td>
                      <td className="px-2">{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 7. BAGIAN (E) STATUS | (F) DUGAAN PENYEBAB | JENIS PEKERJAAN */}
            <div className="grid grid-cols-12 border-b border-slate-900 text-[10.5px]">
              {/* (E) STATUS */}
              <div className="col-span-5 border-r border-slate-900 flex flex-col">
                <div className="h-8 border-b border-slate-900 flex items-center px-2">
                  <CircleBadge letter="E" />
                  <span className="font-bold text-xs tracking-wide flex-1 text-center">
                    STATUS
                  </span>
                </div>
                <table className="w-full border-collapse">
                  <tbody>
                    <tr className="h-7 border-b border-slate-900">
                      <td className="w-7 border-r border-slate-900 text-center">1</td>
                      <td className="border-r border-slate-900 px-1.5">Driver/Operator</td>
                      <td className="w-12 border-r border-slate-900 px-1.5">Ada</td>
                      <td
                        className={`w-8 border-r border-slate-900 text-center ${
                          report.statusSection.driverOperator === 'Ada' ? 'bg-emerald-100' : ''
                        }`}
                      >
                        {checkMark(report.statusSection.driverOperator === 'Ada')}
                      </td>
                      <td className="w-16 border-r border-slate-900 px-1.5 whitespace-nowrap">
                        Tidak Ada
                      </td>
                      <td
                        className={`w-8 text-center ${
                          report.statusSection.driverOperator === 'Tidak Ada'
                            ? 'bg-emerald-100'
                            : ''
                        }`}
                      >
                        {checkMark(report.statusSection.driverOperator === 'Tidak Ada')}
                      </td>
                    </tr>
                    <tr className="h-7 border-b border-slate-900">
                      <td className="border-r border-slate-900 text-center">2</td>
                      <td className="border-r border-slate-900 px-1.5 whitespace-nowrap">
                        Rekomendasi setelah Perbaikan
                      </td>
                      <td className="border-r border-slate-900 px-1.5">Jalan</td>
                      <td
                        className={`border-r border-slate-900 text-center ${
                          report.statusSection.rekomendasiSetelahPerbaikan === 'Jalan'
                            ? 'bg-emerald-100'
                            : ''
                        }`}
                      >
                        {checkMark(
                          report.statusSection.rekomendasiSetelahPerbaikan === 'Jalan'
                        )}
                      </td>
                      <td className="border-r border-slate-900 px-1.5">Down</td>
                      <td
                        className={`text-center ${
                          report.statusSection.rekomendasiSetelahPerbaikan === 'Down'
                            ? 'bg-red-100'
                            : ''
                        }`}
                      >
                        {checkMark(
                          report.statusSection.rekomendasiSetelahPerbaikan === 'Down'
                        )}
                      </td>
                    </tr>
                    <tr className="h-7 border-b border-slate-900">
                      <td className="border-r border-slate-900 text-center">3</td>
                      <td className="border-r border-slate-900 px-1.5">
                        Status Pekerjaan Akhir
                      </td>
                      <td className="border-r border-slate-900 px-1.5">Selesai</td>
                      <td
                        className={`border-r border-slate-900 text-center ${
                          report.statusSection.statusPekerjaanAkhir === 'Selesai'
                            ? 'bg-emerald-100'
                            : ''
                        }`}
                      >
                        {checkMark(report.statusSection.statusPekerjaanAkhir === 'Selesai')}
                      </td>
                      <td className="border-r border-slate-900 px-1.5">Down</td>
                      <td
                        className={`text-center ${
                          report.statusSection.statusPekerjaanAkhir === 'Down'
                            ? 'bg-red-100'
                            : ''
                        }`}
                      >
                        {checkMark(report.statusSection.statusPekerjaanAkhir === 'Down')}
                      </td>
                    </tr>
                    <tr className="h-7 border-b border-slate-900">
                      <td className="border-r border-slate-900 text-center">4</td>
                      <td className="border-r border-slate-900 px-1.5">
                        Status Unit Saat Perbaikan
                      </td>
                      <td className="border-r border-slate-900 px-1.5">Jalan</td>
                      <td
                        className={`border-r border-slate-900 text-center ${
                          report.statusSection.statusUnitSaatPerbaikan === 'Jalan'
                            ? 'bg-emerald-100'
                            : ''
                        }`}
                      >
                        {checkMark(report.statusSection.statusUnitSaatPerbaikan === 'Jalan')}
                      </td>
                      <td className="border-r border-slate-900 px-1.5">Sisa</td>
                      <td
                        className={`text-center ${
                          report.statusSection.statusUnitSaatPerbaikan === 'Sisa'
                            ? 'bg-emerald-100'
                            : ''
                        }`}
                      >
                        {checkMark(report.statusSection.statusUnitSaatPerbaikan === 'Sisa')}
                      </td>
                    </tr>
                    <tr className="h-7 border-b border-slate-900">
                      <td className="border-r border-slate-900 text-center">5</td>
                      <td className="border-r border-slate-900 px-1.5">s/d Tanggal</td>
                      <td colSpan={2} className="border-r border-slate-900 px-1.5 font-mono text-[10px]">
                        {report.statusSection.sdTanggal}
                      </td>
                      <td className="border-r border-slate-900 px-1.5 font-medium">Jam</td>
                      <td className="px-1 font-mono text-[10px] text-center">
                        {report.statusSection.sdJam}
                      </td>
                    </tr>
                  </tbody>
                </table>
                <div className="p-2 flex-1">
                  <span className="font-bold underline text-[10.5px] block mb-1">Catatan :</span>
                  <p className="text-[11px] leading-relaxed whitespace-pre-wrap">
                    {report.statusSection.catatan}
                  </p>
                </div>
              </div>

              {/* (F) DUGAAN PENYEBAB */}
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
                      const checked = report.dugaanPenyebab === opt.id;
                      return (
                        <tr
                          key={opt.id}
                          className={`h-7 ${
                            idx < DUGAAN_PENYEBAB_OPTIONS.length - 1
                              ? 'border-b border-slate-900'
                              : ''
                          } ${checked ? 'bg-emerald-100/80 font-semibold' : ''}`}
                        >
                          <td className="w-7 border-r border-slate-900 text-center">{opt.id}</td>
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

              {/* JENIS PEKERJAAN */}
              <div className="col-span-3 flex flex-col">
                <div className="h-8 border-b border-slate-900 flex items-center justify-center px-2">
                  <span className="font-bold text-xs tracking-wide text-center">
                    JENIS PEKERJAAN
                  </span>
                </div>
                <table className="w-full border-collapse flex-1">
                  <tbody>
                    {JENIS_PEKERJAAN_OPTIONS.map((opt, idx) => {
                      const checked = report.jenisPekerjaan === opt.id;
                      return (
                        <tr
                          key={opt.id}
                          className={`h-7 ${
                            idx < JENIS_PEKERJAAN_OPTIONS.length - 1
                              ? 'border-b border-slate-900'
                              : ''
                          } ${checked ? 'bg-emerald-100/80 font-semibold' : ''}`}
                        >
                          <td className="w-7 border-r border-slate-900 text-center">{opt.id}</td>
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

            {/* 8. FOOTER: KETERANGAN GROUP PEKERJAAN (NO SIGNATURES) */}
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
      </div>
    </div>
  );
};
