import { applyCors, isAllowedOrigin } from './_auth.js';

const DEFAULT_GOOGLE_SHEETS_SCRIPT_URL = '';

const ALLOWED_ACTIONS = new Set(['check_slots', 'book_slot', 'upload_proof', 'extra_booking']);
const MAX_BODY_BYTES = 2.5 * 1024 * 1024; // 2.5 MB max (covers base64 proof image)
const QRIS_MAX_AMOUNT_IDR = 500000;

/**
 * Validasi ketat aturan QRIS di sisi server (anti-bypass DevTools/request manipulation):
 * 1. QRIS hanya diperbolehkan untuk pembayaran DP (bukan Lunas / Full).
 * 2. Nominal pembayaran QRIS maksimal Rp 500.000 (dan harus > 0).
 */
export function validateServerQrisPaymentRules(payload, action) {
  if (!payload || (action !== 'book_slot' && action !== 'extra_booking')) {
    return { valid: true };
  }

  const methodCode = String(payload.payment_method_code || '').trim().toLowerCase();
  const methodText = String(payload.paymentMethod || payload.metodePembayaran || '').trim().toLowerCase();
  const isQris = methodCode === 'qris' || methodText.includes('qris');
  if (!isQris) {
    return { valid: true };
  }

  const optCode = String(payload.payment_option || '').trim().toLowerCase();
  const optText = String(payload.opsiPembayaran || payload.paymentMethod || '').trim().toLowerCase();
  const isExplicitFull =
    optCode === 'full' ||
    optCode === 'lunas' ||
    /\b(full|lunas)\b/.test(optText);
  const isExplicitDp =
    optCode === 'dp' ||
    /\bdp\b/.test(optText);

  if (isExplicitFull || !isExplicitDp) {
    return {
      valid: false,
      code: 'QRIS_DP_ONLY',
      message: 'Pembayaran QRIS hanya berlaku untuk opsi DP (maksimal Rp 500.000). Untuk pembayaran Lunas, silakan gunakan Transfer BCA.'
    };
  }

  const paidAmountNum = Number(payload.paid_amount);
  const dpNum = Number(payload.dp);
  const totalBiayaNum = Number(payload.totalBiaya);
  const effectiveAmounts = [];

  if (Number.isFinite(paidAmountNum) && paidAmountNum > 0) {
    effectiveAmounts.push(Math.round(paidAmountNum));
  }
  if (action === 'book_slot' && Number.isFinite(dpNum) && dpNum > 0) {
    effectiveAmounts.push(Math.round(dpNum));
  }
  if (action === 'extra_booking' && effectiveAmounts.length === 0 && Number.isFinite(totalBiayaNum) && totalBiayaNum > 0) {
    effectiveAmounts.push(Math.round(totalBiayaNum / 2));
  }

  if (effectiveAmounts.length === 0) {
    return {
      valid: false,
      code: 'QRIS_INVALID_AMOUNT',
      message: 'Nominal pembayaran DP QRIS tidak valid.'
    };
  }

  const maxReportedAmount = Math.max(...effectiveAmounts);
  if (maxReportedAmount > QRIS_MAX_AMOUNT_IDR) {
    return {
      valid: false,
      code: 'QRIS_LIMIT_EXCEEDED',
      message: `Nominal DP QRIS (Rp ${maxReportedAmount.toLocaleString('id-ID')}) melebihi batas maksimal Rp 500.000. Silakan gunakan Transfer BCA.`
    };
  }

  return { valid: true };
}

// In-memory sliding-window rate limiter + check_slots micro-cache & coalescing per serverless instance
const rateStore = new Map();
const slotCacheStore = new Map();
const inFlightSlotChecks = new Map();
const SLOT_MICRO_CACHE_TTL_MS = 2000; // 2s micro-cache protects 30-concurrent Apps Script limit during promo spikes
let lastPruneAt = 0;

const RATE_LIMITS = {
  check_slots: { max: 120, windowMs: 60 * 1000 },
  book_slot: { max: 35, windowMs: 5 * 60 * 1000 },
  extra_booking: { max: 35, windowMs: 5 * 60 * 1000 },
  upload_proof: { max: 50, windowMs: 5 * 60 * 1000 }
};

function getClientIp(req) {
  const fwd = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || String(req.headers?.['x-real-ip'] || req.socket?.remoteAddress || 'unknown').trim();
}

function checkRateLimit(ip, action) {
  const rule = RATE_LIMITS[action] || RATE_LIMITS.book_slot;
  const now = Date.now();
  const key = `${action}:${ip}`;

  if (now - lastPruneAt > 60 * 1000) {
    lastPruneAt = now;
    for (const [k, timestamps] of rateStore.entries()) {
      const fresh = timestamps.filter((t) => now - t < 10 * 60 * 1000);
      if (fresh.length === 0) rateStore.delete(k);
      else rateStore.set(k, fresh);
    }
    for (const [ck, entry] of slotCacheStore.entries()) {
      if (now - entry.ts > 15000) slotCacheStore.delete(ck);
    }
  }

  const prev = (rateStore.get(key) || []).filter((t) => now - t < rule.windowMs);
  if (prev.length >= rule.max) {
    return { allowed: false, retryAfterSec: Math.ceil((rule.windowMs - (now - prev[0])) / 1000) };
  }
  prev.push(now);
  rateStore.set(key, prev);
  return { allowed: true, retryAfterSec: 0 };
}

async function parseIncomingBody(req) {
  let raw;
  try {
    raw = req.body;
  } catch {
    raw = undefined;
  }
  if (raw === undefined || raw === null) {
    const chunks = [];
    let total = 0;
    try {
      for await (const chunk of req) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
        total += buf.length;
        if (total > MAX_BODY_BYTES) return { __oversized: true };
        chunks.push(buf);
      }
      if (chunks.length > 0) {
        raw = Buffer.concat(chunks).toString('utf8');
      }
    } catch {}
  }
  if (!raw) return {};
  if (Buffer.isBuffer(raw)) {
    if (raw.length > MAX_BODY_BYTES) return { __oversized: true };
    raw = raw.toString('utf8');
  } else if (raw instanceof Uint8Array) {
    if (raw.byteLength > MAX_BODY_BYTES) return { __oversized: true };
    raw = Buffer.from(raw).toString('utf8');
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return {};
    if (Buffer.byteLength(trimmed, 'utf8') > MAX_BODY_BYTES) {
      return { __oversized: true };
    }
    try {
      return JSON.parse(trimmed);
    } catch {
      return {};
    }
  }
  if (typeof raw === 'object') return raw;
  return {};
}

async function verifyTurnstileIfConfigured(token, ip) {
  const secret = String(process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY || '').trim();
  if (!secret) return true; // Optional: aktif otomatis bila secret diset di Vercel
  if (!token) return false;
  try {
    const form = new URLSearchParams();
    form.set('secret', secret);
    form.set('response', String(token));
    if (ip && ip !== 'unknown') form.set('remoteip', ip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form
    });
    const d = await r.json().catch(() => ({}));
    return Boolean(d && d.success);
  } catch {
    return true; // Fail-open bila API Cloudflare gangguan agar klien asli tidak terblokir
  }
}

export default async function handler(req, res) {
  applyCors(req, res, 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).end();
  }

  const targetUrl = String(process.env.GOOGLE_SHEETS_SCRIPT_URL || DEFAULT_GOOGLE_SHEETS_SCRIPT_URL).trim();
  const proxySecret = String(process.env.BOOKING_PROXY_SECRET || '').trim();
  const ip = getClientIp(req);

  if (!targetUrl) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({
      status: 'ERROR',
      code: 'GOOGLE_SCRIPT_NOT_CONFIGURED',
      message: 'Endpoint Google Apps Script belum dikonfigurasi pada environment variable GOOGLE_SHEETS_SCRIPT_URL.'
    });
  }

  try {
    // 1. GET: check_slots (dengan Vercel Edge micro-cache 2s + in-flight coalescing untuk menahan lonjakan ratusan user/detik)
    if (req.method === 'GET') {
      const action = String(req.query?.action || '').trim();
      if (action !== 'check_slots') {
        res.setHeader('Cache-Control', 'no-store');
        return res.status(400).json({ status: 'ERROR', code: 'INVALID_ACTION', message: 'Action GET tidak diizinkan.' });
      }

      const limit = checkRateLimit(ip, 'check_slots');
      if (!limit.allowed) {
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Retry-After', String(limit.retryAfterSec));
        return res.status(429).json({
          status: 'ERROR',
          code: 'RATE_LIMITED',
          message: 'Terlalu banyak permintaan pengecekan jadwal. Coba lagi sebentar lagi.'
        });
      }

      const qs = new URLSearchParams();
      for (const field of ['action', 'date', 'studio_type', 'branch']) {
        if (req.query?.[field] !== undefined) {
          qs.set(field, String(req.query[field]).slice(0, 64));
        }
      }
      // Single-vendor Freelance Hamasa.Pict backend normalization
      qs.set('branch', 'cabang-1');
      const cacheKey = qs.toString();
      const bypassMicroCache = req.query?.nocache === '1' || req.query?.fresh === '1';

      if (!bypassMicroCache) {
        const cached = slotCacheStore.get(cacheKey);
        if (cached && Date.now() - cached.ts < SLOT_MICRO_CACHE_TTL_MS) {
          res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=2, stale-while-revalidate=3');
          return res.status(200).json(cached.data);
        }
      }

      let sharedPromise = !bypassMicroCache ? inFlightSlotChecks.get(cacheKey) : null;
      if (!sharedPromise) {
        const upstreamQs = new URLSearchParams(qs);
        if (proxySecret) upstreamQs.set('proxy_secret', proxySecret);
        sharedPromise = (async () => {
          const upstream = await fetch(`${targetUrl}?${upstreamQs.toString()}`, {
            method: 'GET',
            redirect: 'follow',
            cache: 'no-store'
          });
          const text = await upstream.text();
          return { status: upstream.ok ? 200 : upstream.status, parsed: JSON.parse(text) };
        })();
        if (!bypassMicroCache) {
          inFlightSlotChecks.set(cacheKey, sharedPromise);
        }
      }

      try {
        const result = await sharedPromise;
        if (result.status === 200 && result.parsed && result.parsed.status !== 'ERROR') {
          slotCacheStore.set(cacheKey, { ts: Date.now(), data: result.parsed });
          res.setHeader(
            'Cache-Control',
            bypassMicroCache ? 'no-store' : 'public, max-age=0, s-maxage=2, stale-while-revalidate=3'
          );
        } else {
          res.setHeader('Cache-Control', 'no-store');
        }
        return res.status(result.status).json(result.parsed);
      } catch {
        res.setHeader('Cache-Control', 'no-store');
        return res.status(502).json({ status: 'ERROR', message: 'Respons server jadwal tidak valid.' });
      } finally {
        inFlightSlotChecks.delete(cacheKey);
      }
    }

    // 2. POST: book_slot, upload_proof, extra_booking
    if (req.method === 'POST') {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

      if (!isAllowedOrigin(req)) {
        return res.status(403).json({ status: 'ERROR', code: 'FORBIDDEN_ORIGIN', message: 'Origin permintaan tidak diizinkan.' });
      }

      const payload = await parseIncomingBody(req);
      if (payload.__oversized) {
        return res.status(413).json({ status: 'ERROR', code: 'PAYLOAD_TOO_LARGE', message: 'Ukuran data terlalu besar.' });
      }

      // Honeypot anti-bot check
      if (payload._hp || payload.website_url) {
        return res.status(400).json({ status: 'ERROR', code: 'SPAM_REJECTED', message: 'Permintaan tidak valid.' });
      }

      const action = String(payload.action || (String(payload.jenisPesanan || '').includes('EXTRA') ? 'extra_booking' : '')).trim();
      if (!ALLOWED_ACTIONS.has(action)) {
        return res.status(400).json({ status: 'ERROR', code: 'INVALID_ACTION', message: 'Action booking tidak valid.' });
      }

      const limit = checkRateLimit(ip, action);
      if (!limit.allowed) {
        res.setHeader('Retry-After', String(limit.retryAfterSec));
        return res.status(429).json({
          status: 'ERROR',
          code: 'RATE_LIMITED',
          message: 'Terlalu banyak percobaan reservasi dari jaringan Anda. Mohon tunggu beberapa menit.'
        });
      }

      if (action === 'book_slot' || action === 'extra_booking') {
        const turnstileOk = await verifyTurnstileIfConfigured(payload.cf_turnstile_token, ip);
        if (!turnstileOk) {
          return res.status(403).json({
            status: 'ERROR',
            code: 'CAPTCHA_FAILED',
            message: 'Verifikasi anti-spam gagal. Silakan muat ulang halaman dan coba lagi.'
          });
        }
      }

      // Validasi struktur dasar sebelum memanggil Google Apps Script (jangan tolak nomor telepon pendek saat testing admin)
      if (action === 'book_slot' || action === 'extra_booking') {
        const qrisCheck = validateServerQrisPaymentRules(payload, action);
        if (!qrisCheck.valid) {
          return res.status(400).json({
            status: 'ERROR',
            code: qrisCheck.code || 'QRIS_RULE_VIOLATION',
            message: qrisCheck.message
          });
        }
      }

      if (action === 'book_slot') {
        const dateStr = String(payload.date || '').trim();
        if (!payload.booking_id || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || (!payload.time && !payload.outdoor_time)) {
          return res.status(400).json({
            status: 'ERROR',
            code: 'INVALID_BOOKING_INPUT',
            message: 'Booking ID, format tanggal (YYYY-MM-DD), dan jam wajib diisi.'
          });
        }
      } else if (action === 'extra_booking') {
        if (!payload.namaLengkap && !payload.whatsapp) {
          return res.status(400).json({
            status: 'ERROR',
            code: 'INVALID_EXTRA_INPUT',
            message: 'Nama lengkap dan nomor WhatsApp aktif wajib diisi.'
          });
        }
      } else if (action === 'upload_proof') {
        if (!payload.booking_id || !payload.image_base64 || String(payload.image_base64).length < 50) {
          return res.status(400).json({
            status: 'ERROR',
            code: 'INVALID_PROOF_INPUT',
            message: 'Booking ID dan bukti pembayaran wajib disertakan.'
          });
        }
      }

      const normalizedPayload = {
        ...payload,
        branch: 'cabang-1',
        vendor: 'Hamasa.Pict',
        cabang: 'Hamasa.Pict'
      };
      const forwardPayload = proxySecret ? { ...normalizedPayload, proxy_secret: proxySecret } : normalizedPayload;
      const upstream = await fetch(targetUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(forwardPayload)
      });

      const text = await upstream.text();
      try {
        const parsed = JSON.parse(text);
        // Jika booking berhasil dibuat, bersihkan micro-cache tanggal tersebut agar slot langsung ter-update
        if (action === 'book_slot' && parsed?.status === 'SUCCESS') {
          slotCacheStore.clear();
        }
        return res.status(upstream.ok ? 200 : upstream.status).json(parsed);
      } catch {
        return res.status(502).json({ status: 'ERROR', message: 'Respons server booking tidak valid.' });
      }
    }

    return res.status(405).json({ status: 'ERROR', message: 'Method not allowed' });
  } catch (err) {
    return res.status(502).json({
      status: 'ERROR',
      code: 'UPSTREAM_ERROR',
      message: err?.message || 'Gagal menghubungi server booking.'
    });
  }
}
