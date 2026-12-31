import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  DUGAAN_PENYEBAB_OPTIONS,
  JENIS_PEKERJAAN_OPTIONS,
  MaintenanceReport,
  getDugaanPenyebabLabel,
  getGroupPekerjaanLabel,
  getJenisPekerjaanLabel,
  getTotalDownTimeNonUnit,
  getTotalDownTimeUnit,
} from '../types/report';

const BULAN_NAMES = [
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

export function formatTanggalId(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = parts[2];
  const monthName = BULAN_NAMES[monthIdx] ?? parts[1];
  return `${day} ${monthName} ${year}`;
}

const HARI_NAMES = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function formatHariTanggalId(date: Date = new Date()): string {
  const hari = HARI_NAMES[date.getDay()] ?? '';
  const tgl = String(date.getDate()).padStart(2, '0');
  const bulan = BULAN_NAMES[date.getMonth()] ?? '';
  const tahun = date.getFullYear();
  return `${hari}, ${tgl} ${bulan} ${tahun}`;
}

export function exportReportsToExcel(
  reports: MaintenanceReport[],
  filenamePrefix = 'Laporan_Maintenance_GGP'
) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Rekap Laporan Lengkap
  const rekapRows = reports.map((r, idx) => ({
    No: idx + 1,
    'No. SPK': r.noSpk || '-',
    Tanggal: r.tanggal || '-',
    Seksi: r.seksi,
    Regu: r.regu,
    'Kode Unit': r.kodeUnit,
    'Nama Unit': r.namaUnit,
    'Type Unit': r.typeUnit,
    'HM / KM': r.hmKm,
    Lokasi: r.lokasi,
    Customer: r.customer,
    'Group Pekerjaan': getGroupPekerjaanLabel(r.group),
    'Status Biaya': r.statusBiaya,
    'Jam Orang (Rencana)': r.jamOrang.rencana,
    'Jam Orang (Real SDHI)': r.jamOrang.realSdhi,
    'Jam Orang (Est Sisa)': r.jamOrang.estSisa,
    'Jam Orang (Actual)': r.jamOrang.actual,
    'DT Unit TS': r.downTimeUnit.ts,
    'DT Unit TM': r.downTimeUnit.tm,
    'DT Unit TT': r.downTimeUnit.tt,
    'DT Unit TH': r.downTimeUnit.th,
    'DT Unit INT': r.downTimeUnit.int,
    'DT Unit BKL': r.downTimeUnit.bkl,
    'DT Unit DLR': r.downTimeUnit.dlr,
    'Total DT Unit (Jam)': getTotalDownTimeUnit(r.downTimeUnit),
    'DT Non-Unit 5R': r.downTimeNonUnit.r5,
    'DT Non-Unit LP': r.downTimeNonUnit.lp,
    'DT Non-Unit AP': r.downTimeNonUnit.ap,
    'DT Non-Unit KW': r.downTimeNonUnit.kw,
    'DT Non-Unit TR': r.downTimeNonUnit.tr,
    'Total DT Non-Unit (Jam)': getTotalDownTimeNonUnit(r.downTimeNonUnit),
    'Driver/Operator': r.statusSection.driverOperator,
    'Rekomendasi Setelah Perbaikan': r.statusSection.rekomendasiSetelahPerbaikan,
    'Status Pekerjaan Akhir': r.statusSection.statusPekerjaanAkhir,
    'Status Unit Saat Perbaikan': r.statusSection.statusUnitSaatPerbaikan,
    'Dugaan Penyebab': getDugaanPenyebabLabel(r.dugaanPenyebab),
    'Jenis Pekerjaan': getJenisPekerjaanLabel(r.jenisPekerjaan),
    'Pekerjaan Diminta': r.pekerjaanDiminta.filter(Boolean).join('; '),
    'Pekerjaan Tambahan': r.pekerjaanTambahan.filter(Boolean).join('; '),
    Catatan: r.statusSection.catatan,
    Dibuat: r.pengesahan.dibuat,
    Diperiksa: r.pengesahan.diperiksa,
    Mengetahui: r.pengesahan.mengetahui,
    Diterima: r.pengesahan.diterima,
  }));

  const wsRekap = XLSX.utils.json_to_sheet(rekapRows);
  wsRekap['!cols'] = [
    { wch: 5 },
    { wch: 18 },
    { wch: 12 },
    { wch: 22 },
    { wch: 10 },
    { wch: 12 },
    { wch: 28 },
    { wch: 20 },
    { wch: 12 },
    { wch: 24 },
    { wch: 20 },
    { wch: 22 },
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 16 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 16 },
    { wch: 14 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
    { wch: 28 },
    { wch: 16 },
    { wch: 40 },
    { wch: 30 },
    { wch: 36 },
    { wch: 18 },
    { wch: 18 },
    { wch: 20 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, wsRekap, 'Rekap Laporan');

  // Sheet 2: Detail Pekerjaan Dilakukan
  const detailRows: Record<string, string | number>[] = [];
  reports.forEach((r) => {
    r.pekerjaanDilakukan
      .filter((row) => row.aktivitas.trim() || row.nama.trim())
      .forEach((row, index) => {
        detailRows.push({
          'No. SPK': r.noSpk || '-',
          Tanggal: r.tanggal,
          'Kode Unit': r.kodeUnit,
          'Nama Unit': r.namaUnit,
          Urut: index + 1,
          'Index Pelaksana': row.index || '-',
          'Nama Pelaksana': row.nama || '-',
          'Jam Kerja': row.jam,
          Aktivitas: row.aktivitas,
          Status: row.status,
        });
      });
  });

  if (detailRows.length > 0) {
    const wsDetail = XLSX.utils.json_to_sheet(detailRows);
    wsDetail['!cols'] = [
      { wch: 18 },
      { wch: 12 },
      { wch: 12 },
      { wch: 26 },
      { wch: 6 },
      { wch: 14 },
      { wch: 20 },
      { wch: 10 },
      { wch: 48 },
      { wch: 10 },
    ];
    XLSX.utils.book_append_sheet(wb, wsDetail, 'Detail Aktivitas');
  }

  // Sheet 3: Ringkasan Bulanan
  const monthlyMap = new Map<
    string,
    {
      bulan: string;
      total: number;
      selesai: number;
      down: number;
      jamOrang: number;
      downTimeUnit: number;
    }
  >();

  reports.forEach((r) => {
    if (!r.tanggal || r.tanggal.length < 7) return;
    const key = r.tanggal.slice(0, 7);
    const [yr, mo] = key.split('-');
    const label = `${BULAN_NAMES[Number(mo) - 1] ?? mo} ${yr}`;
    const existing = monthlyMap.get(key) ?? {
      bulan: label,
      total: 0,
      selesai: 0,
      down: 0,
      jamOrang: 0,
      downTimeUnit: 0,
    };
    existing.total += 1;
    if (r.statusSection.statusPekerjaanAkhir === 'Selesai') {
      existing.selesai += 1;
    } else {
      existing.down += 1;
    }
    existing.jamOrang = Number((existing.jamOrang + r.jamOrang.actual).toFixed(2));
    existing.downTimeUnit = Number(
      (existing.downTimeUnit + getTotalDownTimeUnit(r.downTimeUnit)).toFixed(2)
    );
    monthlyMap.set(key, existing);
  });

  const monthlyRows = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, val]) => ({
      Periode: val.bulan,
      'Total Laporan': val.total,
      'Status Selesai': val.selesai,
      'Status Down': val.down,
      'Total Jam Orang (Actual)': val.jamOrang,
      'Total Down Time Unit (Jam)': val.downTimeUnit,
    }));

  if (monthlyRows.length > 0) {
    const wsMonthly = XLSX.utils.json_to_sheet(monthlyRows);
    wsMonthly['!cols'] = [
      { wch: 18 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 24 },
      { wch: 24 },
    ];
    XLSX.utils.book_append_sheet(wb, wsMonthly, 'Ringkasan Bulanan');
  }

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `${filenamePrefix}_${stamp}.xlsx`);
}

export function exportSummaryToPdf(
  reports: MaintenanceReport[],
  filterDescription = 'Semua Periode'
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // Institutional Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('PT. GREAT GIANT PINEAPPLE — MAINTENANCE FARM. SERV. DEPT.', 14, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Terbanggi Besar KM.77, Lampung Tengah  |  Rekapitulasi Laporan Penyelesaian Pekerjaan & Rekomendasi Unit (F/FS/MT/219)',
    14,
    19.5
  );

  doc.setDrawColor(203, 213, 225);
  doc.line(14, 22.5, 283, 22.5);

  const totalJam = reports.reduce((acc, r) => acc + r.jamOrang.actual, 0);
  const totalDt = reports.reduce((acc, r) => acc + getTotalDownTimeUnit(r.downTimeUnit), 0);
  const selesaiCount = reports.filter(
    (r) => r.statusSection.statusPekerjaanAkhir === 'Selesai'
  ).length;

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(8.5);
  doc.text(
    `Filter: ${filterDescription}   |   Total Laporan: ${reports.length}   |   Selesai: ${selesaiCount}   |   Down: ${reports.length - selesaiCount}   |   Total Jam Orang: ${totalJam.toFixed(1)} Jam   |   Total Down Time Unit: ${totalDt.toFixed(1)} Jam`,
    14,
    28
  );

  autoTable(doc, {
    startY: 32,
    head: [
      [
        'No',
        'Tanggal',
        'No. SPK',
        'Kode Unit',
        'Nama Unit',
        'Seksi / Regu',
        'Group',
        'Jenis Pekerjaan',
        'Jam Orang',
        'DT Unit',
        'Rekomendasi',
        'Status Akhir',
      ],
    ],
    body: reports.map((r, i) => [
      i + 1,
      r.tanggal,
      r.noSpk || '-',
      r.kodeUnit || '-',
      r.namaUnit || '-',
      `${r.seksi} (${r.regu})`,
      r.group,
      getJenisPekerjaanLabel(r.jenisPekerjaan),
      `${r.jamOrang.actual.toFixed(1)} j`,
      `${getTotalDownTimeUnit(r.downTimeUnit).toFixed(1)} j`,
      r.statusSection.rekomendasiSetelahPerbaikan,
      r.statusSection.statusPekerjaanAkhir,
    ]),
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.15,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
      1: { cellWidth: 20 },
      2: { cellWidth: 28 },
      3: { cellWidth: 18 },
      4: { cellWidth: 42 },
      5: { cellWidth: 34 },
      6: { halign: 'center', cellWidth: 12 },
      7: { cellWidth: 24 },
      8: { halign: 'right', cellWidth: 18 },
      9: { halign: 'right', cellWidth: 16 },
      10: { halign: 'center', cellWidth: 22 },
      11: { halign: 'center', cellWidth: 22 },
    },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Dicetak: ${new Date().toLocaleString('id-ID')}   |   Halaman ${i} dari ${pageCount}`,
      14,
      204
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  doc.save(`Rekap_Laporan_Maintenance_GGP_${stamp}.pdf`);
}

export function exportSingleReportToPdf(report: MaintenanceReport) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 10;

  // 1. Official Form Header Table
  autoTable(doc, {
    startY: 10,
    margin: { left: margin, right: margin },
    body: [
      [
        {
          content:
            'PT. GREAT GIANT PINEAPPLE\nMAINTENANCE FARM. SERV. DEPT.\nTERBANGGI BESAR KM.77\nLAMPUNG TENGAH',
          rowSpan: 4,
          styles: {
            fontStyle: 'bold',
            fontSize: 7.5,
            halign: 'center',
            valign: 'middle',
          },
        },
        {
          content: 'LAPORAN PENYELESAIAN PEKERJAAN &\nREKOMENDASI UNIT',
          rowSpan: 4,
          styles: {
            fontStyle: 'bold',
            fontSize: 10.5,
            halign: 'center',
            valign: 'middle',
          },
        },
        { content: 'NO.DOC', styles: { fontSize: 7, fontStyle: 'bold' } },
        { content: report.noDoc || 'F/FS/MT/219', styles: { fontSize: 7 } },
      ],
      [
        { content: 'REVISI', styles: { fontSize: 7, fontStyle: 'bold' } },
        { content: report.revisi || '3', styles: { fontSize: 7 } },
      ],
      [
        { content: 'PAGE', styles: { fontSize: 7, fontStyle: 'bold' } },
        { content: '1 of 1', styles: { fontSize: 7 } },
      ],
      [
        { content: 'DATE', styles: { fontSize: 7, fontStyle: 'bold' } },
        { content: report.tanggalDokumen || '02 November 2015', styles: { fontSize: 7 } },
      ],
    ],
    theme: 'grid',
    styles: {
      cellPadding: 1.5,
      lineColor: [30, 41, 59],
      lineWidth: 0.25,
      textColor: [15, 23, 42],
    },
    columnStyles: {
      0: { cellWidth: 50 },
      1: { cellWidth: 92 },
      2: { cellWidth: 16 },
      3: { cellWidth: 32 },
    },
  });

  // 2. Identity & Pelaksanaan Kerja & Status Biaya
  const yAfterHeader = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  autoTable(doc, {
    startY: yAfterHeader,
    margin: { left: margin, right: margin },
    body: [
      [
        { content: `SEKSI : ${report.seksi}`, styles: { fontSize: 7.5 } },
        { content: `REGU : ${report.regu}`, styles: { fontSize: 7.5 } },
        {
          content: `TANGGAL : ${formatTanggalId(report.tanggal)}`,
          colSpan: 5,
          styles: { fontSize: 7.5 },
        },
        {
          content: 'STATUS BIAYA',
          rowSpan: 2,
          styles: { fontSize: 7, fontStyle: 'bold', halign: 'center', valign: 'middle' },
        },
      ],
      [
        { content: `KODE UNIT : ${report.kodeUnit}`, styles: { fontSize: 7.5 } },
        { content: `LOKASI : ${report.lokasi}`, styles: { fontSize: 7.5 } },
        {
          content: 'PELAKSANAAN KERJA',
          colSpan: 5,
          styles: { fontSize: 7, fontStyle: 'bold', halign: 'center' },
        },
      ],
      [
        { content: `NAMA UNIT : ${report.namaUnit}`, styles: { fontSize: 7.5 } },
        { content: `NO. SPK : ${report.noSpk}`, styles: { fontSize: 7.5 } },
        { content: 'KERUSAKAN', styles: { fontSize: 6, halign: 'center', fontStyle: 'bold' } },
        { content: 'INFORMASI', styles: { fontSize: 6, halign: 'center', fontStyle: 'bold' } },
        { content: 'MULAI', styles: { fontSize: 6, halign: 'center', fontStyle: 'bold' } },
        { content: 'SELESAI', styles: { fontSize: 6, halign: 'center', fontStyle: 'bold' } },
        { content: 'DOWN TIME', styles: { fontSize: 6, halign: 'center', fontStyle: 'bold' } },
        {
          content: `[${report.statusBiaya === 'Investasi' ? 'X' : ' '}] 1. Investasi`,
          styles: { fontSize: 7 },
        },
      ],
      [
        { content: `TYPE UNIT : ${report.typeUnit}`, styles: { fontSize: 7.5 } },
        { content: `HM / KM : ${report.hmKm}`, styles: { fontSize: 7.5 } },
        { content: report.pelaksanaanKerja.kerusakanTanggal || '-', styles: { fontSize: 6, halign: 'center' } },
        { content: report.pelaksanaanKerja.informasiTanggal || '-', styles: { fontSize: 6, halign: 'center' } },
        { content: report.pelaksanaanKerja.mulaiTanggal || '-', styles: { fontSize: 6, halign: 'center' } },
        { content: report.pelaksanaanKerja.selesaiTanggal || '-', styles: { fontSize: 6, halign: 'center' } },
        { content: report.pelaksanaanKerja.downTimeTanggal || '-', styles: { fontSize: 6, halign: 'center' } },
        {
          content: `[${report.statusBiaya === 'Reguler' ? 'X' : ' '}] 2. Reguler`,
          rowSpan: 2,
          styles: { fontSize: 7, valign: 'middle' },
        },
      ],
      [
        { content: `CUSTOMER : ${report.customer}`, styles: { fontSize: 7.5 } },
        { content: `GROUP : ${report.group}`, styles: { fontSize: 7.5 } },
        { content: report.pelaksanaanKerja.kerusakanJam || '-', styles: { fontSize: 6.5, halign: 'center' } },
        { content: report.pelaksanaanKerja.informasiJam || '-', styles: { fontSize: 6.5, halign: 'center' } },
        { content: report.pelaksanaanKerja.mulaiJam || '-', styles: { fontSize: 6.5, halign: 'center' } },
        { content: report.pelaksanaanKerja.selesaiJam || '-', styles: { fontSize: 6.5, halign: 'center' } },
        { content: `${report.pelaksanaanKerja.downTimeJam || '0'} j`, styles: { fontSize: 6.5, halign: 'center' } },
      ],
    ],
    theme: 'grid',
    styles: {
      cellPadding: 1.4,
      lineColor: [30, 41, 59],
      lineWidth: 0.2,
      textColor: [15, 23, 42],
    },
  });

  // 3. Section A: Jam Orang & Down Time
  const yAfterMeta = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  autoTable(doc, {
    startY: yAfterMeta,
    margin: { left: margin, right: margin },
    body: [
      [
        { content: '(A) JAM ORANG', colSpan: 4, styles: { fontStyle: 'bold', fontSize: 7, halign: 'center', fillColor: [241, 245, 249] } },
        { content: 'DOWN TIME UNIT (HAMBATAN)', colSpan: 7, styles: { fontStyle: 'bold', fontSize: 7, halign: 'center', fillColor: [241, 245, 249] } },
        { content: 'DOWN TIME NON UNIT', colSpan: 5, styles: { fontStyle: 'bold', fontSize: 7, halign: 'center', fillColor: [241, 245, 249] } },
      ],
      [
        'RENC', 'REAL', 'SISA', 'ACT',
        'TS', 'TM', 'TT', 'TH', 'INT', 'BKL', 'DLR',
        '5R', 'LP', 'AP', 'KW', 'TR',
      ].map((h) => ({ content: h, styles: { fontSize: 6.5, fontStyle: 'bold', halign: 'center' as const } })),
      [
        report.jamOrang.rencana,
        report.jamOrang.realSdhi,
        report.jamOrang.estSisa,
        report.jamOrang.actual,
        report.downTimeUnit.ts,
        report.downTimeUnit.tm,
        report.downTimeUnit.tt,
        report.downTimeUnit.th,
        report.downTimeUnit.int,
        report.downTimeUnit.bkl,
        report.downTimeUnit.dlr,
        report.downTimeNonUnit.r5,
        report.downTimeNonUnit.lp,
        report.downTimeNonUnit.ap,
        report.downTimeNonUnit.kw,
        report.downTimeNonUnit.tr,
      ].map((v) => ({ content: String(v), styles: { fontSize: 7, halign: 'center' as const } })),
    ],
    theme: 'grid',
    styles: {
      cellPadding: 1.4,
      lineColor: [30, 41, 59],
      lineWidth: 0.2,
      textColor: [15, 23, 42],
    },
  });

  // 4. Section B: Pekerjaan yang Diminta
  const yAfterA = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const dimintaList = report.pekerjaanDiminta.filter((s) => s.trim().length > 0);
  const bRows = Array.from({ length: Math.max(5, dimintaList.length) }, (_, idx) => [
    { content: String(idx + 1), styles: { halign: 'center' as const, fontSize: 7 } },
    { content: dimintaList[idx] ?? '', styles: { fontSize: 7.5 } },
  ]);

  autoTable(doc, {
    startY: yAfterA,
    margin: { left: margin, right: margin },
    head: [[{ content: '(B) PEKERJAAN YANG DIMINTA', colSpan: 2, styles: { halign: 'center', fontSize: 7.5 } }]],
    body: bRows,
    theme: 'grid',
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    styles: { cellPadding: 1.4, lineColor: [30, 41, 59], lineWidth: 0.2, textColor: [15, 23, 42] },
    columnStyles: { 0: { cellWidth: 10 }, 1: { cellWidth: 180 } },
  });

  // 5. Section C: Pekerjaan yang Dilakukan
  const yAfterB = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const dilakukanFiltered = report.pekerjaanDilakukan.filter(
    (r) => r.aktivitas.trim() || r.nama.trim()
  );
  const cRows = Array.from({ length: Math.max(6, dilakukanFiltered.length) }, (_, idx) => {
    const row = dilakukanFiltered[idx];
    return [
      String(idx + 1),
      row?.index ?? '',
      row?.nama ?? '',
      row ? String(row.jam) : '',
      row?.aktivitas ?? '',
      row ? (row.status === 'SELESAI' ? 'X' : '') : '',
      row ? (row.status === 'TIDAK' ? 'X' : '') : '',
    ];
  });

  autoTable(doc, {
    startY: yAfterB,
    margin: { left: margin, right: margin },
    head: [
      [{ content: '(C) PEKERJAAN YANG DILAKUKAN', colSpan: 7, styles: { halign: 'center', fontSize: 7.5 } }],
      ['NO', 'INDEX', 'NAMA PELAKSANA', 'JAM', 'AKTIVITAS', 'SELESAI', 'TIDAK'],
    ],
    body: cRows,
    theme: 'grid',
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 6.8, halign: 'center' },
    styles: { cellPadding: 1.4, lineColor: [30, 41, 59], lineWidth: 0.2, fontSize: 7.2, textColor: [15, 23, 42] },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 32 },
      3: { cellWidth: 12, halign: 'center' },
      4: { cellWidth: 94 },
      5: { cellWidth: 13, halign: 'center' },
      6: { cellWidth: 13, halign: 'center' },
    },
  });

  // 6. Section D: Pekerjaan Tambahan di Luar MO
  const yAfterC = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const tambahanList = report.pekerjaanTambahan.filter((s) => s.trim().length > 0);
  const dRows = Array.from({ length: Math.max(3, tambahanList.length) }, (_, idx) => [
    { content: String(idx + 1), styles: { halign: 'center' as const, fontSize: 7 } },
    { content: tambahanList[idx] ?? '', styles: { fontSize: 7.5 } },
  ]);

  autoTable(doc, {
    startY: yAfterC,
    margin: { left: margin, right: margin },
    head: [[{ content: '(D) PEKERJAAN TAMBAHAN DI LUAR MO', colSpan: 2, styles: { halign: 'center', fontSize: 7.5 } }]],
    body: dRows,
    theme: 'grid',
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    styles: { cellPadding: 1.4, lineColor: [30, 41, 59], lineWidth: 0.2, textColor: [15, 23, 42] },
    columnStyles: { 0: { cellWidth: 10 }, 1: { cellWidth: 180 } },
  });

  // 7. Section E & F Combined Grid
  const yAfterD = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const efRows = Array.from({ length: 8 }, (_, idx) => {
    const penyebab = DUGAAN_PENYEBAB_OPTIONS[idx];
    const jenis = JENIS_PEKERJAAN_OPTIONS[idx];
    const pMark = report.dugaanPenyebab === penyebab.id ? 'X' : ' ';
    const jMark = report.jenisPekerjaan === jenis.id ? 'X' : ' ';

    let leftCol = '';
    if (idx === 0) {
      leftCol = `1. Driver/Operator : [${report.statusSection.driverOperator === 'Ada' ? 'X' : ' '}] Ada   [${report.statusSection.driverOperator === 'Tidak Ada' ? 'X' : ' '}] Tidak Ada`;
    } else if (idx === 1) {
      leftCol = `2. Rekomendasi : [${report.statusSection.rekomendasiSetelahPerbaikan === 'Jalan' ? 'X' : ' '}] Jalan   [${report.statusSection.rekomendasiSetelahPerbaikan === 'Down' ? 'X' : ' '}] Down`;
    } else if (idx === 2) {
      leftCol = `3. Status Pekerjaan Akhir : [${report.statusSection.statusPekerjaanAkhir === 'Selesai' ? 'X' : ' '}] Selesai   [${report.statusSection.statusPekerjaanAkhir === 'Down' ? 'X' : ' '}] Down`;
    } else if (idx === 3) {
      leftCol = `4. Status Unit Saat Perbaikan : [${report.statusSection.statusUnitSaatPerbaikan === 'Jalan' ? 'X' : ' '}] Jalan   [${report.statusSection.statusUnitSaatPerbaikan === 'Sisa' ? 'X' : ' '}] Sisa`;
    } else if (idx === 4) {
      leftCol = `5. s/d Tanggal : ${report.statusSection.sdTanggal || '-'}   Jam : ${report.statusSection.sdJam || '-'}`;
    } else if (idx === 5) {
      leftCol = `Catatan : ${report.statusSection.catatan || '-'}`;
    }

    return [
      idx === 5
        ? { content: leftCol, rowSpan: 3, styles: { valign: 'top' as const, fontSize: 7 } }
        : idx > 5
          ? null
          : { content: leftCol, styles: { fontSize: 7 } },
      { content: `[${pMark}] ${penyebab.id}. ${penyebab.label}`, styles: { fontSize: 6.8 } },
      { content: `[${jMark}] ${jenis.id}. ${jenis.label}`, styles: { fontSize: 6.8 } },
    ].filter((c): c is NonNullable<typeof c> => c !== null);
  });

  autoTable(doc, {
    startY: yAfterD,
    margin: { left: margin, right: margin },
    head: [
      [
        { content: '(E) STATUS & REKOMENDASI', styles: { halign: 'center', fontSize: 7.2 } },
        { content: '(F) DUGAAN PENYEBAB', styles: { halign: 'center', fontSize: 7.2 } },
        { content: 'JENIS PEKERJAAN', styles: { halign: 'center', fontSize: 7.2 } },
      ],
    ],
    body: efRows,
    theme: 'grid',
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    styles: { cellPadding: 1.3, lineColor: [30, 41, 59], lineWidth: 0.2, textColor: [15, 23, 42] },
    columnStyles: {
      0: { cellWidth: 84 },
      1: { cellWidth: 66 },
      2: { cellWidth: 40 },
    },
  });

  // 8. Keterangan Group Pekerjaan Footer (tanpa kolom tanda tangan)
  const yAfterEF = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  autoTable(doc, {
    startY: yAfterEF,
    margin: { left: margin, right: margin },
    head: [
      [
        {
          content: 'Keterangan Group Pekerjaan (diisi kode)',
          colSpan: 3,
          styles: { halign: 'center', fontSize: 7.2 },
        },
      ],
    ],
    body: [
      ['A : Engine Group', 'F : Roda', 'I : Hydraulic'],
      ['B : Transmisi & Kopling', 'G : Konstruksi', 'J : Electrik System'],
      ['C : Chasis & Frame', 'H : Cabin & Body', 'K : Lain - lain'],
      ['D : Kemudi / Steering', '', ''],
      ['E : Sistem Rem', '', ''],
    ],
    theme: 'grid',
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
    },
    styles: {
      cellPadding: 1.4,
      lineColor: [30, 41, 59],
      lineWidth: 0.2,
      fontSize: 6.8,
      textColor: [15, 23, 42],
    },
    columnStyles: {
      0: { cellWidth: 63.3 },
      1: { cellWidth: 63.3 },
      2: { cellWidth: 63.4 },
    },
  });

  const safeSpk = (report.noSpk || report.kodeUnit || report.id).replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`F_FS_MT_219_${safeSpk}.pdf`);
}
