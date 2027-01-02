import firebaseConfig from '../../firebase-applet-config.json';
import { ADMIN_EMAILS } from '../firebase';
import { SEED_REPORTS } from '../data/seedReports';
import { MaintenanceReport, UserSession } from '../types/report';

const PROXY_SESSION_STORAGE_KEY = 'sfpg2_proxy_session_v1';
const PROJECT_ID = firebaseConfig.projectId;
const DATABASE_ID = firebaseConfig.firestoreDatabaseId;
const API_KEY = firebaseConfig.apiKey;
const DOC_PATH_PREFIX = `projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`;
const REPORTS_LIMIT = 200;

export interface ProxyAuthSession {
  uid: string;
  email: string;
  fullName: string;
  emailVerified: boolean;
  idToken: string;
  refreshToken: string;
  expiresAt: number; // epoch ms
}

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

type FirestoreDoc = {
  name?: string;
  fields?: Record<string, FirestoreValue>;
};

let proxyAvailableCache: boolean | null = null;

export async function isProxyAvailable(): Promise<boolean> {
  if (proxyAvailableCache !== null) return proxyAvailableCache;
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    if (!res.ok) {
      proxyAvailableCache = false;
      return false;
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      proxyAvailableCache = false;
      return false;
    }
    const json = (await res.json()) as { ok?: boolean; proxy?: string };
    proxyAvailableCache = Boolean(json.ok && json.proxy === 'cloudflare-pages');
    return proxyAvailableCache;
  } catch {
    proxyAvailableCache = false;
    return false;
  }
}

export function loadProxySession(): ProxyAuthSession | null {
  try {
    const raw = window.localStorage.getItem(PROXY_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ProxyAuthSession>;
    if (!parsed.uid || !parsed.idToken || !parsed.refreshToken) return null;
    return {
      uid: parsed.uid,
      email: parsed.email ?? '',
      fullName: parsed.fullName ?? (parsed.email ? parsed.email.split('@')[0] : 'Operator SF PG2'),
      emailVerified: Boolean(parsed.emailVerified),
      idToken: parsed.idToken,
      refreshToken: parsed.refreshToken,
      expiresAt: typeof parsed.expiresAt === 'number' ? parsed.expiresAt : 0,
    };
  } catch {
    return null;
  }
}

export function saveProxySession(session: ProxyAuthSession | null): void {
  try {
    if (!session) {
      window.localStorage.removeItem(PROXY_SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(PROXY_SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function buildUserSessionFromProxy(session: ProxyAuthSession): UserSession {
  const admin =
    session.emailVerified &&
    ADMIN_EMAILS.includes(session.email.trim().toLowerCase());
  return {
    uid: session.uid,
    email: session.email,
    emailVerified: session.emailVerified,
    provider: 'password',
    username: session.email || session.uid.slice(0, 8),
    fullName: session.fullName || (session.email ? session.email.split('@')[0] : 'Operator SF PG2'),
    role: admin ? 'Admin' : 'Foreman',
    seksi: 'Smart Farm · Plantation Group 2',
    loggedInAt: new Date().toISOString(),
  };
}

function mapAuthRestError(message: string): string {
  const code = message.split(':')[0].trim().toUpperCase();
  switch (code) {
    case 'INVALID_LOGIN_CREDENTIALS':
    case 'INVALID_PASSWORD':
    case 'EMAIL_NOT_FOUND':
      return 'Alamat email atau kata sandi tidak sesuai. Silakan periksa kembali.';
    case 'INVALID_EMAIL':
      return 'Format alamat email tidak valid.';
    case 'EMAIL_EXISTS':
      return 'Alamat email ini sudah terdaftar. Silakan pindah ke tab Masuk Akun.';
    case 'WEAK_PASSWORD':
      return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter.';
    case 'OPERATION_NOT_ALLOWED':
      return 'Login Email/Password belum diaktifkan. Buka Firebase Console → Authentication → Sign-in method → Email/Password, aktifkan (Enable), lalu Save.';
    case 'TOO_MANY_ATTEMPTS_TRY_LATER':
      return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba kembali.';
    default:
      return `Gagal autentikasi (${code || 'NETWORK_ERROR'}). Silakan coba lagi.`;
  }
}

async function callAuthRest(
  action: string,
  payload: Record<string, unknown>,
  formEncoded = false
): Promise<Record<string, unknown>> {
  const res = await fetch(`/api/auth-rest/${action}?key=${encodeURIComponent(API_KEY)}`, {
    method: 'POST',
    headers: {
      'Content-Type': formEncoded
        ? 'application/x-www-form-urlencoded'
        : 'application/json',
    },
    body: formEncoded
      ? new URLSearchParams(
          Object.entries(payload).map(([k, v]) => [k, String(v)])
        ).toString()
      : JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: { message?: string };
    [key: string]: unknown;
  };
  if (!res.ok) {
    throw new Error(mapAuthRestError(data.error?.message || `HTTP_${res.status}`));
  }
  return data;
}

export async function proxySignInWithEmail(
  email: string,
  password: string
): Promise<ProxyAuthSession> {
  const data = await callAuthRest('signInWithPassword', {
    email,
    password,
    returnSecureToken: true,
  });
  const uid = String(data.localId ?? '');
  const idToken = String(data.idToken ?? '');
  const refreshToken = String(data.refreshToken ?? '');
  const expiresInSec = Number(data.expiresIn ?? 3600);
  const resolvedEmail = String(data.email ?? email);
  let emailVerified = false;
  let fullName = String(data.displayName ?? '') || resolvedEmail.split('@')[0];

  try {
    const lookup = await callAuthRest('lookup', { idToken });
    const users = lookup.users as Array<{ emailVerified?: boolean; displayName?: string }> | undefined;
    if (users && users[0]) {
      emailVerified = Boolean(users[0].emailVerified);
      if (users[0].displayName) fullName = users[0].displayName;
    }
  } catch {
    // Non-fatal
  }

  const session: ProxyAuthSession = {
    uid,
    email: resolvedEmail,
    fullName,
    emailVerified,
    idToken,
    refreshToken,
    expiresAt: Date.now() + expiresInSec * 1000,
  };
  saveProxySession(session);
  return session;
}

export async function proxyRegisterWithEmail(
  fullName: string,
  email: string,
  password: string
): Promise<ProxyAuthSession> {
  const data = await callAuthRest('signUp', {
    email,
    password,
    returnSecureToken: true,
  });
  const uid = String(data.localId ?? '');
  let idToken = String(data.idToken ?? '');
  let refreshToken = String(data.refreshToken ?? '');
  let expiresInSec = Number(data.expiresIn ?? 3600);

  try {
    const updated = await callAuthRest('update', {
      idToken,
      displayName: fullName,
      returnSecureToken: true,
    });
    if (updated.idToken) idToken = String(updated.idToken);
    if (updated.refreshToken) refreshToken = String(updated.refreshToken);
    if (updated.expiresIn) expiresInSec = Number(updated.expiresIn);
  } catch {
    // Non-fatal
  }

  const session: ProxyAuthSession = {
    uid,
    email: String(data.email ?? email),
    fullName,
    emailVerified: false,
    idToken,
    refreshToken,
    expiresAt: Date.now() + expiresInSec * 1000,
  };
  saveProxySession(session);
  return session;
}

export async function proxySendPasswordReset(email: string): Promise<void> {
  await callAuthRest('sendOobCode', {
    requestType: 'PASSWORD_RESET',
    email,
  });
}

export async function ensureFreshProxyToken(
  session: ProxyAuthSession
): Promise<ProxyAuthSession> {
  if (session.expiresAt > Date.now() + 60_000) {
    return session;
  }
  const data = await callAuthRest(
    'token',
    { grant_type: 'refresh_token', refresh_token: session.refreshToken },
    true
  );
  const refreshed: ProxyAuthSession = {
    ...session,
    idToken: String(data.id_token ?? session.idToken),
    refreshToken: String(data.refresh_token ?? session.refreshToken),
    expiresAt: Date.now() + Number(data.expires_in ?? 3600) * 1000,
  };
  saveProxySession(refreshed);
  return refreshed;
}

function toFirestoreValue(val: unknown): FirestoreValue {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return { integerValue: '0' };
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((item) => toFirestoreValue(item)) } };
  }
  if (typeof val === 'object') {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreValue(fv: FirestoreValue | undefined): unknown {
  if (!fv) return undefined;
  if ('stringValue' in fv) return fv.stringValue;
  if ('integerValue' in fv) return Number(fv.integerValue);
  if ('doubleValue' in fv) return Number(fv.doubleValue);
  if ('booleanValue' in fv) return fv.booleanValue;
  if ('nullValue' in fv) return null;
  if ('timestampValue' in fv) return fv.timestampValue;
  if ('arrayValue' in fv) return (fv.arrayValue.values ?? []).map(fromFirestoreValue);
  if ('mapValue' in fv) {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fv.mapValue.fields ?? {})) {
      obj[k] = fromFirestoreValue(v);
    }
    return obj;
  }
  return undefined;
}

function docToObject(docObj: FirestoreDoc): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(docObj.fields ?? {})) {
    result[k] = fromFirestoreValue(v);
  }
  if (docObj.name) {
    const segments = docObj.name.split('/');
    result.id = segments[segments.length - 1];
  }
  return result;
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

function buildReportFields(
  report: MaintenanceReport,
  ownerId: string,
  includeImmutable: boolean
): Record<string, FirestoreValue> {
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

  const plain: Record<string, unknown> = {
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
  };

  if (includeImmutable) {
    plain.id = safeId;
    plain.ownerId = ownerId;
    plain.createdAt = clampStr(report.createdAt || new Date().toISOString(), 64);
  }

  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(plain)) {
    fields[k] = toFirestoreValue(v);
  }
  return fields;
}

export async function proxyEnsureUserProfile(
  session: ProxyAuthSession
): Promise<{ session: ProxyAuthSession; user: UserSession }> {
  const fresh = await ensureFreshProxyToken(session);
  const userSession = buildUserSessionFromProxy(fresh);
  const headers = {
    Authorization: `Bearer ${fresh.idToken}`,
    'Content-Type': 'application/json',
  };

  const getRes = await fetch(`/api/firestore/users/${encodeURIComponent(fresh.uid)}`, {
    method: 'GET',
    headers,
  });

  if (getRes.ok) {
    const docJson = (await getRes.json()) as FirestoreDoc;
    const obj = docToObject(docJson);
    if (typeof obj.fullName === 'string' && obj.fullName.trim()) {
      userSession.fullName = obj.fullName;
      fresh.fullName = obj.fullName;
    }
    if (typeof obj.seksi === 'string' && obj.seksi.trim()) {
      userSession.seksi = obj.seksi;
    }
    saveProxySession(fresh);
    return { session: fresh, user: userSession };
  }

  if (getRes.status === 404) {
    const commitRes = await fetch('/api/firestore/:commit', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        writes: [
          {
            update: {
              name: `${DOC_PATH_PREFIX}/users/${fresh.uid}`,
              fields: {
                uid: { stringValue: fresh.uid },
                email: { stringValue: clampStr(fresh.email, 254) },
                fullName: { stringValue: clampStr(userSession.fullName, 120) },
                role: { stringValue: 'Foreman' },
                seksi: { stringValue: clampStr(userSession.seksi, 120) },
                provider: { stringValue: 'password' },
              },
            },
            updateTransforms: [
              { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
              { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
            ],
            currentDocument: { exists: false },
          },
        ],
      }),
    });
    if (!commitRes.ok) {
      const errText = await commitRes.text();
      throw new Error(`HTTP ${commitRes.status}: ${errText}`);
    }
  }

  return { session: fresh, user: userSession };
}

export async function proxyListReports(
  session: ProxyAuthSession
): Promise<{ session: ProxyAuthSession; reports: MaintenanceReport[] }> {
  const fresh = await ensureFreshProxyToken(session);
  const admin =
    fresh.emailVerified &&
    ADMIN_EMAILS.includes(fresh.email.trim().toLowerCase());

  const structuredQuery: Record<string, unknown> = {
    from: [{ collectionId: 'reports' }],
    limit: REPORTS_LIMIT,
  };
  if (!admin) {
    structuredQuery.where = {
      fieldFilter: {
        field: { fieldPath: 'ownerId' },
        op: 'EQUAL',
        value: { stringValue: fresh.uid },
      },
    };
  }

  const res = await fetch('/api/firestore/:runQuery', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${fresh.idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ structuredQuery }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`HTTP ${res.status}: ${errText}`);
  }

  const rows = (await res.json()) as Array<{ document?: FirestoreDoc }>;
  const reports: MaintenanceReport[] = rows
    .filter((entry): entry is { document: FirestoreDoc } => Boolean(entry.document))
    .map((entry) => docToObject(entry.document) as unknown as MaintenanceReport);

  reports.sort(
    (a, b) =>
      (b.tanggal || '').localeCompare(a.tanggal || '') ||
      (b.createdAt || '').localeCompare(a.createdAt || '')
  );

  return { session: fresh, reports };
}

export async function proxySaveReport(
  session: ProxyAuthSession,
  report: MaintenanceReport,
  isEdit: boolean
): Promise<ProxyAuthSession> {
  const fresh = await ensureFreshProxyToken(session);
  const safeId = sanitizeId(report.id);
  const ownerId = isEdit ? report.ownerId || fresh.uid : fresh.uid;
  const fields = buildReportFields({ ...report, id: safeId }, ownerId, !isEdit);

  const write: Record<string, unknown> = {
    update: {
      name: `${DOC_PATH_PREFIX}/reports/${safeId}`,
      fields,
    },
    updateTransforms: isEdit
      ? [{ fieldPath: 'updatedAtServer', setToServerValue: 'REQUEST_TIME' }]
      : [
          { fieldPath: 'createdAtServer', setToServerValue: 'REQUEST_TIME' },
          { fieldPath: 'updatedAtServer', setToServerValue: 'REQUEST_TIME' },
        ],
  };

  if (isEdit) {
    write.updateMask = { fieldPaths: Object.keys(fields) };
  }

  const res = await fetch('/api/firestore/:commit', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${fresh.idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ writes: [write] }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`HTTP ${res.status}: ${errText}`);
  }

  return fresh;
}

export async function proxyDeleteReport(
  session: ProxyAuthSession,
  reportId: string
): Promise<ProxyAuthSession> {
  const fresh = await ensureFreshProxyToken(session);
  const safeId = sanitizeId(reportId);
  const res = await fetch(`/api/firestore/reports/${encodeURIComponent(safeId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${fresh.idToken}`,
    },
  });
  if (!res.ok && res.status !== 404) {
    const errText = await res.text();
    throw new Error(`HTTP ${res.status}: ${errText}`);
  }
  return fresh;
}

export async function proxySeedStarterReports(
  session: ProxyAuthSession
): Promise<{ session: ProxyAuthSession; count: number }> {
  const fresh = await ensureFreshProxyToken(session);
  const subset = SEED_REPORTS.slice(0, 10);
  const writes = subset.map((item) => {
    const safeId = sanitizeId(`${item.id}-${fresh.uid.slice(0, 6)}`);
    const fields = buildReportFields({ ...item, id: safeId }, fresh.uid, true);
    return {
      update: {
        name: `${DOC_PATH_PREFIX}/reports/${safeId}`,
        fields,
      },
      updateTransforms: [
        { fieldPath: 'createdAtServer', setToServerValue: 'REQUEST_TIME' },
        { fieldPath: 'updatedAtServer', setToServerValue: 'REQUEST_TIME' },
      ],
    };
  });

  const res = await fetch('/api/firestore/:commit', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${fresh.idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ writes }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`HTTP ${res.status}: ${errText}`);
  }

  return { session: fresh, count: subset.length };
}
