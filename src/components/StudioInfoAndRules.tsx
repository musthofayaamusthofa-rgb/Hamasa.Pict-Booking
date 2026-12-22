import React, { useState } from 'react';
import { StudioBranch } from '../types';
import { STUDIO_BRANCHES } from '../data/pricelistData';
import { useStudioConfig, getActiveDisclaimer } from '../utils/studioConfigManager';
import { MotionReveal } from './MotionReveal';
import {
  MapPin, Clock, Navigation, Copy, Check, MessageCircle,
  Camera, ExternalLink, CheckCircle2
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

    const branchFacilities = allFacilities.filter((f: any) => {
      if (f.active === false) return false;
      return !f.branchId || f.branchId === 'all' || f.branchId === branch.id;
    });

    const opHours = (studioConfig as any)?.operationalHoursByBranch?.[branch.id] ||
                    branch.operationalHours ||
                    (studioConfig as any)?.operationalHours ||
                    'Buka setiap hari, 08:00 - 21:00 WIB';

    const cleanName = (branch.name || (branch.id === 'cabang-2' ? 'Hamasa.Pict Studio 2' : 'Hamasa.Pict Studio 1'))
      .replace(/\s*—\s*/g, ' ');

    return {
      id: branch.id as StudioBranch,
      name: cleanName,
      subtitle: branch.tagline || (branch.id === 'cabang-2' ? 'Dinoyo, Kota Malang' : 'Junrejo, Kota Batu'),
      badge: branch.badge || (branch.id === 'cabang-2' ? 'Studio 2' : 'Studio 1'),
      address: branch.address || '',
      mapsUrl: branch.mapsUrl || '',
      reviewUrl: branch.reviewUrl || '',
      whatsappNumber: branch.whatsappNumber || (branch.id === 'cabang-2' ? '6285168879214' : '6287777538164'),
      whatsappDisplay: branch.whatsappDisplay || (branch.id === 'cabang-2' ? '0851-6887-9214' : '0877-7753-8164'),
      operationalHours: opHours,
      backdrops: backdropsList,
      featuredFacilities: branchFacilities.slice(0, 3)
    };
  });

  return (
    <section className="py-4 sm:py-10 px-3.5 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-6 sm:space-y-12 text-left">
      {/* 1. Editorial Header (Asymmetric Left-Aligned, No Eyebrow Pill) */}
      <MotionReveal className="border-b border-[#E5D9D1] pb-4 sm:pb-6 space-y-2 max-w-3xl">
        <h1 className="text-[20px] sm:text-3xl md:text-4xl font-serif font-bold text-[#2A2A2A] leading-snug">
          Lokasi &amp; Tata Tertib Studio
        </h1>
        <p className="text-[12.5px] sm:text-sm text-[#57534E] font-sans leading-[1.6]">
          Hamasa.Pict melayani pemotretan di <strong>Studio 1 Junrejo</strong> (Kota Batu) dan <strong>Studio 2 Dinoyo</strong> (Kota Malang). Kedua studio buka setiap hari pukul 08:00 - 21:00 WIB.
        </p>
      </MotionReveal>

      {/* 2. Grid Dua Lokasi Studio Side-by-Side (Flattened containers, no nested icon boxes) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-stretch">
        {studios.map((studio, index) => {
          const isSelected = selectedBranch === studio.id;
          const isCopied = copiedBranch === studio.id;

          return (
            <MotionReveal
              key={studio.id}
              delayMs={index * 70}
              className={`bg-white rounded-2xl border overflow-hidden flex flex-col justify-between transition-colors ${
                isSelected ? 'border-[#465B45] ring-1 ring-[#465B45]/25' : 'border-[#E5D9D1]'
              }`}
            >
              <div className="p-4 sm:p-7 space-y-4 sm:space-y-5 flex-1">
                <div className="flex items-start justify-between gap-3 border-b border-[#F2E9E4] pb-3.5">
                  <div className="space-y-0.5">
                    <span className="inline-block text-[11px] sm:text-xs font-sans font-bold text-[#465B45]">
                      {studio.badge}{isSelected ? ' (Dipilih)' : ''}
                    </span>
                    <h2 className="text-[17px] sm:text-2xl font-serif font-bold text-[#2A2A2A] leading-snug">
                      {studio.name}
                    </h2>
                    <p className="text-[11.5px] sm:text-xs text-[#57534E] font-sans">
                      {studio.subtitle}
                    </p>
                  </div>
                  <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-[#465B45] shrink-0 mt-1" aria-hidden="true" />
                </div>

                {/* Jam Operasional & Alamat (Grouped with clean spacing instead of nested bordered boxes) */}
                <dl className="space-y-2.5 text-[12px] sm:text-sm font-sans">
                  <div className="flex items-start gap-2.5 text-[#3A3A3A]">
                    <Clock className="w-4 h-4 text-[#465B45] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <dt className="font-bold text-[#2A2A2A] text-[11.5px] sm:text-xs">Jam operasional</dt>
                      <dd className="text-[#57534E]">{studio.operationalHours}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 text-[#3A3A3A]">
                    <MapPin className="w-4 h-4 text-[#465B45] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <dt className="font-bold text-[#2A2A2A] text-[11.5px] sm:text-xs">Alamat lengkap</dt>
                      <dd className="text-[#3A3A3A] leading-relaxed">{studio.address}</dd>
                    </div>
                  </div>
                </dl>

                {/* Pilihan Background */}
                <div className="space-y-1.5 pt-2 border-t border-[#F2E9E4]">
                  <div className="text-[12px] sm:text-xs font-serif font-bold text-[#2A2A2A] flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-[#465B45]" aria-hidden="true" />
                    <span>Pilihan background</span>
                  </div>
                  <ul className="space-y-1 text-[11.5px] sm:text-xs text-[#57534E] font-sans leading-relaxed">
                    {studio.backdrops.map((bg, idx) => (
                      <li key={idx}>{bg}</li>
                    ))}
                  </ul>
                </div>

                {/* Fasilitas Unggulan */}
                {studio.featuredFacilities.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[#F2E9E4]">
                    <div className="text-[12px] sm:text-xs font-serif font-bold text-[#2A2A2A]">
                      Fasilitas ruangan {studio.badge}
                    </div>
                    <ul className="space-y-1">
                      {studio.featuredFacilities.map((fac: any) => (
                        <li key={fac.id} className="flex items-center gap-2 text-[11.5px] sm:text-xs text-[#3A3A3A]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#465B45] shrink-0" aria-hidden="true" />
                          <span>{fac.title}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {onNavigateToFacilities && (
                  <button
                    type="button"
                    onClick={() => onNavigateToFacilities(studio.id)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C6D8C4] bg-[#EDF3EC] hover:bg-[#DFEBDD] text-left text-[11.5px] sm:text-xs font-sans font-bold text-[#2F422E] flex items-center justify-between gap-2 transition-colors motion-press"
                    aria-label={`Lihat fasilitas dan galeri background ${studio.name}`}
                  >
                    <span>Lihat galeri background &amp; fasilitas {studio.badge}</span>
                    <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Action CTA Buttons */}
              <div className="p-4 sm:px-7 bg-[#FAF6F2] border-t border-[#E5D9D1] space-y-2">
                <div className={`grid gap-2 ${studio.mapsUrl ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {studio.mapsUrl && (
                    <a
                      href={studio.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] py-2 px-3 bg-[#2A2A2A] hover:bg-[#1E1E1E] text-white font-sans font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 motion-press"
                    >
                      <Navigation className="w-3.5 h-3.5 text-[#A9BCA7]" aria-hidden="true" />
                      <span>Buka Maps</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => handleCopyAddress(studio.id, studio.address)}
                    className="min-h-[44px] py-2 px-3 bg-white hover:bg-[#F2E9E4] text-[#2A2A2A] font-sans font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 border border-[#E5D9D1] motion-press"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#465B45]" aria-hidden="true" />
                        <span className="text-[#465B45]">Alamat tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#57534E]" aria-hidden="true" />
                        <span>Salin alamat</span>
                      </>
                    )}
                  </button>
                </div>

                <div className={`grid gap-2 ${studio.reviewUrl ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                  {studio.reviewUrl && (
                    <a
                      href={studio.reviewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] py-2 px-3 bg-white hover:bg-[#F2E9E4] text-[#2A2A2A] font-sans font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 border border-[#E5D9D1]"
                    >
                      <span>Ulasan Google Maps</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#465B45]" aria-hidden="true" />
                    </a>
                  )}

                  <a
                    href={`https://wa.me/${studio.whatsappNumber}?text=Halo%20Admin%20${encodeURIComponent(studio.name)},%20saya%20ingin%20bertanya%20mengenai%20lokasi%20dan%20rute%20menuju%20studio`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] py-2 px-3 bg-[#EDF3EC] hover:bg-[#DFEBDD] text-[#2F422E] font-sans font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 border border-[#C6D8C4]"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>WA: {studio.whatsappDisplay}</span>
                  </a>
                </div>
              </div>
            </MotionReveal>
          );
        })}
      </div>

      {/* 3. Ketentuan Operasional & Tata Tertib Studio */}
      <MotionReveal className="bg-white rounded-2xl p-4 sm:p-8 border border-[#E5D9D1] space-y-4 sm:space-y-6">
        <div className="border-b border-[#E5D9D1] pb-3.5 space-y-1">
          <h2 className="text-[17px] sm:text-2xl font-serif font-bold text-[#2A2A2A]">
            {String(activeDisclaimer.title || '').toUpperCase() === 'DISCLAIMER'
              ? 'Ketentuan & Tata Tertib Studio'
              : activeDisclaimer.title}
          </h2>
          <p className="text-[12px] sm:text-sm text-[#57534E] font-sans leading-relaxed">
            {activeDisclaimer.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8">
          {(activeDisclaimer.sections || []).map((sec: any, sIdx: number) => (
            <div key={sIdx} className="space-y-1.5">
              <h3 className="font-serif font-bold text-[#2A2A2A] text-[13.5px] sm:text-base">
                {sec.title}
              </h3>
              <ol className="space-y-1.5 pl-4 list-decimal text-[12px] sm:text-sm text-[#57534E] font-sans leading-[1.6]">
                {(sec.items || []).map((itemText: string, iIdx: number) => (
                  <li key={iIdx}>{itemText}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </MotionReveal>
    </section>
  );
};
