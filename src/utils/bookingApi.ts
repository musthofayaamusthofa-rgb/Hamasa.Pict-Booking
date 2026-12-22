/// <reference types="vite/client" />

export const GOOGLE_SHEETS_SCRIPT_URL = String(
  (typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_GOOGLE_SHEETS_SCRIPT_URL
    : '') || ''
).trim();

export function isLocalDevHostname(): boolean {
  if (typeof window === 'undefined') return false;
  const h = window.location.hostname || '';
  return (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h.startsWith('192.168.') ||
    h.startsWith('10.')
  );
}

/**
 * Mengembalikan endpoint booking aktif:
 * - Di produksi Vercel: memakai proxy terlindungi `/api/book` (rate-limit + validasi + anti-spam).
 * - Di dev lokal: langsung ke Google Apps Script Web App jika VITE_GOOGLE_SHEETS_SCRIPT_URL diisi, jika tidak tetap `/api/book`.
 */
export function getBookingApiUrl(): string {
  return isLocalDevHostname() && GOOGLE_SHEETS_SCRIPT_URL ? GOOGLE_SHEETS_SCRIPT_URL : '/api/book';
}

function buildDirectGasInit(init?: RequestInit): RequestInit | undefined {
  if (!init) return init;
  if (!init.method || init.method.toUpperCase() === 'GET') return init;
  // Google Apps Script membutuhkan text/plain agar tidak terkena blokir CORS preflight OPTIONS
  const nextHeaders = new Headers(init.headers || {});
  nextHeaders.set('Content-Type', 'text/plain;charset=utf-8');
  return { ...init, headers: nextHeaders };
}

function buildProxyInit(init?: RequestInit): RequestInit | undefined {
  if (!init) return init;
  if (!init.method || init.method.toUpperCase() === 'GET') return init;
  // Same-origin Vercel /api/book paling stabil menggunakan application/json native parser
  const nextHeaders = new Headers(init.headers || {});
  nextHeaders.set('Content-Type', 'application/json');
  return { ...init, headers: nextHeaders };
}

/**
 * Helper fetch dengan failover otomatis anti-gagal:
 * 1. Mencoba melalui `/api/book` (rate-limit + micro-cache + anti-spam).
 * 2. Jika `/api/book` mengalami gangguan dan VITE_GOOGLE_SHEETS_SCRIPT_URL dikonfigurasi,
 *    otomatis failover langsung ke GOOGLE_SHEETS_SCRIPT_URL.
 */
export async function fetchBookingApi(
  queryOrPath: string,
  init?: RequestInit
): Promise<Response> {
  const primaryBase = getBookingApiUrl();
  const suffix = queryOrPath ? (queryOrPath.startsWith('?') ? queryOrPath : `?${queryOrPath}`) : '';
  const directInit = buildDirectGasInit(init);

  if (GOOGLE_SHEETS_SCRIPT_URL && primaryBase === GOOGLE_SHEETS_SCRIPT_URL) {
    return fetch(`${GOOGLE_SHEETS_SCRIPT_URL}${suffix}`, directInit);
  }

  try {
    const res = await fetch(`${primaryBase}${suffix}`, buildProxyInit(init));
    // Hormati 400 (Validasi bisnis server-side seperti QRIS DP<=500K / input), 429 (Rate Limit), dan 503 (Belum dikonfigurasi);
    // hanya failover langsung ke Apps Script jika URL direct tersedia dan proxy mengalami gangguan.
    if (GOOGLE_SHEETS_SCRIPT_URL && !res.ok && res.status !== 400 && res.status !== 429 && res.status !== 503) {
      return fetch(`${GOOGLE_SHEETS_SCRIPT_URL}${suffix}`, directInit);
    }
    return res;
  } catch (err: any) {
    if (err && err.name === 'AbortError') {
      throw err;
    }
    if (GOOGLE_SHEETS_SCRIPT_URL) {
      return fetch(`${GOOGLE_SHEETS_SCRIPT_URL}${suffix}`, directInit);
    }
    throw err;
  }
}

/**
 * Tanggal hari ini dalam zona waktu WIB (Asia/Jakarta), format YYYY-MM-DD.
 * Mencegah bug mundur 1 hari pada pukul 00:00 - 06:59 WIB akibat UTC toISOString().
 */
export function getTodayJakartaYmd(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch { }
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
