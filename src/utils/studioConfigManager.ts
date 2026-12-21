import { useState, useEffect } from 'react';
import bundledConfig from '../data/studioConfig.json';
import { StudioBranch } from '../types';
import {
  DEFAULT_ALVIERO_STATIC_QRIS,
  QRIS_DEFAULT_DP_ONLY,
  QRIS_DEFAULT_MAX_AMOUNT
} from './dynamicQris';

export interface PaymentConfig {
  bcaAccountNumber: string;
  bcaAccountName: string;
  bcaBankName: string;
  qrisImageUrl: string;
  qrisStaticPayload?: string;
  qrisMaxAmount?: number;
  qrisDpOnly?: boolean;
  bankName?: string;
  accountNumber?: string;
  accountHolder?: string;
  qrisFeePercent?: number;
  bcaEnabled?: boolean;
  qrisEnabled?: boolean;
  dpEnabled?: boolean;
  fullPaymentEnabled?: boolean;
}

const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  bcaAccountNumber: '0113324021',
  bcaAccountName: 'Muhammad Azzam Fakhri',
  bcaBankName: 'Bank Central Asia (BCA)',
  qrisImageUrl: '/images/qris-alviero.png',
  qrisStaticPayload: DEFAULT_ALVIERO_STATIC_QRIS,
  qrisMaxAmount: QRIS_DEFAULT_MAX_AMOUNT,
  qrisDpOnly: QRIS_DEFAULT_DP_ONLY,
  bankName: 'Bank Central Asia (BCA)',
  accountNumber: '0113324021',
  accountHolder: 'Muhammad Azzam Fakhri',
  qrisFeePercent: 1,
  bcaEnabled: true,
  qrisEnabled: true,
  dpEnabled: true,
  fullPaymentEnabled: true,
};

export function formatQrisFeePercent(percent?: number): string {
  const num = Number(percent);
  if (!Number.isFinite(num) || num <= 0) return '0';
  const rounded = Math.round(num * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

// In-memory active configuration
let currentConfig: any = (() => {
  if (typeof window !== 'undefined') {
    try {
      const activeSaved = localStorage.getItem('hamasapict_studio_config_active');
      if (activeSaved) {
        const parsed = JSON.parse(activeSaved);
        if (parsed && typeof parsed === 'object' && parsed.backgrounds) {
          return { ...bundledConfig, ...parsed };
        }
      }
      const draftSaved = localStorage.getItem('hamasapict_studio_config_draft');
      if (draftSaved) {
        const parsedDraft = JSON.parse(draftSaved);
        if (parsedDraft && typeof parsedDraft === 'object' && parsedDraft.backgrounds) {
          return { ...bundledConfig, ...parsedDraft };
        }
      }
    } catch (e) {
      console.warn('[ConfigManager] LocalStorage read error:', e);
    }
  }
  return bundledConfig;
})();

type ConfigListener = (config: any) => void;
const listeners = new Set<ConfigListener>();

function notifyListeners() {
  listeners.forEach((fn) => {
    try {
      fn(currentConfig);
    } catch (err) {
      console.error('[ConfigManager] Listener error:', err);
    }
  });
}

// Setup BroadcastChannel & Window Listeners in browser
let broadcastChannel: BroadcastChannel | null = null;
if (typeof window !== 'undefined') {
  try {
    if ('BroadcastChannel' in window) {
      broadcastChannel = new BroadcastChannel('hamasapict_config_sync');
      broadcastChannel.onmessage = (event) => {
        if (event.data && event.data.type === 'CONFIG_UPDATED' && event.data.config) {
          currentConfig = { ...bundledConfig, ...event.data.config };
          notifyListeners();
        }
      };
    }
  } catch (e) {
    console.warn('[ConfigManager] BroadcastChannel init error:', e);
  }

  // Cross-tab storage listener
  window.addEventListener('storage', (e) => {
    if (e.key === 'hamasapict_studio_config_active' || e.key === 'hamasapict_studio_config_draft') {
      try {
        if (e.newValue) {
          const parsed = JSON.parse(e.newValue);
          if (parsed && typeof parsed === 'object') {
            currentConfig = { ...bundledConfig, ...parsed };
            notifyListeners();
          }
        }
      } catch (err) {
        console.warn('[ConfigManager] Storage event parse error:', err);
      }
    }
  });

  // Background fetch dengan cooldown cerdas & dukungan Vercel Edge CDN cache
  // (Di localhost / parameter ?refresh= selalu no-store & instan; di publik cooldown 15 detik & anti-downgrade)
  const isLocalDevHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  const hasExplicitRefreshParam =
    typeof window !== 'undefined' &&
    /(?:\?|&)(?:refresh|fresh)=/i.test(window.location.search || '');
  const CONFIG_REFETCH_COOLDOWN_MS = isLocalDevHost ? 0 : 15 * 1000;
  let lastConfigFetchAt = 0;
  let configFetchInFlight = false;

  const buildClientConfigEtag = (stamp?: string): string => {
    const clean = String(stamp || '').trim();
    if (!clean || typeof btoa !== 'function') return '';
    try {
      const b64 = btoa(clean).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      return `W/"cfg-${b64}"`;
    } catch {
      return '';
    }
  };

  const fetchLatestConfig = async (force = false) => {
    const now = Date.now();
    if (configFetchInFlight) return;
    if (!force && CONFIG_REFETCH_COOLDOWN_MS > 0 && lastConfigFetchAt > 0 && now - lastConfigFetchAt < CONFIG_REFETCH_COOLDOWN_MS) {
      return;
    }

    configFetchInFlight = true;
    lastConfigFetchAt = now;

    try {
      let latest: any = null;
      const isAdminPath = typeof window !== 'undefined' && window.location.pathname.includes('/adminsalto');
      const bypassCache = isAdminPath || isLocalDevHost || hasExplicitRefreshParam;
      const clientEtag = !bypassCache ? buildClientConfigEtag(currentConfig?.lastUpdated) : '';

      // 1. Ambil dari /api/config (Edge CDN 5 detik + ETag 304 hemat 411KB untuk publik; instan no-store untuk admin/localhost/?refresh=)
      try {
        const apiUrl = bypassCache ? `/api/config?fresh=1&t=${now}` : '/api/config';
        const reqHeaders: Record<string, string> = bypassCache
          ? { 'x-admin-fresh': '1' }
          : clientEtag
            ? { 'If-None-Match': clientEtag }
            : {};
        const apiRes = await fetch(apiUrl, {
          cache: bypassCache ? 'no-store' : 'no-cache',
          headers: reqHeaders
        });
        if (apiRes.status === 304) {
          // Konfigurasi server identik dengan memori/bundle saat ini — hemat 411 KB!
          return;
        }
        if (apiRes.ok) {
          const apiData = await apiRes.json();
          if (apiData && apiData.data && apiData.data.backgrounds) {
            latest = apiData.data;
          }
        }
      } catch {
        // Abaikan jika offline / lokal dev biasa
      }

      // 2. Fallback ke static CDN /data/studioConfig.json
      if (!latest) {
        const res = await fetch(bypassCache ? `/data/studioConfig.json?t=${now}` : '/data/studioConfig.json', {
          cache: 'no-cache'
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.backgrounds) {
            latest = data;
          }
        }
      }

      if (latest && latest.backgrounds) {
        const currentUpdated = currentConfig?.lastUpdated ? new Date(currentConfig.lastUpdated).getTime() : 0;
        const newUpdated = latest.lastUpdated ? new Date(latest.lastUpdated).getTime() : 0;

        // Jangan pernah menimpa konfigurasi baru (misal baru dipublikasikan dari Dashboard) dengan respons CDN lama!
        // Di localhost selalu terima data terbaru dari disk; di publik terima jika >= timestamp saat ini.
        if (isLocalDevHost || !currentUpdated || !newUpdated || newUpdated >= currentUpdated) {
          currentConfig = { ...bundledConfig, ...latest };
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem('hamasapict_studio_config_active', JSON.stringify(currentConfig));
            } catch { }
          }
          notifyListeners();
        }
      }
    } catch {
      // Offline or network error - keep using currentConfig
    } finally {
      configFetchInFlight = false;
    }
  };

  // Jalankan sinkronisasi awal tanpa menghambat LCP (prioritaskan gambar utama & font di mobile publik)
  const scheduleInitialConfigCheck = () => {
    const isAdminPath = typeof window !== 'undefined' && window.location.pathname.includes('/adminsalto');
    if (isAdminPath || isLocalDevHost || hasExplicitRefreshParam) {
      void fetchLatestConfig(true);
      return;
    }
    if (typeof (window as any).requestIdleCallback === 'function') {
      (window as any).requestIdleCallback(() => void fetchLatestConfig(true), { timeout: 1500 });
    } else {
      setTimeout(() => void fetchLatestConfig(true), 800);
    }
  };

  if (document.readyState === 'complete') {
    scheduleInitialConfigCheck();
  } else {
    window.addEventListener('load', scheduleInitialConfigCheck);
  }
  window.addEventListener('focus', () => fetchLatestConfig(false));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      fetchLatestConfig(false);
    }
  });
}

/**
 * Fallback otomatis ke proxy aman Vercel (`/api/image?path=...`) jika foto baru yang diunggah
 * via Cloud Dashboard belum selesai ter-build di static Vercel (~30-60 detik setelah upload).
 * Mendukung penuh repositori GitHub Private melalui server-side GITHUB_TOKEN.
 * Mengembalikan true jika fallback sedang dicoba (agar handler onError tidak menyembunyikan gambar).
 */
export function tryGitHubRawImageFallback(
  imgEl: HTMLImageElement | null | undefined,
  originalSrc?: string
): boolean {
  if (!imgEl || imgEl.dataset.ghFallbackTried === '1') return false;
  const candidate = String(originalSrc || imgEl.getAttribute('src') || '').trim();
  if (!candidate.startsWith('/images/')) return false;
  imgEl.dataset.ghFallbackTried = '1';
  imgEl.src = `/api/image?path=${encodeURIComponent(candidate)}`;
  return true;
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  // Capture-phase fallback global: menangkap semua <img src="/images/..."> yang 404 sementara saat Vercel rebuild
  document.addEventListener(
    'error',
    (evt) => {
      const target = evt.target as HTMLImageElement | null;
      if (!target || target.tagName !== 'IMG') return;
      if (tryGitHubRawImageFallback(target)) {
        evt.stopImmediatePropagation();
      }
    },
    true
  );
}

/**
 * Mendapatkan konfigurasi studio aktif saat ini secara sinkron.
 */
export function getStudioConfig(): any {
  return currentConfig;
}

/**
 * Memperbarui konfigurasi studio secara reaktif, menyimpannya ke localStorage,
 * dan menyebarkannya (broadcast) ke seluruh tab yang sedang terbuka.
 */
export function updateActiveConfig(newConfig: any) {
  if (!newConfig || typeof newConfig !== 'object') return;
  currentConfig = { ...bundledConfig, ...newConfig };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('hamasapict_studio_config_active', JSON.stringify(currentConfig));
      localStorage.setItem('hamasapict_studio_config_draft', JSON.stringify(currentConfig));
      if (broadcastChannel) {
        broadcastChannel.postMessage({ type: 'CONFIG_UPDATED', config: currentConfig });
      }
    } catch (e) {
      console.warn('[ConfigManager] LocalStorage write error:', e);
    }
  }

  notifyListeners();
}

/**
 * Berlangganan perubahan konfigurasi studio secara real-time.
 */
export function subscribeStudioConfig(listener: ConfigListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * React Hook untuk menggunakan studio config yang selalu reaktif dan otomatis re-render.
 */
export function useStudioConfig(): any {
  const [cfg, setCfg] = useState(currentConfig);

  useEffect(() => {
    const unsubscribe = subscribeStudioConfig((updated) => {
      setCfg({ ...updated });
    });
    return unsubscribe;
  }, []);

  return cfg;
}

/**
 * Mengambil payment config aktif
 */
export function getPaymentConfig(cfg?: any): PaymentConfig {
  const activeCfg = cfg || currentConfig;
  const p = activeCfg?.paymentConfig || {};
  const rawBcaEnabled = p.bcaEnabled !== false;
  const rawQrisEnabled = p.qrisEnabled !== false;
  // Pengaman anti-deadlock: minimal 1 metode pembayaran harus tetap aktif
  const safeQrisEnabled = !rawBcaEnabled && !rawQrisEnabled ? true : rawQrisEnabled;
  const safeBcaEnabled = rawBcaEnabled;

  const rawDpEnabled = p.dpEnabled !== false;
  const rawFullEnabled = p.fullPaymentEnabled !== false;
  // Pengaman anti-deadlock: minimal 1 skema pembayaran (DP atau Lunas) harus tetap aktif
  const safeDpEnabled = !rawDpEnabled && !rawFullEnabled ? true : rawDpEnabled;
  const safeFullEnabled = rawFullEnabled;

  const rawQrisFee =
    typeof p.qrisFeePercent === 'number' && Number.isFinite(p.qrisFeePercent)
      ? p.qrisFeePercent
      : (typeof p.qris?.feePercent === 'number' && Number.isFinite(p.qris.feePercent)
        ? p.qris.feePercent
        : (DEFAULT_PAYMENT_CONFIG.qrisFeePercent ?? 1));
  const safeQrisFeePercent = Math.min(100, Math.max(0, Math.round(Number(rawQrisFee) * 100) / 100));

  const rawQrisMaxAmount = Number(p.qrisMaxAmount ?? p.qris?.maxAmount ?? DEFAULT_PAYMENT_CONFIG.qrisMaxAmount ?? 500000);
  const safeQrisMaxAmount = Number.isFinite(rawQrisMaxAmount) && rawQrisMaxAmount > 0 ? Math.round(rawQrisMaxAmount) : 500000;
  const safeQrisDpOnly = p.qrisDpOnly !== undefined ? Boolean(p.qrisDpOnly) : (p.qris?.dpOnly !== undefined ? Boolean(p.qris.dpOnly) : true);
  const safeQrisStaticPayload = String(p.qrisStaticPayload || p.qris?.staticPayload || DEFAULT_PAYMENT_CONFIG.qrisStaticPayload || '').trim();

  return {
    ...DEFAULT_PAYMENT_CONFIG,
    ...p,
    bankName: p.bankName || p.bcaBankName || DEFAULT_PAYMENT_CONFIG.bcaBankName,
    accountNumber: p.accountNumber || p.bcaAccountNumber || DEFAULT_PAYMENT_CONFIG.bcaAccountNumber,
    accountHolder: p.accountHolder || p.bcaAccountName || DEFAULT_PAYMENT_CONFIG.bcaAccountName,
    qrisFeePercent: safeQrisFeePercent,
    qrisStaticPayload: safeQrisStaticPayload,
    qrisMaxAmount: safeQrisMaxAmount,
    qrisDpOnly: safeQrisDpOnly,
    bcaEnabled: safeBcaEnabled,
    qrisEnabled: safeQrisEnabled,
    dpEnabled: safeDpEnabled,
    fullPaymentEnabled: safeFullEnabled,
  };
}

/**
 * Mengambil fasilitas studio berdasarkan cabang yang dipilih
 */
export function getFacilitiesByBranch(branch: StudioBranch = 'cabang-1', cfg?: any): any[] {
  const activeCfg = cfg || currentConfig;
  const items: any[] = activeCfg?.facilityItems || bundledConfig.facilityItems || [];
  return items.filter((f) => {
    if (f.active === false) return false;
    if (!f.branchId || f.branchId === 'all') return true;
    return f.branchId === branch;
  });
}

/**
 * Mengambil peralatan studio berdasarkan cabang yang dipilih
 */
export function getEquipmentByBranch(branch: StudioBranch = 'cabang-1', cfg?: any): any[] {
  const activeCfg = cfg || currentConfig;
  const items: any[] = activeCfg?.equipmentItems || bundledConfig.equipmentItems || [];
  return items.filter((e) => {
    if (e.active === false) return false;
    if (!e.branchId || e.branchId === 'all') return true;
    return e.branchId === branch;
  });
}

/**
 * Parsing nilai harga fleksibel dari format string (misal: "295K", "Rp 350.000", "55k", "1.2jt", 295000)
 * menjadi angka numerik murni dalam Rupiah.
 */
export function parsePriceToNumber(val: any, fallback = 0): number {
  if (typeof val === 'number') return isNaN(val) ? fallback : val;
  if (!val || typeof val !== 'string') return fallback;
  const str = val.trim();
  if (!str) return fallback;

  // 1. Cek format "1.400K" atau "1.800K"
  const dotKMatch = str.match(/^([\d.]+)\s*k$/i);
  if (dotKMatch) {
    const rawNum = parseFloat(dotKMatch[1].replace(/\./g, ''));
    if (!isNaN(rawNum)) return Math.round(rawNum * 1000);
  }

  // 2. Cek satuan ribuan: 'k', 'rb', 'ribu' (contoh: 295k, 295K, 295rb)
  const kMatch = str.match(/^([\d.,]+)\s*(k|rb|ribu)$/i);
  if (kMatch) {
    const numPart = parseFloat(kMatch[1].replace(/,/g, '.'));
    if (!isNaN(numPart)) return Math.round(numPart * 1000);
  }

  // 3. Cek satuan jutaan: 'jt', 'juta', 'm' (contoh: 1.2jt, 1.4m)
  const jtMatch = str.match(/^([\d.,]+)\s*(jt|juta|m)$/i);
  if (jtMatch) {
    const numPart = parseFloat(jtMatch[1].replace(/,/g, '.'));
    if (!isNaN(numPart)) return Math.round(numPart * 1000000);
  }

  // 4. Ekstrak digit angka murni: "Rp 295.000" atau "295000"
  const digits = str.replace(/[^\d]/g, '');
  if (digits) {
    const parsed = parseInt(digits, 10);
    if (!isNaN(parsed)) return parsed;
  }

  return fallback;
}

/**
 * Parsing durasi menit dari format teks (misal: "25 Menit Unlimited Foto", "60 Menit", "4 Jam", "12 Jam").
 * Tidak mengekstrak angka liar dari teks non-durasi (misal: "Paket Nikah 2 Orang", "5 Gaya").
 */
export function parseDurationMinutes(val: any, fallback = 30): number {
  if (typeof val === 'number') return isNaN(val) ? fallback : val;
  if (!val || typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  const m = trimmed.match(/(\d+)\s*menit/i);
  if (m) {
    const parsed = parseInt(m[1], 10);
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }
  const h = trimmed.match(/(\d+(?:[.,]\d+)?)\s*jam\b/i);
  if (h) {
    const parsedHours = parseFloat(h[1].replace(',', '.'));
    if (!isNaN(parsedHours) && parsedHours > 0) return Math.round(parsedHours * 60);
  }
  if (/^\d+$/.test(trimmed)) {
    const parsed = parseInt(trimmed, 10);
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }
  return fallback;
}

/**
 * Parsing jumlah background resmi paket dari konfigurasi Dashboard (studioConfig.studioPackages).
 * Mengutamakan angka eksplisit (backdropCount/maxBackdrops) lalu teks resmi `background`, `facilities`, dan `duration`.
 * Tidak salah menangkap angka dari teks non-background (misal "Unlimited Foto 2 Jam" atau "3 Warna").
 */
export function parsePackageBackdropCount(cp: any): number | undefined {
  if (!cp || typeof cp !== 'object') return undefined;

  const explicit = Number(cp.backdropCount ?? cp.maxBackdrops);
  if (!isNaN(explicit) && explicit >= 1 && explicit <= 4) {
    return Math.round(explicit);
  }

  const cat = String(cp.category || '').toLowerCase();
  if (cat === 'self-studio' || cat === 'pass-foto') {
    return 1;
  }
  if (cat === 'grad-outdoor' || cat === 'graduation-outdoor' || cat === 'wedding' || cat === 'event-dokumentasi') {
    return 1;
  }

  const facilityBgTexts = Array.isArray(cp.facilities)
    ? cp.facilities
      .filter((f: any) => f && /background|backdrop|latar/i.test(String(f.label || '')))
      .map((f: any) => String(f.text || ''))
    : [];

  const candidates = [
    String(cp.background || ''),
    ...facilityBgTexts,
    String(cp.duration || '')
  ];

  for (const raw of candidates) {
    const text = raw.toLowerCase();
    if (!text) continue;
    const numMatch = text.match(/\b([1-4])\s*(?:background|backdrop|latar|bg)\b/i);
    if (numMatch) {
      return Number(numMatch[1]);
    }
    if (/\bsatu\s+(?:background|backdrop|latar)\b/i.test(text)) return 1;
    if (/\bdua\s+(?:background|backdrop|latar)\b/i.test(text)) return 2;
    if (/\btiga\s+(?:background|backdrop|latar)\b/i.test(text)) return 3;
    if (/\bempat\s+(?:background|backdrop|latar)\b/i.test(text)) return 4;
  }

  return undefined;
}

/**
 * Format angka atau string harga ke tampilan singkat khas Hamasa.Pict (misal: 255000 -> "255K")
 */
export function formatPriceDisplay(val: any, fallback = ''): string {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'string') {
    if (val.trim().endsWith('K') || val.trim().endsWith('k')) return val.trim().toUpperCase();
    const parsed = parsePriceToNumber(val, 0);
    if (parsed >= 1000) return `${Math.round(parsed / 1000)}K`;
    return val;
  }
  if (typeof val === 'number') {
    if (val >= 1000) return `${Math.round(val / 1000)}K`;
    return `Rp ${val}`;
  }
  return fallback;
}

/**
 * Mengambil daftar paket foto yang sudah disinkronkan secara reaktif dengan studioConfig.studioPackages.
 * Harga, durasi, nama, dan detail yang diubah admin di dashboard otomatis menimpa data statis.
 */
export function getActivePackages(cfg?: any, basePackages: any[] = []): any[] {
  const activeCfg = cfg || currentConfig;
  const configuredPackages: any[] = [
    ...(activeCfg?.studioPackages || activeCfg?.indoorPackages || []),
    ...(activeCfg?.bundlingPackages || []),
    ...(activeCfg?.outdoorPackages || [])
  ];

  if (!configuredPackages || configuredPackages.length === 0) {
    return basePackages;
  }

  const configuredMap = new Map<string, any>();
  configuredPackages.forEach((cp) => {
    if (cp && cp.id) {
      configuredMap.set(cp.id, cp);
    }
  });

  const merged = basePackages.map((bp) => {
    const cp = configuredMap.get(bp.id);
    if (!cp) return bp;

    const dynamicPrice = parsePriceToNumber(cp.price, bp.price);
    const dynamicOrigPrice = cp.originalPrice ? parsePriceToNumber(cp.originalPrice, bp.originalPrice) : bp.originalPrice;
    const dynamicDuration = cp.duration ? parseDurationMinutes(cp.duration, bp.durationMinutes) : bp.durationMinutes;
    const dynamicBackdropCount = parsePackageBackdropCount(cp);
    const dynamicHighlights = [cp.duration, cp.background, cp.people, cp.edit, cp.print].filter(Boolean);

    return {
      ...bp,
      name: cp.name || bp.name,
      tag: cp.subtitle || cp.tag || bp.tag,
      price: dynamicPrice,
      originalPrice: dynamicOrigPrice,
      durationMinutes: dynamicDuration,
      backdropCount: dynamicBackdropCount !== undefined ? dynamicBackdropCount : bp.backdropCount,
      highlights: dynamicHighlights.length > 0 ? dynamicHighlights : bp.highlights,
      includedPeople: cp.people ? (parseInt(String(cp.people).match(/\d+/)?.[0] || '', 10) || bp.includedPeople) : bp.includedPeople,
      includedPrints: cp.print || bp.includedPrints,
      description: cp.note || bp.description,
      image: (Array.isArray(cp.imageUrls) && cp.imageUrls[0]) || cp.imageUrl || bp.image,
      popular: cp.badge ? (cp.badge.toLowerCase().includes('favorit') || cp.badge.toLowerCase().includes('best')) : bp.popular,
      facilities: cp.facilities || bp.facilities,
      specificAddOnIds: cp.specificAddOnIds || bp.specificAddOnIds,
      rawConfig: cp
    };
  });

  // Tambahkan paket baru dari dashboard jika ada yang belum terdaftar di basePackages
  const existingIds = new Set(basePackages.map((bp) => bp.id));
  configuredPackages.forEach((cp) => {
    if (cp && cp.id && !existingIds.has(cp.id)) {
      const parsedBgCount = parsePackageBackdropCount(cp);
      merged.push({
        id: cp.id,
        name: cp.name || 'Paket Baru',
        category: cp.category || 'pro-studio',
        tag: cp.subtitle || '',
        price: parsePriceToNumber(cp.price, 0),
        originalPrice: cp.originalPrice ? parsePriceToNumber(cp.originalPrice, 0) : undefined,
        durationMinutes: cp.duration ? parseDurationMinutes(cp.duration, 30) : 30,
        selectionTimeMinutes: 10,
        includedPeople: cp.people ? (parseInt(String(cp.people).match(/\d+/)?.[0] || '', 10) || 2) : 2,
        includedPrints: cp.print || '-',
        softFilesIncluded: true,
        description: cp.note || '',
        highlights: [cp.duration, cp.background, cp.people, cp.edit, cp.print].filter(Boolean),
        image: (Array.isArray(cp.imageUrls) && cp.imageUrls[0]) || cp.imageUrl || 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&q=80',
        backdropCount: parsedBgCount !== undefined ? parsedBgCount : 1,
        hasOutdoorSession: Boolean(cp.hasOutdoorSession || cp.category === 'wedding' || cp.category === 'event-dokumentasi' || cp.category === 'grad-outdoor' || cp.category === 'graduation-outdoor'),
        subCategory: cp.subCategory,
        facilities: cp.facilities || [],
        specificAddOnIds: cp.specificAddOnIds,
        rawConfig: cp
      });
    }
  });

  return merged;
}

/**
 * Mengambil grup opsi Self Studio yang telah disinkronkan harganya dari dashboard
 */
export function getActiveSelfStudioSubPackages(cfg?: any, baseGroups: any[] = []): any[] {
  const activeCfg = cfg || currentConfig;
  const configuredPackages: any[] = activeCfg?.studioPackages || [];
  if (!configuredPackages || configuredPackages.length === 0) {
    return baseGroups;
  }

  const configuredMap = new Map<string, any>();
  configuredPackages.forEach((cp) => {
    if (cp && cp.id) {
      configuredMap.set(cp.id, cp);
    }
  });

  return baseGroups.map((group) => {
    return {
      ...group,
      options: group.options.map((opt: any) => {
        const cp = configuredMap.get(opt.id);
        if (!cp) return opt;
        return {
          ...opt,
          name: cp.name || opt.name,
          price: parsePriceToNumber(cp.price, opt.price),
          durationMinutes: cp.duration ? parseDurationMinutes(cp.duration, opt.durationMinutes) : opt.durationMinutes
        };
      })
    };
  });
}

/**
 * Mengambil daftar add-ons aktif dari konfigurasi dashboard
 */
function parseAddOnPrice(raw: any): number | null {
  if (typeof raw === 'number') {
    return (raw > 0 && raw < 100000000) ? raw : null;
  }
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const firstOption = trimmed.split('/')[0].trim();
  const kMatch = firstOption.match(/([0-9.,]+)\s*k/i);
  if (kMatch) {
    const cleanDigits = kMatch[1].replace(/[.,]/g, '');
    const num = parseInt(cleanDigits, 10);
    if (!isNaN(num) && num > 0) return num * 1000;
  }
  const cleanDigits = firstOption.replace(/[^\d]/g, '');
  if (cleanDigits) {
    const num = parseInt(cleanDigits, 10);
    if (!isNaN(num) && num > 0 && num < 100000000) return num;
  }
  return null;
}

export function getActiveAddOns(cfg?: any, baseAddOns: any[] = []): any[] {
  const activeCfg = cfg || currentConfig;
  const configured = activeCfg?.addOns;
  const rawList: any[] = (configured && Array.isArray(configured) && configured.length > 0)
    ? configured.map((item: any) => ({ ...item }))
    : baseAddOns.map((item: any) => ({ ...item }));

  const labPrices = activeCfg?.labPrintPrices;
  const framePrices = activeCfg?.framePrices;

  // Sinkronisasi otomatis dengan Cetak Foto Lab
  if (Array.isArray(labPrices)) {
    labPrices.forEach((lab: any) => {
      if (!lab || !lab.code) return;
      const cleanCode = String(lab.code).toLowerCase().replace(/[^a-z0-9]/g, '');
      const numPrice = (typeof lab.price === 'number' && lab.price > 0)
        ? lab.price
        : (parseAddOnPrice(lab.priceDisplay) || parseAddOnPrice(lab.price) || 0);

      const isPassFoto = String(lab.code).toLowerCase().includes('pass');
      const targetId = isPassFoto ? `passfoto-print-${cleanCode.replace('pass', '')}` : `global-print-${cleanCode}`;

      const existingIdx = rawList.findIndex((a: any) => a.id === targetId || (a.category === 'frame' && a.id.toLowerCase() === targetId));
      const desc = lab.size
        ? `Cetak foto lab ukuran ${lab.code} (${lab.size}) kertas Glossy Lab premium.`
        : (lab.note || `Cetak foto lab ukuran ${lab.code} kertas Glossy Lab premium.`);

      if (existingIdx !== -1) {
        rawList[existingIdx] = {
          ...rawList[existingIdx],
          price: numPrice > 0 ? numPrice : rawList[existingIdx].price,
          name: `Cetak Lab Uk ${lab.code}`,
          description: desc,
          active: lab.active !== false
        };
      } else if (!isPassFoto) {
        rawList.push({
          id: targetId,
          name: `Cetak Lab Uk ${lab.code}`,
          price: numPrice,
          unit: 'foto',
          description: desc,
          category: 'frame',
          isSelfStudioOnly: false,
          applicableCategories: ['all'],
          applicableBranches: ['all'],
          active: lab.active !== false
        });
      }
    });
  }

  // Sinkronisasi otomatis dengan Bingkai Foto
  if (Array.isArray(framePrices)) {
    framePrices.forEach((fr: any) => {
      if (!fr || !fr.code) return;
      const cleanCode = String(fr.code).toLowerCase().replace(/[^a-z0-9]/g, '');
      const numPrice = (typeof fr.price === 'number' && fr.price > 0)
        ? fr.price
        : (parseAddOnPrice(fr.priceDisplay) || parseAddOnPrice(fr.price) || 0);

      const targetId = `global-frame-${cleanCode}`;
      const existingIdx = rawList.findIndex((a: any) => a.id === targetId || (a.category === 'frame' && a.id.toLowerCase() === targetId));

      const sizeStr = fr.size || fr.dim || '';
      const typeStr = fr.type ? fr.type.toLowerCase() : 'minimalis modern';
      const desc = sizeStr
        ? `Bingkai pigura ${typeStr} ukuran ${fr.code} (${sizeStr}).`
        : (fr.desc || `Bingkai pigura ${typeStr} ukuran ${fr.code}.`);

      if (existingIdx !== -1) {
        rawList[existingIdx] = {
          ...rawList[existingIdx],
          price: numPrice > 0 ? numPrice : rawList[existingIdx].price,
          name: `Bingkai Uk ${fr.code}`,
          description: desc,
          active: fr.active !== false
        };
      } else {
        rawList.push({
          id: targetId,
          name: `Bingkai Uk ${fr.code}`,
          price: numPrice,
          unit: 'bingkai',
          description: desc,
          category: 'frame',
          isSelfStudioOnly: false,
          applicableCategories: ['all'],
          applicableBranches: ['all'],
          active: fr.active !== false
        });
      }
    });
  }

  return rawList.filter((a: any) => a.active !== false);
}

/**
 * Mengambil pengumuman teks berjalan (announcement ticker)
 */
export function getActiveAnnouncement(cfg?: any): { active: boolean; text: string } {
  const activeCfg = cfg || currentConfig;
  const ann = activeCfg?.announcement;
  if (!ann) {
    return { active: false, text: '' };
  }
  if (typeof ann === 'string') {
    const trimmed = ann.trim();
    return { active: trimmed.length > 0, text: trimmed };
  }
  if (typeof ann === 'object') {
    return {
      active: Boolean(ann.active),
      text: (ann.text || '').trim()
    };
  }
  return { active: false, text: '' };
}

/**
 * Mengambil daftar tarif cetak foto lab aktif
 */
export function getActiveLabPrintItems(cfg?: any, fallback: any[] = []): any[] {
  const activeCfg = cfg || currentConfig;
  if (activeCfg?.labPrintPrices && Array.isArray(activeCfg.labPrintPrices) && activeCfg.labPrintPrices.length > 0) {
    return activeCfg.labPrintPrices.filter((i: any) => i.active !== false);
  }
  return fallback;
}

/**
 * Mengambil gambar banner simulasi skala cetak foto lab
 */
export function getActiveLabPrintBanner(cfg?: any): string {
  const activeCfg = cfg || currentConfig;
  return activeCfg?.labPrintBannerImage || 'https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=1200&q=85';
}

/**
 * Mengambil daftar katalog bingkai foto aktif
 */
export function getActiveFrameItems(cfg?: any, fallback: any[] = []): any[] {
  const activeCfg = cfg || currentConfig;
  if (activeCfg?.framePrices && Array.isArray(activeCfg.framePrices) && activeCfg.framePrices.length > 0) {
    return activeCfg.framePrices.filter((i: any) => i.active !== false);
  }
  return fallback;
}

/**
 * Mengambil daftar katalog album foto eksklusif aktif
 */
export function getActiveAlbumItems(cfg?: any, fallback: any[] = []): any[] {
  const activeCfg = cfg || currentConfig;
  if (activeCfg?.albumPrices && Array.isArray(activeCfg.albumPrices) && activeCfg.albumPrices.length > 0) {
    return activeCfg.albumPrices.filter((i: any) => i.active !== false);
  }
  return fallback;
}

/**
 * Mengambil daftar ulasan klien (Google Reviews)
 */
export function getActiveReviews(cfg?: any, fallback: any[] = []): any[] {
  const activeCfg = cfg || currentConfig;
  if (activeCfg?.clientReviews && Array.isArray(activeCfg.clientReviews) && activeCfg.clientReviews.length > 0) {
    return activeCfg.clientReviews.filter((r: any) => r.active !== false);
  }
  return fallback;
}

export interface GoogleReviewSummaryConfig {
  branch1Rating: string;
  branch1ReviewCount: string;
  branch1ReviewUrl: string;
  branch2Rating: string;
  branch2ReviewCount: string;
  branch2ReviewUrl: string;
}

/**
 * Mengambil ringkasan ulasan Google Maps (Rating bintang & Jumlah ulasan per cabang)
 */
export function getGoogleReviewSummary(cfg?: any): GoogleReviewSummaryConfig {
  const activeCfg = cfg || currentConfig;
  return {
    branch1Rating: activeCfg?.googleReviewSummary?.branch1Rating || '4.9',
    branch1ReviewCount: activeCfg?.googleReviewSummary?.branch1ReviewCount || '775+ Ulasan',
    branch1ReviewUrl: activeCfg?.googleReviewSummary?.branch1ReviewUrl || activeCfg?.branches?.[0]?.reviewUrl || 'https://maps.app.goo.gl/Jk52HH9ZxmBads9q6',
    branch2Rating: activeCfg?.googleReviewSummary?.branch2Rating || '5.0',
    branch2ReviewCount: activeCfg?.googleReviewSummary?.branch2ReviewCount || 'Google Review',
    branch2ReviewUrl: activeCfg?.googleReviewSummary?.branch2ReviewUrl || activeCfg?.branches?.[1]?.reviewUrl || 'https://maps.app.goo.gl/W4Jojd1B9TBZxWWP9',
  };
}

/**
 * Mengambil seksi aturan studio & disclaimer resmi
 */
export function getActiveDisclaimer(cfg?: any, fallback: any = null): any {
  const activeCfg = cfg || currentConfig;
  if (activeCfg?.disclaimer && activeCfg.disclaimer.sections) {
    return activeCfg.disclaimer;
  }
  return fallback;
}

export const DEFAULT_PHOTO_STRIP_CONFIG = {
  active: true,
  navLabel: 'Photo Strip',
  mobileNavLabel: 'Strip',
  badgeText: 'Interactive Photo Grid Customizer & Live Frame Generator',
  title: 'Kustomisasi Grid & Bingkai Hamasa.Pict',
  subtitle: 'Pilih tata letak format 3R/4R, tentukan tema warna bingkai resmi Hamasa.Pict, posisikan foto secara utuh, dan unduh hasil PNG siap cetak!',
  instructionText: 'Klik "Crop Utuh & Posisi" pada foto untuk zoom, geser wajah, atau putar sudut foto agar pas dengan bingkai.',
  footerNote: '✦ Dicetak dengan kualitas lab studio beresolusi tinggi di Hamasa.Pict!',
  defaultGrid: 'grid-4-3r',
  defaultTheme: 'A',
  enableFilters: true,
  enableStickers: true,
  enableShutterSound: true,
  enableCrop: true,
  stickers: ['', '💖', '⭐', '✨', '🎀', '🌸', '🍀', '🔥'],
  samplePhotos: [
    'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=800&q=80'
  ],
  grids: [
    {
      id: 'grid-1-3r',
      name: 'Grid 1 (3R)',
      shortLabel: '1 Foto (3R)',
      sizeLabel: '3R (8.9 x 12.7 cm)',
      description: '1 Foto Utuh Portrait Minimalis dengan Logo Hamasa.Pict',
      active: true
    },
    {
      id: 'grid-3-4r',
      name: 'Grid 3 (4R)',
      shortLabel: '3 Foto (4R Strip)',
      sizeLabel: '4R (10.2 x 15.2 cm)',
      description: 'Photo Strip 4R Twin 3-Cut (2 Kolom Strip Berdampingan)',
      active: true
    },
    {
      id: 'grid-4-3r',
      name: 'Grid 4 (3R)',
      shortLabel: '4 Foto 2x2 (3R)',
      sizeLabel: '3R (8.9 x 12.7 cm)',
      description: '2x2 Grid Klasik 4 Foto dengan Logo Hamasa.Pict',
      active: true
    },
    {
      id: 'grid-6-4r',
      name: 'Grid 6 (4R)',
      shortLabel: '6 Foto 2x3 (4R)',
      sizeLabel: '4R (10.2 x 15.2 cm)',
      description: '2x3 Grid 6 Foto Memanjang Eksklusif',
      active: true
    }
  ],
  themes: [
    {
      id: 'A',
      name: 'Putih Classic',
      badge: 'A',
      previewBg: '#FFFFFF',
      previewTextColor: '#1E293B',
      borderColor: '#E2E8F0',
      description: 'Bingkai putih bersih minimalis elegan dengan logo Hamasa.Pict',
      active: true,
      customOverlays: {}
    },
    {
      id: 'B',
      name: 'Cute Doodles & Paper',
      badge: 'B',
      previewBg: '#F8FAFC',
      previewTextColor: '#334155',
      borderColor: '#CBD5E1',
      description: 'Tekstur kertas grid buku dengan stiker & ornamen pastel lucu',
      active: true,
      customOverlays: {}
    },
    {
      id: 'C',
      name: 'Retro Terracotta',
      badge: 'C',
      previewBg: '#EA580C',
      previewTextColor: '#FFFFFF',
      borderColor: '#C2410C',
      description: 'Nuansa warna hangat retro terracotta dengan frame polaroid',
      active: true,
      customOverlays: {}
    },
    {
      id: 'D',
      name: 'Noir Best Moment',
      badge: 'D',
      previewBg: '#0F172A',
      previewTextColor: '#FFFFFF',
      borderColor: '#334155',
      description: 'Bingkai hitam pekat Y2K modern beraksen Best Moment',
      active: true,
      customOverlays: {}
    },
    {
      id: 'E',
      name: '35mm Vintage Film',
      badge: 'E',
      previewBg: '#18181B',
      previewTextColor: '#FACC15',
      borderColor: '#3F3F46',
      description: 'Klise strip film 35mm berlubang perforasi vintage aesthetic',
      active: true,
      customOverlays: {}
    }
  ]
};

/**
 * Mengambil konfigurasi Photo Strip Customizer secara lengkap & ternormalisasi
 */
export function getActivePhotoStripConfig(cfg?: any): typeof DEFAULT_PHOTO_STRIP_CONFIG {
  const activeCfg = cfg || currentConfig;
  const raw = activeCfg?.photoStripConfig || {};

  const mergedGrids = DEFAULT_PHOTO_STRIP_CONFIG.grids.map((defGrid) => {
    const found = Array.isArray(raw.grids) ? raw.grids.find((g: any) => g && g.id === defGrid.id) : null;
    return found ? { ...defGrid, ...found } : defGrid;
  });

  const mergedThemes = DEFAULT_PHOTO_STRIP_CONFIG.themes.map((defTheme) => {
    const found = Array.isArray(raw.themes) ? raw.themes.find((t: any) => t && t.id === defTheme.id) : null;
    return found
      ? {
        ...defTheme,
        ...found,
        customOverlays: { ...(defTheme.customOverlays || {}), ...(found.customOverlays || {}) }
      }
      : defTheme;
  });

  const samplePhotos =
    Array.isArray(raw.samplePhotos) && raw.samplePhotos.filter(Boolean).length > 0
      ? raw.samplePhotos.filter(Boolean)
      : DEFAULT_PHOTO_STRIP_CONFIG.samplePhotos;

  const stickers =
    Array.isArray(raw.stickers) && raw.stickers.length > 0
      ? raw.stickers
      : DEFAULT_PHOTO_STRIP_CONFIG.stickers;

  return {
    ...DEFAULT_PHOTO_STRIP_CONFIG,
    ...raw,
    active: raw.active !== false,
    enableFilters: raw.enableFilters !== false,
    enableStickers: raw.enableStickers !== false,
    enableShutterSound: raw.enableShutterSound !== false,
    enableCrop: raw.enableCrop !== false,
    samplePhotos,
    stickers,
    grids: mergedGrids,
    themes: mergedThemes
  };
}

/**
 * Mengambil daftar 16 kategori menu paket foto dengan menggabungkan (merge)
 * konfigurasi aktif dari dashboard ke atas struktur fallback komponen UI.
 */
export function getActiveCategories(cfg?: any, fallback: any[] = []): any[] {
  const activeCfg = cfg || currentConfig;
  const configuredList: any[] = Array.isArray(activeCfg?.categories) ? activeCfg.categories : [];

  if (configuredList.length === 0) {
    return fallback;
  }

  // Jika pemanggil memberikan array fallback (seperti mainMenuButtons / studioFotoSubButtons / defaultPhotoStudioGridItems),
  // pertahankan seluruh properti penting UI (targetPackageIds, specialView, sheetCategory, cardBg, dll.)
  // sambil menimpa nama, judul, subjudul, badge, ikon, foto thumbnail, dan status aktif dari dashboard.
  if (fallback && fallback.length > 0) {
    const catMap = new Map<string, any>();
    configuredList.forEach((c: any) => {
      if (c && c.id) {
        catMap.set(c.id, c);
      }
    });

    const mergedFallback = fallback
      .filter((fbItem: any) => {
        const matched = catMap.get(fbItem.id);
        return matched ? matched.active !== false : true;
      })
      .map((fbItem: any) => {
        const matched = catMap.get(fbItem.id);
        if (!matched) return fbItem;
        const customImg = matched.image || matched.thumbnailImage || fbItem.img || fbItem.image;
        return {
          ...fbItem,
          name: matched.label || matched.name || fbItem.name,
          label: matched.label || matched.name || fbItem.label || fbItem.name,
          title: matched.title || fbItem.title,
          subtitle: matched.tagline || matched.subtitle || fbItem.subtitle,
          badge: matched.badge !== undefined ? matched.badge : (matched.badgeText !== undefined ? matched.badgeText : fbItem.badge),
          icon: matched.icon || fbItem.icon,
          img: customImg,
          image: customImg,
          targetPackageIds: Array.isArray(matched.targetPackageIds) ? matched.targetPackageIds : (fbItem.targetPackageIds || []),
          sheetCategory: matched.sheetCategory || fbItem.sheetCategory || ''
        };
      });

    // Sertakan kartu kategori baru yang ditambahkan mandiri via dashboard (yang belum ada di fallback bawaan),
    // KECUALI sub-kategori khusus Wedding & Event Dokumentasi agar tidak ikut masuk ke grid Photo Studio.
    const fallbackIds = new Set(fallback.map((fb: any) => fb.id));
    const extraCategories = configuredList
      .filter((c: any) => {
        if (!c || !c.id || fallbackIds.has(c.id) || c.active === false) return false;
        if (c.menuGroup === 'wedding' || c.menuGroup === 'event-dokumentasi') return false;
        if (String(c.id).startsWith('wedding-sub-') || String(c.id).startsWith('event-sub-')) return false;
        return true;
      })
      .map((c: any) => {
        const customImg = c.image || c.thumbnailImage || '';
        return {
          id: c.id,
          name: c.name || c.label || c.id,
          label: c.label || c.name || c.id,
          title: c.title || `PRICELIST ${(c.name || c.label || c.id).toUpperCase()}`,
          subtitle: c.tagline || c.subtitle || '',
          badge: c.badge !== undefined ? c.badge : (c.badgeText !== undefined ? c.badgeText : ''),
          icon: c.icon || '📸',
          img: customImg,
          image: customImg,
          targetPackageIds: Array.isArray(c.targetPackageIds) ? c.targetPackageIds : [],
          sheetCategory: c.sheetCategory || '',
          colorBg: 'bg-[#faf8f5]',
          colorBorder: 'border-[#e8ddd6]',
          colorText: 'text-[#3A3A3A]'
        };
      });

    return [...mergedFallback, ...extraCategories];
  }

  return configuredList.filter((c: any) => c && c.active !== false);
}

export interface TimeSlotItemConfig {
  time: string;
  maxCapacity?: number;
  allowedServices?: string[];
  shiftName?: string;
  earlyCharge?: number;
  active?: boolean;
  applicableBranches?: string[];
  activeByBranch?: Record<string, boolean>;
  applicablePackages?: string[];
  applicableCategories?: string[];
}

export interface DateScheduleSlotOverride {
  active?: boolean;
  maxCapacity?: number;
  earlyCharge?: number;
  shiftName?: string;
  allowedServices?: string[];
}

export interface DateScheduleOverride {
  id: string;
  date: string; // YYYY-MM-DD
  branches: string[]; // ['cabang-1', 'cabang-2'] | ['cabang-1'] | ['cabang-2']
  mode: 'closed_all_day' | 'custom_slots';
  note?: string;
  closedSlots?: string[];
  openedSlots?: string[];
  slotOverrides?: Record<string, DateScheduleSlotOverride>;
  active?: boolean;
}

export interface SlotFilterOptions {
  packageId?: string;
  category?: string;
  date?: string; // YYYY-MM-DD untuk menerapkan jadwal khusus tanggal tertentu
}

function normalizeSlotHHMM(t: string): string {
  const s = String(t || '').trim();
  if (!s) return '';
  const m = s.match(/(\d{1,2})[:.](\d{2})/);
  if (!m) return s;
  return `${m[1].padStart(2, '0')}:${m[2]}`;
}

/**
 * Mengambil aturan jadwal khusus pada tanggal & cabang tertentu dari studioConfig.dateScheduleOverrides.
 * Aturan spesifik per cabang lebih diprioritaskan daripada aturan "semua cabang".
 */
export function getDateScheduleOverride(
  cfg?: any,
  dateStr?: string,
  branch: string = 'cabang-1'
): DateScheduleOverride | null {
  if (!dateStr) return null;
  const normDate = String(dateStr).trim().slice(0, 10);
  if (!normDate) return null;

  const activeCfg = cfg || currentConfig;
  const list: any[] = activeCfg?.dateScheduleOverrides;
  if (!Array.isArray(list) || list.length === 0) return null;

  const matching = list.filter((item: any) => {
    if (!item || item.active === false) return false;
    const itemDate = String(item.date || '').trim().slice(0, 10);
    if (itemDate !== normDate) return false;
    const branches = Array.isArray(item.branches) && item.branches.length > 0
      ? item.branches
      : ['cabang-1', 'cabang-2'];
    return branches.includes('all') || branches.includes(branch);
  });

  if (matching.length === 0) return null;

  // Prioritaskan override spesifik untuk 1 cabang dibanding override global semua cabang
  const branchSpecificList = matching.filter(
    (item: any) => Array.isArray(item.branches) && item.branches.length === 1 && item.branches[0] === branch
  );
  const globalList = matching.filter(
    (item: any) => !(Array.isArray(item.branches) && item.branches.length === 1 && item.branches[0] === branch)
  );
  // Gabungkan dari prioritas rendah (global) ke tinggi (spesifik cabang) agar beberapa kartu di tanggal yang sama (misal shift 12:00-16:00 & shift 16:30-21:00) seluruhnya aktif!
  const ordered = [...globalList, ...branchSpecificList];
  if (ordered.length === 1) {
    return ordered[0] as DateScheduleOverride;
  }

  const closedAllDayItem = [...ordered].reverse().find((it: any) => it.mode === 'closed_all_day');
  if (closedAllDayItem) {
    return closedAllDayItem as DateScheduleOverride;
  }

  const mergedClosed = new Set<string>();
  const mergedOpened = new Set<string>();
  const mergedSlotOverrides: Record<string, any> = {};
  const mergedNotes: string[] = [];

  ordered.forEach((it: any) => {
    if (Array.isArray(it.closedSlots)) {
      it.closedSlots.forEach((t: string) => {
        mergedClosed.add(t);
        mergedOpened.delete(t);
      });
    }
    if (Array.isArray(it.openedSlots)) {
      it.openedSlots.forEach((t: string) => {
        mergedOpened.add(t);
        mergedClosed.delete(t);
      });
    }
    if (it.slotOverrides && typeof it.slotOverrides === 'object') {
      Object.entries(it.slotOverrides).forEach(([timeKey, detail]: [string, any]) => {
        if (detail && typeof detail === 'object') {
          mergedSlotOverrides[timeKey] = { ...(mergedSlotOverrides[timeKey] || {}), ...detail };
        }
      });
    }
    const cleanNote = String(it.note || '').trim();
    if (cleanNote && !mergedNotes.includes(cleanNote)) {
      mergedNotes.push(cleanNote);
    }
  });

  const last = ordered[ordered.length - 1];
  return {
    ...last,
    mode: 'custom_slots',
    note: mergedNotes.join(' • '),
    closedSlots: Array.from(mergedClosed),
    openedSlots: Array.from(mergedOpened),
    slotOverrides: mergedSlotOverrides,
  } as DateScheduleOverride;
}

/**
 * Mengecek apakah studio tutup seharian / libur penuh pada tanggal tertentu
 */
export function isDateClosedAllDay(
  cfg?: any,
  dateStr?: string,
  branch: string = 'cabang-1'
): { closed: boolean; note: string } {
  const ov = getDateScheduleOverride(cfg, dateStr, branch);
  if (ov && ov.mode === 'closed_all_day') {
    return {
      closed: true,
      note: String(ov.note || '').trim() || 'Studio tutup / libur pada tanggal ini.'
    };
  }
  return { closed: false, note: '' };
}

/**
 * Mengambil daftar konfigurasi slot waktu aktif secara dinamis dari dashboard / studioConfig
 * (termasuk penerapan override tanggal tertentu bila filterOptions.date diberikan)
 */
export function getActiveTimeSlotObjects(
  cfg?: any,
  branch: string = 'cabang-1',
  serviceType: 'indoor' | 'outdoor' | 'both' = 'indoor',
  filterOptions?: SlotFilterOptions
): TimeSlotItemConfig[] {
  const activeCfg = cfg || currentConfig;
  const rawSlots: any[] = activeCfg?.timeSlots;
  if (!Array.isArray(rawSlots)) return [];

  const dateOverride = filterOptions?.date
    ? getDateScheduleOverride(activeCfg, filterOptions.date, branch)
    : null;

  if (dateOverride && dateOverride.mode === 'closed_all_day') {
    return [];
  }

  const closedSet = new Set(
    (dateOverride?.closedSlots || []).map(normalizeSlotHHMM).filter(Boolean)
  );
  const openedSet = new Set(
    (dateOverride?.openedSlots || []).map(normalizeSlotHHMM).filter(Boolean)
  );
  const perSlotOverrides = dateOverride?.slotOverrides || {};

  const matchedSlots: TimeSlotItemConfig[] = [];
  const seenTimes = new Set<string>();

  rawSlots.forEach((slot: any) => {
    if (!slot || !slot.time) return;
    const normTime = normalizeSlotHHMM(slot.time);
    if (!normTime) return;

    const slotOv = perSlotOverrides[normTime] || perSlotOverrides[slot.time];

    // 0. Override tutup khusus tanggal ini
    if (closedSet.has(normTime) || slotOv?.active === false) {
      return;
    }

    const isForceOpened = openedSet.has(normTime) || slotOv?.active === true;

    // 1. Filter Cabang Studio (kecuali dibuka paksa khusus tanggal ini)
    const branches = slot.applicableBranches || ['cabang-1', 'cabang-2'];
    if (!isForceOpened && !branches.includes(branch)) return;

    // 2. Status Aktif (Mendukung toggle aktif per cabang maupun global, di-override oleh tanggal khusus)
    if (!isForceOpened) {
      if (slot.activeByBranch && slot.activeByBranch[branch] !== undefined) {
        if (!slot.activeByBranch[branch]) return;
      } else if (slot.active === false) {
        return;
      }
    }

    // 3. Layanan Diizinkan (indoor vs outdoor)
    const allowed = Array.isArray(slotOv?.allowedServices) && slotOv.allowedServices.length > 0
      ? slotOv.allowedServices
      : (Array.isArray(slot.allowedServices) ? slot.allowedServices : ['indoor']);
    if (serviceType === 'indoor') {
      if (!allowed.includes('indoor')) return;
    } else if (serviceType === 'outdoor') {
      if (!allowed.includes('outdoor')) return;
    } else {
      if (!allowed.includes('indoor') && !allowed.includes('outdoor')) return;
    }

    // 4. Filter Paket & Kategori Tertentu (jika dikonfigurasi di dashboard admin)
    if (filterOptions) {
      if (
        filterOptions.packageId &&
        Array.isArray(slot.applicablePackages) &&
        slot.applicablePackages.length > 0 &&
        !slot.applicablePackages.includes('all') &&
        !slot.applicablePackages.includes(filterOptions.packageId)
      ) {
        return;
      }

      if (
        filterOptions.category &&
        Array.isArray(slot.applicableCategories) &&
        slot.applicableCategories.length > 0 &&
        !slot.applicableCategories.includes('all') &&
        !slot.applicableCategories.includes(filterOptions.category)
      ) {
        return;
      }
    }

    seenTimes.add(normTime);
    matchedSlots.push({
      ...slot,
      time: normTime,
      maxCapacity: typeof slotOv?.maxCapacity === 'number' ? slotOv.maxCapacity : slot.maxCapacity,
      earlyCharge: typeof slotOv?.earlyCharge === 'number' ? slotOv.earlyCharge : slot.earlyCharge,
      shiftName: slotOv?.shiftName !== undefined && slotOv.shiftName !== '' ? slotOv.shiftName : slot.shiftName,
      allowedServices: allowed
    });
  });

  // Jika ada jam dibuka khusus (openedSlots) yang belum terdaftar di rawSlots, tambahkan secara dinamis
  openedSet.forEach((openTime) => {
    if (seenTimes.has(openTime) || closedSet.has(openTime)) return;
    const slotOv = perSlotOverrides[openTime];
    const allowed = Array.isArray(slotOv?.allowedServices) && slotOv.allowedServices.length > 0
      ? slotOv.allowedServices
      : ['indoor', 'outdoor'];
    if (serviceType === 'indoor' && !allowed.includes('indoor')) return;
    if (serviceType === 'outdoor' && !allowed.includes('outdoor')) return;

    seenTimes.add(openTime);
    matchedSlots.push({
      time: openTime,
      maxCapacity: typeof slotOv?.maxCapacity === 'number' ? slotOv.maxCapacity : 3,
      earlyCharge: typeof slotOv?.earlyCharge === 'number' ? slotOv.earlyCharge : 0,
      shiftName: slotOv?.shiftName || dateOverride?.note || 'Slot Khusus Tanggal Ini',
      allowedServices: allowed,
      active: true,
      applicableBranches: [branch]
    });
  });

  return matchedSlots.sort((a, b) => a.time.localeCompare(b.time));
}

/**
 * Mengambil array string jam slot aktif (contoh: ['07:00', '08:00', '08:30', ...])
 */
export function getActiveTimeSlots(
  cfg?: any,
  branch: string = 'cabang-1',
  serviceType: 'indoor' | 'outdoor' | 'both' = 'indoor',
  isSelfStudio: boolean = false,
  filterOptions?: SlotFilterOptions
): string[] {
  const slotObjs = getActiveTimeSlotObjects(cfg, branch, serviceType, filterOptions);
  return slotObjs
    .filter(slot => {
      if (isSelfStudio && slot.time < '08:00') {
        return false;
      }
      return true;
    })
    .map(slot => slot.time);
}

/**
 * Mengambil kapasitas maksimal efektif untuk suatu slot pada tanggal & cabang tertentu
 */
export function getSlotEffectiveMaxCapacity(
  slotTime: string,
  cfg?: any,
  branch: string = 'cabang-1',
  dateStr?: string
): number | null {
  if (!slotTime) return null;
  const norm = normalizeSlotHHMM(slotTime);
  const activeCfg = cfg || currentConfig;

  if (dateStr) {
    const ov = getDateScheduleOverride(activeCfg, dateStr, branch);
    const slotOv = ov?.slotOverrides?.[norm];
    if (slotOv && typeof slotOv.maxCapacity === 'number' && slotOv.maxCapacity > 0) {
      return slotOv.maxCapacity;
    }
  }

  const rawSlots: any[] = activeCfg?.timeSlots;
  if (Array.isArray(rawSlots)) {
    const configured = rawSlots.find((s: any) => {
      if (!s || normalizeSlotHHMM(s.time) !== norm) return false;
      const branches = s.applicableBranches || ['cabang-1', 'cabang-2'];
      return branches.includes(branch);
    });
    if (configured && typeof configured.maxCapacity === 'number') {
      return configured.maxCapacity;
    }
  }

  return null;
}

/**
 * Mengambil informasi biaya tambahan jam (ekstra pagi / overtime) dari konfigurasi slot dinamis
 * (mendukung override biaya khusus tanggal tertentu bila dateStr diberikan)
 */
export function getSlotExtraChargeInfo(
  slotTime: string,
  cfg?: any,
  branch: string = 'cabang-1',
  is60MinSession: boolean = false,
  dateStr?: string
): { fee: number; shiftName: string; isExtra: boolean } {
  if (!slotTime) return { fee: 0, shiftName: '', isExtra: false };

  const norm = normalizeSlotHHMM(slotTime);
  const activeCfg = cfg || currentConfig;
  const rawSlots: any[] = activeCfg?.timeSlots;

  const slot = Array.isArray(rawSlots)
    ? rawSlots.find((s: any) => {
      if (!s || !s.time) return false;
      const sTime = normalizeSlotHHMM(s.time);
      if (sTime !== norm) return false;
      const branches = s.applicableBranches || ['cabang-1', 'cabang-2'];
      return branches.includes(branch);
    })
    : null;

  let fee = slot && typeof slot.earlyCharge === 'number' ? slot.earlyCharge : 0;
  let shiftName = slot?.shiftName || '';

  if (dateStr) {
    const ov = getDateScheduleOverride(activeCfg, dateStr, branch);
    const slotOv = ov?.slotOverrides?.[norm];
    if (slotOv) {
      if (typeof slotOv.earlyCharge === 'number') {
        fee = slotOv.earlyCharge;
      }
      if (slotOv.shiftName) {
        shiftName = slotOv.shiftName;
      }
    }
  }

  // Kasus khusus sesi 60 menit di slot 20:30 (melebihi jam tutup 21:00)
  if (is60MinSession && norm === '20:30') {
    if (fee === 0) {
      fee = 35000;
    }
    if (!shiftName) {
      shiftName = 'Overtime Melebihi Jam Tutup Studio';
    }
  }

  return {
    fee,
    shiftName,
    isExtra: fee > 0
  };
}

/**
 * Format ukuran dimensi background (P × T × L) untuk tampilan konsisten di seluruh website.
 * Contoh output: "P 4 × T 3 × L 3 m" atau "P 300 × T 280 × L 250 cm"
 */
export function formatBackgroundDimension(bg: any): string {
  if (!bg || typeof bg !== 'object') return '';
  const p = String(bg.dimensionP ?? '').trim();
  const t = String(bg.dimensionT ?? '').trim();
  const l = String(bg.dimensionL ?? '').trim();
  const unit = String(bg.dimensionUnit || 'm').trim() || 'm';

  const parts: string[] = [];
  if (p) parts.push(`P ${p}`);
  if (t) parts.push(`T ${t}`);
  if (l) parts.push(`L ${l}`);

  if (parts.length > 0) {
    return `${parts.join(' × ')} ${unit}`;
  }
  if (bg.dimensionLabel && String(bg.dimensionLabel).trim()) {
    return String(bg.dimensionLabel).trim();
  }
  return '';
}

export interface BackdropRotationBranchSettings {
  enabled: boolean;
  allowPaket1WithPaket2: boolean;
  showBadge: boolean;
  excludedBackdropIds: string[];
}

export interface BackdropRotationConfig {
  enabled: boolean;
  'cabang-1'?: Partial<BackdropRotationBranchSettings>;
  'cabang-2'?: Partial<BackdropRotationBranchSettings>;
}

/**
 * Membaca pengaturan Rotasi / Bergantian Background (Paket 2 Background 60 menit = 2x30m)
 * yang diatur dari Admin Dashboard untuk studio tertentu.
 */
export function getBackdropRotationSettings(
  cfg?: any,
  branch: string = 'cabang-2'
): BackdropRotationBranchSettings {
  const activeCfg = cfg || currentConfig;
  const raw: BackdropRotationConfig | undefined = activeCfg?.backdropRotationConfig;
  const branchKey: 'cabang-1' | 'cabang-2' =
    String(branch).toLowerCase().includes('2') || String(branch).toLowerCase().includes('dinoyo')
      ? 'cabang-2'
      : 'cabang-1';

  const globalEnabled = raw ? raw.enabled !== false : true;
  const branchCfg = raw?.[branchKey];
  const branchEnabled = branchCfg ? branchCfg.enabled !== false : true;

  return {
    enabled: globalEnabled && branchEnabled,
    allowPaket1WithPaket2: branchCfg ? branchCfg.allowPaket1WithPaket2 !== false : true,
    showBadge: branchCfg ? branchCfg.showBadge !== false : true,
    excludedBackdropIds: Array.isArray(branchCfg?.excludedBackdropIds)
      ? branchCfg.excludedBackdropIds.map((id: any) => String(id).trim()).filter(Boolean)
      : []
  };
}

// =========================================================================
// SISTEM VALIDASI KODE PROMO DINAMIS BERBASIS PAKET & DASHBOARD
// =========================================================================

export const PROMO_CATEGORY_LABELS: Record<string, string> = {
  'grad-indoor': 'Graduation Indoor',
  'grad-bundling': 'Graduation Bundling',
  'grad-outdoor': 'Graduation Outdoor',
  'group': 'Group / Bestie',
  'self-studio': 'Self Studio',
  'pass-foto': 'Pass Foto',
  'family': 'Family',
  'couple': 'Couple',
  'prewed': 'Prewedding Studio',
  'personal': 'Personal Portrait',
  'maternity': 'Maternity',
  'birthday': 'Birthday',
  'sewa-studio': 'Sewa Studio',
  'undangan': 'Undangan / Lite',
  'wedding': 'Wedding & Prewedding',
  'event-dokumentasi': 'Event Dokumentasi'
};

export interface AppliedPromoState {
  promoId: string;
  code: string;
  title?: string;
  discountPercent?: number;
  discountAmount?: number;
  maxDiscountAmount?: number;
  minTransaction?: number;
  applicableScope?: 'all' | 'categories' | 'packages';
  applicableCategories?: string[];
  applicablePackageIds?: string[];
  applicableBranches?: string | string[];
  discountApplyTarget?: 'subtotal' | 'package_only';
  dateValidationMode?: 'booking_date' | 'transaction_date' | 'both';
  validFrom?: string;
  validUntil?: string;
}

export interface PromoValidationInput {
  cfg?: any;
  code: string;
  packageId?: string;
  packageCategory?: string;
  packageSubCategory?: string;
  extraPackageIds?: string[];
  branch?: string;
  subtotal?: number;
  packagePrice?: number;
  todayDateStr?: string;
  bookingDateStr?: string;
  allPackages?: Array<{ id: string; name?: string; title?: string; category?: string }>;
}

export interface PromoValidationResult {
  valid: boolean;
  error?: string;
  appliedPromo?: AppliedPromoState;
  discountAmountCalculated?: number;
}

export function normalizePromoCategory(raw?: string): string {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return '';
  if (s === 'graduation-indoor' || s === 'wisuda-indoor') return 'grad-indoor';
  if (s === 'graduation-outdoor' || s === 'wisuda-outdoor') return 'grad-outdoor';
  if (s === 'graduation-bundling' || s === 'wisuda-bundling') return 'grad-bundling';
  if (s === 'prewedding' || s === 'prewed-studio') return 'prewed';
  if (s === 'selfstudio' || s === 'self-photo' || s === 'selfphoto') return 'self-studio';
  if (s === 'passphoto' || s === 'pass-photo' || s === 'passfoto') return 'pass-foto';
  if (s === 'sewastudio') return 'sewa-studio';
  if (s === 'event' || s === 'dokumentasi-event') return 'event-dokumentasi';
  return s;
}

function normalizeBranchKeyForPromo(raw?: string): 'cabang-1' | 'cabang-2' | 'all' {
  const s = String(raw || '').trim().toLowerCase();
  if (!s || s === 'all' || s === 'semua') return 'all';
  if (s.includes('2') || s.includes('dinoyo')) return 'cabang-2';
  if (s.includes('1') || s.includes('junrejo')) return 'cabang-1';
  return 'all';
}

/**
 * Mengekstrak spesifikasi potongan diskon dari objek promo di studioConfig.json.
 * Mendukung field terstruktur baru (discountType/discountValue) serta field lama (discountPercent/discountAmount)
 * dan fallback parsing teks badge/discountHighlight bila belum sempat diatur angka eksplisitnya.
 */
export function resolvePromoDiscountSpec(promo: any): {
  discountPercent?: number;
  discountAmount?: number;
  maxDiscountAmount?: number;
} {
  if (!promo || typeof promo !== 'object') return {};

  const maxDiscount = Number(promo.maxDiscountAmount) > 0 ? Math.round(Number(promo.maxDiscountAmount)) : undefined;
  const rawType = String(promo.discountType || '').trim().toLowerCase();
  const rawVal = Number(promo.discountValue);

  if (rawType === 'percent' && rawVal > 0 && rawVal <= 100) {
    return { discountPercent: rawVal, maxDiscountAmount: maxDiscount };
  }
  if (rawType === 'amount' && rawVal > 0) {
    return { discountAmount: Math.round(rawVal) };
  }
  if (Number(promo.discountPercent) > 0 && Number(promo.discountPercent) <= 100) {
    return { discountPercent: Number(promo.discountPercent), maxDiscountAmount: maxDiscount };
  }
  if (Number(promo.discountAmount) > 0) {
    return { discountAmount: Math.round(Number(promo.discountAmount)) };
  }

  // Fallback untuk kartu promo lama yang baru memiliki teks badge / discountHighlight
  const hintText = `${promo.badge || ''} ${promo.discountHighlight || ''} ${promo.title || ''}`;
  const pctMatch = hintText.match(/(\d+(?:[.,]\d+)?)\s*%/i);
  if (pctMatch) {
    const pct = parseFloat(pctMatch[1].replace(',', '.'));
    if (pct > 0 && pct <= 100) {
      return { discountPercent: pct, maxDiscountAmount: maxDiscount };
    }
  }
  const rpMatch = hintText.match(/Rp\.?\s*([\d.]+)/i);
  if (rpMatch) {
    const amt = parseInt(rpMatch[1].replace(/\./g, ''), 10);
    if (amt > 0) {
      return { discountAmount: amt };
    }
  }
  const kMatch = hintText.match(/\b(\d+)\s*K\b/i);
  if (kMatch) {
    const amt = parseInt(kMatch[1], 10) * 1000;
    if (amt > 0) {
      return { discountAmount: amt };
    }
  }

  return {};
}

export function calculatePromoDiscountAmount(
  promo: Pick<AppliedPromoState, 'discountPercent' | 'discountAmount' | 'maxDiscountAmount' | 'discountApplyTarget'> | null | undefined,
  subtotal: number,
  packagePrice?: number
): number {
  if (!promo || subtotal <= 0) return 0;
  const targetBase =
    promo.discountApplyTarget === 'package_only' && typeof packagePrice === 'number' && packagePrice >= 0
      ? Math.min(subtotal, packagePrice)
      : subtotal;
  if (targetBase <= 0) return 0;

  let rawDiscount = 0;
  if (promo.discountPercent && promo.discountPercent > 0) {
    rawDiscount = Math.round((targetBase * promo.discountPercent) / 100);
    if (promo.maxDiscountAmount && promo.maxDiscountAmount > 0) {
      rawDiscount = Math.min(rawDiscount, promo.maxDiscountAmount);
    }
  } else if (promo.discountAmount && promo.discountAmount > 0) {
    rawDiscount = Math.round(promo.discountAmount);
  }
  return Math.max(0, Math.min(targetBase, rawDiscount));
}

const PROMO_MONTH_NAMES_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export function formatPromoDateIndo(ymd?: string): string {
  const s = String(ymd || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return s;
  const year = Number(m[1]);
  const monthIdx = Number(m[2]) - 1;
  const day = Number(m[3]);
  const monthName = PROMO_MONTH_NAMES_ID[monthIdx] || m[2];
  return `${day} ${monthName} ${year}`;
}

export function getPromoDateRangeLabel(
  promo: { validFrom?: string; validUntil?: string; dateValidationMode?: string } | null | undefined
): string | null {
  const from = String(promo?.validFrom || '').trim();
  const until = String(promo?.validUntil || '').trim();
  const hasFrom = /^\d{4}-\d{2}-\d{2}$/.test(from);
  const hasUntil = /^\d{4}-\d{2}-\d{2}$/.test(until);
  if (!hasFrom && !hasUntil) return null;
  const isTxOnly = promo?.dateValidationMode === 'transaction_date';
  const prefix = isTxOnly ? 'Pemesanan' : 'Sesi Foto';
  if (hasFrom && hasUntil && from === until) {
    return `Khusus ${prefix} ${formatPromoDateIndo(from)}`;
  }
  if (hasFrom && hasUntil) {
    return `${prefix} ${formatPromoDateIndo(from)} – ${formatPromoDateIndo(until)}`;
  }
  if (hasFrom) {
    return `Mulai ${prefix} ${formatPromoDateIndo(from)}`;
  }
  return `Berlaku s.d. ${formatPromoDateIndo(until)}`;
}

function getAllowedPromoBranchKeys(
  promo: { applicableBranches?: string | string[] } | null | undefined
): string[] {
  const rawBranches = promo?.applicableBranches;
  if (!rawBranches) return [];
  if (Array.isArray(rawBranches)) {
    const normalized = rawBranches.map(b => normalizeBranchKeyForPromo(String(b)));
    if (normalized.includes('all')) return [];
    return Array.from(new Set(normalized.filter(b => b === 'cabang-1' || b === 'cabang-2')));
  }
  const single = normalizeBranchKeyForPromo(String(rawBranches));
  if (single === 'all') return [];
  return (single === 'cabang-1' || single === 'cabang-2') ? [single] : [];
}

/**
 * Mengecek apakah kartu / kode promo berlaku & boleh tampil di studio tertentu.
 */
export function isPromoApplicableToBranch(
  promo: { applicableBranches?: string | string[] } | null | undefined,
  branch?: string
): boolean {
  const currentBranchKey = normalizeBranchKeyForPromo(branch);
  if (currentBranchKey === 'all') return true;
  const allowedBranches = getAllowedPromoBranchKeys(promo);
  if (allowedBranches.length === 0) return true;
  return allowedBranches.includes(currentBranchKey);
}

/**
 * Label eksklusif studio untuk badge promo (null jika berlaku untuk Semua Studio).
 */
export function getPromoBranchRestrictionLabel(
  promo: { applicableBranches?: string | string[] } | null | undefined
): string | null {
  const allowedBranches = getAllowedPromoBranchKeys(promo);
  if (allowedBranches.length !== 1) return null;
  return allowedBranches[0] === 'cabang-1'
    ? 'Khusus Studio 1 (Junrejo)'
    : 'Khusus Studio 2 (Dinoyo)';
}

function getTodayYmdJakarta(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const y = parts.find(p => p.type === 'year')?.value;
    const m = parts.find(p => p.type === 'month')?.value;
    const d = parts.find(p => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // fallback ke waktu lokal
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Validasi kode promo secara ketat & dinamis berdasarkan konfigurasi Dashboard (`cfg.promos`):
 * 1. Hanya menerima promo dengan `kind === 'promo'` (atau tanpa kind) dan `active !== false`.
 * 2. Tidak memiliki kode promo hardcoded tersembunyi.
 * 3. Memvalidasi masa berlaku, studio (cabang), cakupan paket/kategori yang sesuai, dan minimal transaksi.
 */
export function validatePromoCodeForBooking(input: PromoValidationInput): PromoValidationResult {
  const cleanedCode = String(input.code || '').trim().toUpperCase();
  if (!cleanedCode) {
    return { valid: false, error: 'Mohon masukkan kode promo terlebih dahulu.' };
  }

  const activeCfg = input.cfg || currentConfig;
  const promosList: any[] = Array.isArray(activeCfg?.promos) ? activeCfg.promos : [];

  const matchedPromo = promosList.find((p: any) => {
    if (!p || typeof p !== 'object') return false;
    const kind = String(p.kind || 'promo').toLowerCase();
    if (kind !== 'promo') return false;
    if (p.active === false) return false;
    return String(p.code || '').trim().toUpperCase() === cleanedCode;
  });

  if (!matchedPromo) {
    return {
      valid: false,
      error: 'Kode promo tidak valid, sedang tidak aktif, atau telah berakhir.'
    };
  }

  // 1. Validasi spesifikasi diskon
  const discountSpec = resolvePromoDiscountSpec(matchedPromo);
  if (!discountSpec.discountPercent && !discountSpec.discountAmount) {
    return {
      valid: false,
      error: 'Konfigurasi potongan kode promo ini belum aktif. Silakan hubungi admin studio.'
    };
  }

  // 2. Validasi periode tanggal (jika diatur di dashboard)
  const todayStr = input.todayDateStr || getTodayYmdJakarta();
  const bookingDateStr = String(input.bookingDateStr || '').trim();
  const hasBookingDate = /^\d{4}-\d{2}-\d{2}$/.test(bookingDateStr);
  const validFrom = String(matchedPromo.validFrom || '').trim();
  const validUntil = String(matchedPromo.validUntil || '').trim();
  const hasValidFrom = /^\d{4}-\d{2}-\d{2}$/.test(validFrom);
  const hasValidUntil = /^\d{4}-\d{2}-\d{2}$/.test(validUntil);
  const rawDateMode = String(matchedPromo.dateValidationMode || 'booking_date').trim().toLowerCase();
  const dateValidationMode: 'booking_date' | 'transaction_date' | 'both' =
    rawDateMode === 'transaction_date' ? 'transaction_date'
      : (rawDateMode === 'both' ? 'both' : 'booking_date');

  // Promo yang tanggal akhirnya sudah lewat dari hari ini otomatis berakhir
  if (hasValidUntil && todayStr > validUntil) {
    return {
      valid: false,
      error: `Kode promo '${cleanedCode}' sudah berakhir pada tanggal ${formatPromoDateIndo(validUntil)}.`
    };
  }

  // Validasi tanggal hari transaksi (khusus mode transaction_date atau both, atau fallback bila bookingDate tidak dikirim)
  if (dateValidationMode === 'transaction_date' || dateValidationMode === 'both' || !hasBookingDate) {
    if (hasValidFrom && todayStr < validFrom) {
      return {
        valid: false,
        error: `Kode promo '${cleanedCode}' baru bisa digunakan mulai tanggal ${formatPromoDateIndo(validFrom)}.`
      };
    }
  }

  // Validasi tanggal sesi foto yang dipilih klien di kalender (mode booking_date [default] atau both)
  if ((dateValidationMode === 'booking_date' || dateValidationMode === 'both') && hasBookingDate) {
    if (hasValidFrom && hasValidUntil && validFrom === validUntil) {
      if (bookingDateStr !== validFrom) {
        return {
          valid: false,
          error: `Kode promo '${cleanedCode}' hanya berlaku untuk jadwal sesi foto tanggal ${formatPromoDateIndo(validFrom)}. Silakan ubah tanggal sesi ke ${formatPromoDateIndo(validFrom)}.`
        };
      }
    } else {
      if (hasValidFrom && bookingDateStr < validFrom) {
        return {
          valid: false,
          error: `Kode promo '${cleanedCode}' hanya berlaku untuk sesi foto mulai tanggal ${formatPromoDateIndo(validFrom)}.`
        };
      }
      if (hasValidUntil && bookingDateStr > validUntil) {
        return {
          valid: false,
          error: `Kode promo '${cleanedCode}' hanya berlaku untuk sesi foto maksimal tanggal ${formatPromoDateIndo(validUntil)}.`
        };
      }
    }
  }

  // 3. Validasi Studio / Cabang yang berlaku
  const currentBranchKey = normalizeBranchKeyForPromo(input.branch);
  if (!isPromoApplicableToBranch(matchedPromo, currentBranchKey)) {
    const restrictionLabel = getPromoBranchRestrictionLabel(matchedPromo) || 'studio tertentu';
    return {
      valid: false,
      error: `Kode promo '${cleanedCode}' hanya berlaku untuk ${restrictionLabel.replace(/^Khusus\s+/i, '')}.`
    };
  }

  // 4. Validasi Cakupan Paket / Kategori (wajib sesuai paket yang ada & dipilih)
  const configPackages: any[] = Array.isArray(activeCfg?.studioPackages) ? activeCfg.studioPackages : [];
  const lookupPackages = [...configPackages, ...(Array.isArray(input.allPackages) ? input.allPackages : [])];
  const pkgNameMap = new Map<string, string>();
  lookupPackages.forEach((pkg: any) => {
    if (pkg && pkg.id) {
      pkgNameMap.set(String(pkg.id).toLowerCase(), String(pkg.name || pkg.title || pkg.id));
    }
  });

  const candidatePkgIds = new Set<string>(
    [input.packageId, ...(input.extraPackageIds || [])]
      .map(id => String(id || '').trim().toLowerCase())
      .filter(Boolean)
  );
  const currentCategory = normalizePromoCategory(input.packageCategory);
  const currentSubCategory = String(input.packageSubCategory || '').trim().toLowerCase();

  const rawScope = String(matchedPromo.applicableScope || '').trim().toLowerCase();
  const explicitPkgIds: string[] = Array.isArray(matchedPromo.applicablePackageIds)
    ? matchedPromo.applicablePackageIds.map((id: any) => String(id || '').trim()).filter(Boolean)
    : [];
  const explicitCategories: string[] = Array.isArray(matchedPromo.applicableCategories)
    ? matchedPromo.applicableCategories.map((c: any) => normalizePromoCategory(String(c))).filter(Boolean)
    : [];

  let effectiveScope: 'all' | 'categories' | 'packages';
  let effectivePkgIds = explicitPkgIds;
  let effectiveCategories = explicitCategories;

  if (rawScope === 'packages') {
    effectiveScope = 'packages';
  } else if (rawScope === 'categories') {
    effectiveScope = 'categories';
  } else if (rawScope === 'all') {
    effectiveScope = 'all';
  } else if (explicitPkgIds.length > 0) {
    effectiveScope = 'packages';
  } else if (explicitCategories.length > 0) {
    effectiveScope = 'categories';
  } else if (matchedPromo.preselectedPackageId) {
    // Fallback aman untuk promo lama tanpa applicableScope: batasi ke paket/kategori targetnya
    const preId = String(matchedPromo.preselectedPackageId).trim();
    const preLower = preId.toLowerCase();
    if (pkgNameMap.has(preLower)) {
      effectiveScope = 'packages';
      effectivePkgIds = [preId];
    } else if (preLower.includes('grad')) {
      effectiveScope = 'categories';
      effectiveCategories = ['grad-indoor', 'grad-outdoor', 'grad-bundling'];
    } else if (preLower.includes('couple') || preLower.includes('prewed')) {
      effectiveScope = 'categories';
      effectiveCategories = ['couple', 'prewed'];
    } else if (preLower.includes('self')) {
      effectiveScope = 'categories';
      effectiveCategories = ['self-studio'];
    } else {
      effectiveScope = 'all';
    }
  } else {
    effectiveScope = 'all';
  }

  if (effectiveScope === 'packages') {
    if (effectivePkgIds.length === 0) {
      return {
        valid: false,
        error: `Kode promo '${cleanedCode}' belum terhubung ke paket foto mana pun.`
      };
    }
    const allowedSet = new Set(effectivePkgIds.map(id => id.toLowerCase()));
    const isPackageMatched = Array.from(candidatePkgIds).some(id => allowedSet.has(id));
    if (!isPackageMatched) {
      const readableNames = effectivePkgIds.map(id => pkgNameMap.get(id.toLowerCase()) || id);
      const previewNames = readableNames.length > 4
        ? `${readableNames.slice(0, 4).join(', ')} (+${readableNames.length - 4} paket lainnya)`
        : readableNames.join(', ');
      return {
        valid: false,
        error: `Kode promo '${cleanedCode}' tidak berlaku untuk paket ini. Khusus paket: ${previewNames}.`
      };
    }
  } else if (effectiveScope === 'categories') {
    if (effectiveCategories.length === 0) {
      return {
        valid: false,
        error: `Kode promo '${cleanedCode}' belum terhubung ke kategori paket mana pun.`
      };
    }
    const isCatMatched = effectiveCategories.some(cat => {
      if (cat === 'graduation') {
        return ['grad-indoor', 'grad-outdoor', 'grad-bundling'].includes(currentCategory);
      }
      return cat === currentCategory || (currentSubCategory && cat === currentSubCategory);
    });
    if (!isCatMatched) {
      const readableCats = effectiveCategories.map(c => PROMO_CATEGORY_LABELS[c] || c);
      return {
        valid: false,
        error: `Kode promo '${cleanedCode}' tidak berlaku untuk paket ini. Khusus kategori: ${readableCats.join(', ')}.`
      };
    }
  }

  // 5. Validasi Minimal Transaksi (opsional)
  const minTransaction = Number(matchedPromo.minTransaction) > 0 ? Math.round(Number(matchedPromo.minTransaction)) : 0;
  const subtotal = Number(input.subtotal) || 0;
  if (minTransaction > 0 && subtotal > 0 && subtotal < minTransaction) {
    return {
      valid: false,
      error: `Kode promo '${cleanedCode}' berlaku untuk minimal transaksi Rp ${minTransaction.toLocaleString('id-ID')}.`
    };
  }

  const rawApplyTarget = String(matchedPromo.discountApplyTarget || 'subtotal').trim().toLowerCase();
  const discountApplyTarget: 'subtotal' | 'package_only' =
    rawApplyTarget === 'package_only' ? 'package_only' : 'subtotal';

  const appliedPromo: AppliedPromoState = {
    promoId: String(matchedPromo.id || cleanedCode),
    code: cleanedCode,
    title: matchedPromo.title ? String(matchedPromo.title) : undefined,
    discountPercent: discountSpec.discountPercent,
    discountAmount: discountSpec.discountAmount,
    maxDiscountAmount: discountSpec.maxDiscountAmount,
    minTransaction: minTransaction > 0 ? minTransaction : undefined,
    applicableScope: effectiveScope,
    applicableCategories: effectiveCategories.length > 0 ? effectiveCategories : undefined,
    applicablePackageIds: effectivePkgIds.length > 0 ? effectivePkgIds : undefined,
    applicableBranches: matchedPromo.applicableBranches,
    discountApplyTarget,
    dateValidationMode,
    validFrom: hasValidFrom ? validFrom : undefined,
    validUntil: hasValidUntil ? validUntil : undefined
  };

  return {
    valid: true,
    appliedPromo,
    discountAmountCalculated: calculatePromoDiscountAmount(appliedPromo, subtotal, input.packagePrice)
  };
}
