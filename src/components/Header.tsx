import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Camera, Layers, MapPin, MessageCircle, Home, Pause, Play } from 'lucide-react';
import { motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { StudioBranch } from '../types';
import { STUDIO_BRANCHES } from '../data/pricelistData';
import { useStudioConfig, getActiveAnnouncement, getActivePhotoStripConfig } from '../utils/studioConfigManager';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  selectedBranch?: StudioBranch;
  onOpenBranchModal?: () => void;
  onOpenBooking?: () => void;
  onBackToLanding?: () => void;
  onNavigateToPricelist?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  selectedBranch = 'cabang-1',
  onOpenBranchModal,
  onBackToLanding,
  onNavigateToPricelist,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMarqueePaused, setIsMarqueePaused] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const studioConfig = useStudioConfig();
  const branches: any[] = (studioConfig?.branches && Array.isArray(studioConfig.branches)) ? studioConfig.branches : STUDIO_BRANCHES;
  const currentBranchInfo = branches.find((b: any) => b.id === selectedBranch) || branches[0];
  const announcementInfo = useMemo(() => getActiveAnnouncement(studioConfig), [studioConfig]);
  const stripConfig = useMemo(() => getActivePhotoStripConfig(studioConfig), [studioConfig]);

  const checkIsOpen = (): boolean => {
    try {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Jakarta',
        hour: 'numeric',
        hour12: false
      });
      const hour = parseInt(formatter.format(new Date()), 10);
      return hour >= 8 && hour < 21;
    } catch {
      const now = new Date();
      const utcHours = now.getUTCHours();
      const wibHours = (utcHours + 7) % 24;
      return wibHours >= 8 && wibHours < 21;
    }
  };

  const [isOpen, setIsOpen] = useState<boolean>(checkIsOpen);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    const interval = setInterval(() => {
      setIsOpen(checkIsOpen());
    }, 15000);

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearInterval(interval);
    };
  }, []);

  useGSAP(
    () => {
      const bar = progressBarRef.current;
      if (!bar) return;

      gsap.set(bar, { scaleX: 0, transformOrigin: 'left center' });
      gsap.to(bar, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: document.documentElement,
          start: 0,
          end: 'max',
          scrub: 0.2,
        },
      });
    },
    { scope: headerRef }
  );

  const handleGoHome = () => {
    if (onBackToLanding) {
      onBackToLanding();
    } else {
      setActiveTab('katalog');
    }
  };

  const isPricelistActive = activeTab === 'katalog' || activeTab === 'pricelist-sheets';
  const isStripActive = activeTab === 'strip-builder';
  const isRulesActive = activeTab === 'rules';

  return (
    <>
      {announcementInfo.active && announcementInfo.text && (
        <div className="lg:hidden bg-[#2A2A2A] text-[#F2E9E4] border-b border-white/10 py-1.5 px-3 text-xs font-semibold sticky top-0 z-40 flex items-center gap-2">
          <div className={`hamasa-marquee-wrap flex-1 ${isMarqueePaused ? 'hamasa-marquee-paused' : ''}`}>
            <div className="hamasa-marquee-track">
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="inline-flex items-center shrink-0" aria-hidden={dupIdx === 1}>
                  {[0, 1, 2].map((itemIdx) => (
                    <span key={itemIdx} className="inline-flex items-center gap-2 pr-10 tracking-wide">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#A9BCA7] shrink-0" aria-hidden="true" />
                      <span>{announcementInfo.text}</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsMarqueePaused((p) => !p)}
            aria-label={isMarqueePaused ? 'Lanjutkan teks pengumuman' : 'Jeda teks pengumuman'}
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-[#F2E9E4] flex items-center justify-center shrink-0 transition-colors"
          >
            {isMarqueePaused ? <Play className="w-3.5 h-3.5" aria-hidden="true" /> : <Pause className="w-3.5 h-3.5" aria-hidden="true" />}
          </button>
        </div>
      )}

      <header
        ref={headerRef}
        className={`hidden lg:block sticky top-0 z-40 relative transition-[background-color,box-shadow,border-color] duration-200 ${
          isScrolled
            ? 'bg-[#FDFBF7]/95 backdrop-blur-md border-b border-[#E5D9D1] shadow-xs'
            : 'bg-[#FDFBF7] border-b border-[#E5D9D1]'
        }`}
      >
        {/* Top operational info bar */}
        <div className="bg-[#2A2A2A] text-[#F2E9E4] text-xs py-1.5 px-6 sm:px-8 border-b border-white/10">
          <div className="max-w-[1440px] mx-auto flex justify-between items-center gap-4">
            <div className="flex items-center gap-2 font-medium">
              <span
                className={`inline-block w-2 h-2 rounded-full shrink-0 ${isOpen ? 'bg-[#A9BCA7]' : 'bg-rose-400'}`}
                aria-hidden="true"
              />
              <span className={`font-semibold text-[11px] tracking-wide ${isOpen ? 'text-[#A9BCA7]' : 'text-rose-200'}`}>
                {isOpen ? 'Studio buka hari ini, 08:00 - 21:00 WIB' : 'Studio tutup (buka 08:00 - 21:00 WIB)'}
              </span>
            </div>

            {announcementInfo.active && announcementInfo.text && (
              <div className="hidden md:flex items-center gap-2 px-3 py-0.5 rounded-lg bg-white/8 text-[#F2E9E4] border border-white/15 text-[11px] font-semibold w-full max-w-md overflow-hidden">
                <div className={`hamasa-marquee-wrap flex-1 ${isMarqueePaused ? 'hamasa-marquee-paused' : ''}`}>
                  <div className="hamasa-marquee-track hamasa-marquee-track-desktop">
                    {[0, 1].map((dupIdx) => (
                      <div key={dupIdx} className="inline-flex items-center shrink-0" aria-hidden={dupIdx === 1}>
                        {[0, 1, 2].map((itemIdx) => (
                          <span key={itemIdx} className="inline-flex items-center gap-2 pr-8">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#A9BCA7] shrink-0" aria-hidden="true" />
                            <span>{announcementInfo.text}</span>
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMarqueePaused((p) => !p)}
                  aria-label={isMarqueePaused ? 'Lanjutkan teks pengumuman' : 'Jeda teks pengumuman'}
                  className="p-1 rounded hover:bg-white/15 text-[#A9BCA7] shrink-0 transition-colors"
                >
                  {isMarqueePaused ? <Play className="w-3 h-3" aria-hidden="true" /> : <Pause className="w-3 h-3" aria-hidden="true" />}
                </button>
              </div>
            )}

            <a
              href={`https://wa.me/${currentBranchInfo.whatsappNumber || (selectedBranch === 'cabang-2' ? '6285168879214' : '6287777538164')}?text=Halo%20Admin%20${encodeURIComponent(currentBranchInfo.name)},%20saya%20mau%20tanya%20jadwal%20slot%20kosong`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#F2E9E4] hover:text-white flex items-center gap-1.5 transition-colors font-semibold text-[11px]"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#A9BCA7]" aria-hidden="true" />
              <span>Admin WA ({currentBranchInfo.badge}): +62 {currentBranchInfo.whatsappDisplay?.replace(/^0/, '') || (selectedBranch === 'cabang-2' ? '851-6887-9214' : '877-7753-8164')}</span>
            </a>
          </div>
        </div>

        {/* Main Header */}
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8 h-16 flex items-center justify-between gap-4">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleGoHome}
            className="flex items-center gap-3 rounded-lg px-1 py-1 transition-opacity hover:opacity-85"
            aria-label="Hamasa.Pict, kembali ke beranda"
          >
            <img
              src="/images/hamasa-logo-official.png"
              alt="Hamasa.Pict"
              width={172}
              height={76}
              className="h-9 w-auto object-contain"
            />
          </motion.button>

          {/* Desktop Navigation Tabs with Motion shared-element spring pill */}
          <nav aria-label="Navigasi utama" className="hidden lg:flex items-center gap-1 bg-[#FAF6F2] p-1 rounded-xl border border-[#E5D9D1]">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={handleGoHome}
              className="min-h-[38px] w-9 flex items-center justify-center rounded-lg text-[#465B45] hover:text-[#2A2A2A] hover:bg-[#F2E9E4] transition-colors"
              title="Beranda"
              aria-label="Kembali ke beranda"
            >
              <Home className="w-4 h-4 stroke-[1.8]" aria-hidden="true" />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onNavigateToPricelist || (() => setActiveTab('katalog'))}
              className={`relative z-0 min-h-[38px] px-4 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-1.5 font-sans font-bold tracking-wide ${
                isPricelistActive ? 'text-white' : 'text-[#3A3A3A] hover:bg-[#F2E9E4]'
              }`}
            >
              {isPricelistActive && (
                <motion.span
                  layoutId="header-active-nav"
                  transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.32 }}
                  className="absolute inset-0 rounded-lg bg-[#2A2A2A] -z-10"
                />
              )}
              <Camera className={`w-3.5 h-3.5 stroke-[1.8] ${isPricelistActive ? 'text-[#A9BCA7]' : 'text-[#465B45]'}`} aria-hidden="true" />
              <span>Pricelist</span>
            </motion.button>

            {stripConfig.active !== false && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab('strip-builder')}
                className={`relative z-0 min-h-[38px] px-4 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-1.5 font-sans font-bold tracking-wide ${
                  isStripActive ? 'text-white' : 'text-[#3A3A3A] hover:bg-[#F2E9E4]'
                }`}
              >
                {isStripActive && (
                  <motion.span
                    layoutId="header-active-nav"
                    transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.32 }}
                    className="absolute inset-0 rounded-lg bg-[#2A2A2A] -z-10"
                  />
                )}
                <Layers className={`w-3.5 h-3.5 stroke-[1.8] ${isStripActive ? 'text-[#A9BCA7]' : 'text-[#465B45]'}`} aria-hidden="true" />
                <span>{stripConfig.navLabel || 'Photo Strip'}</span>
              </motion.button>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setActiveTab('rules')}
              className={`relative z-0 min-h-[38px] px-4 py-1.5 rounded-lg text-xs transition-colors flex items-center gap-1.5 font-sans font-bold tracking-wide ${
                isRulesActive ? 'text-white' : 'text-[#3A3A3A] hover:bg-[#F2E9E4]'
              }`}
            >
              {isRulesActive && (
                <motion.span
                  layoutId="header-active-nav"
                  transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.32 }}
                  className="absolute inset-0 rounded-lg bg-[#2A2A2A] -z-10"
                />
              )}
              <MapPin className={`w-3.5 h-3.5 stroke-[1.8] ${isRulesActive ? 'text-[#A9BCA7]' : 'text-[#465B45]'}`} aria-hidden="true" />
              <span>Lokasi</span>
            </motion.button>
          </nav>

          {/* Branch Switcher */}
          <div className="flex items-center gap-2.5">
            {onOpenBranchModal && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onOpenBranchModal}
                className="min-h-[42px] flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-[#F2E9E4] text-[#2A2A2A] font-sans font-bold text-xs border border-[#E5D9D1] hover:border-[#3A3A3A] transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-[#465B45] stroke-[1.9]" aria-hidden="true" />
                <span>{currentBranchInfo.shortName}</span>
                <span className="text-[11px] text-[#465B45] font-bold underline underline-offset-2 ml-0.5">Ganti</span>
              </motion.button>
            )}
          </div>
        </div>

        {/* Subtle Editorial Scroll Progress Hairline driven by GSAP ScrollTrigger */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-transparent overflow-hidden"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full bg-gradient-to-r from-[#465B45] via-[#6E856C] to-[#A9BCA7] will-change-transform"
          />
        </div>
      </header>
    </>
  );
};
