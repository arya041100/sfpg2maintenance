import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { auth } from '../firebase';
import {
  ADMIN_EMAILS,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { MaintenanceReport, UserSession } from '../types/report';
import { SEED_REPORTS } from '../data/seedReports';

const USERS_COLLECTION = 'users';
const REPORTS_COLLECTION = 'reports';
const REPORTS_QUERY_LIMIT = 200;

export function isAdminUser(email?: string | null, emailVerified?: boolean): boolean {
  if (!email || !emailVerified) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

export function getReadableFirestoreError(error: unknown, fallback: string): string {
  let raw = error instanceof Error ? error.message : String(error ?? '');
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.error === 'string') {
      raw = parsed.error;
    }
  } catch {
    // raw is plain message
  }
  const lower = raw.toLowerCase();
  if (lower.includes('permission') || lower.includes('permission-denied')) {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      return 'Email belum terverifikasi. Klik link verifikasi di email Anda lalu tekan "Cek Status".';
    }
    return `Izin database ditolak: ${raw}. Coba keluar lalu masuk ulang.`;
  }
  if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) {
    return 'Koneksi ke Firestore terputus atau diblokir jaringan. Coba cek koneksi internet.';
  }
  if (lower.includes('quota') || lower.includes('resource-exhausted')) {
    return 'Kuota harian database Firestore tercapai. Silakan coba lagi besok.';
  }
  if (lower.includes('not-found')) {
    return 'Dokumen laporan tidak ditemukan di database.';
  }
  return raw ? `${fallback} (${raw})` : fallback;
}

async function ensureFreshTokenOnWrite(): Promise<void> {
  const current = auth.currentUser;
  if (!current) return;
  try {
    const tokenResult = await current.getIdTokenResult();
    if (!tokenResult.claims.email_verified) {
      await current.reload();
      if (auth.currentUser?.emailVerified) {
        await auth.currentUser.getIdToken(true);
      }
    }
  } catch {
    // Proceed and let Firestore surface the real error if any
  }
}

function sanitizeId(raw: string, fallbackPrefix = 'RPT'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}-${Date.now()}`;
}

function clampStr(value: unknown, maxLen: number): string {
  const str = typeof value === 'string' ? value : String(value ?? '');
  return str.slice(0, maxLen);
}

function clampNum(value: unknown, min = 0, max = 100000): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, Number(num.toFixed(2))));
}

function normalizeReportPayload(
  report: MaintenanceReport,
  ownerId: string,
  includeCreatedAtServer: boolean
): Record<string, unknown> {
  const safeId = sanitizeId(report.id);
  const diminta = (Array.isArray(report.pekerjaanDiminta) ? report.pekerjaanDiminta : [])
    .slice(0, 20)
    .map((item) => clampStr(item, 500));
  const dilakukan = (Array.isArray(report.pekerjaanDilakukan) ? report.pekerjaanDilakukan : [])
    .slice(0, 50)
    .map((row, idx) => ({
      id: sanitizeId(row?.id || `row-${idx + 1}`, 'row'),
      index: clampStr(row?.index, 32),
      nama: clampStr(row?.nama, 120),
      jam: clampNum(row?.jam, 0, 1000),
      aktivitas: clampStr(row?.aktivitas, 500),
      status: row?.status === 'TIDAK' ? 'TIDAK' : 'SELESAI',
    }));
  const tambahan = (Array.isArray(report.pekerjaanTambahan) ? report.pekerjaanTambahan : [])
    .slice(0, 20)
    .map((item) => clampStr(item, 500));

  const payload: Record<string, unknown> = {
    id: safeId,
    ownerId,
    createdAt: clampStr(report.createdAt || new Date().toISOString(), 64),
    updatedAt: new Date().toISOString(),
    noDoc: clampStr(report.noDoc || 'F/FS/MT/219', 64),
    revisi: clampStr(report.revisi || '3', 16),
    tanggalDokumen: clampStr(report.tanggalDokumen || '02 November 2015', 64),
    seksi: clampStr(report.seksi, 120),
    regu: clampStr(report.regu, 120),
    tanggal: clampStr(report.tanggal, 32),
    kodeUnit: clampStr(report.kodeUnit, 64),
    lokasi: clampStr(report.lokasi, 120),
    namaUnit: clampStr(report.namaUnit, 120),
    noSpk: clampStr(report.noSpk, 64),
    typeUnit: clampStr(report.typeUnit, 120),
    hmKm: clampStr(report.hmKm, 64),
    customer: clampStr(report.customer, 120),
    group: report.group,
    statusBiaya: report.statusBiaya === 'Investasi' ? 'Investasi' : 'Reguler',
    pelaksanaanKerja: {
      kerusakanTanggal: clampStr(report.pelaksanaanKerja?.kerusakanTanggal, 32),
      kerusakanJam: clampStr(report.pelaksanaanKerja?.kerusakanJam, 32),
      informasiTanggal: clampStr(report.pelaksanaanKerja?.informasiTanggal, 32),
      informasiJam: clampStr(report.pelaksanaanKerja?.informasiJam, 32),
      mulaiTanggal: clampStr(report.pelaksanaanKerja?.mulaiTanggal, 32),
      mulaiJam: clampStr(report.pelaksanaanKerja?.mulaiJam, 32),
      selesaiTanggal: clampStr(report.pelaksanaanKerja?.selesaiTanggal, 32),
      selesaiJam: clampStr(report.pelaksanaanKerja?.selesaiJam, 32),
      downTimeTanggal: clampStr(report.pelaksanaanKerja?.downTimeTanggal, 32),
      downTimeJam: clampStr(report.pelaksanaanKerja?.downTimeJam, 32),
    },
    jamOrang: {
      rencana: clampNum(report.jamOrang?.rencana),
      realSdhi: clampNum(report.jamOrang?.realSdhi),
      estSisa: clampNum(report.jamOrang?.estSisa),
      actual: clampNum(report.jamOrang?.actual),
    },
    downTimeUnit: {
      ts: clampNum(report.downTimeUnit?.ts),
      tm: clampNum(report.downTimeUnit?.tm),
      tt: clampNum(report.downTimeUnit?.tt),
      th: clampNum(report.downTimeUnit?.th),
      int: clampNum(report.downTimeUnit?.int),
      bkl: clampNum(report.downTimeUnit?.bkl),
      dlr: clampNum(report.downTimeUnit?.dlr),
    },
    downTimeNonUnit: {
      r5: clampNum(report.downTimeNonUnit?.r5),
      lp: clampNum(report.downTimeNonUnit?.lp),
      ap: clampNum(report.downTimeNonUnit?.ap),
      kw: clampNum(report.downTimeNonUnit?.kw),
      tr: clampNum(report.downTimeNonUnit?.tr),
    },
    pekerjaanDiminta: diminta,
    pekerjaanDilakukan: dilakukan,
    pekerjaanTambahan: tambahan,
    statusSection: {
      driverOperator: report.statusSection?.driverOperator === 'Tidak Ada' ? 'Tidak Ada' : 'Ada',
      rekomendasiSetelahPerbaikan:
        report.statusSection?.rekomendasiSetelahPerbaikan === 'Down' ? 'Down' : 'Jalan',
      statusPekerjaanAkhir:
        report.statusSection?.statusPekerjaanAkhir === 'Down' ? 'Down' : 'Selesai',
      statusUnitSaatPerbaikan:
        report.statusSection?.statusUnitSaatPerbaikan === 'Sisa' ? 'Sisa' : 'Jalan',
      sdTanggal: clampStr(report.statusSection?.sdTanggal, 32),
      sdJam: clampStr(report.statusSection?.sdJam, 32),
      catatan: clampStr(report.statusSection?.catatan, 2000),
    },
    dugaanPenyebab: clampNum(report.dugaanPenyebab || 1, 1, 8),
    jenisPekerjaan: clampNum(report.jenisPekerjaan || 3, 1, 8),
    pengesahan: {
      diterima: clampStr(report.pengesahan?.diterima, 120),
      mengetahui: clampStr(report.pengesahan?.mengetahui, 120),
      diperiksa: clampStr(report.pengesahan?.diperiksa, 120),
      dibuat: clampStr(report.pengesahan?.dibuat, 120),
    },
    updatedAtServer: serverTimestamp(),
  };

  if (includeCreatedAtServer) {
    payload.createdAtServer = serverTimestamp();
  }

  return payload;
}

export function buildUserSession(
  firebaseUser: User,
  overrideName?: string
): UserSession {
  const email = firebaseUser.email ?? '';
  const providerId = firebaseUser.providerData[0]?.providerId;
  const provider = providerId === 'google.com' ? 'google' : 'password';
  const admin = isAdminUser(email, firebaseUser.emailVerified);
  const fallbackName = email ? email.split('@')[0] : 'Operator SF PG2';
  return {
    uid: firebaseUser.uid,
    email,
    photoURL: firebaseUser.photoURL ?? undefined,
    emailVerified: firebaseUser.emailVerified,
    provider,
    username: email || firebaseUser.uid.slice(0, 8),
    fullName: clampStr(overrideName || firebaseUser.displayName || fallbackName, 120),
    role: admin ? 'Admin' : 'Foreman',
    seksi: 'Smart Farm · Plantation Group 2',
    loggedInAt: new Date().toISOString(),
  };
}

export async function ensureUserProfile(
  firebaseUser: User,
  overrideName?: string
): Promise<UserSession> {
  const session = buildUserSession(firebaseUser, overrideName);
  if (!firebaseUser.emailVerified) {
    return session;
  }

  const userRef = doc(db, USERS_COLLECTION, firebaseUser.uid);
  const path = `${USERS_COLLECTION}/${firebaseUser.uid}`;
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: firebaseUser.uid,
        email: clampStr(firebaseUser.email ?? '', 254),
        fullName: session.fullName,
        // Prevent self-assigned Admin role in Firestore rules; admin status comes from verified email / /admins registry
        role: 'Foreman',
        seksi: clampStr(session.seksi, 120),
        provider: session.provider ?? 'google',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = snap.data();
      if (typeof data.fullName === 'string' && data.fullName.trim()) {
        session.fullName = data.fullName;
      }
      if (typeof data.seksi === 'string' && data.seksi.trim()) {
        session.seksi = data.seksi;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  return session;
}

export function subscribeReports(
  firebaseUser: User,
  onData: (reports: MaintenanceReport[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const admin = isAdminUser(firebaseUser.email, firebaseUser.emailVerified);
  const reportsCol = collection(db, REPORTS_COLLECTION);
  const q = admin
    ? query(reportsCol, limit(REPORTS_QUERY_LIMIT))
    : query(
        reportsCol,
        where('ownerId', '==', firebaseUser.uid),
        limit(REPORTS_QUERY_LIMIT)
      );

  return onSnapshot(
    q,
    (snapshot) => {
      const rows: MaintenanceReport[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        return {
          ...(data as unknown as MaintenanceReport),
          id: docSnap.id,
        };
      });
      rows.sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, REPORTS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveReportToFirestore(
  report: MaintenanceReport,
  ownerId: string,
  isEdit: boolean
): Promise<void> {
  await ensureFreshTokenOnWrite();
  const safeId = sanitizeId(report.id);
  const docRef = doc(db, REPORTS_COLLECTION, safeId);
  const path = `${REPORTS_COLLECTION}/${safeId}`;
  try {
    if (isEdit) {
      const existingOwner = report.ownerId || ownerId;
      const updatePayload = normalizeReportPayload(
        { ...report, id: safeId },
        existingOwner,
        false
      );
      delete updatePayload.id;
      delete updatePayload.ownerId;
      delete updatePayload.createdAt;
      await setDoc(docRef, updatePayload, { merge: true });
    } else {
      const createPayload = normalizeReportPayload(
        { ...report, id: safeId },
        ownerId,
        true
      );
      await setDoc(docRef, createPayload);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isEdit ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteReportFromFirestore(reportId: string): Promise<void> {
  await ensureFreshTokenOnWrite();
  const safeId = sanitizeId(reportId);
  const path = `${REPORTS_COLLECTION}/${safeId}`;
  try {
    await deleteDoc(doc(db, REPORTS_COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterReportsToFirestore(
  ownerId: string
): Promise<number> {
  await ensureFreshTokenOnWrite();
  // Explicit user-triggered seed capped at 10 docs per quota guidelines
  const batch = writeBatch(db);
  const subset = SEED_REPORTS.slice(0, 10);
  for (const item of subset) {
    const safeId = sanitizeId(`${item.id}-${ownerId.slice(0, 6)}`);
    const docRef = doc(db, REPORTS_COLLECTION, safeId);
    const payload = normalizeReportPayload({ ...item, id: safeId }, ownerId, true);
    batch.set(docRef, payload);
  }
  try {
    await batch.commit();
    return subset.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, REPORTS_COLLECTION);
  }
}
