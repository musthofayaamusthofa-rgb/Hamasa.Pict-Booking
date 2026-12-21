import React from 'react';
import { Ruler } from 'lucide-react';
import { formatBackgroundDimension } from '../utils/studioConfigManager';

export interface ParsedDimensions {
  p?: string;
  t?: string;
  l?: string;
  unit: string;
  formatted: string;
  hasAnyAxis: boolean;
}

/**
 * Parse string dimensi ("P 4 × T 3,2 × L 5,5 m") atau objek background ({ dimensionP, dimensionT, dimensionL, dimensionUnit })
 */
export function parseBackgroundDimensions(input: any): ParsedDimensions | null {
  if (!input) return null;

  let p = '';
  let t = '';
  let l = '';
  let unit = 'm';
  let formatted = '';

  if (typeof input === 'object') {
    p = String(input.dimensionP ?? '').trim();
    t = String(input.dimensionT ?? '').trim();
    l = String(input.dimensionL ?? '').trim();
    unit = String(input.dimensionUnit || 'm').trim() || 'm';
    formatted = formatBackgroundDimension(input);
  } else if (typeof input === 'string') {
    formatted = input.trim();
  }

  if (!formatted) return null;

  // Jika p/t/l belum diekstrak dari objek, ekstrak dari string terformat
  if (!p && !t && !l) {
    const unitMatch = formatted.match(/\b(cm|mm|m)\b\s*$/i);
    if (unitMatch) {
      unit = unitMatch[1].toLowerCase();
    }

    const pMatch = formatted.match(/(?:^|[\s×xX])P\s*[:=]?\s*([0-9.,]+)/i);
    const tMatch = formatted.match(/(?:^|[\s×xX])T\s*[:=]?\s*([0-9.,]+)/i);
    const lMatch = formatted.match(/(?:^|[\s×xX])L\s*[:=]?\s*([0-9.,]+)/i);

    if (pMatch) p = pMatch[1];
    if (tMatch) t = tMatch[1];
    if (lMatch) l = lMatch[1];

    // Fallback pola "4 x 3.2 x 5.5 m" tanpa huruf P/T/L
    if (!p && !t && !l) {
      const bare = formatted.match(/([0-9.,]+)\s*[×xX]\s*([0-9.,]+)(?:\s*[×xX]\s*([0-9.,]+))?/);
      if (bare) {
        p = bare[1] || '';
        t = bare[2] || '';
        l = bare[3] || '';
      }
    }
  }

  const hasAnyAxis = Boolean(p || t || l);
  return {
    p: p || undefined,
    t: t || undefined,
    l: l || undefined,
    unit,
    formatted,
    hasAnyAxis,
  };
}

interface DimensionPhotoOverlayProps {
  dimensions?: any;
  compact?: boolean;
  visible?: boolean;
}

/**
 * Overlay Garis Ukur Arsitektural (Panjang, Tinggi, Lebar) langsung di atas Foto Background Studio.
 * Non-interaktif (pointer-events-none) agar tidak mengganggu klik/geser foto.
 */
export const DimensionPhotoOverlay: React.FC<DimensionPhotoOverlayProps> = ({
  dimensions,
  compact = false,
  visible = true,
}) => {
  const parsed = parseBackgroundDimensions(dimensions);
  if (!visible || !parsed) return null;

  // Jika hanya berupa label bebas tanpa angka P/T/L, tampilkan badge garis minimalis di bawah
  if (!parsed.hasAnyAxis) {
    return (
      <div className="absolute inset-x-10 bottom-10 z-10 pointer-events-none flex items-center justify-center">
        <div className="bg-black/80 text-white text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border border-[#A9BCA7]/60 flex items-center gap-1.5 shadow-md">
          <Ruler className="w-3 h-3 text-[#A9BCA7]" />
          <span>{parsed.formatted}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="absolute inset-0 z-10 pointer-events-none select-none overflow-hidden animate-fade-in"
      aria-hidden="true"
    >
      {/* Frame Area Pengukuran (Aman dari tombol navigasi kiri/kanan, badge atas, dan dots bawah) */}
      <div
        className={`absolute ${
          compact
            ? 'top-12 bottom-9 left-11 right-11 sm:top-13 sm:bottom-10 sm:left-14 sm:right-14'
            : 'top-12 bottom-10 left-12 right-12 sm:top-14 sm:bottom-11 sm:left-16 sm:right-16'
        }`}
      >
        {/* Subtle Corner Blueprint Crosshairs */}
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#A9BCA7]/80" />
        <span className="absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-[#A9BCA7]/80" />
        <span className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l border-[#A9BCA7]/80" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#A9BCA7]/80" />

        {/* 1. GARIS VERTIKAL TINGGI (T): Samping Sebelah Kiri */}
        {parsed.t && (
          <div className="absolute left-0 top-1 bottom-1 -translate-x-1/2 flex flex-col items-center">
            {/* Top Tick + Arrow */}
            <div className="flex flex-col items-center">
              <span className="w-2.5 h-[1.5px] bg-[#6E856C] ring-1 ring-white/70 shadow-sm" />
              <span className="w-0 h-0 border-l-[3.5px] border-r-[3.5px] border-b-[5px] border-l-transparent border-r-transparent border-b-[#6E856C] -mt-[1px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]" />
            </div>

            {/* Upper Vertical Hairline */}
            <div className="w-[1.5px] flex-[0.35] bg-white/95 shadow-[0_0_4px_rgba(0,0,0,0.85)] ring-[0.5px] ring-black/25" />

            {/* Floating Label T */}
            <div className="my-1 px-2 py-0.5 rounded-full bg-black/85 border border-[#A9BCA7]/80 shadow-lg flex items-center gap-1 whitespace-nowrap">
              <span className="text-[8.5px] sm:text-[9.5px] font-mono font-black text-[#A9BCA7]">T</span>
              <span className="text-[9px] sm:text-[10.5px] font-mono font-bold text-white">
                {parsed.t} {parsed.unit}
              </span>
            </div>

            {/* Lower Vertical Hairline */}
            <div className="w-[1.5px] flex-1 bg-white/95 shadow-[0_0_4px_rgba(0,0,0,0.85)] ring-[0.5px] ring-black/25" />

            {/* Bottom Arrow + Tick */}
            <div className="flex flex-col items-center">
              <span className="w-0 h-0 border-l-[3.5px] border-r-[3.5px] border-t-[5px] border-l-transparent border-r-transparent border-t-[#6E856C] -mb-[1px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]" />
              <span className="w-2.5 h-[1.5px] bg-[#6E856C] ring-1 ring-white/70 shadow-sm" />
            </div>
          </div>
        )}

        {/* 2. GARIS HORIZONTAL PANJANG (P): Sisi Bawah */}
        {parsed.p && (
          <div className="absolute bottom-0 left-1 right-1 translate-y-1/2 flex items-center justify-between">
            {/* Left Tick + Arrow */}
            <div className="flex items-center">
              <span className="h-2.5 w-[1.5px] bg-[#6E856C] ring-1 ring-white/70 shadow-sm" />
              <span className="w-0 h-0 border-t-[3.5px] border-b-[3.5px] border-r-[5px] border-t-transparent border-b-transparent border-r-[#6E856C] -ml-[1px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]" />
            </div>

            {/* Left Horizontal Hairline */}
            <div className="h-[1.5px] flex-1 bg-white/95 shadow-[0_0_4px_rgba(0,0,0,0.85)] ring-[0.5px] ring-black/25" />

            {/* Floating Label P */}
            <div className="mx-1.5 px-2.5 py-0.5 rounded-full bg-black/85 border border-[#A9BCA7]/80 shadow-lg flex items-center gap-1 whitespace-nowrap">
              <span className="text-[8.5px] sm:text-[9.5px] font-mono font-black text-[#A9BCA7]">P</span>
              <span className="text-[9px] sm:text-[10.5px] font-mono font-bold text-white">
                {parsed.p} {parsed.unit}
              </span>
            </div>

            {/* Right Horizontal Hairline */}
            <div className="h-[1.5px] flex-1 bg-white/95 shadow-[0_0_4px_rgba(0,0,0,0.85)] ring-[0.5px] ring-black/25" />

            {/* Right Arrow + Tick */}
            <div className="flex items-center">
              <span className="w-0 h-0 border-t-[3.5px] border-b-[3.5px] border-l-[5px] border-t-transparent border-b-transparent border-l-[#6E856C] -mr-[1px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]" />
              <span className="h-2.5 w-[1.5px] bg-[#6E856C] ring-1 ring-white/70 shadow-sm" />
            </div>
          </div>
        )}

        {/* 3. GARIS LEBAR / KEDALAMAN RUANG (L): Samping Pinggir Luar Kanan */}
        {parsed.l && (
          <div className="absolute -right-4 sm:-right-7 bottom-0 w-16 h-24 sm:w-20 sm:h-32 md:w-22 md:h-36 flex items-center justify-center">
            <svg
              viewBox="0 0 80 120"
              className="w-full h-full overflow-visible"
              fill="none"
            >
              {/* Outer dark shadow stroke agar garis 100% tajam di segala warna background */}
              <line
                x1="28"
                y1="10"
                x2="66"
                y2="112"
                stroke="rgba(0,0,0,0.55)"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              {/* Crisp bright white core line (serasi dengan garis T dan P) */}
              <line
                x1="28"
                y1="10"
                x2="66"
                y2="112"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinecap="round"
              />

              {/* End-cap tick atas (tegak lurus terhadap garis miring) */}
              <line x1="21" y1="13" x2="35" y2="7" stroke="rgba(0,0,0,0.55)" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="21" y1="13" x2="35" y2="7" stroke="#A9BCA7" strokeWidth="1.8" strokeLinecap="round" />

              {/* End-cap tick bawah */}
              <line x1="59" y1="115" x2="73" y2="109" stroke="rgba(0,0,0,0.55)" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="59" y1="115" x2="73" y2="109" stroke="#A9BCA7" strokeWidth="1.8" strokeLinecap="round" />

              {/* Arrowhead atas (mengarah ke dalam ruang) */}
              <polygon
                points="27,8 26,20 35,16"
                fill="#A9BCA7"
                stroke="rgba(0,0,0,0.6)"
                strokeWidth="0.9"
              />

              {/* Arrowhead bawah (mengarah ke depan ruang) */}
              <polygon
                points="67,114 68,102 59,106"
                fill="#A9BCA7"
                stroke="rgba(0,0,0,0.6)"
                strokeWidth="0.9"
              />
            </svg>

            {/* Floating Label L tepat di tengah garis miring di pinggir kanan */}
            <div className="absolute left-[58%] top-[51%] -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full bg-black/90 border border-[#A9BCA7]/85 shadow-lg flex items-center gap-1 whitespace-nowrap">
              <span className="text-[8.5px] sm:text-[9.5px] font-mono font-black text-[#A9BCA7]">L</span>
              <span className="text-[9px] sm:text-[10.5px] font-mono font-bold text-white">
                {parsed.l} {parsed.unit}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface DimensionSpecCardProps {
  dimensions?: any;
  theme?: 'light' | 'dark';
}

/**
 * Kartu Spesifikasi Dimensi 3-Sumbu (Panjang, Tinggi, Lebar) lengkap dengan Sketsa Mini 3D Ruang Studio.
 */
export const DimensionSpecCard: React.FC<DimensionSpecCardProps> = ({
  dimensions,
  theme = 'light',
}) => {
  const parsed = parseBackgroundDimensions(dimensions);
  if (!parsed) return null;

  const isDark = theme === 'dark';

  const axes = [
    parsed.p ? { key: 'P', label: 'Panjang', value: parsed.p, symbol: '↔' } : null,
    parsed.t ? { key: 'T', label: 'Tinggi', value: parsed.t, symbol: '↕' } : null,
    parsed.l ? { key: 'L', label: 'Lebar', value: parsed.l, symbol: '⤢' } : null,
  ].filter(Boolean) as Array<{ key: string; label: string; value: string; symbol: string }>;

  return (
    <div
      className={`rounded-2xl border p-3 sm:p-3.5 transition-all ${
        isDark
          ? 'bg-[#2E2E2E] border-[#5C725A]/50 text-white'
          : 'bg-white border-[#D9E4D7] text-[#3A3A3A] shadow-2xs'
      }`}
    >
      {/* Header + Mini Isometric 3D Studio Stage Illustration */}
      <div className="flex items-center justify-between gap-2.5 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border ${
              isDark
                ? 'bg-[#5C725A]/25 border-[#A9BCA7]/40 text-[#A9BCA7]'
                : 'bg-[#EFF6EE] border-[#CCE0CB] text-[#5C725A]'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0">
            <span
              className={`block text-[9.5px] sm:text-[10px] font-mono font-bold uppercase tracking-wider leading-tight ${
                isDark ? 'text-[#A9BCA7]' : 'text-[#5C725A]'
              }`}
            >
              Dimensi Ruang Background
            </span>
            <span
              className={`block text-[10px] font-sans ${
                isDark ? 'text-stone-400' : 'text-stone-500'
              }`}
            >
              Skala proporsi area pemotretan ({parsed.unit})
            </span>
          </div>
        </div>

        {/* Mini 3D Architectural Stage Diagram SVG */}
        <svg
          viewBox="0 0 64 46"
          className="w-12 h-9 sm:w-14 sm:h-10 shrink-0"
          fill="none"
          aria-hidden="true"
        >
          {/* Back wall */}
          <polygon
            points="14,6 54,6 54,28 14,28"
            fill={isDark ? 'rgba(169,188,167,0.14)' : '#EFF6EE'}
            stroke={isDark ? '#A9BCA7' : '#6E856C'}
            strokeWidth="1.2"
          />
          {/* Floor perspective */}
          <polygon
            points="14,28 54,28 46,38 6,38"
            fill={isDark ? 'rgba(242,233,228,0.12)' : '#F2E9E4'}
            stroke={isDark ? '#A9BCA7' : '#6E856C'}
            strokeWidth="1.2"
          />
          {/* Height axis T (left) */}
          <line x1="9" y1="6" x2="9" y2="28" stroke="#6E856C" strokeWidth="1.3" strokeDasharray="2 1.5" />
          <text x="1.5" y="19" fill={isDark ? '#A9BCA7' : '#5C725A'} fontSize="7.5" fontWeight="bold" fontFamily="monospace">T</text>
          {/* Length axis P (bottom) */}
          <line x1="6" y1="42" x2="46" y2="42" stroke="#6E856C" strokeWidth="1.3" />
          <text x="23" y="45" fill={isDark ? '#A9BCA7' : '#5C725A'} fontSize="7.5" fontWeight="bold" fontFamily="monospace">P</text>
          {/* Depth axis L (right diagonal) */}
          <line x1="56" y1="28" x2="49" y2="38" stroke="#6E856C" strokeWidth="1.3" />
          <text x="55" y="38" fill={isDark ? '#A9BCA7' : '#5C725A'} fontSize="7.5" fontWeight="bold" fontFamily="monospace">L</text>
        </svg>
      </div>

      {/* 3-Column Axis Readout Pills */}
      {axes.length > 0 ? (
        <div
          className={`grid gap-1.5 sm:gap-2 ${
            axes.length === 3 ? 'grid-cols-3' : axes.length === 2 ? 'grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {axes.map((axis) => (
            <div
              key={axis.key}
              className={`rounded-xl px-2.5 py-2 border text-center flex flex-col items-center justify-center ${
                isDark
                  ? 'bg-[#232323] border-white/10'
                  : 'bg-[#FAF8F5] border-[#E8DDD6]'
              }`}
            >
              <span
                className={`text-[9px] sm:text-[9.5px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 ${
                  isDark ? 'text-stone-400' : 'text-stone-500'
                }`}
              >
                <span className="text-[#6E856C]">{axis.symbol}</span>
                <span>{axis.label}</span>
              </span>
              <span
                className={`text-xs sm:text-sm font-serif font-black mt-0.5 leading-tight ${
                  isDark ? 'text-white' : 'text-[#2D452B]'
                }`}
              >
                {axis.value} <span className="text-[10px] font-mono font-bold opacity-75">{parsed.unit}</span>
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div
          className={`rounded-xl px-3 py-2 border text-xs sm:text-sm font-mono font-extrabold ${
            isDark
              ? 'bg-[#232323] border-white/10 text-white'
              : 'bg-[#FAF8F5] border-[#E8DDD6] text-[#2D452B]'
          }`}
        >
          {parsed.formatted}
        </div>
      )}
    </div>
  );
};
