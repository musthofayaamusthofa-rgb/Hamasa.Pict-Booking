import React, { useState } from 'react';
import { StudioBranch } from '../types';
import { STUDIO_BRANCHES } from '../data/pricelistData';
import { useStudioConfig, getActiveDisclaimer } from '../utils/studioConfigManager';
import {
  MapPin, Clock, Navigation, Copy, Check, MessageCircle,
  Sparkles, Camera, ExternalLink, CheckCircle2, ShieldCheck
} from 'lucide-react';

interface StudioInfoAndRulesProps {
  selectedBranch?: StudioBranch;
  onNavigateToFacilities?: (branchId?: StudioBranch) => void;
}

export const StudioInfoAndRules: React.FC<StudioInfoAndRulesProps> = ({
  selectedBranch = 'cabang-1',
  onNavigateToFacilities
}) => {
  const [copiedBranch, setCopiedBranch] = useState<string | null>(null);
  const studioConfig = useStudioConfig();
  const activeDisclaimer = getActiveDisclaimer(studioConfig);

  const handleCopyAddress = (branchId: string, address: string) => {
    navigator.clipboard.writeText(address);
    setCopiedBranch(branchId);
    setTimeout(() => setCopiedBranch(null), 2000);
  };

  const rawBranches: any[] = (studioConfig?.branches && Array.isArray(studioConfig.branches) && studioConfig.branches.length > 0)
    ? studioConfig.branches
    : STUDIO_BRANCHES;

  const allBackgrounds: any[] = (studioConfig?.backgrounds && Array.isArray(studioConfig.backgrounds))
    ? studioConfig.backgrounds
    : [];

  const allFacilities: any[] = (studioConfig?.facilityItems && Array.isArray(studioConfig.facilityItems))
    ? studioConfig.facilityItems
    : [];

  const studios = rawBranches.map((branch: any) => {
    // Backgrounds dinamis per cabang
    const branchBgs = allBackgrounds.filter((b: any) => {
      if (b.active === false) return false;
      const applicable = b.applicableBranches || [];
      return applicable.length === 0 || applicable.includes(branch.id);
    });

    const proBgs = branchBgs
      .filter((b: any) => !b.applicableTo || b.applicableTo.includes('pro-studio'))
      .map((b: any) => b.name);
    const selfBgs = branchBgs
      .filter((b: any) => b.applicableTo?.includes('self-studio'))
      .map((b: any) => b.name);

    const backdropsList: string[] = [];
    if (proBgs.length > 0) {
      backdropsList.push(`Studio Foto: ${proBgs.join(', ')}`);
    }
    if (selfBgs.length > 0) {
      backdropsList.push(`SelfStudio: ${selfBgs.join(', ')}`);
    }
    if (backdropsList.length === 0) {
      backdropsList.push('Pilihan background studio & self photo');
    }

    // Fasilitas teratas per cabang
    const branchFacilities = allFacilities.filter((f: any) => {
      if (f.active === false) return false;
      return !f.branchId || f.branchId === 'all' || f.branchId === branch.id;
    });

    const opHours = (studioConfig as any)?.operationalHoursByBranch?.[branch.id] ||
                    branch.operationalHours ||
                    (studioConfig as any)?.operationalHours ||
                    'Buka Setiap Hari: 08:00 - 21:00 WIB';

    return {
      id: branch.id as StudioBranch,
      name: branch.name || (branch.id === 'cabang-2' ? 'Hamasa.Pict — Studio 2' : 'Hamasa.Pict — Studio 1'),
      subtitle: branch.tagline || (branch.id === 'cabang-2' ? 'Dinoyo, Kota Malang' : 'Junrejo, Kota Batu'),
      badge: branch.badge || (branch.id === 'cabang-2' ? 'Studio 2' : 'Studio 1'),
      address: branch.address || '',
      mapsUrl: branch.mapsUrl || '#',
      reviewUrl: branch.reviewUrl || '',
      whatsappNumber: branch.whatsappNumber || (branch.id === 'cabang-2' ? '6285168879214' : '6287777538164'),
      whatsappDisplay: branch.whatsappDisplay || (branch.id === 'cabang-2' ? '0851-6887-9214' : '0877-7753-8164'),
      operationalHours: opHours,
      backdrops: backdropsList,
      featuredFacilities: branchFacilities.slice(0, 3)
    };
  });

  return (
    <section className="py-5 sm:py-10 px-3.5 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6 sm:space-y-12 text-left animate-in fade-in duration-300">

      {/* 1. Header Lokasi Studio */}
      <div className="bg-white rounded-2xl sm:rounded-[32px] p-5 sm:p-10 border border-[#E8DDD6] shadow-sm relative overflow-hidden text-center space-y-2.5 sm:space-y-3">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#A9BCA7] via-[#6E856C] to-[#3A3A3A]" />

        <div className="inline-flex items-center gap-1.5 bg-[#FDFBF7] text-[#6E856C] text-[10px] sm:text-[11px] font-mono font-bold tracking-widest uppercase px-3 py-1 rounded-full border border-[#E8DDD6]">
          <MapPin className="w-3.5 h-3.5 text-[#6E856C]" />
          <span>Informasi Alamat & Petunjuk Arah</span>
        </div>

        <h1 className="text-xl sm:text-4xl font-serif font-black text-[#3A3A3A] tracking-wide uppercase leading-snug">
          Lokasi Hamasa.Pict
        </h1>

        <p className="text-xs sm:text-sm text-stone-600 font-sans max-w-2xl mx-auto leading-relaxed">
          Hamasa.Pict hadir di dua lokasi strategis: <strong>Studio 1 Junrejo</strong> dan <strong>Studio 2 Dinoyo</strong>. Seluruh studio buka setiap hari pukul <strong>08:00 - 21:00 WIB</strong>.
        </p>
      </div>

      {/* 2. Grid Dua Lokasi Studio Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-8 items-stretch">
        {studios.map((studio) => {
          const isSelected = selectedBranch === studio.id;
          const isCopied = copiedBranch === studio.id;

          return (
            <div
              key={studio.id}
              className={`bg-white rounded-2xl sm:rounded-3xl border transition-all duration-300 overflow-hidden flex flex-col justify-between shadow-sm relative group ${isSelected
                ? 'border-[#6E856C] ring-2 ring-[#A9BCA7]/40 shadow-md'
                : 'border-[#E8DDD6] hover:border-[#6E856C]'
                }`}
            >
              {/* Top Accent Bar */}
              <div className={`h-2 w-full ${isSelected ? 'bg-[#6E856C]' : 'bg-[#3A3A3A]'}`} />

              <div className="p-4 sm:p-8 space-y-4 sm:space-y-5 flex-1">

                {/* Header Card */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="inline-block bg-[#F2E9E4] text-[#3A3A3A] text-[10px] font-serif font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-[#E8DDD6]">
                      {studio.badge}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#3A3A3A]">
                      {studio.name}
                    </h2>
                    <p className="text-xs text-stone-500 font-sans font-medium">
                      {studio.subtitle}
                    </p>
                  </div>

                  <div className="w-10 h-10 rounded-2xl bg-[#FDFBF7] border border-[#E8DDD6] text-[#6E856C] flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
                    <MapPin className="w-5 h-5 stroke-[1.8]" />
                  </div>
                </div>

                {/* Jam Operasional */}
                <div className="flex items-center gap-2 bg-[#FDFBF7] p-3 rounded-2xl border border-[#E8DDD6] text-xs font-sans text-stone-700">
                  <Clock className="w-4 h-4 text-[#6E856C] shrink-0" />
                  <span><strong>Jam Buka:</strong> {studio.operationalHours}</span>
                </div>

                {/* Alamat Lengkap Box */}
                <div className="space-y-1.5 bg-[#FAF7F2] p-4 rounded-2xl border border-[#E8DDD6]">
                  <div className="text-[10px] font-mono font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#6E856C]" />
                    <span>Alamat Lengkap:</span>
                  </div>
                  <p className="text-xs text-stone-800 font-sans leading-relaxed font-medium">
                    {studio.address}
                  </p>
                </div>

                {/* Background Tersedia */}
                <div className="space-y-2">
                  <div className="text-[11px] font-serif font-bold text-[#3A3A3A] uppercase tracking-wider flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-[#6E856C]" />
                    <span>Pilihan Background Studio:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {studio.backdrops.map((bg, idx) => (
                      <span
                        key={idx}
                        className="text-[10.5px] bg-[#FDFBF7] text-stone-700 font-sans px-2.5 py-1 rounded-xl border border-[#E8DDD6]"
                      >
                        • {bg}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Fasilitas Unggulan Spesifik Studio Ini */}
                {studio.featuredFacilities.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#F2E9E4]">
                    <div className="text-[10.5px] font-mono font-bold text-stone-600 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#6E856C]" />
                      <span>Fasilitas Ruangan Unggulan {studio.badge}:</span>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {studio.featuredFacilities.map((fac: any) => (
                        <div
                          key={fac.id}
                          className="flex items-center gap-2 text-[11px] bg-[#FAF8F5] p-2 rounded-xl border border-[#E8DDD6]/80 text-stone-800"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#6E856C] shrink-0" />
                          <span className="font-medium truncate">{fac.title}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tombol Lihat Fasilitas & Layanan Studio Lengkap */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (onNavigateToFacilities) {
                        onNavigateToFacilities(studio.id);
                      }
                    }}
                    className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-[#A9BCA7] bg-[#FDFBF7] hover:bg-[#EBF2EA] text-left text-[11px] font-serif font-bold text-[#3A3A3A] uppercase tracking-wider flex items-center justify-between gap-2 cursor-pointer group transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E856C] focus-visible:ring-offset-2"
                    aria-label={`Buka halaman fasilitas dan layanan ${studio.name}`}
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-[#6E856C]" />
                      <span className="group-hover:text-[#6E856C] transition-colors">
                        Fasilitas & Layanan {studio.badge}
                      </span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#6E856C] shrink-0 opacity-70 group-hover:opacity-100 transition-opacity" />
                  </button>
                </div>

              </div>

              {/* Action CTA Buttons */}
              <div className="p-5 sm:p-6 bg-[#FDFBF7] border-t border-[#E8DDD6] space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={studio.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 px-3 bg-[#3A3A3A] hover:bg-[#2A2A2A] text-white font-serif font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shadow-2xs"
                  >
                    <Navigation className="w-3.5 h-3.5 text-[#A9BCA7]" />
                    <span>Buka Maps ↗</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopyAddress(studio.id, studio.address)}
                    className="w-full py-2.5 px-3 bg-white hover:bg-[#F2E9E4] text-[#3A3A3A] font-serif font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 border border-[#E8DDD6] cursor-pointer active:scale-95 shadow-2xs"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#6E856C]" />
                        <span className="text-[#6E856C]">Tersalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-stone-500" />
                        <span>Salin Alamat</span>
                      </>
                    )}
                  </button>
                </div>

                {studio.reviewUrl && (
                  <a
                    href={studio.reviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2 px-3 bg-white hover:bg-[#FAF7F2] text-[#3A3A3A] font-sans font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 border border-[#E8DDD6] hover:border-[#3A3A3A] cursor-pointer active:scale-95 shadow-2xs"
                  >
                    <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    <span>Ulasan Google Maps ↗</span>
                  </a>
                )}

                <a
                  href={`https://wa.me/${studio.whatsappNumber}?text=Halo%20Admin%20${encodeURIComponent(studio.name)},%20saya%20ingin%20bertanya%20mengenai%20lokasi%20dan%20rute%20menuju%20studio`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2 px-3 bg-white hover:bg-emerald-50 text-emerald-800 font-sans font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 border border-emerald-200 cursor-pointer active:scale-95 shadow-2xs"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>WhatsApp Admin: {studio.whatsappDisplay}</span>
                </a>
              </div>

            </div>
          );
        })}
      </div>

      {/* 3. Ketentuan Operasional & Tata Tertib Studio (Terhubung ke Dashboard) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8DDD6] shadow-sm space-y-5 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#6E856C] via-[#A9BCA7] to-[#3A3A3A]" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E8DDD6] pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 bg-[#EBF2EA] text-[#6E856C] text-[10px] font-mono font-bold tracking-widest uppercase px-3 py-1 rounded-full border border-[#A9BCA7]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#6E856C]" />
              <span>Ketentuan & Tata Tertib Resmi</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#3A3A3A] uppercase tracking-wide">
              {activeDisclaimer.title}
            </h2>
            <p className="text-xs text-stone-500 font-sans">
              {activeDisclaimer.subtitle}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {(activeDisclaimer.sections || []).map((sec: any, sIdx: number) => (
            <div key={sIdx} className="bg-[#FDFBF7] p-4 rounded-2xl border border-[#E8DDD6] space-y-2">
              <h3 className="font-serif font-bold text-[#3A3A3A] text-sm flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#6E856C] shrink-0" />
                <span>{sec.title}</span>
              </h3>
              <ol className="space-y-1.5 pl-4 list-decimal text-xs text-stone-700 font-sans leading-relaxed">
                {(sec.items || []).map((itemText: string, iIdx: number) => (
                  <li key={iIdx}>{itemText}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>

    </section>
  );
};

