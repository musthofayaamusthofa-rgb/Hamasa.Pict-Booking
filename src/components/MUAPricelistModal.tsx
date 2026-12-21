import { useStudioConfig } from '../utils/studioConfigManager';
import React, { useState } from 'react';
import {
  X,
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Sparkles,
  Clock,
  Check,
  ShoppingBag,
  Camera,
  Layers,
  GraduationCap,
  Shirt,
  Scissors,
  Heart,
  Sun,
  Eye,
  Ruler,
  Minus,
  Plus
} from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';

// =========================================================================
// 1. DATA STRUCTURE (3-LEVEL HIERARCHY)
// Level 1: Vendor (By Novita, By Ananda, By Masaya, By Tiwi)
// Level 2: Kategori Layanan (Pass Foto, Wedding, Graduation, Prewedding, dll)
// Level 3: Sub-Paket (Paket 1, Paket 2, Paket 3 + Harga + Fasilitas Lengkap)
// =========================================================================

export interface MuaSubPackage {
  id: string;
  name: string;        // Contoh: "Paket 1 — Basic Touch Look"
  price: number;       // Contoh: 75000
  duration?: string;   // Contoh: "30 Menit"
  badge?: string;      // Contoh: "Best Seller", "Favorit"
  features: string[];  // Rincian fasilitas lengkap yang didapat
  note?: string;
  colors?: string[];   // Opsi varian warna kebaya (misal: Sage, Nude, Maroon)
  sizes?: string[];    // Opsi ukuran kebaya (misal: S, M, L, XL, XXL)
}

export interface MuaCategory {
  id: string;
  name: string;        // Contoh: "Pass Foto", "Wedding", "Graduation Indoor"
  iconType?: 'camera' | 'wedding' | 'graduation' | 'outdoor' | 'prewedding' | 'kebaya' | 'hairdo' | 'sparkles';
  description?: string;
  portfolioImage?: string; // 1 Foto Portofolio Hasil Rias Kategori Ini (legacy)
  portfolioImages?: string[]; // Multi-foto Portofolio Hasil Rias Kategori Ini
  subPackages: MuaSubPackage[];
}

export interface MuaKebayaItem {
  id: string;
  name: string;        // Contoh: "Sage"
  hex: string;         // Contoh: "#8FA38D"
  image: string;       // Foto baju kebaya
  images?: string[];   // Contoh-contoh foto kebaya (multi-foto preview)
  tag: string;         // Contoh: "Best Seller Wisuda"
  desc: string;
  sizes: string[];     // Contoh: ["S", "M", "L", "XL", "XXL"]
  stock?: Record<string, number>; // Contoh: { S: 2, M: 4, L: 3, XL: 2, XXL: 1 }
  totalStock?: number;
}

export interface MuaVendorDefinition {
  id: string;
  name: string;        // "By Novita", "By Ananda", dst.
  tagline: string;
  coverImage: string;
  portfolioImages: string[];
  categories: MuaCategory[];
  kebayas?: MuaKebayaItem[];
}

export interface KebayaColorInfo {
  name: string;
  image: string;
  images?: string[];
  hex: string;
  tag: string;
  desc: string;
}

export const KEBAYA_COLOR_CATALOG: Record<string, KebayaColorInfo> = {
  Sage: {
    name: 'Sage',
    image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85',
    hex: '#8FA38D',
    tag: 'Best Seller Wisuda',
    desc: 'Hijau sage pastel redup berpadu brokat payet halus timbul. Sangat fotogenik di studio foto dan menjadi warna terfavorit para wisudawati.',
  },
  Nude: {
    name: 'Nude',
    image: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=85',
    hex: '#D8B89E',
    tag: 'Warm Natural',
    desc: 'Nuansa krem nude hangat yang menyatu lembut dengan warna kulit alami. Memberi kesan anggun, bersih, dan memancarkan aura natural.',
  },
  Black: {
    name: 'Black',
    image: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=900&q=85',
    hex: '#242424',
    tag: 'Royal Classic',
    desc: 'Hitam elegan mewah klasik dengan aksen payet berkilau. Memberikan efek siluet tubuh yang ramping, tegas, dan berwibawa.',
  },
  Maroon: {
    name: 'Maroon',
    image: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=900&q=85',
    hex: '#7A1C29',
    tag: 'Bold Elegance',
    desc: 'Merah maroon anggun berkarakter mewah. Pilihan sempurna untuk sesi foto wisuda resmi, lamaran, maupun foto keluarga.',
  },
  Navy: {
    name: 'Navy',
    image: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=900&q=85',
    hex: '#1D2A44',
    tag: 'Exclusive Modern',
    desc: 'Biru navy tua berkilau payet kristal mewah. Kontras sangat tajam dan memukau di bawah pencahayaan softbox studio Hamasa.Pict.',
  },
  Gold: {
    name: 'Gold',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85',
    hex: '#C8A34A',
    tag: 'Glamour Luxury',
    desc: 'Kuning keemasan berpayet timbul premium. Memancarkan aura megah, cerah, dan berkelas khas pesta formal.',
  },
  Silver: {
    name: 'Silver',
    image: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=900&q=85',
    hex: '#B8BAC2',
    tag: 'Chic Futuristic',
    desc: 'Abu-abu perak berkilau dingin yang modern dan bersih. Tampil sangat modis dan kekinian untuk konsep wisuda minimalis.',
  },
  'Dusty Pink': {
    name: 'Dusty Pink',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85',
    hex: '#DDA7A5',
    tag: 'Sweet Feminine',
    desc: 'Merah muda dusty lembut feminin yang memancarkan pesona manis, muda, dan ceria.',
  },
};

export const KEBAYA_PREVIEWS: Record<string, string> = {
  Sage: KEBAYA_COLOR_CATALOG.Sage.image,
  Nude: KEBAYA_COLOR_CATALOG.Nude.image,
  Black: KEBAYA_COLOR_CATALOG.Black.image,
  Navy: KEBAYA_COLOR_CATALOG.Navy.image,
  Maroon: KEBAYA_COLOR_CATALOG.Maroon.image,
  Gold: KEBAYA_COLOR_CATALOG.Gold.image,
  Silver: KEBAYA_COLOR_CATALOG.Silver.image,
  'Dusty Pink': KEBAYA_COLOR_CATALOG['Dusty Pink'].image,
};

export const KEBAYA_SIZE_CHART = [
  { size: 'S', ld: '86 – 88 cm', waist: '68 – 72 cm', length: '65 cm', weight: '40 – 48 kg' },
  { size: 'M', ld: '90 – 94 cm', waist: '74 – 78 cm', length: '68 cm', weight: '48 – 55 kg' },
  { size: 'L', ld: '96 – 100 cm', waist: '80 – 84 cm', length: '70 cm', weight: '55 – 63 kg' },
  { size: 'XL', ld: '102 – 106 cm', waist: '86 – 90 cm', length: '72 cm', weight: '63 – 72 kg' },
  { size: 'XXL', ld: '108 – 114 cm', waist: '92 – 98 cm', length: '75 cm', weight: '72 – 82 kg' },
];

// =========================================================================
// MOCK DATA RESMI 4 VENDOR DENGAN DETAIL SUB-PAKET LENGKAP
// =========================================================================
export const MUA_VENDORS: MuaVendorDefinition[] = [
  {
    id: 'novita',
    name: 'By Novita',
    tagline: 'Flawless & Long Lasting Makeup Specialist',
    coverImage: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80',
    portfolioImages: [
      'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=700&q=85',
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=700&q=85',
      'https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?auto=format&fit=crop&w=700&q=85',
    ],
    categories: [
      {
        id: 'novita-pass-foto',
        name: 'Pass Foto',
        iconType: 'camera',
        description: 'Riasan wajah natural berkarakter, disesuaikan khusus dengan pencahayaan studio foto formal.',
        subPackages: [
          {
            id: 'novita-pf-1',
            name: 'Paket 1 — Basic Touch Look',
            price: 75000,
            duration: '30 Menit',
            features: [
              'Complexion Natural Flawless & Matte Finish',
              'Rapikan Alis & Natural Blush On',
              'Penataan Rambut Simple / Rapikan Hijab Segiempat',
              'Free Bedak Touch-Up sebelum masuk sesi foto',
            ],
          },
          {
            id: 'novita-pf-2',
            name: 'Paket 2 — Studio Pro HD Look',
            price: 125000,
            duration: '45 Menit',
            badge: 'Best Seller',
            features: [
              'High Definition (HD) Foundation Anti-Flashback Lampu Studio',
              'Bulu Mata Natural 1 Layer Lembut & Nyaman',
              'Styling Rambut Formal / Hijab Tegak Paripurna',
              'Shading & Contour Wajah Proporsional Kamera',
              'Free Setting Spray Khusus Tahan Kilas Studio',
            ],
          },
          {
            id: 'novita-pf-3',
            name: 'Paket 3 — Executive VIP Look',
            price: 175000,
            duration: '60 Menit',
            badge: 'Exclusive',
            features: [
              'Full Luxury High-End Complexion (Waterproof & Sweatproof)',
              'Eyelash Custom 2 Layer + Soft Eyeliner Khusus',
              'Styling Rambut / Hijab Silk Formal Rapi Presisi',
              'Face Prep & Serum Glowing Premium sebelum makeup',
              'Free Retouch di Studio selama sesi foto berlangsung',
            ],
          },
        ],
      },
      {
        id: 'novita-wedding',
        name: 'Wedding',
        iconType: 'wedding',
        description: 'Riasan pengantin berkelas untuk momen sakral akad nikah dan pesta resepsi pernikahan.',
        subPackages: [
          {
            id: 'novita-wd-1',
            name: 'Paket 1 — Akad / Simple Wedding Look',
            price: 450000,
            duration: '90 Menit',
            features: [
              'Full Airbrush Complexion Waterproof Tahan 16 Jam',
              'Bulu Mata 3D Fluffy + Softlens Normal Studio',
              'Hijabdo / Sanggul Modern Pengantin Elegan',
              'Pemasangan Melati Sintetis / Fresh & Ronce',
            ],
          },
          {
            id: 'novita-wd-2',
            name: 'Paket 2 — Glamour Wedding Resepsi',
            price: 750000,
            duration: '120 Menit',
            badge: 'Favorit Pengantin',
            features: [
              'High-End Luxury Complexion Anti-Luntur & Anti-Retak',
              '2x Pergantian Lip Look & Retouch Khusus',
              'Hairdo Paes / Sanggul Pengantin Adat / Hijabdo Glamour',
              'Free Touch-Up Kit Pribadi & Serum Pengantin',
              'Pemasangan Mahkota / Sigar / Aksesoris Adat',
            ],
          },
          {
            id: 'novita-wd-3',
            name: 'Paket 3 — Royal Bride All-Inclusive',
            price: 1200000,
            duration: '150 Menit',
            badge: 'VIP All-In',
            features: [
              'Rias Pengantin Wanita & Groom Touch-Up Pengantin Pria',
              'Full High-End Cosmetics (Dior / Chanel Look)',
              'Standby Retouch Penuh selama sesi pemotretan studio',
              'Free Peminjaman Tiara, Bros Dada & Aksesoris Mewah',
            ],
          },
        ],
      },
      {
        id: 'novita-grad-indoor',
        name: 'Graduation Indoor',
        iconType: 'graduation',
        description: 'Tampil anggun mempesona di momen wisuda dengan ketahanan makeup di studio indoor.',
        subPackages: [
          {
            id: 'novita-gi-1',
            name: 'Paket 1 — Soft Wisuda Fresh',
            price: 180000,
            duration: '45 Menit',
            features: [
              'Makeup Soft Glam Fresh & Tahan Lama Seharian',
              'Bulu Mata Wisuda Natural 1 Layer Fluffy',
              'Hijabdo Simpel / Hairdo Blow Natural Wave',
              'Free Softlens Normal (jika diperlukan)',
            ],
          },
          {
            id: 'novita-gi-2',
            name: 'Paket 2 — Glamour Wisuda Paripurna',
            price: 250000,
            duration: '60 Menit',
            badge: 'Favorit Wisudawati',
            features: [
              'Airbrush Complexion Water-Resistant Tahan Panas & Keringat',
              'Bulu Mata Double Layer 3D Super Lentik',
              'Hijabdo Kreasi Wisuda / Hairdo Updo Modern Berkelas',
              'Free Bulu Mata Cadangan & Mini Lip Cream Touch-up',
              'Pemasangan Toga, Gordon & Selempang Rapih di Tempat',
            ],
          },
          {
            id: 'novita-gi-3',
            name: 'Paket 3 — Royal Graduation + Free Hijab',
            price: 320000,
            duration: '75 Menit',
            badge: 'All-in Package',
            features: [
              'Full High-End Makeup Look (Dior / MAC / Make Over Pro)',
              'Hairdo / Hijabdo Style Eksklusif + Aksesoris Mutiara/Hairpin',
              'Free Jilbab Paris Segiempat Premium / Pasmina Silk',
              'Face Prep Ampoule Glowing & Eye Treatment Mask',
              'Free Pemasangan Toga & Pendampingan Foto Studio',
            ],
          },
        ],
      },
      {
        id: 'novita-grad-outdoor',
        name: 'Graduation Outdoor',
        iconType: 'outdoor',
        description: 'Formula riasan khusus tahan terik matahari, angin kencang, dan keringat sesi luar ruangan.',
        subPackages: [
          {
            id: 'novita-go-1',
            name: 'Paket 1 — Natural Sweatproof Outdoor',
            price: 195000,
            duration: '45 Menit',
            features: [
              'Complexion Khusus Tahan Panas & Keringat Luar Ruangan',
              'Bulu Mata Ringan Anti-Angin & Tidak Menusuk Mata',
              'Hijabdo Rapi Kencang / Hairdo Ponytail Curled Tahan Angin',
              'UV Protection Primer Base',
            ],
          },
          {
            id: 'novita-go-2',
            name: 'Paket 2 — Full Glam Outdoor + Retouch',
            price: 280000,
            duration: '65 Menit',
            badge: 'Best Outdoor',
            features: [
              'Waterproof & UV Protection Foundation Tahan Luntur',
              'Standby Touch-Up selama sesi foto outdoor berlangsung',
              'Bulu Mata 3D Luxury Waterproof',
              'Free Blotting Paper & Setting Spray Tahan Panas',
            ],
          },
        ],
      },
      {
        id: 'novita-prewed-indoor',
        name: 'Prewedding Indoor',
        iconType: 'prewedding',
        description: 'Konsep riasan editorial dan cinematic khusus sesi foto studio pasangan.',
        subPackages: [
          {
            id: 'novita-pwi-1',
            name: 'Paket 1 — Indoor Concept Natural',
            price: 300000,
            duration: '60 Menit',
            features: [
              'Makeup Flawless Kalibrasi Pencahayaan Studio Foto',
              'Ganti 1x Lip Look (Nude tone ke Romantic Bold)',
              'Hairdo Modern / Hijabdo Sesuai Tema Busana Foto',
              'Free Bulu Mata Premium & Softlens Studio',
            ],
          },
          {
            id: 'novita-pwi-2',
            name: 'Paket 2 — Luxury Concept + Standby Retouch',
            price: 450000,
            duration: '90 Menit',
            badge: 'Recommended',
            features: [
              'High Coverage Complexion Super Flawless Anti-Minyak',
              'Standby Pendampingan Retouch Selama Sesi Foto Studio',
              '2x Pergantian Hairdo / Hijabdo Mengikuti Ganti Gaun',
              'Free Peminjaman Headpiece / Hairpin Elegan',
            ],
          },
        ],
      },
      {
        id: 'novita-prewed-outdoor',
        name: 'Prewedding Outdoor',
        iconType: 'outdoor',
        description: 'Riasan tahan lama seharian untuk foto prewedding di alam bebas atau taman terbuka.',
        subPackages: [
          {
            id: 'novita-pwo-1',
            name: 'Paket 1 — Outdoor Scenic Look',
            price: 350000,
            duration: '60 Menit',
            features: [
              'Heavy Duty Waterproof & Sweatproof Complexion',
              'Hairdo / Hijabdo Kuat Angin & Cuaca Terbuka',
              'Free Bulu Mata 3D Tahan Badai & Hairspray Kuat',
            ],
          },
          {
            id: 'novita-pwo-2',
            name: 'Paket 2 — All Day Prewedding Outdoor',
            price: 550000,
            duration: '120 Menit',
            badge: 'Complete',
            features: [
              'Standby MUA Penuh di Lokasi Outdoor Malang & Sekitarnya',
              '2x Ganti Konsep Makeup & Rambut/Hijab',
              'Free Touch Up Kit Lengkap Pribadi',
            ],
          },
        ],
      },
      {
        id: 'novita-kebaya',
        name: 'Kebaya',
        iconType: 'kebaya',
        description: 'Koleksi kebaya modern dan brokat anggun siap pakai untuk sesi foto.',
        subPackages: [
          {
            id: 'novita-kb-1',
            name: 'Paket 1 — Kebaya Modern Standard',
            price: 100000,
            badge: 'Ready to Wear',
            colors: ['Sage', 'Nude', 'Black', 'Maroon'],
            sizes: ['S', 'M', 'L', 'XL', 'XXL'],
            features: [
              'Pilihan Warna Elegan: Sage, Nude, Black, Maroon',
              'Termasuk Jarik Batik Span / Rok Lilit Premium',
              'Tersedia Ukuran Lengkap: S, M, L, XL, XXL',
              'Fitting Langsung di Ruang Ganti Hamasa.Pict',
            ],
          },
          {
            id: 'novita-kb-2',
            name: 'Paket 2 — Kebaya Brokat Premium + Selendang',
            price: 150000,
            badge: 'Best Choice',
            colors: ['Navy', 'Gold', 'Silver', 'Sage', 'Nude'],
            sizes: ['S', 'M', 'L', 'XL', 'XXL'],
            features: [
              'Kebaya Brokat Payet Halus & Mewah Timbul',
              'Pilihan Warna Eksklusif (Navy, Gold, Silver, Sage, Nude)',
              'Termasuk Selendang Organza, Manset & Jarik Eksklusif',
              'Free Inner Hijab / Kemben Warna Senada',
            ],
          },
        ],
      },
      {
        id: 'novita-hijabdo',
        name: 'Hijabdo',
        iconType: 'hairdo',
        description: 'Layanan penataan jilbab kreasi modern, tegak rapi dan membingkai wajah.',
        subPackages: [
          {
            id: 'novita-hj-1',
            name: 'Paket 1 — Simple Hijab Styling',
            price: 50000,
            duration: '20 Menit',
            features: [
              'Rapikan Pasmina / Segiempat Tegak Sempurna',
              'Bentuk Wajah Proporsional & Rapi di Kamera',
              'Free Jarum Pentul Premium & Bobby Pins',
            ],
          },
          {
            id: 'novita-hj-2',
            name: 'Paket 2 — Creative Modern Hijabdo',
            price: 85000,
            duration: '35 Menit',
            badge: 'Favorit',
            features: [
              'Kreasi Hijab Turban / Wisuda Layering Modern',
              'Pemasangan Aksesoris Mahkota / Bros Mewah',
              'Garansi Bentuk Hijab Tidak Berubah Selama Sesi Foto',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'ananda',
    name: 'By Ananda',
    tagline: 'Korean Glowing Look & Modern Hijab Specialist',
    coverImage: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=900&q=80',
    portfolioImages: [
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=700&q=85',
      'https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=700&q=85',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=700&q=85',
    ],
    categories: [
      {
        id: 'ananda-pass-foto',
        name: 'Pass Foto',
        iconType: 'camera',
        description: 'Look segar alami khas Korea yang mencerahkan wajah di foto identitas.',
        subPackages: [
          {
            id: 'ananda-pf-1',
            name: 'Paket 1 — Clean Girl Look',
            price: 80000,
            duration: '30 Menit',
            features: [
              'Korean Clean & Minimalist Skin Look',
              'Rapikan Alis & Natural Peach / Pink Blush On',
              'Penataan Rambut / Hijab Minimalis Simpel',
              'Free Lip Gloss Refresh & Hydration',
            ],
          },
          {
            id: 'ananda-pf-2',
            name: 'Paket 2 — Signature Dewy Pass Foto',
            price: 130000,
            duration: '45 Menit',
            badge: 'Best Seller',
            features: [
              'Glass-Skin Finish Tahan Kilas Lampu Studio',
              'Bulu Mata Korea Tipis Lembut Super Ringan',
              'Hijabdo Clean Look / Hairdo Sleek Low Ponytail',
              'Free Setting Mist Hydration Tahan Seharian',
            ],
          },
        ],
      },
      {
        id: 'ananda-wedding',
        name: 'Wedding',
        iconType: 'wedding',
        description: 'Korean Bride Look yang mempesona dengan riasan glass-skin bercahaya alami.',
        subPackages: [
          {
            id: 'ananda-wd-1',
            name: 'Paket 1 — Korean Sweet Bride',
            price: 480000,
            duration: '90 Menit',
            features: [
              'Signature Glass-Skin Makeup Tahan 16 Jam',
              'Custom Eye Makeup & Glitter Detail Korea',
              'Styling Rambut Korean Wave / Hijab Turban Glam',
              'Free Ampoule Hydration Sheet Mask',
            ],
          },
          {
            id: 'ananda-wd-2',
            name: 'Paket 2 — Royal Korean Goddess',
            price: 800000,
            duration: '120 Menit',
            badge: 'Best Look',
            features: [
              'Ultra Flawless Dewy Foundation Waterproof',
              'Double Layer Eyelash Korea Super Ringan',
              'Hairdo Korean Updo dengan Tiara Mutiara',
              'Retouch Standby selama pemotretan studio',
            ],
          },
        ],
      },
      {
        id: 'ananda-grad-indoor',
        name: 'Graduation Indoor',
        iconType: 'graduation',
        description: 'Riasan wisuda manis cerah ala drakor dengan ketahanan studio ber-AC.',
        subPackages: [
          {
            id: 'ananda-gi-1',
            name: 'Paket 1 — Wisuda Korean Glowing Fresh',
            price: 200000,
            duration: '50 Menit',
            features: [
              'Korean Flawless Glow Complexion Sweatproof',
              'Aegyo Sal & Soft Shimmer Eyelook Cantik',
              'Hijabdo Simpel Modern / Hairdo Korean Wave',
              'Free Bulu Mata Korea Super Nyaman Dipakai',
            ],
          },
          {
            id: 'ananda-gi-2',
            name: 'Paket 2 — Wisuda Luxury Sparkle Look',
            price: 275000,
            duration: '65 Menit',
            badge: 'Favorit',
            features: [
              'High Coverage Glow Complexion Tahan 16 Jam',
              'Eyelash Double 3D Fluffy Custom Korea Style',
              'Hijabdo Silang / French Twist Hairdo Elegan',
              'Termasuk Pemasangan Aksesoris & Touch-Up Kit Pribadi',
            ],
          },
        ],
      },
      {
        id: 'ananda-grad-outdoor',
        name: 'Graduation Outdoor',
        iconType: 'outdoor',
        description: 'Tampilan fresh dewy yang tahan terik sinar matahari di kampus atau taman.',
        subPackages: [
          {
            id: 'ananda-go-1',
            name: 'Paket 1 — Outdoor Fresh Radiance',
            price: 210000,
            duration: '50 Menit',
            features: [
              'Sunproof & Sweatproof Glow Base Foundation',
              'Bulu Mata Korea Kuat Terpaan Angin',
              'Hijabdo Rapi Anti-Kusut',
            ],
          },
        ],
      },
      {
        id: 'ananda-prewed-indoor',
        name: 'Prewedding Indoor',
        iconType: 'prewedding',
        description: 'Romantisme ala drama Korea untuk foto prewedding studio.',
        subPackages: [
          {
            id: 'ananda-pwi-1',
            name: 'Paket 1 — Korean Studio Romance',
            price: 320000,
            duration: '60 Menit',
            features: [
              'Riasan Soft Romantic Glowing Studio',
              'Hairdo Wave / Hijabdo Berselendang Organza',
              'Free Softlens & Lip Gloss Hydration',
            ],
          },
        ],
      },
      {
        id: 'ananda-prewed-outdoor',
        name: 'Prewedding Outdoor',
        iconType: 'outdoor',
        description: 'Riasan cerah natural untuk foto prewedding outdoor sunset dan alam.',
        subPackages: [
          {
            id: 'ananda-pwo-1',
            name: 'Paket 1 — Sunset Glow Outdoor',
            price: 360000,
            duration: '70 Menit',
            features: [
              'Glow Complexion Water-Resistant',
              'Styling Rambut Curls / Hijab Modern',
              'Free Setting Spray Khusus Outdoor',
            ],
          },
        ],
      },
      {
        id: 'ananda-kebaya',
        name: 'Kebaya',
        iconType: 'kebaya',
        description: 'Sewa busana kebaya pastel modern.',
        subPackages: [
          {
            id: 'ananda-kb-1',
            name: 'Paket 1 — Kebaya Pastel Modern',
            price: 100000,
            colors: ['Sage', 'Nude', 'Silver', 'Dusty Pink'],
            sizes: ['S', 'M', 'L', 'XL'],
            features: [
              'Pilihan Warna: Sage, Nude, Silver, Pink Pastel',
              'Termasuk Jarik / Rok Batik Modern',
              'Ukuran S, M, L, XL',
            ],
          },
        ],
      },
      {
        id: 'ananda-hijabdo',
        name: 'Hijabdo',
        iconType: 'hairdo',
        description: 'Layanan penataan jilbab clean look ala selebgram.',
        subPackages: [
          {
            id: 'ananda-hj-1',
            name: 'Paket 1 — Clean Girl Hijab Styling',
            price: 50000,
            duration: '20 Menit',
            features: [
              'Pashmina Silk / Segiempat Paris Rapi Tegak',
              'Bentuk Wajah Tirus & Bersih di Kamera',
            ],
          },
          {
            id: 'ananda-hj-2',
            name: 'Paket 2 — Creative Layering Hijab',
            price: 85000,
            duration: '35 Menit',
            features: [
              'Kreasi Hijab Silang / Turban Wisuda Modern',
              'Free Bobby Pins & Hairspray Strong Hold',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'masaya',
    name: 'By Masaya',
    tagline: 'Editorial & Bold Glamour Specialist',
    coverImage: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80',
    portfolioImages: [
      'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=700&q=85',
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=700&q=85',
      'https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?auto=format&fit=crop&w=700&q=85',
    ],
    categories: [
      {
        id: 'masaya-pass-foto',
        name: 'Pass Foto',
        iconType: 'camera',
        description: 'Tampilan tegas berkarakter dengan shading presisi tinggi.',
        subPackages: [
          {
            id: 'masaya-pf-1',
            name: 'Paket 1 — Sculpted ID Look',
            price: 85000,
            duration: '30 Menit',
            features: ['Contour Wajah Tajam & Matte', 'Rapikan Alis & Natural Lips'],
          },
        ],
      },
      {
        id: 'masaya-wedding',
        name: 'Wedding',
        iconType: 'wedding',
        description: 'Riasan pengantin bold glamour bergaya kerajaan.',
        subPackages: [
          {
            id: 'masaya-wd-1',
            name: 'Paket 1 — Royal Bold Bride',
            price: 650000,
            duration: '100 Menit',
            features: ['Full Airbrush Luxury Finish Waterproof', 'Full Sanggul Paes / Hijabdo Pengantin Mewah'],
          },
        ],
      },
      {
        id: 'masaya-grad-indoor',
        name: 'Graduation Indoor',
        iconType: 'graduation',
        description: 'Tampilan wisuda tegas, berkarakter, dan mewah di hadapan lensa kamera studio.',
        subPackages: [
          {
            id: 'masaya-gi-1',
            name: 'Paket 1 — Velvet Matte Wisuda',
            price: 185000,
            duration: '45 Menit',
            features: [
              'Velvet Matte Complexion Khusus Tipe Kulit Berminyak',
              'Bulu Mata Natural Wisuda 1 Layer',
              'Hairdo / Hijabdo Standar Wisuda Rapi',
            ],
          },
          {
            id: 'masaya-gi-2',
            name: 'Paket 2 — Bold Glamour Wisuda',
            price: 260000,
            duration: '60 Menit',
            badge: 'Favorite',
            features: [
              'High Coverage Sculpted Contour & Bold Eyelook',
              'Double Eyelashes Dramatic Fluffy Look',
              'Hijabdo Kreasi Editorial / Sanggul Modern Berkelas',
            ],
          },
        ],
      },
      {
        id: 'masaya-grad-outdoor',
        name: 'Graduation Outdoor',
        iconType: 'outdoor',
        description: 'Riasan tebal berkarakter yang tidak mudah pudar oleh keringat luar ruangan.',
        subPackages: [
          {
            id: 'masaya-go-1',
            name: 'Paket 1 — Outdoor High Glam',
            price: 220000,
            duration: '50 Menit',
            features: ['Heavy Duty Base Anti-Keringat', 'Bold Eyelashes Tahan Angin'],
          },
        ],
      },
      {
        id: 'masaya-prewed-indoor',
        name: 'Prewedding Indoor',
        iconType: 'prewedding',
        description: 'Riasan editorial pencahayaan dramatis studio.',
        subPackages: [
          {
            id: 'masaya-pwi-1',
            name: 'Paket 1 — Studio Editorial Drama',
            price: 330000,
            duration: '60 Menit',
            features: ['Contour Tajam Studio', 'Hairdo / Hijabdo Chic'],
          },
        ],
      },
      {
        id: 'masaya-prewed-outdoor',
        name: 'Prewedding Outdoor',
        iconType: 'outdoor',
        description: 'Foto prewedding konsep megah di alam bebas.',
        subPackages: [
          {
            id: 'masaya-pwo-1',
            name: 'Paket 1 — Majestic Outdoor Prewed',
            price: 450000,
            duration: '80 Menit',
            features: ['Waterproof Extreme', 'Standby Touch Up di Lokasi'],
          },
        ],
      },
      {
        id: 'masaya-kebaya',
        name: 'Kebaya',
        iconType: 'kebaya',
        description: 'Kebaya brokat berpayet mewah.',
        subPackages: [
          {
            id: 'masaya-kb-1',
            name: 'Paket 1 — Kebaya Glamour Brokat',
            price: 120000,
            colors: ['Maroon', 'Black', 'Gold', 'Navy'],
            sizes: ['S', 'M', 'L', 'XL', 'XXL'],
            features: ['Pilihan Warna: Maroon, Black, Gold, Navy', 'Lengkap dengan Jarik & Manset'],
          },
        ],
      },
      {
        id: 'masaya-hijabdo',
        name: 'Hijabdo',
        iconType: 'hairdo',
        description: 'Styling hijab tegas berturban atau berselendang mewah.',
        subPackages: [
          {
            id: 'masaya-hj-1',
            name: 'Paket 1 — Bold Modern Hijabdo',
            price: 60000,
            duration: '25 Menit',
            features: ['Gaya Turban / Silang Bersudut Tajam', 'Free Pins & Hold Spray'],
          },
        ],
      },
    ],
  },
  {
    id: 'tiwi',
    name: 'By Tiwi',
    tagline: 'Master Hair Styling, Updo & Hijabdo Artistry',
    coverImage: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80',
    portfolioImages: [
      'https://images.unsplash.com/photo-1512316609839-ce289d3eba0a?auto=format&fit=crop&w=700&q=85',
      'https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&w=700&q=85',
      'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=700&q=85',
    ],
    categories: [
      {
        id: 'tiwi-hairdo',
        name: 'Hairdo',
        iconType: 'hairdo',
        description: 'Penataan rambut profesional dari curly natural hingga sanggul wisuda modern.',
        subPackages: [
          {
            id: 'tiwi-hd-1',
            name: 'Paket 1 — Blow Dry & Natural Curls',
            price: 60000,
            duration: '25 Menit',
            features: [
              'Catok Curly / Blow Natural Volume Bouncy',
              'Heat Protection Serum & Vitamin Rambut',
              'Ketahanan Hair Styling dengan Soft Mist',
            ],
          },
          {
            id: 'tiwi-hd-2',
            name: 'Paket 2 — Modern Updo & Sanggul Wisuda',
            price: 95000,
            duration: '40 Menit',
            badge: 'Best Seller',
            features: [
              'Sanggul Modern / Korean Low Bun / Half-Up Braided',
              'Free Hairnet, Bobby Pins & Hairspray Tahan Seharian',
              'Pemasangan Sirkam, Tiara, atau Bunga Rambut',
            ],
          },
        ],
      },
      {
        id: 'tiwi-hijabdo',
        name: 'Hijabdo',
        iconType: 'hairdo',
        description: 'Bentuk jilbab simetris, tegak rapi dan membingkai wajah dengan proporsional.',
        subPackages: [
          {
            id: 'tiwi-hj-1',
            name: 'Paket 1 — Clean & Formal Hijabdo',
            price: 50000,
            duration: '15 Menit',
            features: [
              'Bentuk Wajah Proporsional & Ramping di Kamera',
              'Pashmina Silk / Segiempat Paris Rapi Tanpa Kusut',
              'Jarum Pentul & Inner Hijab Anti-Geser',
            ],
          },
          {
            id: 'tiwi-hj-2',
            name: 'Paket 2 — Creative Graduation & Wedding Hijabdo',
            price: 85000,
            duration: '30 Menit',
            badge: 'Favorit',
            features: [
              'Hijab Layering Mewah, Veil / Selendang Styling Anggun',
              'Pemasangan Bros, Mahkota, atau Aksesoris Kepala',
              'Garansi Bentuk Hijab Tidak Berubah Selama Sesi Foto',
            ],
          },
        ],
      },
    ],
  },
];

// Helper icon renderer
const renderIcon = (type?: string) => {
  switch (type) {
    case 'camera':
      return <Camera className="w-4 h-4 text-[#5C725A]" />;
    case 'wedding':
      return <Heart className="w-4 h-4 text-[#5C725A]" />;
    case 'graduation':
      return <GraduationCap className="w-4 h-4 text-[#5C725A]" />;
    case 'outdoor':
      return <Sun className="w-4 h-4 text-[#5C725A]" />;
    case 'prewedding':
      return <Sparkles className="w-4 h-4 text-[#5C725A]" />;
    case 'kebaya':
      return <Shirt className="w-4 h-4 text-[#5C725A]" />;
    case 'hairdo':
      return <Scissors className="w-4 h-4 text-[#5C725A]" />;
    default:
      return <Sparkles className="w-4 h-4 text-[#5C725A]" />;
  }
};

interface MUAPricelistModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems?: Array<{
    id: string;
    category: 'MUA' | 'CETAK' | 'BINGKAI';
    itemName: string;
    vendor?: string;
    price: number;
    qty: number;
  }>;
  onAddExtraItem?: (item: {
    id: string;
    category: 'MUA' | 'CETAK' | 'BINGKAI';
    itemName: string;
    vendor?: string;
    price: number;
    qty: number;
  }) => void;
  onRemoveExtraItem?: (id: string) => void;
  onUpdateQty?: (id: string, nextQty: number) => void;
  onOpenExtraCheckout?: () => void;
}

// Helper membuat ID item keranjang sub-paket yang konsisten & unik per varian
export const getPackageItemId = (
  vendorName: string,
  subPackageId: string,
  hasVariants: boolean,
  color?: string,
  size?: string
): string => {
  const vPrefix = (vendorName || '').toLowerCase().replace(/\s+/g, '-');
  if (hasVariants) {
    const c = (color || 'std').toLowerCase().replace(/\s+/g, '-');
    const s = (size || 'std').toLowerCase().replace(/\s+/g, '-');
    return `${vPrefix}-${subPackageId}-${c}-${s}`;
  }
  return `${vPrefix}-${subPackageId}`;
};

export const MUAPricelistModal: React.FC<MUAPricelistModalProps> = ({
  isOpen,
  onClose,
  cartItems = [],
  onAddExtraItem,
  onRemoveExtraItem,
  onUpdateQty,
  onOpenExtraCheckout,
}) => {
  const studioConfig = useStudioConfig();
  const activeVendorsData = Array.isArray((studioConfig as any)?.muaVendors)
    ? ((studioConfig as any).muaVendors as MuaVendorDefinition[])
    : MUA_VENDORS;
  const activeKebayaCatalogData = ((studioConfig as any)?.kebayaColorCatalog as Record<string, KebayaColorInfo>) || KEBAYA_COLOR_CATALOG;
  useEscapeKey(isOpen, onClose);
  // Step 1: Active Popup Vendor (store vendor id or name so live renames keep popup open)
  const [activePopupVendor, setActivePopupVendor] = useState<string | null>(null);

  // Active vendor object based on activePopupVendor (match by id first, fallback to name)
  const currentPopupVendor =
    activeVendorsData.find(
      (v) =>
        (v.id && v.id === activePopupVendor) ||
        (v.name || '').toLowerCase() === (activePopupVendor || '').toLowerCase()
    ) || null;

  // Step 2 & 3: Accordion state for category (e.g. "novita-pass-foto")
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(null);
  const [isVendorTaglineExpanded, setIsVendorTaglineExpanded] = useState<boolean>(false);

  // Temporary visual feedback when a sub-package is added to cart
  const [addedPackageId, setAddedPackageId] = useState<string | null>(null);

  // Kebaya preview modal: holds active preview color, package context, and available colors
  const [previewKebayaModal, setPreviewKebayaModal] = useState<{
    color: string;
    pkgId: string;
    pkgName: string;
    availableColors: string[];
    vendorName?: string;
  } | null>(null);

  const [previewKebayaPhotoIdx, setPreviewKebayaPhotoIdx] = useState<number>(0);

  // Size chart guide modal
  const [isSizeChartOpen, setIsSizeChartOpen] = useState<boolean>(false);

  // Lightbox preview untuk foto portofolio kategori MUA
  const [previewPortfolioImg, setPreviewPortfolioImg] = useState<string | null>(null);
  const [previewImageContext, setPreviewImageContext] = useState<{ title?: string; images: string[] } | null>(null);

  // Kebaya selection state: pkgId -> { color: string, size: string }
  const [kebayaSelections, setKebayaSelections] = useState<Record<string, { color: string; size: string }>>({});

  const getSelectedColor = (pkg: MuaSubPackage) => {
    if (kebayaSelections[pkg.id]?.color) {
      return kebayaSelections[pkg.id].color;
    }
    return pkg.colors && pkg.colors.length > 0 ? pkg.colors[0] : 'Sage';
  };

  const getSelectedSize = (pkg: MuaSubPackage) => {
    const selectedColor = getSelectedColor(pkg);
    const vendorKebaya = currentPopupVendor?.kebayas?.find((k) => k.name.toLowerCase() === selectedColor.toLowerCase());
    const rawSelected = kebayaSelections[pkg.id]?.size;

    if (rawSelected && (!vendorKebaya?.stock || (vendorKebaya.stock[rawSelected] ?? 1) > 0)) {
      return rawSelected;
    }

    if (pkg.sizes && pkg.sizes.length > 0) {
      if (vendorKebaya?.stock) {
        const firstInStock = pkg.sizes.find((s) => (vendorKebaya.stock?.[s] ?? 0) > 0);
        if (firstInStock) return firstInStock;
      }
      return pkg.sizes[0];
    }
    return 'M';
  };

  const handleSelectKebayaColor = (pkgId: string, color: string) => {
    setKebayaSelections((prev) => ({
      ...prev,
      [pkgId]: {
        color,
        size: prev[pkgId]?.size || 'M',
      },
    }));
  };

  const handleSelectKebayaSize = (pkgId: string, size: string) => {
    setKebayaSelections((prev) => ({
      ...prev,
      [pkgId]: {
        color: prev[pkgId]?.color || 'Sage',
        size,
      },
    }));
  };

  // Handler klik vendor dari grid
  const handleOpenVendorPopup = (vendorKey: string) => {
    setActivePopupVendor(vendorKey);
    // Semua kategori berstatus tertutup di awal, hanya terbuka ketika ditekan oleh pengguna
    setExpandedCategoryId(null);
    setIsVendorTaglineExpanded(false);
  };

  // Handler toggle accordion kategori (dengan auto-scroll halus agar sub-paket terlihat jelas)
  const handleToggleCategory = (categoryId: string) => {
    setExpandedCategoryId((prev) => {
      const next = prev === categoryId ? null : categoryId;
      if (next) {
        setTimeout(() => {
          const el = document.getElementById('popup-cat-' + categoryId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }, 80);
      }
      return next;
    });
  };

  // Handler tambah sub-paket ke keranjang
  const handleAddSubPackageToCart = (
    vendorName: string,
    categoryName: string,
    subPackage: MuaSubPackage
  ) => {
    if (!onAddExtraItem) return;

    const hasVariants = Boolean(
      (subPackage.colors && subPackage.colors.length > 0) ||
      (subPackage.sizes && subPackage.sizes.length > 0)
    );

    const selectedColor = getSelectedColor(subPackage);
    const selectedSize = getSelectedSize(subPackage);

    const itemId = getPackageItemId(
      vendorName,
      subPackage.id,
      hasVariants,
      selectedColor,
      selectedSize
    );

    const displayName = hasVariants
      ? `${subPackage.name} (Warna: ${selectedColor}, Size: ${selectedSize})`
      : `${subPackage.name} (${categoryName})`;

    onAddExtraItem({
      id: itemId,
      category: 'MUA',
      itemName: displayName,
      vendor: vendorName,
      price: subPackage.price,
      qty: 1,
    });

    // Umpan balik tombol
    setAddedPackageId(subPackage.id);
    setTimeout(() => {
      setAddedPackageId((cur) => (cur === subPackage.id ? null : cur));
    }, 1800);
  };

  // Handler batalkan / hapus sub-paket dari keranjang
  const handleRemoveSubPackageFromCart = (itemId: string) => {
    if (onRemoveExtraItem) {
      onRemoveExtraItem(itemId);
    }
  };

  // Handler kurangi kuantitas sub-paket
  const handleDecreaseSubPackageQty = (itemId: string, currentQty: number) => {
    if (currentQty <= 1) {
      if (onRemoveExtraItem) {
        onRemoveExtraItem(itemId);
      }
    } else {
      if (onUpdateQty) {
        onUpdateQty(itemId, currentQty - 1);
      }
    }
  };

  const muaCartTotal = (cartItems || []).reduce(
    (sum, item) => sum + (item?.price || 0) * (item?.qty || 1),
    0
  );

  const handleGoToCheckout = () => {
    if (cartItems.length === 0) return;
    setActivePopupVendor(null);
    if (onOpenExtraCheckout) onOpenExtraCheckout();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-0 sm:p-4 animate-modal-backdrop">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pricelist MUA, Kebaya, Hairdo dan Hijabdo"
        className="flex max-h-[94vh] w-full max-w-[min(94vw,980px)] flex-col overflow-hidden rounded-t-3xl border border-[#E7E0D9] bg-[#FDFBF7] shadow-2xl sm:rounded-2xl animate-modal-panel"
      >
        {/* ========================================================================= */}
        {/* HEADER UTAMA */}
        {/* ========================================================================= */}
        <div className="sticky top-0 z-20 shrink-0 border-b border-[#E8DDD6] bg-[#FDFBF7] px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate font-serif text-sm sm:text-base md:text-lg font-bold uppercase tracking-wide text-[#2E2E2E]">
                PRICELIST MUA, KEBAYA, HAIRDO & HIJABDO
              </h3>
              <p className="text-[10.5px] font-sans uppercase tracking-[0.14em] text-[#465B45] font-semibold mt-0.5">
                Layanan rias & busana pilihan Hamasa.Pict
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pricelist MUA dan Kebaya"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#2D2D2D] px-4 py-1.5 text-[11px] font-serif font-bold uppercase tracking-[0.14em] text-white shadow-sm transition-colors hover:bg-[#1a1a1a] motion-press"
            >
              <X className="w-4 h-4" />
              <span>Tutup</span>
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* BODY UTAMA: CAROUSEL & GRID VENDOR */}
        {/* ========================================================================= */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-[#F7F4F1] overscroll-contain">
          {/* A. CAROUSEL PORTOFOLIO */}
          <section className="px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-5 border-b border-[#EAE2DC]/60">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono font-bold uppercase tracking-[0.16em] text-[#465B45]">
                  Hasil Makeup & Styling
                </p>
                <h4 className="mt-1 font-serif text-xl sm:text-2xl font-bold leading-tight tracking-tight text-[#2E2E2E]">
                  Inspirasi MUA, Kebaya, Hairdo & Hijabdo
                </h4>
              </div>
              <span className="text-[11px] font-sans text-stone-600 bg-white px-2.5 py-1 rounded-full border border-[#E8DDD6]">
                Geser ke samping
              </span>
            </div>

            <div className="mt-3.5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 no-scrollbar">
              {activeVendorsData.map((vendor) => (
                <button
                  key={vendor.id}
                  type="button"
                  onClick={() => handleOpenVendorPopup(vendor.id || vendor.name)}
                  className="group relative min-w-[200px] sm:min-w-[230px] snap-start overflow-hidden rounded-2xl border border-[#E2D9D3] bg-white shadow-xs text-left motion-card"
                >
                  <div className="relative h-[260px] sm:h-[300px] overflow-hidden">
                    <img
                      src={vendor.coverImage}
                      alt={vendor.name}
                      width={320}
                      height={420}
                      className="w-full h-full object-cover motion-img-zoom"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-3">
                      <span className="inline-block rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-[0.12em] text-[#2E2E2E]">
                        {vendor.name}
                      </span>
                      <p className="text-[11px] text-stone-200 line-clamp-1 mt-1 font-sans">
                        {vendor.tagline}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* B. GRID 4 TOMBOL VENDOR */}
          <section className="px-4 py-4 sm:px-6 sm:py-5">
            <div className="rounded-2xl border border-[#E8DDD6] bg-[#F4EFEA] p-4 sm:p-5">
              <div className="mb-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#465B45]">
                    Pricelist Detail
                  </p>
                  <h5 className="font-serif text-lg sm:text-xl font-bold uppercase text-[#2E2E2E] mt-1">
                    Vendor & Layanan
                  </h5>
                </div>
                <span className="rounded-full bg-white border border-[#EAE0D8] px-3 py-1 text-[10.5px] font-mono font-bold uppercase tracking-[0.1em] text-[#2E2E2E]">
                  {activeVendorsData.length} vendor
                </span>
              </div>

              {/* Grid 4 Vendor */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {activeVendorsData.map((vendor) => (
                  <button
                    key={vendor.id}
                    type="button"
                    onClick={() => handleOpenVendorPopup(vendor.id || vendor.name)}
                    className="group flex min-h-24 sm:min-h-28 flex-col items-center justify-center rounded-xl border border-[#D8CEC7] bg-[#FDFBF7] p-3 text-center shadow-xs motion-card hover:border-[#465B45] hover:bg-white sm:rounded-2xl sm:p-6"
                  >
                    <div className="font-serif text-lg sm:text-xl font-bold uppercase leading-tight tracking-wide text-[#2E2E2E] group-hover:text-[#1d1d1d]">
                      {vendor.name}
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-[#465B45] mt-1">
                      {(vendor.categories || []).length} Kategori Layanan
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* ========================================================================= */}
        {/* FOOTER MODAL UTAMA */}
        {/* ========================================================================= */}
        <div className="sticky bottom-0 left-0 right-0 z-10 border-t border-[#DAD0C8] bg-[#2B2F33] px-4 py-3 sm:px-6 sm:py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#3A3A3A] bg-[#222222] px-4 py-2.5 text-xs font-serif font-bold uppercase tracking-[0.12em] text-white shadow-md transition-colors hover:bg-[#161616] motion-press sm:gap-3 sm:px-5 sm:py-3 sm:text-sm"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Tutup & Kembali ke Beranda</span>
          </button>
        </div>

        {/* ========================================================================= */}
        {/* POPUP DETAIL VENDOR */}
        {/* ========================================================================= */}
        {currentPopupVendor && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-3 sm:p-4 animate-modal-backdrop">
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Detail vendor ${currentPopupVendor.name}`}
              className="relative flex max-h-[92vh] w-full max-w-lg flex-col rounded-2xl border border-[#E8DDD6] bg-white shadow-2xl overflow-hidden animate-modal-panel"
            >
              {/* Tombol Tutup X Popup */}
              <button
                type="button"
                onClick={() => setActivePopupVendor(null)}
                className="absolute right-3 top-3 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#2E2E2E] border border-[#E8DDD6] hover:bg-[#F2E9E4] shadow-md transition-colors motion-press cursor-pointer"
                aria-label="Tutup popup"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Satu scrollable container terpadu: Detail Vendor + Daftar Paket ikut ter-scroll bersamaan */}
              <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 overscroll-contain">
                {/* Portofolio Carousel Vendor & Detail Profil di Atas */}
                <div className="pr-10">
                <div className="mb-3.5 h-36 sm:h-44 flex snap-x gap-2.5 overflow-x-auto pb-2 no-scrollbar">
                  {(currentPopupVendor.portfolioImages || []).map((image, index) => (
                    <button
                      key={`${currentPopupVendor.id}-portfolio-${index}`}
                      type="button"
                      onClick={() => {
                        setPreviewPortfolioImg(image);
                        setPreviewImageContext({
                          title: currentPopupVendor.name,
                          images: currentPopupVendor.portfolioImages || []
                        });
                      }}
                      className="group relative h-full w-auto shrink-0 snap-center rounded-xl overflow-hidden border border-[#E8DDD6] shadow-xs cursor-pointer transition-all hover:border-[#465B45] hover:shadow-md"
                      title="Klik untuk melihat foto lebih besar"
                    >
                      <img
                        src={image}
                        alt={`Portofolio ${currentPopupVendor.name} ${index + 1}`}
                        width={240}
                        height={240}
                        className="h-full w-auto object-cover motion-img-zoom"
                      />
                      <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="rounded-full bg-black/80 px-2.5 py-1 text-white shadow-md flex items-center gap-1 text-[10px] font-mono font-bold">
                          <Eye className="w-3.5 h-3.5 text-[#A9BCA7]" aria-hidden="true" />
                          <span>Lihat Foto</span>
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
                <h4 className="font-serif text-2xl sm:text-3xl font-black uppercase text-[#2E2E2E] leading-none">
                  {currentPopupVendor.name}
                </h4>
                {currentPopupVendor.tagline && (
                  <div className="mt-2.5">
                    <p
                      className={`text-xs sm:text-[13px] font-sans text-stone-600 text-justify leading-relaxed whitespace-pre-line ${
                        !isVendorTaglineExpanded && currentPopupVendor.tagline.length > 200
                          ? 'line-clamp-3'
                          : ''
                      }`}
                    >
                      {currentPopupVendor.tagline.replace(/\s*—\s*Klik foto untuk melihat detail[^\n]*/gi, '')}
                    </p>
                    {currentPopupVendor.tagline.length > 200 && (
                      <button
                        type="button"
                        onClick={() => setIsVendorTaglineExpanded((prev) => !prev)}
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-serif font-bold text-[#5C725A] hover:text-[#465744] hover:underline cursor-pointer"
                      >
                        <span>{isVendorTaglineExpanded ? 'Tampilkan Lebih Sedikit ▲' : 'Baca Profil Selengkapnya ▼'}</span>
                      </button>
                    )}
                  </div>
                )}
                <div className="mt-2.5 flex items-center gap-2 text-[11px] text-[#5C725A] font-medium bg-[#5C725A]/8 px-3 py-1.5 rounded-lg border border-[#5C725A]/15">
                  <span className="text-xs shrink-0">💡</span>
                  <span>Klik foto untuk melihat galeri detail, atau pilih kategori di bawah untuk melihat pilihan sub-paket.</span>
                </div>
              </div>

              {/* ===================================================================== */}
              {/* DAFTAR KATEGORI LAYANAN DENGAN ACCORDION SUB-PAKET */}
                {/* Contoh: PASS FOTO di-klik -> muncul Paket 1, Paket 2, Paket 3 */}
                {/* ===================================================================== */}
                <div className="mt-4 space-y-2.5">
                  {(currentPopupVendor.categories || []).map((category) => {
                    const isExpanded = expandedCategoryId === category.id;

                    return (
                      <div
                        id={'popup-cat-' + category.id}
                        key={category.id}
                      className={`overflow-hidden rounded-xl border transition-all duration-200 ${
                        isExpanded
                          ? 'border-[#5C725A] bg-[#FAF7F2] shadow-xs'
                          : 'border-[#EAE0D8] bg-[#F9F7F5] hover:border-[#D1C6BD]'
                      }`}
                    >
                      {/* TOMBOL HEADER KATEGORI (ACCORDION TRIGGER) */}
                      <button
                        type="button"
                        onClick={() => handleToggleCategory(category.id)}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 p-3.5 text-left transition-colors select-none"
                        aria-expanded={isExpanded}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                              isExpanded
                                ? 'border-[#5C725A] bg-[#5C725A] text-white'
                                : 'border-[#E8DDD6] bg-white text-[#5C725A]'
                            }`}
                          >
                            {renderIcon(category.iconType)}
                          </div>
                          <div className="min-w-0">
                            <span className="font-serif text-sm sm:text-base font-black uppercase tracking-wide text-[#2E2E2E] block">
                              {category.name}
                            </span>
                            <span className="text-[10px] font-mono text-stone-500">
                              {(category.subPackages || []).length} Pilihan Sub-Paket
                            </span>
                          </div>
                        </div>

                        {/* Chevron Icon Berputar */}
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[9px] font-mono font-bold uppercase text-[#5C725A] bg-white px-2 py-0.5 rounded-full border border-[#E8DDD6]">
                            {isExpanded ? 'Tutup' : 'Lihat Paket'}
                          </span>
                          <div
                            className={`flex h-6 w-6 items-center justify-center rounded-full border border-[#E8DDD6] bg-white text-[#2E2E2E] transition-transform duration-300 ${
                              isExpanded ? 'rotate-180 bg-[#5C725A] text-white border-[#5C725A]' : ''
                            }`}
                          >
                            <ChevronDown className="h-3.5 w-3.5" />
                          </div>
                        </div>
                      </button>

                      {/* ============================================================= */}
                      {/* KONTEN EXPANDED: SUB-PAKET (PAKET 1, PAKET 2, PAKET 3, DST) */}
                      {/* ============================================================= */}
                      {isExpanded && (
                        <div className="border-t border-[#EAE2DC] px-3 pb-3 pt-2 sm:px-4 sm:pb-4">
                          {/* Garis batas indentasi hierarki level 3 */}
                          <div className="border-l-3 border-[#5C725A] pl-3 space-y-2.5">
                            {/* Foto Portofolio Kategori MUA (Mendukung 1 atau Banyak Foto) */}
                            {(() => {
                              const categoryImages = (category.portfolioImages && category.portfolioImages.length > 0)
                                ? category.portfolioImages.filter(Boolean)
                                : (category.portfolioImage ? [category.portfolioImage] : []);

                              if (categoryImages.length === 0) return null;

                              if (categoryImages.length === 1) {
                                const singleImg = categoryImages[0];
                                return (
                                  <div className="mb-3 flex justify-center">
                                    <div
                                      onClick={() => {
                                        setPreviewPortfolioImg(singleImg);
                                        setPreviewImageContext({
                                          title: `Hasil Portofolio ${category.name}`,
                                          images: categoryImages
                                        });
                                      }}
                                      className="relative h-48 sm:h-56 w-auto max-w-xs sm:max-w-sm overflow-hidden rounded-xl border border-[#EAE2DC] bg-[#1E1E1E]/5 shadow-xs flex items-center justify-center cursor-pointer group hover:border-[#5C725A] transition-colors"
                                      title="Klik untuk melihat foto ukuran penuh"
                                    >
                                      <img
                                        src={singleImg}
                                        alt={`Portofolio ${category.name}`}
                                        className="h-full w-auto max-w-full object-contain mx-auto block group-hover:scale-105 transition-transform duration-300"
                                        loading="lazy"
                                      />
                                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                                      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-center pointer-events-none">
                                        <span className="bg-[#2A2A2A]/90 text-white border border-white/20 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold flex items-center gap-1 shadow-sm">
                                          <Camera className="w-3 h-3 text-[#A9BCA7]" aria-hidden="true" />
                                          <span>Hasil Portofolio {category.name}</span>
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              }

                              return (
                                <div className="mb-3.5">
                                  <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[#465B45] flex items-center gap-1">
                                      <Camera className="w-3 h-3" aria-hidden="true" />
                                      <span>Portofolio Hasil Rias {category.name} ({categoryImages.length} Foto)</span>
                                    </span>
                                    <span className="text-[10px] text-stone-600 font-sans">Geser untuk melihat semua foto</span>
                                  </div>
                                  <div className="h-36 sm:h-44 flex snap-x gap-2.5 overflow-x-auto pb-1.5 no-scrollbar">
                                    {categoryImages.map((image, catImgIdx) => (
                                      <button
                                        key={`cat-${category.id}-img-${catImgIdx}`}
                                        type="button"
                                        onClick={() => {
                                          setPreviewPortfolioImg(image);
                                          setPreviewImageContext({
                                            title: `Hasil Portofolio ${category.name}`,
                                            images: categoryImages
                                          });
                                        }}
                                        className="group relative h-full w-auto shrink-0 snap-center rounded-xl overflow-hidden border border-[#E8DDD6] shadow-xs cursor-pointer transition-all hover:border-[#465B45] hover:shadow-md"
                                        title="Klik untuk melihat foto lebih besar"
                                      >
                                        <img
                                          src={image}
                                          alt={`Portofolio ${category.name} ${catImgIdx + 1}`}
                                          width={240}
                                          height={240}
                                          className="h-full w-auto object-cover motion-img-zoom"
                                          loading="lazy"
                                        />
                                        <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                          <span className="rounded-full bg-black/80 px-2.5 py-1 text-white shadow-md flex items-center gap-1 text-[10px] font-mono font-bold">
                                            <Eye className="w-3 h-3 text-[#A9BCA7]" aria-hidden="true" />
                                            <span>Lihat Foto</span>
                                          </span>
                                        </div>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              );
                            })()}

                            <p className="text-[9px] font-mono font-bold uppercase tracking-[0.16em] text-[#6E856C]">
                              Daftar Sub-Paket {category.name}
                            </p>

                            {(category.subPackages || []).map((pkg) => {
                              const isAdded = addedPackageId === pkg.id;
                              const selectedColor = getSelectedColor(pkg);
                              const selectedSize = getSelectedSize(pkg);
                              const hasColors = Boolean(pkg.colors && pkg.colors.length > 0);
                              const hasSizes = Boolean(pkg.sizes && pkg.sizes.length > 0);
                              const hasVariants = hasColors || hasSizes;

                              const currentItemId = getPackageItemId(
                                currentPopupVendor.name,
                                pkg.id,
                                hasVariants,
                                selectedColor,
                                selectedSize
                              );

                              const vPkgPrefix = `${(currentPopupVendor.name || '').toLowerCase().replace(/\s+/g, '-')}-${pkg.id}`;

                              const cartEntry = (cartItems || []).find(
                                (item) =>
                                  item &&
                                  (item.id === currentItemId ||
                                    item.id === vPkgPrefix ||
                                    item.id === pkg.id)
                              );

                              const otherPkgCartEntries = (cartItems || []).filter((item) => {
                                if (!item || typeof item.id !== 'string') return false;
                                const matchesPkg = item.id.startsWith(vPkgPrefix) || item.id.startsWith(pkg.id);
                                return matchesPkg && item.id !== (cartEntry?.id || currentItemId);
                              });

                              return (
                                <div
                                  key={pkg.id}
                                  className="rounded-xl border border-[#E8DDD6] bg-white p-3 shadow-2xs transition-all hover:border-[#5C725A] hover:shadow-xs"
                                >
                                  {/* Baris Atas: Judul Paket & Harga */}
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <h6 className="font-serif text-sm font-black text-[#2E2E2E]">
                                          {pkg.name}
                                        </h6>
                                        {pkg.badge && (
                                          <span className="rounded-full bg-[#5C725A] text-white px-1.5 py-0.2 text-[8px] font-mono font-bold uppercase tracking-wider">
                                            {pkg.badge}
                                          </span>
                                        )}
                                      </div>
                                      {pkg.duration && (
                                        <span className="inline-flex items-center gap-1 text-[9px] font-mono text-stone-500 mt-0.5">
                                          <Clock className="w-2.5 h-2.5 text-[#5C725A]" />
                                          <span>Estimasi {pkg.duration}</span>
                                        </span>
                                      )}
                                    </div>

                                    {/* Harga */}
                                    <div className="text-right shrink-0">
                                      <span className="text-[9px] font-mono font-bold text-stone-500 uppercase block">
                                        Harga
                                      </span>
                                      <div className="flex items-baseline gap-0.5 justify-end">
                                        <span className="text-[10px] font-mono font-bold text-[#5C725A]">
                                          Rp
                                        </span>
                                        <span className="font-mono text-sm sm:text-base font-black text-[#2E2E2E]">
                                          {(Number(pkg.price) || 0).toLocaleString('id-ID')}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Detail Fasilitas / Item yang didapatkan */}
                                  <div className="mt-2 space-y-1 border-t border-[#F2ECE7] pt-2">
                                    {(pkg.features || []).map((feature, fIdx) => (
                                      <div
                                        key={fIdx}
                                        className="flex items-start gap-1.5 text-[11px] font-sans text-stone-700 leading-tight"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#5C725A] mt-0.5" />
                                        <span>{feature}</span>
                                      </div>
                                    ))}
                                  </div>

                                  {/* SECTION PILIH VARIAN WARNA & UKURAN KEBAYA (SHOPEE STYLE LUXURY) */}
                                  {(hasColors || hasSizes) && (
                                    <div className="mt-2.5 space-y-2.5 rounded-xl border border-[#E8DDD6] bg-[#FAF8F5] p-2.5 sm:p-3">
                                      {/* PILIH WARNA */}
                                      {hasColors && pkg.colors && (
                                        <div>
                                          <div className="mb-2 flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-1.5 min-w-0">
                                              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2E2E2E]">
                                                Warna:
                                              </span>
                                              <span className="rounded-full bg-[#5C725A]/15 px-2 py-0.5 text-[10px] font-mono font-bold text-[#5C725A] truncate">
                                                {selectedColor}
                                              </span>
                                            </div>

                                            {/* Tombol Lihat Contoh Baju */}
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setPreviewKebayaModal({
                                                  color: selectedColor,
                                                  pkgId: pkg.id,
                                                  pkgName: pkg.name,
                                                  availableColors: pkg.colors || [],
                                                  vendorName: currentPopupVendor?.name,
                                                })
                                              }
                                              className="inline-flex items-center gap-1 rounded-full border border-[#DCD3CB] bg-white px-2 py-0.5 text-[9px] sm:text-[10px] font-sans font-bold text-[#5C725A] hover:bg-[#F2E9E4] transition-colors shadow-2xs shrink-0 cursor-pointer"
                                            >
                                              <Eye className="w-3 h-3 text-[#5C725A]" />
                                              <span>Lihat Contoh Baju</span>
                                            </button>
                                          </div>

                                          {/* Grid Thumbnail Pilihan Warna ala Shopee (Koleksi Khusus Vendor Ini) */}
                                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                                            {pkg.colors.map((colorName) => {
                                              const isColorSelected = selectedColor === colorName;
                                              const vendorKebaya = currentPopupVendor?.kebayas?.find((k) => k.name.toLowerCase() === colorName.toLowerCase());
                                              const colorInfo = vendorKebaya || activeKebayaCatalogData[colorName] || KEBAYA_COLOR_CATALOG[colorName];
                                              const colorImg = colorInfo?.image || KEBAYA_PREVIEWS[colorName];
                                              const colorHex = colorInfo?.hex || '#999999';
                                              const colorStockTotal = vendorKebaya?.totalStock ?? (vendorKebaya?.stock ? Object.values(vendorKebaya.stock).reduce((a: number, b: any) => a + (Number(b) || 0), 0) : null);

                                              return (
                                                <button
                                                  key={colorName}
                                                  type="button"
                                                  onClick={() => handleSelectKebayaColor(pkg.id, colorName)}
                                                  className={`group flex items-center gap-1.5 rounded-lg border p-1 text-left transition-all cursor-pointer ${
                                                    isColorSelected
                                                      ? 'border-[#5C725A] bg-[#EFF6EE] ring-1.5 ring-[#5C725A] shadow-2xs'
                                                      : 'border-[#E2D8CF] bg-white hover:border-[#5C725A]/60 hover:bg-[#FAF7F2]'
                                                  }`}
                                                >
                                                  {/* Mini Foto Baju */}
                                                  <div className="relative h-7 w-7 sm:h-8 sm:w-8 shrink-0 overflow-hidden rounded-md border border-[#D9CEBF] bg-[#EAE3DC]">
                                                    {colorImg ? (
                                                      <img
                                                        src={colorImg}
                                                        alt={`Kebaya ${colorName}`}
                                                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                                                      />
                                                    ) : (
                                                      <div
                                                        className="h-full w-full"
                                                        style={{ backgroundColor: colorHex }}
                                                      />
                                                    )}
                                                    {/* Dot warna hex di pojok */}
                                                    <span
                                                      className="absolute bottom-0 right-0 h-2 w-2 rounded-tl border-t border-l border-white shadow-2xs"
                                                      style={{ backgroundColor: colorHex }}
                                                    />
                                                  </div>

                                                  <div className="min-w-0 flex-1">
                                                    <span
                                                      className={`block truncate text-[11px] font-sans font-semibold leading-tight ${
                                                        isColorSelected ? 'text-[#2E2E2E]' : 'text-stone-700'
                                                      }`}
                                                    >
                                                      {colorName}
                                                    </span>
                                                    <span className="text-[8px] font-mono text-stone-500 block truncate">
                                                      {vendorKebaya ? (colorStockTotal !== null ? `Stok: ${colorStockTotal} pcs` : (colorInfo?.tag || 'Tersedia')) : (colorInfo?.tag || 'Tersedia')}
                                                    </span>
                                                  </div>

                                                  {isColorSelected && (
                                                    <Check className="h-3 w-3 shrink-0 text-[#5C725A] mr-0.5" />
                                                  )}
                                                </button>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      )}

                                      {/* PILIH UKURAN */}
                                      {hasSizes && pkg.sizes && (
                                        <div className="pt-2 border-t border-[#EDE5DE]">
                                          <div className="mb-1.5 flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-1.5">
                                              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2E2E2E]">
                                                Ukuran:
                                              </span>
                                              <span className="rounded-full bg-[#2E2E2E] px-2 py-0.5 text-[9px] font-mono font-bold text-white">
                                                {selectedSize}
                                              </span>
                                            </div>

                                            {/* Link Tabel Ukuran > */}
                                            <button
                                              type="button"
                                              onClick={() => setIsSizeChartOpen(true)}
                                              className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-[#5C725A] hover:text-[#445542] hover:underline cursor-pointer"
                                            >
                                              <Ruler className="w-3 h-3 text-[#5C725A]" />
                                              <span>Tabel Ukuran &gt;</span>
                                            </button>
                                          </div>

                                          {/* Button Row Pilihan Ukuran dengan Pengecekan Stok per Vendor */}
                                          <div className="flex flex-wrap gap-1.5">
                                            {pkg.sizes.map((size) => {
                                              const isSizeSelected = selectedSize === size;
                                              const activeVendorKebaya = currentPopupVendor?.kebayas?.find((k) => k.name.toLowerCase() === selectedColor.toLowerCase());
                                              const sizeStock = activeVendorKebaya?.stock ? activeVendorKebaya.stock[size] : undefined;
                                              const isOutOfStock = sizeStock !== undefined && sizeStock <= 0;

                                              return (
                                                <button
                                                  key={size}
                                                  type="button"
                                                  disabled={isOutOfStock}
                                                  onClick={() => !isOutOfStock && handleSelectKebayaSize(pkg.id, size)}
                                                  className={`flex h-8 min-w-[42px] items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-mono font-bold uppercase transition-all ${
                                                    isOutOfStock
                                                      ? 'border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed line-through opacity-60'
                                                      : isSizeSelected
                                                      ? 'border-[#2E2E2E] bg-[#2E2E2E] text-white shadow-xs cursor-pointer'
                                                      : 'border-[#E2D8CF] bg-white text-stone-700 hover:border-[#5C725A] hover:bg-[#FDFBF7] cursor-pointer'
                                                  }`}
                                                  title={isOutOfStock ? `Ukuran ${size} habis untuk kebaya ${selectedColor}` : `Ukuran ${size}${sizeStock !== undefined ? ` (Sisa: ${sizeStock} pcs)` : ''}`}
                                                >
                                                  <span>{size}</span>
                                                  {sizeStock !== undefined && (
                                                    <span className={`text-[8.5px] font-mono ${isOutOfStock ? 'text-rose-500 font-bold' : isSizeSelected ? 'text-stone-300' : 'text-stone-400'}`}>
                                                      {isOutOfStock ? '(0)' : `(${sizeStock})`}
                                                    </span>
                                                  )}
                                                </button>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {/* Info varian lain di keranjang jika ada */}
                                  {otherPkgCartEntries.length > 0 && (
                                    <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-lg border border-[#E8DDD6] bg-[#FAF8F5] p-2 text-[10px] text-stone-700">
                                      <span className="font-mono font-bold text-[#5C725A]">Varian lain terpilih:</span>
                                      {otherPkgCartEntries.map((otherItem) => {
                                        const rawName = (otherItem && typeof otherItem.itemName === 'string') ? otherItem.itemName : '';
                                        const variantLabel = rawName
                                          ? rawName.replace(pkg.name, '').replace(/[()]/g, '').trim() || 'Varian Terpilih'
                                          : 'Varian Terpilih';

                                        return (
                                          <span
                                            key={otherItem.id}
                                            className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 border border-[#E2D8CF] font-sans font-medium shadow-2xs"
                                          >
                                            <span>{variantLabel} ({otherItem.qty || 1}x)</span>
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveSubPackageFromCart(otherItem.id)}
                                              className="text-stone-400 hover:text-rose-600 transition-colors cursor-pointer"
                                              title="Batalkan varian ini"
                                            >
                                              <X className="w-3 h-3 stroke-[2.5]" />
                                            </button>
                                          </span>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {/* Tombol Aksi Tambah / Batalkan ke Keranjang */}
                                  <div className="mt-2.5 flex items-center justify-between pt-1 gap-2">
                                    {(hasColors || hasSizes) ? (
                                      <div className="text-[10px] font-mono text-stone-500 min-w-0">
                                        <span className="font-semibold text-[#5C725A]">{selectedColor}</span>
                                        <span className="mx-1">•</span>
                                        <span>Size <strong className="text-[#2E2E2E]">{selectedSize}</strong></span>
                                      </div>
                                    ) : <div />}

                                    {cartEntry ? (
                                      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                                        {/* Tombol Membatalkan yang Jelas & Menonjol */}
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveSubPackageFromCart(cartEntry.id || currentItemId)}
                                          className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50/90 px-3 py-1.5 text-[10px] sm:text-[11px] font-serif font-black uppercase tracking-[0.12em] text-rose-700 hover:bg-rose-100 hover:border-rose-400 active:scale-95 transition-all cursor-pointer shadow-2xs"
                                          title="Batalkan pilihan paket ini dari keranjang"
                                        >
                                          <X className="w-3.5 h-3.5 stroke-[2.5] text-rose-600" />
                                          <span>Batalkan</span>
                                        </button>

                                        {/* Stepper Jumlah / Status Terpilih */}
                                        <div className="inline-flex items-center rounded-full border border-[#5C725A] bg-[#EFF6EE] p-0.5 shadow-2xs">
                                          <button
                                            type="button"
                                            onClick={() => handleDecreaseSubPackageQty(cartEntry.id || currentItemId, cartEntry.qty || 1)}
                                            className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full bg-white text-[#2E2E2E] hover:bg-[#FAF7F2] active:scale-90 transition-all cursor-pointer shadow-2xs"
                                            title={(cartEntry.qty || 1) <= 1 ? 'Batalkan paket' : 'Kurangi jumlah'}
                                          >
                                            <Minus className="w-3 h-3 stroke-[2.5]" />
                                          </button>

                                          <div className="px-2 text-center min-w-[48px]">
                                            <span className="text-[11px] font-mono font-bold text-[#5C725A] block leading-none">
                                              {cartEntry.qty || 1}x
                                            </span>
                                            <span className="text-[8px] font-mono font-semibold uppercase text-stone-500 block leading-none mt-0.5">
                                              Dipilih
                                            </span>
                                          </div>

                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleAddSubPackageToCart(
                                                currentPopupVendor.name,
                                                category.name,
                                                pkg
                                              )
                                            }
                                            className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full bg-[#5C725A] text-white hover:bg-[#4E624C] active:scale-90 transition-all cursor-pointer shadow-2xs"
                                            title="Tambah jumlah paket"
                                          >
                                            <Plus className="w-3 h-3 stroke-[2.5]" />
                                          </button>
                                        </div>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleAddSubPackageToCart(
                                            currentPopupVendor.name,
                                            category.name,
                                            pkg
                                          )
                                        }
                                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[10px] sm:text-[11px] font-serif font-black uppercase tracking-[0.14em] transition-all duration-200 active:scale-95 cursor-pointer shrink-0 ${
                                          isAdded
                                            ? 'bg-[#5C725A] text-white shadow-2xs'
                                            : 'bg-[#2E2E2E] text-white hover:bg-[#1a1a1a] shadow-2xs'
                                        }`}
                                      >
                                        {isAdded ? (
                                          <>
                                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                                            <span>Ditambahkan</span>
                                          </>
                                        ) : (
                                          <>
                                            <span>+ Tambah</span>
                                          </>
                                        )}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                    );
                  })}
                </div>
              </div>

              {/* ===================================================================== */}
              {/* RINGKASAN KERANJANG DI POPUP (JIKA SUDAH PILIH PAKET) */}
              {/* Tetap sticky/menetap di bawah modal agar selalu siap checkout */}
              {/* ===================================================================== */}
              {/* ===================================================================== */}
              {cartItems.length > 0 && (
                <div className="shrink-0 border-t border-[#DDE7DF] bg-[#FAF7F2] p-3 sm:px-6 shadow-md z-20">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[9px] font-mono font-bold uppercase tracking-[0.16em] text-[#5C725A] block">
                        Total {cartItems.length} Layanan Dipilih
                      </span>
                      <div className="font-mono text-sm sm:text-base font-black text-[#2E2E2E]">
                        Rp {muaCartTotal.toLocaleString('id-ID')}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoToCheckout}
                      className="rounded-full bg-[#25D366] px-4 py-2 text-[11px] font-serif font-black uppercase tracking-[0.12em] text-white shadow-xs hover:bg-[#1ebc5a] transition-colors"
                    >
                      Lanjut ke Checkout →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL LIHAT CONTOH BAJU KEBAYA (FOTO BESAR & COLOR SWITCHER) */}
        {/* ========================================================================= */}
        {previewKebayaModal && (() => {
          const activeColor = previewKebayaModal.color;
          const vendorKebaya = currentPopupVendor?.kebayas?.find((k) => k.name.toLowerCase() === activeColor.toLowerCase());
          const colorInfo = vendorKebaya || activeKebayaCatalogData[activeColor] || KEBAYA_COLOR_CATALOG[activeColor] || {
            name: activeColor,
            image: KEBAYA_PREVIEWS[activeColor] || KEBAYA_PREVIEWS.Sage,
            hex: '#8FA38D',
            tag: 'Koleksi Studio',
            desc: 'Kebaya modern berpayet timbul anggun untuk sesi foto studio Hamasa.Pict.',
          };

          const kebayaImages: string[] = (vendorKebaya?.images && vendorKebaya.images.length > 0)
            ? vendorKebaya.images
            : (((colorInfo as any).images && (colorInfo as any).images.length > 0)
              ? (colorInfo as any).images
              : (colorInfo.image ? [colorInfo.image] : []));

          const activePhotoUrl = kebayaImages[previewKebayaPhotoIdx] || kebayaImages[0] || colorInfo.image;

          return (
            <div
              className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-3 sm:p-4 animate-modal-backdrop"
              onClick={() => setPreviewKebayaModal(null)}
              role="presentation"
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label={`Preview kebaya warna ${colorInfo.name}`}
                className="relative flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#E8DDD6] bg-[#FDFBF7] shadow-2xl animate-modal-panel"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header Modal */}
                <div className="flex items-center justify-between border-b border-[#E8DDD6] bg-[#FAF7F2] px-4 py-3">
                  <div className="min-w-0 pr-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#465B45] block">
                      Koleksi Kebaya {previewKebayaModal.vendorName || currentPopupVendor?.name || 'Studio'}
                    </span>
                    <h5 className="truncate font-serif text-base font-bold text-[#2E2E2E]">
                      Kebaya Warna: {colorInfo.name}
                    </h5>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewKebayaModal(null)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EAE1DA] text-[#2E2E2E] hover:bg-[#DBD0C7] transition-colors"
                    aria-label="Tutup preview"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Konten Scrollable */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                  {/* Foto Besar Contoh Baju */}
                  <div className="relative overflow-hidden rounded-xl border border-[#E8DDD6] bg-stone-100 shadow-xs">
                    <img
                      src={activePhotoUrl}
                      alt={`Contoh baju kebaya warna ${colorInfo.name} foto #${previewKebayaPhotoIdx + 1}`}
                      width={600}
                      height={750}
                      className="h-72 sm:h-80 w-full object-cover object-top transition-opacity duration-200"
                    />
                    {/* Tag Badge */}
                    <div className="absolute top-2.5 left-2.5 rounded-full bg-black/80 px-2.5 py-1 text-[10px] font-mono font-bold text-white shadow-sm flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: colorInfo.hex }}
                      />
                      <span>{colorInfo.tag}</span>
                    </div>

                    {kebayaImages.length > 1 && (
                      <div className="absolute bottom-2.5 right-2.5 rounded-full bg-black/80 px-2.5 py-0.5 text-[10px] font-mono font-bold text-white shadow-xs">
                        Foto {previewKebayaPhotoIdx + 1} / {kebayaImages.length}
                      </div>
                    )}
                  </div>

                  {/* Multi-Photo Thumbnails Contoh Kebaya */}
                  {kebayaImages.length > 1 && (
                    <div className="rounded-xl border border-[#E8DDD6] bg-white p-2.5 shadow-2xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2E2E2E]">
                          Pilihan Sudut / Contoh Foto ({kebayaImages.length}):
                        </span>
                        <span className="text-[10px] font-sans text-stone-600">
                          Klik foto untuk melihat
                        </span>
                      </div>
                      <div className="flex gap-2 overflow-x-auto py-0.5">
                        {kebayaImages.map((imgUrl, imgIdx) => {
                          const isCurrent = previewKebayaPhotoIdx === imgIdx;
                          const slotLabel = imgIdx === 0 ? 'Foto Utama' : imgIdx === 1 ? 'Detail Payet' : 'Full Look';
                          return (
                            <button
                              key={imgIdx}
                              type="button"
                              onClick={() => setPreviewKebayaPhotoIdx(imgIdx)}
                              className={`group relative flex flex-col items-center gap-1 shrink-0 rounded-lg p-1 border-2 transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'border-[#465B45] bg-[#EFF6EE] ring-1 ring-[#465B45]'
                                  : 'border-[#E2D8CF] bg-stone-50 hover:border-[#465B45]/60'
                              }`}
                            >
                              <div className="h-12 w-12 overflow-hidden rounded-md bg-stone-200">
                                <img
                                  src={imgUrl}
                                  alt={`Contoh ${imgIdx + 1}`}
                                  width={48}
                                  height={48}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <span className={`text-[9.5px] font-mono font-bold ${isCurrent ? 'text-[#2D452B]' : 'text-stone-600'}`}>
                                {slotLabel}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Deskripsi & Karakter Warna */}
                  <div className="rounded-xl border border-[#E8DDD6] bg-white p-3 space-y-1.5 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-sm font-bold text-[#2E2E2E]">
                        {previewKebayaModal.pkgName}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsSizeChartOpen(true)}
                        className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#465B45] cursor-pointer hover:underline"
                      >
                        <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Lihat Ukuran</span>
                      </button>
                    </div>
                    <p className="text-xs font-sans text-stone-600 leading-relaxed">
                      {colorInfo.desc}
                    </p>
                    {vendorKebaya?.stock && (
                      <div className="pt-2 border-t border-[#EDE5DE]">
                        <span className="text-[10.5px] font-mono font-bold text-[#2E2E2E] block mb-1">
                          Ketersediaan Stok Ukuran:
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {Object.entries(vendorKebaya.stock).map(([sz, qty]) => (
                            <span
                              key={sz}
                              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                                Number(qty) > 0 ? 'bg-[#EBF2EA] text-[#2D452B] border border-[#A9BCA7]/60' : 'bg-stone-100 text-stone-500 line-through border border-stone-200'
                              }`}
                            >
                              {sz}: {Number(qty) > 0 ? `${qty} pcs` : 'Habis'}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Switcher Cepat Warna Lainnya */}
                  {previewKebayaModal.availableColors.length > 1 && (
                    <div>
                      <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[#2E2E2E] block mb-2">
                        Pilih Warna Lain untuk Dilihat:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {previewKebayaModal.availableColors.map((colorName) => {
                          const isActive = colorName === activeColor;
                          const vendorKebayaMatch = currentPopupVendor?.kebayas?.find((k) => k.name.toLowerCase() === colorName.toLowerCase());
                          const itemInfo = vendorKebayaMatch || activeKebayaCatalogData[colorName] || KEBAYA_COLOR_CATALOG[colorName];
                          const itemImg = itemInfo?.image || (vendorKebayaMatch?.images && vendorKebayaMatch.images[0]) || KEBAYA_PREVIEWS[colorName];

                          return (
                            <button
                              key={colorName}
                              type="button"
                              onClick={() => {
                                setPreviewKebayaPhotoIdx(0);
                                setPreviewKebayaModal((prev) =>
                                  prev ? { ...prev, color: colorName } : null
                                );
                                handleSelectKebayaColor(previewKebayaModal.pkgId, colorName);
                              }}
                              className={`flex min-h-[38px] items-center gap-1.5 rounded-lg border p-1 text-xs font-sans font-semibold transition-colors cursor-pointer ${
                                isActive
                                  ? 'border-[#465B45] bg-[#EFF6EE] ring-1 ring-[#465B45] text-[#2E2E2E]'
                                  : 'border-[#E2D8CF] bg-white text-stone-700 hover:border-[#465B45]/60'
                              }`}
                            >
                              <div className="h-6 w-6 overflow-hidden rounded border border-[#D9CEBF]">
                                <img
                                  src={itemImg}
                                  alt={colorName}
                                  width={24}
                                  height={24}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <span className="pr-1">{colorName}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Modal: Tombol Terapkan & Pilih */}
                <div className="border-t border-[#E8DDD6] bg-[#FAF7F2] p-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSizeChartOpen(true)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#DCD3CB] bg-white px-3.5 py-2 text-[11px] font-mono font-bold text-[#2E2E2E] hover:bg-[#F2E9E4] transition-colors cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5 text-[#465B45]" aria-hidden="true" />
                    <span>Tabel Ukuran</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleSelectKebayaColor(previewKebayaModal.pkgId, activeColor);
                      setPreviewKebayaModal(null);
                    }}
                    className="flex-1 min-h-[42px] rounded-xl bg-[#465B45] px-4 py-2 text-center text-xs font-serif font-bold uppercase tracking-wider text-white shadow-xs hover:bg-[#3B4E3A] transition-colors motion-press cursor-pointer"
                  >
                    Gunakan Warna {activeColor}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ========================================================================= */}
        {/* MODAL TABEL PANDUAN UKURAN KEBAYA (SIZE CHART) */}
        {/* ========================================================================= */}
        {isSizeChartOpen && (() => {
          const sizeChartCfg = (studioConfig as any)?.kebayaSizeChart;
          const chartTitle = sizeChartCfg?.title || 'Tabel Panduan Ukuran Kebaya';
          const chartSubtitle = sizeChartCfg?.subtitle || 'Standar Fitting Hamasa.Pict';
          const chartRows = Array.isArray(sizeChartCfg?.rows) && sizeChartCfg.rows.length > 0
            ? sizeChartCfg.rows
            : KEBAYA_SIZE_CHART;
          const infoItems = Array.isArray(sizeChartCfg?.infoItems) && sizeChartCfg.infoItems.length > 0
            ? sizeChartCfg.infoItems
            : [
                {
                  title: 'Free Fitting Langsung di Ruang Ganti:',
                  text: 'Anda dapat mencoba dan fitting kebaya terlebih dahulu di Hamasa.Pict sebelum sesi foto dimulai untuk memastikan ukuran yang paling pas.'
                },
                {
                  title: 'Karet Pinggang Fleksibel:',
                  text: 'Rok jarik batik menggunakan karet pinggang dan model span lilit modern sehingga fleksibel menyesuaikan bentuk tubuh.'
                },
                {
                  title: 'Kelengkapan Paket:',
                  text: 'Sudah termasuk manset dalaman / kemben serta inner jilbab dengan warna yang senada.'
                }
              ];

          return (
            <div
              className="fixed inset-0 z-[95] flex items-center justify-center bg-black/80 p-3 sm:p-4 animate-modal-backdrop"
              onClick={() => setIsSizeChartOpen(false)}
              role="presentation"
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label={chartTitle}
                className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#E8DDD6] bg-[#FDFBF7] shadow-2xl animate-modal-panel"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header Modal */}
                <div className="flex items-center justify-between border-b border-[#E8DDD6] bg-[#FAF7F2] px-4 py-3 sm:px-5 sm:py-3.5">
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E8DDD6] bg-[#F2E9E4] text-[#465B45]">
                      <Ruler className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h5 className="font-serif text-base font-bold uppercase text-[#2E2E2E]">
                        {chartTitle}
                      </h5>
                      <span className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-[#465B45]">
                        {chartSubtitle}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSizeChartOpen(false)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EAE1DA] text-[#2E2E2E] hover:bg-[#DBD0C7] transition-colors cursor-pointer"
                    aria-label="Tutup tabel ukuran"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Body Modal */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                  {/* Tabel Ukuran */}
                  <div className="overflow-x-auto rounded-xl border border-[#E8DDD6] bg-white shadow-2xs">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E8DDD6] bg-[#FAF7F2] text-[10.5px] font-mono font-bold uppercase text-[#465B45]">
                          <th className="py-2.5 px-3">Size</th>
                          <th className="py-2.5 px-3">Lingkar Dada (LD)</th>
                          <th className="py-2.5 px-3">Pinggang</th>
                          <th className="py-2.5 px-3">Panjang</th>
                          <th className="py-2.5 px-3">Est. Berat Badan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F2ECE7] font-sans">
                        {chartRows.map((row: any) => (
                          <tr key={row.size} className="hover:bg-[#FAF8F5] transition-colors">
                            <td className="py-2.5 px-3 font-mono font-bold text-[#2E2E2E]">
                              <span className="inline-block rounded-md bg-[#2E2E2E] px-2 py-0.5 text-white text-[11px]">
                                {row.size}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-medium text-stone-700">{row.ld || row.bust}</td>
                            <td className="py-2.5 px-3 text-stone-600">{row.waist}</td>
                            <td className="py-2.5 px-3 text-stone-600">{row.length}</td>
                            <td className="py-2.5 px-3 font-mono font-bold text-[#465B45]">{row.weight}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Informasi Tambahan & Layanan Fitting Ruang Ganti */}
                  <div className="space-y-2 rounded-xl border border-[#E8DDD6] bg-[#FAF7F2] p-3.5 text-xs text-stone-700">
                    {infoItems.map((item: any, idx: number) => (
                      <div key={idx} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#465B45] shrink-0 mt-0.5" aria-hidden="true" />
                        <p>
                          <strong className="text-[#2E2E2E]">{item.title} </strong>
                          {item.text}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer Modal */}
                <div className="border-t border-[#E8DDD6] bg-[#FAF7F2] p-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setIsSizeChartOpen(false)}
                    className="min-h-[42px] rounded-xl bg-[#2E2E2E] px-5 py-2 text-xs font-serif font-bold uppercase tracking-wider text-white hover:bg-black transition-colors cursor-pointer"
                  >
                    Tutup Panduan Ukuran
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Lightbox Preview Foto Portofolio Vendor & Kategori */}
        {previewPortfolioImg && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Preview foto portofolio"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/92 p-2 sm:p-6 animate-modal-backdrop"
            onClick={() => setPreviewPortfolioImg(null)}
          >
            <div
              className="relative max-w-3xl max-h-[92vh] flex flex-col items-center justify-center animate-modal-panel"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Tombol Tutup X */}
              <button
                type="button"
                onClick={() => setPreviewPortfolioImg(null)}
                className="absolute top-2 right-2 sm:-top-12 sm:right-0 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-black/80 hover:bg-black text-white border border-white/25 transition-colors cursor-pointer shadow-lg"
                aria-label="Tutup preview"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Kontainer Gambar Utama */}
              <div className="relative flex items-center justify-center overflow-hidden rounded-2xl shadow-2xl border border-white/10 bg-black/50">
                <img
                  src={previewPortfolioImg}
                  alt="Preview Portofolio"
                  width={900}
                  height={1100}
                  className="max-h-[82vh] sm:max-h-[86vh] max-w-full w-auto object-contain select-none"
                />

                {/* Navigasi Carousel jika foto berasal dari portfolio vendor */}
                {(() => {
                  const imagesList = previewImageContext?.images || currentPopupVendor?.portfolioImages || [];
                  const titleLabel = previewImageContext?.title || currentPopupVendor?.name || '';
                  const currentIndex = imagesList.indexOf(previewPortfolioImg);
                  if (currentIndex === -1 || imagesList.length <= 1) return null;

                  const handlePrev = (e: React.MouseEvent) => {
                    e.stopPropagation();
                    const prevIdx = (currentIndex - 1 + imagesList.length) % imagesList.length;
                    setPreviewPortfolioImg(imagesList[prevIdx]);
                  };

                  const handleNext = (e: React.MouseEvent) => {
                    e.stopPropagation();
                    const nextIdx = (currentIndex + 1) % imagesList.length;
                    setPreviewPortfolioImg(imagesList[nextIdx]);
                  };

                  return (
                    <>
                      <button
                        type="button"
                        onClick={handlePrev}
                        className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-black/80 hover:bg-black text-white border border-white/25 transition-colors cursor-pointer shadow-md motion-press"
                        aria-label="Foto sebelumnya"
                      >
                        <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-black/80 hover:bg-black text-white border border-white/25 transition-colors cursor-pointer shadow-md motion-press"
                        aria-label="Foto selanjutnya"
                      >
                        <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                      </button>

                      {/* Badge info foto */}
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/85 border border-white/20 px-3.5 py-1 text-[10.5px] font-mono font-bold text-white shadow-md flex items-center gap-1.5 pointer-events-none">
                        <span>{titleLabel}</span>
                        <span>•</span>
                        <span>{currentIndex + 1} / {imagesList.length}</span>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MUAPricelistModal;
