import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Camera, Layers, MapPin, MessageCircle, Home, Pause, Play, ArrowUpRight } from 'lucide-react';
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
  onOpenBooking,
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
      setIsScrolled(window.scrollY > 24);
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
        <div className="lg:hidden bg-[#110E0C] text-[#F2E9E4] border-b border-[#D8B994]/18 py-1.5 px-3 text-xs font-semibold sticky top-0 z-40 flex items-center gap-2">
          <div className={`hamasa-marquee-wrap flex-1 ${isMarqueePaused ? 'hamasa-marquee-paused' : ''}`}>
            <div className="hamasa-marquee-track">
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="inline-flex items-center shrink-0" aria-hidden={dupIdx === 1}>
                  {[0, 1, 2].map((itemIdx) => (
                    <span key={itemIdx} className="inline-flex items-center gap-2 pr-10 tracking-wide">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#D8B994] shrink-0" aria-hidden="true" />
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
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-[#D8B994] flex items-center justify-center shrink-0 transition-colors"
          >
            {isMarqueePaused ? <Play className="w-3.5 h-3.5" aria-hidden="true" /> : <Pause className="w-3.5 h-3.5" aria-hidden="true" />}
          </button>
        </div>
      )}

      <header
        ref={headerRef}
        className={`hidden lg:block sticky top-0 z-40 transition-[background-color,box-shadow,border-color] duration-300 ${
          isScrolled
            ? 'bg-[#120F0D]/92 backdrop-blur-xl border-b border-[#D8B994]/20 shadow-[0_12px_36px_-16px_rgba(0,0,0,0.65)]'
            : 'bg-[#13100E] border-b border-[#D8B994]/14'
        }`}
      >
        {/* Top Utility Strip (Lenscraft Editorial Style) */}
        <div className="bg-[#0C0A08] text-[#E6DDD5] text-[11px] py-1.5 px-6 sm:px-8 border-b border-white/[0.06]">
          <div className="max-w-[1440px] mx-auto flex justify-between items-center gap-4">
            <div className="flex items-center gap-2 font-medium">
              <span
                className={`inline-block w-2 h-2 rounded-full shrink-0 ${isOpen ? 'bg-[#A9BCA7]' : 'bg-rose-400'}`}
                aria-hidden="true"
              />
              <span className={`font-semibold tracking-wide ${isOpen ? 'text-[#D8B994]' : 'text-rose-300'}`}>
                {isOpen ? 'Buka Hari Ini • 08:00 - 21:00 WIB' : 'Tutup Sementara • Buka 08:00 - 21:00 WIB'}
              </span>
            </div>

            {announcementInfo.active && announcementInfo.text ? (
              <div className="hidden md:flex items-center gap-2 px-3 py-0.5 rounded-full bg-white/[0.05] text-[#F2E9E4] border border-[#D8B994]/20 text-[11px] font-semibold w-full max-w-md overflow-hidden">
                <div className={`hamasa-marquee-wrap flex-1 ${isMarqueePaused ? 'hamasa-marquee-paused' : ''}`}>
                  <div className="hamasa-marquee-track hamasa-marquee-track-desktop">
                    {[0, 1].map((dupIdx) => (
                      <div key={dupIdx} className="inline-flex items-center shrink-0" aria-hidden={dupIdx === 1}>
                        {[0, 1, 2].map((itemIdx) => (
                          <span key={itemIdx} className="inline-flex items-center gap-2 pr-8">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#D8B994] shrink-0" aria-hidden="true" />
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
                  className="p-1 rounded-full hover:bg-white/15 text-[#D8B994] shrink-0 transition-colors"
                >
                  {isMarqueePaused ? <Play className="w-3 h-3" aria-hidden="true" /> : <Pause className="w-3 h-3" aria-hidden="true" />}
                </button>
              </div>
            ) : (
              <div className="hidden xl:flex items-center gap-2 text-[11px] tracking-[0.18em] uppercase text-[#C9BAAC]">
                <span className="text-[#D8B994]">+</span>
                <span>Abadikan Moment Bahagia Mu</span>
                <span className="text-[#D8B994]">+</span>
              </div>
            )}

            <a
              href={`https://wa.me/${currentBranchInfo.whatsappNumber || (selectedBranch === 'cabang-2' ? '6285168879214' : '6287777538164')}?text=Halo%20Admin%20${encodeURIComponent(currentBranchInfo.name)},%20saya%20mau%20tanya%20jadwal%20slot%20kosong`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#E6DDD5] hover:text-[#D8B994] flex items-center gap-1.5 transition-colors font-semibold"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#D8B994]" aria-hidden="true" />
              <span>Admin WA ({currentBranchInfo.badge}): +62 {currentBranchInfo.whatsappDisplay?.replace(/^0/, '') || (selectedBranch === 'cabang-2' ? '851-6887-9214' : '877-7753-8164')}</span>
            </a>
          </div>
        </div>

        {/* Main Obsidian & Smoked-Glass Navbar */}
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8 h-[70px] flex items-center justify-between gap-4">
          {/* Official Brand Lockup */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleGoHome}
            className="flex items-center gap-3 rounded-xl px-1 py-1 transition-opacity hover:opacity-90"
            aria-label="Hamasa.Pict, kembali ke beranda"
          >
            <div className="bg-[#FDFBF7] px-3 py-1 rounded-xl border border-[#D8B994]/35 shadow-sm">
              <img
                src="/images/hamasa-logo-official.png"
                alt="Hamasa.Pict"
                width={172}
                height={76}
                className="h-8 w-auto object-contain"
              />
            </div>
          </motion.button>

          {/* Floating Smoked-Glass Navigation Pill (Rooms of Light × ArtVista) */}
          <nav
            aria-label="Navigasi utama"
            className="hidden lg:flex items-center gap-1 bg-white/[0.04] backdrop-blur-md p-1.5 rounded-full border border-[#E5C9A8]/18"
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={handleGoHome}
              className="min-h-[36px] px-3.5 flex items-center gap-1.5 rounded-full text-xs font-sans font-semibold tracking-wider uppercase text-[#E6DDD5] hover:text-white hover:bg-white/[0.08] transition-colors"
              title="Beranda"
              aria-label="Kembali ke beranda"
            >
              <Home className="w-3.5 h-3.5 text-[#D8B994] stroke-[1.8]" aria-hidden="true" />
              <span>Beranda</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onNavigateToPricelist || (() => setActiveTab('katalog'))}
              className={`relative z-0 min-h-[36px] px-4 py-1.5 rounded-full text-xs transition-colors flex items-center gap-1.5 font-sans font-bold tracking-wider uppercase ${
                isPricelistActive ? 'text-[#14110F]' : 'text-[#E6DDD5] hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {isPricelistActive && (
                <motion.span
                  layoutId="header-active-nav"
                  transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.34 }}
                  className="absolute inset-0 rounded-full bg-[#D8B994] -z-10 shadow-sm"
                />
              )}
              <Camera className={`w-3.5 h-3.5 stroke-[1.9] ${isPricelistActive ? 'text-[#14110F]' : 'text-[#D8B994]'}`} aria-hidden="true" />
              <span>Pricelist</span>
            </motion.button>

            {stripConfig.active !== false && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab('strip-builder')}
                className={`relative z-0 min-h-[36px] px-4 py-1.5 rounded-full text-xs transition-colors flex items-center gap-1.5 font-sans font-bold tracking-wider uppercase ${
                  isStripActive ? 'text-[#14110F]' : 'text-[#E6DDD5] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {isStripActive && (
                  <motion.span
                    layoutId="header-active-nav"
                    transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.34 }}
                    className="absolute inset-0 rounded-full bg-[#D8B994] -z-10 shadow-sm"
                  />
                )}
                <Layers className={`w-3.5 h-3.5 stroke-[1.9] ${isStripActive ? 'text-[#14110F]' : 'text-[#D8B994]'}`} aria-hidden="true" />
                <span>{stripConfig.navLabel || 'Photo Strip'}</span>
              </motion.button>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setActiveTab('rules')}
              className={`relative z-0 min-h-[36px] px-4 py-1.5 rounded-full text-xs transition-colors flex items-center gap-1.5 font-sans font-bold tracking-wider uppercase ${
                isRulesActive ? 'text-[#14110F]' : 'text-[#E6DDD5] hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {isRulesActive && (
                <motion.span
                  layoutId="header-active-nav"
                  transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.34 }}
                  className="absolute inset-0 rounded-full bg-[#D8B994] -z-10 shadow-sm"
                />
              )}
              <MapPin className={`w-3.5 h-3.5 stroke-[1.9] ${isRulesActive ? 'text-[#14110F]' : 'text-[#D8B994]'}`} aria-hidden="true" />
              <span>Lokasi</span>
            </motion.button>
          </nav>

          {/* Right Controls: Studio Switcher + Champagne Gold Booking CTA */}
          <div className="flex items-center gap-2.5">
            {onOpenBranchModal && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onOpenBranchModal}
                className="min-h-[40px] flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/[0.05] hover:bg-white/[0.11] text-[#F2E9E4] font-sans font-semibold text-xs border border-[#E5C9A8]/20 hover:border-[#D8B994]/50 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-[#D8B994] stroke-[1.9]" aria-hidden="true" />
                <span>{currentBranchInfo.shortName}</span>
                <span className="text-[11px] text-[#D8B994] font-bold underline underline-offset-2 ml-0.5">Ganti</span>
              </motion.button>
            )}

            {onOpenBooking && (
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={onOpenBooking}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#D8B994] hover:bg-[#E6CCA9] text-[#14110F] font-sans font-bold text-xs tracking-wider uppercase transition-colors shadow-[0_6px_20px_-6px_rgba(216,185,148,0.55)]"
              >
                <span>Booking Sesi</span>
                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.2]" aria-hidden="true" />
              </motion.button>
            )}
          </div>
        </div>

        {/* GSAP ScrollTrigger Hairline Progress Bar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-white/[0.04] overflow-hidden"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full bg-gradient-to-r from-[#B5926B] via-[#D8B994] to-[#A9BCA7] will-change-transform"
          />
        </div>
      </header>
    </>
  );
};
