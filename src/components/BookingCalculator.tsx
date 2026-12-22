import studioConfig from '../data/studioConfig.json';
import {
  resolveActiveSharedFloorRule,
  isRestrictedSharedFloorPackage,
  isAllowedBackdropForRestrictedPackage,
  evaluateGroup34ReverseSlotAvailability,
  evaluateBlockedByGroup34AtSlots
} from '../config/studioRulesConfig';
import {
  validateQrisEligibility,
  renderDynamicQrisPosterDataUrl,
  QRIS_DEFAULT_MAX_AMOUNT
} from '../utils/dynamicQris';
import {
  useStudioConfig,
  getPaymentConfig,
  getActivePackages,
  getActiveSelfStudioSubPackages,
  getActiveAddOns,
  parsePriceToNumber,
  parsePackageBackdropCount,
  getActiveTimeSlots,
  getActiveTimeSlotObjects,
  getSlotExtraChargeInfo,
  getDateScheduleOverride,
  getSlotEffectiveMaxCapacity,
  formatBackgroundDimension,
  getBackdropRotationSettings,
  BackdropRotationBranchSettings,
  validatePromoCodeForBooking,
  calculatePromoDiscountAmount,
  AppliedPromoState,
  tryGitHubRawImageFallback
} from '../utils/studioConfigManager';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { StudioBranch } from '../types';
import { useEscapeKey } from '../hooks/useEscapeKey';
import {
  PACKAGES,
  BACKDROPS,
  FRAME_TEMPLATES,
  ADD_ONS,
  PRO_STUDIO_TIME_SLOTS,
  SELF_STUDIO_TIME_SLOTS,
  getProStudioTimeSlots,
  getSelfStudioTimeSlots,
  STUDIO_BRANCHES,
  SELF_STUDIO_SUB_PACKAGES,
  SELF_STUDIO_1_BACKGROUNDS,
  PRINT_OPTIONS,
  MUA_VENDOR_OPTIONS,
  BACKGROUND_CONFLICT_RULES
} from '../data/pricelistData';
import {
  X,
  Calendar,
  Clock,
  User,
  Phone,
  Sparkles,
  QrCode,
  CreditCard,
  ChevronRight,
  ChevronLeft,
  ZoomIn,
  Calculator,
  Plus,
  Minus,
  Tag,
  Copy,
  Check,
  Camera,
  Image as ImageIcon,
  MapPin,
  Download,
  Upload,
  Trash2,
  Instagram,
  GraduationCap,
  Trees,
  ChevronDown,
  Search,
  Ruler,
  Lock
} from 'lucide-react';
import { useMobileBackButton } from '../hooks/useMobileBackButton';
import { DimensionPhotoOverlay, DimensionSpecCard } from './BackgroundDimensionVisual';
import {
  BookingInvoiceData,
  downloadBookingInvoicePng,
  generateInvoiceNumber,
  saveClientInvoiceToHistory
} from '../utils/downloadBookingInvoice';

interface BookingCalculatorProps {
  isOpen: boolean;
  onClose: () => void;
  selectedBranch?: StudioBranch;
  onSelectBranch?: (branch: StudioBranch) => void;
  onOpenBranchModal?: () => void;
  preselectedPackageId?: string;
  preselectedBackdropId?: string;
  preselectedFrameId?: string;
  initialPromoCode?: string;
}

export const WhatsAppIcon: React.FC<{ className?: string; size?: number; fill?: string }> = ({
  className = "w-4 h-4",
  size,
  fill = "currentColor"
}) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={className}
    fill={fill}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

import {
  GOOGLE_SHEETS_SCRIPT_URL,
  getBookingApiUrl,
  fetchBookingApi,
  getTodayJakartaYmd
} from '../utils/bookingApi';

// Helper kompresi gambar mobile-first agar foto HP (Android/iPhone hingga 15MB) selalu ringan (< 180KB) & cepat terunggah ke Drive
const drawSourceToCompressedJpeg = (
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxWidth: number,
  quality: number
): string => {
  let width = Math.max(1, srcWidth);
  let height = Math.max(1, srcHeight);
  if (width > maxWidth || height > maxWidth) {
    if (width > height) {
      height = Math.max(1, Math.round((height * maxWidth) / width));
      width = maxWidth;
    } else {
      width = Math.max(1, Math.round((width * maxWidth) / height));
      height = maxWidth;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  // Isi latar putih agar screenshot PNG transparan tidak berubah jadi hitam saat dikonversi ke JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
};

const compressImage = async (file: File, maxWidth = 840, quality = 0.68): Promise<string> => {
  // Jalur 1 (Tercepat & hemat RAM untuk HP Android/iOS): createImageBitmap
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      try {
        const result = drawSourceToCompressedJpeg(bitmap, bitmap.width, bitmap.height, maxWidth, quality);
        if (result && result.startsWith('data:image/')) {
          return result;
        }
      } finally {
        try { bitmap.close(); } catch { }
      }
    } catch {
      // Lanjut ke jalur ObjectURL / FileReader
    }
  }

  // Jalur 2 (Hemat memori di Safari/Chrome mobile): URL.createObjectURL
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const objUrl = URL.createObjectURL(file);
    try {
      const result = await new Promise<string>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const dataUrl = drawSourceToCompressedJpeg(img, img.naturalWidth || img.width, img.naturalHeight || img.height, maxWidth, quality);
          if (dataUrl && dataUrl.startsWith('data:image/')) resolve(dataUrl);
          else reject(new Error('Canvas gagal merender gambar'));
        };
        img.onerror = () => reject(new Error('Gagal memuat gambar via ObjectURL'));
        img.src = objUrl;
      });
      return result;
    } catch {
      // Lanjut ke jalur FileReader
    } finally {
      try { URL.revokeObjectURL(objUrl); } catch { }
    }
  }

  // Jalur 3 (Fallback universal): FileReader
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = String(event.target?.result || '');
      if (!rawDataUrl) {
        reject(new Error('File gambar kosong'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const dataUrl = drawSourceToCompressedJpeg(img, img.naturalWidth || img.width, img.naturalHeight || img.height, maxWidth, quality);
        if (dataUrl && dataUrl.startsWith('data:image/')) resolve(dataUrl);
        else reject(new Error('Canvas gagal merender gambar'));
      };
      img.onerror = () => reject(new Error('Format gambar tidak didukung browser untuk kompresi'));
      img.src = rawDataUrl;
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.readAsDataURL(file);
  });
};

// Kompresi progresif: dijamin menghasilkan base64 <= 220 KB (~165 KB biner) agar upload HP 4G/5G super cepat (< 3 detik)
const compressProofImageForMobile = async (file: File): Promise<string> => {
  const passes: Array<[number, number]> = [
    [840, 0.66],
    [680, 0.56],
    [540, 0.48],
    [440, 0.42]
  ];
  let best = '';
  for (const [dim, q] of passes) {
    const candidate = await compressImage(file, dim, q);
    if (candidate) {
      best = candidate;
      if (candidate.length <= 220000) {
        return candidate;
      }
    }
  }
  return best;
};

// =============================================================================
// HELPER FUNCTIONS & ATURAN VALIDASI STUDIO
// =============================================================================

/**
 * Format durasi menit menjadi label ramah pengguna (misal: 30 -> "30 Menit", 60 -> "60 Menit", 240 -> "4 Jam", 720 -> "12 Jam")
 */
export const formatDurationLabel = (mins?: number): string => {
  const num = Number(mins) || 0;
  if (num <= 0) return '60 Menit';
  if (num > 60 && num % 60 === 0) {
    return `${num / 60} Jam`;
  }
  return `${num} Menit`;
};

/**
 * Mendapatkan info kategori paket untuk filtering add-on & catatan khusus
 */
export const getPackageCategoryInfo = (pkg: { id?: string; category?: string; name?: string; note?: string; rawConfig?: any } | any) => {
  const id = (pkg?.id || '').toLowerCase();
  const cat = (pkg?.category || '').toLowerCase();

  // Catatan kotak info ℹ️ pada Form Booking kini 100% dinamis mengikuti kolom "Catatan Kaki & Info Form Booking" (note) di Admin Dashboard.
  // Jika admin mengosongkan kolom note pada paket di Dashboard, kotak info ℹ️ otomatis tidak tampil.
  const rawNote = (pkg?.rawConfig && typeof pkg.rawConfig === 'object' && 'note' in pkg.rawConfig)
    ? String(pkg.rawConfig.note || '')
    : (typeof pkg?.note === 'string' ? pkg.note : '');
  const dynamicNote = rawNote.trim().replace(/^\*+\s*/, '');

  if (cat === 'wedding' || id.startsWith('wedding-')) {
    return { key: 'wedding', label: 'Wedding & Prewedding', badge: 'Wedding Suite', note: dynamicNote };
  }
  if (cat === 'event-dokumentasi' || id.startsWith('event-')) {
    return { key: 'event-dokumentasi', label: 'Event Dokumentasi', badge: 'Event Suite', note: dynamicNote };
  }
  if (id.includes('outdoor') || cat.includes('outdoor')) {
    return { key: 'grad-outdoor', label: 'Wisuda Outdoor', badge: 'Wisuda Outdoor', note: dynamicNote };
  }
  if (id.includes('grad') || id.includes('wisuda') || cat === 'graduation') {
    return { key: 'grad-indoor', label: 'Wisuda Indoor', badge: 'Wisuda Indoor', note: dynamicNote };
  }
  if (id.includes('passfoto') || cat === 'pass-foto' || cat === 'passfoto') {
    return { key: 'pass-foto', label: 'Pass Foto', badge: 'Pass Foto', note: dynamicNote };
  }
  if (id.includes('self-') || id.includes('selfstudio') || cat === 'self-studio' || cat === 'selfstudio') {
    return { key: 'self-studio', label: 'Self Studio', badge: 'Self Studio', note: dynamicNote };
  }
  if (cat === 'group' || id.includes('group')) {
    return { key: 'group', label: 'Paket Group', badge: 'Group Studio', note: dynamicNote };
  }
  if (cat === 'family' || id.includes('family')) {
    return { key: 'family', label: 'Paket Family', badge: 'Family Studio', note: dynamicNote };
  }
  if (cat === 'birthday' || id.includes('birthday')) {
    return { key: 'birthday', label: 'Paket Birthday', badge: 'Birthday Studio', note: dynamicNote };
  }
  if (cat === 'maternity' || id.includes('maternity')) {
    return { key: 'maternity', label: 'Paket Maternity', badge: 'Maternity Studio', note: dynamicNote };
  }
  if (cat === 'personal' || id.includes('personal')) {
    return { key: 'personal', label: 'Paket Personal', badge: 'Personal Studio', note: dynamicNote };
  }
  if (cat === 'couple' || id.includes('couple')) {
    return { key: 'couple', label: 'Paket Couple', badge: 'Couple Studio', note: dynamicNote };
  }
  if (cat === 'prewedding' || cat === 'prewed' || id.includes('prewed')) {
    return { key: 'prewedding', label: 'Paket Prewedding', badge: 'Prewedding Suite', note: dynamicNote };
  }
  if (cat === 'undangan' || id.includes('undangan')) {
    return { key: 'undangan', label: 'Paket Undangan', badge: 'Undangan Digital', note: dynamicNote };
  }
  if (cat === 'sewa-studio' || id.includes('sewa')) {
    return { key: 'sewa-studio', label: 'Paket Sewa Studio', badge: 'Sewa Studio', note: dynamicNote };
  }
  return { key: cat, label: pkg.name, badge: 'Studio Foto', note: dynamicNote };
};

export interface PackagePastelTheme {
  key: string;
  categoryLabel: string;
  bg: string;
  hoverBg: string;
  border: string;
  activeBorder: string;
  text: string;
  badgeBg: string;
  badgeText: string;
  accent: string;
  dotColor: string;
  description: string;
}

/**
 * Palet Warna Pastel Harmonis & Mewah per Kategori Paket
 * Family wajib Pastel Pink sesuai permintaan user
 */
export const getPackagePastelTheme = (pkg?: { id?: string; category?: string; name?: string } | null): PackagePastelTheme => {
  if (!pkg) {
    return {
      key: 'default',
      categoryLabel: 'Studio Foto',
      bg: '#FAF8F5',
      hoverBg: '#F3EFEA',
      border: '#E8DDD6',
      activeBorder: '#6E856C',
      text: '#3A3A3A',
      badgeBg: '#F2E9E4',
      badgeText: '#5A4A42',
      accent: '#6E856C',
      dotColor: '#A9BCA7',
      description: 'Studio Foto'
    };
  }

  const categoryInfo = getPackageCategoryInfo({
    id: pkg.id || '',
    category: pkg.category || '',
    name: pkg.name || ''
  });

  const catKey = categoryInfo.key;

  switch (catKey) {
    case 'family':
      // Wajib Pastel Pink (Permintaan Khusus: paket family berlatar belakang pink pastel)
      return {
        key: 'family',
        categoryLabel: 'Family Studio',
        bg: '#FDF2F8',          // Soft pastel pink
        hoverBg: '#FCE7F3',     // Richer pastel pink
        border: '#FBCFE8',      // Pastel pink border
        activeBorder: '#F472B6',
        text: '#831843',        // Deep rose for perfect readability
        badgeBg: '#FCE7F3',
        badgeText: '#9D174D',
        accent: '#DB2777',
        dotColor: '#F472B6',
        description: 'Tema Pastel Pink Rose'
      };

    case 'grad-indoor':
      // Pastel Mint Herb / Soft Sage
      return {
        key: 'grad-indoor',
        categoryLabel: 'Wisuda Indoor',
        bg: '#F0F7F1',
        hoverBg: '#E4F0E6',
        border: '#CDE4D1',
        activeBorder: '#6E856C',
        text: '#224426',
        badgeBg: '#E4F1E6',
        badgeText: '#2D5A32',
        accent: '#527D56',
        dotColor: '#6E856C',
        description: 'Tema Pastel Mint Herb'
      };

    case 'grad-outdoor':
      // Pastel Sky Blue
      return {
        key: 'grad-outdoor',
        categoryLabel: 'Wisuda Outdoor',
        bg: '#F0F9FF',
        hoverBg: '#E0F2FE',
        border: '#BAE6FD',
        activeBorder: '#0284C7',
        text: '#075985',
        badgeBg: '#E0F2FE',
        badgeText: '#0369A1',
        accent: '#0284C7',
        dotColor: '#38BDF8',
        description: 'Tema Pastel Sky Blue'
      };

    case 'group':
      // Pastel Soft Lavender
      return {
        key: 'group',
        categoryLabel: 'Group Studio',
        bg: '#F5F3FF',
        hoverBg: '#EDE9FE',
        border: '#DDD6FE',
        activeBorder: '#7C3AED',
        text: '#5B21B6',
        badgeBg: '#EDE9FE',
        badgeText: '#6D28D9',
        accent: '#7C3AED',
        dotColor: '#A78BFA',
        description: 'Tema Pastel Lavender'
      };

    case 'maternity':
      // Pastel Warm Peach
      return {
        key: 'maternity',
        categoryLabel: 'Maternity Studio',
        bg: '#FFF7ED',
        hoverBg: '#FFEDD5',
        border: '#FED7AA',
        activeBorder: '#EA580C',
        text: '#9A3412',
        badgeBg: '#FFEDD5',
        badgeText: '#C2410C',
        accent: '#EA580C',
        dotColor: '#FB923C',
        description: 'Tema Pastel Warm Peach'
      };

    case 'personal':
      // Pastel Buttercream
      return {
        key: 'personal',
        categoryLabel: 'Personal Studio',
        bg: '#FFFBEB',
        hoverBg: '#FEF3C7',
        border: '#FDE68A',
        activeBorder: '#D97706',
        text: '#92400E',
        badgeBg: '#FEF3C7',
        badgeText: '#B45309',
        accent: '#D97706',
        dotColor: '#FBBF24',
        description: 'Tema Pastel Buttercream'
      };

    case 'couple':
      // Pastel Coral Blush
      return {
        key: 'couple',
        categoryLabel: 'Couple Studio',
        bg: '#FFF1F2',
        hoverBg: '#FFE4E6',
        border: '#FECDD3',
        activeBorder: '#E11D48',
        text: '#9F1239',
        badgeBg: '#FFE4E6',
        badgeText: '#BE123C',
        accent: '#E11D48',
        dotColor: '#FB7185',
        description: 'Tema Pastel Coral Blush'
      };

    case 'birthday':
      // Pastel Sunshine Lemon
      return {
        key: 'birthday',
        categoryLabel: 'Birthday Studio',
        bg: '#FEFCE8',
        hoverBg: '#FEF9C3',
        border: '#FEF08A',
        activeBorder: '#CA8A04',
        text: '#854D0E',
        badgeBg: '#FEF9C3',
        badgeText: '#A16207',
        accent: '#CA8A04',
        dotColor: '#FACC15',
        description: 'Tema Pastel Sunshine Lemon'
      };

    case 'wedding':
      // Pastel Champagne Rose Gold
      return {
        key: 'wedding',
        categoryLabel: 'Wedding & Prewed',
        bg: '#FDF6F3',
        hoverBg: '#F9ECE6',
        border: '#EBD6CE',
        activeBorder: '#A86452',
        text: '#6E3B2E',
        badgeBg: '#F5E5DD',
        badgeText: '#7C4A3A',
        accent: '#A86452',
        dotColor: '#B87C6A',
        description: 'Tema Pastel Champagne Rose'
      };

    case 'event-dokumentasi':
      // Pastel Dusty Sage Event Suite
      return {
        key: 'event-dokumentasi',
        categoryLabel: 'Event Dokumentasi',
        bg: '#F3F7F2',
        hoverBg: '#E9F2E7',
        border: '#CFE0CD',
        activeBorder: '#5C725A',
        text: '#2D452B',
        badgeBg: '#E6F0E4',
        badgeText: '#3A5A38',
        accent: '#5C725A',
        dotColor: '#6E856C',
        description: 'Tema Pastel Dusty Sage Event'
      };

    case 'prewedding':
      // Pastel Orchid Mauve
      return {
        key: 'prewedding',
        categoryLabel: 'Prewedding Suite',
        bg: '#FAF5FF',
        hoverBg: '#F3E8FF',
        border: '#E9D5FF',
        activeBorder: '#9333EA',
        text: '#6B21A8',
        badgeBg: '#F3E8FF',
        badgeText: '#7E22CE',
        accent: '#9333EA',
        dotColor: '#C084FC',
        description: 'Tema Pastel Orchid'
      };

    case 'pass-foto':
      // Pastel Ice Aqua / Cyan
      return {
        key: 'pass-foto',
        categoryLabel: 'Pass Foto',
        bg: '#F0FDFA',
        hoverBg: '#CCFBF1',
        border: '#99F6E4',
        activeBorder: '#0D9488',
        text: '#115E59',
        badgeBg: '#CCFBF1',
        badgeText: '#0F766E',
        accent: '#0D9488',
        dotColor: '#2DD4BF',
        description: 'Tema Pastel Mint Aqua'
      };

    case 'sewa-studio':
      // Pastel Warm Oat / Sand Taupe
      return {
        key: 'sewa-studio',
        categoryLabel: 'Sewa Studio',
        bg: '#FAF6F0',
        hoverBg: '#F3EDE2',
        border: '#E6D9C8',
        activeBorder: '#8D6E57',
        text: '#574235',
        badgeBg: '#EFE7DA',
        badgeText: '#785E48',
        accent: '#8D6E57',
        dotColor: '#A88870',
        description: 'Tema Pastel Warm Oat'
      };

    case 'undangan':
      // Pastel Almond Cream
      return {
        key: 'undangan',
        categoryLabel: 'Paket Undangan',
        bg: '#FAF7F2',
        hoverBg: '#F4EFE6',
        border: '#E9E0D3',
        activeBorder: '#7D7063',
        text: '#4A4036',
        badgeBg: '#EFE9DE',
        badgeText: '#6B5E51',
        accent: '#7D7063',
        dotColor: '#968574',
        description: 'Tema Pastel Almond'
      };

    case 'self-studio':
      // Pastel Dusty Sage Hamasa.Pict
      return {
        key: 'self-studio',
        categoryLabel: 'Self Studio',
        bg: '#F2F6F1',
        hoverBg: '#E5EDE3',
        border: '#C9DBC7',
        activeBorder: '#5E8763',
        text: '#2F4832',
        badgeBg: '#E5EDE3',
        badgeText: '#416345',
        accent: '#5E8763',
        dotColor: '#729B77',
        description: 'Tema Pastel Dusty Sage'
      };

    default:
      return {
        key: 'other',
        categoryLabel: 'Studio Foto',
        bg: '#FAF8F5',
        hoverBg: '#F3EFEA',
        border: '#E8DDD6',
        activeBorder: '#6E856C',
        text: '#3A3A3A',
        badgeBg: '#F2E9E4',
        badgeText: '#5A4A42',
        accent: '#6E856C',
        dotColor: '#A9BCA7',
        description: 'Tema Pastel Ivory'
      };
  }
};


/**
 * Menghitung batas maksimum background yang bisa dipilih berdasarkan jenis paket
 */
export const getPackageMaxBackdrops = (pkg: { id: string; category: string; name: string; description?: string; highlights?: string[]; backdropCount?: number; rawConfig?: any }): number => {
  // 1. Prioritas tertinggi: konfigurasi eksplisit / dinamis dari Dashboard (studioConfig.json)
  if (pkg?.backdropCount !== undefined && pkg?.backdropCount !== null) {
    return pkg.backdropCount;
  }
  const fromRawConfig = parsePackageBackdropCount((pkg as any)?.rawConfig);
  if (fromRawConfig !== undefined) {
    return fromRawConfig;
  }
  const fromPkgObj = parsePackageBackdropCount(pkg);
  if (fromPkgObj !== undefined) {
    return fromPkgObj;
  }
  const fullPkg = PACKAGES.find(p => p.id === pkg.id);
  if (fullPkg && fullPkg.backdropCount !== undefined && fullPkg.backdropCount !== null) {
    return fullPkg.backdropCount;
  }

  const id = (pkg?.id || '').toLowerCase();
  const cat = (pkg?.category || '').toLowerCase();
  const name = (pkg?.name || '').toLowerCase();

  if (
    id === 'grad-bundling-ultimate-1' ||
    name.includes('bundling smart 1') ||
    name === 'bundling 1 ——ultimate scholar 1' ||
    name === 'ultimate scholar 1 (graduation bundling)'
  ) {
    return 1;
  }

  if (id.includes('self') || cat === 'self-studio' || cat === 'pass-foto' || id.includes('passfoto') || cat === 'undangan') {
    return 1;
  }

  // 2. Cek teks resmi 1 background / 2 background pada description & highlights (cek "1 background" dulu agar tidak kalah oleh nama paket)
  const desc = (pkg?.description || '').toLowerCase();
  const highlights = (pkg?.highlights || []).map((h: any) => String(h || '').toLowerCase()).join(' ');
  const combinedSpec = `${desc} ${highlights}`;
  if (/\b2\s*(?:background|backdrop|latar|bg)\b/i.test(combinedSpec)) {
    return 2;
  }
  if (/\b1\s*(?:background|backdrop|latar|bg)\b/i.test(combinedSpec)) {
    return 1;
  }

  // 3. Fallback heuristik khusus nama paket 2-background resmi (TIDAK termasuk paket 1-background seperti Signature Squad, Royal Ensemble, Imperial Union, Sweet Light)
  if (
    name.includes('signature squad') ||
    name.includes('royal ensemble') ||
    name.includes('imperial union') ||
    name.includes('sweet light') ||
    name.includes('sweet promise') ||
    name.includes('prewed bundling 1') ||
    name.includes('family group 1')
  ) {
    return 1;
  }

  const isPaket2OrHigher = (
    name.includes('paket 2') || name.includes('paket 3') || name.includes('paket 4') ||
    name.includes('(family 2') || name.includes('(personal 2') || name.includes('(couple 2') ||
    name.includes('(graduation indoor 2') || name.includes('(graduation indoor 3') || name.includes('(graduation indoor 4') ||
    name.includes('(graduation 2') || name.includes('(graduation 3') || name.includes('(graduation 4') ||
    name.includes('(maternity 2') ||
    name.includes('(prewed 2') || name.includes('(prewed 3') || name.includes('(prewed 4') ||
    name.includes('bundling smart 2') || name.includes('prewed bundling 2') ||
    name.includes('family group 2') || name.includes('hourly 2') ||
    name.includes('silver') || name.includes('gold') || name.includes('platinum') ||
    name.includes('supreme') || name.includes('infinity') || name.includes('triumph') || name.includes('apex') ||
    name.includes('happy nest') || name.includes('opulent shot') || name.includes('golden motherhood') ||
    name.includes('sweet memories') || name.includes('velvet romance') ||
    name.includes('sweet luxe') || name.includes('glow sweet') ||
    name.includes('ultimate') || name.includes('romantic deluxe')
  );

  return isPaket2OrHigher ? 2 : 1;
};

/**
 * Menghitung jumlah slot waktu indoor 30-menit yang dibutuhkan (1 slot = 30 Menit, 2 slot = 60 Menit).
 * Paket 2 Background ATAU paket 1 Background dengan durasi > 30 menit (misal 40-55 menit seperti Signature Squad, Royal Ensemble, Imperial Union, Family Group 1, Sweet Promise)
 * mengalokasikan 2 slot berturut-turut (60 menit) agar jadwal studio tidak tumpang tindih.
 */
export const getPackageIndoorSlotsCount = (pkg: any): 1 | 2 => {
  if (!pkg) return 1;
  const id = String(pkg.id || '').toLowerCase();
  const cat = String(pkg.category || '').toLowerCase();
  const name = String(pkg.name || '').toLowerCase();

  const isSelf = cat === 'self-studio' || cat === 'selfstudio' || id.includes('self') || name.includes('self');
  if (isSelf) return 1;

  const isPass = cat === 'pass-foto' || id.includes('passfoto') || name.includes('pass foto');
  if (isPass) return 1;

  const isOutdoor = cat === 'grad-outdoor' || cat === 'graduation-outdoor' || cat === 'wedding' || cat === 'event-dokumentasi';
  if (isOutdoor) return 1;

  const maxBg = getPackageMaxBackdrops(pkg);
  if (maxBg > 1) return 2;

  const durMin = Number(pkg.durationMinutes) || 0;
  if (durMin > 30) return 2;

  return 1;
};

/**
 * Validasi bentrok fisik antar background untuk 1 klien yang memilih 2 background
 */
export const isConflictingBackdrop = (idA: string, idB: string): boolean => {
  if (!idA || !idB || idA === idB) return false;
  const a = idA.toLowerCase();
  const b = idB.toLowerCase();

  // 1. Aturan dinamis dari studioConfig / BACKGROUND_CONFLICT_RULES
  const rules = (studioConfig as any).backgroundConflictRules || BACKGROUND_CONFLICT_RULES || [];
  for (const r of rules) {
    if (r.active === false) continue;
    if (r.scope === 'slot') continue; // hanya berlaku di bentrok slot jam bersamaan, bukan 1 sesi
    const rA = String(r.backgroundIdA || '').toLowerCase();
    const rB = String(r.backgroundIdB || '').toLowerCase();
    if ((a === rA && b === rB) || (a === rB && b === rA)) {
      return true;
    }
  }

  // 2. Aturan dinamis dari properti incompatibleWith pada objek background
  const allBgs = (studioConfig.backgrounds || []) as any[];
  const objA = allBgs.find(bg => String(bg.id).toLowerCase() === a);
  if (objA && Array.isArray(objA.incompatibleWith)) {
    if (objA.incompatibleWith.some((inc: string) => String(inc).toLowerCase() === b)) {
      return true;
    }
  }
  const objB = allBgs.find(bg => String(bg.id).toLowerCase() === b);
  if (objB && Array.isArray(objB.incompatibleWith)) {
    if (objB.incompatibleWith.some((inc: string) => String(inc).toLowerCase() === a)) {
      return true;
    }
  }

  // 3. Fallback default: Studio 2: Coklat vs Cream bentrok panggung yang sama (mutually exclusive)
  const isC2CoklatA = a.includes('coklat') || a.includes('cokelat') || a.includes('brown') || a.includes('window') || a.includes('jendela');
  const isC2CreamA = a.includes('cream') || a.includes('krem') || a.includes('cozy');
  const isC2CoklatB = b.includes('coklat') || b.includes('cokelat') || b.includes('brown') || b.includes('window') || b.includes('jendela');
  const isC2CreamB = b.includes('cream') || b.includes('krem') || b.includes('cozy');
  if ((isC2CoklatA && isC2CreamB) || (isC2CreamA && isC2CoklatB)) {
    return true;
  }

  return false;
};

export const getBackdropConflictReason = (idA: string, idB: string): string => {
  if (!idA || !idB || idA === idB) return '';
  const a = idA.toLowerCase();
  const b = idB.toLowerCase();

  const rules = (studioConfig as any).backgroundConflictRules || BACKGROUND_CONFLICT_RULES || [];
  for (const r of rules) {
    if (r.active === false) continue;
    const rA = String(r.backgroundIdA || '').toLowerCase();
    const rB = String(r.backgroundIdB || '').toLowerCase();
    if ((a === rA && b === rB) || (a === rB && b === rA)) {
      return r.reason || 'Kedua background ini berada di area panggung/ruangan yang sama sehingga tidak bisa dipilih bersamaan.';
    }
  }

  const allBgs = (studioConfig.backgrounds || []) as any[];
  const objA = allBgs.find(bg => String(bg.id).toLowerCase() === a);
  if (objA && objA.clashReason) return objA.clashReason;
  const objB = allBgs.find(bg => String(bg.id).toLowerCase() === b);
  if (objB && objB.clashReason) return objB.clashReason;

  return 'Kedua background ini berada di area panggung yang sama sehingga tidak bisa dipilih bersamaan.';
};

export interface Studio2BackdropAvailabilityResult {
  availableIds: string[];
  availableNames: string[];
  lockedReasons: { [id: string]: string };
}

/**
 * Logika Pengecekan Ketersediaan Background Studio 2 (Paket 1 / 1 Background per Klien)
 * 
 * Aturan:
 * 1. Kapasitas: Maksimal 3 klien dalam 1 slot jam.
 * 2. Kuota per Background: 1 background hanya bisa dipilih maksimal 1 kali per jam slot (tidak bisa dipakai 2 klien berbeda).
 * 3. Bentrok Posisi Panggung: Coklat Jendela ⇄ Tematik Cream (panggung sama).
 * 4. Putih & Abu-abu masing-masing memiliki kuota 1x per slot dan boleh digabung oleh 1 klien.
 */
export const getAvailableBackgroundsStudio2 = (
  existingBookings: string[] = []
): Studio2BackdropAvailabilityResult => {
  const STUDIO_2_BGS = [
    { id: 'c2-hitam', name: 'Hitam' },
    { id: 'c2-putih', name: 'Putih' },
    { id: 'c2-abu', name: 'Abu-abu' },
    { id: 'c2-coklat-jendela', name: 'Coklat Jendela' },
    { id: 'c2-tematik-cream', name: 'Tematik Cream' }
  ];

  const bookedSet = new Set<string>();
  let hasBookedHitam = false;
  let hasBookedPutih = false;
  let hasBookedAbu = false;
  let hasBookedCoklat = false;
  let hasBookedCream = false;

  existingBookings.forEach(raw => {
    const str = String(raw || '').toLowerCase();
    if (str.includes('pass foto') || str.includes('passfoto')) return;
    if (str.includes('hitam')) {
      hasBookedHitam = true;
      bookedSet.add('c2-hitam');
    }
    if (str.includes('putih')) {
      hasBookedPutih = true;
      bookedSet.add('c2-putih');
    }
    if (str.includes('abu')) {
      hasBookedAbu = true;
      bookedSet.add('c2-abu');
      bookedSet.add('c2-abu-abu');
    }
    if (str.includes('coklat') || str.includes('cokelat')) {
      hasBookedCoklat = true;
      bookedSet.add('c2-coklat-jendela');
    }
    if (str.includes('cream') || str.includes('krem')) {
      hasBookedCream = true;
      bookedSet.add('c2-tematik-cream');
    }
  });

  const availableIds: string[] = [];
  const availableNames: string[] = [];
  const lockedReasons: { [id: string]: string } = {};

  STUDIO_2_BGS.forEach(bg => {
    const isDirectlyBooked = bookedSet.has(bg.id) || (bg.id === 'c2-abu' && bookedSet.has('c2-abu-abu'));
    let isClashed = false;
    let clashReason = '';

    if (isDirectlyBooked) {
      lockedReasons[bg.id] = `Sudah dipilih oleh klien lain di jam ini`;
      if (bg.id === 'c2-abu') lockedReasons['c2-abu-abu'] = lockedReasons[bg.id];
      return;
    }

    // 1. Dynamic check dari backgroundConflictRules (Studio 2)
    const dynamicRules = ((studioConfig as any).backgroundConflictRules || [])
      .filter((r: any) => r.active !== false && r.scope !== 'session');
    for (const r of dynamicRules) {
      if (r.branch && r.branch !== 'all' && r.branch !== 'cabang-2') continue;
      const targetId = r.backgroundIdA === bg.id ? r.backgroundIdB : r.backgroundIdB === bg.id ? r.backgroundIdA : null;
      if (targetId && (bookedSet.has(targetId) || (targetId === 'c2-abu' && bookedSet.has('c2-abu-abu')))) {
        isClashed = true;
        const otherName = (STUDIO_2_BGS.find(b => b.id === targetId) || { name: targetId }).name;
        clashReason = r.reason || `Tidak tersedia (bentrok dengan ${otherName} yang sedang terpakai)`;
        break;
      }
    }

    // 2. Fallback: Bentrok Posisi Panggung Coklat vs Cream
    if (!isClashed) {
      if (bg.id === 'c2-tematik-cream' && hasBookedCoklat) {
        isClashed = true;
        clashReason = 'Tidak tersedia (bentrok panggung dengan Coklat Jendela yang sedang terpakai)';
      } else if (bg.id === 'c2-coklat-jendela' && hasBookedCream) {
        isClashed = true;
        clashReason = 'Tidak tersedia (bentrok panggung dengan Tematik Cream yang sedang terpakai)';
      }
    }

    if (isClashed) {
      lockedReasons[bg.id] = clashReason;
      if (bg.id === 'c2-abu') lockedReasons['c2-abu-abu'] = clashReason;
    } else {
      availableIds.push(bg.id);
      if (bg.id === 'c2-abu') availableIds.push('c2-abu-abu');
      availableNames.push(bg.name);
    }
  });

  return {
    availableIds,
    availableNames,
    lockedReasons
  };
};

export interface BackgroundQuotaStatus {
  id: string;
  name: string;
  maxQuota: number;
  usedCount: number;
  remainingQuota: number;
  isAvailable: boolean;
  status: 'Tersedia' | 'Tidak Tersedia';
  reason?: string;
  group?: string;
}

export interface Paket2AvailabilityResult {
  availableIds: string[];
  availableNames: string[];
  backgrounds: { [id: string]: BackgroundQuotaStatus };
  lockedReasons: { [id: string]: string };
  remainingQuotas: {
    hitam: number;
    putih: number;
    abu: number;
    coklat: number;
    cream: number;
  };
}

/**
 * Logika Validasi Ketersediaan Background Studio 2 (Paket 2 / 2 Background per Klien)
 */
export const checkPaket2Availability = (
  existingBookings: string[] = []
): Paket2AvailabilityResult => {
  const usageCounts: { [id: string]: number } = {
    'c2-hitam': 0,
    'c2-putih': 0,
    'c2-abu': 0,
    'c2-coklat-jendela': 0,
    'c2-tematik-cream': 0
  };

  existingBookings.forEach(booking => {
    const text = String(booking || '').toLowerCase();
    if (text.includes('pass foto') || text.includes('passfoto')) return;

    if (text.includes('hitam')) usageCounts['c2-hitam'] += 1;
    if (text.includes('putih')) usageCounts['c2-putih'] += 1;
    if (text.includes('abu')) usageCounts['c2-abu'] += 1;
    if (text.includes('coklat') || text.includes('cokelat')) usageCounts['c2-coklat-jendela'] += 1;
    if (text.includes('cream') || text.includes('krem')) usageCounts['c2-tematik-cream'] += 1;
  });

  const usedHitam = usageCounts['c2-hitam'];
  const usedCoklat = usageCounts['c2-coklat-jendela'];
  const usedPutih = usageCounts['c2-putih'];
  const usedAbu = usageCounts['c2-abu'];
  const usedCream = usageCounts['c2-tematik-cream'];

  const remainingHitam = Math.max(0, 1 - usedHitam);
  const remainingPutih = Math.max(0, 1 - usedPutih);
  const remainingAbu = Math.max(0, 1 - usedAbu);
  const remainingCoklat = (usedCoklat > 0 || usedCream > 0) ? 0 : 1;
  const remainingCream = (usedCream > 0 || usedCoklat > 0) ? 0 : 1;

  const BG_DEFINITIONS = [
    { id: 'c2-hitam', name: 'Hitam', maxQuota: 1, used: usedHitam, remaining: remainingHitam },
    { id: 'c2-putih', name: 'Putih', maxQuota: 1, used: usedPutih, remaining: remainingPutih },
    { id: 'c2-abu', name: 'Abu-abu', maxQuota: 1, used: usedAbu, remaining: remainingAbu },
    { id: 'c2-coklat-jendela', name: 'Coklat Jendela', maxQuota: 1, used: usedCoklat, remaining: remainingCoklat },
    { id: 'c2-tematik-cream', name: 'Tematik Cream', maxQuota: 1, used: usedCream, remaining: remainingCream }
  ];

  const availableIds: string[] = [];
  const availableNames: string[] = [];
  const backgrounds: { [id: string]: BackgroundQuotaStatus } = {};
  const lockedReasons: { [id: string]: string } = {};

  BG_DEFINITIONS.forEach(bg => {
    const isAvailable = bg.remaining > 0;
    const status: 'Tersedia' | 'Tidak Tersedia' = isAvailable ? 'Tersedia' : 'Tidak Tersedia';
    let reason: string | undefined = undefined;

    if (!isAvailable) {
      if (bg.id === 'c2-coklat-jendela' && usedCream > 0 && usedCoklat === 0) {
        reason = 'Area panggung sama dengan Tematik Cream (sudah dipilih di jam ini)';
      } else if (bg.id === 'c2-tematik-cream' && usedCoklat > 0 && usedCream === 0) {
        reason = 'Area panggung sama dengan Coklat Jendela (sudah dipilih di jam ini)';
      } else {
        reason = `Sudah dipilih oleh klien lain di jam ini`;
      }
      lockedReasons[bg.id] = reason;
      if (bg.id === 'c2-abu') lockedReasons['c2-abu-abu'] = reason;
    } else {
      availableIds.push(bg.id);
      if (bg.id === 'c2-abu') availableIds.push('c2-abu-abu');
      availableNames.push(bg.name);
    }

    backgrounds[bg.id] = {
      id: bg.id,
      name: bg.name,
      maxQuota: bg.maxQuota,
      usedCount: bg.used,
      remainingQuota: bg.remaining,
      isAvailable: isAvailable,
      status: status,
      reason: reason
    };
    if (bg.id === 'c2-abu') {
      backgrounds['c2-abu-abu'] = backgrounds[bg.id];
    }
  });

  return {
    availableIds,
    availableNames,
    backgrounds,
    lockedReasons,
    remainingQuotas: {
      hitam: remainingHitam,
      putih: remainingPutih,
      abu: remainingAbu,
      coklat: remainingCoklat,
      cream: remainingCream
    }
  };
};

export interface DualDynamicAvailabilityResult {
  availableIds: string[];
  availableNames: string[];
  backgrounds: { [id: string]: BackgroundQuotaStatus };
  lockedReasons: { [id: string]: string };
  groupStats: {
    grup1_HitamCoklat: { used: number; max: number; remaining: number };
    grup2_PutihAbu: { used: number; max: number; remaining: number };
    grup3_Cream: { used: number; max: number; remaining: number };
  };
  remainingQuotas: {
    hitam: number;
    putih: number;
    abu: number;
    coklat: number;
    cream: number;
  };
}

/**
 * Logika Validasi Ketersediaan Background Studio 2 (Dinoyo) Sesuai Standar Resmi:
 * 1. Single-Use per Slot: Setiap background (Hitam, Putih, Abu-abu, Coklat Jendela, Tematik Cream)
 *    hanya bisa dipilih maksimal 1 kali dalam 1 slot jam yang sama.
 * 2. Mutual Exclusion (Bentrok Fisik Panggung):
 *    - Background Coklat Jendela dan Tematik Cream berbagi panggung yang sama.
 *      Jika Coklat Jendela terpakai -> Tematik Cream otomatis Tidak Tersedia (dan sebaliknya).
 * 3. Background Putih, Abu-abu, dan Hitam memiliki kuota mandiri 1x per slot.
 *    - 1 klien diperbolehkan memilih kombinasi Putih + Abu-abu dalam satu pemesanan (paket 2 background).
 */
export const checkDualDynamicAvailability = (
  existingBookings: string[] = []
): DualDynamicAvailabilityResult => {
  // 1. Ekstrak Jumlah Pemakaian Tiap Background dari Reservasi yang Ada
  const usageCounts: { [id: string]: number } = {
    'c2-hitam': 0,
    'c2-putih': 0,
    'c2-abu': 0,
    'c2-coklat-jendela': 0,
    'c2-tematik-cream': 0
  };

  existingBookings.forEach(booking => {
    const text = String(booking || '').toLowerCase();
    if (text.includes('pass foto') || text.includes('passfoto')) return;

    // Hitung Pemakaian Hitam
    if (text.includes('hitam')) {
      usageCounts['c2-hitam'] += 1;
    }

    // Hitung Pemakaian Putih
    if (text.includes('putih')) {
      usageCounts['c2-putih'] += 1;
    }

    // Hitung Pemakaian Abu-abu
    if (text.includes('abu')) {
      usageCounts['c2-abu'] += 1;
    }

    // Hitung Pemakaian Coklat
    if (text.includes('coklat') || text.includes('cokelat')) {
      usageCounts['c2-coklat-jendela'] += 1;
    }

    // Hitung Pemakaian Cream
    if (text.includes('cream') || text.includes('krem')) {
      usageCounts['c2-tematik-cream'] += 1;
    }
  });

  const usedHitam = usageCounts['c2-hitam'];
  const usedCoklat = usageCounts['c2-coklat-jendela'];
  const usedPutih = usageCounts['c2-putih'];
  const usedAbu = usageCounts['c2-abu'];
  const usedCream = usageCounts['c2-tematik-cream'];

  // =========================================================================
  // 2. Perhitungan Ketersediaan Background Studio 2 (Single-Use & Mutual Exclusion)
  // =========================================================================
  const remainingHitam = usedHitam > 0 ? 0 : 1;
  const remainingPutih = usedPutih > 0 ? 0 : 1;
  const remainingAbu = usedAbu > 0 ? 0 : 1;

  // Mutual exclusion: Coklat vs Cream (Panggung yang sama)
  const remainingCoklat = (usedCoklat > 0 || usedCream > 0) ? 0 : 1;
  const remainingCream = (usedCream > 0 || usedCoklat > 0) ? 0 : 1;

  // =========================================================================
  // 3. Struktur Output Ketersediaan untuk UI
  // =========================================================================
  const BG_DEFINITIONS = [
    { id: 'c2-hitam', name: 'Hitam', maxQuota: 1, used: usedHitam, remaining: remainingHitam, group: 'Studio 2 Set A' },
    { id: 'c2-putih', name: 'Putih', maxQuota: 1, used: usedPutih, remaining: remainingPutih, group: 'Studio 2 Set B' },
    { id: 'c2-abu', name: 'Abu-abu', maxQuota: 1, used: usedAbu, remaining: remainingAbu, group: 'Studio 2 Set C' },
    { id: 'c2-coklat-jendela', name: 'Coklat Jendela', maxQuota: 1, used: usedCoklat, remaining: remainingCoklat, group: 'Studio 2 Set D (Panggung 1)' },
    { id: 'c2-tematik-cream', name: 'Tematik Cream', maxQuota: 1, used: usedCream, remaining: remainingCream, group: 'Studio 2 Set D (Panggung 1)' }
  ];

  const availableIds: string[] = [];
  const availableNames: string[] = [];
  const backgrounds: { [id: string]: BackgroundQuotaStatus } = {};
  const lockedReasons: { [id: string]: string } = {};

  BG_DEFINITIONS.forEach(bg => {
    const isAvailable = bg.remaining > 0;
    const status: 'Tersedia' | 'Tidak Tersedia' = isAvailable ? 'Tersedia' : 'Tidak Tersedia';
    let reason: string | undefined = undefined;

    if (!isAvailable) {
      if (bg.id === 'c2-coklat-jendela' && usedCream > 0 && usedCoklat === 0) {
        reason = 'Area panggung sama dengan Tematik Cream (terpakai di jam ini)';
      } else if (bg.id === 'c2-tematik-cream' && usedCoklat > 0 && usedCream === 0) {
        reason = 'Area panggung sama dengan Coklat Jendela (terpakai di jam ini)';
      } else {
        reason = `Sudah dipilih oleh klien lain di jam ini`;
      }
      lockedReasons[bg.id] = reason;
      if (bg.id === 'c2-abu') lockedReasons['c2-abu-abu'] = reason;
    } else {
      availableIds.push(bg.id);
      if (bg.id === 'c2-abu') availableIds.push('c2-abu-abu');
      availableNames.push(bg.name);
    }

    backgrounds[bg.id] = {
      id: bg.id,
      name: bg.name,
      group: bg.group,
      maxQuota: bg.maxQuota,
      usedCount: bg.used,
      remainingQuota: bg.remaining,
      isAvailable: isAvailable,
      status: status,
      reason: reason
    };
    if (bg.id === 'c2-abu') {
      backgrounds['c2-abu-abu'] = backgrounds[bg.id];
    }
  });

  return {
    availableIds,
    availableNames,
    backgrounds,
    lockedReasons,
    groupStats: {
      grup1_HitamCoklat: { used: usedHitam + usedCoklat, max: 2, remaining: remainingHitam + remainingCoklat },
      grup2_PutihAbu: { used: usedPutih + usedAbu, max: 2, remaining: remainingPutih + remainingAbu },
      grup3_Cream: { used: usedCream, max: 1, remaining: remainingCream }
    },
    remainingQuotas: {
      hitam: remainingHitam,
      putih: remainingPutih,
      abu: remainingAbu,
      coklat: remainingCoklat,
      cream: remainingCream
    }
  };
};

// =============================================================================
// SISTEM PENJADWALAN BERGANTIAN (ROTASI) BACKGROUND PAKET 2 (60 MENIT = 2 x 30M)
// =============================================================================
// Paket 2 Background (60 menit) menggunakan 2 background berbeda secara bergantian
// (30 menit pertama di Background A, 30 menit kedua di Background B).
// Oleh karena itu, hingga 2 klien Paket 2 di jam yang sama dapat saling bertukar
// background yang sama tanpa bentrok fisik (contoh: Klien 1 Putih -> Coklat,
// Klien 2 Coklat -> Putih). Aturan panggung bersama (Coklat <-> Cream di Studio 2,
// Limbo <-> Putih Tengah di Studio 1) tetap berlaku lintas klien.

export type BackdropScheduleJob =
  | { type: 'single'; slot: 's1' | 's2'; key: string }
  | { type: 'half'; slot: 's1' | 's2'; keys: [string, string] }
  | { type: 'pair'; keys: [string, string] };

export const getCanonicalBackdropKeyForBranch = (
  rawTextOrId: string,
  branch: StudioBranch | string,
  catalogList: Array<{ id: string; name: string }> = []
): string => {
  const lower = String(rawTextOrId || '').trim().toLowerCase();
  if (!lower || lower === '-') return '';
  const isStudio2 = String(branch).toLowerCase().includes('2') || String(branch).toLowerCase().includes('dinoyo');

  if (isStudio2) {
    if (lower === 'c2-coklat-jendela' || lower.includes('coklat') || lower.includes('cokelat') || lower.includes('brown') || lower.includes('jendela') || lower.includes('window')) return 'coklat';
    if (lower === 'c2-tematik-cream' || lower.includes('cream') || lower.includes('krem') || lower.includes('cozy')) return 'cream';
    if (lower === 'c2-hitam' || lower.includes('hitam') || lower.includes('black') || lower.includes('noir')) return 'hitam';
    if (lower === 'c2-abu' || lower === 'c2-abu-abu' || lower.includes('abu') || lower.includes('grey') || lower.includes('gray') || lower.includes('misty')) return 'abu';
    if (lower === 'c2-putih' || lower.includes('putih') || lower.includes('white')) return 'putih';
    if (lower.includes('biru') || lower.includes('blue')) return 'biru';
    return lower;
  }

  // Studio 1: bedakan secara presisi setiap background studio & custom dashboard (100% selaras dengan Apps Script)
  if (lower.includes('limbo')) return 'limbo';
  if (lower.includes('putih tengah') || lower.includes('putih-tengah')) return 'putih-tengah';
  if (lower.includes('putih jendela') || lower.includes('putih-jendela') || lower.includes('classic white window') || lower === 'putih-tematik') return 'putih-jendela';
  if (lower.includes('ivory mediterania') || lower.includes('ivory-mediterania')) return 'ivory-mediterania';
  if (lower.includes('hijau pastel') || lower.includes('hijau-pastel')) return 'hijau-pastel';
  if (lower.includes('black noir') || lower.includes('hitam') || lower === 'hitam-list') return 'hitam';
  if (lower.includes('amber wood') || lower === 'coklat-tematik') return 'amber-wood';
  if (lower.includes('list white panel') || lower.includes('white panel') || lower === 'putih-list') return 'white-panel';
  if (lower.includes('cream') || lower.includes('krem')) return 'cream';

  const matched = catalogList.find(
    b => b.id.toLowerCase() === lower || b.name.toLowerCase() === lower
  );
  if (matched) {
    const matchedNameLower = matched.name.toLowerCase();
    if (matchedNameLower.includes('limbo')) return 'limbo';
    if (matchedNameLower.includes('ivory mediterania')) return 'ivory-mediterania';
    return matched.id.toLowerCase();
  }
  return lower;
};

export const extractBookingBackdropKeys = (
  rawBookingStr: string,
  branch: StudioBranch | string,
  catalogList: Array<{ id: string; name: string }> = []
): string[] => {
  const str = String(rawBookingStr || '').trim();
  const lower = str.toLowerCase();
  if (!lower || lower === '-' || lower.includes('pass foto') || lower.includes('passfoto')) {
    return [];
  }

  const isStudio2 = String(branch).toLowerCase().includes('2') || String(branch).toLowerCase().includes('dinoyo');
  if (isStudio2) {
    const found: string[] = [];
    if (lower.includes('hitam') || lower.includes('black') || lower.includes('noir')) found.push('hitam');
    if (lower.includes('putih') || lower.includes('white')) found.push('putih');
    if (lower.includes('abu') || lower.includes('grey') || lower.includes('gray') || lower.includes('misty')) found.push('abu');
    if (lower.includes('coklat') || lower.includes('cokelat') || lower.includes('brown') || lower.includes('jendela') || lower.includes('window')) found.push('coklat');
    if (lower.includes('cream') || lower.includes('krem') || lower.includes('cozy')) found.push('cream');
    if (lower.includes('biru') || lower.includes('blue')) found.push('biru');
    return found;
  }

  // Studio 1: pisahkan format "Background 1: X & Background 2: Y" atau "X & Y"
  const segments = str
    .split(/\s*(?:&|,|\+|\/|\bdan\b)\s*/i)
    .map(part => part.replace(/^background\s*\d+\s*:\s*/i, '').trim())
    .filter(Boolean);

  const keys: string[] = [];
  for (const seg of segments) {
    const k = getCanonicalBackdropKeyForBranch(seg, branch, catalogList);
    if (k && !keys.includes(k)) {
      keys.push(k);
    }
  }
  return keys;
};

export const canScheduleAlternatingJobs = (jobs: BackdropScheduleJob[]): boolean => {
  const usedS1 = new Set<string>();
  const usedS2 = new Set<string>();

  // Urutkan job paling ketat terlebih dahulu (single -> half -> pair) agar backtracking optimal
  const ordered = [...jobs].sort((a, b) => {
    const rank = (j: BackdropScheduleJob) => (j.type === 'single' ? 0 : j.type === 'half' ? 1 : 2);
    return rank(a) - rank(b);
  });

  const backtrack = (idx: number): boolean => {
    if (idx >= ordered.length) return true;
    const job = ordered[idx];

    if (job.type === 'single') {
      const targetSet = job.slot === 's1' ? usedS1 : usedS2;
      if (targetSet.has(job.key)) return false;
      targetSet.add(job.key);
      const ok = backtrack(idx + 1);
      targetSet.delete(job.key);
      return ok;
    }

    if (job.type === 'half') {
      const targetSet = job.slot === 's1' ? usedS1 : usedS2;
      for (const k of job.keys) {
        if (!targetSet.has(k)) {
          targetSet.add(k);
          if (backtrack(idx + 1)) {
            targetSet.delete(k);
            return true;
          }
          targetSet.delete(k);
        }
      }
      return false;
    }

    // job.type === 'pair': rotasi 2 background di 2 sub-slot (A di s1 & B di s2, ATAU B di s1 & A di s2)
    const [a, b] = job.keys;
    if (!usedS1.has(a) && !usedS2.has(b)) {
      usedS1.add(a);
      usedS2.add(b);
      if (backtrack(idx + 1)) {
        usedS1.delete(a);
        usedS2.delete(b);
        return true;
      }
      usedS1.delete(a);
      usedS2.delete(b);
    }
    if (!usedS1.has(b) && !usedS2.has(a)) {
      usedS1.add(b);
      usedS2.add(a);
      if (backtrack(idx + 1)) {
        usedS1.delete(b);
        usedS2.delete(a);
        return true;
      }
      usedS1.delete(b);
      usedS2.delete(a);
    }
    return false;
  };

  return backtrack(0);
};

export interface AlternatingBackdropCheckResult {
  isAvailable: boolean;
  reason?: string;
  isSharedRotation?: boolean;
  sharedNote?: string;
}

export const evaluateAlternatingBackdropAvailability = (params: {
  branch: StudioBranch | string;
  startSlot: string;
  slotBackdrops: { [slot: string]: string[] };
  availableBackdrops: Array<{ id: string; name: string }>;
  maxBackdrops: number;
  requiredSlotsCount?: number;
  selectedBackdropIds: string[];
  candidateBackdropId: string;
  rotationSettings?: Partial<BackdropRotationBranchSettings>;
}): AlternatingBackdropCheckResult => {
  const {
    branch,
    startSlot,
    slotBackdrops,
    availableBackdrops,
    maxBackdrops,
    requiredSlotsCount,
    selectedBackdropIds,
    candidateBackdropId,
    rotationSettings
  } = params;
  const effectiveSlotsCount = requiredSlotsCount || (maxBackdrops > 1 ? 2 : 1);

  const resolvedRotation = {
    ...getBackdropRotationSettings(undefined, String(branch)),
    ...(rotationSettings || {})
  };
  const rotationEnabled = resolvedRotation.enabled !== false;
  const allowPaket1WithPaket2 = resolvedRotation.allowPaket1WithPaket2 !== false;
  const showBadge = resolvedRotation.showBadge !== false;
  const excludedKeys = new Set<string>(
    (resolvedRotation.excludedBackdropIds || [])
      .map(id => getCanonicalBackdropKeyForBranch(id, branch, availableBackdrops))
      .filter(Boolean)
  );

  const s1 = normalizeSlotTime(startSlot);
  const s2 = s1 ? calculateEndTime(s1, 30) : '';
  const isStudio2 = String(branch).toLowerCase().includes('2') || String(branch).toLowerCase().includes('dinoyo');
  const candidateObj = availableBackdrops.find(b => b.id === candidateBackdropId);
  const candidateKey = getCanonicalBackdropKeyForBranch(
    candidateObj ? candidateObj.id : candidateBackdropId,
    branch,
    availableBackdrops
  );

  if (!candidateKey) return { isAvailable: true };

  // 1. Rekonstruksi daftar job booking aktif pada jendela 60 menit [s1, s2]
  const rawS1 = slotBackdrops[s1] || [];
  const rawS2 = s2 ? (slotBackdrops[s2] || []) : [];

  const pairCountsS1 = new Map<string, { keys: [string, string]; count: number }>();
  const pairCountsS2 = new Map<string, { keys: [string, string]; count: number }>();
  const existingJobs: BackdropScheduleJob[] = [];

  rawS1.forEach(raw => {
    const keys = extractBookingBackdropKeys(raw, branch, availableBackdrops);
    if (keys.length >= 2) {
      const pairKeys: [string, string] = [keys[0], keys[1]];
      const sig = [...pairKeys].sort().join('|');
      const cur = pairCountsS1.get(sig);
      if (cur) cur.count += 1;
      else pairCountsS1.set(sig, { keys: pairKeys, count: 1 });
    } else if (keys.length === 1) {
      existingJobs.push({ type: 'single', slot: 's1', key: keys[0] });
    }
  });

  rawS2.forEach(raw => {
    const keys = extractBookingBackdropKeys(raw, branch, availableBackdrops);
    if (keys.length >= 2) {
      const pairKeys: [string, string] = [keys[0], keys[1]];
      const sig = [...pairKeys].sort().join('|');
      const cur = pairCountsS2.get(sig);
      if (cur) cur.count += 1;
      else pairCountsS2.set(sig, { keys: pairKeys, count: 1 });
    } else if (keys.length === 1) {
      existingJobs.push({ type: 'single', slot: 's2', key: keys[0] });
    }
  });

  const allPairSigs = new Set<string>([...pairCountsS1.keys(), ...pairCountsS2.keys()]);
  allPairSigs.forEach(sig => {
    const e1 = pairCountsS1.get(sig);
    const e2 = pairCountsS2.get(sig);
    const c1 = e1 ? e1.count : 0;
    const c2 = e2 ? e2.count : 0;
    const keys = (e1 || e2)!.keys;

    // Khusus slot 20:30 (overtime 20:30 - 21:30): Apps Script hanya mencatat di kunci '20:30'
    if (s1 === '20:30') {
      for (let i = 0; i < c1; i++) {
        existingJobs.push({ type: 'pair', keys });
      }
      return;
    }

    const paired = Math.min(c1, c2);
    for (let i = 0; i < paired; i++) {
      existingJobs.push({ type: 'pair', keys });
    }
    for (let i = 0; i < c1 - paired; i++) {
      existingJobs.push({ type: 'half', slot: 's1', keys });
    }
    for (let i = 0; i < c2 - paired; i++) {
      existingJobs.push({ type: 'half', slot: 's2', keys });
    }
  });

  // 2. Cek bentrok fisik panggung bersama lintas klien (Coklat <-> Cream di Studio 2, Limbo <-> Putih Tengah di Studio 1)
  const relevantJobsForStage = (maxBackdrops > 1 || effectiveSlotsCount >= 2)
    ? existingJobs
    : existingJobs.filter(j => j.type === 'pair' || j.slot === 's1');

  const activeStageKeys = new Set<string>();
  let candidateExistingUsage = 0;
  relevantJobsForStage.forEach(j => {
    if (j.type === 'single') {
      activeStageKeys.add(j.key);
      if (j.key === candidateKey) candidateExistingUsage += 1;
    } else {
      activeStageKeys.add(j.keys[0]);
      activeStageKeys.add(j.keys[1]);
      if (j.keys[0] === candidateKey || j.keys[1] === candidateKey) candidateExistingUsage += 1;
    }
  });

  const getCrossStageConflictReason = (targetKey: string): string | null => {
    if (isStudio2) {
      if (targetKey === 'cream' && activeStageKeys.has('coklat')) {
        return 'Area panggung sama dengan Coklat Jendela (terpakai di jam ini)';
      }
      if (targetKey === 'coklat' && activeStageKeys.has('cream')) {
        return 'Area panggung sama dengan Tematik Cream (terpakai di jam ini)';
      }
    } else {
      if (targetKey === 'limbo' && activeStageKeys.has('putih-tengah')) {
        return 'Area panggung sama dengan Putih Tengah (terpakai di jam ini)';
      }
      if (targetKey === 'putih-tengah' && activeStageKeys.has('limbo')) {
        return 'Area panggung sama dengan Limbo (terpakai di jam ini)';
      }
    }
    return null;
  };

  const crossStageErr = getCrossStageConflictReason(candidateKey);
  if (crossStageErr) {
    return { isAvailable: false, reason: crossStageErr };
  }

  // 2B. Cek pengaturan Admin Dashboard: apakah mode bergantian aktif atau background ini eksklusif 1 klien?
  if ((!rotationEnabled || excludedKeys.has(candidateKey)) && candidateExistingUsage > 0) {
    return {
      isAvailable: false,
      reason: excludedKeys.has(candidateKey)
        ? `Background ini diatur eksklusif 1 klien di jam ${s1} WIB`
        : `Sudah dipilih oleh klien lain di jam ${s1} WIB`
    };
  }

  // Helper: Isolasi komponen terhubung (connected component) agar konflik legacy/manual pada background lain
  // tidak merusak atau mengunci background independen yang masih kosong.
  const canScheduleCandidateWithIsolation = (candidateJob: BackdropScheduleJob): boolean => {
    const getKeys = (j: BackdropScheduleJob): string[] => (j.type === 'single' ? [j.key] : [j.keys[0], j.keys[1]]);
    const relatedKeys = new Set<string>(getKeys(candidateJob));
    let expanded = true;
    while (expanded) {
      expanded = false;
      for (const j of existingJobs) {
        const jKeys = getKeys(j);
        if (jKeys.some(k => relatedKeys.has(k))) {
          for (const k of jKeys) {
            if (!relatedKeys.has(k)) {
              relatedKeys.add(k);
              expanded = true;
            }
          }
        }
      }
    }
    const relevantExisting = existingJobs.filter(j => getKeys(j).some(k => relatedKeys.has(k)));
    return canScheduleAlternatingJobs([...relevantExisting, candidateJob]);
  };

  // 3. Cek kelayakan jadwal (backtracking eksak pada sub-slot 30 menit [s1, s2])
  if (maxBackdrops <= 1) {
    // Paket 1 Background berdurasi > 30 menit (2 slot penuh [s1, s2], misal Signature Squad 45m / Royal Ensemble 55m):
    // background harus kosong penuh di KEDUA sub-slot [s1, s2] tanpa tumpang tindih klien lain.
    if (effectiveSlotsCount >= 2) {
      const relevantExisting = existingJobs.filter(j => {
        const keys = j.type === 'single' ? [j.key] : [j.keys[0], j.keys[1]];
        return keys.includes(candidateKey);
      });
      const canFitFullHour = canScheduleAlternatingJobs([
        ...relevantExisting,
        { type: 'single', slot: 's1', key: candidateKey },
        { type: 'single', slot: 's2', key: candidateKey }
      ]);
      if (!canFitFullHour) {
        return {
          isAvailable: false,
          reason: `Sudah terpakai pada rentang ${s1} - ${calculateEndTime(s1, 60)} WIB`
        };
      }
      return { isAvailable: true };
    }
    if (!allowPaket1WithPaket2 && candidateExistingUsage > 0) {
      return {
        isAvailable: false,
        reason: `Sudah dipilih oleh klien lain di jam ${s1} WIB`
      };
    }
    const canFitSingle = canScheduleCandidateWithIsolation({ type: 'single', slot: 's1', key: candidateKey });
    if (!canFitSingle) {
      return {
        isAvailable: false,
        reason: `Sudah dipilih oleh klien lain di jam ${s1} WIB`
      };
    }
    if (candidateExistingUsage > 0 && showBadge) {
      return {
        isAvailable: true,
        isSharedRotation: true,
        sharedNote: 'Tersedia bergantian dengan sesi 1 jam di jam ini'
      };
    }
    return { isAvailable: true };
  }

  // Paket 2 Background (60 Menit: 30m Background A + 30m Background B)
  const checkPairFeasible = (idA: string, idB: string): boolean => {
    if (!idA || !idB || idA === idB) return false;
    if (isConflictingBackdrop(idA, idB)) return false;
    const keyA = getCanonicalBackdropKeyForBranch(idA, branch, availableBackdrops);
    const keyB = getCanonicalBackdropKeyForBranch(idB, branch, availableBackdrops);
    if (!keyA || !keyB || keyA === keyB) return false;
    if (getCrossStageConflictReason(keyA) || getCrossStageConflictReason(keyB)) return false;
    if (!rotationEnabled) {
      if (activeStageKeys.has(keyA) || activeStageKeys.has(keyB)) return false;
    } else {
      if (excludedKeys.has(keyA) && activeStageKeys.has(keyA)) return false;
      if (excludedKeys.has(keyB) && activeStageKeys.has(keyB)) return false;
    }
    return canScheduleCandidateWithIsolation({ type: 'pair', keys: [keyA, keyB] });
  };

  let feasible = false;
  if (selectedBackdropIds.includes(candidateBackdropId)) {
    if (selectedBackdropIds.length >= 2) {
      feasible = checkPairFeasible(selectedBackdropIds[0], selectedBackdropIds[1]);
    } else {
      feasible = availableBackdrops.some(partner => checkPairFeasible(candidateBackdropId, partner.id));
    }
  } else if (selectedBackdropIds.length === 1) {
    feasible = checkPairFeasible(selectedBackdropIds[0], candidateBackdropId);
  } else if (selectedBackdropIds.length >= 2) {
    // Jika 2 sudah dipilih, klik kartu ke-3 akan menggantikan pilihan ke-2
    feasible = checkPairFeasible(selectedBackdropIds[0], candidateBackdropId);
  } else {
    feasible = availableBackdrops.some(partner => checkPairFeasible(candidateBackdropId, partner.id));
  }

  if (!feasible) {
    const canStillFitSingle =
      selectedBackdropIds.length === 0 &&
      candidateExistingUsage < 2 &&
      canScheduleCandidateWithIsolation({ type: 'single', slot: 's1', key: candidateKey });
    return {
      isAvailable: false,
      reason: !rotationEnabled
        ? `Sudah dipilih oleh klien lain di jam ${s1} WIB`
        : candidateExistingUsage >= 2
          ? `Kuota bergantian penuh (2/2 klien) di jam ${s1} WIB`
          : canStillFitSingle
            ? `Hanya tersisa untuk Paket 1 (1 Background) di jam ${s1} WIB — ubah ke Paket 1 atau pilih jam lain`
            : `Sudah penuh / tidak dapat dijadwalkan bergantian di jam ${s1} WIB`
    };
  }

  if (candidateExistingUsage > 0 && showBadge) {
    return {
      isAvailable: true,
      isSharedRotation: true,
      sharedNote: `Bisa dipakai bergantian (1/2 terisi di jam ${s1} WIB)`
    };
  }

  return { isAvailable: true };
};

/**
 * Format normalisasi string waktu slot menjadi HH:MM standar
 */
export const normalizeSlotTime = (raw: any): string => {
  if (!raw) return '';
  const str = String(raw).trim();
  const match = str.match(/(\d{1,2})[:.](\d{2})/);
  if (match) {
    const hh = match[1].padStart(2, '0');
    const mm = match[2];
    return `${hh}:${mm}`;
  }
  return str;
};

/**
 * Menghitung jam selesai sesi foto berdasarkan durasi menit
 */
export const calculateEndTime = (startTimeStr: string, durationMinutes: number): string => {
  const norm = normalizeSlotTime(startTimeStr);
  const [hhStr, mmStr] = norm.split(':');
  const hh = Number(hhStr);
  const mm = Number(mmStr);
  if (isNaN(hh) || isNaN(mm)) return startTimeStr;

  const totalStartMinutes = hh * 60 + mm;
  const totalEndMinutes = totalStartMinutes + durationMinutes;
  const endHh = Math.floor(totalEndMinutes / 60) % 24;
  const endMm = totalEndMinutes % 60;

  return `${String(endHh).padStart(2, '0')}:${String(endMm).padStart(2, '0')}`;
};

/**
 * Konversi waktu HH:MM ke total menit dari 00:00
 */
export const timeToMinutes = (timeStr: string): number => {
  const norm = normalizeSlotTime(timeStr);
  const [hhStr, mmStr] = norm.split(':');
  const hh = Number(hhStr);
  const mm = Number(mmStr);
  if (isNaN(hh) || isNaN(mm)) return 0;
  return hh * 60 + mm;
};

/**
 * Menghitung selisih waktu absolut antar dua slot jam dalam menit
 */
export const calculateTimeGapMinutes = (time1: string, time2: string): number => {
  if (!time1 || !time2) return 0;
  return Math.abs(timeToMinutes(time1) - timeToMinutes(time2));
};

/**
 * Memvalidasi apakah jarak waktu antar 2 sesi memenuhi batas minimal (default 90 menit)
 */
export const isBundlingGapValid = (time1: string, time2: string, minGapMinutes = 90): boolean => {
  if (!time1 || !time2) return true;
  return calculateTimeGapMinutes(time1, time2) >= minGapMinutes;
};

export interface SecondSessionSlotStatus {
  slot: string;
  disabled: boolean;
  reason?: string;
  gapMinutes?: number;
}

/**
 * Logika validasi jarak waktu minimal antar sesi (Indoor & Outdoor) untuk Paket Bundling.
 * Menghitung selisih absolut Math.abs(time2 - time1) >= 90 menit.
 * Jika selisih < 90 menit, me-return status disabled: true.
 *
 * @param firstSessionTime Jam sesi pertama yang dipilih (misal: '10:00')
 * @param allSecondSlots Daftar semua slot jam yang tersedia untuk sesi kedua
 * @param minGapMinutes Batas minimal jeda waktu antar sesi (default: 90 menit)
 * @returns Array objek berisi slot, status disabled, dan alasannya
 */
export const getAvailableSecondSessionTimes = (
  firstSessionTime: string,
  allSecondSlots: string[],
  minGapMinutes: number = 90
): SecondSessionSlotStatus[] => {
  if (!firstSessionTime) {
    return allSecondSlots.map(slot => ({
      slot,
      disabled: false,
      gapMinutes: undefined
    }));
  }

  const firstMinutes = timeToMinutes(firstSessionTime);

  return allSecondSlots.map(slot => {
    const slotMinutes = timeToMinutes(slot);
    const gap = Math.abs(slotMinutes - firstMinutes);
    const disabled = gap < minGapMinutes;

    return {
      slot,
      disabled,
      gapMinutes: gap,
      reason: disabled
        ? `Jarak minimal antar sesi 90 menit (selisih: ${gap} menit dari ${firstSessionTime} WIB)`
        : undefined
    };
  });
};

const INDONESIAN_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const INDONESIAN_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
const INDONESIAN_MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'
];

/**
 * Format string tanggal YYYY-MM-DD menjadi format teks Indonesia (contoh: Selasa, 1 September 2026)
 */
export const formatIndonesianDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const [yyyy, mm, dd] = dateStr.split('-').map(Number);
  if (!yyyy || !mm || !dd) return dateStr;
  const d = new Date(yyyy, mm - 1, dd);
  const dayName = INDONESIAN_DAYS[d.getDay()];
  const monthName = INDONESIAN_MONTHS[mm - 1];
  return `${dayName}, ${dd} ${monthName} ${yyyy}`;
};

/**
 * Menghasilkan daftar hari dan tanggal 14 hari ke depan untuk pemilih tanggal interaktif
 */
export const getUpcomingDaysList = (count: number = 14) => {
  const list = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const dateStr = `${yyyy}-${mm}-${dd}`;
    const dayOfWeek = d.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    list.push({
      dateStr,
      dayShort: INDONESIAN_DAYS[dayOfWeek].substring(0, 3).toUpperCase(),
      dayName: INDONESIAN_DAYS[dayOfWeek],
      dateNum: dd,
      monthShort: INDONESIAN_MONTHS_SHORT[d.getMonth()],
      isToday: i === 0,
      isTomorrow: i === 1,
      isWeekend
    });
  }
  return list;
};

/**
 * Slot mulai sesi outdoor:
 * Mengambil daftar slot outdoor aktif dari studioConfig dinamis atau fallback default.
 */
export const generateOutdoorTimeSlots = (cfg?: any, branch: string = 'cabang-1'): string[] => {
  const configured = getActiveTimeSlots(cfg, branch, 'outdoor', false);
  if (configured && configured.length > 0) {
    return configured;
  }
  return [
    '05:00', '05:30', '06:00', '06:30', '07:00',
    '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
    '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30',
    '20:00', '20:30', '21:00'
  ];
};

export const getOutdoorSlotCapacity = (slotTime: string, cfg?: any, branch: string = 'cabang-1'): number => {
  const normalizedSlot = normalizeSlotTime(slotTime);
  const slotObj = getActiveTimeSlotObjects(cfg, branch, 'outdoor').find(
    s => normalizeSlotTime(s.time) === normalizedSlot
  );
  if (slotObj && typeof slotObj.maxCapacity === 'number') {
    return slotObj.maxCapacity;
  }
  if (normalizedSlot === '05:00' || normalizedSlot === '06:00') return 2;
  return 1;
};

export const OUTDOOR_MIN_LEAD_DAYS = 2;

export function addDaysToYmd(ymd: string, days: number): string {
  const match = String(ymd || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return ymd;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isOutdoorLeadTimeValid(
  bookingDateYmd: string,
  todayYmd: string,
  minLeadDays: number = OUTDOOR_MIN_LEAD_DAYS
): boolean {
  const cleanTarget = String(bookingDateYmd || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanTarget)) return false;
  const minDate = addDaysToYmd(todayYmd, minLeadDays);
  return cleanTarget >= minDate;
}

export const checkOutdoorSlotAvailability = (
  slotTime: string,
  existingBookings: { [slot: string]: number } = {},
  allowIndoorOverlap: boolean = false,
  validOutdoorSlots?: string[],
  maxCapacityParam?: number
): { isAvailable: boolean; reason?: string } => {
  const normalizedSlot = normalizeSlotTime(slotTime);
  const allowedSlots = validOutdoorSlots && validOutdoorSlots.length > 0
    ? validOutdoorSlots.map(normalizeSlotTime)
    : generateOutdoorTimeSlots();

  if (allowedSlots.length > 0 && !allowedSlots.includes(normalizedSlot)) {
    return { isAvailable: false, reason: 'Slot outdoor tidak tersedia pada jam ini' };
  }

  const outdoorBookingsCount = Number(
    existingBookings[normalizedSlot] ?? existingBookings[slotTime] ?? 0
  );
  const maxCapacity = maxCapacityParam ?? getOutdoorSlotCapacity(normalizedSlot);

  if (outdoorBookingsCount >= maxCapacity) {
    return {
      isAvailable: false,
      reason: `Slot outdoor ${normalizedSlot} sudah penuh untuk kapasitas ${maxCapacity} klien.`
    };
  }

  if (allowIndoorOverlap) {
    return { isAvailable: true };
  }

  return { isAvailable: true };
};

export interface TimeSlotStatus {
  slot: string;
  isAvailable: boolean;
  disabled: boolean;
  reason: string;
  occupiedSlots: string[];
  durationMinutes: number;
  isOvertime?: boolean;
}

export interface CheckTimeSlotAvailabilityResult {
  packageInfo: {
    name: string;
    isPaket2OrHigher: boolean;
    requiredSlotsCount: number;
    durationMinutes: number;
  };
  slots: TimeSlotStatus[];
}

/**
 * Logika Validasi Ketersediaan "Jam Slot Studio Foto & Self Studio" untuk Studio 1 & Studio 2 (Durasi Dinamis)
 * 
 * Aturan Khusus Self Studio di Studio 2:
 * - Slot jam HANYA BISA AKTIF (Tersedia) JIKA DAN HANYA JIKA:
 *   Putih, Abu-abu, Cream, dan Coklat BELUM DIPILIH SAMA SEKALI (pemakaian = 0) oleh klien lain.
 * - Catatan: Jika ada klien lain yang memakai background "Hitam", Self Studio TETAP DIIZINKAN (Valid).
 */
export const checkTimeSlotAvailability = (
  allSlotsOrOptions: string[] | {
    allSlots: string[];
    selectedPackage: any;
    existingBookings?: { [slot: string]: number };
    existingSelfStudioBookings?: { [slot: string]: number };
    selectedBranch?: StudioBranch;
    existingBackdrops?: { [slot: string]: any };
    maxCapacityPerSlot?: number;
  },
  selectedPackageParam?: any,
  existingBookingsParam: { [slot: string]: number } = {},
  selectedBranchParam: StudioBranch = 'cabang-1',
  existingBackdropsParam: { [slot: string]: any } = {},
  existingSelfStudioBookingsParam: { [slot: string]: number } = {}
): CheckTimeSlotAvailabilityResult => {
  let allSlots: string[];
  let selectedPackage: any;
  let existingBookings: { [slot: string]: number };
  let existingSelfStudioBookings: { [slot: string]: number };
  let selectedBranch: StudioBranch;
  let existingBackdrops: { [slot: string]: any };
  let maxCapacityPerSlot: number;

  if (Array.isArray(allSlotsOrOptions)) {
    allSlots = allSlotsOrOptions;
    selectedPackage = selectedPackageParam;
    existingBookings = existingBookingsParam || {};
    existingSelfStudioBookings = existingSelfStudioBookingsParam || {};
    selectedBranch = selectedBranchParam || 'cabang-1';
    existingBackdrops = existingBackdropsParam || {};
    maxCapacityPerSlot = 3;
  } else {
    allSlots = allSlotsOrOptions.allSlots || [];
    selectedPackage = allSlotsOrOptions.selectedPackage;
    existingBookings = allSlotsOrOptions.existingBookings || {};
    existingSelfStudioBookings = allSlotsOrOptions.existingSelfStudioBookings || {};
    selectedBranch = allSlotsOrOptions.selectedBranch || 'cabang-1';
    existingBackdrops = allSlotsOrOptions.existingBackdrops || {};
    maxCapacityPerSlot = allSlotsOrOptions.maxCapacityPerSlot || 3;
  }

  const pkgObj = typeof selectedPackage === 'string'
    ? { id: selectedPackage, name: selectedPackage, category: selectedPackage }
    : (selectedPackage || {});

  const requiredSlotsCount = getPackageIndoorSlotsCount(pkgObj);
  const isPaket2OrHigher = requiredSlotsCount >= 2;
  const durationMinutes = requiredSlotsCount * 30;

  const isSelfStudio = (
    pkgObj.category === 'self-studio' ||
    pkgObj.category === 'selfstudio' ||
    String(pkgObj.id || '').toLowerCase().includes('self') ||
    String(pkgObj.name || '').toLowerCase().includes('self')
  );

  const isStudio2 = (
    selectedBranch === 'cabang-2' ||
    String(selectedBranch).toLowerCase().includes('2') ||
    String(selectedBranch).toLowerCase().includes('dinoyo')
  );

  const slots: TimeSlotStatus[] = allSlots.map((slot, index) => {
    const sNorm = normalizeSlotTime(slot);
    const currentOccupancy = existingBookings[sNorm] !== undefined
      ? existingBookings[sNorm]
      : (existingBookings[slot] !== undefined ? existingBookings[slot] : 0);
    const isCurrentSlotFull = currentOccupancy >= maxCapacityPerSlot;

    if (isCurrentSlotFull) {
      return {
        slot,
        isAvailable: false,
        disabled: true,
        reason: 'Slot jam ini sudah penuh',
        occupiedSlots: [slot],
        durationMinutes
      };
    }

    // =========================================================================
    // ATURAN KHUSUS SELF STUDIO DI STUDIO 2:
    // Slot HANYA BISA AKTIF jika Putih, Abu-abu, Cream, dan Coklat = 0
    // Catatan: Jika ada klien memakai "Hitam", Self Studio TETAP DIIZINKAN (Valid)
    // =========================================================================
    if (isStudio2 && isSelfStudio) {
      const rawBackdrops = existingBackdrops[sNorm] || existingBackdrops[slot] || [];
      const selfStudioBookingsCount = Number(
        existingSelfStudioBookings[sNorm] ?? existingSelfStudioBookings[slot] ?? 0
      );
      let countPutih = 0;
      let countAbu = 0;
      let countCream = 0;
      let countCoklat = 0;
      let countSelfStudio = 0;

      if (Array.isArray(rawBackdrops)) {
        rawBackdrops.forEach(item => {
          const text = String(item || '').toLowerCase();
          if (text.includes('pass foto') || text.includes('passfoto')) return;
          if (text.includes('putih') || text.includes('white')) countPutih++;
          if (text.includes('abu') || text.includes('grey') || text.includes('gray') || text.includes('misty')) countAbu++;
          if (text.includes('cream') || text.includes('krem') || text.includes('cozy')) countCream++;
          if (text.includes('coklat') || text.includes('cokelat') || text.includes('brown') || text.includes('window') || text.includes('jendela')) countCoklat++;
          if (text.includes('self') || text.includes('biru') || text.includes('blue')) countSelfStudio++;
        });
      } else if (typeof rawBackdrops === 'object' && rawBackdrops !== null) {
        countPutih = Number(rawBackdrops.putih || rawBackdrops.countPutih || 0);
        countAbu = Number(rawBackdrops.abu || rawBackdrops.countAbu || rawBackdrops['abu-abu'] || 0);
        countCream = Number(rawBackdrops.cream || rawBackdrops.countCream || rawBackdrops.krem || 0);
        countCoklat = Number(rawBackdrops.coklat || rawBackdrops.countCoklat || rawBackdrops.cokelat || 0);
        countSelfStudio = Number(rawBackdrops.selfstudio || rawBackdrops.countSelfStudio || 0);
      }

      const selfStudioAlreadyBooked = selfStudioBookingsCount >= 1 || countSelfStudio >= 1;
      const canBookSelfStudio = (
        !selfStudioAlreadyBooked &&
        countPutih === 0 &&
        countAbu === 0 &&
        countCream === 0 &&
        countCoklat === 0
      );

      if (!canBookSelfStudio) {
        const busyList: string[] = [];
        if (countPutih > 0) busyList.push('Putih');
        if (countAbu > 0) busyList.push('Abu-abu');
        if (countCream > 0) busyList.push('Cream');
        if (countCoklat > 0) busyList.push('Coklat');
        if (selfStudioAlreadyBooked && busyList.length === 0) busyList.push('Bilik Self Studio');

        return {
          slot,
          isAvailable: false,
          disabled: true,
          reason: `Self Studio tidak tersedia (${busyList.join(', ')} sedang terpakai)`,
          occupiedSlots: [slot],
          durationMinutes
        };
      }
    }

    if (requiredSlotsCount === 1) {
      return {
        slot,
        isAvailable: true,
        disabled: false,
        reason: 'Tersedia (30 Menit)',
        occupiedSlots: [slot],
        durationMinutes: 30
      };
    }

    // Kasus khusus slot terakhir (20:30) diperbolehkan dengan overtime fee Rp 35.000
    if (index === allSlots.length - 1) {
      return {
        slot,
        isAvailable: true,
        disabled: false,
        reason: 'Tersedia (+Rp 35.000 Overtime Melebihi 21.00 WIB)',
        occupiedSlots: [slot],
        durationMinutes: 60,
        isOvertime: true
      };
    }

    const nextSlot = allSlots[index + 1];
    const nextNorm = normalizeSlotTime(nextSlot);
    const nextOccupancy = existingBookings[nextNorm] !== undefined
      ? existingBookings[nextNorm]
      : (existingBookings[nextSlot] !== undefined ? existingBookings[nextSlot] : 0);
    const isNextSlotFull = nextOccupancy >= maxCapacityPerSlot;

    if (isNextSlotFull) {
      return {
        slot,
        isAvailable: false,
        disabled: true,
        reason: `Slot lanjutan (${nextSlot}) sudah penuh, durasi 1 jam tidak muat`,
        occupiedSlots: [slot, nextSlot],
        durationMinutes: 60
      };
    }

    // Cek juga slot lanjutan jika Self Studio butuh 2 slot
    if (isStudio2 && isSelfStudio) {
      const rawNextBds = existingBackdrops[nextNorm] || existingBackdrops[nextSlot] || [];
      let nextPutih = 0;
      let nextAbu = 0;
      let nextCream = 0;
      let nextCoklat = 0;
      let nextSelfStudio = 0;

      if (Array.isArray(rawNextBds)) {
        rawNextBds.forEach(item => {
          const text = String(item || '').toLowerCase();
          if (text.includes('pass foto') || text.includes('passfoto')) return;
          if (text.includes('putih') || text.includes('white')) nextPutih++;
          if (text.includes('abu') || text.includes('grey') || text.includes('gray') || text.includes('misty')) nextAbu++;
          if (text.includes('cream') || text.includes('krem') || text.includes('cozy')) nextCream++;
          if (text.includes('coklat') || text.includes('cokelat') || text.includes('brown') || text.includes('window') || text.includes('jendela')) nextCoklat++;
          if (text.includes('self') || text.includes('biru') || text.includes('blue')) nextSelfStudio++;
        });
      } else if (typeof rawNextBds === 'object' && rawNextBds !== null) {
        nextPutih = Number(rawNextBds.putih || rawNextBds.countPutih || 0);
        nextAbu = Number(rawNextBds.abu || rawNextBds.countAbu || rawNextBds['abu-abu'] || 0);
        nextCream = Number(rawNextBds.cream || rawNextBds.countCream || rawNextBds.krem || 0);
        nextCoklat = Number(rawNextBds.coklat || rawNextBds.countCoklat || rawNextBds.cokelat || 0);
        nextSelfStudio = Number(rawNextBds.selfstudio || rawNextBds.countSelfStudio || 0);
      }

      const canBookNext = (nextPutih === 0 && nextAbu === 0 && nextCream === 0 && nextCoklat === 0 && nextSelfStudio === 0);
      if (!canBookNext) {
        return {
          slot,
          isAvailable: false,
          disabled: true,
          reason: `Slot lanjutan (${nextSlot}) bentrok dengan latar yang terpakai`,
          occupiedSlots: [slot, nextSlot],
          durationMinutes: 60
        };
      }
    }

    return {
      slot,
      isAvailable: true,
      disabled: false,
      reason: 'Tersedia (1 Jam Penuh)',
      occupiedSlots: [slot, nextSlot],
      durationMinutes: 60
    };
  });

  return {
    packageInfo: {
      name: pkgObj.name || 'Paket',
      isPaket2OrHigher,
      requiredSlotsCount,
      durationMinutes
    },
    slots
  };
};

export const BookingCalculator: React.FC<BookingCalculatorProps> = ({
  isOpen,
  onClose,
  selectedBranch = 'cabang-1',
  onSelectBranch,
  preselectedPackageId,
  preselectedBackdropId,
  preselectedFrameId,
  initialPromoCode
}) => {
  const studioConfig = useStudioConfig();
  const paymentConfig = useMemo(() => getPaymentConfig(studioConfig), [studioConfig]);
  const activePackages = useMemo(() => getActivePackages(studioConfig, PACKAGES), [studioConfig]);
  const activeSelfStudioGroups = useMemo(() => getActiveSelfStudioSubPackages(studioConfig, SELF_STUDIO_SUB_PACKAGES), [studioConfig]);
  const activeAddOnsList = useMemo(() => getActiveAddOns(studioConfig, ADD_ONS), [studioConfig]);

  useMobileBackButton(isOpen, onClose, 'booking-modal');
  useEscapeKey(isOpen, onClose);

  const [step, setStep] = useState<number>(1);
  const modalBodyRef = useRef<HTMLDivElement>(null);

  // Fungsi navigasi step yang otomatis scroll modal ke bagian paling atas
  const goToStep = (newStep: number) => {
    setStep(newStep);
    if (modalBodyRef.current) {
      modalBodyRef.current.scrollTop = 0;
    }
  };

  const goToStepSafely = (newStep: number) => {
    if (newStep >= 2 && isBookingDateClosed) {
      alert(`Mohon maaf, studio tutup pada tanggal ${formatIndonesianDate(bookingDate)}. ${activeDateOverride?.note || 'Silakan pilih tanggal lain yang tersedia.'}`);
      return;
    }

    if (newStep >= 2 && hasOutdoorSession && !outdoorLocation.trim()) {
      alert((isWeddingPackage || isEventDocPackage) ? 'Lokasi acara / destinasi wajib diisi!' : 'Lokasi foto outdoor wajib diisi!');
      return;
    }

    if (newStep >= 2 && !isStep1Valid) {
      if (isPassFoto && !isPassFotoValid) {
        alert('Mohon pilih warna background cetak atau isi warna yang diinginkan terlebih dahulu.');
      } else {
        alert('Lengkapi pilihan background sesuai paket terlebih dahulu.');
      }
      return;
    }

    if (newStep === 3) {
      const availability = isOutdoorOnly
        ? { isAvailable: true }
        : isSlotAvailableForBooking(timeSlot);
      const outdoorAvailability = hasOutdoorSession
        ? isOutdoorTimeSlotAvailable(outdoorTimeSlot)
        : { isAvailable: true };
      if (!availability.isAvailable || !outdoorAvailability.isAvailable || (!isOutdoorOnly && hasOutdoorSession && timeSlot === outdoorTimeSlot) || (!isOutdoorOnly && hasOutdoorSession && !isBundlingGapValid(timeSlot, outdoorTimeSlot, 90))) {
        const gap = calculateTimeGapMinutes(timeSlot, outdoorTimeSlot);
        alert(
          availability.reason ||
          outdoorAvailability.reason ||
          `Jarak waktu antar Sesi Indoor (${timeSlot}) dan Sesi Outdoor (${outdoorTimeSlot}) minimal 1 jam 30 menit (90 menit). Selisih saat ini: ${gap} menit.`
        );
        return;
      }
    }

    goToStep(newStep);
  };

  // Scroll otomatis ke puncak modal setiap kali step berubah
  useEffect(() => {
    if (modalBodyRef.current) {
      modalBodyRef.current.scrollTop = 0;
    }
  }, [step]);

  // Form State
  const [selectedPackageId, setSelectedPackageId] = useState<string>(preselectedPackageId || PACKAGES[0].id);
  const initialSelfStudioOption = activeSelfStudioGroups.flatMap(group => group.options).find(option => option.id === preselectedPackageId)
    || (activeSelfStudioGroups[0] && activeSelfStudioGroups[0].options[0]) || SELF_STUDIO_SUB_PACKAGES[0].options[0];
  const [selfStudioCategory, setSelfStudioCategory] = useState<string>(
    activeSelfStudioGroups.find(group => group.options.some(option => option.id === initialSelfStudioOption.id))?.category || 'Normal'
  );
  const [selfStudioSubPackage, setSelfStudioSubPackage] = useState<string>(initialSelfStudioOption.id);
  const [ukuranCetak, setUkuranCetak] = useState<keyof typeof PRINT_OPTIONS | ''>('4R');
  const [gridCetak, setGridCetak] = useState<string>('Grid3A');
  const [selectedBackdropIds, setSelectedBackdropIds] = useState<string[]>([preselectedBackdropId || BACKDROPS[0].id]);
  const [activeBackdropDetail, setActiveBackdropDetail] = useState<typeof BACKDROPS[number] | null>(null);
  const [activeBackdropImgIndex, setActiveBackdropImgIndex] = useState<number>(0);
  const [isBackdropImageZoomed, setIsBackdropImageZoomed] = useState<boolean>(false);
  const [showBackdropDimGuides, setShowBackdropDimGuides] = useState<boolean>(true);
  const [passFotoBgOption, setPassFotoBgOption] = useState<'Biru' | 'Merah' | 'Putih' | 'custom'>('Biru');
  const [passFotoCustomColor, setPassFotoCustomColor] = useState<string>('');
  const [passFotoPrintSize, setPassFotoPrintSize] = useState<'2x3' | '3x3' | '3x4' | '4x6' | '6x9'>('3x4');
  const [passFotoPaperType, setPassFotoPaperType] = useState<'Silky Glossy' | 'Kulit Jeruk'>('Silky Glossy');

  // Data Seri Layout Grid Cetak Self Studio (100% Dinamis dari Dashboard studioConfig.selfStudioPrintLayouts)
  const selfStudioPrintLayouts = useMemo(() => {
    const list = (studioConfig as any)?.selfStudioPrintLayouts;
    if (Array.isArray(list) && list.length > 0) {
      return list.filter((s: any) => s.active !== false);
    }
    return [
      {
        id: 'grid-3',
        categoryLabel: 'Grid 3 (Photo Strip 3)',
        formatBadge: 'Format Photo Strip 3 Baris Vertikal',
        items: [
          { id: 'g3-a', code: 'Grid 3 A', title: 'White Classic' },
          { id: 'g3-b', code: 'Grid 3 B', title: 'Pastel Pink Grid' },
          { id: 'g3-c', code: 'Grid 3 C', title: 'Peach Vintage Doodle' },
          { id: 'g3-d', code: 'Grid 3 D', title: 'Minimal Black Frame' },
          { id: 'g3-e', code: 'Grid 3 E', title: '35mm Cinema Film Roll' }
        ]
      },
      {
        id: 'grid-1',
        categoryLabel: 'Grid 1 (Single Polaroid)',
        formatBadge: 'Format Single Big Polaroid (1 Frame Utuh)',
        items: [
          { id: 'g1-a', code: 'Grid 1 A', title: 'White Classic Polaroid' },
          { id: 'g1-b', code: 'Grid 1 B', title: 'Lavender Tint Polaroid' },
          { id: 'g1-c', code: 'Grid 1 C', title: 'Warm Peach Polaroid' },
          { id: 'g1-d', code: 'Grid 1 D', title: 'Dark Modern Polaroid' },
          { id: 'g1-e', code: 'Grid 1 E', title: 'Film Border Polaroid' }
        ]
      },
      {
        id: 'grid-4',
        categoryLabel: 'Grid 4 (2x2 Quad Cut)',
        formatBadge: 'Format 2x2 (4 Foto Quad Cut Grid)',
        items: [
          { id: 'g4-a', code: 'Grid 4 A', title: 'Quad White Classic' },
          { id: 'g4-b', code: 'Grid 4 B', title: 'Quad Mint Pastel' },
          { id: 'g4-c', code: 'Grid 4 C', title: 'Quad Butter Soft' },
          { id: 'g4-d', code: 'Grid 4 D', title: 'Quad Minimal Dark' },
          { id: 'g4-e', code: 'Grid 4 E', title: 'Quad Film Border' }
        ]
      },
      {
        id: 'grid-6',
        categoryLabel: 'Grid 6 (2x3 Six Cut)',
        formatBadge: 'Format 2x3 (6 Foto Six-Cut Grid)',
        items: [
          { id: 'g6-a', code: 'Grid 6 A', title: 'Six-Cut White Classic' },
          { id: 'g6-b', code: 'Grid 6 B', title: 'Six-Cut Blue Frost' },
          { id: 'g6-c', code: 'Grid 6 C', title: 'Six-Cut Peach Warmth' },
          { id: 'g6-d', code: 'Grid 6 D', title: 'Six-Cut 35mm Dual Roll' },
          { id: 'g6-e', code: 'Grid 6 E', title: 'Six-Cut Dark Elegance' }
        ]
      }
    ];
  }, [studioConfig]);

  const [selectedGridSeriesId, setSelectedGridSeriesId] = useState<string>('grid-3');
  const [selectedGridVariantId, setSelectedGridVariantId] = useState<string>('g3-a');
  const [selectedFrameId, setSelectedFrameId] = useState<string>(preselectedFrameId || 'grid-3');
  const [activeGridPreviewItem, setActiveGridPreviewItem] = useState<any | null>(null);

  const currentSeries = useMemo(() => {
    return selfStudioPrintLayouts.find((s: any) => s.id === selectedGridSeriesId) || selfStudioPrintLayouts[0];
  }, [selfStudioPrintLayouts, selectedGridSeriesId]);

  const currentVariant = useMemo(() => {
    if (!currentSeries || !Array.isArray(currentSeries.items)) return null;
    return currentSeries.items.find((it: any) => it.id === selectedGridVariantId) || currentSeries.items[0];
  }, [currentSeries, selectedGridVariantId]);
  const [selectedAddOns, setSelectedAddOns] = useState<{ [id: string]: number }>({});
  const [selectedAddOnGroup, setSelectedAddOnGroup] = useState<string | null>(null);
  const [frameAddOnSubTab, setFrameAddOnSubTab] = useState<'all' | 'print' | 'frame' | 'bundle'>('all');
  const [otherAddOnFilter, setOtherAddOnFilter] = useState<'all' | 'print' | 'frame' | 'bundle' | 'file'>('all');
  const [isOtherAddOnsExpanded, setIsOtherAddOnsExpanded] = useState<boolean>(true);
  const [muaCart, setMuaCart] = useState<Array<{ vendorId: string; serviceId: string; quantity: number }>>([]);
  const [selectedMuaVendorId, setSelectedMuaVendorId] = useState<string>(MUA_VENDOR_OPTIONS[0]?.id || '');

  const today = getTodayJakartaYmd();
  const [bookingDate, setBookingDate] = useState<string>(today);
  const [timeSlot, setTimeSlot] = useState<string>('14:00');
  const [outdoorTimeSlot, setOutdoorTimeSlot] = useState<string>('12:00');
  const [outdoorLocation, setOutdoorLocation] = useState<string>('');
  const upcomingDays = useMemo(() => getUpcomingDaysList(14), []);

  // Real-time Slot & Backdrop Availability from Google Sheets
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [slotClientCounts, setSlotClientCounts] = useState<{ [slot: string]: number }>({});
  const [outdoorSlotClientCounts, setOutdoorSlotClientCounts] = useState<{ [slot: string]: number }>({});
  const [slotBackdrops, setSlotBackdrops] = useState<{ [slot: string]: string[] }>({});
  const [slotSelfStudioBookings, setSlotSelfStudioBookings] = useState<{ [slot: string]: number }>({});
  const [ivoryConflictSlots, setIvoryConflictSlots] = useState<{ [slot: string]: number }>({});
  const [selfStudioConflictSlots, setSelfStudioConflictSlots] = useState<{ [slot: string]: number }>({});
  const [slotSharedFloorGroupBookings, setSlotSharedFloorGroupBookings] = useState<{ [slot: string]: number }>({});
  const [, setIsLoadingSlots] = useState<boolean>(false);

  // Customer Data & Notes
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [honeypotWebsite, setHoneypotWebsite] = useState<string>('');
  const [universityName, setUniversityName] = useState<string>('');
  const [allowSocialUpload, setAllowSocialUpload] = useState<boolean | null>(null);
  const [socialUsername, setSocialUsername] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [kritikSaran, setKritikSaran] = useState<string>('');

  // Promo Code & Payment Option (100% Dinamis dari studioConfig & tervalidasi sesuai paket)
  const [promoCodeInput, setPromoCodeInput] = useState<string>('');
  const [promoError, setPromoError] = useState<string>('');
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromoState | null>(null);
  const lastInitialPromoAppliedRef = useRef<string>('');

  const isQrisEnabled = paymentConfig.qrisEnabled !== false;
  const isBcaEnabled = paymentConfig.bcaEnabled !== false;
  const isDpEnabled = paymentConfig.dpEnabled !== false;
  const isFullPaymentEnabled = paymentConfig.fullPaymentEnabled !== false;

  const [paymentOption, setPaymentOption] = useState<'dp' | 'full'>(() =>
    paymentConfig.dpEnabled !== false ? 'dp' : 'full'
  );
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'bca'>(() =>
    paymentConfig.qrisEnabled !== false ? 'qris' : 'bca'
  );

  // Sinkronkan pilihan pembayaran klien secara otomatis bila salah satu opsi dinonaktifkan oleh Admin di Dashboard
  useEffect(() => {
    if (paymentOption === 'dp' && !isDpEnabled && isFullPaymentEnabled) {
      setPaymentOption('full');
    } else if (paymentOption === 'full' && !isFullPaymentEnabled && isDpEnabled) {
      setPaymentOption('dp');
    }
  }, [paymentOption, isDpEnabled, isFullPaymentEnabled]);

  useEffect(() => {
    if (paymentMethod === 'qris' && !isQrisEnabled && isBcaEnabled) {
      setPaymentMethod('bca');
    } else if (paymentMethod === 'bca' && !isBcaEnabled && isQrisEnabled) {
      setPaymentMethod('qris');
    }
  }, [paymentMethod, isQrisEnabled, isBcaEnabled]);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
  const [copiedAccount, setCopiedAccount] = useState<boolean>(false);
  const [dynamicQrisDataUrl, setDynamicQrisDataUrl] = useState<string>('');
  const [isGeneratingDynamicQris, setIsGeneratingDynamicQris] = useState<boolean>(false);

  // QRIS & BCA Payment Proof & Nominal Copy
  const [paymentProofImage, setPaymentProofImage] = useState<string | null>(null);
  const [paymentProofFileName, setPaymentProofFileName] = useState<string>('');
  const [isCompressingProof, setIsCompressingProof] = useState<boolean>(false);
  const [copiedNominal, setCopiedNominal] = useState<boolean>(false);
  const [isSubmittingBooking, setIsSubmittingBooking] = useState<boolean>(false);
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState<boolean>(false);
  const [invoiceDownloaded, setInvoiceDownloaded] = useState<boolean>(false);
  const [waReadyOverlay, setWaReadyOverlay] = useState<{
    waUrl: string;
    sheetSaved: boolean;
    proofUploading: boolean;
    proofUploaded: boolean;
    customerName: string;
    packageName: string;
    scheduleText: string;
    studioName: string;
    invoiceData: BookingInvoiceData;
  } | null>(null);
  const bookingSubmissionInFlight = useRef(false);
  const bookingIdRef = useRef<string | null>(null);

  const PENDING_BOOKINGS_STORAGE_KEY = 'hamasapict_pending_bookings_v1';

  const readPendingBookingsQueue = (): any[] => {
    try {
      const raw = localStorage.getItem(PENDING_BOOKINGS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const writePendingBookingsQueue = (items: any[]) => {
    try {
      if (items.length === 0) {
        localStorage.removeItem(PENDING_BOOKINGS_STORAGE_KEY);
      } else {
        localStorage.setItem(PENDING_BOOKINGS_STORAGE_KEY, JSON.stringify(items.slice(-10)));
      }
    } catch { }
  };

  const enqueuePendingBooking = (textPayload: any) => {
    const queue = readPendingBookingsQueue().filter(item => item && item.booking_id !== textPayload.booking_id);
    queue.push({ ...textPayload, _queuedAt: Date.now() });
    writePendingBookingsQueue(queue);
  };

  const dequeuePendingBooking = (bookingId: string) => {
    const queue = readPendingBookingsQueue().filter(item => item && item.booking_id !== bookingId);
    writePendingBookingsQueue(queue);
  };

  // Auto-flush antrean booking tertunda (jika sebelumnya koneksi HP sempat putus) — aman dari duplikasi berkat booking_id idempoten
  useEffect(() => {
    let active = true;
    const flushQueue = async () => {
      const queue = readPendingBookingsQueue();
      if (queue.length === 0) return;
      const now = Date.now();
      for (const item of queue) {
        if (!active) break;
        // Buang item yang sudah lebih dari 24 jam
        if (item._queuedAt && now - item._queuedAt > 24 * 60 * 60 * 1000) {
          dequeuePendingBooking(item.booking_id);
          continue;
        }
        try {
          const { _queuedAt, _hp, website_url, ...cleanPayload } = item;
          const res = await fetchBookingApi('', {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(cleanPayload),
            keepalive: true
          });
          if (res.ok) {
            const data = await res.json().catch(() => ({} as any));
            if (data?.status === 'SUCCESS' || data?.code === 'DUPLICATE' || data?.code === 'SLOT_UNAVAILABLE' || data?.code === 'INVALID_BOOKING_INPUT') {
              dequeuePendingBooking(item.booking_id);
            }
          }
        } catch {
          // Tetap di antrean untuk dicoba lagi saat koneksi pulih
        }
      }
    };

    void flushQueue();
    window.addEventListener('online', flushQueue);
    return () => {
      active = false;
      window.removeEventListener('online', flushQueue);
    };
  }, []);

  const getBookingId = () => {
    if (!bookingIdRef.current) {
      bookingIdRef.current = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `booking-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }
    return bookingIdRef.current;
  };

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(paymentConfig.bcaAccountNumber || '0113324021');
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2000);
  };

  // Deteksi Tipe Ruangan / Studio (Self Studio vs Studio Foto)
  const currentPackage = activePackages.find(p => p.id === selectedPackageId) || PACKAGES.find(p => p.id === selectedPackageId) || (selectedPackageId === 'group-wisuda-outdoor' ? (activePackages.find(p => p.id === 'grad-outdoor-group-2') || PACKAGES.find(p => p.id === 'grad-outdoor-group-2')) : null) || PACKAGES[0];
  const isPassFoto = (
    currentPackage?.category === 'pass-foto' ||
    (currentPackage?.id || '').toLowerCase().includes('passfoto') ||
    (currentPackage?.name || '').toLowerCase().includes('pass foto')
  );
  const passFotoColor = passFotoBgOption === 'custom' ? passFotoCustomColor.trim() : passFotoBgOption;
  const isPassFotoValid = !isPassFoto || (
    (passFotoBgOption !== 'custom' ? Boolean(passFotoBgOption) : passFotoCustomColor.trim().length > 0) &&
    Boolean(passFotoPrintSize) &&
    Boolean(passFotoPaperType)
  );
  const branches: any[] = (studioConfig?.branches && Array.isArray(studioConfig.branches)) ? studioConfig.branches : STUDIO_BRANCHES;
  const currentBranchInfo = branches.find((b: any) => b.id === selectedBranch) || branches[0];
  const isSelfStudio = (currentPackage?.category === 'self-studio' || (currentPackage?.id || '').toLowerCase().includes('self'));
  const isGraduationPackage = (
    currentPackage?.category === 'graduation-indoor' ||
    currentPackage?.category === 'graduation-outdoor' ||
    currentPackage?.category === 'grad-indoor' ||
    currentPackage?.category === 'grad-outdoor' ||
    currentPackage?.category === 'grad-bundling' ||
    (currentPackage?.category || '').includes('grad') ||
    (currentPackage?.id || '').toLowerCase().includes('grad') ||
    (currentPackage?.name || '').toLowerCase().includes('scholar') ||
    (currentPackage?.name || '').toLowerCase().includes('cumlaude') ||
    (currentPackage?.name || '').toLowerCase().includes('wisuda')
  );
  const isGradBundling = Boolean(
    currentPackage?.category === 'grad-bundling' ||
    String(currentPackage?.id || '').startsWith('grad-bundling') ||
    ((currentPackage?.name || '').toLowerCase().includes('bundling') && currentPackage?.category !== 'prewed' && !String(currentPackage?.id || '').startsWith('prewed'))
  );
  const isWeddingPackage = Boolean(
    currentPackage?.category === 'wedding' ||
    String(currentPackage?.id || '').toLowerCase().startsWith('wedding-')
  );
  const isEventDocPackage = Boolean(
    currentPackage?.category === 'event-dokumentasi' ||
    String(currentPackage?.id || '').toLowerCase().startsWith('event-')
  );
  const hasOutdoorSession = Boolean(
    isWeddingPackage ||
    isEventDocPackage ||
    currentPackage?.hasOutdoorSession ||
    currentPackage?.category === 'graduation-outdoor' ||
    currentPackage?.category === 'grad-outdoor' ||
    isGradBundling ||
    ((currentPackage?.name || '').toLowerCase().includes('outdoor') && currentPackage?.category !== 'prewed' && !String(currentPackage?.id || '').startsWith('prewed')) ||
    ((currentPackage?.description || '').toLowerCase().includes('outdoor') && currentPackage?.category !== 'prewed' && !String(currentPackage?.id || '').startsWith('prewed'))
  );
  const isOutdoorOnly = hasOutdoorSession && !isGradBundling && (
    isWeddingPackage ||
    isEventDocPackage ||
    currentPackage?.category === 'graduation-outdoor' ||
    currentPackage?.category === 'grad-outdoor' ||
    ((currentPackage?.name || '').toLowerCase().includes('outdoor') && !isGradBundling)
  );
  const activeDateOverride = useMemo(
    () => getDateScheduleOverride(studioConfig, bookingDate, selectedBranch),
    [studioConfig, bookingDate, selectedBranch]
  );
  const isBookingDateClosed = activeDateOverride?.mode === 'closed_all_day';
  const minOutdoorBookingDate = useMemo(() => addDaysToYmd(today, OUTDOOR_MIN_LEAD_DAYS), [today]);
  const effectiveMinBookingDate = hasOutdoorSession ? minOutdoorBookingDate : today;
  const isOutdoorLeadTimeViolated = hasOutdoorSession && Boolean(bookingDate) && !isOutdoorLeadTimeValid(bookingDate, today, OUTDOOR_MIN_LEAD_DAYS);

  // Otomatis arahkan ke tanggal minimal H+2 saat memilih paket Outdoor agar tidak bisa booking dadakan
  useEffect(() => {
    if (hasOutdoorSession && (!bookingDate || bookingDate < minOutdoorBookingDate)) {
      setBookingDate(minOutdoorBookingDate);
    }
  }, [hasOutdoorSession, bookingDate, minOutdoorBookingDate]);

  const outdoorTimeSlots = useMemo(() => {
    if (isBookingDateClosed) return [];
    const configuredOutdoor = getActiveTimeSlots(
      studioConfig,
      selectedBranch,
      'outdoor',
      false,
      { packageId: currentPackage?.id, category: currentPackage?.category, date: bookingDate }
    );
    if (activeDateOverride?.mode === 'custom_slots') {
      return configuredOutdoor;
    }
    return configuredOutdoor.length > 0 ? configuredOutdoor : generateOutdoorTimeSlots(studioConfig, selectedBranch);
  }, [studioConfig, selectedBranch, currentPackage?.id, currentPackage?.category, bookingDate, isBookingDateClosed, activeDateOverride]);
  const maxBackdrops = getPackageMaxBackdrops(currentPackage);
  const baseTimeSlots = useMemo(() => {
    if (isBookingDateClosed) return [];
    const configured = getActiveTimeSlots(
      studioConfig,
      selectedBranch,
      isOutdoorOnly ? 'outdoor' : 'indoor',
      isSelfStudio,
      { packageId: currentPackage?.id, category: currentPackage?.category, date: bookingDate }
    );
    if (activeDateOverride?.mode === 'custom_slots') {
      return configured;
    }
    if (configured && configured.length > 0) {
      return configured;
    }
    return isSelfStudio
      ? getSelfStudioTimeSlots(selectedBranch, studioConfig)
      : getProStudioTimeSlots(selectedBranch, studioConfig);
  }, [studioConfig, selectedBranch, isOutdoorOnly, isSelfStudio, currentPackage?.id, currentPackage?.category, bookingDate, isBookingDateClosed, activeDateOverride]);

  // Durasi Self Studio mengikuti sub-paket (1 slot). Studio Foto 2 BG atau durasi > 30 menit (40-55m) dialokasikan 2 slot (60 menit).
  const sessionSlotsCount: 1 | 2 = (isSelfStudio || isOutdoorOnly) ? 1 : getPackageIndoorSlotsCount(currentPackage);
  const isTwoSlotIndoor = !isSelfStudio && !isOutdoorOnly && sessionSlotsCount === 2;
  const activeSharedFloorRule = useMemo(
    () => resolveActiveSharedFloorRule(studioConfig, selectedBranch),
    [studioConfig, selectedBranch]
  );
  const isCurrentPkgGroup34 = useMemo(
    () => !isSelfStudio && !isOutdoorOnly && isRestrictedSharedFloorPackage(activeSharedFloorRule, currentPackage),
    [activeSharedFloorRule, currentPackage, isSelfStudio, isOutdoorOnly]
  );
  const sessionDurationMinutes = isSelfStudio || isOutdoorOnly
    ? (currentPackage?.durationMinutes || (parseInt(String(currentPackage?.duration || '').replace(/[^0-9]/g, ''), 10) || 60))
    : (isTwoSlotIndoor ? 60 : 30);
  const outdoorSessionDurationMinutes = hasOutdoorSession
    ? (isOutdoorOnly ? (currentPackage?.durationMinutes || (parseInt(String(currentPackage?.duration || '').replace(/[^0-9]/g, ''), 10) || 60)) : 60)
    : 0;
  const isOutdoorOvertime = false;
  const outdoorOvertimeFee = 0;

  // Jika durasi 60 menit (2 slot): Tampilkan jam kelipatan 1 jam (termasuk jam ekstra pagi 06:00, 07:00, reguler 08:00 s.d 20:00) plus slot overtime 20:30
  // Jika durasi 30 menit (1 slot): Tampilkan seluruh slot (termasuk jam ekstra pagi 06:00 s.d 07:30 & reguler 08:00 s.d 20:30)
  const activeTimeSlots = isTwoSlotIndoor
    ? baseTimeSlots.filter(s => s.endsWith(':00') || s === '20:30')
    : baseTimeSlots;

  // Daftar slot yang memiliki biaya tambahan dari konfigurasi aktif timeSlots dashboard (termasuk override tanggal)
  const extraChargeSlotsInfo = useMemo(() => {
    if (isSelfStudio || isOutdoorOnly || isBookingDateClosed) return [];
    const activeSlots = getActiveTimeSlotObjects(
      studioConfig,
      selectedBranch,
      'indoor',
      { packageId: currentPackage?.id, category: currentPackage?.category, date: bookingDate }
    );

    const list: Array<{ time: string; fee: number; shiftName: string; label: string }> = [];

    activeSlots.forEach((s: any) => {
      const charge = typeof s.earlyCharge === 'number' ? s.earlyCharge : 0;
      if (charge > 0) {
        list.push({
          time: s.time,
          fee: charge,
          shiftName: s.shiftName || 'Biaya Tambahan Jam',
          label: `${s.time} WIB`
        });
      }
    });

    // Tambahkan info 20:30 untuk paket sesi 60 menit (2 slot) jika melebihi jam tutup 21:00
    if (isTwoSlotIndoor && activeSlots.some((s: any) => s.time === '20:30')) {
      const has2030 = list.find(item => item.time === '20:30');
      if (!has2030) {
        const slot2030 = activeSlots.find((s: any) => s.time === '20:30');
        const slot2100 = activeSlots.find((s: any) => s.time === '21:00');
        const fee2030 = slot2030?.earlyCharge || slot2100?.earlyCharge || 35000;
        list.push({
          time: '20:30',
          fee: fee2030,
          shiftName: slot2030?.shiftName || 'Overtime Melebihi Jam Tutup (+Rp 35.000)',
          label: '20:30 WIB (Durasi 1 Jam)'
        });
      }
    }

    return list;
  }, [studioConfig, selectedBranch, isSelfStudio, isOutdoorOnly, isTwoSlotIndoor, currentPackage?.id, currentPackage?.category, bookingDate, isBookingDateClosed]);

  // Filter paket berdasarkan tipe ruangan yang aktif (SelfStudio vs Studio Foto)
  const filteredPackages = useMemo(() => {
    return activePackages.filter(pkg => {
      const isPkgSelf = (pkg?.category === 'self-studio' || String(pkg?.id || '').toLowerCase().includes('self'));
      return isSelfStudio ? isPkgSelf : !isPkgSelf;
    });
  }, [isSelfStudio, activePackages]);

  // Tema Warna Pastel untuk Paket Aktif
  const currentPackagePastelTheme = useMemo(() => getPackagePastelTheme(currentPackage), [currentPackage]);

  // Dropdown Paket Studio Foto Interaktif Berwarna Pastel
  const [isPackageDropdownOpen, setIsPackageDropdownOpen] = useState<boolean>(false);
  const [packageCategoryFilter, setPackageCategoryFilter] = useState<string>('all');
  const [packageSearchQuery, setPackageSearchQuery] = useState<string>('');
  const packageDropdownRef = useRef<HTMLDivElement>(null);

  // Click Outside Listener untuk menutup dropdown paket
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (packageDropdownRef.current && !packageDropdownRef.current.contains(event.target as Node)) {
        setIsPackageDropdownOpen(false);
      }
    };
    if (isPackageDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isPackageDropdownOpen]);

  // Filter paket pada dropdown berdasarkan tab kategori & keyword pencarian
  const displayedDropdownPackages = useMemo(() => {
    return filteredPackages.filter(pkg => {
      const theme = getPackagePastelTheme(pkg);
      const matchesCategory =
        packageCategoryFilter === 'all' ||
        (packageCategoryFilter === 'grad-indoor' && theme.key === 'grad-indoor') ||
        (packageCategoryFilter === 'grad-outdoor' && theme.key === 'grad-outdoor') ||
        (packageCategoryFilter === theme.key);

      const matchesSearch =
        !packageSearchQuery.trim() ||
        pkg.name.toLowerCase().includes(packageSearchQuery.toLowerCase()) ||
        (pkg.description && pkg.description.toLowerCase().includes(packageSearchQuery.toLowerCase())) ||
        theme.categoryLabel.toLowerCase().includes(packageSearchQuery.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [filteredPackages, packageCategoryFilter, packageSearchQuery]);

  const selectedSelfStudioCategory = activeSelfStudioGroups.find(group => group.category === selfStudioCategory)
    || activeSelfStudioGroups[0] || SELF_STUDIO_SUB_PACKAGES[0];
  const selectedSelfStudioOption = selectedSelfStudioCategory.options.find(option => option.id === selfStudioSubPackage)
    || selectedSelfStudioCategory.options[0];
  const hasFreePrint = isSelfStudio && selectedSelfStudioOption.hasFreePrint;

  useEffect(() => {
    if (!isSelfStudio) return;
    const selectedOption = activeSelfStudioGroups.flatMap(group => group.options).find(option => option.id === selectedPackageId);
    if (selectedOption) {
      const selectedGroup = activeSelfStudioGroups.find(group => group.options.some(option => option.id === selectedOption.id));
      if (selectedGroup) setSelfStudioCategory(selectedGroup.category);
      setSelfStudioSubPackage(selectedOption.id);
      if (!selectedOption.hasFreePrint) {
        setUkuranCetak('');
        setGridCetak('');
      }
    }
  }, [isSelfStudio, selectedPackageId]);

  // Fetch Slot Terisi & Backdrop Terpakai dari Google Sheets secara Real-Time
  useEffect(() => {
    if (!isOpen || !bookingDate) return;

    let isMounted = true;
    setIsLoadingSlots(true);
    setBookedSlots([]);
    setSlotClientCounts({});
    setOutdoorSlotClientCounts({});
    setSlotBackdrops({});
    setSlotSelfStudioBookings({});
    setIvoryConflictSlots({});
    setSelfStudioConflictSlots({});
    setSlotSharedFloorGroupBookings({});

    const typeKey = selectedBranch === 'cabang-2' ? 'all' : (isSelfStudio ? 'selfstudio' : 'studio_foto');

    fetchBookingApi(`action=check_slots&date=${encodeURIComponent(bookingDate)}&studio_type=${encodeURIComponent(typeKey)}&branch=${encodeURIComponent(selectedBranch)}`)
      .then(res => res.json())
      .then(data => {
        if (isMounted && data) {
          setBookedSlots(Array.isArray(data.bookedSlots)
            ? data.bookedSlots.map(normalizeSlotTime).filter(Boolean)
            : []);
          if (data.slotCounts && typeof data.slotCounts === 'object') {
            const counts: { [s: string]: number } = {};
            Object.entries(data.slotCounts).forEach(([slotRaw, count]) => {
              const sNorm = normalizeSlotTime(slotRaw);
              if (sNorm) counts[sNorm] = Number(count) || 0;
            });
            setSlotClientCounts(counts);
          } else {
            setSlotClientCounts({});
          }
          if (data.slotBackdrops && typeof data.slotBackdrops === 'object') {
            const normalizedSlotBackdrops: { [s: string]: string[] } = {};
            Object.entries(data.slotBackdrops).forEach(([slotRaw, bds]) => {
              const sNorm = normalizeSlotTime(slotRaw);
              if (sNorm && Array.isArray(bds)) {
                normalizedSlotBackdrops[sNorm] = (bds as string[]).map(b => String(b).trim());
              }
            });
            setSlotBackdrops(normalizedSlotBackdrops);
          } else {
            setSlotBackdrops({});
          }
          if (data.outdoorSlotCounts && typeof data.outdoorSlotCounts === 'object') {
            const counts: { [s: string]: number } = {};
            Object.entries(data.outdoorSlotCounts).forEach(([slotRaw, count]) => {
              const sNorm = normalizeSlotTime(slotRaw);
              if (sNorm) counts[sNorm] = Number(count) || 0;
            });
            setOutdoorSlotClientCounts(counts);
          } else {
            setOutdoorSlotClientCounts({});
          }
          if (data.slotSelfStudioCounts && typeof data.slotSelfStudioCounts === 'object') {
            const counts: { [s: string]: number } = {};
            Object.entries(data.slotSelfStudioCounts).forEach(([slotRaw, count]) => {
              const sNorm = normalizeSlotTime(slotRaw);
              if (sNorm) counts[sNorm] = Number(count) || 0;
            });
            setSlotSelfStudioBookings(counts);
          } else {
            setSlotSelfStudioBookings({});
          }
          if (data.ivoryConflictSlots && typeof data.ivoryConflictSlots === 'object') {
            const counts: { [s: string]: number } = {};
            Object.entries(data.ivoryConflictSlots).forEach(([slotRaw, count]) => {
              const sNorm = normalizeSlotTime(slotRaw);
              if (sNorm) counts[sNorm] = Number(count) || 0;
            });
            setIvoryConflictSlots(counts);
          } else {
            setIvoryConflictSlots({});
          }
          if (data.selfStudioConflictSlots && typeof data.selfStudioConflictSlots === 'object') {
            const counts: { [s: string]: number } = {};
            Object.entries(data.selfStudioConflictSlots).forEach(([slotRaw, count]) => {
              const sNorm = normalizeSlotTime(slotRaw);
              if (sNorm) counts[sNorm] = Number(count) || 0;
            });
            setSelfStudioConflictSlots(counts);
          } else {
            setSelfStudioConflictSlots({});
          }
          if (data.slotSharedFloorGroupCounts && typeof data.slotSharedFloorGroupCounts === 'object') {
            const counts: { [s: string]: number } = {};
            Object.entries(data.slotSharedFloorGroupCounts).forEach(([slotRaw, count]) => {
              const sNorm = normalizeSlotTime(slotRaw);
              if (sNorm) counts[sNorm] = Number(count) || 0;
            });
            setSlotSharedFloorGroupBookings(counts);
          } else {
            setSlotSharedFloorGroupBookings({});
          }
        }
      })
      .catch(err => {
        console.warn('Gagal memuat status ketersediaan slot dari Google Sheets:', err);
        if (isMounted) {
          setBookedSlots([]);
          setSlotClientCounts({});
          setOutdoorSlotClientCounts({});
          setSlotBackdrops({});
          setSlotSelfStudioBookings({});
          setIvoryConflictSlots({});
          setSelfStudioConflictSlots({});
          setSlotSharedFloorGroupBookings({});
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingSlots(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, bookingDate, selectedPackageId, selectedBranch, isSelfStudio]);

  // Mendapatkan slot-slot yang terpakai oleh durasi sesi foto (1 Slot = 30M, 2 Slot = 60M)
  const getOccupiedSlotsForStart = (startSlot: string): string[] => {
    const norm = normalizeSlotTime(startSlot);
    if (!norm) return [];
    if (sessionSlotsCount === 1) return [norm];

    // Untuk sesi 2 slot (60 Menit): ambil slot awal (misal 08:00) dan slot 30 menit berikutnya (misal 08:30)
    const baseIdx = baseTimeSlots.indexOf(norm);
    if (baseIdx !== -1 && baseIdx + 1 < baseTimeSlots.length) {
      return [norm, baseTimeSlots[baseIdx + 1]];
    }
    return [norm];
  };

  // Helper untuk menghitung jumlah klien per slot (Kapasitas Maksimal: 3 Klien per Slot Jam)
  const getSlotClientCount = (slotTimeStr: string): number => {
    const sNorm = normalizeSlotTime(slotTimeStr);
    if (slotClientCounts[sNorm] !== undefined) {
      return slotClientCounts[sNorm];
    }
    if (slotBackdrops[sNorm] && Array.isArray(slotBackdrops[sNorm])) {
      return slotBackdrops[sNorm].length;
    }
    if (bookedSlots.includes(sNorm)) {
      return 1;
    }
    return 0;
  };

  // Aturan Kapasitas per Slot: Dinamis membaca override tanggal tertentu lalu timeSlots dashboard
  const getSlotMaxCapacity = (slotTimeStr: string): number => {
    const sNorm = normalizeSlotTime(slotTimeStr);
    const effective = getSlotEffectiveMaxCapacity(sNorm, studioConfig, selectedBranch, bookingDate);
    if (effective !== null) {
      return effective;
    }
    const [h, m] = sNorm.split(':').map(Number);
    const totalMinutes = (h || 0) * 60 + (m || 0);
    if (totalMinutes < 11 * 60 + 30) {
      return 2;
    }
    return 3;
  };

  // Mengecek apakah suatu slot valid untuk dijadikan jam mulai reservasi (Durasi Dinamis: 1 Slot vs 2 Slot)
  const isSlotAvailableForBooking = (startSlot: string): { isAvailable: boolean; reason?: string } => {
    if (isBookingDateClosed) {
      return {
        isAvailable: false,
        reason: activeDateOverride?.note || 'Studio tutup / libur pada tanggal ini'
      };
    }

    const neededSlots = getOccupiedSlotsForStart(startSlot);
    if (neededSlots.length === 0) return { isAvailable: false, reason: 'Slot tidak valid' };

    const closedDateSet = new Set((activeDateOverride?.closedSlots || []).map(normalizeSlotTime));
    const openedDateSet = new Set((activeDateOverride?.openedSlots || []).map(normalizeSlotTime));

    for (let i = 0; i < neededSlots.length; i++) {
      const s = neededSlots[i];
      const sNorm = normalizeSlotTime(s);

      if (closedDateSet.has(sNorm) || activeDateOverride?.slotOverrides?.[sNorm]?.active === false) {
        return {
          isAvailable: false,
          reason: activeDateOverride?.note
            ? `Slot jam ${s} ditutup (${activeDateOverride.note})`
            : `Slot jam ${s} ditutup khusus pada tanggal ini`
        };
      }

      const isForceOpenedForDate = openedDateSet.has(sNorm) || activeDateOverride?.slotOverrides?.[sNorm]?.active === true;

      // Validasi status aktif slot langsung dari konfigurasi dashboard studioConfig (kecuali dibuka paksa khusus tanggal ini)
      if (!isForceOpenedForDate) {
        const configuredSlot = ((studioConfig as any).timeSlots || []).find((slot: any) => {
          return normalizeSlotTime(slot.time) === sNorm;
        });
        if (configuredSlot) {
          const branches = configuredSlot.applicableBranches || ['cabang-1', 'cabang-2'];
          if (!branches.includes(selectedBranch)) {
            return { isAvailable: false, reason: `Slot jam ${s} tidak tersedia untuk studio terpilih` };
          }
          if (configuredSlot.activeByBranch && configuredSlot.activeByBranch[selectedBranch] !== undefined) {
            if (!configuredSlot.activeByBranch[selectedBranch]) {
              return { isAvailable: false, reason: `Slot jam ${s} sedang dinonaktifkan oleh studio` };
            }
          } else if (configuredSlot.active === false) {
            return { isAvailable: false, reason: `Slot jam ${s} sedang dinonaktifkan oleh studio` };
          }
        }
      }

      const count = getSlotClientCount(s);
      const maxCapacity = getSlotMaxCapacity(s);
      if (count >= maxCapacity) {
        return {
          isAvailable: false,
          reason: i === 0 ? `Slot jam ${s} sudah penuh (maks. ${maxCapacity} klien)` : `Slot lanjutan (${s}) sudah penuh (maks. ${maxCapacity} klien)`
        };
      }

      if (selectedBranch === 'cabang-1' && isSelfStudio && (ivoryConflictSlots[s] || 0) > 0) {
        return {
          isAvailable: false,
          reason: i === 0
            ? 'Slot Self Studio tidak tersedia karena Ivory Mediterania sedang terpakai'
            : `Slot lanjutan (${s}) bentrok dengan Ivory Mediterania`
        };
      }

      // =========================================================================
      // ATURAN VALIDASI KHUSUS SELF STUDIO DI STUDIO 2:
      // HANYA BISA AKTIF jika Putih, Abu-abu, Cream, dan Coklat = 0
      // Catatan: Jika ada klien memakai "Hitam", Self Studio TETAP DIIZINKAN (Valid)
      // =========================================================================
      if (selectedBranch === 'cabang-2' && isSelfStudio) {
        const bdsInSlot = (slotBackdrops[s] || []).map(b => String(b || '').toLowerCase());
        const selfStudioBookingsCount = slotSelfStudioBookings[s] || 0;
        let countPutih = 0;
        let countAbu = 0;
        let countCream = 0;
        let countCoklat = 0;
        let countSelfStudio = 0;

        bdsInSlot.forEach(b => {
          if (b.includes('pass foto') || b.includes('passfoto')) return;
          if (b.includes('putih') || b.includes('white')) countPutih++;
          if (b.includes('abu') || b.includes('grey') || b.includes('gray') || b.includes('misty')) countAbu++;
          if (b.includes('cream') || b.includes('krem') || b.includes('cozy')) countCream++;
          if (b.includes('coklat') || b.includes('cokelat') || b.includes('brown') || b.includes('window') || b.includes('jendela')) countCoklat++;
          if (b.includes('self') || b.includes('biru') || b.includes('blue')) countSelfStudio++;
        });

        const selfStudioAlreadyBooked = selfStudioBookingsCount >= 1 || countSelfStudio >= 1;
        const canBookSelfStudio = (
          !selfStudioAlreadyBooked &&
          countPutih === 0 &&
          countAbu === 0 &&
          countCream === 0 &&
          countCoklat === 0
        );

        if (!canBookSelfStudio) {
          const usedList: string[] = [];
          if (countPutih > 0) usedList.push('Putih');
          if (countAbu > 0) usedList.push('Abu-abu');
          if (countCream > 0) usedList.push('Cream');
          if (countCoklat > 0) usedList.push('Coklat');
          if (selfStudioAlreadyBooked && usedList.length === 0) usedList.push('Bilik Self Studio');

          return {
            isAvailable: false,
            reason: i === 0
              ? `Self Studio tidak tersedia (${usedList.join(', ')} sedang terpakai)`
              : `Slot lanjutan (${s}) bentrok dengan background ${usedList.join(', ')}`
          };
        }
      }
    }

    // =========================================================================
    // ATURAN SHARED FLOOR BLOCKING 2-ARAH STUDIO 2 (DINOYO) — CONFIGURABLE
    // =========================================================================
    if (activeSharedFloorRule) {
      // Arah 1: Jika sudah ada Group Paket 3/4 di slot ini -> Self-Photo otomatis terblokir
      if (isSelfStudio) {
        const sfGroupBlock = evaluateBlockedByGroup34AtSlots({
          rule: activeSharedFloorRule,
          occupiedSlots: neededSlots,
          slotSharedFloorGroupBookings,
          isSelfStudio: true
        });
        if (!sfGroupBlock.isAvailable) {
          return sfGroupBlock;
        }
      }

      // Arah 2 (Reverse Check): Jika klien memilih Group Paket 3/4 -> terblokir jika ada Classic Brown Window,
      // Cozy Cream Corner, Misty Grey, List White Panel, atau Self-Photo. Black Noir (non-Self) tetap diizinkan.
      if (isCurrentPkgGroup34) {
        const reverseCheck = evaluateGroup34ReverseSlotAvailability({
          rule: activeSharedFloorRule,
          occupiedSlots: neededSlots,
          slotBackdrops,
          slotSelfStudioBookings
        });
        if (!reverseCheck.isAvailable) {
          return { isAvailable: false, reason: reverseCheck.reason };
        }
      }
    }

    // Aturan Jarak Waktu Minimal 90 Menit jika paket memiliki sesi Outdoor (Bundling)
    if (hasOutdoorSession && !isOutdoorOnly && outdoorTimeSlot) {
      const [slotStatus] = getAvailableSecondSessionTimes(outdoorTimeSlot, [startSlot], 90);
      if (slotStatus?.disabled) {
        return {
          isAvailable: false,
          reason: `Jarak minimal antar sesi 90 menit (selisih: ${slotStatus.gapMinutes} menit dari Outdoor ${outdoorTimeSlot} WIB)`
        };
      }
    }

    return { isAvailable: true };
  };

  const isOutdoorTimeSlotAvailable = (startSlot: string): { isAvailable: boolean; reason?: string } => {
    if (isOutdoorLeadTimeViolated) {
      return {
        isAvailable: false,
        reason: `Booking jadwal Outdoor tidak bisa dadakan — minimal H-2 (mulai ${formatIndonesianDate(minOutdoorBookingDate)})`
      };
    }
    if (isBookingDateClosed) {
      return {
        isAvailable: false,
        reason: activeDateOverride?.note || 'Studio tutup / libur pada tanggal ini'
      };
    }
    const normStart = normalizeSlotTime(startSlot);
    if ((activeDateOverride?.closedSlots || []).map(normalizeSlotTime).includes(normStart)) {
      return {
        isAvailable: false,
        reason: activeDateOverride?.note
          ? `Slot ${normStart} ditutup (${activeDateOverride.note})`
          : `Slot ${normStart} ditutup khusus pada tanggal ini`
      };
    }

    const outdoorAvailability = checkOutdoorSlotAvailability(
      startSlot,
      outdoorSlotClientCounts,
      false,
      outdoorTimeSlots
    );
    if (!outdoorAvailability.isAvailable) {
      return outdoorAvailability;
    }

    // Aturan Jarak Waktu Minimal 90 Menit Antar Sesi (Bundling Indoor & Outdoor)
    if (hasOutdoorSession && !isOutdoorOnly && timeSlot) {
      const [slotStatus] = getAvailableSecondSessionTimes(timeSlot, [startSlot], 90);
      if (slotStatus?.disabled) {
        return {
          isAvailable: false,
          reason: `Jarak minimal antar sesi 90 menit (selisih: ${slotStatus.gapMinutes} menit dari Indoor ${timeSlot} WIB)`
        };
      }
    }

    return { isAvailable: true };
  };

  const formatSessionRange = (start: string, durationMins: number): string => {
    const end = calculateEndTime(start, durationMins);
    const [sh, sm] = String(start || '08:00').split(':').map(Number);
    const totalEndMins = ((Number.isFinite(sh) ? sh : 8) * 60) + (Number.isFinite(sm) ? sm : 0) + (Number(durationMins) || 60);
    if (totalEndMins >= 24 * 60) {
      return `${start} - ${end} (+1 hari)`;
    }
    return `${start} - ${end}`;
  };
  const formattedIndoorTime = formatSessionRange(timeSlot, sessionDurationMinutes);
  const formattedOutdoorTime = hasOutdoorSession
    ? formatSessionRange(outdoorTimeSlot, outdoorSessionDurationMinutes)
    : '';
  const formattedSessionTime = isOutdoorOnly
    ? formattedOutdoorTime
    : hasOutdoorSession
      ? `Indoor ${formattedIndoorTime} | Outdoor ${formattedOutdoorTime}`
      : formattedIndoorTime;
  const currentOccupiedSlots = getOccupiedSlotsForStart(timeSlot);

  // Otomatis pindah ke slot yang tersedia jika slot yang sedang aktif ternyata tidak valid / tidak ada di activeTimeSlots / penuh / terlalu dekat
  useEffect(() => {
    const currentAvailability = isSlotAvailableForBooking(timeSlot);
    if (!activeTimeSlots.includes(timeSlot) || !currentAvailability.isAvailable) {
      const firstAvailable = activeTimeSlots.find(s => isSlotAvailableForBooking(s).isAvailable);
      if (firstAvailable) {
        setTimeSlot(firstAvailable);
      } else if (activeTimeSlots.length > 0) {
        setTimeSlot(activeTimeSlots[0]);
      }
    }
  }, [slotClientCounts, slotBackdrops, slotSelfStudioBookings, ivoryConflictSlots, selfStudioConflictSlots, slotSharedFloorGroupBookings, activeSharedFloorRule, isCurrentPkgGroup34, activeTimeSlots, timeSlot, sessionSlotsCount, selectedPackageId, maxBackdrops, selectedBranch, outdoorTimeSlot, hasOutdoorSession, isOutdoorOnly]);

  useEffect(() => {
    if (!hasOutdoorSession) return;
    if (!isOutdoorTimeSlotAvailable(outdoorTimeSlot).isAvailable) {
      const firstAvailable = outdoorTimeSlots.find(slot => isOutdoorTimeSlotAvailable(slot).isAvailable);
      if (firstAvailable) setOutdoorTimeSlot(firstAvailable);
    }
  }, [hasOutdoorSession, outdoorTimeSlot, outdoorTimeSlots, slotClientCounts, selectedBranch, timeSlot]);

  useEffect(() => {
    if (preselectedPackageId) setSelectedPackageId(preselectedPackageId);
    if (preselectedBackdropId) setSelectedBackdropIds([preselectedBackdropId]);
    if (preselectedFrameId) setSelectedFrameId(preselectedFrameId);
  }, [preselectedPackageId, preselectedBackdropId, preselectedFrameId]);

  const activeDynamicBackdrops = useMemo(() => {
    const raw = (studioConfig as any)?.backgrounds;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.filter((b: any) => b.active !== false);
    }
    return BACKDROPS;
  }, [studioConfig]);

  const availableBackdrops = useMemo(() => {
    const branchKey = (selectedBranch as StudioBranch) || 'cabang-1';
    const filtered = activeDynamicBackdrops.filter((b: any) =>
      (b.applicableBranches || ['cabang-1']).includes(branchKey) &&
      b.applicableTo?.includes(isSelfStudio ? 'self-studio' : 'pro-studio')
    );
    if (filtered.length > 0) return filtered;
    return selectedBranch === 'cabang-1' && isSelfStudio ? SELF_STUDIO_1_BACKGROUNDS : [];
  }, [activeDynamicBackdrops, selectedBranch, isSelfStudio]);

  useEffect(() => {
    if (isPassFoto) return;
    setSelectedBackdropIds([]);
  }, [isSelfStudio, selectedBranch, isPassFoto]);

  // Cek ketersediaan backdrop spesifik berdasarkan slot jam yang dipilih & aturan validasi studio
  const getBackdropAvailability = (backdropId: string): { isAvailable: boolean; reason?: string; isSharedRotation?: boolean; sharedNote?: string } => {
    const bdObj = availableBackdrops.find(b => b.id === backdropId) || activeDynamicBackdrops.find((b: any) => b.id === backdropId) || BACKDROPS.find(b => b.id === backdropId);
    if (!bdObj) return { isAvailable: true };

    const normTime = normalizeSlotTime(timeSlot);
    const bookedForSlot = (slotBackdrops[normTime] || []).map(b => String(b).toLowerCase());
    const bdIdLower = bdObj.id.toLowerCase();
    const occupiedForSlot = getOccupiedSlotsForStart(normTime);

    // 0. Pembatasan Package-to-Background & Reverse Check (Studio 2 Dinoyo — Foto Group Paket 3 & 4)
    if (activeSharedFloorRule && isCurrentPkgGroup34) {
      if (!isAllowedBackdropForRestrictedPackage(activeSharedFloorRule, bdObj)) {
        return {
          isAvailable: false,
          reason: activeSharedFloorRule.restrictionReason
        };
      }
      const reverseCheck = evaluateGroup34ReverseSlotAvailability({
        rule: activeSharedFloorRule,
        occupiedSlots: occupiedForSlot,
        slotBackdrops,
        slotSelfStudioBookings
      });
      if (!reverseCheck.isAvailable) {
        return {
          isAvailable: false,
          reason: reverseCheck.reason
        };
      }
    }

    // 1. Pembatasan Khusus 1 Klien yang Mengambil Paket 2 Background (cek terlebih dahulu agar alasan bentrok 1 sesi jelas)
    if (maxBackdrops > 1 && selectedBackdropIds.length > 0) {
      const conflictingSelected = selectedBackdropIds.find(selId => selId !== backdropId && isConflictingBackdrop(selId, backdropId));
      if (conflictingSelected) {
        const otherBd = availableBackdrops.find(b => b.id === conflictingSelected) || BACKDROPS.find(b => b.id === conflictingSelected);
        return {
          isAvailable: false,
          reason: `Dilarang digabung dengan ${otherBd?.name || 'Latar Terpilih'} dalam 1 sesi reservasi`
        };
      }
    }

    // 2. Validasi Self Studio (tetap single-use 1 klien per bilik/latar)
    if (isSelfStudio) {
      if (activeSharedFloorRule) {
        const sfGroupBlock = evaluateBlockedByGroup34AtSlots({
          rule: activeSharedFloorRule,
          occupiedSlots: occupiedForSlot,
          slotSharedFloorGroupBookings,
          isSelfStudio: true,
          candidateBackdrop: bdObj
        });
        if (!sfGroupBlock.isAvailable) {
          return {
            isAvailable: false,
            reason: sfGroupBlock.reason
          };
        }
      }
      if (selectedBranch === 'cabang-2') {
        const isAlreadyBooked = bookedForSlot.some(b => {
          const lower = b.toLowerCase();
          return lower.includes(bdObj.name.toLowerCase()) || lower.includes(bdIdLower) ||
            (bdIdLower.includes('abu') && lower.includes('abu')) ||
            (bdIdLower.includes('biru') && lower.includes('biru')) ||
            (bdIdLower.includes('putih') && lower.includes('putih')) ||
            (bdIdLower.includes('cream') && (lower.includes('cream') || lower.includes('krem')));
        });
        if (isAlreadyBooked) {
          return {
            isAvailable: false,
            reason: `Sudah dipilih oleh klien lain di jam ${normTime} WIB`
          };
        }
      } else {
        const isAlreadyBooked = bookedForSlot.some(b => b.includes(bdObj.name.toLowerCase()) || b.includes(bdIdLower));
        if (isAlreadyBooked) {
          return {
            isAvailable: false,
            reason: `Sudah dipilih oleh klien lain di jam ${normTime} WIB`
          };
        }
      }
      return { isAvailable: true };
    }

    // 3. Validasi Cross-Stage Khusus Studio 1: Ivory Mediterania <-> Self Studio
    const occupiedForIvory = getOccupiedSlotsForStart(normTime);
    if (selectedBranch === 'cabang-1' && bdIdLower === 'ivory-mediterania' && occupiedForIvory.some(s => (selfStudioConflictSlots[s] || 0) > 0)) {
      return {
        isAvailable: false,
        reason: `Area Ivory Mediterania sedang dipakai Self Studio pada rentang jam ${normTime} WIB`
      };
    }

    // 3b. Validasi Arah 1 Studio 2 (Dinoyo): Jika slot sedang dipakai Foto Group Paket 3/4,
    // blokir Classic Brown Window, Cozy Cream Corner, Misty Grey, dan List White Panel.
    // Pengecualian: Black Noir tetap TERBUKA untuk paket non-Self-Photo.
    if (activeSharedFloorRule) {
      const forwardGroupBlock = evaluateBlockedByGroup34AtSlots({
        rule: activeSharedFloorRule,
        occupiedSlots: occupiedForSlot,
        slotSharedFloorGroupBookings,
        isSelfStudio: false,
        candidateBackdrop: bdObj
      });
      if (!forwardGroupBlock.isAvailable) {
        return {
          isAvailable: false,
          reason: forwardGroupBlock.reason
        };
      }
    }

    // 4. Validasi Studio Foto (Studio 1 & Studio 2) dengan Sistem Penjadwalan Bergantian (Rotasi 30 Menit + 30 Menit) sesuai pengaturan Admin Dashboard
    const rotationSettings = getBackdropRotationSettings(studioConfig, selectedBranch);
    return evaluateAlternatingBackdropAvailability({
      branch: selectedBranch,
      startSlot: normTime,
      slotBackdrops,
      availableBackdrops,
      maxBackdrops,
      requiredSlotsCount: sessionSlotsCount,
      selectedBackdropIds,
      candidateBackdropId: backdropId,
      rotationSettings
    });
  };

  useEffect(() => {
    if (isPassFoto) return;
    // Reset selected backdrop jika tidak applicable atau tidak available
    const validIds = selectedBackdropIds.filter(id => {
      const isApplicable = availableBackdrops.some(b => b.id === id);
      const avail = getBackdropAvailability(id);
      return isApplicable && avail.isAvailable;
    });

    if (validIds.length === 0 && isCurrentPkgGroup34 && activeSharedFloorRule) {
      const allowedBd = availableBackdrops.find(b =>
        isAllowedBackdropForRestrictedPackage(activeSharedFloorRule, b) &&
        getBackdropAvailability(b.id).isAvailable
      );
      if (allowedBd) {
        setSelectedBackdropIds([allowedBd.id]);
        return;
      }
    }

    if (validIds.length === 0 && selectedBackdropIds.length > 0) {
      setSelectedBackdropIds([]);
    } else if (maxBackdrops === 1 && validIds.length > 1) {
      setSelectedBackdropIds([validIds[0]]);
    } else if (validIds.length !== selectedBackdropIds.length && validIds.length > 0) {
      setSelectedBackdropIds(validIds);
    }
  }, [selectedPackageId, selectedBranch, timeSlot, isSelfStudio, isPassFoto, availableBackdrops, maxBackdrops, slotBackdrops, ivoryConflictSlots, selfStudioConflictSlots, slotSharedFloorGroupBookings, activeSharedFloorRule, isCurrentPkgGroup34, selectedBackdropIds]);

  const handleSelectBackdrop = (id: string) => {
    const avail = getBackdropAvailability(id);
    if (!avail.isAvailable) {
      alert(`Mohon maaf, background ${BACKDROPS.find(b => b.id === id)?.name || ''} ${avail.reason}.`);
      return;
    }

    if (maxBackdrops === 1) {
      setSelectedBackdropIds([id]);
    } else {
      if (selectedBackdropIds.includes(id)) {
        if (selectedBackdropIds.length > 1) {
          setSelectedBackdropIds(selectedBackdropIds.filter(bId => bId !== id));
        }
      } else {
        if (selectedBackdropIds.length < 2) {
          if (selectedBackdropIds.length === 1 && isConflictingBackdrop(selectedBackdropIds[0], id)) {
            alert(`Background ${BACKDROPS.find(b => b.id === id)?.name} dan ${BACKDROPS.find(b => b.id === selectedBackdropIds[0])?.name} berada di area panggung yang sama sehingga tidak bisa dipilih bersamaan.`);
            return;
          }
          setSelectedBackdropIds([...selectedBackdropIds, id]);
        } else {
          if (isConflictingBackdrop(selectedBackdropIds[0], id)) {
            alert(`Background ${BACKDROPS.find(b => b.id === id)?.name} tidak bisa digabung dengan ${BACKDROPS.find(b => b.id === selectedBackdropIds[0])?.name} (area panggung sama).`);
            return;
          }
          setSelectedBackdropIds([selectedBackdropIds[0], id]);
        }
      }
    }
  };

  const selectedBackdropObjects = selectedBackdropIds
    .map(id => BACKDROPS.find(b => b.id === id))
    .filter(Boolean);

  const backdropDisplayName = isPassFoto
    ? `Background Cetak: ${passFotoColor || 'Belum Dipilih'} • Ukuran: ${passFotoPrintSize} • Kertas: ${passFotoPaperType}`
    : selectedBackdropObjects.length > 1
      ? `Background 1: ${selectedBackdropObjects[0]?.name} & Background 2: ${selectedBackdropObjects[1]?.name}`
      : (isOutdoorOnly ? '-' : (selectedBackdropObjects[0]?.name || availableBackdrops[0]?.name || 'Background Standar'));

  const currentFrame = useMemo(() => {
    const s = currentSeries || selfStudioPrintLayouts[0];
    const v = currentVariant || s?.items?.[0];
    return {
      id: v?.id || s?.id || 'grid-3',
      name: s ? `${s.categoryLabel}${v ? ` — ${v.code} (${v.title})` : ''}` : 'Grid 3 (Photo Strip 3)',
      gridType: s?.formatBadge || 'Format Photo Strip',
      seriesId: s?.id,
      seriesLabel: s?.categoryLabel,
      variantCode: v?.code || '',
      variantTitle: v?.title || ''
    };
  }, [currentSeries, currentVariant, selfStudioPrintLayouts]);

  // Kalkulasi Biaya & Diskon
  const packagePrice = currentPackage.price;
  const addOnsTotalPrice = Object.entries(selectedAddOns).reduce((sum, [id, qty]) => {
    const addOn = activeAddOnsList.find(a => a.id === id) || ADD_ONS.find(a => a.id === id);
    const numQty = typeof qty === 'number' ? qty : Number(qty) || 0;
    return sum + (addOn ? addOn.price * numQty : 0);
  }, 0);
  const selectedAddOnDetails = Object.entries(selectedAddOns)
    .map(([id, qty]) => {
      const addOn = activeAddOnsList.find(item => item.id === id) || ADD_ONS.find(item => item.id === id);
      const quantity = Number(qty) || 0;
      return addOn && quantity > 0
        ? { ...addOn, quantity, subtotal: addOn.price * quantity }
        : null;
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const muaVendorOptions = useMemo(() => {
    const cfgVendors = (studioConfig as any)?.muaVendors;
    if (Array.isArray(cfgVendors) && cfgVendors.length > 0) {
      return cfgVendors.map((v: any) => {
        const services = (v.categories || []).flatMap((cat: any) =>
          (cat.subPackages || []).map((pkg: any) => ({
            id: pkg.id || `${v.id}-${cat.id}-${pkg.name}`,
            name: `${cat.name ? cat.name + ' — ' : ''}${pkg.name || 'Paket MUA'}`,
            price: Number(pkg.price) || 0,
            duration: pkg.duration || '45 menit',
            description: Array.isArray(pkg.features) ? pkg.features.join(', ') : (cat.description || '')
          }))
        );
        const prices = services.map((s: any) => s.price).filter((p: number) => p > 0);
        return {
          id: v.id || v.name,
          name: v.name || 'Vendor MUA',
          specialty: v.tagline || 'Makeup & Styling Studio',
          location: 'Hamasa.Pict',
          priceStart: prices.length > 0 ? Math.min(...prices) : 0,
          services
        };
      });
    }
    return MUA_VENDOR_OPTIONS;
  }, [studioConfig]);
  const selectedMuaVendor = muaVendorOptions.find(v => v.id === selectedMuaVendorId) || muaVendorOptions[0];
  const muaCartTotal = muaCart.reduce((sum, item) => {
    const vendor = muaVendorOptions.find(v => v.id === item.vendorId);
    const service = vendor?.services.find(s => s.id === item.serviceId);
    return sum + (service ? service.price * item.quantity : 0);
  }, 0);

  const muaCartDetails = muaCart.map(item => {
    const vendor = muaVendorOptions.find(v => v.id === item.vendorId);
    const service = vendor?.services.find(s => s.id === item.serviceId);
    return service && vendor ? {
      vendorName: vendor.name,
      serviceName: service.name,
      quantity: item.quantity,
      price: service.price,
      subtotal: service.price * item.quantity
    } : null;
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  const muaCartSummary = muaCartDetails.map(item => `${item.serviceName} (${item.quantity}x)`).join(', ') || '-';

  // Biaya tambahan jam (ekstra pagi / shift berbayar / overtime tutup studio)
  // Dinamis membaca konfigurasi timeSlots dari dashboard studioConfig
  const currentSlotChargeInfo = getSlotExtraChargeInfo(
    timeSlot,
    studioConfig,
    selectedBranch,
    sessionSlotsCount === 2,
    bookingDate
  );
  const overtimeFee = (!isSelfStudio && !isOutdoorOnly) ? currentSlotChargeInfo.fee : 0;
  const isEarlyMorningStudio = !isSelfStudio && !isOutdoorOnly && normalizeSlotTime(timeSlot) === '07:00';
  const earlyMorningFee = 0;
  const isLateNightOvertime = !isSelfStudio && !isOutdoorOnly && (
    (sessionSlotsCount === 2 && normalizeSlotTime(timeSlot) === '20:30') ||
    Boolean((currentSlotChargeInfo as any)?.isOvertime) ||
    Boolean(currentSlotChargeInfo?.shiftName?.toLowerCase().includes('overtime'))
  );
  const lateNightOvertimeFee = isLateNightOvertime ? overtimeFee : 0;

  const subtotal = packagePrice + addOnsTotalPrice + muaCartTotal + overtimeFee;

  const discountValue = calculatePromoDiscountAmount(appliedPromo, subtotal, packagePrice);

  const baseTotal = Math.max(0, subtotal - discountValue);
  const qrisFeePercent = Math.min(100, Math.max(0, Number(paymentConfig.qrisFeePercent ?? 1) || 0));
  const qrisFeePercentLabel = Number.isInteger(Math.round(qrisFeePercent * 100) / 100)
    ? String(Math.round(qrisFeePercent * 100) / 100)
    : String(Math.round(qrisFeePercent * 100) / 100);
  const qrisMaxAmount = Number(paymentConfig.qrisMaxAmount ?? QRIS_DEFAULT_MAX_AMOUNT) || QRIS_DEFAULT_MAX_AMOUNT;
  const qrisDpOnly = paymentConfig.qrisDpOnly !== false;
  const prospectiveQrisFee = qrisFeePercent > 0 ? Math.round(baseTotal * (qrisFeePercent / 100)) : 0;
  const prospectiveQrisTotal = baseTotal + prospectiveQrisFee;
  const prospectiveQrisPayAmount = paymentOption === 'dp'
    ? Math.round(prospectiveQrisTotal * 0.5)
    : prospectiveQrisTotal;
  const qrisEligibility = validateQrisEligibility({
    paymentOption,
    amount: prospectiveQrisPayAmount,
    qrisEnabled: isQrisEnabled,
    maxAmount: qrisMaxAmount,
    dpOnly: qrisDpOnly
  });
  const isQrisSelectable = qrisEligibility.allowed;

  // Otomatis alihkan ke Transfer BCA jika klien memilih Lunas atau DP > Rp 500.000
  useEffect(() => {
    if (paymentMethod === 'qris' && !isQrisSelectable && isBcaEnabled) {
      setPaymentMethod('bca');
    }
  }, [paymentMethod, isQrisSelectable, isBcaEnabled]);

  const qrisFee = paymentMethod === 'qris' && isQrisSelectable && qrisFeePercent > 0 ? Math.round(baseTotal * (qrisFeePercent / 100)) : 0;
  const grandTotal = baseTotal + qrisFee;
  const dpAmount = Math.round(grandTotal * 0.5);

  // Generate QRIS Dinamis EMVCo (nominal otomatis terisi saat scan, tanpa biaya gateway)
  useEffect(() => {
    let cancelled = false;
    if (paymentMethod !== 'qris' || !isQrisSelectable || dpAmount <= 0) {
      setDynamicQrisDataUrl('');
      return;
    }
    setIsGeneratingDynamicQris(true);
    renderDynamicQrisPosterDataUrl({
      staticPayload: paymentConfig.qrisStaticPayload,
      amount: dpAmount,
      referenceLabel: currentPackage?.name || 'Hamasa.Pict'
    })
      .then((res) => {
        if (!cancelled) setDynamicQrisDataUrl(res.dataUrl);
      })
      .catch(() => {
        if (!cancelled) setDynamicQrisDataUrl('');
      })
      .finally(() => {
        if (!cancelled) setIsGeneratingDynamicQris(false);
      });
    return () => {
      cancelled = true;
    };
  }, [paymentMethod, isQrisSelectable, dpAmount, paymentConfig.qrisStaticPayload, currentPackage?.name]);

  const promoLookupPackages = useMemo(() => {
    const selfOpts = activeSelfStudioGroups.flatMap(group =>
      group.options.map(opt => ({
        id: opt.id,
        name: `${group.name} — ${opt.name}`,
        category: 'self-studio'
      }))
    );
    return [...activePackages, ...PACKAGES, ...selfOpts];
  }, [activePackages, activeSelfStudioGroups]);

  const validateCurrentPromoCode = (rawCode: string, overrideBookingDate?: string) => {
    return validatePromoCodeForBooking({
      cfg: studioConfig,
      code: rawCode,
      packageId: currentPackage?.id,
      packageCategory: currentPackage?.category,
      packageSubCategory: (currentPackage as any)?.subCategory,
      extraPackageIds: isSelfStudio
        ? [selectedSelfStudioOption?.id, selfStudioSubPackage].filter((v): v is string => Boolean(v))
        : [],
      branch: selectedBranch,
      subtotal,
      packagePrice,
      bookingDateStr: overrideBookingDate || bookingDate,
      allPackages: promoLookupPackages
    });
  };

  // Sinkronisasi initialPromoCode saat modal dibuka dari kartu promo di beranda (otomatis sesuaikan tanggal sesi bila promo khusus tanggal tertentu)
  useEffect(() => {
    if (!isOpen) {
      lastInitialPromoAppliedRef.current = '';
      return;
    }
    if (!initialPromoCode) return;
    const cleaned = initialPromoCode.trim().toUpperCase();
    if (!cleaned || lastInitialPromoAppliedRef.current === cleaned) return;
    lastInitialPromoAppliedRef.current = cleaned;
    setPromoCodeInput(cleaned);

    // Jika promo memiliki tanggal khusus di masa depan/hari ini (mode booking_date), arahkan kalender otomatis ke tanggal tersebut
    let targetDateForPromo = bookingDate;
    const rawPromos: any[] = Array.isArray((studioConfig as any)?.promos) ? (studioConfig as any).promos : [];
    const matchedCfgPromo = rawPromos.find(
      (p: any) => p && String(p.kind || 'promo').toLowerCase() === 'promo' && p.active !== false && String(p.code || '').trim().toUpperCase() === cleaned
    );
    if (matchedCfgPromo && String(matchedCfgPromo.dateValidationMode || 'booking_date').toLowerCase() !== 'transaction_date') {
      const vf = String(matchedCfgPromo.validFrom || '').trim();
      const vu = String(matchedCfgPromo.validUntil || '').trim();
      const hasVf = /^\d{4}-\d{2}-\d{2}$/.test(vf);
      const hasVu = /^\d{4}-\d{2}-\d{2}$/.test(vu);
      const todayIso = getTodayJakartaYmd();
      const isCurrentOutOfRange = (hasVf && bookingDate < vf) || (hasVu && bookingDate > vu);
      if (isCurrentOutOfRange && hasVf && vf >= todayIso) {
        targetDateForPromo = vf;
        setBookingDate(vf);
      }
    }

    const res = validateCurrentPromoCode(cleaned, targetDateForPromo);
    if (res.valid && res.appliedPromo) {
      setAppliedPromo(res.appliedPromo);
      setPromoError('');
    } else {
      setAppliedPromo(null);
      setPromoError(res.error || 'Kode promo tidak berlaku untuk paket yang dipilih.');
    }
  }, [initialPromoCode, isOpen, selectedPackageId, selfStudioSubPackage, selectedBranch, bookingDate, studioConfig]);

  // Validasi ulang otomatis jika klien mengganti tanggal sesi, paket, studio, atau nominal transaksi turun di bawah minimal promo
  useEffect(() => {
    if (!appliedPromo) return;
    const res = validateCurrentPromoCode(appliedPromo.code);
    if (!res.valid || !res.appliedPromo) {
      setAppliedPromo(null);
      setPromoError(res.error || `Kode promo '${appliedPromo.code}' tidak berlaku untuk jadwal/paket yang dipilih.`);
    } else if (
      res.appliedPromo.discountPercent !== appliedPromo.discountPercent ||
      res.appliedPromo.discountAmount !== appliedPromo.discountAmount ||
      res.appliedPromo.maxDiscountAmount !== appliedPromo.maxDiscountAmount ||
      res.appliedPromo.discountApplyTarget !== appliedPromo.discountApplyTarget
    ) {
      setAppliedPromo(res.appliedPromo);
    }
  }, [selectedPackageId, selfStudioSubPackage, selectedBranch, bookingDate, subtotal, packagePrice, studioConfig]);

  const handleApplyPromo = () => {
    setPromoError('');
    const res = validateCurrentPromoCode(promoCodeInput);
    if (!res.valid || !res.appliedPromo) {
      setAppliedPromo(null);
      setPromoError(res.error || 'Kode promo tidak valid atau tidak berlaku untuk paket ini.');
      return;
    }
    setPromoCodeInput(res.appliedPromo.code);
    setAppliedPromo(res.appliedPromo);
  };

  const handleAddOnQtyChange = (addOnId: string, delta: number) => {
    setSelectedAddOns(prev => {
      // Jika memilih keep-drive, batasi maksimal qty 1 dan batalkan opsi bulan lainnya yang bentrok
      if (addOnId.includes('keep-drive') && delta > 0) {
        const next = { ...prev };
        if (addOnId === 'studio-keep-drive-1m') delete next['studio-keep-drive-2m'];
        if (addOnId === 'studio-keep-drive-2m') delete next['studio-keep-drive-1m'];
        if (addOnId === 'self-keep-drive-1m') delete next['self-keep-drive-2m'];
        if (addOnId === 'self-keep-drive-2m') delete next['self-keep-drive-1m'];
        next[addOnId] = 1;
        return next;
      }

      const currentQty = prev[addOnId] || 0;
      const newQty = Math.max(0, currentQty + delta);
      if (newQty === 0) {
        const { [addOnId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [addOnId]: newQty };
    });
  };

  // Format Pesan WhatsApp Booking (Clean & Universal Format - bebas karakter rusak & rapi di semua platform)
  const generateWhatsAppMessageText = () => {
    const lines: string[] = [];

    lines.push('*HALO ADMIN HAMASA.PICT!*');
    lines.push('Saya mau reservasi/booking sesi foto dengan rincian berikut:');
    lines.push(`• No. E-Invoice: *${generateInvoiceNumber(getBookingId(), bookingDate)}*`);
    lines.push('');
    lines.push('*DATA PEMESAN:*');
    lines.push(`• Nama: ${customerName || '-'}`);
    lines.push(`• No. WhatsApp: ${customerPhone || '-'}`);
    if (isGraduationPackage && universityName.trim()) {
      lines.push(`• Asal Universitas: *${universityName.trim()}*`);
    }
    lines.push(`• Izin Upload Instagram: ${allowSocialUpload === true ? 'Boleh Di-upload' : 'Jangan Di-upload (Privat)'}`);
    if (socialUsername.trim()) {
      lines.push(`• Akun Instagram: @${socialUsername.trim().replace(/^@/, '')}`);
    }
    lines.push(`• Tanggal Foto: ${bookingDate}`);
    if (isWeddingPackage) {
      lines.push(`• Jadwal Acara: *${formattedSessionTime} WIB* (Durasi: ${formatDurationLabel(sessionDurationMinutes)})`);
      lines.push(`• Lokasi Acara / Venue: *${outdoorLocation.trim()}*`);
      lines.push(`• Tipe Layanan: *Wedding & Prewedding Documentation Team*`);
    } else if (isEventDocPackage) {
      lines.push(`• Jadwal Acara / Trip: *${formattedSessionTime} WIB* (Durasi: ${formatDurationLabel(sessionDurationMinutes)})`);
      lines.push(`• Lokasi Acara / Destinasi: *${outdoorLocation.trim()}*`);
      lines.push(`• Tipe Layanan: *Event & Travel Documentation Team*`);
    } else {
      lines.push(`• Jam Sesi Foto: *${formattedSessionTime} WIB* (Durasi: ${formatDurationLabel(sessionDurationMinutes)} / ${maxBackdrops} Background)`);
      if (hasOutdoorSession) {
        if (!isOutdoorOnly) {
          lines.push(`• Waktu Indoor: *${formattedIndoorTime} WIB*`);
        }
        lines.push(`• Waktu Outdoor: *${formattedOutdoorTime} WIB* (Durasi sesi ${formatDurationLabel(outdoorSessionDurationMinutes)})`);
        lines.push(`• Lokasi Foto Outdoor: *${outdoorLocation.trim()}*`);
      }
      lines.push(`• Tipe Ruangan: *${isSelfStudio ? 'Bilik Self Studio (Shutter Mandiri)' : 'Studio Foto Profesional (Fotografer)'}*`);
    }
    lines.push(`• Lokasi Studio: *${currentBranchInfo.name}*`);
    lines.push('');

    lines.push(isWeddingPackage ? '*PAKET WEDDING & PREWEDDING:*' : isEventDocPackage ? '*PAKET EVENT DOKUMENTASI:*' : '*PAKET & KONSEP STUDIO:*');
    lines.push(`• Paket Utama: *${currentPackage.name}* (Rp ${currentPackage.price.toLocaleString('id-ID')})`);
    if (isPassFoto) {
      lines.push(`• Warna Background Cetak: *${passFotoColor || '-'}*`);
      lines.push(`• Ukuran Cetak Pass Foto: *${passFotoPrintSize}*`);
      lines.push(`• Jenis Kertas Cetak: *${passFotoPaperType}*`);
    } else if (!isWeddingPackage && !isEventDocPackage) {
      lines.push(`• Pencahayaan / Background: ${backdropDisplayName}`);
    }
    if (isSelfStudio) {
      lines.push(`• Template Layout Grid: ${currentFrame.name}`);
      if (hasFreePrint) {
        lines.push(`• Gratis Cetak: ${ukuranCetak} - ${gridCetak}`);
      }
    }

    if (Object.keys(selectedAddOns).length > 0) {
      lines.push('');
      lines.push('*ADD-ONS TAMBAHAN:*');
      Object.entries(selectedAddOns).forEach(([id, qty]) => {
        const addOn = activeAddOnsList.find(a => a.id === id) || ADD_ONS.find(a => a.id === id);
        if (addOn) {
          const numQty = typeof qty === 'number' ? qty : Number(qty) || 0;
          lines.push(`• ${addOn.name} (${numQty} ${addOn.unit}) = Rp ${(addOn.price * numQty).toLocaleString('id-ID')}`);
        }
      });
    }

    if (overtimeFee > 0) {
      lines.push('');
      const feeLabel = currentSlotChargeInfo.shiftName
        ? `*BIAYA TAMBAHAN JAM (${normalizeSlotTime(timeSlot)} WIB):* +Rp ${overtimeFee.toLocaleString('id-ID')} (${currentSlotChargeInfo.shiftName})`
        : `*BIAYA TAMBAHAN JAM:* +Rp ${overtimeFee.toLocaleString('id-ID')} (Sesi ${normalizeSlotTime(timeSlot)} WIB)`;
      lines.push(feeLabel);
    }

    if (appliedPromo) {
      lines.push('');
      lines.push(`*KODE PROMO:* ${appliedPromo.code} (Hemat Rp ${discountValue.toLocaleString('id-ID')})`);
    }

    if (paymentMethod === 'qris' && qrisFee > 0) {
      lines.push('');
      lines.push(`*BIAYA LAYANAN QRIS (${qrisFeePercentLabel}%):* +Rp ${qrisFee.toLocaleString('id-ID')}`);
    }

    if (notes.trim()) {
      lines.push('');
      lines.push(`*Catatan Khusus:* ${notes.trim()}`);
    }

    if (kritikSaran.trim()) {
      lines.push('');
      lines.push(`*Kritik & Saran:* ${kritikSaran.trim()}`);
    }

    const paymentMethodLabel = paymentMethod === 'bca'
      ? `Transfer ${paymentConfig.bcaBankName || 'Bank BCA'} (No. Rek ${paymentConfig.bcaAccountNumber || '0113324021'} a.n ${paymentConfig.bcaAccountName || 'Muhammad Azzam Fakhri'})`
      : 'QRIS Resmi Hamasa.Pict';

    lines.push('');
    lines.push(`*METODE PEMBAYARAN:* ${paymentOption === 'dp' ? `DP 50% (Rp ${dpAmount.toLocaleString('id-ID')})` : `LUNAS FULL (Rp ${grandTotal.toLocaleString('id-ID')})`} via ${paymentMethodLabel}`);
    lines.push(`*STATUS BUKTI TRANSFER:* Sudah Diunggah (${paymentProofFileName || (paymentMethod === 'bca' ? 'Bukti Transfer BCA' : 'Bukti Transfer QRIS')})`);
    lines.push(`*TOTAL BIAYA:* *Rp ${grandTotal.toLocaleString('id-ID')}*`);
    lines.push('');
    lines.push('Bukti transfer pembayaran sudah terlampir bersama chat ini ya min. Mohon dikonfirmasi jadwalnya. Terima kasih!');

    return lines.join('\n');
  };

  const handleCopySummary = () => {
    navigator.clipboard.writeText(generateWhatsAppMessageText());
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  const handleSendBookingWA = async () => {
    if (!isStep1Valid) {
      if (isPassFoto && !isPassFotoValid) {
        alert('Mohon pilih warna background cetak atau isi warna yang diinginkan terlebih dahulu.');
      } else {
        alert('Pilih seluruh background sesuai paket terlebih dahulu.');
      }
      goToStep(1);
      return;
    }

    if (hasOutdoorSession && isOutdoorLeadTimeViolated) {
      alert(`Booking jadwal Outdoor tidak bisa dadakan, wajib minimal 2 hari sebelum hari H (H-2), mulai ${formatIndonesianDate(minOutdoorBookingDate)}.`);
      setBookingDate(minOutdoorBookingDate);
      goToStep(1);
      return;
    }

    if (hasOutdoorSession && !outdoorLocation.trim()) {
      alert((isWeddingPackage || isEventDocPackage) ? 'Lokasi acara / destinasi wajib diisi!' : 'Lokasi foto outdoor wajib diisi!');
      goToStep(1);
      return;
    }

    const availability = isOutdoorOnly
      ? { isAvailable: true }
      : isSlotAvailableForBooking(timeSlot);
    const outdoorAvailability = hasOutdoorSession
      ? isOutdoorTimeSlotAvailable(outdoorTimeSlot)
      : { isAvailable: true };
    if (!availability.isAvailable || !outdoorAvailability.isAvailable || (!isOutdoorOnly && hasOutdoorSession && timeSlot === outdoorTimeSlot) || (!isOutdoorOnly && hasOutdoorSession && !isBundlingGapValid(timeSlot, outdoorTimeSlot, 90))) {
      const gap = calculateTimeGapMinutes(timeSlot, outdoorTimeSlot);
      alert(availability.reason || outdoorAvailability.reason || `Waktu indoor dan outdoor harus berbeda dan berjarak minimal 90 menit (saat ini ${gap} menit).`);
      goToStep(1);
      return;
    }

    // Validasi pre-submit background (mencegah double-booking & menegakkan aturan Studio 2 Group 3/4)
    if (!isOutdoorOnly && !isPassFoto && selectedBackdropIds.length > 0) {
      for (const bdId of selectedBackdropIds) {
        const bdAvail = getBackdropAvailability(bdId);
        if (!bdAvail.isAvailable) {
          const bdName = availableBackdrops.find(b => b.id === bdId)?.name || BACKDROPS.find(b => b.id === bdId)?.name || 'Background';
          alert(`${bdName} tidak tersedia: ${bdAvail.reason || 'bentrok dengan jadwal studio.'}`);
          goToStep(1);
          return;
        }
      }
    }

    if (!customerName.trim()) {
      alert('Mohon masukkan Nama Pemesan terlebih dahulu.');
      return;
    }

    // Validasi final promo sebelum submit (mencegah bypass tanggal sesi / studio / paket)
    if (appliedPromo) {
      const finalPromoCheck = validateCurrentPromoCode(appliedPromo.code);
      if (!finalPromoCheck.valid) {
        setAppliedPromo(null);
        setPromoError(finalPromoCheck.error || `Kode promo '${appliedPromo.code}' tidak berlaku untuk jadwal/paket ini.`);
        alert(`${finalPromoCheck.error || `Kode promo '${appliedPromo.code}' tidak berlaku untuk jadwal/paket ini.`}`);
        return;
      }
    }
    if (!customerPhone.trim()) {
      alert('Mohon masukkan Nomor WhatsApp aktif terlebih dahulu.');
      return;
    }
    if (allowSocialUpload === null) {
      alert('Mohon pilih izin publikasi foto terlebih dahulu.');
      return;
    }
    if (hasOutdoorSession && isOutdoorLeadTimeViolated) {
      alert(`Booking jadwal Outdoor tidak bisa dadakan, wajib minimal 2 hari sebelum hari H (H-2), mulai ${formatIndonesianDate(minOutdoorBookingDate)}.`);
      setBookingDate(minOutdoorBookingDate);
      goToStep(1);
      return;
    }

    if (hasOutdoorSession && !outdoorLocation.trim()) {
      alert((isWeddingPackage || isEventDocPackage) ? 'Lokasi acara / destinasi wajib diisi!' : 'Lokasi foto outdoor wajib diisi!');
      goToStep(1);
      return;
    }
    if (allowSocialUpload === true && !socialUsername.trim()) {
      alert('⚠️ Mohon masukkan Username Akun Instagram Anda terlebih dahulu.');
      const socialEl = document.getElementById('social-username-section');
      if (socialEl) {
        socialEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
    let finalUkuranCetak = ukuranCetak;
    let finalGridCetak = gridCetak;
    if (isSelfStudio && hasFreePrint) {
      if (!finalUkuranCetak) {
        finalUkuranCetak = (selectedGridSeriesId === 'grid-3' || selectedGridSeriesId === 'grid-6') ? '4R' : '3R';
        setUkuranCetak(finalUkuranCetak);
      }
      if (!finalGridCetak) {
        finalGridCetak = (currentVariant?.code || 'Grid 3 A').replace(/\s+/g, '');
        setGridCetak(finalGridCetak);
      }
    }
    if (isSelfStudio && hasFreePrint && (!finalUkuranCetak || !finalGridCetak)) {
      alert('⚠️ Pilih ukuran cetak dan variasi grid terlebih dahulu.');
      return;
    }
    if (paymentMethod === 'qris' && !isQrisSelectable) {
      alert(`⚠️ ${qrisEligibility.reason || 'QRIS hanya berlaku untuk pembayaran DP maksimal Rp 500.000. Silakan gunakan Transfer BCA.'}`);
      if (isBcaEnabled) setPaymentMethod('bca');
      return;
    }
    if (!paymentProofImage) {
      alert('⚠️ Wajib unggah foto bukti transfer pembayaran (QRIS atau Transfer BCA) pada formulir sebelum mengirim booking.');
      const proofEl = document.getElementById('payment-proof-section');
      if (proofEl) {
        proofEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    const message = generateWhatsAppMessageText();
    const studioWaNumber = currentBranchInfo.whatsappNumber || (selectedBranch === 'cabang-2' ? '6289524627688' : '6289524627688');
    const waUrl = `https://api.whatsapp.com/send?phone=${studioWaNumber}&text=${encodeURIComponent(message)}`;
    const bookingId = getBookingId();

    // Jika submission sedang berjalan, cegah klik ganda
    if (bookingSubmissionInFlight.current) return;
    bookingSubmissionInFlight.current = true;
    setIsSubmittingBooking(true);

    // =========================================================================
    // ARSITEKTUR ANTI-GAGAL 2-FASE (SIMPAN SPREADSHEET DULU -> BUKA WA -> UPLOAD FOTO)
    // =========================================================================
    // Fase 1 mengirim payload teks super ringan (~1.5 KB, tanpa image_base64)
    // SEBELUM berpindah ke WhatsApp, sehingga tab HP tidak akan membunuh fetch().
    const selectedAddOnsSummary = Object.entries(selectedAddOns)
      .map(([id, qty]) => {
        const a = activeAddOnsList.find(item => item.id === id) || ADD_ONS.find(item => item.id === id);
        return a ? `${a.name} (${qty} ${a.unit})` : '';
      })
      .filter(Boolean)
      .join(', ') || '-';
    const muaCartSummaryText = muaCartDetails.length > 0
      ? muaCartDetails.map(item => `${item.vendorName} - ${item.serviceName} (${item.quantity}x)`).join(', ')
      : '-';

    const studioType = isSelfStudio ? 'selfstudio' : 'studio_foto';
    const studioLabel = isSelfStudio
      ? 'Self Studio'
      : isWeddingPackage
        ? 'Wedding & Prewedding'
        : isEventDocPackage
          ? 'Event Dokumentasi'
          : 'Studio Foto Profesional';

    const activeRotationCfg = getBackdropRotationSettings(studioConfig, selectedBranch);
    const rotationExcludedKeys = (activeRotationCfg.excludedBackdropIds || [])
      .map(id => getCanonicalBackdropKeyForBranch(id, selectedBranch, availableBackdrops))
      .filter(Boolean);

    const outdoorEffectiveCap = hasOutdoorSession
      ? (getSlotEffectiveMaxCapacity(outdoorTimeSlot, studioConfig, selectedBranch, bookingDate) || 2)
      : 0;
    const indoorEffectiveCap = (!isOutdoorOnly && !isSelfStudio)
      ? (getSlotMaxCapacity(timeSlot) || 3)
      : 0;

    const invoiceNo = generateInvoiceNumber(bookingId, bookingDate);

    // Payload Fase 1 (teks ringan ~1.5 KB agar pasti tersimpan dalam < 1 detik!)
    const lightBookingPayload = {
      action: 'book_slot',
      booking_id: bookingId,
      invoice_no: invoiceNo,
      max_backdrops: maxBackdrops,
      indoor_max_capacity: indoorEffectiveCap,
      outdoor_max_capacity: outdoorEffectiveCap,
      allow_rotation: activeRotationCfg.enabled ? 'true' : 'false',
      allow_paket1_rotation: activeRotationCfg.allowPaket1WithPaket2 ? 'true' : 'false',
      rotation_excluded_keys: rotationExcludedKeys.join(','),
      enable_shared_floor_blocking: activeSharedFloorRule ? 'true' : 'false',
      date: bookingDate,
      time: isOutdoorOnly ? outdoorTimeSlot : timeSlot,
      indoor_time: isOutdoorOnly ? '' : formattedIndoorTime,
      outdoor_time: hasOutdoorSession ? outdoorTimeSlot : '',
      outdoor_duration: hasOutdoorSession ? outdoorSessionDurationMinutes : 0,
      outdoor_location: hasOutdoorSession ? outdoorLocation.trim() : '',
      instagram: socialUsername.trim().replace(/^@/, '') || (allowSocialUpload ? '' : '-'),
      izin_publikasi: allowSocialUpload ? 'Ya' : 'Tidak',
      universitas: isGraduationPackage ? universityName.trim() : '',
      studio_type: studioType,
      studio_label: studioLabel,
      branch: selectedBranch,
      branch_name: currentBranchInfo.name,
      backdrop: isPassFoto
        ? `Pass Foto (Warna: ${passFotoColor || '-'} | Ukuran: ${passFotoPrintSize} | Kertas: ${passFotoPaperType})`
        : backdropDisplayName,
      frame: isSelfStudio ? currentFrame.name : '-',
      name: customerName || 'Pelanggan',
      phone: customerPhone || '-',
      package: currentPackage.name,
      addons: selectedAddOnsSummary,
      mua_cart: muaCartSummaryText,
      print_size: isPassFoto ? `${passFotoPrintSize} (${passFotoPaperType})` : (hasFreePrint ? ukuranCetak : ''),
      print_grid: hasFreePrint ? gridCetak : '',
      total: grandTotal,
      dp: dpAmount,
      payment_option: paymentOption,
      payment_method_code: paymentMethod,
      paid_amount: paymentOption === 'dp' ? dpAmount : grandTotal,
      qris_dynamic: paymentMethod === 'qris' ? 'true' : 'false',
      paymentMethod: `${paymentOption.toUpperCase()} via ${paymentMethod === 'bca' ? `Transfer BCA ${paymentConfig.bcaAccountNumber || '0113324021'}` : (qrisFeePercent > 0 ? `QRIS Dinamis (Fee ${qrisFeePercentLabel}%)` : 'QRIS Dinamis (Bebas Biaya)')}`,
      notes: notes.trim(),
      kritik_saran: kritikSaran.trim(),
      _hp: honeypotWebsite,
      status: 'PENDING',
      image_base64: '',
      image_name: paymentProofFileName || `bukti_${Date.now()}.jpg`
    };

    // Simpan dulu versi teks ringan ke antrean lokal (crash-proof jika browser HP langsung mati)
    enqueuePendingBooking(lightBookingPayload);

    const proofSnapshot = paymentProofImage;
    const proofNameSnapshot = paymentProofFileName || `bukti_${Date.now()}.jpg`;
    const hasSafeProofForInline = Boolean(proofSnapshot && proofSnapshot.length > 50 && proofSnapshot.length < 750000);
    const hasSafeProofToUpload = Boolean(proofSnapshot && proofSnapshot.length > 50 && proofSnapshot.length < 1100000);

    let sheetSaved = false;
    let savedRowNumber = 0;
    let proofUploadedInPhase1 = false;
    let serverRejectionMessage = '';

    const attemptSaveBooking = async (payloadObj: Record<string, any>, timeoutMs: number, useKeepalive: boolean) => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        controller.abort(new DOMException('Booking request timeout', 'TimeoutError'));
      }, timeoutMs);
      try {
        const res = await fetchBookingApi('', {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payloadObj),
          signal: controller.signal,
          ...(useKeepalive ? { keepalive: true } : {})
        });
        if (res.status === 429) {
          const rlData = await res.json().catch(() => ({} as any));
          return { ok: false, retryable: false, row: 0, proofUrl: '', message: rlData?.message || 'Terlalu banyak percobaan booking. Mohon tunggu sebentar.' };
        }
        const data = await res.json().catch(() => null as any);
        if (!res.ok) {
          if (data && data.code && ['SLOT_UNAVAILABLE', 'INVALID_BOOKING_INPUT', 'MISSING_PUBLICATION_DATA', 'MISSING_INSTAGRAM_ACCOUNT', 'MISSING_OUTDOOR_LOCATION'].includes(String(data.code))) {
            return { ok: false, retryable: false, row: 0, proofUrl: '', message: data.message || 'Data reservasi belum lengkap.' };
          }
          return { ok: false, retryable: true, row: 0, proofUrl: '' };
        }
        if (data?.status === 'SUCCESS') {
          return { ok: true, retryable: false, row: Number(data.row) || 0, proofUrl: String(data.proofUrl || '') };
        }
        if (data?.code === 'SERVER_BUSY') {
          return { ok: false, retryable: true, row: 0, proofUrl: '', message: data.message };
        }
        return { ok: false, retryable: false, row: 0, proofUrl: '', message: data?.message || 'Slot / data reservasi tidak valid.' };
      } catch {
        return { ok: false, retryable: true, row: 0, proofUrl: '' };
      } finally {
        clearTimeout(timeoutId);
      }
    };

    try {
      // Percobaan 1 (Hybrid Direct): Kirim booking + foto terkompresi (< 220KB, maks 750KB) agar link Drive LANGSUNG muncul di Spreadsheet
      // Timeout 22 detik memberi ruang aman untuk jaringan seluler HP + cold start Apps Script + upload Drive
      // (keepalive dimatikan saat ada image_base64 karena batas keepalive browser 64KB!)
      const firstPayload = hasSafeProofForInline && proofSnapshot
        ? { ...lightBookingPayload, image_base64: proofSnapshot, image_name: proofNameSnapshot }
        : lightBookingPayload;
      let phase1Res = await attemptSaveBooking(firstPayload, hasSafeProofForInline ? 22000 : 14000, !hasSafeProofForInline);

      // Percobaan 2 (Fallback Anti-Gagal Ringan): Jika jaringan seluler lambat/timeout saat bawa foto, langsung simpan teks ringan (~1.5 KB)
      // lalu susulkan foto bukti bayar lewat Fase 2 (upload_proof) SEBELUM pindah ke WhatsApp!
      if (!phase1Res.ok && phase1Res.retryable) {
        await new Promise(resolve => setTimeout(resolve, 600));
        phase1Res = await attemptSaveBooking(lightBookingPayload, 14000, true);
      }

      if (phase1Res.ok) {
        sheetSaved = true;
        savedRowNumber = phase1Res.row || 0;
        proofUploadedInPhase1 = Boolean(phase1Res.proofUrl && /^https?:\/\//i.test(phase1Res.proofUrl));
        dequeuePendingBooking(bookingId);
        bookingIdRef.current = null;
      } else if (!phase1Res.retryable && phase1Res.message) {
        // Server menolak secara eksplisit (misal slot baru saja terisi detik ini) -> hentikan & beritahu user!
        serverRejectionMessage = phase1Res.message;
        dequeuePendingBooking(bookingId);
      } else if (GOOGLE_SHEETS_SCRIPT_URL) {
        // Fallback darurat saat jaringan tersendat: kirim langsung ke Google Apps Script (no-cors keepalive)
        // sambil tetap membiarkan payload di localStorage retry queue!
        try {
          const blob = new Blob([JSON.stringify(lightBookingPayload)], { type: 'text/plain;charset=utf-8' });
          if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
            navigator.sendBeacon(GOOGLE_SHEETS_SCRIPT_URL, blob);
          } else {
            void fetch(GOOGLE_SHEETS_SCRIPT_URL, {
              method: 'POST',
              mode: 'no-cors',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify(lightBookingPayload),
              keepalive: true
            });
          }
        } catch { }
      }
    } finally {
      bookingSubmissionInFlight.current = false;
      setIsSubmittingBooking(false);
    }

    // Jika ditolak eksplisit oleh validasi server, JANGAN buka WhatsApp!
    if (serverRejectionMessage) {
      alert(`⚠️ Maaf, reservasi tidak dapat diproses:\n\n${serverRejectionMessage}\n\nSilakan pilih slot jam atau background lain yang tersedia.`);
      goToStep(1);
      return;
    }

    const needsPhase2ProofUpload = sheetSaved && !proofUploadedInPhase1 && hasSafeProofToUpload && Boolean(proofSnapshot);

    const paidNowAmount = paymentOption === 'dp' ? dpAmount : grandTotal;
    const remainingDueAmount = Math.max(0, grandTotal - paidNowAmount);
    const issuedTimestamp = new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date()) + ' WIB';

    const frozenInvoiceData: BookingInvoiceData = {
      invoiceNo,
      issuedAt: issuedTimestamp,
      customerName: customerName || 'Pelanggan',
      customerPhone: customerPhone || '-',
      instagram: socialUsername.trim().replace(/^@/, '') || undefined,
      studioName: currentBranchInfo.name,
      studioAddress: currentBranchInfo.address || (selectedBranch === 'cabang-2'
        ? 'Ruko Gajayana, Jl. Simpang Gajayana No.Kav.P, Dinoyo, Kota Malang'
        : 'Ruko Hijau, Jl. Ir. Soekarno No.2, Dadaprejo, Junrejo, Kota Batu'),
      studioWhatsappDisplay: selectedBranch === 'cabang-2' ? '0895-2462-7688' : '0895-2462-7688',
      packageName: currentPackage.name,
      scheduleText: `${formatIndonesianDate(bookingDate)} • ${formattedSessionTime} WIB`,
      durationLabel: formatDurationLabel(sessionDurationMinutes),
      outdoorScheduleText: (hasOutdoorSession && !isOutdoorOnly && outdoorTimeSlot)
        ? `${outdoorTimeSlot} - ${calculateEndTime(outdoorTimeSlot, outdoorSessionDurationMinutes)} WIB`
        : undefined,
      outdoorLocation: hasOutdoorSession ? outdoorLocation.trim() : undefined,
      backdropText: isPassFoto
        ? `Pass Foto (Warna: ${passFotoColor || '-'} • Ukuran: ${passFotoPrintSize} • Kertas: ${passFotoPaperType})`
        : (isOutdoorOnly ? 'Sesi Outdoor' : backdropDisplayName),
      frameText: isSelfStudio ? currentFrame.name : undefined,
      addonsSummary: selectedAddOnsSummary,
      muaSummary: muaCartSummaryText,
      notes: notes.trim() || undefined,
      packagePrice,
      addonsTotal: addOnsTotalPrice,
      muaTotal: muaCartTotal,
      overtimeFee,
      overtimeLabel: currentSlotChargeInfo?.shiftName || 'Biaya Tambahan Jam / Overtime',
      promoCode: appliedPromo?.code,
      discountValue,
      qrisFee,
      qrisFeePercent,
      grandTotal,
      paymentOption,
      paidAmount: paidNowAmount,
      remainingAmount: remainingDueAmount,
      paymentMethodLabel: paymentMethod === 'bca'
        ? `Transfer BCA ${paymentConfig.bcaAccountNumber || '0113324021'}`
        : (qrisFeePercent > 0 ? `QRIS Hamasa.Pict (Fee ${qrisFeePercentLabel}%)` : 'QRIS Hamasa.Pict'),
      proofUploaded: proofUploadedInPhase1
    };

    setInvoiceDownloaded(false);

    // Simpan E-Invoice otomatis ke perangkat klien (localStorage) agar tetap bisa dilihat & diunduh meski lupa klik download / web di-refresh!
    saveClientInvoiceToHistory(frozenInvoiceData, waUrl);

    // Tampilkan overlay konfirmasi E-Invoice dengan tombol unduh PNG & tombol langsung buka WA (anti popup blocker iOS/IG/TikTok!)
    setWaReadyOverlay({
      waUrl,
      sheetSaved,
      proofUploading: needsPhase2ProofUpload,
      proofUploaded: proofUploadedInPhase1,
      customerName: customerName || 'Pelanggan',
      packageName: currentPackage.name,
      scheduleText: `${formatIndonesianDate(bookingDate)} • ${formattedSessionTime} WIB`,
      studioName: currentBranchInfo.name,
      invoiceData: frozenInvoiceData
    });

    // FASE 2 (Hanya berjalan jika Percobaan 1 memakai fallback ringan tanpa foto):
    // Berjalan di latar selagi klien mengunduh E-Invoice di pop-up konfirmasi sebelum membuka WhatsApp.
    if (needsPhase2ProofUpload && proofSnapshot) {
      const uploadProofPhase2 = async () => {
        const proofPayload = {
          action: 'upload_proof',
          target_type: 'book_slot',
          booking_id: bookingId,
          branch: selectedBranch,
          row: savedRowNumber,
          name: customerName || 'Pelanggan',
          time: isOutdoorOnly ? outdoorTimeSlot : timeSlot,
          image_base64: proofSnapshot,
          image_name: proofNameSnapshot
        };
        for (let attempt = 0; attempt < 2; attempt++) {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 12000);
          try {
            const pRes = await fetchBookingApi('', {
              method: 'POST',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify(proofPayload),
              signal: controller.signal
            });
            if (pRes.ok) {
              const pData = await pRes.json().catch(() => ({} as any));
              if (pData?.status === 'SUCCESS') {
                const updatedInvoice = { ...frozenInvoiceData, proofUploaded: true };
                saveClientInvoiceToHistory(updatedInvoice, waUrl);
                setWaReadyOverlay(prev => prev ? {
                  ...prev,
                  proofUploading: false,
                  proofUploaded: true,
                  invoiceData: updatedInvoice
                } : prev);
                return;
              }
            }
          } catch { } finally {
            clearTimeout(timer);
          }
          if (attempt === 0) await new Promise(r => setTimeout(r, 900));
        }
        setWaReadyOverlay(prev => prev ? { ...prev, proofUploading: false } : prev);
      };
      void uploadProofPhase2();
    }
    // WhatsApp TIDAK dibuka otomatis: klien wajib menekan tombol "Unduh E-Invoice Resmi (PNG)" di pop-up terlebih dahulu baru tombol "Buka WhatsApp Admin Sekarang" terbuka.
  };

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      alert('Ukuran file foto maksimal 15 MB.');
      e.target.value = '';
      return;
    }
    setIsCompressingProof(true);
    setPaymentProofFileName(file.name);
    try {
      const compressedBase64 = await compressProofImageForMobile(file);
      if (compressedBase64 && compressedBase64.startsWith('data:image/') && compressedBase64.length < 750000) {
        setPaymentProofImage(compressedBase64);
      } else {
        throw new Error('Hasil kompresi melebihi batas aman');
      }
    } catch {
      // Jika format tidak bisa dikompresi canvas (misal format unik HP), hanya izinkan mentah jika <= 550 KB
      if (file.size <= 550000) {
        await new Promise<void>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            setPaymentProofImage(reader.result as string);
            resolve();
          };
          reader.onerror = () => {
            setPaymentProofImage(null);
            setPaymentProofFileName('');
            resolve();
          };
          reader.readAsDataURL(file);
        });
      } else {
        alert('Format foto ini terlalu besar untuk diproses otomatis di perangkat Anda. Mohon unggah screenshot (JPG/PNG) bukti transfer Anda.');
        setPaymentProofFileName('');
        setPaymentProofImage(null);
      }
    } finally {
      setIsCompressingProof(false);
      e.target.value = '';
    }
  };

  const handleRemoveProof = () => {
    setPaymentProofImage(null);
    setPaymentProofFileName('');
  };

  const handleCopyNominal = () => {
    const amount = paymentOption === 'dp' ? dpAmount : grandTotal;
    navigator.clipboard.writeText(amount.toString());
    setCopiedNominal(true);
    setTimeout(() => setCopiedNominal(false), 2000);
  };

  const isSocialValid = allowSocialUpload !== null && (allowSocialUpload === false || socialUsername.trim().length > 0);
  const canSubmitBooking = !isBookingDateClosed && !isCompressingProof && customerName.trim().length > 0 && customerPhone.trim().length > 0 && isSocialValid && !!paymentProofImage && (!hasOutdoorSession || outdoorLocation.trim().length > 0);

  // Validasi Step 1:
  // - Tanggal tidak sedang ditutup seharian oleh studio
  // - Untuk Pass Foto: wajib memilih warna background cetak (Biru, Merah, Putih, atau teks warna jika isi sendiri)
  // - Untuk Paket Studio Foto umum: jika memilih paket 2 background ke atas, wajib memilih semua background (misal 2/2)
  const isStep1Valid = !isBookingDateClosed &&
    (isOutdoorOnly ? outdoorTimeSlots.length > 0 : (activeTimeSlots.length > 0 && isSlotAvailableForBooking(timeSlot).isAvailable)) &&
    (isPassFoto ? isPassFotoValid : (isOutdoorOnly || selectedBackdropIds.length >= maxBackdrops)) &&
    (!hasOutdoorSession || outdoorLocation.trim().length > 0) &&
    (!hasOutdoorSession || (
      isOutdoorTimeSlotAvailable(outdoorTimeSlot).isAvailable &&
      (isOutdoorOnly || (
        isSlotAvailableForBooking(timeSlot).isAvailable &&
        isBundlingGapValid(timeSlot, outdoorTimeSlot, 90)
      ))
    ));

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-[65] bg-black/80 flex items-center justify-center p-0 sm:p-4 md:p-6 overflow-y-auto animate-modal-backdrop">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Formulir reservasi jadwal Hamasa.Pict"
          className="bg-[#FDFBF7] max-w-3xl w-full border-x-0 sm:border sm:border-[#E8DDD6] rounded-none sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-screen sm:max-h-[94vh] my-auto relative text-left animate-modal-panel"
        >

          {/* Modal Header */}
          <div className="bg-[#2A2A2A] text-white px-4 py-3.5 sm:p-5 flex items-center justify-between shrink-0 border-b border-[#3A3A3A]">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#3A3A3A] border border-[#5A5A5A] flex items-center justify-center text-[#A9BCA7] shrink-0 shadow-xs">
                <Calculator className="w-4.5 h-4.5 sm:w-5 sm:h-5 stroke-[1.8]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif font-bold text-sm sm:text-base md:text-lg text-white uppercase tracking-wider leading-tight truncate">
                  RESERVASI JADWAL
                </h3>
                <p className="text-[11px] sm:text-xs text-stone-300 font-sans tracking-wide truncate">
                  <span className="sm:hidden">Konfirmasi Otomatis via WhatsApp</span>
                  <span className="hidden sm:inline">Hamasa.Pict • Konfirmasi Cepat &amp; Otomatis via WhatsApp</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup formulir reservasi"
              className="w-11 h-11 rounded-xl bg-[#3A3A3A] hover:bg-[#4A4A4A] text-stone-200 hover:text-white flex items-center justify-center border border-[#5A5A5A] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5 stroke-[2]" />
            </button>
          </div>

          {/* Step Navigation Bar (Pas 3 Kolom Rapi di Mobile Tanpa Terpotong) */}
          <div className="bg-white border-b border-[#E8DDD6] px-3 py-2.5 sm:px-6 sm:py-3 text-[11px] sm:text-xs font-serif uppercase tracking-wider shrink-0">
            <div className="grid grid-cols-3 sm:flex items-center gap-1.5 sm:gap-2 w-full">
              <button
                type="button"
                onClick={() => goToStep(1)}
                className={`min-h-[40px] px-2 py-2 sm:px-3.5 sm:py-1.5 rounded-xl sm:rounded-full flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors border ${step === 1
                  ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] shadow-xs font-bold'
                  : 'bg-[#FAF8F5] sm:bg-white text-stone-700 border-[#E8DDD6] hover:border-[#3A3A3A]'
                  }`}
              >
                <span className={`text-[11px] font-bold ${step === 1 ? 'text-[#A9BCA7]' : 'text-stone-500'}`}>1.</span>
                <span className="sm:hidden truncate">Paket</span>
                <span className="hidden sm:inline">Paket &amp; Jadwal</span>
              </button>

              <ChevronRight className="hidden sm:block w-3.5 h-3.5 text-stone-400 shrink-0" aria-hidden="true" />

              <button
                type="button"
                onClick={() => goToStepSafely(2)}
                className={`min-h-[40px] px-2 py-2 sm:px-3.5 sm:py-1.5 rounded-xl sm:rounded-full flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors border ${step === 2
                  ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] shadow-xs font-bold'
                  : 'bg-[#FAF8F5] sm:bg-white text-stone-700 border-[#E8DDD6] hover:border-[#3A3A3A]'
                  }`}
              >
                <span className={`text-[11px] font-bold ${step === 2 ? 'text-[#A9BCA7]' : 'text-stone-500'}`}>2.</span>
                <span className="sm:hidden truncate">Add-Ons</span>
                <span className="hidden sm:inline">Add-Ons &amp; Diskon</span>
              </button>

              <ChevronRight className="hidden sm:block w-3.5 h-3.5 text-stone-400 shrink-0" aria-hidden="true" />

              <button
                type="button"
                onClick={() => goToStepSafely(3)}
                className={`min-h-[40px] px-2 py-2 sm:px-3.5 sm:py-1.5 rounded-xl sm:rounded-full flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors border ${step === 3
                  ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] shadow-xs font-bold'
                  : 'bg-[#FAF8F5] sm:bg-white text-stone-700 border-[#E8DDD6] hover:border-[#3A3A3A]'
                  }`}
              >
                <span className={`text-[11px] font-bold ${step === 3 ? 'text-[#A9BCA7]' : 'text-stone-500'}`}>3.</span>
                <span className="sm:hidden truncate">Bayar</span>
                <span className="hidden sm:inline">Data &amp; Pembayaran</span>
              </button>
            </div>
          </div>

          {/* Modal Body Content */}
          <div ref={modalBodyRef} className="p-3.5 sm:p-6 overflow-y-auto space-y-4 sm:space-y-6 flex-1 bg-[#FDFBF7]">

            {/* STEP 1: PILIH PAKET, CABANG, JADWAL & LATAR */}
            {step === 1 && (
              <div className="space-y-5">

                {/* Branch Selector in Step 1 */}
                <div className="bg-white border border-[#E8DDD6] rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 shadow-sm">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FDFBF7] border border-[#E8DDD6] text-[#3A3A3A] flex items-center justify-center shrink-0 shadow-2xs">
                      <MapPin className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-[#465B45] stroke-[1.8]" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-serif font-bold text-stone-600 uppercase tracking-widest">
                        LOKASI STUDIO AKTIF:
                      </div>
                      <div className="text-xs sm:text-sm font-serif font-bold text-[#3A3A3A] truncate">
                        {(currentBranchInfo.name || '').replace(/\s*—\s*/g, ' ')}
                      </div>
                    </div>
                  </div>

                  {branches.length > 1 && (
                    <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5 w-full sm:w-auto shrink-0">
                      {branches.map((b: any) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            if (onSelectBranch) onSelectBranch(b.id);
                          }}
                          className={`min-h-[40px] px-3 sm:px-4 py-2 sm:py-1.5 rounded-xl text-[11px] font-serif font-bold uppercase tracking-wider transition-colors cursor-pointer border text-center flex items-center justify-center truncate ${selectedBranch === b.id
                            ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] shadow-xs'
                            : 'bg-[#F2E9E4]/60 text-stone-700 border-[#E8DDD6] hover:border-[#3A3A3A]'
                            }`}
                        >
                          {b.shortName.replace(/^(Alviero Studio|Hamasa\.Pict)\s*[—–-]\s*/i, '')}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 1. Pilih Paket Utama */}
                <div>
                  <label htmlFor="booking-selfstudio-cat" className="block text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider mb-2">
                    1. PILIH PAKET {isSelfStudio ? 'SELFSTUDIO' : isWeddingPackage ? 'WEDDING & PREWEDDING' : isEventDocPackage ? 'EVENT DOKUMENTASI' : 'STUDIO FOTO'}:
                  </label>
                  {isSelfStudio ? (
                    <div className="space-y-2.5">
                      <select
                        id="booking-selfstudio-cat"
                        value={selfStudioCategory}
                        onChange={(e) => {
                          const nextCategory = activeSelfStudioGroups.find(group => group.category === e.target.value) || activeSelfStudioGroups[0] || SELF_STUDIO_SUB_PACKAGES[0];
                          const nextOption = nextCategory.options[0];
                          setSelfStudioCategory(nextCategory.category);
                          setSelfStudioSubPackage(nextOption.id);
                          setSelectedPackageId(nextOption.id);
                        }}
                        className="w-full min-h-[44px] p-3 rounded-xl border border-[#E8DDD6] text-xs font-semibold text-[#3A3A3A] bg-white transition-colors"
                      >
                        {activeSelfStudioGroups.map(group => (
                          <option key={group.category} value={group.category}>{group.category}</option>
                        ))}
                      </select>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedSelfStudioCategory.options.map(option => {
                          const isSelected = selectedSelfStudioOption.id === option.id;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              onClick={() => {
                                setSelfStudioSubPackage(option.id);
                                setSelectedPackageId(option.id);
                              }}
                              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${isSelected
                                ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] shadow-xs ring-1 ring-[#3A3A3A]'
                                : 'bg-white text-[#3A3A3A] border-[#E8DDD6] hover:border-[#465B45]'
                                }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-serif font-bold text-xs uppercase tracking-wide">{option.name}</span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-[#A9BCA7] shrink-0" />}
                              </div>
                              <div className={`mt-1 text-[11px] ${isSelected ? 'text-[#A9BCA7]' : 'text-stone-600'}`}>
                                {option.durationMinutes} menit | Rp {option.price.toLocaleString('id-ID')}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="relative" ref={packageDropdownRef}>
                      {/* Hidden Native Select for Form State & Accessibility */}
                      <select
                        value={selectedPackageId}
                        onChange={(e) => setSelectedPackageId(e.target.value)}
                        className="sr-only"
                        tabIndex={-1}
                        aria-hidden="true"
                      >
                        {filteredPackages.map((pkg) => (
                          <option key={pkg.id} value={pkg.id}>
                            {pkg.name} | Rp {pkg.price.toLocaleString('id-ID')} ({pkg.durationMinutes} Min)
                          </option>
                        ))}
                      </select>

                      {/* Interactive Luxury Pastel Trigger Button */}
                      <button
                        type="button"
                        onClick={() => setIsPackageDropdownOpen(!isPackageDropdownOpen)}
                        style={{
                          backgroundColor: currentPackagePastelTheme.bg,
                          borderColor: isPackageDropdownOpen ? currentPackagePastelTheme.activeBorder : currentPackagePastelTheme.border,
                        }}
                        className="w-full p-3 sm:p-3.5 rounded-2xl border text-left transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md flex items-center justify-between gap-3 group ring-1 ring-black/5"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div
                            className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs border border-white"
                            style={{ backgroundColor: currentPackagePastelTheme.accent }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap mb-0.5">
                              <span
                                className="px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide uppercase border font-century"
                                style={{
                                  backgroundColor: currentPackagePastelTheme.badgeBg,
                                  color: currentPackagePastelTheme.badgeText,
                                  borderColor: currentPackagePastelTheme.border
                                }}
                              >
                                {currentPackagePastelTheme.categoryLabel}
                              </span>
                              <span className="text-[11px] font-medium text-stone-600 font-century">
                                {formatDurationLabel(currentPackage.durationMinutes)}{(isWeddingPackage || isEventDocPackage) ? ' • Tim Profesional' : ` • ${currentPackage.includedPeople} Orang`}
                              </span>
                            </div>
                            <div className="font-serif font-bold text-sm sm:text-[15px] text-[#3A3A3A] truncate">
                              {currentPackage.name}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-stone-500 block font-century">Biaya</span>
                            <span className="font-serif font-bold text-sm sm:text-base text-[#3A3A3A]">
                              Rp {currentPackage.price.toLocaleString('id-ID')}
                            </span>
                          </div>
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-transform duration-200 ${isPackageDropdownOpen ? 'rotate-180 bg-white shadow-xs' : 'bg-white/80'
                              }`}
                            style={{ borderColor: currentPackagePastelTheme.border }}
                          >
                            <ChevronDown className="w-4 h-4 text-stone-600" />
                          </div>
                        </div>
                      </button>

                      {/* Popover Dropdown with Category Tabs & Pastel Cards */}
                      {isPackageDropdownOpen && (
                        <div className="absolute top-[calc(100%+8px)] left-0 right-0 z-50 bg-[#FCFAF7] border border-[#E8DDD6] rounded-2xl shadow-2xl p-3 sm:p-4 space-y-3 max-h-[460px] flex flex-col animate-fade-in">
                          {/* Search & Category Filter Header */}
                          <div className="space-y-2 shrink-0">
                            {/* Search Input */}
                            <div className="relative">
                              <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                              <input
                                type="text"
                                aria-label="Cari nama paket"
                                value={packageSearchQuery}
                                onChange={(e) => setPackageSearchQuery(e.target.value)}
                                placeholder="Cari nama paket (misal: Family, Scholar, Group)..."
                                className="w-full min-h-[42px] pl-9 pr-9 py-2 rounded-xl text-xs bg-white border border-[#E8DDD6] text-[#3A3A3A] placeholder:text-stone-500 transition-colors"
                              />
                              {packageSearchQuery && (
                                <button
                                  type="button"
                                  aria-label="Hapus pencarian paket"
                                  onClick={() => setPackageSearchQuery('')}
                                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-stone-500 hover:text-stone-800"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                            </div>

                            {/* Quick Filter Category Chips */}
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                              {[
                                { id: 'all', label: 'Semua Paket', pastelDot: '#A9BCA7' },
                                { id: 'family', label: 'Family (Pink)', pastelDot: '#F472B6' },
                                { id: 'grad-indoor', label: 'Wisuda Indoor', pastelDot: '#6E856C' },
                                { id: 'grad-outdoor', label: 'Wisuda Outdoor', pastelDot: '#38BDF8' },
                                { id: 'group', label: 'Group', pastelDot: '#A78BFA' },
                                { id: 'maternity', label: 'Maternity', pastelDot: '#FB923C' },
                                { id: 'personal', label: 'Personal', pastelDot: '#FBBF24' },
                                { id: 'couple', label: 'Couple', pastelDot: '#FB7185' },
                                { id: 'birthday', label: 'Birthday', pastelDot: '#FACC15' },
                                { id: 'prewedding', label: 'Prewedding', pastelDot: '#C084FC' },
                                { id: 'wedding', label: 'Wedding & Prewed', pastelDot: '#B87C6A' },
                                { id: 'event-dokumentasi', label: 'Event Dokumentasi', pastelDot: '#5C725A' },
                                { id: 'pass-foto', label: 'Pass Foto', pastelDot: '#2DD4BF' },
                                { id: 'sewa-studio', label: 'Sewa Studio', pastelDot: '#A88870' },
                                { id: 'undangan', label: 'Undangan Digital', pastelDot: '#E11D48' },
                              ].map((tab) => {
                                const isActive = packageCategoryFilter === tab.id;
                                return (
                                  <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setPackageCategoryFilter(tab.id)}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-century font-medium whitespace-nowrap transition-all flex items-center gap-1.5 border cursor-pointer ${isActive
                                      ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] shadow-xs'
                                      : 'bg-white text-stone-600 border-[#E8DDD6] hover:bg-[#F2E9E4]'
                                      }`}
                                  >
                                    <span
                                      className="w-2 h-2 rounded-full shrink-0"
                                      style={{ backgroundColor: tab.pastelDot }}
                                    />
                                    {tab.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* List of Pastel Package Cards */}
                          <div className="overflow-y-auto space-y-2 flex-1 pr-1 max-h-[300px]">
                            {displayedDropdownPackages.length === 0 ? (
                              <div className="py-8 text-center text-xs text-stone-500 bg-white rounded-xl border border-dashed border-[#E8DDD6]">
                                Tidak ditemukan paket yang sesuai dengan pencarian.
                              </div>
                            ) : (
                              displayedDropdownPackages.map((pkg) => {
                                const pkgTheme = getPackagePastelTheme(pkg);
                                const isSelected = selectedPackageId === pkg.id;

                                return (
                                  <button
                                    key={pkg.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedPackageId(pkg.id);
                                      setIsPackageDropdownOpen(false);
                                    }}
                                    style={{
                                      backgroundColor: pkgTheme.bg,
                                      borderColor: isSelected ? pkgTheme.activeBorder : pkgTheme.border,
                                      boxShadow: isSelected ? `0 0 0 2px ${pkgTheme.activeBorder}` : undefined
                                    }}
                                    className="w-full p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer flex items-center justify-between gap-3 group hover:shadow-xs"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                                        <span
                                          className="px-2 py-0.5 rounded-md text-[9.5px] font-bold uppercase tracking-wider font-century border"
                                          style={{
                                            backgroundColor: pkgTheme.badgeBg,
                                            color: pkgTheme.badgeText,
                                            borderColor: pkgTheme.border,
                                          }}
                                        >
                                          {pkgTheme.categoryLabel}
                                        </span>
                                        <span className="text-[10.5px] font-century text-stone-500">
                                          {formatDurationLabel(pkg.durationMinutes)}{(pkg.category === 'wedding' || pkg.category === 'event-dokumentasi') ? ' • Tim Profesional' : ` • ${pkg.includedPeople} Orang`}
                                        </span>
                                      </div>
                                      <div className="font-serif font-bold text-xs sm:text-[13px] text-[#3A3A3A] group-hover:text-stone-900 leading-tight">
                                        {pkg.name}
                                      </div>
                                      <div className="text-[10.5px] font-century text-stone-500 truncate mt-0.5">
                                        {pkg.description}
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2.5 shrink-0">
                                      <span className="font-serif font-bold text-xs sm:text-sm text-[#3A3A3A]">
                                        Rp {pkg.price.toLocaleString('id-ID')}
                                      </span>
                                      <div
                                        className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-all ${isSelected
                                          ? 'text-white'
                                          : 'bg-white/70 border-stone-200 text-transparent'
                                          }`}
                                        style={{
                                          backgroundColor: isSelected ? pkgTheme.accent : undefined,
                                          borderColor: isSelected ? pkgTheme.accent : undefined,
                                        }}
                                      >
                                        <Check className="w-3.5 h-3.5" />
                                      </div>
                                    </div>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Package Summary Card */}
                <div
                  style={{
                    backgroundColor: currentPackagePastelTheme.bg,
                    borderColor: currentPackagePastelTheme.border,
                  }}
                  className="border rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs transition-colors duration-200"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span
                          className="px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide uppercase border font-century"
                          style={{
                            backgroundColor: currentPackagePastelTheme.badgeBg,
                            color: currentPackagePastelTheme.badgeText,
                            borderColor: currentPackagePastelTheme.border
                          }}
                        >
                          {currentPackagePastelTheme.categoryLabel}
                        </span>
                        <span className="text-[11px] font-century text-stone-500">
                          {currentPackagePastelTheme.description}
                        </span>
                      </div>
                      <h4 className="font-serif font-bold text-[#3A3A3A] text-sm sm:text-base uppercase tracking-wide">
                        {currentPackage.name}
                      </h4>
                      <p className="text-xs font-sans text-stone-600 mt-0.5 leading-relaxed">
                        {currentPackage.description}
                      </p>
                    </div>
                    <span className="font-serif font-bold text-[#3A3A3A] text-base sm:text-lg shrink-0">
                      Rp {currentPackage.price.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div
                    className="text-[11px] text-stone-700 pt-2.5 border-t flex items-center gap-2 flex-wrap"
                    style={{ borderColor: currentPackagePastelTheme.border }}
                  >
                    <span
                      className="bg-white/85 px-3 py-1 rounded-full border font-sans font-medium flex items-center gap-1.5 shadow-2xs"
                      style={{ borderColor: currentPackagePastelTheme.border, color: currentPackagePastelTheme.text }}
                    >
                      <Clock className="w-3.5 h-3.5" style={{ color: currentPackagePastelTheme.accent }} />
                      {currentPackage.durationMinutes} Menit Sesi
                    </span>
                    <span
                      className="bg-white/85 px-3 py-1 rounded-full border font-sans font-medium flex items-center gap-1.5 shadow-2xs"
                      style={{ borderColor: currentPackagePastelTheme.border, color: currentPackagePastelTheme.text }}
                    >
                      <ImageIcon className="w-3.5 h-3.5" style={{ color: currentPackagePastelTheme.accent }} />
                      {currentPackage.includedPrints}
                    </span>
                  </div>
                </div>

                {/* 2. Pilih Tanggal & Waktu Sesi Foto */}
                <div className="space-y-3.5 pt-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#6E856C]" />
                      2. PILIH TANGGAL & WAKTU SESI FOTO:
                    </label>
                    <span className="text-[10.5px] sm:text-[11px] font-sans font-bold text-[#3A3A3A] bg-white px-3 py-1 rounded-full border border-[#E8DDD6] shadow-2xs">
                      {formatIndonesianDate(bookingDate)} • {formattedSessionTime} WIB ({formatDurationLabel(sessionDurationMinutes)})
                    </span>
                  </div>

                  {/* Interactive Luxury Date Selector Container */}
                  <div className="bg-white border border-[#E8DDD6] rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-sm">
                    {/* Quick Preset Buttons */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                      <span className="text-[9.5px] font-serif font-bold text-stone-500 uppercase tracking-wider whitespace-nowrap">
                        PILIHAN CEPAT:
                      </span>
                      <div className="flex flex-1 items-center gap-2 flex-wrap">
                        {upcomingDays.slice(0, 5).map((item) => {
                          const isSelected = bookingDate === item.dateStr;
                          const isLockedLeadTime = hasOutdoorSession && item.dateStr < minOutdoorBookingDate;
                          const label = item.isToday ? 'Hari Ini' : item.isTomorrow ? 'Besok' : `${item.dayName} (${item.dateNum} ${item.monthShort})`;
                          return (
                            <button
                              key={item.dateStr}
                              type="button"
                              disabled={isLockedLeadTime}
                              title={isLockedLeadTime ? `Jadwal Outdoor minimal H-2 (mulai ${formatIndonesianDate(minOutdoorBookingDate)})` : undefined}
                              onClick={() => {
                                if (!isLockedLeadTime) setBookingDate(item.dateStr);
                              }}
                              className={`min-h-[40px] px-3.5 py-2 rounded-full text-[11px] font-sans font-semibold transition-all border flex items-center justify-center gap-1 whitespace-nowrap ${isLockedLeadTime
                                ? 'bg-stone-100 text-stone-400 border-stone-200 opacity-60 cursor-not-allowed line-through'
                                : isSelected
                                  ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] shadow-xs cursor-pointer active:scale-95'
                                  : 'bg-[#F2E9E4]/60 text-stone-700 border-[#E8DDD6] hover:border-[#3A3A3A] cursor-pointer active:scale-95'
                                }`}
                            >
                              <span>{label}</span>
                              {!isLockedLeadTime && item.isWeekend && <span className="text-[10px] text-amber-600">✨</span>}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Horizontal Scrollable Date Strip */}
                    <div className="overflow-x-auto pb-1 pt-0.5 scrollbar-thin">
                      <div className="flex items-center gap-2 min-w-max">
                        {upcomingDays.map((item) => {
                          const isSelected = bookingDate === item.dateStr;
                          const isLockedLeadTime = hasOutdoorSession && item.dateStr < minOutdoorBookingDate;
                          const dayOv = getDateScheduleOverride(studioConfig, item.dateStr, selectedBranch);
                          const isDayClosed = dayOv?.mode === 'closed_all_day';
                          const isDayCustom = dayOv?.mode === 'custom_slots';
                          return (
                            <button
                              key={item.dateStr}
                              type="button"
                              disabled={isLockedLeadTime}
                              title={isLockedLeadTime ? `Jadwal Outdoor minimal dipesan 2 hari sebelum hari H (mulai ${formatIndonesianDate(minOutdoorBookingDate)})` : undefined}
                              onClick={() => {
                                if (!isLockedLeadTime) setBookingDate(item.dateStr);
                              }}
                              className={`w-[68px] sm:w-[76px] py-2.5 px-1.5 rounded-2xl flex flex-col items-center justify-center transition-all border relative ${isLockedLeadTime
                                ? 'bg-stone-100/90 text-stone-400 border-stone-200 opacity-55 cursor-not-allowed'
                                : isSelected
                                  ? (isDayClosed
                                    ? 'bg-rose-800 text-white border-rose-900 ring-2 ring-rose-300 shadow-md scale-[1.02] z-10 cursor-pointer active:scale-95'
                                    : 'bg-[#3A3A3A] text-white border-[#3A3A3A] ring-2 ring-[#A9BCA7] shadow-md scale-[1.02] z-10 cursor-pointer active:scale-95')
                                  : isDayClosed
                                    ? 'bg-rose-50/90 hover:bg-rose-100/80 text-rose-800 border-rose-200 opacity-85 cursor-pointer active:scale-95'
                                    : item.isWeekend
                                      ? 'bg-[#F2E9E4] hover:bg-[#EBDDD6] text-stone-800 border-[#DFCFC5] cursor-pointer active:scale-95'
                                      : 'bg-[#FDFBF7] hover:bg-white text-stone-800 border-[#E8DDD6] cursor-pointer active:scale-95'
                                }`}
                            >
                              {/* Day Header */}
                              <span className={`text-[9.5px] font-mono font-bold uppercase tracking-wider ${isLockedLeadTime ? 'text-stone-400' : isSelected ? (isDayClosed ? 'text-rose-200' : 'text-[#A9BCA7]') : isDayClosed ? 'text-rose-600' : item.isWeekend ? 'text-[#6E856C]' : 'text-stone-500'}`}>
                                {item.dayShort}
                              </span>

                              {/* Date Number */}
                              <span className={`text-base sm:text-lg font-serif font-bold leading-tight my-0.5 ${isLockedLeadTime ? 'text-stone-400 line-through' : isSelected ? 'text-white' : isDayClosed ? 'text-rose-800 line-through' : 'text-[#3A3A3A]'}`}>
                                {item.dateNum}
                              </span>

                              {/* Month & Label */}
                              <span className={`text-[9.5px] font-sans font-medium ${isLockedLeadTime ? 'text-stone-400' : isSelected ? 'text-stone-200' : isDayClosed ? 'text-rose-700 font-bold' : 'text-stone-500'}`}>
                                {isLockedLeadTime ? 'Min H-2' : isDayClosed ? 'Tutup' : item.isToday ? 'Hari Ini' : item.isTomorrow ? 'Besok' : item.monthShort}
                              </span>

                              {isLockedLeadTime ? (
                                <span className="absolute -top-1.5 -right-1 text-[8px] bg-stone-500 text-white px-1.5 py-0.2 rounded-full font-sans font-bold leading-tight shadow-2xs">
                                  H-2
                                </span>
                              ) : isDayClosed ? (
                                <span className="absolute -top-1.5 -right-1 text-[8px] bg-rose-600 text-white px-1.5 py-0.2 rounded-full font-sans font-bold leading-tight shadow-2xs">
                                  Libur
                                </span>
                              ) : isDayCustom ? (
                                <span className="absolute -top-1.5 -right-1 text-[8px] bg-amber-600 text-white px-1.5 py-0.2 rounded-full font-sans font-bold leading-tight shadow-2xs">
                                  Khusus
                                </span>
                              ) : item.isWeekend ? (
                                <span className="absolute -top-1.5 -right-1 text-[8px] bg-[#6E856C] text-white px-1.5 py-0.2 rounded-full font-sans font-bold leading-tight shadow-2xs">
                                  W-End
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Date Input for Any Date */}
                    <div className="pt-2.5 border-t border-[#F2E9E4] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 font-sans text-stone-700">
                        <Calendar className="w-4 h-4 text-[#6E856C] shrink-0" />
                        <span>Tanggal Terpilih: <strong className="text-[#3A3A3A] font-bold">{formatIndonesianDate(bookingDate)}</strong></span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <label htmlFor="booking-custom-date" className="text-[11px] font-serif font-bold text-stone-600 uppercase tracking-wider">
                          Atau Cari Tanggal Lain:
                        </label>
                        <input
                          id="booking-custom-date"
                          type="date"
                          min={effectiveMinBookingDate}
                          value={bookingDate}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (hasOutdoorSession && val && val < minOutdoorBookingDate) {
                              alert(`Jadwal Outdoor tidak bisa dibooking dadakan. Minimal 2 hari sebelum hari H (H-2), mulai ${formatIndonesianDate(minOutdoorBookingDate)}.`);
                              setBookingDate(minOutdoorBookingDate);
                              return;
                            }
                            setBookingDate(val);
                          }}
                          className="min-h-[38px] px-2.5 py-1 rounded-lg border border-[#E8DDD6] text-xs text-[#3A3A3A] font-semibold bg-white cursor-pointer"
                        />
                      </div>
                    </div>

                    {hasOutdoorSession && (
                      <div className="pt-2 border-t border-[#F2E9E4] flex items-center gap-2 text-xs font-sans text-[#2D452B] bg-[#EBF2EA]/80 border border-[#A9BCA7]/60 rounded-xl px-3 py-2">
                        <span>
                          <strong>Ketentuan Sesi Outdoor:</strong> Reservasi wajib dilakukan minimal <strong>H-2 (2 hari sebelum hari H)</strong>, tersedia mulai <strong>{formatIndonesianDate(minOutdoorBookingDate)}</strong>.
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Banner Pengumuman Jadwal Khusus Tanggal Tertentu / Studio Tutup */}
                  {isBookingDateClosed ? (
                    <div className="p-4 bg-rose-50 border-2 border-rose-300 rounded-2xl flex items-start gap-3 text-xs font-sans shadow-xs animate-fade-in">
                      <div className="space-y-1 flex-1">
                        <p className="font-serif font-bold text-rose-900 uppercase tracking-wider text-xs sm:text-sm">
                          Studio Tutup / Libur pada {formatIndonesianDate(bookingDate)}
                        </p>
                        <p className="text-rose-800 text-xs leading-relaxed">
                          {activeDateOverride?.note || 'Mohon maaf, seluruh jadwal sesi foto pada tanggal ini sedang ditutup.'} Silakan pilih tanggal lain yang tersedia di atas.
                        </p>
                      </div>
                    </div>
                  ) : activeDateOverride?.mode === 'custom_slots' ? (
                    <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-2xl flex items-start gap-2.5 text-xs font-sans shadow-2xs animate-fade-in">
                      <div className="space-y-0.5 flex-1">
                        <p className="font-serif font-bold text-amber-950 uppercase tracking-wider text-xs">
                          Jadwal Khusus: {formatIndonesianDate(bookingDate)}
                        </p>
                        <p className="text-amber-900 text-xs leading-snug">
                          {activeDateOverride.note || 'Pada tanggal ini berlaku penyesuaian jam operasional khusus dari studio. Slot yang tampil di bawah sudah sesuai ketersediaan terbaru.'}
                        </p>
                      </div>
                    </div>
                  ) : null}

                  {/* Room & Studio Type Identifier Banner */}
                  {isWeddingPackage ? (
                    <div className="p-3.5 sm:p-4 bg-[#FDF6F3] border border-[#EBD6CE] rounded-2xl flex items-center gap-3 text-xs font-sans shadow-2xs">
                      <div className="w-10 h-10 rounded-xl bg-white border border-[#EBD6CE] text-[#7C4A3A] flex items-center justify-center shrink-0 shadow-2xs">
                        <Sparkles className="w-5 h-5 text-[#A86452]" />
                      </div>
                      <div className="flex-1">
                        <p className="font-serif font-bold text-[#5A3227] uppercase tracking-wider flex items-center gap-2 flex-wrap">
                          SESI KHUSUS: WEDDING &amp; PREWEDDING
                          <span className="text-[9px] bg-[#F5E5DD] text-[#7C4A3A] border border-[#EBD6CE] px-2.5 py-0.5 rounded-full font-bold">WEDDING SUITE</span>
                        </p>
                        <p className="text-[11px] text-[#7C4A3A]/90 mt-0.5">Dokumentasi Lamaran / Akad, Resepsi, atau Prewedding Outdoor bersama tim fotografer &amp; videografer profesional Hamasa.Pict. Tambahan Drone &amp; Photo Booth tersedia di tahap Add-Ons.</p>
                      </div>
                    </div>
                  ) : isEventDocPackage ? (
                    <div className="p-3.5 sm:p-4 bg-[#F3F7F2] border border-[#CFE0CD] rounded-2xl flex items-center gap-3 text-xs font-sans shadow-2xs">
                      <div className="w-10 h-10 rounded-xl bg-white border border-[#CFE0CD] text-[#3A5A38] flex items-center justify-center shrink-0 shadow-2xs">
                        <Sparkles className="w-5 h-5 text-[#5C725A]" />
                      </div>
                      <div className="flex-1">
                        <p className="font-serif font-bold text-[#2D452B] uppercase tracking-wider flex items-center gap-2 flex-wrap">
                          SESI KHUSUS: EVENT DOKUMENTASI &amp; TRIP
                          <span className="text-[9px] bg-[#E6F0E4] text-[#3A5A38] border border-[#CFE0CD] px-2.5 py-0.5 rounded-full font-bold">EVENT SUITE</span>
                        </p>
                        <p className="text-[11px] text-[#3A5A38]/90 mt-0.5">Dokumentasi Event Outdoor, Seminar &amp; Workshop, Catalog Produk, Home Birthday, Group Outdoor hingga Travel &amp; Trip bersama tim profesional Hamasa.Pict (All File Google Drive).</p>
                      </div>
                    </div>
                  ) : isOutdoorOnly ? (
                    <div className="p-3.5 sm:p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl flex items-center gap-3 text-xs font-sans shadow-2xs">
                      <div className="w-10 h-10 rounded-xl bg-white border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0 shadow-2xs">
                        <Trees className="w-5 h-5 text-emerald-700" />
                      </div>
                      <div className="flex-1">
                        <p className="font-serif font-bold text-emerald-950 uppercase tracking-wider flex items-center gap-2">
                          SESI KHUSUS: FOTO GRADUATION OUTDOOR
                          <span className="text-[9px] bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 rounded-full font-bold">OUTDOOR</span>
                        </p>
                        <p className="text-[11px] text-emerald-900 mt-0.5">Sesi foto wisuda di lokasi luar ruangan bersama fotografer profesional.</p>
                      </div>
                    </div>
                  ) : isSelfStudio ? (
                    <div className="p-3.5 sm:p-4 bg-white border border-[#E8DDD6] rounded-2xl flex items-center gap-3 text-xs font-sans shadow-2xs">
                      <div className="w-10 h-10 rounded-xl bg-[#FDFBF7] border border-[#E8DDD6] text-[#6E856C] flex items-center justify-center shrink-0 shadow-2xs">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <p className="font-serif font-bold text-[#3A3A3A] uppercase tracking-wider flex items-center gap-2">
                          JADWAL KHUSUS: BILIK SELF STUDIO MANDIRI
                          <span className="text-[9px] bg-[#EBF2EA] text-[#6E856C] border border-[#A9BCA7] px-2.5 py-0.5 rounded-full font-bold">100% PRIVATE</span>
                        </p>
                        <p className="text-[11px] text-stone-600 mt-0.5">Sesi foto private dengan shutter remote wireless. Jadwal terpisah & tidak bertabrakan dengan Studio Foto.</p>
                      </div>
                    </div>
                  ) : null}

                  {/* 60 Minutes Duration Badge Notice for 2-Slot Indoor Packages (2 Background atau Durasi > 30 Menit) */}
                  {!isOutdoorOnly && currentPackage.category !== 'graduation-outdoor' && currentPackage.category !== 'grad-outdoor' && isTwoSlotIndoor && (
                    <div className="p-3 bg-[#F2E9E4]/60 border border-[#E8DDD6] rounded-xl flex items-center justify-between gap-2 text-xs font-sans shadow-2xs">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-[#3A3A3A] text-[#A9BCA7] text-[10px] font-mono font-bold flex items-center justify-center shrink-0">
                          2x
                        </span>
                        <p className="text-[11px] text-[#3A3A3A] font-medium">
                          {maxBackdrops > 1
                            ? <>Paket 2 Background: Durasi sesi foto dialokasikan <strong>60 Menit (2 Slot Berturut-turut)</strong>.</>
                            : <>Paket 1 Background ({currentPackage?.durationMinutes || 45} Menit): Alokasi jadwal studio <strong>60 Menit (2 Slot Berturut-turut)</strong>.</>}
                        </p>
                      </div>
                      <span className="text-[10.5px] font-mono font-bold bg-white border border-[#E8DDD6] px-2.5 py-0.5 rounded-full text-stone-800 shrink-0">
                        {formattedSessionTime} WIB
                      </span>
                    </div>
                  )}

                  {/* Time Slots Grid */}
                  <div>
                    <div className={`flex items-center justify-between mb-2 flex-wrap gap-1.5 ${isOutdoorOnly ? 'hidden' : ''}`}>
                      <label className="text-xs font-serif font-bold text-stone-700 uppercase tracking-wider flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#6E856C]" />
                        PILIH JAM SLOT {isSelfStudio ? 'SELF STUDIO' : 'STUDIO FOTO'} ({activeTimeSlots.length} PILIHAN{isTwoSlotIndoor ? ' • KELIPATAN 1 JAM & 20:30' : ''}):
                      </label>
                      <span className="text-[10.5px] font-sans font-bold text-[#3A3A3A] bg-white px-3 py-1 rounded-full border border-[#E8DDD6] shadow-2xs">
                        Terpilih: {formattedSessionTime} WIB ({sessionDurationMinutes} Menit)
                      </span>
                    </div>

                    {/* Keterangan Slot Jam Tambahan Biaya (Dinamis dari Dashboard Admin) */}
                    {!isSelfStudio && !isOutdoorOnly && extraChargeSlotsInfo.length > 0 && (
                      <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[10px] sm:text-[11px]">
                        {extraChargeSlotsInfo.map((info) => (
                          <span
                            key={info.time}
                            className="inline-flex items-center gap-1 text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full font-medium shadow-2xs"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                            <strong>{info.label}:</strong> {info.shiftName} (+Rp {info.fee.toLocaleString('id-ID')})
                          </span>
                        ))}
                      </div>
                    )}

                    <div className={`grid gap-2 ${isOutdoorOnly ? 'hidden' : ''} ${isTwoSlotIndoor ? 'grid-cols-3 sm:grid-cols-4 md:grid-cols-8' : 'grid-cols-3 sm:grid-cols-6 md:grid-cols-8'}`}>
                      {activeTimeSlots.map((slot) => {
                        const isStartSlot = timeSlot === slot;
                        const clientCount = getSlotClientCount(slot);
                        const availability = isSlotAvailableForBooking(slot);
                        const maxCap = getSlotMaxCapacity(slot);
                        const isDisabled = !availability.isAvailable;
                        const isTooClose = Boolean(availability.reason?.includes('90 menit'));

                        const chargeInfo = getSlotExtraChargeInfo(
                          slot,
                          studioConfig,
                          selectedBranch,
                          sessionSlotsCount === 2
                        );
                        const isExtraChargeSlot = !isSelfStudio && !isOutdoorOnly && chargeInfo.isExtra;
                        const extraFeeVal = chargeInfo.fee;
                        const shortFeeLabel = extraFeeVal >= 1000
                          ? `+${Math.round(extraFeeVal / 1000)}k`
                          : `+${extraFeeVal}`;

                        return (
                          <button
                            key={slot}
                            type="button"
                            data-slot={slot}
                            disabled={isDisabled}
                            onClick={() => setTimeSlot(slot)}
                            className={`min-h-[48px] p-1.5 sm:p-2 rounded-xl text-xs font-mono font-bold transition-all text-center flex flex-col items-center justify-center border relative cursor-pointer active:scale-95 ${isDisabled
                              ? 'bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed opacity-60 line-through'
                              : isStartSlot
                                ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] ring-2 ring-[#A9BCA7] shadow-sm z-10'
                                : isExtraChargeSlot
                                  ? 'bg-amber-50/70 hover:bg-amber-100/70 text-stone-900 border-amber-300 shadow-2xs'
                                  : 'bg-white hover:bg-[#FDFBF7] text-stone-800 border-[#E8DDD6]'
                              }`}
                            title={!availability.isAvailable ? availability.reason : isExtraChargeSlot ? `Jam ${slot} WIB (${chargeInfo.shiftName || 'Biaya Tambahan'} - +Rp ${extraFeeVal.toLocaleString('id-ID')})` : `Mulai sesi foto jam ${slot} WIB`}
                          >
                            <span className="leading-tight">{slot}</span>
                            {isDisabled ? (
                              <span className={`text-[8px] font-bold uppercase mt-0.5 no-underline ${isTooClose ? 'text-amber-700' : 'text-rose-500'}`}>
                                {isTooClose ? '< 90 Menit' : 'Penuh'}
                              </span>
                            ) : isStartSlot ? (
                              <span className="text-[8px] font-bold text-[#A9BCA7] uppercase mt-0.5 no-underline">
                                {isExtraChargeSlot ? `Terpilih • ${shortFeeLabel}` : (sessionSlotsCount === 2 ? 'Terpilih (1 Jam)' : 'Terpilih')}
                              </span>
                            ) : isExtraChargeSlot ? (
                              <span className="text-[7.5px] font-bold text-amber-800 bg-amber-200/90 px-1 py-0.2 rounded uppercase mt-0.5 no-underline border border-amber-300">
                                {shortFeeLabel}
                              </span>
                            ) : clientCount > 0 ? (
                              <span className="text-[8.5px] font-bold text-amber-700 uppercase mt-0.5 no-underline">
                                {clientCount}/{maxCap} Terisi
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>

                    {/* Banner Info Slot Biaya Tambahan saat Terpilih */}
                    {overtimeFee > 0 && !isOutdoorOnly && (
                      <div className="mt-3 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2.5 shadow-2xs animate-in fade-in duration-200">
                        <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold flex items-center gap-1.5 flex-wrap">
                            <span>Jam {timeSlot} WIB Dikenakan Biaya Tambahan (+Rp {overtimeFee.toLocaleString('id-ID')})</span>
                            <span className="text-[9.5px] bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-mono font-bold">
                              +Rp {overtimeFee.toLocaleString('id-ID')} Otomatis Masuk Total
                            </span>
                          </div>
                          <p className="text-[11px] text-amber-900/90 mt-0.5 leading-relaxed">
                            {currentSlotChargeInfo.shiftName
                              ? `Slot jam ${timeSlot} WIB: ${currentSlotChargeInfo.shiftName}.`
                              : `Slot jam ${timeSlot} WIB (selesai ${calculateEndTime(timeSlot, sessionDurationMinutes)} WIB) memiliki biaya tambahan operasional.`}
                          </p>
                        </div>
                      </div>
                    )}

                    {hasOutdoorSession && (
                      <div className={`mt-4 rounded-2xl border p-3.5 space-y-2.5 ${isWeddingPackage ? 'border-[#EBD6CE] bg-[#FDF6F3]/80' : isEventDocPackage ? 'border-[#CFE0CD] bg-[#F3F7F2]/80' : 'border-emerald-200 bg-emerald-50/60'}`}>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <label className={`text-xs font-serif font-bold uppercase tracking-wider flex items-center gap-1.5 ${isWeddingPackage ? 'text-[#5A3227]' : isEventDocPackage ? 'text-[#2D452B]' : 'text-emerald-950'}`}>
                            {(isWeddingPackage || isEventDocPackage) ? <MapPin className={`w-3.5 h-3.5 ${isWeddingPackage ? 'text-[#A86452]' : 'text-[#5C725A]'}`} /> : <Trees className="w-3.5 h-3.5 text-emerald-700" />}
                            {isWeddingPackage
                              ? '1. PILIH JAM MULAI & LOKASI ACARA'
                              : isEventDocPackage
                                ? '1. PILIH JAM MULAI & LOKASI ACARA / TRIP'
                                : `${isOutdoorOnly ? '1.' : '2.'} PILIH WAKTU OUTDOOR`}
                          </label>
                          <span className={`text-[10px] font-bold bg-white border rounded-full px-2.5 py-1 ${isWeddingPackage ? 'text-[#7C4A3A] border-[#EBD6CE]' : isEventDocPackage ? 'text-[#3A5A38] border-[#CFE0CD]' : 'text-emerald-800 border-emerald-200'}`}>
                            {isOutdoorOnly
                              ? `Durasi ${formatDurationLabel(outdoorSessionDurationMinutes)}`
                              : `Durasi ${formatDurationLabel(outdoorSessionDurationMinutes)} • Jeda Min. 90 Menit`}
                          </span>
                        </div>
                        <p className={`text-[11px] ${isWeddingPackage ? 'text-[#7C4A3A]' : isEventDocPackage ? 'text-[#3A5A38]' : 'text-emerald-900'}`}>
                          {isWeddingPackage
                            ? 'Pilih jam mulai acara (Akad / Resepsi / Prewedding Outdoor) dan tuliskan alamat lengkap venue.'
                            : isEventDocPackage
                              ? 'Pilih jam mulai acara / keberangkatan trip dan tuliskan lokasi acara atau destinasi lengkap.'
                              : isOutdoorOnly
                                ? 'Pilih waktu sesi outdoor Anda sesuai jadwal yang tersedia.'
                                : 'Sesi outdoor wajib memiliki jarak minimal 1 jam 30 menit (90 menit) dari sesi indoor.'}
                        </p>
                        <div className="space-y-1.5">
                          <label htmlFor="outdoor-location" className={`block text-[11px] font-sans font-bold ${isWeddingPackage ? 'text-[#5A3227]' : isEventDocPackage ? 'text-[#2D452B]' : 'text-emerald-950'}`}>
                            {isWeddingPackage
                              ? 'Lokasi Acara / Venue Wedding atau Prewedding'
                              : isEventDocPackage
                                ? 'Lokasi Acara / Event / Destinasi Trip'
                                : 'Lokasi Foto Outdoor'}
                          </label>
                          <input
                            id="outdoor-location"
                            type="text"
                            value={outdoorLocation}
                            onChange={(e) => setOutdoorLocation(e.target.value)}
                            required
                            placeholder={isWeddingPackage
                              ? 'Masukkan Lokasi Acara / Venue (Contoh: Gedung / Rumah Mempelai / Batu / Malang)'
                              : isEventDocPackage
                                ? 'Masukkan Lokasi Event / Destinasi (Contoh: Hotel / Cafe / Villa Batu / Bromo / Malang)'
                                : 'Masukkan Lokasi Foto Outdoor (Contoh: Taman Kampus X)'}
                            className={`w-full min-h-[44px] rounded-xl border bg-white px-3 py-2.5 text-xs ${isWeddingPackage
                              ? 'border-[#EBD6CE] text-[#3A3A3A] placeholder:text-[#A86452]/70 focus:border-[#A86452]'
                              : isEventDocPackage
                                ? 'border-[#CFE0CD] text-[#2D452B] placeholder:text-[#465B45]/70 focus:border-[#465B45]'
                                : 'border-emerald-200 text-emerald-950 placeholder:text-emerald-700/70 focus:border-emerald-700'}`}
                          />
                        </div>
                        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-1.5">
                          {outdoorTimeSlots.map(slot => {
                            const availability = isOutdoorTimeSlotAvailable(slot);
                            const isSelected = outdoorTimeSlot === slot;
                            const isTooClose = Boolean(availability.reason?.includes('90 menit'));
                            return (
                              <button
                                key={slot}
                                type="button"
                                disabled={!availability.isAvailable}
                                onClick={() => setOutdoorTimeSlot(slot)}
                                className={`min-h-[44px] p-1 rounded-xl border text-xs font-mono font-bold transition-all flex flex-col items-center justify-center ${!availability.isAvailable
                                  ? 'bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed opacity-60 line-through'
                                  : isSelected
                                    ? (isWeddingPackage
                                      ? 'bg-[#7C4A3A] text-white border-[#7C4A3A] ring-2 ring-[#EBD6CE]'
                                      : isEventDocPackage
                                        ? 'bg-[#3A5A38] text-white border-[#3A5A38] ring-2 ring-[#CFE0CD]'
                                        : 'bg-emerald-800 text-white border-emerald-800 ring-2 ring-emerald-300')
                                    : (isWeddingPackage
                                      ? 'bg-white text-[#5A3227] border-[#EBD6CE] hover:border-[#A86452] cursor-pointer'
                                      : isEventDocPackage
                                        ? 'bg-white text-[#2D452B] border-[#CFE0CD] hover:border-[#5C725A] cursor-pointer'
                                        : 'bg-white text-emerald-950 border-emerald-200 hover:border-emerald-700 cursor-pointer')
                                  }`}
                                title={!availability.isAvailable ? availability.reason : `${(isWeddingPackage || isEventDocPackage) ? 'Acara' : 'Outdoor'} ${formatSessionRange(slot, outdoorSessionDurationMinutes)} WIB`}
                              >
                                <span className="leading-tight">{slot}</span>
                                {!availability.isAvailable ? (
                                  <span className="text-[7.5px] font-bold text-amber-700 uppercase no-underline">
                                    {isTooClose ? '< 90m' : (availability.reason?.toLowerCase().includes('penuh') ? 'Penuh' : 'Tutup')}
                                  </span>
                                ) : null}
                              </button>
                            );
                          })}
                        </div>
                        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] font-medium ${isWeddingPackage ? 'text-[#5A3227]' : isEventDocPackage ? 'text-[#2D452B]' : 'text-emerald-950'}`}>
                          {!isOutdoorOnly && <span>Indoor: <strong>{formattedIndoorTime} WIB</strong></span>}
                          <span>{isWeddingPackage ? 'Jadwal Acara' : isEventDocPackage ? 'Jadwal Acara / Trip' : 'Outdoor'}: <strong>{formattedOutdoorTime} WIB</strong> ({formatDurationLabel(outdoorSessionDurationMinutes)})</span>
                        </div>
                      </div>
                    )}

                    {/* Alert Sesi Overtime Melebihi Jam 21.00 WIB */}
                    {isLateNightOvertime && (
                      <div className="mt-2.5 p-3.5 bg-amber-500/10 border border-amber-400 rounded-2xl text-amber-950 text-xs font-sans flex items-start gap-2.5 shadow-2xs">
                        <span className="font-bold text-sm shrink-0 mt-0.5 text-amber-700">⏰</span>
                        <div className="space-y-0.5">
                          <p className="font-bold text-amber-900 leading-tight">
                            Tambahan Biaya Sesi Melebihi Jam 21.00 WIB (+Rp 35.000):
                          </p>
                          <p className="text-amber-800 text-[11px] leading-snug">
                            Anda memilih {maxBackdrops > 1 ? 'Paket 2 Background' : 'Paket Sesi 60 Menit'} (durasi 60 menit dari <strong>20:30 s.d. 21:30 WIB</strong>). Karena sesi melebihi jam operasional tutup studio (21.00 WIB), otomatis dikenakan tambahan biaya operasional overtime sebesar <strong className="text-amber-950 font-bold">Rp 35.000</strong>.
                          </p>
                        </div>
                      </div>
                    )}

                    {isOutdoorOvertime && (
                      <div className="mt-2.5 p-3.5 bg-amber-500/10 border border-amber-400 rounded-2xl text-amber-950 text-xs font-sans flex items-start gap-2.5 shadow-2xs">
                        <span className="font-bold text-sm shrink-0 mt-0.5 text-amber-700">⏰</span>
                        <div>
                          <p className="font-bold text-amber-900 leading-tight">Biaya Tambahan di Luar Jam Kerja (+Rp 35.000)</p>
                          <p className="text-amber-800 text-[11px] leading-snug">Waktu outdoor {outdoorTimeSlot} berada sebelum jam operasional normal 08:00 WIB.</p>
                        </div>
                      </div>
                    )}



                    {/* Pemberitahuan Khusus Pass Foto */}
                    {!isSelfStudio && isPassFoto && (
                      <div className="mt-2.5 p-3.5 bg-[#F2E9E4]/70 border border-[#DFCFC5] rounded-2xl text-stone-900 text-xs font-sans flex items-start gap-2.5 shadow-2xs">
                        <span className="font-bold text-sm shrink-0 mt-0.5 text-[#6E856C]">ℹ️</span>
                        <div className="space-y-0.5">
                          <p className="font-bold text-stone-900 leading-tight">
                            Pemberitahuan Sesi Pass Foto Resmi:
                          </p>
                          <p className="text-stone-700 text-[11px] sm:text-xs leading-snug">
                            1. Foto dilakukan langsung di studio dengan pencahayaan formal &amp; profesional.<br />
                            2. Warna background cetak (Biru, Merah, Putih, atau Custom) diselaraskan saat proses editing retouching &amp; cetak foto.<br />
                            3. Harap hadir tepat waktu sesuai slot agar sesi foto dan pemilihan hasil optimal.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Pemilihan Background / Warna Background Cetak */}
                <div className={`pt-2 border-t border-[#E8DDD6] ${isOutdoorOnly ? 'hidden' : ''}`}>
                  {isPassFoto ? (
                    <div>
                      <div className="flex items-center justify-between mb-2 flex-wrap gap-1.5">
                        <label className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider">
                          3. PILIH WARNA BACKGROUND CETAK:
                        </label>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] bg-[#EBF2EA] text-[#6E856C] border border-[#A9BCA7] font-bold px-2.5 py-0.5 rounded-full shadow-2xs">
                            🪪 Pass Foto Resmi
                          </span>
                          <span className="text-[10.5px] bg-white text-stone-600 border border-[#E8DDD6] font-medium px-3 py-1 rounded-full shadow-2xs">
                            {passFotoColor ? `Warna: ${passFotoColor}` : 'Pilih 1 Warna'}
                          </span>
                        </div>
                      </div>

                      {/* 4 Opsi Warna Cetak: Biru, Merah, Putih, dan Isi Sendiri */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {/* Opsi 1: Biru */}
                        <button
                          type="button"
                          onClick={() => setPassFotoBgOption('Biru')}
                          className={`min-h-[58px] p-3 rounded-2xl border text-left flex items-center gap-2.5 sm:gap-3 transition-all relative cursor-pointer active:scale-98 ${passFotoBgOption === 'Biru'
                            ? 'border-[#3A3A3A] bg-white ring-2 ring-[#3A3A3A] shadow-sm'
                            : 'border-[#E8DDD6] bg-white hover:bg-[#FDFBF7] shadow-2xs'
                            }`}
                        >
                          <div className="w-8 h-8 rounded-xl border border-blue-900/20 bg-[#155DFC] shrink-0 flex items-center justify-center text-white text-[11px] font-bold shadow-2xs">
                            {passFotoBgOption === 'Biru' && <Check className="w-4 h-4 stroke-[3]" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-serif font-bold text-xs text-[#3A3A3A]">Biru</span>
                            </div>
                            <div className="text-[10px] text-stone-500 truncate mt-0.5">
                              Latar Biru Resmi
                            </div>
                          </div>
                        </button>

                        {/* Opsi 2: Merah */}
                        <button
                          type="button"
                          onClick={() => setPassFotoBgOption('Merah')}
                          className={`min-h-[58px] p-3 rounded-2xl border text-left flex items-center gap-2.5 sm:gap-3 transition-all relative cursor-pointer active:scale-98 ${passFotoBgOption === 'Merah'
                            ? 'border-[#3A3A3A] bg-white ring-2 ring-[#3A3A3A] shadow-sm'
                            : 'border-[#E8DDD6] bg-white hover:bg-[#FDFBF7] shadow-2xs'
                            }`}
                        >
                          <div className="w-8 h-8 rounded-xl border border-red-900/20 bg-[#DC2626] shrink-0 flex items-center justify-center text-white text-[11px] font-bold shadow-2xs">
                            {passFotoBgOption === 'Merah' && <Check className="w-4 h-4 stroke-[3]" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-serif font-bold text-xs text-[#3A3A3A]">Merah</span>
                            </div>
                            <div className="text-[10px] text-stone-500 truncate mt-0.5">
                              Latar Merah Resmi
                            </div>
                          </div>
                        </button>

                        {/* Opsi 3: Putih */}
                        <button
                          type="button"
                          onClick={() => setPassFotoBgOption('Putih')}
                          className={`min-h-[58px] p-3 rounded-2xl border text-left flex items-center gap-2.5 sm:gap-3 transition-all relative cursor-pointer active:scale-98 ${passFotoBgOption === 'Putih'
                            ? 'border-[#3A3A3A] bg-white ring-2 ring-[#3A3A3A] shadow-sm'
                            : 'border-[#E8DDD6] bg-white hover:bg-[#FDFBF7] shadow-2xs'
                            }`}
                        >
                          <div className="w-8 h-8 rounded-xl border border-stone-300 bg-[#FFFFFF] shrink-0 flex items-center justify-center text-[#3A3A3A] text-[11px] font-bold shadow-2xs">
                            {passFotoBgOption === 'Putih' && <Check className="w-4 h-4 stroke-[3] text-[#3A3A3A]" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-serif font-bold text-xs text-[#3A3A3A]">Putih</span>
                            </div>
                            <div className="text-[10px] text-stone-500 truncate mt-0.5">
                              Latar Putih Formal
                            </div>
                          </div>
                        </button>

                        {/* Opsi 4: Isi Sendiri */}
                        <button
                          type="button"
                          onClick={() => setPassFotoBgOption('custom')}
                          className={`min-h-[58px] p-3 rounded-2xl border text-left flex items-center gap-2.5 sm:gap-3 transition-all relative cursor-pointer active:scale-98 ${passFotoBgOption === 'custom'
                            ? 'border-[#3A3A3A] bg-white ring-2 ring-[#3A3A3A] shadow-sm'
                            : 'border-[#E8DDD6] bg-white hover:bg-[#FDFBF7] shadow-2xs'
                            }`}
                        >
                          <div className="w-8 h-8 rounded-xl border border-stone-300 bg-gradient-to-br from-amber-100 via-rose-100 to-sky-100 shrink-0 flex items-center justify-center text-[#3A3A3A] text-[11px] font-bold shadow-2xs">
                            {passFotoBgOption === 'custom' ? <Check className="w-4 h-4 stroke-[3] text-[#3A3A3A]" /> : <span className="text-xs">✏️</span>}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-serif font-bold text-xs text-[#3A3A3A]">Isi Sendiri</span>
                            </div>
                            <div className="text-[10px] text-stone-500 truncate mt-0.5">
                              Warna Custom Manual
                            </div>
                          </div>
                        </button>
                      </div>

                      {/* Kolom Input untuk Isi Sendiri */}
                      {passFotoBgOption === 'custom' && (
                        <div className="mt-3 p-3.5 bg-white border border-[#E8DDD6] rounded-2xl shadow-xs space-y-2 animate-fade-in">
                          <label htmlFor="booking-passfoto-color" className="block text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider">
                            Tuliskan Warna Background Cetak yang Diinginkan:
                          </label>
                          <div className="relative">
                            <input
                              id="booking-passfoto-color"
                              type="text"
                              value={passFotoCustomColor}
                              onChange={(e) => setPassFotoCustomColor(e.target.value)}
                              placeholder="Contoh: Kuning, Abu-abu, Hijau Tosca, Pastel Peach, dll..."
                              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D8CDC5] text-xs font-medium text-[#3A3A3A] bg-[#FDFBF7] focus:bg-white transition-colors"
                              autoFocus
                            />
                          </div>
                          <p className="text-[11px] font-sans text-stone-600 leading-tight">
                            Warna akan disesuaikan dan diterapkan oleh tim editor saat proses editing dan cetak fisik pass foto.
                          </p>
                        </div>
                      )}

                      {/* Pilihan 1 Ukuran Cetak Pass Foto */}
                      <div className="mt-4 pt-3.5 border-t border-[#E8DDD6]">
                        <div className="flex items-center justify-between mb-2 flex-wrap gap-1.5">
                          <label className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider">
                            PILIH 1 UKURAN CETAK PASS FOTO:
                          </label>
                          <span className="text-[10.5px] bg-white text-stone-600 border border-[#E8DDD6] font-medium px-3 py-1 rounded-full shadow-2xs">
                            Ukuran: {passFotoPrintSize} cm
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                          {([
                            { value: '2x3', label: '2x3', desc: '2 × 3 cm' },
                            { value: '3x3', label: '3x3', desc: '3 × 3 cm' },
                            { value: '3x4', label: '3x4', desc: '3 × 4 cm' },
                            { value: '4x6', label: '4x6', desc: '4 × 6 cm' },
                            { value: '6x9', label: '6x9', desc: '6 × 9 cm' }
                          ] as const).map((opt) => {
                            const isSelected = passFotoPrintSize === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => setPassFotoPrintSize(opt.value)}
                                className={`min-h-[56px] p-2.5 rounded-2xl border text-left flex items-center gap-2.5 transition-all relative cursor-pointer active:scale-98 ${isSelected
                                  ? 'border-[#3A3A3A] bg-white ring-2 ring-[#3A3A3A] shadow-sm'
                                  : 'border-[#E8DDD6] bg-white hover:bg-[#FDFBF7] shadow-2xs'
                                  }`}
                              >
                                <div className={`w-7 h-7 rounded-xl border shrink-0 flex items-center justify-center transition-colors ${isSelected
                                  ? 'bg-[#3A3A3A] border-[#3A3A3A] text-white'
                                  : 'bg-[#F2E9E4]/70 border-[#DFCFC5] text-[#6E856C]'
                                  }`}>
                                  {isSelected ? (
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  ) : (
                                    <span className="text-[10px] font-bold">📏</span>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-serif font-bold text-xs text-[#3A3A3A] leading-tight">
                                    {opt.label}
                                  </div>
                                  <div className="text-[10px] text-stone-500 truncate mt-0.5">
                                    {opt.desc}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Pilihan Jenis Kertas Cetak Pass Foto */}
                      <div className="mt-4 pt-3.5 border-t border-[#E8DDD6]">
                        <div className="flex items-center justify-between mb-2 flex-wrap gap-1.5">
                          <label className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider">
                            PILIH JENIS KERTAS CETAK:
                          </label>
                          <span className="text-[10.5px] bg-white text-stone-600 border border-[#E8DDD6] font-medium px-3 py-1 rounded-full shadow-2xs">
                            Kertas: {passFotoPaperType}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {([
                            {
                              value: 'Silky Glossy',
                              title: 'Silky Glossy',
                              desc: 'Permukaan halus mengkilap elegan'
                            },
                            {
                              value: 'Kulit Jeruk',
                              title: 'Kulit Jeruk',
                              desc: 'Tekstur doff lembut anti-sidik jari'
                            }
                          ] as const).map((paper) => {
                            const isSelected = passFotoPaperType === paper.value;
                            return (
                              <button
                                key={paper.value}
                                type="button"
                                onClick={() => setPassFotoPaperType(paper.value)}
                                className={`min-h-[58px] p-3 rounded-2xl border text-left flex items-center gap-3 transition-all relative cursor-pointer active:scale-98 ${isSelected
                                  ? 'border-[#3A3A3A] bg-white ring-2 ring-[#3A3A3A] shadow-sm'
                                  : 'border-[#E8DDD6] bg-white hover:bg-[#FDFBF7] shadow-2xs'
                                  }`}
                              >
                                <div className={`w-8 h-8 rounded-xl border shrink-0 flex items-center justify-center transition-colors ${isSelected
                                  ? 'bg-[#6E856C] border-[#5C725A] text-white'
                                  : 'bg-[#F2E9E4]/70 border-[#DFCFC5] text-[#6E856C]'
                                  }`}>
                                  {isSelected ? (
                                    <Check className="w-4 h-4 stroke-[3]" />
                                  ) : (
                                    <span className="text-xs">📄</span>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-serif font-bold text-xs text-[#3A3A3A]">
                                    {paper.title}
                                  </div>
                                  <div className="text-[10px] text-stone-500 truncate mt-0.5">
                                    {paper.desc}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Notice konfirmasi warna, ukuran & kertas terpilih */}
                      <div className="mt-3 p-3 bg-white border border-[#E8DDD6] rounded-2xl text-xs font-sans flex items-center justify-between flex-wrap gap-2 shadow-2xs">
                        <span className="flex items-center gap-2 text-stone-700 flex-wrap">
                          <Check className="w-4 h-4 text-[#6E856C] stroke-[2.5] shrink-0" />
                          <span>
                            <strong>Warna:</strong>{' '}
                            <span className="font-serif font-bold text-[#3A3A3A]">
                              {passFotoBgOption === 'custom'
                                ? (passFotoCustomColor.trim() ? passFotoCustomColor.trim() : '(Belum diisi)')
                                : passFotoBgOption}
                            </span>
                            <span className="mx-1.5 text-stone-300">•</span>
                            <strong>Ukuran Cetak:</strong>{' '}
                            <span className="font-serif font-bold text-[#3A3A3A]">{passFotoPrintSize}</span>
                            <span className="mx-1.5 text-stone-300">•</span>
                            <strong>Kertas:</strong>{' '}
                            <span className="font-serif font-bold text-[#3A3A3A]">{passFotoPaperType}</span>
                          </span>
                        </span>
                        {passFotoBgOption === 'custom' && !passFotoCustomColor.trim() && (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                            Wajib Diisi
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between mb-2 flex-wrap gap-1.5">
                        <label className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider">
                          3. {maxBackdrops > 1 ? 'PILIH 2 BACKGROUND FOTO / PENCAHAYAAN:' : 'PILIH BACKGROUND FOTO / PENCAHAYAAN:'}
                        </label>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] bg-[#EBF2EA] text-[#6E856C] border border-[#A9BCA7] font-bold px-2.5 py-0.5 rounded-full shadow-2xs">
                            {isSelfStudio ? '✨ Bilik Self Studio' : '📸 Studio Foto Pro'}
                          </span>
                          {maxBackdrops > 1 ? (
                            <span className="text-[10.5px] bg-[#FDFBF7] text-stone-800 border border-[#E8DDD6] font-bold px-3 py-1 rounded-full shadow-2xs">
                              Bebas Pilih 2 Background ({selectedBackdropIds.length}/2 Dipilih)
                            </span>
                          ) : (
                            <span className="text-[10.5px] bg-white text-stone-600 border border-[#E8DDD6] font-medium px-3 py-1 rounded-full shadow-2xs">
                              1 Background
                            </span>
                          )}
                        </div>
                      </div>

                      {isCurrentPkgGroup34 && activeSharedFloorRule && (
                        <div className="mb-2.5 px-3.5 py-2.5 rounded-2xl border border-[#A9BCA7]/60 bg-[#EBF2EA]/70 text-[#3A3A3A] text-[11px] leading-relaxed flex items-start gap-2">
                          <span className="shrink-0 mt-0.5">🏢</span>
                          <span>
                            <strong className="font-bold text-[#5C725A]">Aturan Khusus Studio 2 (Dinoyo):</strong>{' '}
                            {activeSharedFloorRule.restrictionReason}. Ketersediaan jam otomatis menyesuaikan okupansi lantai studio (kecuali Black Noir non-Self).
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {availableBackdrops.map((backdrop) => {
                          const isSelected = selectedBackdropIds.includes(backdrop.id);
                          const selectionIndex = selectedBackdropIds.indexOf(backdrop.id);
                          const availability = getBackdropAvailability(backdrop.id);
                          const isAvailable = availability.isAvailable;

                          return (
                            <div
                              key={backdrop.id}
                              onClick={() => {
                                if (isAvailable || isSelected) handleSelectBackdrop(backdrop.id);
                              }}
                              role="button"
                              tabIndex={isAvailable || isSelected ? 0 : -1}
                              aria-disabled={!isAvailable && !isSelected}
                              className={`min-h-[56px] p-3 rounded-2xl border text-left flex items-center gap-3 transition-all relative ${!isAvailable && !isSelected
                                ? 'border-stone-200 bg-stone-100/70 text-stone-400 opacity-60 cursor-not-allowed'
                                : isSelected
                                  ? 'border-[#3A3A3A] bg-white ring-1 ring-[#3A3A3A] shadow-sm cursor-pointer active:scale-98'
                                  : 'border-[#E8DDD6] bg-white hover:bg-[#FDFBF7] cursor-pointer active:scale-98 shadow-2xs'
                                }`}
                            >
                              <div
                                className="w-10 h-10 rounded-xl border border-black/15 shrink-0 overflow-hidden relative flex items-center justify-center text-white text-[11px] font-bold shadow-2xs cursor-pointer group/thumb"
                                style={{ backgroundColor: backdrop.hex }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveBackdropImgIndex(0);
                                  setIsBackdropImageZoomed(false);
                                  setActiveBackdropDetail(backdrop);
                                }}
                                title="Klik untuk melihat foto/detail background"
                              >
                                {backdrop.previewImage && (
                                  <img
                                    src={backdrop.previewImage}
                                    alt={backdrop.name}
                                    onError={(e) => {
                                      if (tryGitHubRawImageFallback(e.currentTarget, backdrop.previewImage)) return;
                                      e.currentTarget.style.display = 'none';
                                    }}
                                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover/thumb:scale-110"
                                  />
                                )}
                                {isSelected && maxBackdrops > 1 ? (
                                  <span className="relative z-10 bg-black/75 w-full h-full flex items-center justify-center font-bold text-white text-xs">
                                    {selectionIndex + 1}
                                  </span>
                                ) : isSelected ? (
                                  <span className="relative z-10 bg-black/60 w-full h-full flex items-center justify-center text-white">
                                    <Check className="w-4 h-4 stroke-[3]" />
                                  </span>
                                ) : (
                                  <span className="absolute inset-0 bg-black/0 hover:bg-black/25 transition-colors flex items-center justify-center opacity-0 hover:opacity-100">
                                    <ZoomIn className="w-3.5 h-3.5 text-white drop-shadow" />
                                  </span>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className={`font-serif font-bold text-xs truncate ${!isAvailable && !isSelected ? 'text-stone-400 line-through' : 'text-[#3A3A3A]'}`}>
                                    {backdrop.name}
                                  </span>
                                  {(backdrop.id.includes('cream') || backdrop.name.toLowerCase().includes('cream')) && (
                                    <span className="text-[9px] font-sans font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.2 rounded-full">
                                      Maks. 5 Orang
                                    </span>
                                  )}
                                  {isSelected && maxBackdrops > 1 && (
                                    <span className="text-[9.5px] font-bold bg-[#3A3A3A] text-white px-2 py-0.2 rounded-full">
                                      Background {selectionIndex + 1}
                                    </span>
                                  )}
                                  {isAvailable && availability.isSharedRotation && (
                                    <span className="text-[9px] font-bold bg-[#EBF2EA] text-[#2D452B] px-2 py-0.2 rounded-full border border-[#CDE0CB]">
                                      Bisa Bergantian
                                    </span>
                                  )}
                                  {!isAvailable && !isSelected && (
                                    <span className="text-[9px] font-bold bg-rose-100 text-rose-700 px-2 py-0.2 rounded-full border border-rose-200">
                                      Tidak Tersedia
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-stone-600 truncate mt-0.5">
                                  {!isAvailable && !isSelected ? (
                                    <span className="text-rose-700 font-medium">{availability.reason}</span>
                                  ) : availability.isSharedRotation && availability.sharedNote ? (
                                    <span className="text-[#465B45] font-medium">{availability.sharedNote}</span>
                                  ) : (
                                    backdrop.description
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    setActiveBackdropImgIndex(0);
                                    setIsBackdropImageZoomed(false);
                                    setActiveBackdropDetail(backdrop);
                                  }}
                                  className="min-h-[34px] rounded-lg border border-[#E8DDD6] bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-stone-700 hover:border-[#465B45] hover:text-[#3A3A3A] cursor-pointer"
                                >
                                  Detail
                                </button>
                                {isSelected && (
                                  <div className="w-5 h-5 rounded-full bg-[#3A3A3A] text-white flex items-center justify-center text-xs shadow-2xs">
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Info Studio 2: Tematik Cream Maksimal 5 Orang */}
                      {selectedBranch === 'cabang-2' && selectedBackdropIds.some(id => id.includes('cream')) && (
                        <div className="mt-2.5 p-3 bg-amber-50 border border-amber-300 rounded-xl text-amber-950 text-xs font-sans flex items-center gap-2 animate-fade-in shadow-2xs">
                          <span>
                            <strong>Pemberitahuan Khusus Tematik Cream:</strong> Background <em>Tematik Cream (Studio 2)</em> memiliki batasan kapasitas panggung maksimal <strong>5 orang</strong>.
                          </span>
                        </div>
                      )}

                      {/* Helper notice for 2 backdrops */}
                      {maxBackdrops > 1 && (
                        <div className={`mt-2.5 p-3.5 border rounded-xl text-xs font-sans flex items-center justify-between gap-2 transition-colors shadow-2xs ${selectedBackdropIds.length >= maxBackdrops
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                          : 'bg-amber-50 border-amber-300 text-amber-950'
                          }`}>
                          <span className="font-medium flex items-center gap-2">
                            {selectedBackdropIds.length >= maxBackdrops ? (
                              <>
                                <Check className="w-4 h-4 text-emerald-700 shrink-0 stroke-[2.5]" />
                                <span><strong>{maxBackdrops} Background Lengkap:</strong> {backdropDisplayName}</span>
                              </>
                            ) : (
                              <span>
                                <strong>Wajib Pilih {maxBackdrops} Background ({selectedBackdropIds.length}/{maxBackdrops}):</strong> Silakan klik {maxBackdrops - selectedBackdropIds.length} background lagi di atas untuk mengaktifkan tombol <strong>Lanjut</strong>.
                              </span>
                            )}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {activeBackdropDetail && (() => {
                  const backdropPhotos = (Array.isArray(activeBackdropDetail.previewImages) && activeBackdropDetail.previewImages.length > 0)
                    ? activeBackdropDetail.previewImages
                    : (activeBackdropDetail.previewImage ? [activeBackdropDetail.previewImage] : []);
                  const currentPhoto = backdropPhotos[activeBackdropImgIndex] || backdropPhotos[0] || activeBackdropDetail.previewImage;
                  const isAvailable = getBackdropAvailability(activeBackdropDetail.id).isAvailable || selectedBackdropIds.includes(activeBackdropDetail.id);

                  return (
                    <div
                      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-4 animate-modal-backdrop"
                      role="dialog"
                      aria-modal="true"
                      aria-label={`Detail ${activeBackdropDetail.name}`}
                      onClick={() => {
                        setActiveBackdropDetail(null);
                        setIsBackdropImageZoomed(false);
                      }}
                    >
                      <div
                        className="w-full max-w-lg overflow-hidden rounded-2xl bg-[#FDFBF7] shadow-2xl border border-stone-200 transition-all text-left animate-modal-panel"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {/* Photo Container - Clear, Full Contrast, No Multiply Blend */}
                        <div className="relative w-full aspect-[16/10] sm:h-64 bg-stone-900 overflow-hidden group select-none">
                          {currentPhoto ? (
                            <img
                              src={currentPhoto}
                              alt={activeBackdropDetail.name}
                              width={800}
                              height={500}
                              className="h-full w-full object-cover object-center motion-img-zoom"
                              loading="eager"
                            />
                          ) : (
                            <div
                              className="h-full w-full flex flex-col items-center justify-center text-white p-6"
                              style={{ backgroundColor: activeBackdropDetail.hex }}
                            >
                              <span className="font-serif font-bold text-lg">{activeBackdropDetail.name}</span>
                              <span className="text-xs text-white/85 mt-1">Latar Warna Solid</span>
                            </div>
                          )}

                          {/* Garis Ukur Arsitektural P × T × L di atas Foto (Hanya tampil di Foto Pertama) */}
                          {formatBackgroundDimension(activeBackdropDetail) && activeBackdropImgIndex === 0 && (
                            <DimensionPhotoOverlay
                              dimensions={activeBackdropDetail}
                              compact
                              visible={showBackdropDimGuides}
                            />
                          )}

                          {/* Top Quick Controls */}
                          <div className="absolute inset-x-0 top-0 p-3 bg-gradient-to-b from-black/35 to-transparent flex items-start justify-between gap-2 pointer-events-auto z-20">
                            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/80 text-white text-[10.5px] font-sans font-semibold tracking-wide border border-white/20">
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-white/50 shrink-0"
                                  style={{ backgroundColor: activeBackdropDetail.hex }}
                                />
                                {selectedBranch === 'cabang-2' ? 'Studio 2 (Dinoyo)' : 'Studio 1 (Junrejo)'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {formatBackgroundDimension(activeBackdropDetail) && activeBackdropImgIndex === 0 && (
                                <button
                                  type="button"
                                  onClick={() => setShowBackdropDimGuides((prev) => !prev)}
                                  className={`h-10 px-3 rounded-full flex items-center gap-1 text-[11px] font-bold transition-colors cursor-pointer border ${showBackdropDimGuides
                                    ? 'bg-[#2D452B] text-[#EBF2EA] border-[#A9BCA7]/70'
                                    : 'bg-black/75 text-stone-200 border-white/25 hover:bg-black hover:text-white'
                                    }`}
                                  title={showBackdropDimGuides ? 'Sembunyikan garis ukuran' : 'Tampilkan garis ukuran'}
                                  aria-label={showBackdropDimGuides ? 'Sembunyikan garis ukuran' : 'Tampilkan garis ukuran'}
                                >
                                  <Ruler className="w-3.5 h-3.5 text-[#A9BCA7]" aria-hidden="true" />
                                  <span className="hidden sm:inline">Ukuran</span>
                                </button>
                              )}
                              {currentPhoto && (
                                <button
                                  type="button"
                                  onClick={() => setIsBackdropImageZoomed(true)}
                                  aria-label="Perbesar foto background"
                                  className="w-10 h-10 rounded-full bg-black/75 hover:bg-black text-white flex items-center justify-center transition-colors cursor-pointer border border-white/25"
                                  title="Perbesar Foto (Fullscreen)"
                                >
                                  <ZoomIn className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                aria-label="Tutup detail background"
                                onClick={() => {
                                  setActiveBackdropDetail(null);
                                  setIsBackdropImageZoomed(false);
                                }}
                                className="w-10 h-10 rounded-full bg-black/75 hover:bg-black text-white flex items-center justify-center transition-colors cursor-pointer border border-white/25"
                                title="Tutup"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Multiple photos navigation arrows if count > 1 */}
                          {backdropPhotos.length > 1 && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveBackdropImgIndex((prev) => (prev > 0 ? prev - 1 : backdropPhotos.length - 1));
                                }}
                                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/80 hover:bg-black text-white flex items-center justify-center transition-colors cursor-pointer border border-white/25 shadow-md"
                                aria-label="Foto sebelumnya"
                              >
                                <ChevronLeft className="w-5 h-5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveBackdropImgIndex((prev) => (prev < backdropPhotos.length - 1 ? prev + 1 : 0));
                                }}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/80 hover:bg-black text-white flex items-center justify-center transition-colors cursor-pointer border border-white/25 shadow-md"
                                aria-label="Foto berikutnya"
                              >
                                <ChevronRight className="w-5 h-5" />
                              </button>
                              <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5 pointer-events-none">
                                {backdropPhotos.map((_, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveBackdropImgIndex(idx);
                                    }}
                                    className={`pointer-events-auto h-2 rounded-full transition-all cursor-pointer ${idx === activeBackdropImgIndex
                                      ? 'w-5 bg-white shadow-xs'
                                      : 'w-2 bg-white/60 hover:bg-white/90'
                                      }`}
                                    aria-label={`Lihat foto ${idx + 1}`}
                                  />
                                ))}
                              </div>
                            </>
                          )}
                        </div>

                        {/* Modal Details */}
                        <div className="space-y-3.5 p-5 sm:p-6 text-left">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#465B45]">Detail Background Studio</p>
                                {activeBackdropDetail.id.includes('cream') && (
                                  <span className="text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full">
                                    Maks. 5 Orang
                                  </span>
                                )}
                              </div>
                              <h3 className="mt-1 font-serif text-2xl font-bold text-[#3A3A3A] tracking-tight">{activeBackdropDetail.name}</h3>
                            </div>
                            <div className="flex flex-col items-center gap-1 shrink-0">
                              <span
                                className="h-9 w-9 rounded-xl border-2 border-white shadow-md ring-1 ring-black/10"
                                style={{ backgroundColor: activeBackdropDetail.hex }}
                                title={`Warna: ${activeBackdropDetail.hex}`}
                              />
                              <span className="text-[10px] font-mono text-stone-600 uppercase">{activeBackdropDetail.hex}</span>
                            </div>
                          </div>

                          <p className="text-xs sm:text-sm leading-relaxed text-stone-600 font-sans">
                            {activeBackdropDetail.description}
                          </p>

                          {formatBackgroundDimension(activeBackdropDetail) && (
                            <DimensionSpecCard dimensions={activeBackdropDetail} theme="light" />
                          )}

                          <div className="grid grid-cols-2 gap-2.5 text-xs">
                            <div className="rounded-xl border border-[#E8DDD6] bg-white p-3 shadow-2xs">
                              <span className="block font-bold uppercase tracking-wider text-stone-600 text-[10px]">Kategori</span>
                              <span className="mt-1 block font-semibold text-[#3A3A3A] capitalize">
                                {activeBackdropDetail.category.replace('-', ' ')}
                              </span>
                            </div>
                            <div className="rounded-xl border border-[#E8DDD6] bg-white p-3 shadow-2xs">
                              <span className="block font-bold uppercase tracking-wider text-stone-600 text-[10px]">Status Pemilihan</span>
                              <span className="mt-1 flex items-center gap-1.5 font-semibold">
                                {selectedBackdropIds.includes(activeBackdropDetail.id) ? (
                                  <span className="inline-flex items-center gap-1 text-[#465B45]">
                                    <Check className="w-3.5 h-3.5 stroke-[3]" /> Sedang Dipilih
                                  </span>
                                ) : isAvailable ? (
                                  <span className="text-emerald-800">Bisa Dipilih</span>
                                ) : (
                                  <span className="text-rose-700">Tidak Tersedia</span>
                                )}
                              </span>
                            </div>
                          </div>

                          <div className="flex gap-2.5 pt-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveBackdropDetail(null);
                                setIsBackdropImageZoomed(false);
                              }}
                              className="min-h-[44px] flex-1 rounded-xl border border-[#E8DDD6] bg-white text-xs font-bold uppercase tracking-wide text-stone-700 hover:bg-[#F2E9E4] transition-colors cursor-pointer"
                            >
                              Tutup
                            </button>
                            <button
                              type="button"
                              disabled={!isAvailable}
                              onClick={() => {
                                handleSelectBackdrop(activeBackdropDetail.id);
                                setActiveBackdropDetail(null);
                                setIsBackdropImageZoomed(false);
                              }}
                              className="min-h-[44px] flex-1 rounded-xl bg-[#3A3A3A] text-xs font-bold uppercase tracking-wide text-white hover:bg-[#2A2A2A] transition-colors disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer shadow-sm motion-press"
                            >
                              {selectedBackdropIds.includes(activeBackdropDetail.id) ? 'Batal Pilih' : 'Pilih Background'}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Lightbox Zoom Fullscreen */}
                      {isBackdropImageZoomed && currentPhoto && (
                        <div
                          role="dialog"
                          aria-modal="true"
                          aria-label={`Zoom penuh ${activeBackdropDetail.name}`}
                          className="fixed inset-0 z-[85] bg-black/92 flex flex-col items-center justify-center p-4 animate-modal-backdrop"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsBackdropImageZoomed(false);
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setIsBackdropImageZoomed(false)}
                            aria-label="Tutup Zoom"
                            className="absolute top-4 right-4 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition-colors border border-white/25"
                            title="Tutup Zoom"
                          >
                            <X className="w-5 h-5" />
                          </button>
                          <div
                            className="relative max-w-4xl max-h-[85vh] w-full flex items-center justify-center overflow-hidden rounded-2xl"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <img
                              src={currentPhoto}
                              alt={activeBackdropDetail.name}
                              className="max-h-[85vh] w-auto max-w-full object-contain rounded-2xl shadow-2xl"
                            />
                          </div>
                          <div className="mt-3 text-center text-white/90 font-serif text-sm">
                            {activeBackdropDetail.name} • {selectedBranch === 'cabang-2' ? 'Studio 2' : 'Studio 1'}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* 4. Pemilihan Template Frame Grid (Khusus Self Studio - 100% Sesuai Data Dashboard Foto 2) */}
                {isSelfStudio && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between mb-0.5">
                      <label className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider">
                        4. PILIH TEMPLATE LAYOUT GRID CETAK:
                      </label>
                      <span className="text-[10px] bg-white text-stone-700 font-bold px-2.5 py-0.5 rounded-full border border-[#E8DDD6] shadow-2xs">
                        Khusus Self Studio
                      </span>
                    </div>

                    {/* 4 Seri Grid Utama Sesuai Data Dashboard (Grid 3, Grid 1, Grid 4, Grid 6) */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {selfStudioPrintLayouts.map((series: any) => {
                        const isSelected = selectedGridSeriesId === series.id;
                        return (
                          <button
                            key={series.id}
                            type="button"
                            onClick={() => {
                              setSelectedGridSeriesId(series.id);
                              setSelectedFrameId(series.id);
                              if (Array.isArray(series.items) && series.items.length > 0) {
                                const firstItem = series.items[0];
                                setSelectedGridVariantId(firstItem.id);
                                const autoSize = (series.id === 'grid-3' || series.id === 'grid-6') ? '4R' : '3R';
                                setUkuranCetak(autoSize);
                                setGridCetak((firstItem.code || '').replace(/\s+/g, ''));
                              }
                            }}
                            className={`min-h-[60px] p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer active:scale-98 ${isSelected
                              ? 'border-[#3A3A3A] bg-white text-[#3A3A3A] font-bold ring-1 ring-[#3A3A3A] shadow-xs'
                              : 'border-[#E8DDD6] bg-white hover:bg-[#FDFBF7] text-stone-700'
                              }`}
                          >
                            <div className="flex items-center gap-1.5 font-serif font-bold text-xs uppercase">
                              <span className="truncate">{series.categoryLabel || series.title}</span>
                            </div>
                            <div className="text-[10px] text-stone-500 mt-1 line-clamp-1 leading-tight font-century">
                              {series.formatBadge || `${series.items?.length || 5} Pilihan Desain`}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Variasi Desain Grid Spesifik dari Dashboard (Grid 3 A, 3 B, 3 C, 3 D, 3 E, dst) */}
                    {currentSeries && Array.isArray(currentSeries.items) && currentSeries.items.length > 0 && (
                      <div className="p-3.5 bg-[#FAF8F5] rounded-xl border border-[#E8DDD6] space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-[#3A3A3A] uppercase tracking-wider font-serif flex items-center gap-1.5">
                            <span>🎨</span>
                            <span>Pilih Variasi Desain {currentSeries.categoryLabel}:</span>
                          </span>
                          <span className="text-[10px] font-medium text-stone-500 font-century">
                            {currentSeries.items.length} Desain Siap Cetak
                          </span>
                        </div>

                        {/* Grid Kartu Variasi beserta Thumbnail Foto Mockup Contoh Hasil Cetak */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                          {currentSeries.items.map((item: any) => {
                            const isItemActive = selectedGridVariantId === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  setSelectedGridVariantId(item.id);
                                  const autoSize = (currentSeries.id === 'grid-3' || currentSeries.id === 'grid-6') ? '4R' : '3R';
                                  setUkuranCetak(autoSize);
                                  setGridCetak((item.code || '').replace(/\s+/g, ''));
                                }}
                                className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between group relative overflow-hidden ${isItemActive
                                  ? 'border-[#5C725A] bg-[#EBF2EA] text-[#2D452B] font-bold ring-2 ring-[#5C725A]/40 shadow-xs'
                                  : 'border-[#E8DDD6] bg-white hover:bg-[#FAF9F6] text-stone-700 hover:border-stone-400'
                                  }`}
                              >
                                {/* Thumbnail Foto Mockup Cetak */}
                                <div className="relative w-full aspect-[3/4] bg-[#F4EFEA] rounded-lg overflow-hidden mb-2 border border-stone-200/60 flex items-center justify-center">
                                  {item.previewImage ? (
                                    <img
                                      src={item.previewImage}
                                      alt={item.code}
                                      className="w-full h-full object-contain p-1 transition-transform duration-300 group-hover:scale-105"
                                      loading="lazy"
                                    />
                                  ) : (
                                    <div className="text-[10px] text-stone-400 flex flex-col items-center gap-1">
                                      <ImageIcon className="w-5 h-5 text-stone-300" />
                                      <span className="text-[9px]">Mockup</span>
                                    </div>
                                  )}

                                  {/* Tombol Perbesar / Zoom Cepat Contoh Cetak */}
                                  {item.previewImage && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setActiveGridPreviewItem({
                                          ...item,
                                          seriesTitle: currentSeries.categoryLabel || currentSeries.title,
                                          formatBadge: currentSeries.formatBadge
                                        });
                                      }}
                                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-white/90 hover:bg-white text-stone-700 shadow-sm flex items-center justify-center cursor-pointer transition-all hover:scale-110 active:scale-95 z-10"
                                      title="Klik untuk memperbesar contoh hasil cetak"
                                    >
                                      <ZoomIn className="w-3.5 h-3.5 text-stone-700" />
                                    </button>
                                  )}
                                </div>

                                {/* Label Kode & Judul */}
                                <div className="w-full">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[11px] font-bold font-serif leading-tight truncate">{item.code}</span>
                                    {isItemActive && (
                                      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#5C725A] text-white shrink-0 shadow-2xs">
                                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                                      </span>
                                    )}
                                  </div>
                                  {item.title ? (
                                    <div className="text-[9.5px] text-stone-500 truncate mt-0.5 font-century">{item.title}</div>
                                  ) : (
                                    <div className="text-[9.5px] text-stone-400 mt-0.5 font-century">Siap Cetak</div>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {/* Showcase Box: Pratinjau Desain Terpilih & Tombol Lihat Contoh Hasil Cetak */}
                        {currentVariant && (
                          <div className="mt-2.5 p-3 bg-white rounded-xl border border-[#D5E2D3] flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
                            <div className="flex items-center gap-3 w-full sm:w-auto">
                              {currentVariant.previewImage ? (
                                <div
                                  onClick={() => setActiveGridPreviewItem({
                                    ...currentVariant,
                                    seriesTitle: currentSeries.categoryLabel || currentSeries.title,
                                    formatBadge: currentSeries.formatBadge
                                  })}
                                  className="w-12 h-16 bg-[#F4EFEA] rounded-lg overflow-hidden border border-stone-200 shrink-0 cursor-pointer hover:opacity-90 transition-opacity flex items-center justify-center relative group"
                                  title="Klik untuk memperbesar contoh cetak"
                                >
                                  <img
                                    src={currentVariant.previewImage}
                                    alt={currentVariant.code}
                                    className="w-full h-full object-contain p-0.5"
                                  />
                                  <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                    <ZoomIn className="w-4 h-4 text-white" />
                                  </div>
                                </div>
                              ) : null}
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[10px] font-bold bg-[#EBF2EA] text-[#2D452B] px-2 py-0.5 rounded-md font-serif border border-[#CDE0CB]">
                                    Terpilih: {currentVariant.code}
                                  </span>
                                  {currentVariant.title && (
                                    <span className="text-[10px] text-stone-600 font-century">
                                      ({currentVariant.title})
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-stone-500 mt-1 font-century">
                                  Format {currentSeries.formatBadge || currentSeries.categoryLabel}. Foto asli dicetak tajam & rapi.
                                </p>
                              </div>
                            </div>

                            {currentVariant.previewImage && (
                              <button
                                type="button"
                                onClick={() => setActiveGridPreviewItem({
                                  ...currentVariant,
                                  seriesTitle: currentSeries.categoryLabel || currentSeries.title,
                                  formatBadge: currentSeries.formatBadge
                                })}
                                className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#EBF2EA] border border-[#5C725A] text-[#2D452B] font-serif font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs transition-all active:scale-95 shrink-0"
                              >
                                <ZoomIn className="w-4 h-4 text-[#5C725A]" />
                                <span>Lihat Contoh Hasil Cetak (Besar)</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 5. Konfirmasi Cetak Gratis Sesuai Grid Terpilih */}
                {isSelfStudio && hasFreePrint && (
                  <div className="space-y-3 bg-white border border-[#E8DDD6] rounded-2xl p-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider">
                        5. PILIHAN CETAK GRATIS:
                      </label>
                      <span className="text-[10px] bg-[#EBF2EA] text-[#3D6345] font-bold px-2 py-0.5 rounded-full border border-[#CDE0CB]">
                        Free 1 Lembar Cetak
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="booking-free-print-size" className="text-[11px] font-bold text-stone-600 block mb-1">Ukuran Cetak Gratis:</label>
                        <select
                          id="booking-free-print-size"
                          value={ukuranCetak}
                          onChange={(e) => {
                            const val = e.target.value as keyof typeof PRINT_OPTIONS;
                            setUkuranCetak(val);
                          }}
                          className="w-full min-h-[44px] p-3 rounded-xl border border-[#E8DDD6] text-xs font-semibold text-[#3A3A3A] bg-white transition-colors"
                        >
                          <option value="">Pilih ukuran cetak</option>
                          {(Object.keys(PRINT_OPTIONS) as Array<keyof typeof PRINT_OPTIONS>).map(size => (
                            <option key={size} value={size}>
                              {size} {size === '4R' ? '(Format Grid 3 Photo Strip / Grid 6)' : '(Format Grid 1 Polaroid / Grid 4 Quad)'}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold text-stone-600 block mb-1">Layout Grid Terpilih:</span>
                        <div className="min-h-[44px] p-2.5 px-3 rounded-xl border border-[#CDE0CB] bg-[#F2F7F1] flex items-center justify-between text-xs text-[#2D452B] font-semibold">
                          <span className="truncate">
                            {currentVariant ? `${currentVariant.code}: ${currentVariant.title}` : currentSeries.categoryLabel}
                          </span>
                          <span className="text-[10px] font-bold bg-[#3D6345] text-white px-2 py-0.5 rounded-full ml-1 shrink-0">
                            {ukuranCetak || ((selectedGridSeriesId === 'grid-3' || selectedGridSeriesId === 'grid-6') ? '4R' : '3R')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 2: ADD-ONS TAMBAHAN & KODE PROMO */}
            {step === 2 && (() => {
              const packageCatInfo = getPackageCategoryInfo(currentPackage);
              const isSelf = packageCatInfo.key === 'self-studio' || isSelfStudio;

              // 1. ADD-ON DIUTAMAKAN: Prioritaskan specificAddOnIds (jika dikonfigurasi di paket/dashboard), atau fallback ke kategori resmi
              const customSpecificIds: string[] | null =
                (Array.isArray(currentPackage?.specificAddOnIds) && currentPackage.specificAddOnIds.length > 0)
                  ? currentPackage.specificAddOnIds
                  : ((currentPackage as any)?.rawConfig?.specificAddOnIds && Array.isArray((currentPackage as any).rawConfig.specificAddOnIds) && (currentPackage as any).rawConfig.specificAddOnIds.length > 0)
                    ? (currentPackage as any).rawConfig.specificAddOnIds
                    : null;

              let priorityAddOns: typeof activeAddOnsList = [];

              if (customSpecificIds && customSpecificIds.length > 0) {
                priorityAddOns = customSpecificIds
                  .map(id => activeAddOnsList.find(a => a.id === id))
                  .filter((a): a is typeof activeAddOnsList[0] => {
                    if (!a) return false;
                    if (a.applicableBranches && a.applicableBranches.length > 0 && !a.applicableBranches.includes('all')) {
                      if (!a.applicableBranches.includes(selectedBranch)) return false;
                    }
                    return true;
                  });
              } else {
                priorityAddOns = activeAddOnsList.filter(addOn => {
                  if (addOn.applicableBranches && addOn.applicableBranches.length > 0 && !addOn.applicableBranches.includes('all')) {
                    if (!addOn.applicableBranches.includes(selectedBranch)) return false;
                  }
                  if (!addOn.applicableCategories || addOn.applicableCategories.length === 0) return false;
                  return addOn.applicableCategories.includes(packageCatInfo.key);
                });
              }

              const priorityIds = new Set(priorityAddOns.map(a => a.id));

              // 2. ADD-ON LAINNYA: Add-ons global (Cetak Lab, Bingkai, File Google Drive, Flashdisk) & non-prioritas
              const otherAddOns = activeAddOnsList.filter(addOn => {
                if (priorityIds.has(addOn.id)) return false;
                if (addOn.id.startsWith('self-keep-drive')) return isSelf;
                if (addOn.id.startsWith('studio-keep-drive')) return !isSelf;
                if (addOn.applicableBranches && addOn.applicableBranches.length > 0 && !addOn.applicableBranches.includes('all')) {
                  if (!addOn.applicableBranches.includes(selectedBranch)) return false;
                }
                // Khusus Wedding & Prewedding / Event Dokumentasi: tampilkan hanya add-on global/cetak/frame/file/kategori terkait (sembunyikan add-on studio indoor seperti balon, tambah background, pass foto, sewa lighting)
                if (isWeddingPackage || isEventDocPackage) {
                  const cats = addOn.applicableCategories || [];
                  const targetKey = isWeddingPackage ? 'wedding' : 'event-dokumentasi';
                  const isRelevantCat = cats.includes(targetKey) || cats.includes('all');
                  const isMediaOrPrint = addOn.category === 'frame' || addOn.category === 'file';
                  if (!isRelevantCat && !isMediaOrPrint) return false;
                }
                // Jika paket self studio, jangan tampilkan add-on spesifik studio foto pro
                if (isSelf && !addOn.applicableCategories?.includes('self-studio') && !addOn.applicableCategories?.includes('all')) return false;
                // Jika paket studio pro, jangan tampilkan add-on spesifik bilik self studio
                if (!isSelf && addOn.applicableCategories?.includes('self-studio') && !addOn.applicableCategories?.includes('all')) return false;
                return true;
              });

              // Filter untuk Add-On Lainnya berdasarkan tab
              const filteredOtherAddOns = otherAddOns.filter(addOn => {
                if (otherAddOnFilter === 'all') return true;
                const nameLower = (addOn.name || '').toLowerCase();
                const idLower = (addOn.id || '').toLowerCase();
                const catLower = (addOn.category || '').toLowerCase();

                if (otherAddOnFilter === 'print') {
                  return (nameLower.includes('cetak') || idLower.includes('print')) && !nameLower.includes('paket') && !idLower.includes('bundle');
                }
                if (otherAddOnFilter === 'frame') {
                  return (nameLower.includes('bingkai') || idLower.includes('frame')) && !nameLower.includes('paket') && !idLower.includes('bundle');
                }
                if (otherAddOnFilter === 'bundle') {
                  return nameLower.includes('paket') || idLower.includes('bundle');
                }
                if (otherAddOnFilter === 'file') {
                  return catLower === 'file' || nameLower.includes('drive') || nameLower.includes('flashdisk') || idLower.includes('drive') || idLower.includes('flashdisk');
                }
                return true;
              });

              const totalPrioritySelected = priorityAddOns.reduce((total, addOn) => total + (selectedAddOns[addOn.id] || 0), 0);
              const totalOtherSelected = otherAddOns.reduce((total, addOn) => total + (selectedAddOns[addOn.id] || 0), 0);
              const totalAddOnsSelected = totalPrioritySelected + totalOtherSelected;

              return (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                      <h4 className="font-serif font-bold text-[#3A3A3A] text-sm sm:text-base uppercase tracking-wide">
                        PILIH LAYANAN TAMBAHAN (ADD-ONS):
                      </h4>
                      <span className="text-[10.5px] bg-white text-stone-800 font-bold px-3 py-1 rounded-full border border-[#E8DDD6] shadow-2xs">
                        {totalAddOnsSelected} Item Terpilih
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mb-3">
                      Daftar add-ons resmi diutamakan untuk <strong className="text-stone-800 font-bold">{packageCatInfo.label}</strong>, dengan opsi tambahan cetak lab, bingkai, dan penyimpanan.
                    </p>

                    {/* Header Info Paket Terpilih */}
                    <div className="bg-white border border-[#E8DDD6] rounded-2xl p-4 flex items-center justify-between gap-2.5 mb-3 shadow-sm">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#FDFBF7] border border-[#E8DDD6] text-[#6E856C] flex items-center justify-center shrink-0 shadow-2xs">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[9.5px] font-serif font-bold text-stone-500 uppercase tracking-widest">
                            KATEGORI PAKET TERPILIH:
                          </div>
                          <div className="text-xs sm:text-sm font-serif font-bold text-[#3A3A3A] truncate">
                            {currentPackage.name}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-serif font-bold uppercase bg-[#3A3A3A] text-white px-3 py-1 rounded-full shrink-0 shadow-2xs">
                        {packageCatInfo.badge}
                      </span>
                    </div>

                    {/* Catatan Khusus Kategori */}
                    {packageCatInfo.note && (
                      <div className="bg-[#F2E9E4] border border-[#DFCFC5] rounded-2xl p-3.5 text-stone-800 text-xs font-sans mb-3.5 flex items-start gap-2 shadow-2xs">
                        <span className="font-bold text-sm shrink-0">ℹ️</span>
                        <span className="leading-relaxed">{packageCatInfo.note}</span>
                      </div>
                    )}

                    {/* SEKSI 1: ADD-ONS DIUTAMAKAN SESUAI PAKET */}
                    <div className="bg-stone-50/70 border border-[#E8DDD6] rounded-2xl p-3.5 sm:p-4 mb-4 shadow-2xs">
                      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#6E856C] text-white text-[11px] font-bold shadow-2xs">
                            ⭐
                          </span>
                          <div>
                            <h5 className="font-serif font-bold text-xs sm:text-sm text-[#3A3A3A] uppercase tracking-wide">
                              ADD-ON KHUSUS {packageCatInfo.label.toUpperCase()} (DIUTAMAKAN):
                            </h5>
                            <span className="text-[11px] text-stone-500">
                              Pilihan add-on resmi paling sesuai untuk sesi {packageCatInfo.label}
                            </span>
                          </div>
                        </div>
                        {totalPrioritySelected > 0 && (
                          <span className="text-[10px] font-bold bg-[#6E856C] text-white px-2.5 py-0.5 rounded-full shadow-2xs">
                            {totalPrioritySelected} dipilih
                          </span>
                        )}
                      </div>

                      {priorityAddOns.length === 0 ? (
                        <div className="p-4 bg-white border border-dashed border-[#E8DDD6] rounded-xl text-center">
                          <p className="text-xs text-stone-500 font-medium">Paket ini sudah include seluruh fasilitas utama.</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {priorityAddOns.map(addOn => {
                            const qty = selectedAddOns[addOn.id] || 0;
                            return (
                              <div
                                key={addOn.id}
                                className={`flex items-center justify-between gap-2.5 rounded-xl border p-3 transition-all ${qty > 0
                                  ? 'border-[#6E856C] bg-white ring-1 ring-[#6E856C] shadow-xs'
                                  : 'border-[#E8DDD6] bg-white hover:border-stone-400'
                                  }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <span className="block font-serif text-xs font-bold text-[#3A3A3A] sm:text-sm">{addOn.name}</span>
                                  {addOn.description && (
                                    <span className="mt-0.5 block text-[10.5px] leading-snug text-stone-500 line-clamp-1">
                                      {addOn.description}
                                    </span>
                                  )}
                                  <span className="mt-1 block text-xs font-bold text-[#5C725A]">
                                    Rp {addOn.price.toLocaleString('id-ID')}
                                    <span className="font-normal text-stone-400 text-[10.5px]"> / {addOn.unit}</span>
                                  </span>
                                </div>
                                <div className="flex shrink-0 items-center gap-1 rounded-lg border border-[#E8DDD6] bg-[#FDFBF7] p-1">
                                  <button
                                    type="button"
                                    onClick={() => handleAddOnQtyChange(addOn.id, -1)}
                                    disabled={qty === 0}
                                    aria-label={`Kurangi ${addOn.name}`}
                                    className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E8DDD6] bg-white text-stone-700 disabled:opacity-30 cursor-pointer active:scale-95"
                                  >
                                    <Minus className="h-3 w-3" />
                                  </button>
                                  <span className="w-5 text-center font-mono text-xs font-bold text-[#3A3A3A]">
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleAddOnQtyChange(addOn.id, 1)}
                                    aria-label={`Tambah ${addOn.name}`}
                                    className="flex h-7 w-7 items-center justify-center rounded-md bg-[#3A3A3A] text-white hover:bg-[#2A2A2A] cursor-pointer active:scale-95"
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* SEKSI 2: ADD-ONS LAINNYA (CETAK LAB, BINGKAI, FILE & PENYIMPANAN) */}
                    <div className="border border-[#E8DDD6] rounded-2xl bg-white overflow-hidden shadow-2xs">
                      <button
                        type="button"
                        onClick={() => setIsOtherAddOnsExpanded(prev => !prev)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left bg-stone-50/70 hover:bg-stone-50 transition-colors border-b border-[#E8DDD6]/80 cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#3A3A3A] text-white text-[11px] font-bold shadow-2xs">
                            📦
                          </span>
                          <div>
                            <h5 className="font-serif font-bold text-xs sm:text-sm text-[#3A3A3A] uppercase tracking-wide">
                              ADD-ON LAINNYA (CETAK LAB, BINGKAI & PENYIMPANAN):
                            </h5>
                            <span className="text-[11px] text-stone-500">
                              Cetak lab premium, pigura bingkai minimalis, perpanjang Google Drive & flashdisk
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {totalOtherSelected > 0 && (
                            <span className="text-[10px] font-bold bg-[#3A3A3A] text-white px-2.5 py-0.5 rounded-full shadow-2xs">
                              {totalOtherSelected} dipilih
                            </span>
                          )}
                          <ChevronDown className={`w-4 h-4 text-stone-500 transition-transform ${isOtherAddOnsExpanded ? 'rotate-180' : ''}`} />
                        </div>
                      </button>

                      {isOtherAddOnsExpanded && (
                        <div className="p-3.5 sm:p-4 space-y-3">
                          {/* Sub-tab Filter Opsi Tambahan */}
                          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                            {[
                              { id: 'all', label: `Semua (${otherAddOns.length})` },
                              { id: 'print', label: 'Cetak Lab' },
                              { id: 'frame', label: 'Bingkai Saja' },
                              { id: 'bundle', label: 'Paket Cetak + Bingkai' },
                              { id: 'file', label: 'Drive & Flashdisk' }
                            ].map(tab => (
                              <button
                                key={tab.id}
                                type="button"
                                onClick={() => setOtherAddOnFilter(tab.id as any)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-century font-medium shrink-0 transition-all cursor-pointer ${otherAddOnFilter === tab.id
                                  ? 'bg-[#3A3A3A] text-white shadow-2xs'
                                  : 'bg-[#FDFBF7] border border-[#E8DDD6] text-stone-600 hover:bg-[#F2E9E4]'
                                  }`}
                              >
                                {tab.label}
                              </button>
                            ))}
                          </div>

                          {/* List Grid Item Add-On Lainnya */}
                          {filteredOtherAddOns.length === 0 ? (
                            <div className="p-4 bg-stone-50 border border-dashed border-[#E8DDD6] rounded-xl text-center">
                              <p className="text-xs text-stone-500 font-medium">Tidak ada item pada kategori filter ini.</p>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[360px] overflow-y-auto pr-1">
                              {filteredOtherAddOns.map(addOn => {
                                const qty = selectedAddOns[addOn.id] || 0;
                                return (
                                  <div
                                    key={addOn.id}
                                    className={`flex items-center justify-between gap-2.5 rounded-xl border p-3 transition-all ${qty > 0
                                      ? 'border-[#3A3A3A] bg-stone-50/80 ring-1 ring-[#3A3A3A] shadow-xs'
                                      : 'border-[#E8DDD6] bg-[#FDFBF7] hover:border-stone-400'
                                      }`}
                                  >
                                    <div className="min-w-0 flex-1">
                                      <span className="block font-serif text-xs font-bold text-[#3A3A3A]">{addOn.name}</span>
                                      {addOn.description && (
                                        <span className="mt-0.5 block text-[10.5px] leading-snug text-stone-500 line-clamp-1">
                                          {addOn.description}
                                        </span>
                                      )}
                                      <span className="mt-1 block text-xs font-bold text-[#5C725A]">
                                        Rp {addOn.price.toLocaleString('id-ID')}
                                        <span className="font-normal text-stone-400 text-[10.5px]"> / {addOn.unit}</span>
                                      </span>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1 rounded-lg border border-[#E8DDD6] bg-white p-1">
                                      <button
                                        type="button"
                                        onClick={() => handleAddOnQtyChange(addOn.id, -1)}
                                        disabled={qty === 0}
                                        aria-label={`Kurangi ${addOn.name}`}
                                        className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E8DDD6] bg-white text-stone-700 disabled:opacity-30 cursor-pointer active:scale-95"
                                      >
                                        <Minus className="h-3 w-3" />
                                      </button>
                                      <span className="w-5 text-center font-mono text-xs font-bold text-[#3A3A3A]">
                                        {qty}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleAddOnQtyChange(addOn.id, 1)}
                                        aria-label={`Tambah ${addOn.name}`}
                                        className="flex h-7 w-7 items-center justify-center rounded-md bg-[#3A3A3A] text-white hover:bg-[#2A2A2A] cursor-pointer active:scale-95"
                                      >
                                        <Plus className="h-3 w-3" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Promo Voucher Section */}
                  <div className="pt-2 border-t border-[#E8DDD6] space-y-2">
                    <label className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider flex items-center justify-between gap-1.5">
                      <span className="flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-[#6E856C]" />
                        GUNAKAN KODE PROMO DISKON:
                      </span>
                      {appliedPromo && (
                        <span className="text-[10px] font-serif font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 px-2 py-0.5 rounded-full shadow-2xs">
                          Hemat Rp {discountValue.toLocaleString('id-ID')}
                        </span>
                      )}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Masukkan kode promo"
                        value={promoCodeInput}
                        onChange={(e) => {
                          setPromoCodeInput(e.target.value.toUpperCase());
                          if (promoError) setPromoError('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyPromo();
                          }
                        }}
                        className="flex-1 min-h-[44px] p-3 rounded-xl border border-[#E8DDD6] text-xs font-mono font-bold uppercase bg-white placeholder:normal-case placeholder:font-sans placeholder:font-normal placeholder:text-stone-500"
                      />
                      {appliedPromo ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedPromo(null);
                            setPromoCodeInput('');
                            setPromoError('');
                          }}
                          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-serif font-bold text-xs uppercase tracking-wider border border-rose-200 cursor-pointer active:scale-95 shadow-xs"
                        >
                          Hapus
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleApplyPromo}
                          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#3A3A3A] hover:bg-[#2A2A2A] text-white font-serif font-bold text-xs uppercase tracking-wider border border-[#3A3A3A] cursor-pointer active:scale-95 shadow-xs"
                        >
                          Gunakan
                        </button>
                      )}
                    </div>
                    {promoError && <p className="text-xs text-rose-600 font-medium">{promoError}</p>}
                    {appliedPromo && (
                      <p className="text-xs text-emerald-700 font-bold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        Kode Promo '{appliedPromo.code}' berhasil terpasang! (Potongan{' '}
                        {appliedPromo.discountPercent ? `${appliedPromo.discountPercent}%` : `Rp ${appliedPromo.discountAmount?.toLocaleString('id-ID')}`})
                      </p>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* STEP 3: DATA PEMESAN, PEMBAYARAN QRIS & BUKTI TRANSFER */}
            {step === 3 && (
              <div className="space-y-5">

                {/* Ringkasan Jadwal & Cabang Terpilih */}
                <div className="bg-white border border-[#E8DDD6] rounded-2xl p-4 flex items-center justify-between gap-3 shadow-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#FDFBF7] border border-[#E8DDD6] text-[#6E856C] flex items-center justify-center shrink-0 shadow-2xs">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[9.5px] font-serif font-bold text-stone-500 uppercase tracking-widest">
                        JADWAL & LOKASI FOTO:
                      </div>
                      <div className="text-xs sm:text-sm font-serif font-bold text-[#3A3A3A] truncate">
                        {bookingDate} • Jam {formattedSessionTime} WIB ({sessionDurationMinutes} Menit)
                      </div>
                      <div className="text-[11px] text-stone-600 font-medium">
                        {currentBranchInfo.name} ({isSelfStudio ? 'Bilik Self Studio' : 'Studio Foto Pro'})
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-1.5 rounded-full bg-[#F2E9E4] hover:bg-white text-stone-800 font-serif font-bold text-[11px] uppercase tracking-wider border border-[#E8DDD6] hover:border-[#3A3A3A] shrink-0 transition-colors cursor-pointer shadow-2xs"
                  >
                    Ubah
                  </button>
                </div>

                {/* Honeypot anti-bot field (aman dari false-positive Chrome Autofill) */}
                <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', overflow: 'hidden' }}>
                  <input
                    id="hamasapict_internal_fax_token"
                    type="text"
                    name="alv_internal_fax_token_9x"
                    tabIndex={-1}
                    autoComplete="new-password"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    value={honeypotWebsite}
                    onChange={(e) => {
                      // Abaikan perubahan otomatis autofill browser; catat hanya jika bot mengisi nilai non-autofill
                      if ((e.nativeEvent as any)?.inputType === 'insertReplacementText') return;
                      setHoneypotWebsite(e.target.value);
                    }}
                  />
                </div>

                {/* Data Pemesan: Nama & WhatsApp */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="booking-customer-name" className="block text-xs font-serif font-bold text-[#3A3A3A] uppercase mb-1.5 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#465B45]" aria-hidden="true" />
                      Nama Pemesan:
                    </label>
                    <input
                      id="booking-customer-name"
                      type="text"
                      placeholder="Contoh: Anisa Putri"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full min-h-[44px] p-3 rounded-xl border border-[#E8DDD6] text-xs text-[#3A3A3A] bg-white"
                    />
                  </div>

                  <div>
                    <label htmlFor="booking-customer-phone" className="block text-xs font-serif font-bold text-[#3A3A3A] uppercase mb-1.5 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#465B45]" aria-hidden="true" />
                      No. WhatsApp Aktif:
                    </label>
                    <input
                      id="booking-customer-phone"
                      type="tel"
                      placeholder="Contoh: 081234567890"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full min-h-[44px] p-3 rounded-xl border border-[#E8DDD6] text-xs text-[#3A3A3A] bg-white"
                    />
                  </div>
                </div>

                {/* Slot Nama Universitas (Hanya muncul jika klien membooking paket graduation: indoor & outdoor) */}
                {isGraduationPackage && (
                  <div className="pt-0.5 animate-fade-in">
                    <label htmlFor="booking-university-name" className="block text-xs font-serif font-bold text-[#3A3A3A] uppercase mb-1.5 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-[#465B45]" aria-hidden="true" />
                        NAMA UNIVERSITAS / KAMPUS:
                      </span>
                      <span className="text-[11px] text-[#465B45] font-serif font-bold tracking-wide">
                        Paket Graduation
                      </span>
                    </label>
                    <input
                      id="booking-university-name"
                      type="text"
                      placeholder="Contoh: Universitas Brawijaya (UB) / UM / UMM / Polinema / UIN"
                      value={universityName}
                      onChange={(e) => setUniversityName(e.target.value)}
                      className="w-full min-h-[44px] p-3 rounded-xl border border-[#E8DDD6] text-xs text-[#3A3A3A] bg-white shadow-2xs"
                    />
                  </div>
                )}

                {/* Izin Upload Foto ke Instagram & Username Akun Medsos */}
                <div className="pt-2 border-t border-[#E8DDD6] space-y-3">
                  {/* 1. Izin Publikasi Instagram */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Instagram className="w-3.5 h-3.5 text-[#465B45]" aria-hidden="true" />
                        IZIN PUBLIKASI FOTO KE INSTAGRAM STUDIO: <span className="text-rose-600">*</span>
                      </span>
                      <span className="text-[11px] font-sans text-stone-600 font-normal">
                        Wajib pilih salah satu
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setAllowSocialUpload(true)}
                        className={`min-h-[50px] p-3 rounded-xl border text-left font-sans transition-colors cursor-pointer flex items-center gap-3 ${allowSocialUpload
                          ? 'border-[#3A3A3A] bg-white ring-1 ring-[#3A3A3A] shadow-sm'
                          : 'border-[#E8DDD6] bg-white text-stone-700 hover:bg-[#FDFBF7] shadow-2xs'
                          }`}
                      >
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${allowSocialUpload ? 'bg-[#3A3A3A] text-white shadow-2xs' : 'border border-stone-300 text-transparent'
                          }`}>
                          ✓
                        </div>
                        <div className="min-w-0">
                          <div className="font-serif font-bold text-xs text-[#3A3A3A]">Boleh Di-upload</div>
                          <div className="text-[11px] text-stone-600 truncate">Bersedia diposting di feeds / story studio</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAllowSocialUpload(false)}
                        className={`min-h-[50px] p-3 rounded-xl border text-left font-sans transition-colors cursor-pointer flex items-center gap-3 ${allowSocialUpload === false
                          ? 'border-[#3A3A3A] bg-white ring-1 ring-[#3A3A3A] shadow-sm'
                          : 'border-[#E8DDD6] bg-white text-stone-700 hover:bg-[#FDFBF7] shadow-2xs'
                          }`}
                      >
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${allowSocialUpload === false ? 'bg-[#3A3A3A] text-white shadow-2xs' : 'border border-stone-300 text-transparent'
                          }`}>
                          ✓
                        </div>
                        <div className="min-w-0">
                          <div className="font-serif font-bold text-xs text-[#3A3A3A]">Jangan Di-upload (Privat)</div>
                          <div className="text-[11px] text-stone-600 truncate">Foto privat hanya untuk arsip pribadi klien</div>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* 2. Slot Input Username Instagram */}
                  <div id="social-username-section" className="space-y-1.5 scroll-mt-6">
                    <label htmlFor="booking-social-username" className="block text-xs font-serif font-bold text-[#3A3A3A] uppercase flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <span className="text-[#465B45] font-mono font-bold text-sm">@</span>
                        USERNAME AKUN INSTAGRAM: {allowSocialUpload === true ? (
                          <span className="text-rose-600">*</span>
                        ) : (
                          <span className="text-stone-500 font-normal lowercase">(opsional jika privat)</span>
                        )}
                      </span>
                      <span className="text-[11px] text-stone-600 font-sans font-normal">
                        {allowSocialUpload === true ? '(Wajib diisi)' : '(Boleh dikosongkan jika privat)'}
                      </span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500 font-mono text-xs font-bold pointer-events-none">
                        @
                      </span>
                      <input
                        id="booking-social-username"
                        type="text"
                        placeholder="nama_akun_instagram_kamu"
                        value={socialUsername.replace(/^@/, '')}
                        onChange={(e) => setSocialUsername(e.target.value.replace(/^@/, ''))}
                        className="w-full min-h-[44px] pl-8 pr-3 py-2.5 rounded-xl border border-[#E8DDD6] text-xs text-[#3A3A3A] bg-white shadow-2xs"
                        required
                      />
                    </div>
                  </div>

                  {/* 3. Catatan Khusus (Opsional) */}
                  <div className="space-y-1.5 pt-1">
                    <label htmlFor="booking-notes" className="block text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wide">
                      CATATAN KHUSUS (OPSIONAL):
                    </label>
                    <input
                      id="booking-notes"
                      type="text"
                      placeholder={isWeddingPackage
                        ? 'Misal: Lokasi akad & resepsi berbeda / request jadwal Free Foto Studio / jam standby tim'
                        : isEventDocPackage
                          ? 'Misal: Jenis acara (Seminar / Home Birthday / Sunatan / Trip Bromo) / rundown acara / titik kumpul'
                          : 'Misal: Perayaan ulang tahun / minta disiapkan properti toga wisuda'}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full min-h-[44px] p-3 rounded-xl border border-[#E8DDD6] text-xs text-[#3A3A3A] bg-white shadow-2xs"
                    />
                  </div>

                  {/* 4. Kritik & Saran (Opsional) */}
                  <div className="space-y-1.5 pt-1">
                    <label htmlFor="booking-kritik-saran" className="block text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wide">
                      KRITIK &amp; SARAN (OPSIONAL):
                    </label>
                    <textarea
                      id="booking-kritik-saran"
                      rows={2}
                      placeholder="Sampaikan kritik, masukan, atau saran untuk pelayanan & website Hamasa.Pict..."
                      value={kritikSaran}
                      onChange={(e) => setKritikSaran(e.target.value)}
                      className="w-full min-h-[52px] p-3 rounded-xl border border-[#E8DDD6] text-xs text-[#3A3A3A] bg-white shadow-2xs resize-y"
                    />
                  </div>
                </div>

                {/* Slot Kode Promo & Voucher Diskon */}
                <div className="pt-2 border-t border-[#E8DDD6] space-y-2">
                  <label htmlFor="booking-promo-code" className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-[#465B45]" aria-hidden="true" />
                      KODE PROMO / VOUCHER DISKON:
                    </span>
                    {appliedPromo && (
                      <span className="text-[11px] font-serif font-bold text-emerald-900 bg-emerald-50 border border-emerald-300 px-2.5 py-0.5 rounded-full shadow-2xs">
                        Hemat Rp {discountValue.toLocaleString('id-ID')}
                      </span>
                    )}
                  </label>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input
                        id="booking-promo-code"
                        type="text"
                        placeholder="Masukkan kode promo"
                        value={promoCodeInput}
                        onChange={(e) => {
                          setPromoCodeInput(e.target.value.toUpperCase());
                          if (promoError) setPromoError('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyPromo();
                          }
                        }}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E8DDD6] text-xs font-mono font-bold uppercase text-[#3A3A3A] bg-white shadow-2xs placeholder:normal-case placeholder:font-sans placeholder:font-normal placeholder:text-stone-500"
                      />
                      {appliedPromo && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-emerald-800 flex items-center gap-1 pointer-events-none">
                          <Check className="w-3.5 h-3.5" />
                          Terpasang
                        </span>
                      )}
                    </div>

                    {appliedPromo ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedPromo(null);
                          setPromoCodeInput('');
                          setPromoError('');
                        }}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-serif font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0 shadow-2xs"
                      >
                        Hapus
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#3A3A3A] hover:bg-[#2A2A2A] text-white border border-[#3A3A3A] text-xs font-serif font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0 shadow-xs motion-press"
                      >
                        Gunakan
                      </button>
                    )}
                  </div>

                  {promoError && (
                    <p className="text-xs text-rose-700 font-sans font-medium flex items-center gap-1 animate-fade-in">
                      {promoError}
                    </p>
                  )}

                  {appliedPromo && (
                    <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-sans text-emerald-950 flex items-center justify-between shadow-2xs animate-fade-in">
                      <span className="flex items-center gap-1.5 font-medium">
                        <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        Kupon <strong className="font-mono">{appliedPromo.code}</strong> aktif: Potongan{' '}
                        <strong>
                          {appliedPromo.discountPercent ? `${appliedPromo.discountPercent}%` : `Rp ${appliedPromo.discountAmount?.toLocaleString('id-ID')}`}
                        </strong>
                      </span>
                      <span className="font-mono font-bold text-emerald-900">
                        -Rp {discountValue.toLocaleString('id-ID')}
                      </span>
                    </div>
                  )}
                </div>

                {/* OPSI PEMBAYARAN: BAYAR DP 50% vs BAYAR LUNAS */}
                {(isDpEnabled || isFullPaymentEnabled) && (
                <div className="pt-2 border-t border-[#E8DDD6] space-y-2">
                  <div className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-[#465B45]" aria-hidden="true" />
                    OPSI PEMBAYARAN BOOKING:
                  </div>
                  <div className={`grid grid-cols-1 ${isDpEnabled && isFullPaymentEnabled ? 'sm:grid-cols-2' : ''} gap-2 sm:gap-3 text-xs`}>
                    {/* Opsi 1: Bayar DP 50% */}
                    {isDpEnabled && (
                    <button
                      type="button"
                      onClick={() => setPaymentOption('dp')}
                      className={`min-h-[48px] sm:min-h-[52px] px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl border text-left font-sans transition-colors cursor-pointer flex items-center justify-between gap-2 ${paymentOption === 'dp'
                        ? 'border-[#3A3A3A] bg-white ring-2 ring-[#3A3A3A] shadow-sm'
                        : 'border-[#E8DDD6] bg-white hover:bg-[#FDFBF7] shadow-2xs'
                        }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-serif font-bold text-xs uppercase text-[#3A3A3A]">
                            Bayar DP 50%
                          </span>
                          <span className="text-[10px] font-mono font-bold bg-[#EBF2EA] text-[#465B45] px-2 py-0.5 rounded-full border border-[#A9BCA7]">
                            DP
                          </span>
                        </div>
                        <div className="text-xs font-mono font-bold text-[#465B45] mt-0.5">
                          Rp {dpAmount.toLocaleString('id-ID')}
                        </div>
                      </div>
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-xs font-bold transition-colors ${paymentOption === 'dp'
                        ? 'bg-[#3A3A3A] text-white shadow-2xs'
                        : 'border border-stone-300 text-transparent'
                        }`}>
                        ✓
                      </div>
                    </button>
                    )}

                    {/* Opsi 2: Bayar Lunas */}
                    {isFullPaymentEnabled && (
                    <button
                      type="button"
                      onClick={() => setPaymentOption('full')}
                      className={`min-h-[48px] sm:min-h-[52px] px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl border text-left font-sans transition-colors cursor-pointer flex items-center justify-between gap-2 ${paymentOption === 'full'
                        ? 'border-[#3A3A3A] bg-white ring-2 ring-[#3A3A3A] shadow-sm'
                        : 'border-[#E8DDD6] bg-white hover:bg-[#FDFBF7] shadow-2xs'
                        }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-serif font-bold text-xs uppercase text-[#3A3A3A]">
                            Bayar Lunas
                          </span>
                          <span className="text-[10px] font-mono font-bold bg-[#F2E9E4] text-stone-700 px-2 py-0.5 rounded-full border border-[#E8DDD6]">
                            100%
                          </span>
                        </div>
                        <div className="text-xs font-mono font-bold text-[#3A3A3A] mt-0.5">
                          Rp {grandTotal.toLocaleString('id-ID')}
                        </div>
                      </div>
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-xs font-bold transition-colors ${paymentOption === 'full'
                        ? 'bg-[#3A3A3A] text-white shadow-2xs'
                        : 'border border-stone-300 text-transparent'
                        }`}>
                        ✓
                      </div>
                    </button>
                    )}
                  </div>
                </div>
                )}

                {/* PILIH METODE PEMBAYARAN: QRIS vs TRANSFER BCA */}
                {(isQrisEnabled || isBcaEnabled) && (
                <div className="pt-2 border-t border-[#E8DDD6] space-y-2">
                  <div className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-[#465B45]" aria-hidden="true" />
                    PILIH METODE PEMBAYARAN:
                  </div>
                  <div className={`grid grid-cols-1 ${isQrisEnabled && isBcaEnabled ? 'sm:grid-cols-2' : ''} gap-3 text-xs`}>
                    {isQrisEnabled && (
                    <button
                      type="button"
                      disabled={!isQrisSelectable}
                      title={!isQrisSelectable ? qrisEligibility.reason : 'QRIS Dinamis: Nominal DP otomatis terisi saat scan'}
                      onClick={() => {
                        if (isQrisSelectable) setPaymentMethod('qris');
                      }}
                      className={`min-h-[56px] p-3.5 rounded-xl border text-left font-sans transition-colors flex items-center gap-3 ${!isQrisSelectable
                        ? 'border-stone-200 bg-stone-100/80 text-stone-500 opacity-60 cursor-not-allowed'
                        : paymentMethod === 'qris'
                          ? 'border-[#3A3A3A] bg-white ring-1 ring-[#3A3A3A] shadow-sm cursor-pointer'
                          : 'border-[#E8DDD6] bg-white text-stone-700 hover:bg-[#FDFBF7] shadow-2xs cursor-pointer'
                        }`}
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${!isQrisSelectable ? 'bg-stone-300 text-stone-500' : 'bg-[#3A3A3A] text-[#A9BCA7]'}`}>
                        <QrCode className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className={`font-serif font-bold text-xs uppercase flex items-center gap-1.5 flex-wrap ${!isQrisSelectable ? 'text-stone-500' : 'text-[#3A3A3A]'}`}>
                          <span>QRIS Dinamis</span>
                          <span className="text-[10px] font-mono bg-[#EBF2EA] text-[#465B45] px-1.5 py-0.5 rounded border border-[#A9BCA7]/60">Khusus DP ≤ 500K</span>
                          {qrisFeePercent > 0 ? (
                            <span className="text-[10px] font-mono font-bold bg-amber-50 text-amber-900 px-1.5 py-0.5 rounded border border-amber-300 shadow-2xs">+{qrisFeePercentLabel}% Biaya</span>
                          ) : (
                            <span className="text-[10px] font-mono font-bold bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded border border-emerald-200 shadow-2xs">Bebas Biaya</span>
                          )}
                        </div>
                        {!isQrisSelectable && (
                          <div className="text-[10px] font-sans text-rose-700 font-semibold mt-0.5 leading-snug">
                            {paymentOption !== 'dp' ? 'Tidak tersedia untuk Bayar Lunas' : `Melebihi batas maks. Rp ${qrisMaxAmount.toLocaleString('id-ID')}`}
                          </div>
                        )}
                      </div>
                    </button>
                    )}

                    {isBcaEnabled && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('bca')}
                      className={`min-h-[56px] p-3.5 rounded-xl border text-left font-sans transition-colors cursor-pointer flex items-center gap-3 ${paymentMethod === 'bca'
                        ? 'border-[#3A3A3A] bg-white ring-1 ring-[#3A3A3A] shadow-sm'
                        : 'border-[#E8DDD6] bg-white text-stone-700 hover:bg-[#FDFBF7] shadow-2xs'
                        }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-[#005EAA] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
                        BCA
                      </div>
                      <div className="min-w-0">
                        <div className="font-serif font-bold text-xs uppercase text-[#3A3A3A] flex items-center gap-1.5">
                          <span>Transfer Bank BCA</span>
                          <span className="text-[10px] font-mono bg-[#E8EEF5] text-[#005EAA] px-1.5 py-0.5 rounded border border-[#B8D1EA]">No. Rekening</span>
                        </div>
                      </div>
                    </button>
                    )}
                  </div>
                  {isQrisEnabled && !isQrisSelectable && qrisEligibility.reason && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-sans text-amber-950 flex items-start gap-2">
                      <span>{qrisEligibility.reason}</span>
                    </div>
                  )}
                </div>
                )}

                {/* RINCIAN RESERVASI & ESTIMASI BIAYA (Ditempatkan di bawah Opsi & Metode Pembayaran) */}
                <div className="bg-[#2A2A2A] text-white p-4 sm:p-5 rounded-2xl border border-[#3A3A3A] space-y-3 shadow-md">
                  <div className="flex justify-between items-center text-xs text-stone-300 border-b border-[#3A3A3A] pb-2">
                    <span className="font-serif uppercase tracking-wider text-stone-400">RINCIAN RESERVASI:</span>
                    <span className="text-[#A9BCA7] font-serif font-bold uppercase">{currentPackage.name}</span>
                  </div>

                  <div className="space-y-1.5 text-xs font-sans">
                    <div className="flex justify-between text-stone-300">
                      <span>Harga Paket Utama</span>
                      <span>Rp {packagePrice.toLocaleString('id-ID')}</span>
                    </div>

                    {isPassFoto && (
                      <>
                        <div className="flex justify-between text-stone-300">
                          <span>Warna Background Cetak</span>
                          <span className="text-[#A9BCA7] font-serif font-bold">{passFotoColor || '-'}</span>
                        </div>
                        <div className="flex justify-between text-stone-300">
                          <span>Ukuran Cetak Pass Foto</span>
                          <span className="text-[#A9BCA7] font-serif font-bold">{passFotoPrintSize}</span>
                        </div>
                        <div className="flex justify-between text-stone-300">
                          <span>Jenis Kertas Cetak</span>
                          <span className="text-[#A9BCA7] font-serif font-bold">{passFotoPaperType}</span>
                        </div>
                      </>
                    )}

                    {addOnsTotalPrice > 0 && (
                      <>
                        <div className="flex justify-between text-stone-300">
                          <span>Total Add-ons Tambahan</span>
                          <span>+ Rp {addOnsTotalPrice.toLocaleString('id-ID')}</span>
                        </div>
                        <div className="rounded-xl border border-[#5A5A5A] bg-[#333333] p-3 space-y-1.5">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#A9BCA7]">Detail Add-ons Dipilih</div>
                          {selectedAddOnDetails.map(addOn => (
                            <div key={addOn.id} className="flex justify-between gap-3 text-[11px] text-stone-300">
                              <span className="min-w-0">{addOn.name} × {addOn.quantity} <span className="text-stone-500">(Rp {addOn.price.toLocaleString('id-ID')}/{addOn.unit})</span></span>
                              <span className="shrink-0 text-stone-200">Rp {addOn.subtotal.toLocaleString('id-ID')}</span>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {muaCartTotal > 0 && (
                      <>
                        <div className="flex justify-between text-stone-300">
                          <span>Total Layanan MUA</span>
                          <span>+ Rp {muaCartTotal.toLocaleString('id-ID')}</span>
                        </div>
                        <div className="rounded-xl border border-[#5A5A5A] bg-[#333333] p-3 space-y-1.5">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#A9BCA7]">Detail MUA Dipilih</div>
                          {muaCartDetails.map(item => (
                            <div key={`${item.vendorName}-${item.serviceName}`} className="flex justify-between gap-3 text-[11px] text-stone-300">
                              <span className="min-w-0">{item.vendorName} • {item.serviceName} × {item.quantity}</span>
                              <span className="shrink-0 text-stone-200">Rp {item.subtotal.toLocaleString('id-ID')}</span>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {overtimeFee > 0 && (
                      <div className="flex justify-between text-amber-300 font-medium">
                        <span>{currentSlotChargeInfo.shiftName || `Biaya Tambahan Jam (${timeSlot} WIB)`}</span>
                        <span>+ Rp {overtimeFee.toLocaleString('id-ID')}</span>
                      </div>
                    )}

                    {discountValue > 0 && (
                      <div className="flex justify-between text-emerald-400 font-bold">
                        <span>Diskon Promo ({appliedPromo?.code})</span>
                        <span>- Rp {discountValue.toLocaleString('id-ID')}</span>
                      </div>
                    )}

                    {paymentMethod === 'qris' && qrisFee > 0 && (
                      <div className="flex justify-between text-amber-300 font-medium">
                        <span>Biaya Layanan QRIS ({qrisFeePercentLabel}%)</span>
                        <span>+ Rp {qrisFee.toLocaleString('id-ID')}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-base font-serif font-bold text-white pt-2.5 border-t border-[#3A3A3A]">
                      <span className="uppercase tracking-wider">TOTAL ESTIMASI BIAYA</span>
                      <span className="text-[#A9BCA7]">Rp {grandTotal.toLocaleString('id-ID')}</span>
                    </div>

                    {paymentOption === 'dp' ? (
                      <div className="mt-2.5 p-3 rounded-xl bg-[#1E241E] border border-[#A9BCA7]/40 flex justify-between items-center shadow-inner">
                        <span className="text-xs sm:text-sm font-serif font-bold uppercase tracking-wider text-stone-200">
                          Minimum Transfer DP 50%:
                        </span>
                        <span className="text-base sm:text-lg font-mono font-black text-[#A9BCA7]">
                          Rp {dpAmount.toLocaleString('id-ID')}
                        </span>
                      </div>
                    ) : (
                      <div className="mt-2.5 p-3 rounded-xl bg-[#1E241E] border border-[#A9BCA7]/40 flex justify-between items-center shadow-inner">
                        <span className="text-xs sm:text-sm font-serif font-bold uppercase tracking-wider text-stone-200">
                          Nominal Transfer Lunas:
                        </span>
                        <span className="text-base sm:text-lg font-mono font-black text-[#A9BCA7]">
                          Rp {grandTotal.toLocaleString('id-ID')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* PAYMENT BOX DETAIL: QRIS vs TRANSFER BANK BCA */}
                <div className="pt-2 border-t border-[#E8DDD6] space-y-3">
                  {paymentMethod === 'qris' ? (
                    /* 1. TAMPILAN QRIS */
                    <div className="bg-[#FDFBF7] border border-[#E8DDD6] rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-sm">
                      <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#E8DDD6] pb-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-[#3A3A3A] text-[#A9BCA7] flex items-center justify-center text-xs shrink-0 shadow-xs">
                            <QrCode className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="font-serif font-bold text-xs sm:text-sm text-[#3A3A3A] uppercase tracking-wide">
                              Scan QRIS Dinamis Hamasa.Pict
                            </h4>
                            <p className="text-[10.5px] text-stone-500 font-sans">
                              Nominal DP otomatis terisi saat di-scan • BCA, Mandiri, BRI, BNI, GoPay, OVO, Dana, ShopeePay
                            </p>
                          </div>
                        </div>
                        <span className="text-[9.5px] font-mono font-bold uppercase tracking-wider bg-[#EBF2EA] text-[#6E856C] border border-[#A9BCA7] px-2.5 py-0.5 rounded-full shadow-2xs">
                          QRIS Dinamis • DP ≤ 500K
                        </span>
                      </div>

                      {/* QRIS Display & Download Button */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center pt-1">
                        <div className="sm:col-span-5 flex flex-col items-center">
                          <div className="w-full max-w-[230px] bg-white p-2.5 rounded-2xl border border-[#3A3A3A] shadow-sm flex flex-col items-center">
                            {isGeneratingDynamicQris && !dynamicQrisDataUrl ? (
                              <div className="w-full aspect-[3/4] flex items-center justify-center text-xs text-stone-500 font-sans">
                                Membuat QRIS Dinamis...
                              </div>
                            ) : (
                              <img
                                src={dynamicQrisDataUrl || paymentConfig.qrisImageUrl || '/images/qris-alviero.png'}
                                alt={`QRIS Dinamis Hamasa.Pict Rp ${dpAmount.toLocaleString('id-ID')}`}
                                className="w-full h-auto object-contain rounded-lg"
                              />
                            )}
                          </div>
                          <a
                            href={dynamicQrisDataUrl || paymentConfig.qrisImageUrl || '/images/qris-alviero.png'}
                            download={`QRIS-Dinamis-HamasaPict-DP-Rp${dpAmount}.png`}
                            className="mt-2.5 w-full max-w-[230px] py-2 px-3 rounded-xl bg-[#3A3A3A] hover:bg-[#2A2A2A] text-white font-serif text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95"
                          >
                            <Download className="w-3.5 h-3.5 text-[#A9BCA7]" />
                            <span>Unduh QRIS Dinamis 📥</span>
                          </a>
                        </div>

                        <div className="sm:col-span-7 space-y-2 text-xs font-sans text-stone-700 leading-relaxed">
                          <p className="font-bold text-[#3A3A3A] uppercase tracking-wide text-[11px] font-serif">
                            Petunjuk Pembayaran QRIS Dinamis:
                          </p>
                          <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-stone-600">
                            <li>Klik tombol <strong>"Unduh QRIS Dinamis 📥"</strong> di atas atau langsung scan dari layar ini.</li>
                            <li>Buka aplikasi <strong>M-Banking (BCA, Mandiri, BRImo, dll)</strong> atau <strong>E-Wallet (GoPay, OVO, Dana, ShopeePay)</strong>.</li>
                            <li>Pilih menu <strong>QRIS ➔ Scan / Ambil dari Galeri</strong>.</li>
                            <li>Nominal DP <strong className="text-[#3A3A3A] font-mono">Rp {dpAmount.toLocaleString('id-ID')}</strong> akan <strong>otomatis terisi</strong> (tidak perlu ketik manual).</li>
                            <li>Simpan screenshot bukti transfer dan <strong>unggah pada form di bawah</strong> untuk konfirmasi admin &amp; mengaktifkan tombol kirim.</li>
                          </ol>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* 2. TAMPILAN TRANSFER BANK BCA */
                    <div className="bg-[#FDFBF7] border border-[#E8DDD6] rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-sm">
                      <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#E8DDD6] pb-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-[#005EAA] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
                            BCA
                          </div>
                          <div>
                            <h4 className="font-serif font-bold text-xs sm:text-sm text-[#3A3A3A] uppercase tracking-wide">
                              Transfer Rekening Bank BCA
                            </h4>
                            <p className="text-[10.5px] text-stone-500 font-sans">
                              Mendukung BCA Mobile, myBCA, KlikBCA, dan ATM BCA
                            </p>
                          </div>
                        </div>
                        <span className="text-[9.5px] font-mono font-bold uppercase tracking-wider bg-[#E8EEF5] text-[#005EAA] border border-[#B8D1EA] px-2.5 py-0.5 rounded-full shadow-2xs">
                          Bank Transfer
                        </span>
                      </div>

                      {/* Nomor Rekening Box dengan One-Click Copy */}
                      <div className="bg-white border-2 border-[#005EAA]/40 rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                        <div>
                          <span className="text-[10px] font-serif font-bold uppercase tracking-wider text-stone-500 block">
                            Nomor Rekening {paymentConfig.bcaBankName || 'Bank BCA'}:
                          </span>
                          <div className="flex items-center gap-2.5 mt-1">
                            <span className="text-xl sm:text-2xl font-mono font-black text-[#3A3A3A] tracking-wider selection:bg-blue-100">
                              {paymentConfig.bcaAccountNumber || '0113324021'}
                            </span>
                            <span className="text-[10px] font-sans font-bold text-white bg-[#005EAA] px-2 py-0.5 rounded shadow-2xs">
                              BCA
                            </span>
                          </div>
                          <div className="mt-1">
                            <span className="text-xs font-bold text-stone-800 block">
                              A.n {paymentConfig.bcaAccountName || 'Muhammad Azzam Fakhri'}
                            </span>
                            <span className="text-[10.5px] text-stone-500 block mt-0.5">
                              Rekening Resmi Hamasa.Pict
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap shrink-0">
                          <button
                            type="button"
                            onClick={handleCopyNominal}
                            className="px-3.5 py-2.5 rounded-xl bg-[#F2E9E4] hover:bg-[#E8DDD6] text-stone-800 text-xs font-serif font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 border border-[#E8DDD6] shadow-2xs"
                          >
                            {copiedNominal ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4 text-stone-600" />}
                            <span>{copiedNominal ? 'Nominal Tersalin!' : `Salin Nominal (Rp ${(paymentOption === 'dp' ? dpAmount : grandTotal).toLocaleString('id-ID')})`}</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleCopyAccount}
                            className="px-4 py-2.5 rounded-xl bg-[#005EAA] hover:bg-[#004b88] text-white text-xs font-serif font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0 shadow-xs"
                          >
                            {copiedAccount ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
                            <span>{copiedAccount ? 'No. Rek Tersalin!' : 'Salin No. Rekening'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* UPLOAD BUKTI PEMBAYARAN (WAJIB) */}
                <div id="payment-proof-section" className="pt-2 border-t border-[#E8DDD6] space-y-2 scroll-mt-6">
                  <label className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-[#6E856C]" />
                      UNGGAH BUKTI TRANSFER ({paymentMethod === 'bca' ? 'BCA' : 'QRIS'}): <span className="text-rose-600">*</span>
                    </span>
                    {isCompressingProof ? (
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-300 px-2.5 py-0.5 rounded-full shadow-2xs">
                        ⏳ Memproses foto...
                      </span>
                    ) : paymentProofImage ? (
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 px-2.5 py-0.5 rounded-full shadow-2xs">
                        ✅ Bukti Terlampir
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full shadow-2xs">
                        Wajib Diunggah
                      </span>
                    )}
                  </label>

                  {!paymentProofImage ? (
                    <label className="block border-2 border-dashed border-[#A9BCA7] bg-[#FDFBF7] hover:bg-[#F2E9E4] rounded-2xl transition-all p-5 text-center cursor-pointer relative group shadow-2xs">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleProofUpload}
                        className="hidden"
                      />
                      <div className="flex flex-col items-center justify-center space-y-1.5">
                        <div className="w-11 h-11 rounded-full bg-[#3A3A3A] text-[#A9BCA7] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                          <Upload className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wide">
                          Klik Di Sini Untuk Memilih Foto Bukti Transfer
                        </p>
                        <p className="text-[10.5px] text-stone-500 font-sans">
                          Mendukung format JPG, PNG, WebP atau Screenshot Struk Pembayaran (Maks. 5MB)
                        </p>
                      </div>
                    </label>
                  ) : (
                    <div className="bg-emerald-50/70 border border-emerald-300 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-2xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={paymentProofImage}
                          alt="Preview Bukti Bayar"
                          className="w-14 h-14 object-cover border border-emerald-300 rounded-xl bg-white shrink-0 shadow-2xs"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-emerald-950 truncate">
                            {paymentProofFileName || 'Bukti-Transfer-QRIS.png'}
                          </p>
                          <p className="text-[10.5px] text-emerald-700 flex items-center gap-1 font-sans">
                            <Check className="w-3.5 h-3.5 shrink-0" />
                            Foto bukti transfer siap dikirimkan
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <label className="px-3 py-1.5 bg-white hover:bg-stone-50 text-stone-800 border border-stone-300 rounded-xl text-[10.5px] font-serif font-bold uppercase tracking-wider cursor-pointer active:scale-95 transition-all shadow-2xs">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleProofUpload}
                            className="hidden"
                          />
                          Ganti Foto
                        </label>
                        <button
                          type="button"
                          onClick={handleRemoveProof}
                          className="p-2 rounded-xl text-rose-600 hover:text-rose-800 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                          title="Hapus Bukti"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Alert Konfirmasi Pembayaran Admin via WhatsApp */}
                <div className="p-4 bg-white border border-[#E8DDD6] rounded-2xl flex items-start gap-3 shadow-2xs">
                  <div className="w-9 h-9 rounded-xl bg-[#25D366]/10 border border-[#25D366]/30 text-[#25D366] flex items-center justify-center shrink-0 mt-0.5">
                    <WhatsAppIcon className="w-5 h-5 fill-[#25D366]" />
                  </div>
                  <div className="flex-1 text-xs font-sans">
                    <p className="font-bold text-[#3A3A3A] leading-relaxed">
                      Bukti pembayaran akan otomatis diverifikasi oleh admin via WhatsApp untuk mengunci slot jadwal Anda.
                    </p>
                    <p className="text-[11px] text-stone-600 mt-0.5">
                      Pastikan nominal transfer sesuai dan lampiran bukti bayar sudah jelas.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* RINCIAN BIAYA SUMMARY BOX (Khusus Step 1 & 2) */}
            {step !== 3 && (
              <div className="bg-[#2A2A2A] text-white p-4 sm:p-5 rounded-2xl border border-[#3A3A3A] space-y-3 shadow-sm">
                <div className="flex justify-between items-center text-xs text-stone-300 border-b border-[#3A3A3A] pb-2">
                  <span className="font-serif uppercase tracking-wider text-stone-400">RINCIAN RESERVASI:</span>
                  <span className="text-[#A9BCA7] font-serif font-bold uppercase">{currentPackage.name}</span>
                </div>

                <div className="space-y-1.5 text-xs font-sans">
                  <div className="flex justify-between text-stone-300">
                    <span>Harga Paket Utama</span>
                    <span>Rp {packagePrice.toLocaleString('id-ID')}</span>
                  </div>

                  {isPassFoto && (
                    <>
                      <div className="flex justify-between text-stone-300">
                        <span>Warna Background Cetak</span>
                        <span className="text-[#A9BCA7] font-serif font-bold">{passFotoColor || '-'}</span>
                      </div>
                      <div className="flex justify-between text-stone-300">
                        <span>Ukuran Cetak Pass Foto</span>
                        <span className="text-[#A9BCA7] font-serif font-bold">{passFotoPrintSize}</span>
                      </div>
                      <div className="flex justify-between text-stone-300">
                        <span>Jenis Kertas Cetak</span>
                        <span className="text-[#A9BCA7] font-serif font-bold">{passFotoPaperType}</span>
                      </div>
                    </>
                  )}

                  {addOnsTotalPrice > 0 && (
                    <>
                      <div className="flex justify-between text-stone-300">
                        <span>Total Add-ons Tambahan</span>
                        <span>+ Rp {addOnsTotalPrice.toLocaleString('id-ID')}</span>
                      </div>
                      <div className="rounded-xl border border-[#5A5A5A] bg-[#333333] p-3 space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#A9BCA7]">Detail Add-ons Dipilih</div>
                        {selectedAddOnDetails.map(addOn => (
                          <div key={addOn.id} className="flex justify-between gap-3 text-[11px] text-stone-300">
                            <span className="min-w-0">{addOn.name} × {addOn.quantity} <span className="text-stone-500">(Rp {addOn.price.toLocaleString('id-ID')}/{addOn.unit})</span></span>
                            <span className="shrink-0 text-stone-200">Rp {addOn.subtotal.toLocaleString('id-ID')}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {overtimeFee > 0 && (
                    <div className="flex justify-between text-amber-300 font-medium">
                      <span>{currentSlotChargeInfo.shiftName || `Biaya Tambahan Jam (${timeSlot} WIB)`}</span>
                      <span>+ Rp {overtimeFee.toLocaleString('id-ID')}</span>
                    </div>
                  )}

                  {outdoorOvertimeFee > 0 && (
                    <div className="flex justify-between text-amber-300 font-medium">
                      <span>Biaya Tambahan di Luar Jam Kerja</span>
                      <span>+ Rp {outdoorOvertimeFee.toLocaleString('id-ID')}</span>
                    </div>
                  )}

                  {discountValue > 0 && (
                    <div className="flex justify-between text-emerald-400 font-bold">
                      <span>Diskon Promo ({appliedPromo?.code})</span>
                      <span>- Rp {discountValue.toLocaleString('id-ID')}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-base font-serif font-bold text-white pt-2.5 border-t border-[#3A3A3A]">
                    <span className="uppercase tracking-wider">TOTAL ESTIMASI BIAYA</span>
                    <span className="text-[#A9BCA7]">Rp {grandTotal.toLocaleString('id-ID')}</span>
                  </div>

                  {paymentOption === 'dp' ? (
                    <div className="mt-2.5 p-3 rounded-xl bg-[#1E241E] border border-[#A9BCA7]/40 flex justify-between items-center shadow-inner">
                      <span className="text-xs sm:text-sm font-serif font-bold uppercase tracking-wider text-stone-200">
                        Minimum Transfer DP 50%:
                      </span>
                      <span className="text-base sm:text-lg font-mono font-black text-[#A9BCA7]">
                        Rp {dpAmount.toLocaleString('id-ID')}
                      </span>
                    </div>
                  ) : (
                    <div className="mt-2.5 p-3 rounded-xl bg-[#1E241E] border border-[#A9BCA7]/40 flex justify-between items-center shadow-inner">
                      <span className="text-xs sm:text-sm font-serif font-bold uppercase tracking-wider text-stone-200">
                        Nominal Transfer Lunas:
                      </span>
                      <span className="text-base sm:text-lg font-mono font-black text-[#A9BCA7]">
                        Rp {grandTotal.toLocaleString('id-ID')}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* MODAL FOOTER CONTROLS */}
          <div className="px-3.5 py-3 sm:p-5 pb-safe bg-white border-t border-[#E8DDD6] flex items-center justify-between gap-2 shrink-0">
            <button
              onClick={handleCopySummary}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-serif uppercase tracking-wider bg-white text-stone-800 border border-[#E8DDD6] hover:bg-[#FDFBF7] transition-colors flex items-center gap-2 cursor-pointer active:scale-95 shadow-2xs"
            >
              {copiedSummary ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
              <span className="hidden sm:inline">{copiedSummary ? 'Tersalin' : 'Salin Rincian'}</span>
            </button>

            <div className="flex items-center gap-2">
              {step > 1 ? (
                <button
                  onClick={() => goToStep(step - 1)}
                  className="min-h-[44px] px-5 py-2 rounded-xl text-xs font-serif uppercase tracking-wider bg-white text-stone-800 border border-[#E8DDD6] hover:bg-[#FDFBF7] transition-colors cursor-pointer active:scale-95 shadow-2xs"
                >
                  Kembali
                </button>
              ) : (
                <button
                  onClick={onClose}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-serif uppercase tracking-wider text-stone-500 hover:text-stone-800 transition-colors cursor-pointer active:scale-95"
                >
                  Batal
                </button>
              )}

              {step === 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (isStep1Valid) {
                      goToStep(2);
                    }
                  }}
                  disabled={!isStep1Valid}
                  className={`min-h-[44px] px-6 py-2.5 rounded-xl text-xs font-serif font-bold uppercase tracking-wider flex items-center gap-2 transition-all ${isStep1Valid
                    ? 'bg-[#3A3A3A] hover:bg-[#2A2A2A] text-white border border-[#3A3A3A] shadow-xs cursor-pointer active:scale-95'
                    : 'bg-stone-200 text-stone-400 border-stone-300 cursor-not-allowed opacity-75'
                    }`}
                  title={
                    !isStep1Valid
                      ? (isPassFoto
                        ? (passFotoBgOption === 'custom' && !passFotoCustomColor.trim()
                          ? 'Wajib mengisi warna background cetak yang diinginkan terlebih dahulu'
                          : 'Wajib memilih warna background cetak terlebih dahulu')
                        : `Wajib memilih ${maxBackdrops} background terlebih dahulu sebelum lanjut`)
                      : 'Lanjut ke Add-Ons'
                  }
                >
                  <span>Lanjut</span>
                  <ChevronRight className="w-4 h-4 stroke-[2]" />
                </button>
              ) : step === 2 ? (
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl text-xs font-serif font-bold uppercase tracking-wider bg-[#3A3A3A] hover:bg-[#2A2A2A] text-white border border-[#3A3A3A] shadow-xs flex items-center gap-2 transition-colors cursor-pointer active:scale-95"
                >
                  <span>Lanjut</span>
                  <ChevronRight className="w-4 h-4 stroke-[2]" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSendBookingWA}
                  disabled={isSubmittingBooking}
                  className={`min-h-[44px] px-6 py-2.5 rounded-xl text-xs font-serif font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer active:scale-95 ${canSubmitBooking && !isSubmittingBooking
                    ? 'bg-[#3A3A3A] hover:bg-[#2A2A2A] text-white border border-[#3A3A3A] shadow-md'
                    : 'bg-[#F2E9E4] hover:bg-[#EBDDD6] text-stone-700 border border-[#E8DDD6] shadow-xs'
                    }`}
                  title={!canSubmitBooking ? 'Lengkapi Nama, WhatsApp, Username Instagram, dan Unggah Bukti Bayar' : 'Kirim Booking ke WhatsApp Admin'}
                >
                  {isSubmittingBooking ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
                      <span>Menyimpan ke Jadwal...</span>
                    </>
                  ) : (
                    <>
                      <WhatsAppIcon className={`w-4.5 h-4.5 ${canSubmitBooking ? 'fill-[#25D366]' : 'fill-[#6E856C]'}`} />
                      <span>Kirim Booking WA →</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* MODAL KONFIRMASI E-INVOICE, UNDUH PNG & TOMBOL LANGSUNG WHATSAPP (ANTI POPUP BLOCKER HP/iOS/IG) */}
      {waReadyOverlay && (
        <div
          className="fixed inset-0 z-[110] bg-black/75 flex items-center justify-center p-4 animate-modal-backdrop"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi E-Invoice dan WhatsApp"
            className="relative max-w-md w-full max-h-[92vh] overflow-y-auto bg-[#FDFBF7] rounded-2xl shadow-2xl border border-[#E8DDD6] p-5 sm:p-6 space-y-4 text-center animate-modal-panel"
          >
            <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center shadow-sm border ${waReadyOverlay.sheetSaved
              ? 'bg-[#EBF2EA] text-[#2D452B] border-[#CDE0CB]'
              : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}>
              {waReadyOverlay.sheetSaved ? <Check className="w-6 h-6" /> : <Clock className="w-6 h-6" />}
            </div>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F2E9E4] border border-[#E8DDD6] text-[10px] font-mono font-bold text-[#465B45] tracking-wider uppercase">
                E-INVOICE • {waReadyOverlay.invoiceData.invoiceNo}
              </div>
              <h3 className="font-serif font-bold text-lg text-[#2A2A2A]">
                {waReadyOverlay.sheetSaved
                  ? 'Jadwal Berhasil Tersimpan'
                  : 'Melanjutkan Konfirmasi WhatsApp'}
              </h3>
              <p className="text-xs text-stone-600 font-century leading-relaxed">
                {waReadyOverlay.sheetSaved
                  ? 'Data reservasi Anda sudah masuk ke sistem jadwal Hamasa.Pict. Wajib unduh E-Invoice resmi terlebih dahulu untuk membuka tombol konfirmasi WhatsApp Admin.'
                  : 'Koneksi sedang kurang stabil. Data jadwal Anda otomatis antre kirim ulang di latar belakang. Wajib unduh E-Invoice terlebih dahulu untuk membuka tombol WhatsApp Admin.'}
              </p>
            </div>

            <div className="bg-white rounded-xl border border-[#E8DDD6] p-3.5 text-left text-xs space-y-1.5 font-century">
              <div className="flex justify-between gap-2">
                <span className="text-stone-600">Pemesan:</span>
                <span className="font-bold text-[#3A3A3A] text-right">{waReadyOverlay.customerName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-600">Paket:</span>
                <span className="font-bold text-[#3A3A3A] text-right">{waReadyOverlay.packageName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-600">Jadwal:</span>
                <span className="font-bold text-[#3A3A3A] text-right">{waReadyOverlay.scheduleText}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-600">Studio:</span>
                <span className="font-bold text-[#3A3A3A] text-right">{waReadyOverlay.studioName}</span>
              </div>
              <div className="pt-1.5 border-t border-stone-100 flex justify-between gap-2">
                <span className="text-stone-600">Total Tagihan:</span>
                <span className="font-bold text-[#2A2A2A] text-right">
                  Rp {waReadyOverlay.invoiceData.grandTotal.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-stone-600">
                  {waReadyOverlay.invoiceData.paymentOption === 'dp' ? 'Nominal DP 50%:' : 'Dibayar (Lunas):'}
                </span>
                <span className="font-extrabold text-[#465B45] text-right">
                  Rp {waReadyOverlay.invoiceData.paidAmount.toLocaleString('id-ID')}
                </span>
              </div>
              {waReadyOverlay.sheetSaved && (
                <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-600">Bukti Transfer:</span>
                  {waReadyOverlay.proofUploaded ? (
                    <span className="text-xs sm:text-sm font-extrabold text-[#2D452B] bg-[#EEF4EE] border border-[#A9BCA7] px-2.5 py-1 rounded-lg">
                      Terunggah ke Drive
                    </span>
                  ) : waReadyOverlay.proofUploading ? (
                    <span className="text-xs sm:text-sm font-bold text-amber-800">
                      Mengunggah di latar...
                    </span>
                  ) : (
                    <span className="text-xs sm:text-sm font-extrabold text-amber-900 bg-amber-100 border border-amber-300 px-3 py-1 rounded-lg shadow-2xs tracking-tight">
                      Lampirkan di chat WA
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={isDownloadingInvoice}
                onClick={async () => {
                  if (isDownloadingInvoice) return;
                  setIsDownloadingInvoice(true);
                  try {
                    await downloadBookingInvoicePng(waReadyOverlay.invoiceData);
                    setInvoiceDownloaded(true);
                  } catch {
                    alert('Gagal membuat file E-Invoice. Silakan coba lagi atau screenshot layar ini.');
                  } finally {
                    setIsDownloadingInvoice(false);
                  }
                }}
                className={`w-full min-h-[46px] py-3 px-5 rounded-xl font-serif font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-colors motion-press cursor-pointer border ${invoiceDownloaded
                  ? 'bg-[#EEF4EE] text-[#2D452B] border-[#A9BCA7] hover:bg-[#E2EDE1]'
                  : 'bg-[#3A3A3A] hover:bg-[#2A2A2A] text-white border-[#3A3A3A]'
                  } disabled:opacity-60`}
              >
                {isDownloadingInvoice ? (
                  <>
                    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
                    <span>Menyiapkan E-Invoice...</span>
                  </>
                ) : invoiceDownloaded ? (
                  <>
                    <Check className="w-4 h-4 text-[#2D452B] shrink-0" />
                    <span>E-Invoice Terunduh (Unduh Ulang)</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 text-[#A9BCA7] shrink-0" />
                    <span>Unduh E-Invoice Resmi (PNG)</span>
                  </>
                )}
              </button>
              {invoiceDownloaded ? (
                <a
                  href={waReadyOverlay.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[46px] py-3.5 px-5 rounded-xl bg-[#157A3D] hover:bg-[#116432] text-white font-serif font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-colors motion-press animate-fade-in"
                >
                  <WhatsAppIcon className="w-5 h-5 fill-white shrink-0" />
                  <span>Buka WhatsApp Admin Sekarang</span>
                </a>
              ) : (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    title="Unduh E-Invoice terlebih dahulu untuk membuka WhatsApp"
                    className="w-full min-h-[46px] py-3.5 px-5 rounded-xl bg-stone-200 text-stone-500 border border-stone-300 font-serif font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-not-allowed select-none"
                  >
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>Buka WhatsApp Admin Sekarang</span>
                  </button>
                  <p className="text-xs font-century font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 leading-snug">
                    Silakan tekan tombol <strong>Unduh E-Invoice Resmi (PNG)</strong> di atas terlebih dahulu agar tombol WhatsApp terbuka.
                  </p>
                </div>
              )}
              <p className="text-xs font-century font-semibold text-[#465B45] bg-[#EEF4EE] border border-[#CDE0CB] rounded-xl px-3 py-2 leading-snug">
                E-Invoice otomatis tersimpan di perangkat ini dan dapat dibuka kembali lewat tombol <strong>E-Invoice Saya</strong>.
              </p>
              <button
                type="button"
                onClick={() => setWaReadyOverlay(null)}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-white hover:bg-[#F2E9E4] text-stone-700 border border-[#E8DDD6] font-century font-bold text-xs cursor-pointer transition-colors"
              >
                Tutup Jendela Ini
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LIGHTBOX CONTOH HASIL CETAK GRID SELF STUDIO */}
      {activeGridPreviewItem && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-3 sm:p-6 animate-modal-backdrop"
          onClick={() => setActiveGridPreviewItem(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Contoh hasil cetak ${activeGridPreviewItem.code}`}
            className="relative max-w-xl w-full bg-white rounded-2xl shadow-2xl border border-[#E8DDD6] overflow-hidden flex flex-col max-h-[92vh] animate-modal-panel"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-[#E8DDD6] bg-[#FAF8F5] flex items-center justify-between shrink-0">
              <div className="pr-3">
                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider bg-[#EBF2EA] text-[#2D452B] border border-[#CDE0CB] px-2.5 py-0.5 rounded-full font-serif">
                    {activeGridPreviewItem.seriesTitle || 'Self Studio Print'}
                  </span>
                  {activeGridPreviewItem.formatBadge && (
                    <span className="text-[11px] text-stone-600 font-century hidden sm:inline">
                      {activeGridPreviewItem.formatBadge}
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-serif font-bold text-[#3A3A3A] mt-1 flex items-center gap-2">
                  <span>Contoh Hasil Cetak: {activeGridPreviewItem.code}</span>
                </h3>
                {activeGridPreviewItem.title && (
                  <p className="text-xs text-stone-600 font-century mt-0.5">{activeGridPreviewItem.title}</p>
                )}
              </div>
              <button
                type="button"
                aria-label="Tutup Preview"
                onClick={() => setActiveGridPreviewItem(null)}
                className="w-11 h-11 rounded-full bg-white border border-[#E8DDD6] text-stone-600 hover:text-stone-900 flex items-center justify-center cursor-pointer transition-colors shadow-2xs hover:bg-[#F2E9E4] shrink-0"
                title="Tutup Preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Gambar Pratinjau Hasil Cetak */}
            <div className="p-4 sm:p-6 bg-[#1F1F1F] overflow-y-auto flex items-center justify-center min-h-[320px] max-h-[68vh]">
              {activeGridPreviewItem.previewImage ? (
                <div className="relative group/view">
                  <img
                    src={activeGridPreviewItem.previewImage}
                    alt={activeGridPreviewItem.code || 'Contoh Hasil Cetak'}
                    width={600}
                    height={800}
                    className="max-h-[58vh] sm:max-h-[64vh] w-auto max-w-full object-contain rounded-xl shadow-2xl bg-white p-2 border border-white/20 transition-transform duration-300"
                  />
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/80 text-white text-[11px] font-century px-3 py-1 rounded-full pointer-events-none">
                    Resolusi Cetak Foto Asli
                  </div>
                </div>
              ) : (
                <div className="text-center p-8 bg-white/10 rounded-2xl text-white space-y-2">
                  <ImageIcon className="w-12 h-12 mx-auto text-white/50" />
                  <p className="text-sm font-serif">Foto Pratinjau Belum Tersedia</p>
                  <p className="text-xs text-white/75">Silakan unggah foto preview untuk {activeGridPreviewItem.code} di Dashboard Admin.</p>
                </div>
              )}
            </div>

            {/* Footer Aksi */}
            <div className="p-4 sm:p-5 bg-white border-t border-[#E8DDD6] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-stone-600 font-century text-center sm:text-left">
                <span className="font-bold text-[#3A3A3A]">Kualitas Cetak Hamasa.Pict:</span> Warna jernih, kertas foto premium, cetak instan siap bawa pulang.
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGridVariantId(activeGridPreviewItem.id);
                    const autoSize = (selectedGridSeriesId === 'grid-3' || selectedGridSeriesId === 'grid-6') ? '4R' : '3R';
                    setUkuranCetak(autoSize);
                    setGridCetak((activeGridPreviewItem.code || '').replace(/\s+/g, ''));
                    setActiveGridPreviewItem(null);
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#3A3A3A] hover:bg-[#2A2A2A] text-white font-serif font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-all active:scale-95"
                >
                  <Check className="w-4 h-4" />
                  <span>Pilih Desain {activeGridPreviewItem.code}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
