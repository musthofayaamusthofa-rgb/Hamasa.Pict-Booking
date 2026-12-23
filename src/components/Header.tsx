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
  isLanding?: boolean;
  onOpenBranchModal?: () => void;
  onOpenBooking?: () => void;
  onBackToLanding?: () => void;
  onNavigateToPricelist?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  selectedBranch = 'cabang-1',
  isLanding = false,
  onOpenBranchModal,
  onOpenBooking,
  onBackToLanding,
  onNavigateToPricelist,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMarqueePaused, setIsMarqueePaused] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const mobileProgressBarRef = useRef<HTMLDivElement | null>(null);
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
      const bars = [progressBarRef.current, mobileProgressBarRef.current].filter(
        (el): el is HTMLDivElement => Boolean(el)
      );
      if (bars.length === 0) return;

      gsap.set(bars, { scaleX: 0, transformOrigin: 'left center' });
      gsap.to(bars, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: document.documentElement,
          start: 0,
          end: 'max',
          scrub: 0.15,
        },
      });
    },
    []
  );

  const handleGoHome = () => {
    if (onBackToLanding) {
      onBackToLanding();
    } else {
      setActiveTab('katalog');
    }
  };

  const isHomeActive = Boolean(isLanding);
  const isPricelistActive = !isHomeActive && (activeTab === 'katalog' || activeTab === 'pricelist-sheets');
  const isStripActive = activeTab === 'strip-builder';
  const isRulesActive = activeTab === 'rules';

  return (
    <>
      {/* Mobile GSAP ScrollTrigger Hairline Progress Bar */}
      <div
        aria-hidden="true"
        className="lg:hidden pointer-events-none fixed top-0 left-0 right-0 z-50 h-[2.5px] bg-[#E6DFD5]/60 overflow-hidden"
      >
        <div
          ref={mobileProgressBarRef}
          className="h-full w-full bg-gradient-to-r from-[#8A7B6A] via-[#DFD2C0] to-[#262422] will-change-transform"
        />
      </div>

      {announcementInfo.active && announcementInfo.text && (
        <div className="lg:hidden bg-[#EFEAE1] text-[#262422] border-b border-[#DDD4C7] py-1.5 px-3 text-xs font-semibold sticky top-0 z-40 flex items-center gap-2">
          <div className={`hamasa-marquee-wrap flex-1 ${isMarqueePaused ? 'hamasa-marquee-paused' : ''}`}>
            <div className="hamasa-marquee-track">
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="inline-flex items-center shrink-0" aria-hidden={dupIdx === 1}>
                  {[0, 1, 2].map((itemIdx) => (
                    <span key={itemIdx} className="inline-flex items-center gap-2 pr-10 tracking-wide">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#8A7B6A] shrink-0" aria-hidden="true" />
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
            className="w-7 h-7 rounded-full bg-[#262422]/8 hover:bg-[#262422]/15 text-[#262422] flex items-center justify-center shrink-0 transition-colors"
          >
            {isMarqueePaused ? <Play className="w-3.5 h-3.5" aria-hidden="true" /> : <Pause className="w-3.5 h-3.5" aria-hidden="true" />}
          </button>
        </div>
      )}

      <header
        ref={headerRef}
        className={`hidden lg:block sticky top-0 z-40 transition-[background-color,box-shadow,border-color] duration-300 ${
          isScrolled
            ? 'bg-[#FBF9F5]/95 backdrop-blur-xl border-b border-[#DDD4C7] shadow-[0_10px_30px_-18px_rgba(38,36,34,0.16)]'
            : 'bg-[#FBF9F5] border-b border-[#E6DFD5]'
        }`}
      >
        {/* Top Warm Linen Utility Strip (Amore Editorial Style) */}
        <div className="bg-[#EFEAE1] text-[#5E5850] text-[11px] py-1.5 px-6 sm:px-8 border-b border-[#E2DACE]">
          <div className="max-w-[1440px] mx-auto flex justify-between items-center gap-4">
            <div className="flex items-center gap-2 font-medium">
              <span
                className={`inline-block w-2 h-2 rounded-full shrink-0 ${isOpen ? 'bg-[#5C725A]' : 'bg-rose-500'}`}
                aria-hidden="true"
              />
              <span className={`font-semibold tracking-wide ${isOpen ? 'text-[#262422]' : 'text-rose-700'}`}>
                {isOpen ? 'Buka Hari Ini • 08:00 - 21:00 WIB' : 'Tutup Sementara • Buka 08:00 - 21:00 WIB'}
              </span>
            </div>

            {announcementInfo.active && announcementInfo.text ? (
              <div className="hidden md:flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#FBF9F5] text-[#262422] border border-[#DDD4C7] text-[11px] font-semibold w-full max-w-md overflow-hidden">
                <div className={`hamasa-marquee-wrap flex-1 ${isMarqueePaused ? 'hamasa-marquee-paused' : ''}`}>
                  <div className="hamasa-marquee-track hamasa-marquee-track-desktop">
                    {[0, 1].map((dupIdx) => (
                      <div key={dupIdx} className="inline-flex items-center shrink-0" aria-hidden={dupIdx === 1}>
                        {[0, 1, 2].map((itemIdx) => (
                          <span key={itemIdx} className="inline-flex items-center gap-2 pr-8">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#8A7B6A] shrink-0" aria-hidden="true" />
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
                  className="p-1 rounded-full hover:bg-[#EFEAE1] text-[#6E675E] shrink-0 transition-colors"
                >
                  {isMarqueePaused ? <Play className="w-3 h-3" aria-hidden="true" /> : <Pause className="w-3 h-3" aria-hidden="true" />}
                </button>
              </div>
            ) : (
              <div className="hidden xl:flex items-center gap-2 text-[10.5px] tracking-[0.22em] uppercase text-[#7E7469]">
                <span>Abadikan Moment Bahagia Mu</span>
              </div>
            )}

            <a
              href={`https://wa.me/${currentBranchInfo.whatsappNumber || '6289524627688'}?text=Halo%20Admin%20Hamasa.Pict,%20saya%20mau%20tanya%20jadwal%20slot%20kosong`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#262422] hover:text-[#8A7B6A] flex items-center gap-1.5 transition-colors font-semibold"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#8A7B6A]" aria-hidden="true" />
              <span>Admin WA: {currentBranchInfo.whatsappDisplay || '0895-2462-7688'}</span>
            </a>
          </div>
        </div>

        {/* Main Alabaster Ivory Editorial Navbar */}
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8 h-[72px] flex items-center justify-between gap-4">
          {/* Official Brand Lockup directly on Alabaster Ivory */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleGoHome}
            className="flex items-center gap-3 rounded-lg px-1 py-1 transition-opacity hover:opacity-80"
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

          {/* Soft Warm Sand Navigation Pill */}
          <nav
            aria-label="Navigasi utama"
            className="hidden lg:flex items-center gap-1 bg-[#F2ECE3] p-1.5 rounded-full border border-[#E2DACE]"
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={handleGoHome}
              className={`relative z-0 min-h-[36px] px-4 py-1.5 flex items-center gap-1.5 rounded-full text-xs font-sans font-bold tracking-wider uppercase transition-colors ${
                isHomeActive ? 'text-[#FBF9F5]' : 'text-[#5E5850] hover:text-[#262422] hover:bg-[#FBF9F5]'
              }`}
              title="Beranda"
              aria-label="Kembali ke beranda"
            >
              {isHomeActive && (
                <motion.span
                  layoutId="header-active-nav"
                  transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.34 }}
                  className="absolute inset-0 rounded-full bg-[#262422] -z-10 shadow-xs"
                />
              )}
              <Home className={`w-3.5 h-3.5 stroke-[1.8] ${isHomeActive ? 'text-[#DFD2C0]' : 'text-[#8A7B6A]'}`} aria-hidden="true" />
              <span>Beranda</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onNavigateToPricelist || (() => setActiveTab('katalog'))}
              className={`relative z-0 min-h-[36px] px-4 py-1.5 rounded-full text-xs transition-colors flex items-center gap-1.5 font-sans font-bold tracking-wider uppercase ${
                isPricelistActive ? 'text-[#FBF9F5]' : 'text-[#5E5850] hover:text-[#262422] hover:bg-[#FBF9F5]'
              }`}
            >
              {isPricelistActive && (
                <motion.span
                  layoutId="header-active-nav"
                  transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.34 }}
                  className="absolute inset-0 rounded-full bg-[#262422] -z-10 shadow-xs"
                />
              )}
              <Camera className={`w-3.5 h-3.5 stroke-[1.9] ${isPricelistActive ? 'text-[#DFD5C7]' : 'text-[#8A7B6A]'}`} aria-hidden="true" />
              <span>Pricelist</span>
            </motion.button>

            {stripConfig.active !== false && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab('strip-builder')}
                className={`relative z-0 min-h-[36px] px-4 py-1.5 rounded-full text-xs transition-colors flex items-center gap-1.5 font-sans font-bold tracking-wider uppercase ${
                  isStripActive ? 'text-[#FBF9F5]' : 'text-[#5E5850] hover:text-[#262422] hover:bg-[#FBF9F5]'
                }`}
              >
                {isStripActive && (
                  <motion.span
                    layoutId="header-active-nav"
                    transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.34 }}
                    className="absolute inset-0 rounded-full bg-[#262422] -z-10 shadow-xs"
                  />
                )}
                <Layers className={`w-3.5 h-3.5 stroke-[1.9] ${isStripActive ? 'text-[#DFD5C7]' : 'text-[#8A7B6A]'}`} aria-hidden="true" />
                <span>{stripConfig.navLabel || 'Photo Strip'}</span>
              </motion.button>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setActiveTab('rules')}
              className={`relative z-0 min-h-[36px] px-4 py-1.5 rounded-full text-xs transition-colors flex items-center gap-1.5 font-sans font-bold tracking-wider uppercase ${
                isRulesActive ? 'text-[#FBF9F5]' : 'text-[#5E5850] hover:text-[#262422] hover:bg-[#FBF9F5]'
              }`}
            >
              {isRulesActive && (
                <motion.span
                  layoutId="header-active-nav"
                  transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.34 }}
                  className="absolute inset-0 rounded-full bg-[#262422] -z-10 shadow-xs"
                />
              )}
              <MapPin className={`w-3.5 h-3.5 stroke-[1.9] ${isRulesActive ? 'text-[#DFD5C7]' : 'text-[#8A7B6A]'}`} aria-hidden="true" />
              <span>Info &amp; Ketentuan</span>
            </motion.button>
          </nav>

          {/* Right Controls: Crisp Matte Charcoal CTA Button (Amore Events Signature) */}
          <div className="flex items-center gap-2.5">
            {onOpenBranchModal && branches.length > 1 && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onOpenBranchModal}
                className="min-h-[40px] flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#F2ECE3] hover:bg-[#EAE2D6] text-[#262422] font-sans font-semibold text-xs border border-[#DDD4C7] transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-[#8A7B6A] stroke-[1.9]" aria-hidden="true" />
                <span>{currentBranchInfo.shortName}</span>
                <span className="text-[11px] text-[#8A7B6A] font-bold underline underline-offset-2 ml-0.5">Ganti</span>
              </motion.button>
            )}

            {onOpenBooking && (
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={onOpenBooking}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#262422] hover:bg-[#3A3632] text-[#FBF9F5] font-sans font-bold text-xs tracking-wider uppercase transition-colors shadow-xs"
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
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-[#E6DFD5]/60 overflow-hidden"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full bg-gradient-to-r from-[#B5A695] via-[#8A7B6A] to-[#262422] will-change-transform"
          />
        </div>
      </header>
    </>
  );
};
