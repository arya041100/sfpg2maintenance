export type StatusBiaya = 'Investasi' | 'Reguler';

export type GroupPekerjaanCode =
  | 'A'
  | 'B'
  | 'C'
  | 'D'
  | 'E'
  | 'F'
  | 'G'
  | 'H'
  | 'I'
  | 'J'
  | 'K';

export interface GroupPekerjaanOption {
  code: GroupPekerjaanCode;
  label: string;
}

export const GROUP_PEKERJAAN_OPTIONS: GroupPekerjaanOption[] = [
  { code: 'A', label: 'Engine Group' },
  { code: 'B', label: 'Transmisi & Kopling' },
  { code: 'C', label: 'Chasis & Frame' },
  { code: 'D', label: 'Kemudi / Steering' },
  { code: 'E', label: 'Sistem Rem' },
  { code: 'F', label: 'Roda' },
  { code: 'G', label: 'Konstruksi' },
  { code: 'H', label: 'Cabin & Body' },
  { code: 'I', label: 'Hydraulic' },
  { code: 'J', label: 'Electrik System' },
  { code: 'K', label: 'Lain-lain' },
];

export const DUGAAN_PENYEBAB_OPTIONS = [
  { id: 1, label: 'Wajar' },
  { id: 2, label: 'Kesalahan Operasi (Driver / Operator)' },
  { id: 3, label: 'Kesalahan Perbaikan (Mekanik)' },
  { id: 4, label: 'Kurang Perawatan (Driver & Mekanik)' },
  { id: 5, label: 'Kelemahan Produk' },
  { id: 6, label: 'Kecelakaan Kerja' },
  { id: 7, label: 'Hilang' },
  { id: 8, label: 'Lain - lain' },
] as const;

export const JENIS_PEKERJAAN_OPTIONS = [
  { id: 1, label: 'Umum' },
  { id: 2, label: 'Maintenance' },
  { id: 3, label: 'Repair' },
  { id: 4, label: 'Beli Baru' },
  { id: 5, label: 'Buat Baru' },
  { id: 6, label: 'Modifikasi' },
  { id: 7, label: 'Over Houl' },
  { id: 8, label: 'Rekondisi' },
] as const;

export const DOWNTIME_NON_UNIT_LEGEND = [
  { code: '5R', label: '5R Lokasi Kerja' },
  { code: 'LP', label: 'Buat Laporan' },
  { code: 'AP', label: 'Ambil Part' },
  { code: 'KW', label: 'Kawal Unit' },
  { code: 'TR', label: 'Transport' },
] as const;

export const DOWNTIME_UNIT_LEGEND = [
  { code: 'TS', label: 'Tunggu Sparepart' },
  { code: 'TM', label: 'Tunggu Mekanik' },
  { code: 'TT', label: 'Tunggu Tools' },
  { code: 'TH', label: 'Tunggu Hujan / Cuaca' },
  { code: 'INT', label: 'Internal Workshop' },
  { code: 'BKL', label: 'Bengkel Luar' },
  { code: 'DLR', label: 'Dealer' },
] as const;

export interface PelaksanaanKerja {
  kerusakanTanggal: string;
  kerusakanJam: string;
  informasiTanggal: string;
  informasiJam: string;
  mulaiTanggal: string;
  mulaiJam: string;
  selesaiTanggal: string;
  selesaiJam: string;
  downTimeTanggal: string;
  downTimeJam: string;
}

export interface JamOrang {
  rencana: number;
  realSdhi: number;
  estSisa: number;
  actual: number;
}

export interface DownTimeUnit {
  ts: number;
  tm: number;
  tt: number;
  th: number;
  int: number;
  bkl: number;
  dlr: number;
}

export interface DownTimeNonUnit {
  r5: number;
  lp: number;
  ap: number;
  kw: number;
  tr: number;
}

export interface PekerjaanDilakukanRow {
  id: string;
  index: string;
  nama: string;
  jam: number;
  aktivitas: string;
  status: 'SELESAI' | 'TIDAK';
}

export interface StatusUnitSection {
  driverOperator: 'Ada' | 'Tidak Ada';
  rekomendasiSetelahPerbaikan: 'Jalan' | 'Down';
  statusPekerjaanAkhir: 'Selesai' | 'Down';
  statusUnitSaatPerbaikan: 'Jalan' | 'Sisa';
  sdTanggal: string;
  sdJam: string;
  catatan: string;
}

export interface Pengesahan {
  diterima: string;
  mengetahui: string;
  diperiksa: string;
  dibuat: string;
}

export interface MaintenanceReport {
  id: string;
  ownerId?: string;
  createdAt: string;
  updatedAt: string;
  // Document Metadata
  noDoc: string;
  revisi: string;
  tanggalDokumen: string;
  // Top Identification Grid
  seksi: string;
  regu: string;
  tanggal: string; // YYYY-MM-DD (used for monthly chart grouping)
  kodeUnit: string;
  lokasi: string;
  namaUnit: string;
  noSpk: string;
  typeUnit: string;
  hmKm: string;
  customer: string;
  group: GroupPekerjaanCode;
  statusBiaya: StatusBiaya;
  // Pelaksanaan Kerja
  pelaksanaanKerja: PelaksanaanKerja;
  // Section A
  jamOrang: JamOrang;
  downTimeUnit: DownTimeUnit;
  downTimeNonUnit: DownTimeNonUnit;
  // Section B
  pekerjaanDiminta: string[];
  // Section C
  pekerjaanDilakukan: PekerjaanDilakukanRow[];
  // Section D
  pekerjaanTambahan: string[];
  // Section E
  statusSection: StatusUnitSection;
  // Section F
  dugaanPenyebab: number; // 1-8
  jenisPekerjaan: number; // 1-8
  // Footer signatures
  pengesahan: Pengesahan;
}

export interface UserSession {
  uid?: string;
  email?: string;
  photoURL?: string;
  emailVerified?: boolean;
  provider?: 'google' | 'password';
  username: string;
  fullName: string;
  role: 'Foreman' | 'Supervisor' | 'Mekanik' | 'Admin';
  seksi: string;
  loggedInAt: string;
}

export function getTotalDownTimeUnit(dt: DownTimeUnit): number {
  return Number(
    (dt.ts + dt.tm + dt.tt + dt.th + dt.int + dt.bkl + dt.dlr).toFixed(2)
  );
}

export function getTotalDownTimeNonUnit(dt: DownTimeNonUnit): number {
  return Number((dt.r5 + dt.lp + dt.ap + dt.kw + dt.tr).toFixed(2));
}

export function getDugaanPenyebabLabel(id: number): string {
  return DUGAAN_PENYEBAB_OPTIONS.find((item) => item.id === id)?.label ?? '-';
}

export function getJenisPekerjaanLabel(id: number): string {
  return JENIS_PEKERJAAN_OPTIONS.find((item) => item.id === id)?.label ?? '-';
}

export function getGroupPekerjaanLabel(code: GroupPekerjaanCode): string {
  const found = GROUP_PEKERJAAN_OPTIONS.find((g) => g.code === code);
  return found ? `${found.code} — ${found.label}` : code;
}

export function createEmptyReport(dibuatOleh = ''): MaintenanceReport {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: `RPT-${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    noDoc: 'F/FS/MT/219',
    revisi: '3',
    tanggalDokumen: '02 November 2015',
    seksi: '',
    regu: '',
    tanggal: today,
    kodeUnit: '',
    lokasi: '',
    namaUnit: '',
    noSpk: '',
    typeUnit: '',
    hmKm: '',
    customer: '',
    group: 'A',
    statusBiaya: 'Reguler',
    pelaksanaanKerja: {
      kerusakanTanggal: '',
      kerusakanJam: '',
      informasiTanggal: '',
      informasiJam: '',
      mulaiTanggal: '',
      mulaiJam: '',
      selesaiTanggal: '',
      selesaiJam: '',
      downTimeTanggal: '',
      downTimeJam: '',
    },
    jamOrang: {
      rencana: 0,
      realSdhi: 0,
      estSisa: 0,
      actual: 0,
    },
    downTimeUnit: {
      ts: 0,
      tm: 0,
      tt: 0,
      th: 0,
      int: 0,
      bkl: 0,
      dlr: 0,
    },
    downTimeNonUnit: {
      r5: 0,
      lp: 0,
      ap: 0,
      kw: 0,
      tr: 0,
    },
    pekerjaanDiminta: ['', '', '', '', ''],
    pekerjaanDilakukan: Array.from({ length: 8 }, (_, idx) => ({
      id: `row-${idx + 1}`,
      index: '',
      nama: '',
      jam: 0,
      aktivitas: '',
      status: 'SELESAI' as const,
    })),
    pekerjaanTambahan: ['', '', '', '', '', '', ''],
    statusSection: {
      driverOperator: 'Ada',
      rekomendasiSetelahPerbaikan: 'Jalan',
      statusPekerjaanAkhir: 'Selesai',
      statusUnitSaatPerbaikan: 'Jalan',
      sdTanggal: '',
      sdJam: '',
      catatan: '',
    },
    dugaanPenyebab: 1,
    jenisPekerjaan: 3,
    pengesahan: {
      diterima: '',
      mengetahui: '',
      diperiksa: '',
      dibuat: dibuatOleh || '',
    },
  };
}
