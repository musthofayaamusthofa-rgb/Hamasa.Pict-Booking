import studioConfig from '../data/studioConfig.json';
import { useStudioConfig, getActiveReviews, getGoogleReviewSummary, isPromoApplicableToBranch, getPromoBranchRestrictionLabel, getPromoDateRangeLabel, tryGitHubRawImageFallback } from '../utils/studioConfigManager';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { StudioBranch } from '../types';
import { STUDIO_BRANCHES } from '../data/pricelistData';
import {
  Check,
  X,
  ArrowRight,
  ArrowUpRight,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Star,
  ShieldCheck,
  Clock,
  Award,
  Palette,
  Layers,
  HeartHandshake,
  Sliders,
  Image as ImageIcon,
  Camera,
  Calendar,
  MessageCircle,
  Instagram,
  RefreshCw,
  Tag,
  Copy,
  Gift,
  CheckCircle2,
  BookOpen,
  Network,
  Images,
  ZoomIn,
  Eye,
  ArrowLeft,
  Users,
  Pause,
  Play
} from 'lucide-react';
import { AlvieroHistoryModal } from './AlvieroHistoryModal';
import { useMobileBackButton } from '../hooks/useMobileBackButton';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { MotionReveal } from './MotionReveal';
import { smoothScrollTo } from './SmoothScrollProvider';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface BranchSelectorViewProps {
  selectedBranch: StudioBranch;
  onSelectBranch: (branch: StudioBranch) => void;
  onSelectCategory?: (category: string, branch?: StudioBranch) => void;
  onOpenBooking?: (promoCode?: string, packageId?: string, targetBranch?: StudioBranch) => void;
  onNavigateToLocation?: () => void;
  onOpenBeautyModal?: (studio: 'Studio 1' | 'Studio 2') => void;
  onClose?: () => void;
  canDismiss?: boolean;
}

/**
 * Daftar Foto Background Studio untuk Hero Banner Slider
 */
export const BACKGROUND_BANNER_IMAGES = [
  { id: '1', image: '/images/backdrops/backdrop-1.jpg', title: 'Mint Modern Aesthetic Sofa', theme: 'Fresh & Elegant' },
  { id: '2', image: '/images/backdrops/backdrop-2.jpg', title: 'Bohemian Rustic Texture Wall', theme: 'Warm Natural' },
  { id: '3', image: '/images/backdrops/backdrop-3.jpg', title: 'Black Arch Window Bar Stool', theme: 'Bold & Chic' },
  { id: '4', image: '/images/backdrops/backdrop-4.jpg', title: 'Charcoal Classic Deep Sofa', theme: 'Timeless Luxury' },
  { id: '5', image: '/images/backdrops/backdrop-5.jpg', title: 'Luxury White Fireplace & Frame', theme: 'European Royal' },
  { id: '6', image: '/images/backdrops/backdrop-6.jpg', title: 'Warm Beige Classic Armchair', theme: 'Cozy Editorial' },
  { id: '7', image: '/images/backdrops/backdrop-7.jpg', title: 'White Arch Windows & Grey Sofa', theme: 'Minimalist Bright' },
];

export const BACKDROP_BANNER_IMAGES = BACKGROUND_BANNER_IMAGES;

interface BackgroundHeroSliderProps {
  onViewPlans?: () => void;
  onOpenAbout?: () => void;
  onOpenBooking?: () => void;
  onNavigateToLocation?: () => void;
  isOpen?: boolean;
}

export type BackdropHeroSliderProps = BackgroundHeroSliderProps;

/**
 * Cinematic Full-Bleed Hero Stage (Lenscraft × ArtVista × Rooms of Light Fusion)
 * Driven by GSAP ScrollTrigger parallax + Motion spring crossfade + Smoked Bronze Glass Dock
 */
export const BackgroundHeroSlider: React.FC<BackgroundHeroSliderProps> = ({
  onViewPlans,
  onOpenAbout,
  onOpenBooking,
  onNavigateToLocation,
  isOpen = true,
}) => {
  const studioConfig = useStudioConfig();
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });
  const [isHoverPaused, setIsHoverPaused] = useState<boolean>(false);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const parallaxRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const bannerSlides = useMemo(() => {
    const customSlides = ((studioConfig as any)?.heroBannerSlides as any[]);
    if (Array.isArray(customSlides) && customSlides.length > 0) {
      const activeOnly = customSlides.filter((s) => s.active !== false);
      if (activeOnly.length > 0) return activeOnly;
    }
    return BACKGROUND_BANNER_IMAGES;
  }, [studioConfig]);

  const safeIdx = Math.min(currentIdx, Math.max(0, bannerSlides.length - 1));

  useEffect(() => {
    if (isPaused || isHoverPaused || bannerSlides.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % bannerSlides.length);
    }, 5200);

    return () => clearInterval(interval);
  }, [isPaused, isHoverPaused, bannerSlides.length]);

  useGSAP(
    () => {
      const section = heroSectionRef.current;
      const parallax = parallaxRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.from('.hero-stagger', {
          opacity: 0,
          y: 22,
          duration: 0.8,
          stagger: 0.1,
          clearProps: 'transform,opacity',
        });
      });

      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        if (!parallax) return;
        gsap.fromTo(
          parallax,
          { yPercent: -5, scale: 1.1 },
          {
            yPercent: 7,
            scale: 1.04,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      });

      return () => mm.revert();
    },
    { scope: heroSectionRef }
  );

  const handleNext = () => {
    setCurrentIdx((prev) => (prev + 1) % bannerSlides.length);
  };

  const handlePrev = () => {
    setCurrentIdx((prev) => (prev - 1 + bannerSlides.length) % bannerSlides.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 50) handleNext();
    if (diff < -50) handlePrev();
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const landingEditorial = (studioConfig as any)?.landingEditorial || {};
  const heroTitle = landingEditorial.heroTitle || 'Fotografer Mu';
  const heroSubtitle =
    landingEditorial.heroSubtitle ||
    'Pilih paket wisuda, keluarga, pasangan, grup. Cek jadwal kosong langsung dan dapatkan seluruh file asli via Google Drive.';
  const heroPrimaryCta = landingEditorial.heroPrimaryCta || 'Pilih Studio & Pricelist';
  const heroSecondaryCta = landingEditorial.heroSecondaryCta || 'Tentang Hamasa.Pict';

  const heroTitleWords = heroTitle.trim().split(/\s+/);
  const heroTitleLead = heroTitleWords.length > 1 ? heroTitleWords.slice(0, -1).join(' ') : '';
  const heroTitleAccent = heroTitleWords.length > 1 ? heroTitleWords[heroTitleWords.length - 1] : heroTitle;

  const currentItem = bannerSlides[safeIdx] || bannerSlides[0];

  return (
    <section
      ref={heroSectionRef}
      aria-label="Hero Hamasa.Pict"
      className="relative w-full overflow-hidden select-none bg-[#120F0D] text-white flex flex-col"
      onMouseEnter={() => setIsHoverPaused(true)}
      onMouseLeave={() => setIsHoverPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* 1. Mobile Top Obsidian Brand Bar */}
      <div className="w-full bg-[#120F0D]/95 backdrop-blur-md px-4 py-2.5 flex lg:hidden items-center justify-between gap-3 border-b border-[#D8B994]/18 z-30">
        <div className="bg-[#FDFBF7] px-2.5 py-1 rounded-xl border border-[#D8B994]/30">
          <img
            src="/images/hamasa-logo-official.png"
            alt="Hamasa.Pict"
            width={150}
            height={66}
            className="h-7 w-auto object-contain"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.06] border border-[#E5C9A8]/18 text-[10.5px] font-sans font-semibold text-[#E6DDD5]">
            <span className={`w-1.5 h-1.5 rounded-full ${isOpen ? 'bg-[#A9BCA7]' : 'bg-rose-400'}`} aria-hidden="true" />
            <span>{isOpen ? 'Buka' : 'Tutup'}</span>
          </span>
          {onOpenBooking && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={onOpenBooking}
              className="min-h-[34px] px-3 py-1 rounded-full bg-[#D8B994] text-[#14110F] text-[11px] font-sans font-bold tracking-wide"
            >
              Booking
            </motion.button>
          )}
        </div>
      </div>

      {/* 2. Full-Bleed Cinematic Stage */}
      <div className="relative w-full min-h-[540px] sm:min-h-[600px] lg:min-h-[670px] flex flex-col justify-between overflow-hidden">
        {/* Parallax Photographic Backdrop */}
        <div ref={parallaxRef} className="absolute inset-0 w-full h-full pointer-events-none">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.img
              key={currentItem.id}
              src={currentItem.image}
              alt={currentItem.title}
              width={1440}
              height={900}
              fetchPriority="high"
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
              className="w-full h-full object-cover object-center absolute inset-0"
            />
          </AnimatePresence>
        </div>

        {/* Directional Warm Obsidian Editorial Scrims */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(100deg, rgba(14,11,9,0.92) 0%, rgba(14,11,9,0.74) 44%, rgba(14,11,9,0.34) 76%, rgba(14,11,9,0.52) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#120F0D] via-transparent to-[#120F0D]/40 pointer-events-none"
        />

        {/* Hero Inner Content Container */}
        <div className="relative z-20 w-full max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12 pt-10 sm:pt-16 lg:pt-20 pb-20 sm:pb-24 lg:pb-28 flex-1 flex flex-col justify-between gap-10">
          {/* Top-Right Active Slide Ambient Tag (Desktop) */}
          <div className="flex items-start justify-between gap-4">
            <div className="hero-stagger inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-bronze-soft text-[11px] font-sans font-semibold tracking-[0.16em] uppercase text-[#E6CCA9]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D8B994]" aria-hidden="true" />
              <span>Hamasa.Pict • Photography &amp; Studio</span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`slide-meta-${currentItem.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                className="hidden md:flex flex-col items-end text-right px-4 py-2 rounded-2xl glass-bronze-soft"
              >
                <span className="text-[10px] font-sans font-bold uppercase tracking-[0.16em] text-[#D8B994]">
                  {currentItem.theme}
                </span>
                <span className="text-xs font-serif font-bold text-white mt-0.5">
                  {currentItem.title}
                </span>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Center-Left Editorial Display Typography + Pill CTAs */}
          <div className="max-w-2xl space-y-5 sm:space-y-6 text-left my-auto">
            <h1 className="hero-stagger font-serif font-bold text-[34px] sm:text-5xl lg:text-[62px] text-white leading-[1.08] tracking-tight">
              {heroTitleLead ? (
                <>
                  <span>{heroTitleLead} </span>
                  <span className="text-[#D8B994] italic font-normal">{heroTitleAccent}</span>
                </>
              ) : (
                <span className="text-[#D8B994]">{heroTitleAccent}</span>
              )}
            </h1>

            <p className="hero-stagger font-sans text-sm sm:text-base lg:text-[17px] text-[#E6DDD5]/90 leading-[1.68] max-w-xl">
              {heroSubtitle}
            </p>

            <div className="hero-stagger flex flex-wrap items-center gap-3 pt-1">
              {onViewPlans && (
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onViewPlans}
                  className="min-h-[48px] px-6 sm:px-7 py-3 rounded-full bg-[#D8B994] hover:bg-[#E6CCA9] text-[#14110F] text-xs sm:text-sm font-sans font-bold tracking-wider uppercase inline-flex items-center gap-2 shadow-[0_12px_30px_-10px_rgba(216,185,148,0.6)] transition-colors"
                >
                  <span>{heroPrimaryCta}</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
                </motion.button>
              )}

              {onOpenAbout && (
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onOpenAbout}
                  className="min-h-[48px] px-6 py-3 rounded-full glass-bronze-soft hover:bg-white/[0.14] text-white text-xs sm:text-sm font-sans font-semibold tracking-wider uppercase inline-flex items-center gap-2 transition-colors"
                >
                  <span>{heroSecondaryCta}</span>
                </motion.button>
              )}
            </div>
          </div>

          {/* Bottom Row: Smoked-Bronze Glass Dock (ArtVista × Rooms of Light) + Carousel Controls */}
          <div className="hero-stagger flex flex-col md:flex-row md:items-end justify-between gap-4 pt-2">
            {/* Floating Smoked-Glass Trust & Open-Today Bar */}
            <div className="glass-bronze rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 inline-flex flex-wrap sm:flex-nowrap items-center divide-x divide-[#E5C9A8]/18 max-w-full">
              <div className="pr-4 sm:pr-5 flex items-center gap-2.5">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${isOpen ? 'bg-[#A9BCA7]' : 'bg-rose-400'}`}
                  aria-hidden="true"
                />
                <div className="text-left">
                  <div className="font-serif font-bold text-xs sm:text-sm text-white leading-tight">
                    {isOpen ? 'Buka Hari Ini' : 'Buka Besok'}
                  </div>
                  <div className="text-[10.5px] font-sans text-[#D8B994]">08:00 - 21:00 WIB</div>
                </div>
              </div>

              <button
                type="button"
                onClick={onNavigateToLocation || onViewPlans}
                className="px-4 sm:px-5 flex items-center gap-2 text-left hover:text-[#D8B994] transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#D8B994] shrink-0" aria-hidden="true" />
                <div>
                  <div className="font-serif font-bold text-xs sm:text-sm text-white leading-tight">2 Studio</div>
                  <div className="text-[10.5px] font-sans text-[#C9BAAC]">Junrejo &amp; Dinoyo</div>
                </div>
              </button>

              <div className="pl-4 sm:pl-5 hidden sm:flex items-center gap-2 text-left">
                <CheckCircle2 className="w-4 h-4 text-[#A9BCA7] shrink-0" aria-hidden="true" />
                <div>
                  <div className="font-serif font-bold text-xs sm:text-sm text-white leading-tight">All File Asli</div>
                  <div className="text-[10.5px] font-sans text-[#C9BAAC]">Via Google Drive</div>
                </div>
              </div>
            </div>

            {/* ArtVista Pill Dots + Minimalist Slide Controls */}
            {bannerSlides.length > 1 && (
              <div className="flex items-center justify-between md:justify-end gap-3">
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-full glass-bronze-soft">
                  {bannerSlides.map((slide, idx) => (
                    <button
                      key={slide.id || idx}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      aria-label={`Pilih slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${
                        safeIdx === idx ? 'w-7 bg-[#D8B994]' : 'w-1.5 bg-white/35 hover:bg-white/65'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={handlePrev}
                    aria-label="Slide sebelumnya"
                    className="w-10 h-10 rounded-full glass-bronze-soft hover:bg-white/[0.15] text-white flex items-center justify-center transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4 stroke-[2]" aria-hidden="true" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={handleNext}
                    aria-label="Slide berikutnya"
                    className="w-10 h-10 rounded-full glass-bronze-soft hover:bg-white/[0.15] text-white flex items-center justify-center transition-colors"
                  >
                    <ChevronRight className="w-4 h-4 stroke-[2]" aria-hidden="true" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => setIsPaused((p) => !p)}
                    aria-label={isPaused ? 'Putar otomatis galeri hero' : 'Jeda galeri hero'}
                    className="w-10 h-10 rounded-full glass-bronze-soft hover:bg-white/[0.15] text-[#D8B994] flex items-center justify-center transition-colors"
                  >
                    {isPaused ? <Play className="w-3.5 h-3.5" aria-hidden="true" /> : <Pause className="w-3.5 h-3.5" aria-hidden="true" />}
                  </motion.button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export const BackdropHeroSlider = BackgroundHeroSlider;

/**
 * Data Ulasan & Testimonial Klien Hamasa.Pict
 */
export interface ClientReview {
  id: string;
  name: string;
  avatar?: string;
  reviewerMeta?: string;
  date?: string;
  package: string;
  stars: number;
  text: string;
  branch: 'cabang-1' | 'cabang-2';
  studioBadge: string;
  reviewUrl: string;
}

export const GOOGLE_MAPS_STUDIO_1_URL = '';

export const GOOGLE_MAPS_STUDIO_2_URL = '';

// Default alias untuk kompatibilitas
export const GOOGLE_MAPS_REVIEW_URL = GOOGLE_MAPS_STUDIO_1_URL;

export const CLIENT_REVIEWS: ClientReview[] = [
  {
    id: '1',
    name: 'Naila Fatimatus Zahroh',
    avatar: '/images/reviews/naila-fatimatus.jpg',
    reviewerMeta: '1 ulasan · 5 foto',
    date: '3 bulan lalu',
    package: 'Paket Couple & Studio',
    stars: 5,
    text: 'Mbak resepsionisnya ramah polll. Mas fotografernya jg buaik bgt. Jago arahain gaya. Reschedule jg boleh karena ada alasan satu dan lain hal. Pokoknya love deh. Next mungkin kalo mau foto couple bisa kesini lagi!',
    branch: 'cabang-1',
    studioBadge: 'Studio 1 (Junrejo)',
    reviewUrl: GOOGLE_MAPS_STUDIO_1_URL,
  },
  {
    id: '2',
    name: 'Amelia Gibson',
    avatar: '/images/reviews/amelia-gibson.jpg',
    reviewerMeta: '4 ulasan · 4 foto',
    date: '2 bulan lalu',
    package: 'Paket Studio Personal',
    stars: 5,
    text: 'Bagus bangetttt dan pertama kali kesini tapi mbak2 sama mas2nya ramah banget bener2 membimbing dengan sabar apa yang aku gatau,,, btw makasi ya kak bakal langganan foto disini sih love it 😍😭🥰',
    branch: 'cabang-1',
    studioBadge: 'Studio 1 (Junrejo)',
    reviewUrl: GOOGLE_MAPS_STUDIO_1_URL,
  },
  {
    id: '3',
    name: 'Salshabilla HMP',
    avatar: '/images/reviews/salshabilla-hmp.jpg',
    reviewerMeta: '6 ulasan · 5 foto',
    date: '5 bulan lalu',
    package: 'Paket Studio & Self Photo',
    stars: 5,
    text: 'Tempat studio nya nyaman, segala request foto semua diturutin dan pelayanan nya top pokoknyaa! Fotografernya asik dan sabar ngarahin pose. Hasil foto dan cetakannya jernih mantap 😍🥰🥰',
    branch: 'cabang-1',
    studioBadge: 'Studio 1 (Junrejo)',
    reviewUrl: GOOGLE_MAPS_STUDIO_1_URL,
  },
  {
    id: '4',
    name: 'Citra Hudaya',
    avatar: '/images/reviews/citra-hudaya.jpg',
    reviewerMeta: 'Local Guide · 34 ulasan',
    date: '6 bulan lalu',
    package: 'Paket Wisuda & Family',
    stars: 5,
    text: 'Salah satu rekomendasi studio foto di area Junrejo. Tempatnya luas dan nyaman. Harganya standar dan ramah di kantong, fasilitasnya lengkap!',
    branch: 'cabang-1',
    studioBadge: 'Studio 1 (Junrejo)',
    reviewUrl: GOOGLE_MAPS_STUDIO_1_URL,
  },
  {
    id: '5',
    name: 'Defi Vatma',
    avatar: '/images/reviews/defi-vatma.jpg',
    reviewerMeta: '1 ulasan · 2 foto',
    date: '5 bulan lalu',
    package: 'Paket Foto Studio',
    stars: 5,
    text: 'Foto studio di sini bagus banget! Tempatnya nyaman, bersih, dan banyak pilihan background yang bagus. Fotografernya juga ramah, jadi nggak kaku pas difoto dibantu arahin pose juga. Lighting nya pas!',
    branch: 'cabang-1',
    studioBadge: 'Studio 1 (Junrejo)',
    reviewUrl: GOOGLE_MAPS_STUDIO_1_URL,
  },
  {
    id: '6',
    name: 'Faisal Ardiansyah',
    avatar: '/images/reviews/faisal-ardiansyah.jpg',
    reviewerMeta: '4 ulasan · 1 foto',
    date: '5 bulan lalu',
    package: 'Paket Family Studio',
    stars: 5,
    text: 'Tempat nyaman, harga terjangkau dan ramah anak. Pelayanan sangat oke, fotografer ramah dan komunikatif. Rekom banget buat warga Malang.. Gass kesini!',
    branch: 'cabang-1',
    studioBadge: 'Studio 1 (Junrejo)',
    reviewUrl: GOOGLE_MAPS_STUDIO_1_URL,
  },
  {
    id: '7',
    name: 'Rania Maharani',
    avatar: '/images/reviews/rania-maharani.jpg',
    reviewerMeta: 'Local Guide · 18 ulasan',
    date: '1 bulan lalu',
    package: 'Self Studio Dinoyo',
    stars: 5,
    text: 'Hamasa.Pict 2 di Dinoyo tempatnya super nyaman dan strategis di Ruko Gajayana! Konsep self photo studionya asik banget, lightingnya clean & estetik, properti lengkap. Puas banget foto bareng teman kampus!',
    branch: 'cabang-2',
    studioBadge: 'Studio 2 (Dinoyo)',
    reviewUrl: GOOGLE_MAPS_STUDIO_2_URL,
  },
  {
    id: '8',
    name: 'Dimas Prasetyo',
    avatar: '/images/reviews/dimas-prasetyo.jpg',
    reviewerMeta: '5 ulasan · 3 foto',
    date: '2 bulan lalu',
    package: 'Paket Wisuda & Group',
    stars: 5,
    text: 'Pelayanan di Hamasa.Pict 2 Dinoyo mantap pol! Fotografernya komunikatif dan pro ngarahin gaya buat yang kaku di depan kamera. Hasil file dan cetakan fotonya tajam, tempatnya sejuk ber-AC.',
    branch: 'cabang-2',
    studioBadge: 'Studio 2 (Dinoyo)',
    reviewUrl: GOOGLE_MAPS_STUDIO_2_URL,
  },
  {
    id: '9',
    name: 'Nabilla Putri Azzahra',
    avatar: '/images/reviews/nabilla-putri.jpg',
    reviewerMeta: '3 ulasan · 4 foto',
    date: '3 minggu lalu',
    package: 'Paket Couple Studio',
    stars: 5,
    text: 'Suka banget foto couple di Studio 2 Dinoyo! Pilihan background Tematik Cream dan Coklat Jendelanya estetik parah. Harganya worth it banget, staffnya ramah dan proses cetaknya cepet.',
    branch: 'cabang-2',
    studioBadge: 'Studio 2 (Dinoyo)',
    reviewUrl: GOOGLE_MAPS_STUDIO_2_URL,
  },
  {
    id: '10',
    name: 'Kevin Jonathan',
    avatar: '/images/reviews/kevin-jonathan.jpg',
    reviewerMeta: 'Local Guide · 42 ulasan',
    date: '1 bulan lalu',
    package: 'Personal & Pass Photo',
    stars: 5,
    text: 'Studio foto ter-recommended di area Dinoyo Lowokwaru. Lokasinya gampang dicari, parkir aman, studio luas. Buat pass photo dan foto profil hasilnya rapi dan pencahayaannya presisi!',
    branch: 'cabang-2',
    studioBadge: 'Studio 2 (Dinoyo)',
    reviewUrl: GOOGLE_MAPS_STUDIO_2_URL,
  },
];

/**
 * Komponen Carousel Testimonial Klien (Desain Tegas, Bersih & Responsif Desktop)
 * Terhubung langsung dengan Google Review Studio 1 (Junrejo) & Studio 2 (Dinoyo)
 */
export const ClientReviewCarousel: React.FC = () => {
  const studioConfig = useStudioConfig();
  const allReviews = useMemo(() => getActiveReviews(studioConfig, CLIENT_REVIEWS), [studioConfig]);
  const reviewSummary = useMemo(() => getGoogleReviewSummary(studioConfig), [studioConfig]);
  const [currentReviewIdx, setCurrentReviewIdx] = useState<number>(0);
  const [activeBranchFilter, setActiveBranchFilter] = useState<'all' | 'cabang-1' | 'cabang-2'>('all');
  const [isPaused, setIsPaused] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });
  const [isHoverPaused, setIsHoverPaused] = useState<boolean>(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const filteredReviews = useMemo(() => {
    if (activeBranchFilter === 'all') return allReviews;
    return allReviews.filter((r) => r.branch === activeBranchFilter);
  }, [activeBranchFilter, allReviews]);

  const totalPages = Math.max(1, Math.ceil(filteredReviews.length / 3));

  const handleFilterChange = (filter: 'all' | 'cabang-1' | 'cabang-2') => {
    setActiveBranchFilter(filter);
    setCurrentReviewIdx(0);
  };

  useEffect(() => {
    if (isPaused || isHoverPaused || totalPages <= 1) return;

    const interval = setInterval(() => {
      setCurrentReviewIdx((prev) => (prev + 1) % totalPages);
    }, 5600);

    return () => clearInterval(interval);
  }, [isPaused, isHoverPaused, totalPages]);

  const handleNext = () => {
    setCurrentReviewIdx((prev) => (prev + 1) % totalPages);
  };

  const handlePrev = () => {
    setCurrentReviewIdx((prev) => (prev - 1 + totalPages) % totalPages);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 45) handleNext();
    if (diff < -45) handlePrev();
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const visibleReviews = filteredReviews.slice(currentReviewIdx * 3, currentReviewIdx * 3 + 3);

  return (
    <div
      className="space-y-7 relative select-none"
      onMouseEnter={() => setIsHoverPaused(true)}
      onMouseLeave={() => setIsHoverPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Lenscraft Centered Editorial Header with Champagne Ornament */}
      <div className="text-center space-y-2.5 max-w-2xl mx-auto">
        <span className="text-[11px] font-sans font-bold uppercase tracking-[0.22em] text-[#9A7A56] block">
          Kata Klien Kami
        </span>
        <h2 className="font-serif text-2xl sm:text-3xl lg:text-[36px] font-bold text-[#1E1A17] leading-tight">
          Ulasan Klien Hamasa.Pict
        </h2>
        <div className="flex items-center justify-center gap-3 pt-1" aria-hidden="true">
          <span className="h-px w-10 bg-[#D8B994]/70" />
          <span className="w-1.5 h-1.5 rotate-45 bg-[#C5A27B]" />
          <span className="h-px w-10 bg-[#D8B994]/70" />
        </div>
        <p className="text-xs sm:text-sm font-sans text-[#6B625B] pt-0.5">
          {reviewSummary.branch1ReviewUrl || reviewSummary.branch2ReviewUrl
            ? 'Klik kartu ulasan atau tautan studio di bawah untuk membaca langsung di Google Maps.'
            : 'Testimoni asli dari klien yang telah berfoto bersama Hamasa.Pict.'}
        </p>
      </div>

      {/* Rating Summary + Filter Tabs Row */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap justify-center">
          {([
            { id: 'all', label: `Semua (${allReviews.length})` },
            { id: 'cabang-1', label: 'Studio 1' },
            { id: 'cabang-2', label: 'Studio 2' },
          ] as const).map((tab) => {
            const isTabActive = activeBranchFilter === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => handleFilterChange(tab.id)}
                className={`relative z-0 min-h-[40px] px-4 py-1.5 rounded-full text-xs font-sans font-bold transition-colors border ${isTabActive
                    ? 'text-[#14110F] border-[#D8B994]'
                    : 'bg-white hover:bg-[#F4ECE4] text-[#3A3531] border-[#E5D9D1]'
                  }`}
              >
                {isTabActive && (
                  <motion.span
                    layoutId="reviews-branch-filter-pill"
                    transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.3 }}
                    className="absolute inset-0 rounded-full bg-[#D8B994] -z-10"
                  />
                )}
                {tab.label}
              </motion.button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-center">
          {reviewSummary.branch1ReviewUrl ? (
            <a
              href={reviewSummary.branch1ReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-[#F5EFE8] text-[#1E1A17] border border-[#E5D9D1] text-xs font-sans transition-colors"
            >
              <span className="font-bold">Studio 1</span>
              <span className="font-bold text-[#9A7A56]">{reviewSummary.branch1Rating} ★</span>
              <span className="text-[#6B625B]">({reviewSummary.branch1ReviewCount})</span>
            </a>
          ) : (
            <div className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#1E1A17] border border-[#E5D9D1] text-xs font-sans">
              <span className="font-bold">Studio 1</span>
              <span className="font-bold text-[#9A7A56]">{reviewSummary.branch1Rating} ★</span>
              <span className="text-[#6B625B]">({reviewSummary.branch1ReviewCount})</span>
            </div>
          )}

          {reviewSummary.branch2ReviewUrl ? (
            <a
              href={reviewSummary.branch2ReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-[#F5EFE8] text-[#1E1A17] border border-[#E5D9D1] text-xs font-sans transition-colors"
            >
              <span className="font-bold">Studio 2</span>
              <span className="font-bold text-[#9A7A56]">{reviewSummary.branch2Rating} ★</span>
              <span className="text-[#6B625B]">({reviewSummary.branch2ReviewCount})</span>
            </a>
          ) : (
            <div className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#1E1A17] border border-[#E5D9D1] text-xs font-sans">
              <span className="font-bold">Studio 2</span>
              <span className="font-bold text-[#9A7A56]">{reviewSummary.branch2Rating} ★</span>
              <span className="text-[#6B625B]">({reviewSummary.branch2ReviewCount})</span>
            </div>
          )}
        </div>
      </div>

      {/* Review Cards Row with Circular Edge Arrows (Lenscraft Style) */}
      <div className="relative flex items-center gap-3">
        {totalPages > 1 && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={handlePrev}
            aria-label="Ulasan sebelumnya"
            className="hidden lg:flex w-11 h-11 rounded-full bg-white hover:bg-[#14110F] text-[#1E1A17] hover:text-[#D8B994] border border-[#E5D9D1] items-center justify-center shrink-0 transition-colors shadow-xs"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2]" aria-hidden="true" />
          </motion.button>
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${activeBranchFilter}-${currentReviewIdx}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
            className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5"
          >
            {visibleReviews.map((review) => {
              const cardReviewUrl = (
                review.reviewUrl ||
                (review.branch === 'cabang-2'
                  ? reviewSummary.branch2ReviewUrl || GOOGLE_MAPS_STUDIO_2_URL
                  : reviewSummary.branch1ReviewUrl || GOOGLE_MAPS_STUDIO_1_URL)
              ).trim();
              const starCount = Math.max(1, Math.min(5, Math.round(Number(review.stars) || 5)));
              const studioBadgeText =
                review.studioBadge || (review.branch === 'cabang-2' ? 'Studio 2 (Dinoyo)' : 'Studio 1 (Junrejo)');
              const initials = String(review.name || 'HP')
                .split(/\s+/)
                .slice(0, 2)
                .map((s) => s[0])
                .join('')
                .toUpperCase();

              const cardBody = (
                <div className="flex flex-col justify-between h-full gap-5">
                  <p className="text-[13px] sm:text-sm font-sans text-[#3F3A36] leading-[1.68] line-clamp-4">
                    “{review.text}”
                  </p>

                  <div className="pt-3.5 border-t border-[#F0E7DE] flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#1C1814] text-[#D8B994] font-serif font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden border border-[#D8B994]/30">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-serif font-bold text-xs sm:text-sm text-[#1E1A17] leading-tight truncate">
                          {review.name}
                        </h3>
                        <p className="text-[11px] font-sans text-[#78716C] truncate mt-0.5">
                          {studioBadgeText}
                        </p>
                      </div>
                    </div>

                    <div
                      className="text-[#C59B5F] text-xs tracking-wider shrink-0"
                      aria-label={`${starCount} dari 5 bintang`}
                    >
                      {'★'.repeat(starCount)}
                    </div>
                  </div>
                </div>
              );

              const cardClasses =
                'bg-white p-5 sm:p-6 rounded-2xl border border-[#EBE2D9] hover:border-[#D8B994] shadow-[0_12px_32px_-16px_rgba(24,18,12,0.12)] flex flex-col justify-between text-left motion-card';

              if (!cardReviewUrl) {
                return (
                  <article key={review.id} className={cardClasses}>
                    {cardBody}
                  </article>
                );
              }

              return (
                <a
                  key={review.id}
                  href={cardReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cardClasses}
                  title={`Buka ulasan langsung di Google Maps (${studioBadgeText})`}
                >
                  {cardBody}
                </a>
              );
            })}
          </motion.div>
        </AnimatePresence>

        {totalPages > 1 && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={handleNext}
            aria-label="Ulasan berikutnya"
            className="hidden lg:flex w-11 h-11 rounded-full bg-white hover:bg-[#14110F] text-[#1E1A17] hover:text-[#D8B994] border border-[#E5D9D1] items-center justify-center shrink-0 transition-colors shadow-xs"
          >
            <ChevronRight className="w-4 h-4 stroke-[2]" aria-hidden="true" />
          </motion.button>
        )}
      </div>

      {/* Pagination & Mobile Arrows */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Ulasan sebelumnya"
            className="lg:hidden w-9 h-9 rounded-full bg-white border border-[#E5D9D1] text-[#1E1A17] flex items-center justify-center"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2">
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentReviewIdx(idx)}
                aria-label={`Halaman ulasan ${idx + 1} dari ${totalPages}`}
                className={`h-1.5 rounded-full transition-[width,background-color] duration-250 ${
                  currentReviewIdx === idx ? 'w-7 bg-[#14110F]' : 'w-2 bg-[#D4C7BE] hover:bg-[#9A7A56]'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Ulasan berikutnya"
            className="lg:hidden w-9 h-9 rounded-full bg-white border border-[#E5D9D1] text-[#1E1A17] flex items-center justify-center"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? 'Putar otomatis ulasan' : 'Jeda ulasan otomatis'}
            className="w-9 h-9 rounded-full bg-white border border-[#E5D9D1] text-[#6B625B] hover:text-[#1E1A17] flex items-center justify-center transition-colors"
          >
            {isPaused ? <Play className="w-3.5 h-3.5" aria-hidden="true" /> : <Pause className="w-3.5 h-3.5" aria-hidden="true" />}
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * Data Galeri Background & Hasil Foto Hamasa.Pict
 */
export interface StudioRoomData {
  id: string;
  name: string;
  badge: string;
  branchId: StudioBranch;
  images: {
    src: string;
    caption: string;
    tag: string;
  }[];
}

export const STUDIO_ROOMS_DATA: StudioRoomData[] = [
  {
    id: 'studio-1',
    name: 'STUDIO 1 (JUNREJO)',
    badge: 'STUDIO UTAMA & WISUDA',
    branchId: 'cabang-1',
    images: [
      {
        src: '/images/backdrops/backdrop-5.jpg',
        caption: 'European Royal Fireplace & Frame: Set Mewah Formal',
        tag: 'ROYAL FIREPLACE'
      },
      {
        src: '/images/backdrops/backdrop-1.jpg',
        caption: 'Mint Modern Aesthetic Sofa Theme: Wisuda & Keluarga',
        tag: 'MINT AESTHETIC'
      },
      {
        src: '/images/backdrops/backdrop-4.jpg',
        caption: 'Charcoal Deep Classic Sofa: Elegan & Timeless',
        tag: 'TIMELESS CLASSIC'
      },
      {
        src: '/images/backdrops/backdrop-6.jpg',
        caption: 'Warm Beige Classic Armchair: Cozy Editorial Tone',
        tag: 'COZY EDITORIAL'
      },
      {
        src: '/images/backdrops/backdrop-2.jpg',
        caption: 'Bohemian Rustic Texture Wall: Natural & Warm',
        tag: 'BOHEMIAN RUSTIC'
      },
      {
        src: '/images/backdrops/backdrop-3.jpg',
        caption: 'Black Arch Window Bar Stool Theme: Bold & Editorial',
        tag: 'ARCH WINDOW'
      },
      {
        src: '/images/backdrops/backdrop-7.jpg',
        caption: 'White Arch Windows & Grey Minimalist Set',
        tag: 'MINIMALIST BRIGHT'
      }
    ]
  },
  {
    id: 'studio-2',
    name: 'STUDIO 2 (DINOYO)',
    badge: 'PREMIUM SUITE & WEDDING',
    branchId: 'cabang-2',
    images: [
      {
        src: '/images/backdrops/backdrop-5.jpg',
        caption: 'European Royal Fireplace & Frame: Set Mewah Formal',
        tag: 'ROYAL FIREPLACE'
      },
      {
        src: '/images/backdrops/backdrop-2.jpg',
        caption: 'Bohemian Rustic Texture Wall: Natural & Warm Aesthetic',
        tag: 'BOHEMIAN RUSTIC'
      },
      {
        src: '/images/backdrops/backdrop-3.jpg',
        caption: 'Black Arch Window Bar Stool Theme: Bold & Editorial',
        tag: 'ARCH WINDOW'
      },
      {
        src: '/images/backdrops/backdrop-7.jpg',
        caption: 'White Arch Windows & Grey Minimalist Set',
        tag: 'MINIMALIST BRIGHT'
      },
      {
        src: '/images/backdrops/backdrop-4.jpg',
        caption: 'Charcoal Deep Classic Sofa: Elegan & Timeless',
        tag: 'TIMELESS LUXURY'
      },
      {
        src: '/images/backdrops/backdrop-1.jpg',
        caption: 'Mint Modern Aesthetic Sofa Theme: Fresh & Elegant',
        tag: 'MINT AESTHETIC'
      },
      {
        src: '/images/backdrops/backdrop-6.jpg',
        caption: 'Warm Beige Classic Armchair: Cozy Tone',
        tag: 'COZY EDITORIAL'
      }
    ]
  },
  {
    id: 'self-studio',
    name: 'SELFSTUDIO',
    badge: 'PRIVATE WIRELESS BOOTH',
    branchId: 'cabang-1',
    images: [
      {
        src: '/images/backdrops/backdrop-6.jpg',
        caption: 'Private Self-Studio Room dengan Remote Nirkabel & Live Display',
        tag: 'WIRELESS BOOTH'
      },
      {
        src: '/images/backdrops/backdrop-1.jpg',
        caption: 'Aesthetic Props & Background Minimalis Tanpa Rasa Canggung',
        tag: 'PROPS COLLECTION'
      },
      {
        src: '/images/backdrops/backdrop-5.jpg',
        caption: 'European Royal Fireplace & Frame Set',
        tag: 'ROYAL FIREPLACE'
      },
      {
        src: '/images/backdrops/backdrop-2.jpg',
        caption: 'Warm Bohemian Texture Setup',
        tag: 'BOHEMIAN BOOTH'
      },
      {
        src: '/images/backdrops/backdrop-3.jpg',
        caption: 'Spotlight & Monochrome Aesthetic Set',
        tag: 'SPOTLIGHT SET'
      }
    ]
  }
];

/**
 * Koleksi Hasil Foto Resmi Hamasa.Pict (Hasil Pemotretan Asli Klien)
 */
export const STUDIO_PHOTO_RESULTS_SHOWCASE = [
  {
    src: '/images/gallery/graduation-indoor/grad-indoor-1.jpg',
    caption: 'Wisuda Indoor: Momen Kelulusan Bersejarah',
    tag: 'HASIL FOTO WISUDA'
  },
  {
    src: '/images/categories/grad-outdoor.jpg',
    caption: 'Wisuda Outdoor: Area Kampus & Spot Ikonik',
    tag: 'WISUDA OUTDOOR'
  },
  {
    src: '/images/categories/prewedding.jpg',
    caption: 'Prewedding Studio: Nuansa Romantis & Elegan',
    tag: 'HASIL FOTO PREWEDDING'
  },
  {
    src: '/images/categories/family.jpg',
    caption: 'Foto Keluarga: Kehangatan Bersama Orang Tercinta',
    tag: 'HASIL FOTO KELUARGA'
  },
  {
    src: '/images/categories/group.jpg',
    caption: 'Group Session: Kompak Bersama Sahabat',
    tag: 'HASIL FOTO GROUP'
  },
  {
    src: '/images/categories/couple.jpg',
    caption: 'Couple Portrait: Chemistry Manis Berdua',
    tag: 'HASIL FOTO COUPLE'
  },
  {
    src: '/images/categories/personal.jpg',
    caption: 'Personal Portrait: Pose Elegan & Percaya Diri',
    tag: 'PERSONAL PORTRAIT'
  },
  {
    src: '/images/categories/maternity.jpg',
    caption: 'Maternity Studio: Keindahan Masa Kehamilan',
    tag: 'HASIL FOTO MATERNITY'
  },
  {
    src: '/images/categories/birthday.jpg',
    caption: 'Birthday Theme: Perayaan Ulang Tahun Penuh Ceria',
    tag: 'HASIL FOTO BIRTHDAY'
  },
  {
    src: '/images/categories/wedding.jpg',
    caption: 'Wedding Documentation: Abadikan Hari Bahagia',
    tag: 'HASIL FOTO WEDDING'
  },
  {
    src: '/images/categories/selfphoto.jpg',
    caption: 'SelfStudio: Bebas Berekspresi dengan Wireless Shutter',
    tag: 'HASIL FOTO SELFSTUDIO'
  },
  {
    src: '/images/gallery/graduation-indoor/grad-indoor-7.jpg',
    caption: 'Wisuda Studio: Senyum Hangat Wisudawan',
    tag: 'HASIL FOTO WISUDA'
  },
  {
    src: '/images/gallery/graduation-indoor/grad-indoor-4.jpg',
    caption: 'Wisuda Studio: Detail Anggun Kebaya & Toga',
    tag: 'HASIL FOTO WISUDA'
  }
];

export const STUDIO_SHOWCASE_IMAGES = STUDIO_PHOTO_RESULTS_SHOWCASE;

/**
 * Komponen Galeri Hasil Foto Studio
 */
export const StudioTourAndEducationShowcase: React.FC<{
  onSelectCategory?: (category: string) => void;
  onSelectBranch?: (branch: StudioBranch) => void;
  selectedBranch?: StudioBranch;
}> = ({ selectedBranch }) => {
  const studioConfig = useStudioConfig();
  const [currentSlideIdx, setCurrentSlideIdx] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState<boolean>(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const previewTouchStartX = useRef<number | null>(null);
  const previewTouchEndX = useRef<number | null>(null);

  const showcaseSlides = useMemo(() => {
    const customShowcase = ((studioConfig as any)?.showcaseImages as any[]);
    if (Array.isArray(customShowcase) && customShowcase.length > 0) {
      // Hanya sertakan yang benar-benar merupakan hasil foto (bukan background panggung kosong tanpa subjek)
      const active = customShowcase.filter(s => {
        if (s.active === false) return false;
        if (s.bgId) return false;
        if (selectedBranch && s.branchId && s.branchId !== 'all') {
          return s.branchId === selectedBranch;
        }
        return true;
      });
      if (active.length > 0) return active;
    }
    return STUDIO_PHOTO_RESULTS_SHOWCASE;
  }, [selectedBranch, studioConfig]);

  const safeSlideIdx = Math.min(currentSlideIdx, Math.max(0, showcaseSlides.length - 1));
  const activeSlide = showcaseSlides[safeSlideIdx] || showcaseSlides[0];

  // Auto-scroll bergulir otomatis setiap 3.8 detik (dijeda jika preview sedang terbuka)
  useEffect(() => {
    if (isPaused || isPreviewOpen || showcaseSlides.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSlideIdx((prev) => (prev + 1) % showcaseSlides.length);
    }, 3800);

    return () => clearInterval(interval);
  }, [isPaused, isPreviewOpen, showcaseSlides.length]);

  const handleNextSlide = () => {
    setCurrentSlideIdx((prev) => (prev + 1) % showcaseSlides.length);
  };

  const handlePrevSlide = () => {
    setCurrentSlideIdx((prev) => (prev - 1 + showcaseSlides.length) % showcaseSlides.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 45) handleNextSlide();
    if (diff < -45) handlePrevSlide();
    touchStartX.current = null;
    touchEndX.current = null;
  };

  // Keyboard navigation untuk Modal Preview Lightbox (ESC, Panah Kiri, Panah Kanan)
  useEffect(() => {
    if (!isPreviewOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPreviewOpen(false);
      } else if (e.key === 'ArrowLeft') {
        handlePrevSlide();
      } else if (e.key === 'ArrowRight') {
        handleNextSlide();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPreviewOpen, showcaseSlides.length]);

  // Kunci scroll body saat Modal Preview Lightbox terbuka
  useEffect(() => {
    if (isPreviewOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isPreviewOpen]);

  // Touch swipe untuk Modal Preview Lightbox di smartphone
  const handlePreviewTouchStart = (e: React.TouchEvent) => {
    previewTouchStartX.current = e.targetTouches[0].clientX;
  };

  const handlePreviewTouchMove = (e: React.TouchEvent) => {
    previewTouchEndX.current = e.targetTouches[0].clientX;
  };

  const handlePreviewTouchEnd = () => {
    if (!previewTouchStartX.current || !previewTouchEndX.current) return;
    const diff = previewTouchStartX.current - previewTouchEndX.current;
    if (showcaseSlides.length > 1) {
      if (diff > 40) handleNextSlide();
      if (diff < -40) handlePrevSlide();
    }
    previewTouchStartX.current = null;
    previewTouchEndX.current = null;
  };

  const galleryScopeRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const scope = galleryScopeRef.current;
      if (!scope) return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.portfolio-tile', {
          opacity: 0,
          y: 26,
          duration: 0.7,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: scope,
            start: 'top 86%',
            once: true,
          },
        });
      });
      return () => mm.revert();
    },
    { scope: galleryScopeRef }
  );

  // Tampilkan 5 kartu potret sinematik sekaligus di desktop (seperti Lenscraft "Moments We've Captured")
  const visibleCards = useMemo(() => {
    const count = Math.min(5, showcaseSlides.length);
    const items: { slide: any; origIdx: number }[] = [];
    for (let i = 0; i < count; i++) {
      const idx = (safeSlideIdx + i) % showcaseSlides.length;
      items.push({ slide: showcaseSlides[idx], origIdx: idx });
    }
    return items;
  }, [showcaseSlides, safeSlideIdx]);

  return (
    <div ref={galleryScopeRef} className="space-y-6">
      {/* Lenscraft Editorial Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-left">
        <div className="space-y-1.5">
          <span className="text-[11px] font-sans font-bold uppercase tracking-[0.22em] text-[#9A7A56] block">
            Portofolio Kami
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl lg:text-[36px] font-bold text-[#1E1A17] leading-tight">
            Momen yang Kami Abadikan
          </h2>
          <p className="text-xs sm:text-sm text-[#6B625B] font-sans max-w-xl">
            Potret asli dan inspirasi gaya dari sesi pemotretan klien Hamasa.Pict. Klik foto mana saja untuk memperbesar.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {showcaseSlides.length > 1 && (
            <>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setIsPaused((p) => !p)}
                aria-label={isPaused ? 'Putar otomatis galeri foto' : 'Jeda galeri foto'}
                className="w-10 h-10 rounded-full bg-white hover:bg-[#14110F] text-[#1E1A17] hover:text-[#D8B994] border border-[#E5D9D1] flex items-center justify-center transition-colors"
              >
                {isPaused ? <Play className="w-3.5 h-3.5" aria-hidden="true" /> : <Pause className="w-3.5 h-3.5" aria-hidden="true" />}
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={handlePrevSlide}
                aria-label="Foto sebelumnya"
                className="w-10 h-10 rounded-full bg-white hover:bg-[#14110F] text-[#1E1A17] hover:text-[#D8B994] border border-[#E5D9D1] flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4 stroke-[2]" aria-hidden="true" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={handleNextSlide}
                aria-label="Foto berikutnya"
                className="w-10 h-10 rounded-full bg-white hover:bg-[#14110F] text-[#1E1A17] hover:text-[#D8B994] border border-[#E5D9D1] flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4 stroke-[2]" aria-hidden="true" />
              </motion.button>
            </>
          )}

          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 ml-2 text-xs font-sans font-bold uppercase tracking-[0.14em] text-[#1E1A17] hover:text-[#9A7A56] transition-colors"
          >
            <span>Lihat Galeri ({showcaseSlides.length})</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 5-Card Cinematic Vertical Portrait Grid (Lenscraft Signature) */}
      <div
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {visibleCards.map(({ slide, origIdx }, cardIdx) => {
          const imgSrc = slide.src || slide.imageUrl || slide.image;
          const tagLabel = slide.tag || slide.badge || 'Portofolio';
          const captionText = (slide.caption || slide.title || 'Hasil Foto Hamasa.Pict').replace(/\s*—\s*/g, ': ');

          return (
            <motion.button
              key={`${origIdx}-${cardIdx}`}
              type="button"
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setCurrentSlideIdx(origIdx);
                setIsPreviewOpen(true);
              }}
              className={`portfolio-tile group relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#181411] border border-[#E5D9D1] hover:border-[#D8B994] shadow-[0_14px_34px_-18px_rgba(18,14,10,0.35)] text-left ${
                cardIdx === 4 ? 'col-span-2 sm:col-span-1 aspect-[16/9] sm:aspect-[3/4]' : ''
              }`}
              aria-label={`Perbesar foto ${captionText}`}
            >
              <img
                src={imgSrc}
                alt={captionText}
                width={600}
                height={800}
                loading="lazy"
                className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E0B09]/92 via-[#0E0B09]/25 to-transparent pointer-events-none" />

              {/* Top-Right Subtle Zoom Pill on Hover */}
              <span className="absolute top-3 right-3 w-8 h-8 rounded-full glass-bronze-soft text-[#D8B994] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
              </span>

              {/* Bottom Editorial Caption */}
              <div className="absolute inset-x-3.5 bottom-3.5 z-10 pointer-events-none space-y-0.5">
                <span className="text-[10px] font-sans font-bold uppercase tracking-[0.16em] text-[#D8B994] block truncate">
                  {tagLabel}
                </span>
                <p className="font-serif font-bold text-xs sm:text-sm text-white leading-snug line-clamp-2">
                  {captionText}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* FULLSCREEN LIGHTBOX PREVIEW MODAL */}
      {isPreviewOpen && activeSlide && (
        <div
          className="fixed inset-0 z-[120] bg-black/92 flex flex-col justify-between p-3 sm:p-5 select-none animate-modal-backdrop"
          onClick={() => setIsPreviewOpen(false)}
          onTouchStart={handlePreviewTouchStart}
          onTouchMove={handlePreviewTouchMove}
          onTouchEnd={handlePreviewTouchEnd}
          role="dialog"
          aria-modal="true"
          aria-label="Preview Foto Studio Ukuran Penuh"
        >
          {/* Top Bar */}
          <div
            className="w-full max-w-5xl mx-auto flex items-center justify-between gap-2 sm:gap-3 text-white z-10 pt-1"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
              <span className="text-[10px] sm:text-xs font-serif font-bold uppercase tracking-wider bg-white/10 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full border border-white/15 text-[#A9BCA7] shrink-0">
                {activeSlide.tag || (activeSlide as any).badge || 'STUDIO SHOWCASE'}
              </span>
              <span className="text-xs sm:text-sm font-sans font-semibold text-white/90 truncate">
                {(activeSlide.caption || (activeSlide as any).title || '').replace(/\s*—\s*/g, ': ')}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {showcaseSlides.length > 1 && (
                <span className="text-[10px] sm:text-xs font-mono font-bold bg-white/10 px-2.5 py-1 rounded-full text-white/80 border border-white/10">
                  {safeSlideIdx + 1} / {showcaseSlides.length}
                </span>
              )}
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center border border-white/20 transition-colors cursor-pointer shadow-lg motion-press"
                title="Tutup Preview (ESC)"
                aria-label="Tutup Preview"
              >
                <X className="w-5 h-5 stroke-[2.2]" />
              </button>
            </div>
          </div>

          {/* Center Area: Photo & Prev/Next Arrows */}
          <div className="relative flex-1 flex items-center justify-center my-2 sm:my-3 min-h-0 w-full max-w-6xl mx-auto">
            {showcaseSlides.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrevSlide();
                }}
                className="absolute left-1 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/80 hover:bg-black text-white flex items-center justify-center border border-white/25 hover:border-white/50 transition-colors cursor-pointer shadow-2xl motion-press"
                title="Foto Sebelumnya"
                aria-label="Foto Sebelumnya"
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
              </button>
            )}

            <div
              className="relative max-h-[76vh] sm:max-h-[80vh] max-w-full flex items-center justify-center p-1"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                key={safeSlideIdx}
                src={activeSlide.src || (activeSlide as any).imageUrl || (activeSlide as any).image}
                alt={(activeSlide.caption || (activeSlide as any).title || 'Foto Studio').replace(/\s*—\s*/g, ': ')}
                width={1200}
                height={900}
                className="max-h-[76vh] sm:max-h-[80vh] max-w-[92vw] sm:max-w-[85vw] w-auto object-contain rounded-xl sm:rounded-2xl shadow-2xl border border-white/10 animate-modal-panel select-none"
              />
            </div>

            {showcaseSlides.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNextSlide();
                }}
                className="absolute right-1 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/80 hover:bg-black text-white flex items-center justify-center border border-white/25 hover:border-white/50 transition-colors cursor-pointer shadow-2xl motion-press"
                title="Foto Selanjutnya"
                aria-label="Foto Selanjutnya"
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
              </button>
            )}
          </div>

          {/* Bottom Bar: Caption & Tips */}
          <div
            className="w-full max-w-3xl mx-auto text-center space-y-1 z-10 pb-1"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[11px] sm:text-sm font-sans font-bold text-white tracking-wide">
              {activeSlide.caption || (activeSlide as any).title}
            </p>
            <p className="text-[9px] sm:text-[11px] font-sans text-stone-400">
              {showcaseSlides.length > 1
                ? "Gunakan tombol panah ◀ ▶ atau geser layar untuk navigasi • Tekan ESC atau klik di luar untuk menutup"
                : "Klik di luar atau tombol × untuk menutup"}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Struktur Data Promo & Kupon Hamasa.Pict
 */
export interface TeamMemberRole {
  id?: string;
  division?: string;
  role: string;
  name: string;
  description?: string;
  photo?: string;
  badge?: string;
}

export interface TeamGalleryItem {
  id?: string;
  url: string;
  caption?: string;
  category?: string;
}

interface StudioPromo {
  id: string;
  kind?: 'promo' | 'berita' | 'tim';
  code: string;
  badge: string;
  category: string;
  title: string;
  shortDesc: string;
  fullDesc: string;
  discountHighlight: string;
  period: string;
  imageUrl: string;
  images?: string[];
  terms: string[];
  howToUse: string[];
  preselectedPackageId?: string;
  active?: boolean;
  discountType?: 'percent' | 'amount';
  discountValue?: number;
  discountPercent?: number;
  discountAmount?: number;
  maxDiscountAmount?: number;
  minTransaction?: number;
  applicableScope?: 'all' | 'categories' | 'packages';
  applicableCategories?: string[];
  applicablePackageIds?: string[];
  applicableBranches?: string | string[];
  validFrom?: string;
  validUntil?: string;
  structureSubtitle?: string;
  teamStructure?: TeamMemberRole[];
  teamGallery?: TeamGalleryItem[];
}


export const DEFAULT_ALVIERO_TEAM_STRUCTURE: TeamMemberRole[] = [
  {
    id: 'team-1',
    division: 'Pimpinan & Manajemen',
    role: 'Studio Manager & Creative Director',
    name: 'M. Azzam Fakhri',
    description: 'Memimpin arahan konsep visual, supervisi operasional harian, dan memastikan seluruh tamu mendapatkan pengalaman studio foto terbaik.',
    badge: 'Management',
    photo: '/images/promos/team_studio_manager___creative_director_m__azzam_fakhri_1792773231938_1792773231946.jpg'
  },
  {
    id: 'team-2',
    division: 'Fotografi & Editor',
    role: 'Kepala Fotografer & Kepala Studio 2',
    name: 'Ricky',
    description: 'Berpengalaman mengarahkan ekspresi, pose natural yang elegan, dan menangkap momen sakral maupun kasual secara presisi.',
    badge: 'Creative Lead',
    photo: '/images/promos/team_kepala_fotografer_ricky_1792773347828_1792773347835.jpg'
  },
  {
    id: 'team-3',
    division: 'Pelayanan & Reservasi',
    role: 'Kepala Admin Reservasi & Front Office',
    name: 'Sheila',
    description: 'Menyambut klien dengan ramah, memandu pemilihan hasil foto cetak, dan mengoordinasikan jadwal sesi agar tepat waktu tanpa antre panjang.',
    badge: 'Guest Care',
    photo: '/images/promos/team_kepala_admin_sheila_1792773484908_1792773484916.jpg'
  },
  {
    id: 'team-4',
    division: 'Editing & Post-Production',
    role: 'Lead Editor Visual & Print Lab',
    name: 'Dewa Hasan Musthofa',
    description: 'Memproses pewarnaan foto (color grading) berkarakter natural, retouching kulit halus alami, dan memastikan kualitas cetakan foto prima.',
    badge: 'Post-Prod',
    photo: '/images/promos/team_editor_dewa_hasan_musthofa_1792773442191_1792773442198.jpg'
  },
  {
    id: 'team-5',
    division: 'Tata Cahaya & Kru Studio',
    role: 'Lighting Specialist & Studio Assistant',
    name: 'Dimas',
    description: 'Menata tata cahaya studio (flash, softbox, spotlight), penyesuaian latar background, serta mendampingi kelengkapan properti foto.',
    badge: 'Studio Crew',
    photo: '/images/promos/team_crew_dimas_1792773538202_1792773538206.jpg'
  }
];

export const DEFAULT_ALVIERO_TEAM_GALLERY: TeamGalleryItem[] = [
  {
    id: 'gal-1',
    url: '/images/promos/promo_kenali_tim_yang_menemani_sesi_foto_anda_foto1_1792673190560_1792673190990.jpg',
    caption: 'Briefing & Pendampingan Konsep Sesi Foto Hamasa.Pict',
    category: 'Behind The Scenes'
  },
  {
    id: 'gal-2',
    url: '/images/backdrops/luxury-studio-hero.jpg',
    caption: 'Penataan Ruang Utama Studio & Tata Lampu Profesional',
    category: 'Setup Studio'
  },
  {
    id: 'gal-3',
    url: '/images/backdrops/backdrop-1.jpg',
    caption: 'Spot Mint Modern Aesthetic Sofa untuk Foto Kasual & Pasangan',
    category: 'Spot Foto'
  },
  {
    id: 'gal-4',
    url: '/images/backdrops/backdrop-3.jpg',
    caption: 'Spot Black Arch Window Bar Stool Bernuansa Bold & Chic',
    category: 'Spot Foto'
  },
  {
    id: 'gal-5',
    url: '/images/backdrops/backdrop-5.jpg',
    caption: 'Spot Klasik European Fireplace untuk Foto Keluarga & Wisuda',
    category: 'Spot Foto'
  },
  {
    id: 'gal-6',
    url: '/images/categories/selfphoto.jpg',
    caption: 'Pengalaman Seru Sesi Self Photo Studio Bersama Teman & Sahabat',
    category: 'Sesi Foto'
  }
];

export const STUDIO_PROMOS: StudioPromo[] = [
  {
    id: 'promo-wisuda',
    kind: 'promo',
    code: 'STUDENT10',
    badge: 'DISKON 10%',
    category: 'WISUDA & MAHASISWA',
    title: 'Promo Spesial Wisuda: Diskon 10% All Package',
    shortDesc: 'Rayakan kelulusan bersama teman & keluarga dengan potongan 10% untuk semua paket wisuda.',
    fullDesc: 'Dapatkan diskon istimewa 10% untuk seluruh paket Foto Wisuda Indoor (Studio) dan Wisuda Outdoor di Hamasa.Pict. Fasilitas lengkap mencakup ruang ganti privat, peminjaman toga wisuda, serta seluruh soft file resolusi tinggi via Google Drive.',
    discountHighlight: 'Potongan 10% Total Transaksi',
    period: 'Berlaku Setiap Hari • Kuota Terbatas',
    imageUrl: '/images/categories/graduation.jpg',
    terms: [
      'Berlaku untuk paket Graduation Indoor dan Outdoor di Studio 1 maupun Studio 2.',
      'Wajib menunjukkan Kartu Tanda Mahasiswa (KTM) aktif saat registrasi atau konfirmasi WhatsApp.',
      'Berlaku untuk pemesanan jadwal secara online via website Hamasa.Pict.',
      'Kuota voucher promo terbatas setiap harinya.',
      'Tidak dapat diuangkan atau digabungkan dengan diskon promosi sejenis lainnya.'
    ],
    howToUse: [
      'Salin kode kupon STUDENT10 di kotak voucher.',
      'Tekan tombol "Gunakan Promo & Booking" di bawah.',
      'Kode akan langsung memotong total biaya saat simulasi pembayaran.'
    ],
    preselectedPackageId: 'grad-indoor-1'
  },
  {
    id: 'promo-couple',
    kind: 'promo',
    code: 'COUPLE15',
    badge: 'HEMAT 15%',
    category: 'COUPLE & PREWEDDING',
    title: 'Sweet Romance: Hemat 15% Sesi Foto Pasangan',
    shortDesc: 'Abadikan momen romantis dan prewedding bersama orang tersayang dengan potongan 15%.',
    fullDesc: 'Momen berharga bersama pasangan semakin berkesan dengan penawaran spesial hemat 15% untuk Paket Foto Couple Studio dan Paket Prewedding. Termasuk cetak foto premium berbingkai dan arahan pose natural dari fotografer berpengalaman.',
    discountHighlight: 'Potongan 15% Paket Couple & Prewed',
    period: 'Berlaku s.d. Akhir Bulan',
    imageUrl: '/images/categories/couple.jpg',
    terms: [
      'Berlaku untuk Paket Foto Couple dan Paket Prewedding Studio.',
      'Berlaku untuk sesi foto di Studio 1 (Junrejo) & Studio 2 (Dinoyo).',
      'Wajib melakukan reservasi jadwal sesi terlebih dahulu via website.',
      'Sudah termasuk cetak foto berbingkai estetis dan all soft files Google Drive.'
    ],
    howToUse: [
      'Salin kode kupon COUPLE15.',
      'Tekan tombol "Gunakan Promo & Booking" di bawah.',
      'Potongan diskon 15% otomatis teraplikasikan pada tagihan reservasi.'
    ],
    preselectedPackageId: 'couple-1'
  },
  {
    id: 'promo-welcome',
    kind: 'promo',
    code: 'HAMASAPICT',
    badge: 'POTONGAN 10K',
    category: 'SEMUA LAYANAN & SELFSTUDIO',
    title: 'Welcome Voucher: Potongan Langsung Rp 10.000',
    shortDesc: 'Klaim voucher potongan langsung Rp 10.000 untuk semua pemesanan online di website.',
    fullDesc: 'Sebagai apresiasi untuk Anda yang melakukan reservasi online melalui website resmi Hamasa.Pict, nikmati potongan langsung Rp 10.000 tanpa minimal transaksi tinggi. Berlaku untuk SelfStudio, Foto Grup, Personal, hingga Sewa Studio.',
    discountHighlight: 'Potongan Langsung Rp 10.000',
    period: 'Eksklusif Pemesanan Website',
    imageUrl: '/images/categories/selfphoto.jpg',
    terms: [
      'Berlaku untuk semua paket foto (SelfStudio, Studio Foto, Sewa Studio).',
      'Khusus reservasi jadwal mandiri melalui website resmi Hamasa.Pict.',
      'Dapat digunakan 1 kali per nomor WhatsApp pelanggan.',
      'Langsung memotong nominal pembayaran DP atau pelunasan.'
    ],
    howToUse: [
      'Salin kode kupon HAMASAPICT.',
      'Pilih paket foto yang Anda inginkan pada form booking.',
      'Voucher otomatis memotong Rp 10.000 dari total tagihan.'
    ],
    preselectedPackageId: 'selfstudio-special'
  },
  {
    id: 'news-new-lighting',
    kind: 'berita',
    code: 'INFO',
    badge: 'BERITA TERBARU',
    category: 'BERITA HAMASA.PICT',
    title: 'Setup Lighting Baru untuk Hasil Foto Lebih Berkarakter',
    shortDesc: 'Hamasa.Pict terus memperbarui peralatan lighting untuk mendukung foto portrait, wisuda, dan self studio.',
    fullDesc: 'Kami sedang menghadirkan pembaruan setup lighting agar pencahayaan sesi foto semakin fleksibel. Tim studio dapat membantu menyesuaikan karakter cahaya dengan konsep dan kebutuhan setiap klien.',
    discountHighlight: 'Pembaruan Fasilitas Studio',
    period: 'Informasi Studio',
    imageUrl: '/images/categories/selfphoto.jpg',
    terms: ['Ketersediaan setup menyesuaikan jenis sesi dan paket.', 'Konsultasikan kebutuhan lighting kepada admin atau fotografer.'],
    howToUse: ['Pilih paket dan jadwal sesi foto.', 'Sampaikan referensi konsep kepada admin.', 'Tim Hamasa.Pict akan membantu menyiapkan setup yang sesuai.']
  },
  {
    id: 'team-hamasa',
    kind: 'tim',
    code: 'TEAM',
    badge: 'TIM HAMASA.PICT',
    category: 'TIM HAMASA.PICT',
    title: 'Kenali Tim yang Menemani Sesi Foto Anda',
    shortDesc: 'Tim Hamasa.Pict siap membantu pengarahan pose, persiapan konsep, dan kebutuhan teknis selama sesi foto.',
    fullDesc: 'Di balik setiap sesi foto ada tim yang memastikan pengalaman Anda tetap nyaman dan terarah. Fotografer, admin, dan kru studio bekerja bersama untuk membantu persiapan, pencahayaan, pose, hingga proses konfirmasi jadwal.',
    discountHighlight: 'Fotografer & Kru Studio',
    period: 'Tentang Tim Kami',
    imageUrl: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1000&q=85',
    terms: ['Komposisi tim menyesuaikan jenis layanan dan jadwal.', 'Konsultasi konsep dapat dilakukan sebelum sesi foto.'],
    howToUse: ['Hubungi admin untuk konsultasi konsep.', 'Datang sesuai jadwal reservasi.', 'Nikmati sesi foto dengan pendampingan tim Hamasa.Pict.']
  }
];

const rawConfigPromos = ((studioConfig as any)?.promos as StudioPromo[]);
const sourcePromos = (rawConfigPromos && rawConfigPromos.length > 0) ? rawConfigPromos : STUDIO_PROMOS;
const activePromos = sourcePromos.filter(p => (p as any).active !== false);

// Tampilkan seluruh kartu promo, berita, dan tim yang aktif sesuai sinkronisasi dashboard
const DISPLAY_STUDIO_PROMOS = activePromos.length > 0 ? activePromos : sourcePromos;

/**
 * Komponen Bagian Promo Spesial Hamasa.Pict
 */
/**
 * Komponen Bagian Promo Spesial Hamasa.Pict (Geser ke Samping / Horizontal Carousel)
 */
export const PromoSpecialSection: React.FC<{
  selectedBranch?: StudioBranch;
  onSelectPromo: (promo: StudioPromo) => void;
}> = ({ selectedBranch, onSelectPromo }) => {
  const studioConfig = useStudioConfig();
  const [branchFilter, setBranchFilter] = useState<'all' | 'cabang-1' | 'cabang-2'>('all');
  const [activePromoIdx, setActivePromoIdx] = useState<number>(0);
  const deckTouchStartX = useRef<number | null>(null);
  const deckTouchEndX = useRef<number | null>(null);

  const allActivePromos = useMemo(() => {
    const raw = (studioConfig as any)?.promos as StudioPromo[];
    const list = Array.isArray(raw) ? raw : STUDIO_PROMOS;
    return list.filter(p => (p as any)?.active !== false);
  }, [studioConfig]);

  const hasBranchRestrictedPromo = useMemo(
    () => allActivePromos.some(p => Boolean(getPromoBranchRestrictionLabel(p))),
    [allActivePromos]
  );

  const displayPromos = useMemo(() => {
    if (branchFilter === 'all') return allActivePromos;
    return allActivePromos.filter(p => isPromoApplicableToBranch(p, branchFilter));
  }, [allActivePromos, branchFilter]);

  useEffect(() => {
    setActivePromoIdx(0);
  }, [branchFilter, selectedBranch]);

  if (allActivePromos.length === 0) {
    return null;
  }

  const total = Math.max(1, displayPromos.length);
  const safeActiveIdx = Math.min(activePromoIdx, total - 1);
  const activePromo = displayPromos[safeActiveIdx] || displayPromos[0];
  const activeBgImg = (activePromo?.images && activePromo.images[0]) || activePromo?.imageUrl || '/images/categories/selfphoto.jpg';

  const handleNext = () => {
    setActivePromoIdx((prev) => (prev + 1) % total);
  };

  const handlePrev = () => {
    setActivePromoIdx((prev) => (prev - 1 + total) % total);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    deckTouchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    deckTouchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!deckTouchStartX.current || !deckTouchEndX.current) return;
    const diff = deckTouchStartX.current - deckTouchEndX.current;
    if (diff > 45) handleNext();
    if (diff < -45) handlePrev();
    deckTouchStartX.current = null;
    deckTouchEndX.current = null;
  };

  const getCircularOffset = (idx: number) => {
    let diff = idx - safeActiveIdx;
    if (total > 2) {
      if (diff > total / 2) diff -= total;
      if (diff < -total / 2) diff += total;
    }
    return diff;
  };

  return (
    <div
      className="relative rounded-3xl bg-[#15110E] border border-[#D8B994]/22 overflow-hidden px-4 py-8 sm:px-8 sm:py-12 lg:px-12 lg:py-14 text-white shadow-[0_28px_70px_-24px_rgba(14,10,7,0.65)] select-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Ambient Blurred Exhibition Backdrop (Rooms of Light Atmosphere) */}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={`ambient-${activePromo?.id}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.24 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
        >
          <img
            src={activeBgImg}
            alt=""
            className="w-full h-full object-cover object-center blur-2xl scale-110"
          />
        </motion.div>
      </AnimatePresence>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#15110E]/80 via-[#15110E]/55 to-[#15110E]/92 pointer-events-none"
      />

      {/* Top Header + Filter Pill Bar */}
      <div className="relative z-20 flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8 sm:mb-10">
        <div className="space-y-1.5 text-left">
          <span className="text-[11px] font-sans font-bold uppercase tracking-[0.22em] text-[#D8B994] block">
            Kurasi Promo &amp; Cerita Studio
          </span>
          <h2 className="font-serif font-bold text-2xl sm:text-3xl lg:text-[34px] text-white leading-tight">
            {(studioConfig as any)?.promoSection?.title || 'Promo & Informasi Terbaru'}
          </h2>
          <p className="text-xs sm:text-sm text-[#D6CBC0] font-sans max-w-xl">
            {(studioConfig as any)?.promoSection?.subtitle || 'Pilih kartu di samping untuk menggeser, atau klik kartu utama untuk membuka detail lengkap.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasBranchRestrictedPromo && (
            <div className="inline-flex items-center gap-1 p-1 rounded-full glass-bronze-soft">
              {([
                { id: 'all', label: 'Semua' },
                { id: 'cabang-1', label: 'Studio 1' },
                { id: 'cabang-2', label: 'Studio 2' },
              ] as const).map((tab) => {
                const isAct = branchFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBranchFilter(tab.id)}
                    className={`relative z-0 px-3.5 py-1.5 rounded-full text-xs font-sans font-bold transition-colors ${
                      isAct ? 'text-[#14110F]' : 'text-[#E6DDD5] hover:text-white'
                    }`}
                  >
                    {isAct && (
                      <motion.span
                        layoutId="promo-deck-branch-pill"
                        transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.3 }}
                        className="absolute inset-0 rounded-full bg-[#D8B994] -z-10"
                      />
                    )}
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          {total > 1 && (
            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={handlePrev}
                aria-label="Kartu sebelumnya"
                className="w-10 h-10 rounded-full glass-bronze-soft hover:bg-white/[0.16] text-white flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4 stroke-[2]" aria-hidden="true" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={handleNext}
                aria-label="Kartu selanjutnya"
                className="w-10 h-10 rounded-full glass-bronze-soft hover:bg-white/[0.16] text-white flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4 stroke-[2]" aria-hidden="true" />
              </motion.button>
            </div>
          )}
        </div>
      </div>

      {/* Spatial 3D Fanned Glass Card Deck (Rooms of Light Signature) */}
      <div className="relative z-20 perspective-stage min-h-[430px] sm:min-h-[460px] flex items-center justify-center overflow-visible">
        {displayPromos.map((promo, idx) => {
          const offset = getCircularOffset(idx);
          const absOffset = Math.abs(offset);
          const isCenter = offset === 0;
          const isVisible = absOffset <= 2;

          if (!isVisible) return null;

          const branchRestrictionLabel = getPromoBranchRestrictionLabel(promo);
          const imgSrc = (promo.images && promo.images[0]) || promo.imageUrl || '/images/categories/selfphoto.jpg';

          const xShift = offset * 255;
          const scaleVal = isCenter ? 1 : absOffset === 1 ? 0.86 : 0.74;
          const rotateYVal = offset * -14;
          const opacityVal = isCenter ? 1 : absOffset === 1 ? 0.72 : 0.36;
          const zIndexVal = 30 - absOffset * 10;

          return (
            <motion.div
              key={promo.id}
              initial={false}
              animate={{
                x: xShift,
                scale: scaleVal,
                rotateY: rotateYVal,
                opacity: opacityVal,
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 28 }}
              style={{ zIndex: zIndexVal, transformStyle: 'preserve-3d' }}
              onClick={() => {
                if (isCenter) {
                  onSelectPromo(promo);
                } else {
                  setActivePromoIdx(idx);
                }
              }}
              role="button"
              tabIndex={isCenter ? 0 : -1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (isCenter) onSelectPromo(promo);
                  else setActivePromoIdx(idx);
                }
              }}
              className={`absolute w-[92%] max-w-[380px] sm:w-[410px] sm:max-w-none rounded-3xl overflow-hidden cursor-pointer ${
                isCenter
                  ? 'glass-bronze ring-1 ring-[#E5C9A8]/35'
                  : 'glass-bronze-soft hidden sm:block hover:opacity-90'
              }`}
            >
              {/* Card Image Header */}
              <div className="relative h-52 sm:h-56 w-full overflow-hidden bg-[#1E1915]">
                <img
                  src={imgSrc}
                  alt={promo.title}
                  width={760}
                  height={420}
                  loading="lazy"
                  className="w-full h-full object-cover object-center transition-transform duration-700 ease-out hover:scale-105"
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement;
                    if (tryGitHubRawImageFallback(target)) return;
                    if (!target.src.includes('selfphoto.jpg')) {
                      target.src = '/images/categories/selfphoto.jpg';
                    }
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1A1511] via-[#1A1511]/30 to-transparent" />

                <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#15110E]/80 backdrop-blur-md text-[#D8B994] border border-[#E5C9A8]/30 text-[10.5px] font-sans font-bold uppercase tracking-wider">
                    <Tag className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{promo.badge}</span>
                  </span>
                  {branchRestrictionLabel && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 text-[#14110F] text-[10.5px] font-sans font-bold truncate max-w-[50%]">
                      <MapPin className="w-3 h-3 text-[#465B45] shrink-0" aria-hidden="true" />
                      <span className="truncate">{branchRestrictionLabel.replace(/\s*\([^)]*\)/, '')}</span>
                    </span>
                  )}
                </div>

                {promo.discountHighlight && (
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                    <span className="text-xs font-serif italic text-[#E6CCA9] truncate">
                      {promo.discountHighlight}
                    </span>
                    {promo.images && promo.images.length > 1 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/65 border border-white/20 text-[10.5px] font-sans font-semibold text-white shrink-0">
                        <Images className="w-3 h-3 text-[#D8B994]" aria-hidden="true" />
                        <span>{promo.images.length}</span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className="p-5 sm:p-6 space-y-4 text-left">
                <div className="space-y-1.5">
                  {promo.period && (
                    <span className="text-[10.5px] font-sans font-semibold uppercase tracking-[0.14em] text-[#D8B994] block">
                      {promo.period}
                    </span>
                  )}
                  <h3 className="font-serif font-bold text-lg sm:text-xl text-white leading-snug line-clamp-2">
                    {promo.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] font-sans text-[#D6CBC0] leading-relaxed line-clamp-2">
                    {promo.shortDesc}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E5C9A8]/15 flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] border border-[#E5C9A8]/20 text-[11px] font-sans font-bold text-[#E6DDD5]">
                    <span>{promo.kind === 'promo' ? 'Kode:' : promo.kind === 'berita' ? 'Info:' : 'Profil:'}</span>
                    <span className="text-[#D8B994]">{promo.code}</span>
                  </div>

                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D8B994] text-[#14110F] text-xs font-sans font-bold tracking-wide">
                    <span>{isCenter ? 'Lihat Detail' : 'Pilih'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Bottom Floating Exhibition Dock Indicator */}
      {total > 1 && (
        <div className="relative z-20 flex items-center justify-center gap-2 pt-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-bronze-soft">
            {displayPromos.map((p, dotIdx) => (
              <button
                key={p.id || dotIdx}
                type="button"
                onClick={() => setActivePromoIdx(dotIdx)}
                aria-label={`Pilih kartu ${dotIdx + 1}`}
                className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${
                  safeActiveIdx === dotIdx ? 'w-7 bg-[#D8B994]' : 'w-2 bg-white/30 hover:bg-white/60'
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Komponen Modal Pop-up Detail Promo (Gaya Aplikasi PLN Mobile)
 */
export const PromoDetailModal: React.FC<{
  promo: StudioPromo | null;
  onClose: () => void;
  onApplyPromo?: (promoCode: string, packageId?: string, targetBranch?: StudioBranch) => void;
  selectedBranch?: StudioBranch;
}> = ({ promo, onClose, onApplyPromo, selectedBranch = 'cabang-1' }) => {
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<'default' | 'struktur' | 'galeri'>('default');
  const [currentImgIndex, setCurrentImgIndex] = useState<number>(0);
  const [selectedGalleryCategory, setSelectedGalleryCategory] = useState<string>('Semua');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isPosterZoomed, setIsPosterZoomed] = useState<boolean>(false);

  useMobileBackButton(Boolean(promo), onClose, 'promo-detail');
  useEscapeKey(Boolean(promo), onClose);

  useEffect(() => {
    setActiveView('default');
    setCurrentImgIndex(0);
    setSelectedGalleryCategory('Semua');
    setLightboxIndex(null);
    setIsPosterZoomed(false);
  }, [promo?.id]);

  if (!promo) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(promo.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const rawPromoBranch = Array.isArray(promo.applicableBranches) ? promo.applicableBranches[0] : promo.applicableBranches;
  const exclusivePromoBranch: StudioBranch | undefined =
    rawPromoBranch === 'cabang-1' ? 'cabang-1' : (rawPromoBranch === 'cabang-2' ? 'cabang-2' : undefined);
  const effectivePromoBranch: StudioBranch = exclusivePromoBranch || selectedBranch;
  const whatsappPhone = effectivePromoBranch === 'cabang-2' ? '6285168879214' : '6287777538164';
  const whatsappUrl = `https://wa.me/${whatsappPhone}?text=Halo%20Admin%20Hamasa.Pict,%20saya%20tertarik%20dengan%20promo:%20${encodeURIComponent(promo.title)}%20(Kode%20Promo:%20${promo.code}).%20Bagaimana%20cara%20klaimnya?`;

  return (
    <div
      className="fixed inset-0 z-[72] bg-black/65 flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-modal-backdrop"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={promo.title}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FDFBF7] max-w-lg w-full rounded-2xl border border-[#E5D9D1] shadow-2xl overflow-hidden flex flex-col my-auto relative max-h-[92vh] text-left animate-modal-panel"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5D9D1] bg-white sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <Gift className="w-5 h-5 text-[#465B45] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h3 className="font-serif font-bold text-base text-[#2A2A2A] truncate">
                {promo.kind === 'promo' ? 'Detail Promo & Kupon' : 'Detail Informasi Hamasa.Pict'}
              </h3>
              <span className="text-xs font-sans text-[#57534E] block">
                Hamasa.Pict ({promo.kind === 'promo' ? 'Penawaran Terbatas' : 'Informasi Terbaru'})
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-xl bg-[#FAF6F2] hover:bg-[#2A2A2A] text-[#3A3A3A] hover:text-white border border-[#E5D9D1] flex items-center justify-center transition-colors shrink-0 motion-press"
            aria-label="Tutup detail promo"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content Body (Gaya Aplikasi PLN Mobile) */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {/* Banner Promo / Multi-Photo Slider */}
          {(() => {
            const promoImages = (promo.images && promo.images.length > 0)
              ? promo.images
              : (promo.imageUrl ? [promo.imageUrl] : []);
            const safeImgIndex = Math.min(currentImgIndex, Math.max(0, promoImages.length - 1));

            return (
              <div className="space-y-2">
                <div
                  onClick={() => setIsPosterZoomed(true)}
                  className="relative w-full rounded-2xl overflow-hidden border border-[#E8DDD6] shadow-2xs bg-[#F5F0EB] group cursor-zoom-in flex items-center justify-center"
                >
                  <img
                    src={promoImages[safeImgIndex] || promo.imageUrl}
                    alt={promo.title}
                    className="w-full max-h-[380px] sm:max-h-[440px] object-contain object-center transition-all duration-300"
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      if (tryGitHubRawImageFallback(target)) return;
                      if (!target.src.includes('selfphoto.jpg')) {
                        target.src = '/images/categories/selfphoto.jpg';
                      }
                    }}
                  />

                  {/* Kontrol Navigasi Slider Panah jika foto > 1 */}
                  {promoImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentImgIndex((prev) => (prev > 0 ? prev - 1 : promoImages.length - 1));
                        }}
                        aria-label="Foto Sebelumnya"
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/75 hover:bg-black text-white flex items-center justify-center transition-colors cursor-pointer z-10 motion-press"
                      >
                        <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentImgIndex((prev) => (prev < promoImages.length - 1 ? prev + 1 : 0));
                        }}
                        aria-label="Foto Selanjutnya"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/75 hover:bg-black text-white flex items-center justify-center transition-colors cursor-pointer z-10 motion-press"
                      >
                        <ChevronRight className="w-5 h-5 stroke-[2.2]" />
                      </button>

                      {/* Indikator Angka Foto */}
                      <div className="absolute top-3 right-3 z-10">
                        <span className="bg-[#2A2A2A]/90 text-white border border-white/20 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold flex items-center gap-1 shadow-sm">
                          <Images className="w-3 h-3 text-[#A9BCA7]" aria-hidden="true" />
                          <span>{safeImgIndex + 1} / {promoImages.length}</span>
                        </span>
                      </div>
                    </>
                  )}

                  {/* Hint Perbesar Poster */}
                  <div className="absolute bottom-2.5 right-2.5 z-10 pointer-events-none">
                    <span className="bg-[#2A2A2A]/90 text-white border border-white/20 px-2.5 py-1 rounded-full text-[10px] font-sans font-semibold shadow-sm">
                      Ketuk untuk perbesar
                    </span>
                  </div>
                </div>

                {/* Strip Info Badge & Periode di bawah poster (tidak menimpa teks poster) */}
                <div className="flex items-center justify-between flex-wrap gap-2 px-0.5">
                  <span className="bg-[#2A2A2A] text-[#A9BCA7] border border-[#A9BCA7]/40 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider">
                    {promo.badge}
                  </span>
                  {promoImages.length > 1 ? (
                    <div className="flex items-center gap-1.5 bg-stone-200/80 px-2.5 py-1 rounded-full">
                      {promoImages.map((_, dotIdx) => (
                        <button
                          key={dotIdx}
                          type="button"
                          onClick={() => setCurrentImgIndex(dotIdx)}
                          aria-label={`Lihat Foto ${dotIdx + 1}`}
                          className={`h-2 rounded-full transition-all cursor-pointer ${safeImgIndex === dotIdx ? 'w-5 bg-[#465B45]' : 'w-2 bg-stone-400 hover:bg-stone-600'}`}
                        />
                      ))}
                    </div>
                  ) : (
                    <span className="text-stone-600 text-[11px] font-sans font-bold">
                      {promo.period}
                    </span>
                  )}
                </div>

                {/* Fullscreen Lightbox Poster */}
                {isPosterZoomed && (
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Perbesar poster ${promo.title}`}
                    className="fixed inset-0 z-70 bg-black/92 flex items-center justify-center p-4 animate-modal-backdrop"
                    onClick={() => setIsPosterZoomed(false)}
                  >
                    <button
                      type="button"
                      onClick={() => setIsPosterZoomed(false)}
                      aria-label="Tutup Perbesar Poster"
                      className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/20 hover:bg-white/35 text-white flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                    <img
                      src={promoImages[safeImgIndex] || promo.imageUrl}
                      alt={promo.title}
                      width={1200}
                      height={1500}
                      onClick={(e) => e.stopPropagation()}
                      className="max-h-[88vh] max-w-[95vw] w-auto object-contain rounded-2xl shadow-2xl border border-white/15 animate-modal-panel"
                    />
                  </div>
                )}
              </div>
            );
          })()}

          {/* Judul & Kategori */}
          <div className="space-y-1">
            <span className="text-[9.5px] font-mono font-bold uppercase tracking-widest text-[#6E856C]">
              {promo.category}
            </span>
            <h4 className="font-serif font-black text-lg sm:text-xl text-[#3A3A3A] leading-snug">
              {promo.title}
            </h4>
            <div className="flex items-center gap-1.5 text-xs text-stone-600 font-sans pt-1">
              <Clock className="w-3.5 h-3.5 text-[#6E856C]" />
              <span>{promo.period}</span>
            </div>
          </div>

          {/* Kotak Voucher Promo hanya untuk konten promo */}
          {promo.kind === 'promo' && (
            <div className="bg-[#F2E9E4]/80 border-2 border-dashed border-[#A9BCA7] rounded-2xl p-4 flex items-center justify-between gap-3 shadow-2xs">
              <div className="min-w-0">
                <span className="text-[9.5px] font-mono font-bold uppercase tracking-widest text-stone-500 block">
                  KODE VOUCHER PROMO:
                </span>
                <span className="text-base sm:text-lg font-mono font-black text-[#2A2A2A] tracking-wider block">
                  {promo.code}
                </span>
                <span className="text-[10px] text-stone-600 block mt-0.5">
                  {promo.discountHighlight}
                </span>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  {getPromoBranchRestrictionLabel(promo) && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-[#5C725A] border border-[#A9BCA7] text-[10px] font-sans font-bold shadow-2xs">
                      <MapPin className="w-3 h-3 text-[#5C725A]" />
                      <span>Berlaku {getPromoBranchRestrictionLabel(promo)}</span>
                    </span>
                  )}
                  {getPromoDateRangeLabel(promo as any) && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-sans font-bold shadow-2xs">
                      <Calendar className="w-3 h-3 text-amber-700" />
                      <span>{getPromoDateRangeLabel(promo as any)}</span>
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className={`px-3.5 py-2 rounded-xl font-sans font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0 shadow-2xs ${copiedCode
                  ? 'bg-[#6E856C] text-white border border-[#6E856C]'
                  : 'bg-white hover:bg-[#3A3A3A] text-[#3A3A3A] hover:text-white border border-[#E8DDD6]'
                  }`}
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Kode</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Deskripsi Promo */}
          <div className="space-y-1.5">
            <h5 className="font-serif font-bold text-xs uppercase tracking-wider text-[#3A3A3A]">
              {promo.kind === 'promo' ? 'Tentang Penawaran Ini:' : 'Tentang Informasi Ini:'}
            </h5>
            <p className="text-xs sm:text-sm font-sans text-stone-700 leading-relaxed whitespace-pre-line">
              {promo.fullDesc}
            </p>
          </div>

          {/* Tombol Aksi Tambahan untuk Detail Informasi Tim Hamasa.Pict: "Struktur" & "Our Galery" */}
          {(promo.kind === 'tim' || promo.id === 'team-hamasa' || promo.id === 'team-alviero') && (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onClick={() => setActiveView(activeView === 'struktur' ? 'default' : 'struktur')}
                className={`w-full py-2.5 px-3 rounded-xl border text-xs sm:text-[12.5px] font-serif font-bold tracking-wide uppercase flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer shadow-2xs active:scale-98 ${activeView === 'struktur'
                  ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] shadow-xs'
                  : 'bg-[#F2E9E4] hover:bg-[#E8DDD6] text-[#3A3A3A] border-[#E8DDD6] hover:border-[#D5C7BE]'
                  }`}
                aria-label="Tampilkan Bagan Struktur Tim"
              >
                <Network className={`w-4 h-4 shrink-0 transition-transform ${activeView === 'struktur' ? 'text-[#A9BCA7]' : 'text-[#6E856C]'}`} />
                <span>Struktur</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveView(activeView === 'galeri' ? 'default' : 'galeri')}
                className={`w-full py-2.5 px-3 rounded-xl border text-xs sm:text-[12.5px] font-serif font-bold tracking-wide uppercase flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer shadow-2xs active:scale-98 ${activeView === 'galeri'
                  ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] shadow-xs'
                  : 'bg-[#F2E9E4] hover:bg-[#E8DDD6] text-[#3A3A3A] border-[#E8DDD6] hover:border-[#D5C7BE]'
                  }`}
                aria-label="Tampilkan Kumpulan Foto Galeri Tim"
              >
                <Images className={`w-4 h-4 shrink-0 transition-transform ${activeView === 'galeri' ? 'text-[#A9BCA7]' : 'text-[#6E856C]'}`} />
                <span>Our Gallery</span>
              </button>
            </div>
          )}

          {/* Conditional Rendering Area Konten: Default (S&K & Info) vs Struktur vs Galeri */}
          {activeView === 'default' ? (
            <>
              {/* Syarat & Ketentuan (S&K) */}
              <div className="bg-white p-4 rounded-2xl border border-[#E8DDD6] space-y-2.5 shadow-2xs">
                <div className="flex items-center gap-2 text-xs font-serif font-bold uppercase tracking-wider text-[#3A3A3A]">
                  <ShieldCheck className="w-4 h-4 text-[#6E856C]" />
                  <span>Syarat & Ketentuan:</span>
                </div>
                <ul className="space-y-1.5">
                  {promo.terms.map((term, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs font-sans text-stone-600 leading-relaxed">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#6E856C] shrink-0 mt-0.5" />
                      <span>{term}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Cara penggunaan promo atau tindak lanjut informasi */}
              <div className="bg-[#FAF8F5] p-4 rounded-2xl border border-[#E8DDD6] space-y-2 text-left">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#6E856C] block">
                  {promo.kind === 'promo' ? 'CARA KLAIM PROMO:' : 'INFORMASI UNTUK KLIEN:'}
                </span>
                <ol className="space-y-1.5 text-xs text-stone-700 font-sans">
                  {promo.howToUse.map((step, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="w-4 h-4 rounded-full bg-[#EBF2EA] text-[#6E856C] font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          ) : activeView === 'struktur' ? (
            /* Tampilan Dinamis Struktur Tim Hamasa.Pict */
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E8DDD6] space-y-4 sm:space-y-5 shadow-2xs animate-in fade-in duration-200 text-left">
              {/* Header Bagan Struktur */}
              <div className="flex items-center justify-between border-b border-[#E8DDD6] pb-3.5 flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#EBF2EA] text-[#5C725A] flex items-center justify-center border border-[#A9BCA7]/50 shadow-2xs shrink-0">
                    <Network className="w-4 h-4" />
                  </div>
                  <div>
                    <h6 className="font-serif font-black text-sm sm:text-base uppercase tracking-wider text-[#2E2E2E]">
                      Bagan Struktur Tim Hamasa.Pict
                    </h6>
                    <span className="text-[10px] sm:text-[10.5px] font-mono text-stone-500 block">
                      {promo.structureSubtitle && promo.structureSubtitle !== 'Struktur Tim Hamasa.Pict' && promo.structureSubtitle !== 'Struktur Tim Alviero'
                        ? promo.structureSubtitle
                        : 'Struktur Organisasi & Tanggung Jawab Operasional Studio'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveView('default')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2E9E4] hover:bg-[#3A3A3A] text-[#3A3A3A] hover:text-white border border-[#E8DDD6] text-[10.5px] font-serif font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer shadow-2xs active:scale-95"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali</span>
                </button>
              </div>

              {/* Render Struktur Anggota Tim Dinamis */}
              {(() => {
                const members = (promo.teamStructure && promo.teamStructure.length > 0)
                  ? promo.teamStructure
                  : DEFAULT_ALVIERO_TEAM_STRUCTURE;

                // Group members by division
                const divisionsMap = new Map<string, typeof members>();
                members.forEach((m) => {
                  const div = m.division || 'Tim Operasional Studio';
                  if (!divisionsMap.has(div)) {
                    divisionsMap.set(div, []);
                  }
                  divisionsMap.get(div)!.push(m);
                });

                return (
                  <div className="space-y-4 sm:space-y-5">
                    {Array.from(divisionsMap.entries()).map(([divisionName, divMembers], divIdx) => (
                      <div key={divIdx} className="space-y-2.5">
                        {/* Division Header */}
                        <div className="flex items-center justify-between border-b border-[#F0EAE3] pb-1.5">
                          <div className="flex items-center gap-2">
                            <div className="h-3.5 w-1.5 rounded-full bg-[#5C725A]" />
                            <span className="font-serif text-xs sm:text-[13px] font-black uppercase tracking-wider text-[#2E2E2E]">
                              {divisionName}
                            </span>
                          </div>
                          <span className="text-[9.5px] font-mono font-bold text-[#5C725A] bg-[#5C725A]/10 px-2.5 py-0.5 rounded-full border border-[#5C725A]/20">
                            {divMembers.length} Personil
                          </span>
                        </div>

                        {/* Division Members Grid (Penuh dan proporsional jika 1 personil, 2 kolom jika personil lebih dari 1) */}
                        <div className={divMembers.length === 1 ? 'grid grid-cols-1' : 'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
                          {divMembers.map((member, mIdx) => {
                            const initials = (member.name || 'AL')
                              .split(' ')
                              .map((n) => n[0])
                              .filter(Boolean)
                              .slice(0, 2)
                              .join('')
                              .toUpperCase();

                            return (
                              <div
                                key={member.id || mIdx}
                                className="rounded-2xl border border-[#E8DDD6] bg-[#FAF8F5] hover:bg-white p-3.5 sm:p-4 shadow-2xs hover:border-[#5C725A] hover:shadow-sm transition-all duration-200 flex flex-col justify-between"
                              >
                                <div>
                                  <div className="flex items-start gap-3 sm:gap-3.5">
                                    {/* Avatar Foto / Inisial */}
                                    <div className="relative shrink-0">
                                      {member.photo ? (
                                        <img
                                          src={member.photo}
                                          alt={member.name}
                                          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover object-top border-2 border-white ring-2 ring-[#5C725A]/25 shadow-xs"
                                        />
                                      ) : (
                                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#5C725A] to-[#3E4F3C] text-white font-serif font-black flex items-center justify-center text-sm shadow-xs">
                                          {initials}
                                        </div>
                                      )}
                                    </div>

                                    {/* Detail Identitas Personil */}
                                    <div className="min-w-0 flex-1">
                                      {/* Badge Chip */}
                                      {member.badge && (
                                        <div className="mb-1">
                                          <span className="inline-block text-[8.5px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EBF2EA] text-[#5C725A] border border-[#5C725A]/25">
                                            {member.badge}
                                          </span>
                                        </div>
                                      )}

                                      {/* Nama Lengkap (Font Serif Luxury Book Antiqua) */}
                                      <h6 className="font-serif font-black text-sm sm:text-base text-[#2E2E2E] leading-tight tracking-wide">
                                        {member.name}
                                      </h6>

                                      {/* Jabatan Lengkap (Tanpa Truncate) */}
                                      <p className="text-[10px] sm:text-[10.5px] font-sans font-bold text-[#6E856C] tracking-wide leading-snug mt-1">
                                        {member.role}
                                      </p>
                                    </div>
                                  </div>

                                  {/* Rincian Tanggung Jawab / Deskripsi */}
                                  {member.description && (
                                    <p className="text-[11px] sm:text-xs font-sans text-stone-600 leading-relaxed mt-2.5 pt-2.5 border-t border-[#EAE2DC] text-left">
                                      {member.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    {/* Footer Komitmen Tim */}
                    <div className="rounded-xl border border-[#A9BCA7]/40 bg-[#EBF2EA]/60 p-3 sm:p-3.5 flex items-start gap-2.5 text-left mt-2">
                      <Sparkles className="w-4 h-4 text-[#5C725A] shrink-0 mt-0.5" />
                      <p className="text-[11px] sm:text-xs font-sans text-stone-700 leading-relaxed">
                        <strong>Standar Pelayanan:</strong> Seluruh personil Hamasa.Pict telah terlatih secara profesional untuk mengarahkan gaya pose terbaik, mengatur tata lampu studio yang proporsional, dan memastikan setiap sesi foto berjalan hangat dan menyenangkan.
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            /* Tampilan Interaktif Our Galery Foto & Dokumentasi Tim */
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E8DDD6] space-y-4 shadow-2xs animate-in fade-in duration-200 text-left">
              {/* Header Our Galery */}
              <div className="flex items-center justify-between border-b border-[#E8DDD6] pb-3 flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#EBF2EA] text-[#465B45] flex items-center justify-center shrink-0">
                    <Images className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h6 className="font-serif font-bold text-xs sm:text-sm uppercase tracking-wider text-[#2E2E2E]">
                      Our Gallery: Tim & Dokumentasi
                    </h6>
                    <span className="text-[11px] font-mono text-stone-600 block">
                      Behind The Scenes & Suasana Hamasa.Pict
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveView('default')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F2E9E4] hover:bg-[#E8DDD6] text-[#3A3A3A] text-xs font-serif font-bold uppercase tracking-wide transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Kembali</span>
                  </button>
                </div>
              </div>

              {/* Render Galeri Interaktif */}
              {(() => {
                const rawGallery: (TeamGalleryItem | string)[] = (promo.teamGallery && promo.teamGallery.length > 0)
                  ? promo.teamGallery
                  : (promo.images && promo.images.length > 0)
                    ? promo.images
                    : DEFAULT_ALVIERO_TEAM_GALLERY;

                const galleryItems: TeamGalleryItem[] = rawGallery.map((item, idx) => {
                  if (typeof item === 'string') {
                    return {
                      id: 'gal-' + idx,
                      url: item,
                      caption: idx === 0 ? 'Foto Sampul & Sesi Hamasa.Pict' : ('Dokumentasi Hamasa.Pict #' + (idx + 1)),
                      category: idx === 0 ? 'Behind The Scenes' : 'Spot Foto'
                    };
                  }
                  return item;
                });

                const categories = ['Semua', ...Array.from(new Set(galleryItems.map((g) => g.category || 'Dokumentasi')))];
                const displayedGallery = selectedGalleryCategory === 'Semua'
                  ? galleryItems
                  : galleryItems.filter((g) => (g.category || 'Dokumentasi') === selectedGalleryCategory);

                return (
                  <div className="space-y-3.5">
                    {/* Category Filter Pills */}
                    {categories.length > 2 && (
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                        {categories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setSelectedGalleryCategory(cat)}
                            className={`min-h-[36px] px-3 py-1 rounded-full text-[11px] font-mono font-bold transition-colors shrink-0 cursor-pointer ${selectedGalleryCategory === cat
                                ? 'bg-[#465B45] text-white shadow-2xs'
                                : 'bg-[#FAF8F5] text-stone-700 hover:bg-[#F0EAE3] border border-[#E8DDD6]'
                              }`}
                          >
                            {cat} {cat === 'Semua' ? `(${galleryItems.length})` : ''}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Responsive Grid Foto */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {displayedGallery.map((item, idx) => (
                        <button
                          type="button"
                          key={item.id || idx}
                          onClick={() => setLightboxIndex(idx)}
                          className="group relative aspect-4/3 sm:aspect-square rounded-xl overflow-hidden border border-[#E8DDD6] hover:border-[#465B45] shadow-2xs hover:shadow-md transition-all duration-300 cursor-pointer bg-stone-100 flex flex-col justify-end text-left"
                        >
                          <img
                            src={item.url}
                            alt={item.caption || 'Foto Galeri Hamasa.Pict'}
                            width={480}
                            height={480}
                            className="absolute inset-0 w-full h-full object-cover motion-img-zoom"
                            onError={(e) => {
                              const target = e.currentTarget as HTMLImageElement;
                              if (tryGitHubRawImageFallback(target)) return;
                              if (!target.src.includes('selfphoto.jpg')) {
                                target.src = '/images/categories/selfphoto.jpg';
                              }
                            }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent opacity-80 group-hover:opacity-90 transition-opacity" />

                          {/* Category Badge */}
                          {item.category && (
                            <div className="absolute top-2 left-2 z-10">
                              <span className="bg-black/80 text-[#EDF3EC] text-[9.5px] font-mono font-bold px-2 py-0.5 rounded border border-white/15 uppercase">
                                {item.category}
                              </span>
                            </div>
                          )}

                          {/* Zoom Hover Icon */}
                          <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="w-7 h-7 rounded-full bg-white/95 text-stone-800 flex items-center justify-center shadow-sm">
                              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                            </span>
                          </div>

                          {/* Caption Bar */}
                          <div className="relative z-10 p-2 sm:p-2.5">
                            <p className="text-[11px] font-sans font-semibold text-white leading-tight line-clamp-2 drop-shadow">
                              {item.caption || 'Dokumentasi Hamasa.Pict'}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>

                    {/* Footer Informasi Galeri */}
                    <div className="rounded-xl border border-[#A9BCA7]/50 bg-[#EBF2EA]/70 p-3 flex items-start gap-2.5 text-left mt-2">
                      <Images className="w-4 h-4 text-[#465B45] shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="text-xs font-sans text-stone-700 leading-relaxed">
                        <strong>Koleksi Our Gallery:</strong> Menampilkan suasana studio, persiapan tata lampu, dan dokumentasi kru Hamasa.Pict. Klik pada foto untuk melihat ukuran penuh.
                      </p>
                    </div>

                    {/* Lightbox Modal Fullscreen */}
                    {lightboxIndex !== null && displayedGallery[lightboxIndex] && (
                      <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Galeri foto layar penuh"
                        className="fixed inset-0 z-60 bg-black/92 flex flex-col items-center justify-center p-3 sm:p-6 animate-modal-backdrop"
                        onClick={() => setLightboxIndex(null)}
                      >
                        {/* Close Lightbox */}
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(null)}
                          className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/20 hover:bg-white/35 text-white flex items-center justify-center cursor-pointer transition-colors z-20"
                          aria-label="Tutup Preview"
                        >
                          <X className="w-5 h-5" />
                        </button>

                        {/* Prev Button */}
                        {displayedGallery.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setLightboxIndex((prev) => (prev! > 0 ? prev! - 1 : displayedGallery.length - 1));
                            }}
                            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center cursor-pointer transition-colors z-20"
                            aria-label="Foto Sebelumnya"
                          >
                            <ChevronLeft className="w-6 h-6" />
                          </button>
                        )}

                        {/* Next Button */}
                        {displayedGallery.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setLightboxIndex((prev) => (prev! < displayedGallery.length - 1 ? prev! + 1 : 0));
                            }}
                            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center cursor-pointer transition-colors z-20"
                            aria-label="Foto Selanjutnya"
                          >
                            <ChevronRight className="w-6 h-6" />
                          </button>
                        )}

                        {/* Lightbox Center Image Card */}
                        <div
                          className="max-w-2xl w-full flex flex-col items-center gap-3 my-auto z-10 animate-modal-panel"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="relative rounded-2xl overflow-hidden border border-white/20 shadow-2xl max-h-[72vh] bg-black/40 flex items-center justify-center">
                            <img
                              src={displayedGallery[lightboxIndex].url}
                              alt={displayedGallery[lightboxIndex].caption || 'Galeri Hamasa.Pict'}
                              width={1200}
                              height={900}
                              className="max-h-[72vh] w-auto max-w-full object-contain rounded-2xl"
                            />
                          </div>

                          {/* Lightbox Caption Box */}
                          <div className="bg-[#1C1C1C] border border-white/15 rounded-xl px-4 py-2.5 text-center max-w-lg w-full space-y-1">
                            <div className="flex items-center justify-center gap-2">
                              {displayedGallery[lightboxIndex].category && (
                                <span className="bg-[#465B45] text-white text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full">
                                  {displayedGallery[lightboxIndex].category}
                                </span>
                              )}
                              <span className="text-stone-300 text-[10.5px] font-mono">
                                Foto {lightboxIndex + 1} dari {displayedGallery.length}
                              </span>
                            </div>
                            <p className="text-white font-sans text-xs sm:text-sm font-medium leading-snug">
                              {displayedGallery[lightboxIndex].caption || 'Dokumentasi Hamasa.Pict'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* Sticky Action Footer */}
        <div className="p-4 sm:p-5 bg-white border-t border-[#E8DDD6] flex flex-col sm:flex-row gap-2.5 sticky bottom-0 z-20 shadow-md">
          {promo.kind === 'promo' && <button
            type="button"
            onClick={() => {
              if (onApplyPromo) {
                const targetPkgId = promo.preselectedPackageId || (Array.isArray(promo.applicablePackageIds) && promo.applicablePackageIds[0]) || undefined;
                onApplyPromo(promo.code, targetPkgId, exclusivePromoBranch);
              }
            }}
            className="flex-1 min-h-[44px] rounded-xl bg-[#3A3A3A] hover:bg-[#2A2A2A] text-white font-serif font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md active:scale-98"
          >
            <Sparkles className="w-4 h-4 text-[#A9BCA7]" />
            <span>Pakai Promo & Booking Sekarang</span>
          </button>}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="sm:w-auto min-h-[44px] px-4 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-serif font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md active:scale-98"
          >
            <MessageCircle className="w-4 h-4 fill-white text-[#25D366]" />
            <span>Chat WhatsApp</span>
          </a>
        </div>

      </div>
    </div>
  );
};

/**
 * Komponen Tampilan Utama Pilih Cabang & Layanan Khusus (Tegas, Rapi, Full Desktop & Terstruktur)
 */
export const BranchSelectorLanding: React.FC<BranchSelectorViewProps> = ({
  selectedBranch,
  onSelectBranch,
  onSelectCategory,
  onOpenBooking,
  onNavigateToLocation,
  onOpenBeautyModal
}) => {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState<boolean>(false);
  const [selectedPromoModal, setSelectedPromoModal] = useState<StudioPromo | null>(null);
  const studioConfig = useStudioConfig();
  const branches: any[] = (studioConfig?.branches && Array.isArray(studioConfig.branches)) ? studioConfig.branches : STUDIO_BRANCHES;
  const studio1Branch = branches.find((b: any) => b.id === 'cabang-1') || branches[0];
  const studio2Branch = branches.find((b: any) => b.id === 'cabang-2') || branches[1];
  const selectedBranchData = branches.find((b: any) => b.id === selectedBranch) || branches[0];

  // Dynamic WIB Studio Open Status (08:00 - 21:00 WIB)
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
  const [isStudioFotoExpanded, setIsStudioFotoExpanded] = useState<boolean>(() => {
    return localStorage.getItem('hamasapict_expanded_service') === 'studio-foto';
  });
  const [isSelfStudioExpanded, setIsSelfStudioExpanded] = useState<boolean>(() => {
    return localStorage.getItem('hamasapict_expanded_service') === 'selfstudio';
  });
  const [isMuaCardExpanded, setIsMuaCardExpanded] = useState<boolean>(false);
  const [isCetakCardExpanded, setIsCetakCardExpanded] = useState<boolean>(false);
  const [isEventCardExpanded, setIsEventCardExpanded] = useState<boolean>(false);
  const [isWeddingCardExpanded, setIsWeddingCardExpanded] = useState<boolean>(false);
  const [devNoticeModal, setDevNoticeModal] = useState<{
    isOpen: boolean;
    serviceName: string;
    branchName: string;
    phoneDisplay: string;
    phoneRaw: string;
    address: string;
    waUrl: string;
  } | null>(null);

  const quickServicesConfig = (studioConfig as any)?.landingQuickServices;
  const isQuickServicesActive = quickServicesConfig ? (quickServicesConfig.active !== false) : true;
  const qsVisibleCards = quickServicesConfig?.visibleCards || {};
  const isStudioFotoVisible = qsVisibleCards.studioFoto !== false;
  const isSelfStudioVisible = qsVisibleCards.selfStudio !== false;
  const isCetakBingkaiVisible = qsVisibleCards.cetakBingkai !== false;
  const isWeddingVisible = qsVisibleCards.wedding !== false;
  const isEventVisible = qsVisibleCards.event !== false;
  const isMuaVisible = qsVisibleCards.mua !== false;

  const closeAllServicesExcept = (keep?: string) => {
    if (keep !== 'studio-foto') setIsStudioFotoExpanded(false);
    if (keep !== 'selfstudio') setIsSelfStudioExpanded(false);
    if (keep !== 'cetak') setIsCetakCardExpanded(false);
    if (keep !== 'wedding') setIsWeddingCardExpanded(false);
    if (keep !== 'event') setIsEventCardExpanded(false);
    if (keep !== 'mua') setIsMuaCardExpanded(false);
    window.setTimeout(() => ScrollTrigger.refresh(), 300);
  };

  const toggleStudioFoto = () => {
    setIsStudioFotoExpanded((prev) => {
      const next = !prev;
      if (next) {
        localStorage.setItem('hamasapict_expanded_service', 'studio-foto');
        closeAllServicesExcept('studio-foto');
      } else {
        localStorage.removeItem('hamasapict_expanded_service');
        window.setTimeout(() => ScrollTrigger.refresh(), 300);
      }
      return next;
    });
  };

  const toggleSelfStudio = () => {
    setIsSelfStudioExpanded((prev) => {
      const next = !prev;
      if (next) {
        localStorage.setItem('hamasapict_expanded_service', 'selfstudio');
        closeAllServicesExcept('selfstudio');
      } else {
        localStorage.removeItem('hamasapict_expanded_service');
        window.setTimeout(() => ScrollTrigger.refresh(), 300);
      }
      return next;
    });
  };

  const toggleMua = () => {
    setIsMuaCardExpanded((prev) => {
      const next = !prev;
      if (next) closeAllServicesExcept('mua');
      else window.setTimeout(() => ScrollTrigger.refresh(), 300);
      return next;
    });
  };

  const toggleCetak = () => {
    setIsCetakCardExpanded((prev) => {
      const next = !prev;
      if (next) closeAllServicesExcept('cetak');
      else window.setTimeout(() => ScrollTrigger.refresh(), 300);
      return next;
    });
  };

  const toggleEvent = () => {
    setIsEventCardExpanded((prev) => {
      const next = !prev;
      if (next) closeAllServicesExcept('event');
      else window.setTimeout(() => ScrollTrigger.refresh(), 300);
      return next;
    });
  };

  const toggleWedding = () => {
    setIsWeddingCardExpanded((prev) => {
      const next = !prev;
      if (next) closeAllServicesExcept('wedding');
      else window.setTimeout(() => ScrollTrigger.refresh(), 300);
      return next;
    });
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setIsOpen(checkIsOpen());
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const serviceItems = [
    {
      key: 'studio-foto',
      visible: isStudioFotoVisible,
      expanded: isStudioFotoExpanded,
      toggle: toggleStudioFoto,
      icon: Camera,
      title: 'Studio Foto',
      tag: 'Fotografer',
      desc: 'Graduation, Group, Family, Personal, Maternity, Couple',
      surface: 'bg-[#FDFBF7]',
      onPickStudio1: () => {
        localStorage.setItem('hamasapict_expanded_service', 'studio-foto');
        onSelectBranch('cabang-1');
      },
      onPickStudio2: () => {
        localStorage.setItem('hamasapict_expanded_service', 'studio-foto');
        onSelectBranch('cabang-2');
      },
    },
    {
      key: 'selfstudio',
      visible: isSelfStudioVisible,
      expanded: isSelfStudioExpanded,
      toggle: toggleSelfStudio,
      icon: Layers,
      title: 'SelfStudio',
      tag: 'Self Photo',
      desc: 'Foto mandiri dengan remote nirkabel dan cetak kolase',
      surface: 'bg-[#F2E9E4]',
      onPickStudio1: () => {
        localStorage.setItem('hamasapict_expanded_service', 'selfstudio');
        if (onSelectCategory) onSelectCategory('selfstudio', 'cabang-1');
        else onSelectBranch('cabang-1');
      },
      onPickStudio2: () => {
        localStorage.setItem('hamasapict_expanded_service', 'selfstudio');
        if (onSelectCategory) onSelectCategory('selfstudio', 'cabang-2');
        else onSelectBranch('cabang-2');
      },
    },
    {
      key: 'cetak',
      visible: isCetakBingkaiVisible,
      expanded: isCetakCardExpanded,
      toggle: toggleCetak,
      icon: ImageIcon,
      title: 'Cetak & Bingkai',
      tag: 'Cetak Lab',
      desc: 'Cetak foto lab, bingkai kayu minimalis, dan album',
      surface: 'bg-[#FDFBF7]',
      onPickStudio1: () => {
        localStorage.setItem('hamasapict_expanded_service', 'cetak');
        if (onSelectCategory) onSelectCategory('bingkai-album', 'cabang-1');
        else onSelectBranch('cabang-1');
      },
      onPickStudio2: () => {
        localStorage.setItem('hamasapict_expanded_service', 'cetak');
        if (onSelectCategory) onSelectCategory('bingkai-album', 'cabang-2');
        else onSelectBranch('cabang-2');
      },
    },
    {
      key: 'wedding',
      visible: isWeddingVisible,
      expanded: isWeddingCardExpanded,
      toggle: toggleWedding,
      icon: HeartHandshake,
      title: 'Wedding & Prewedding',
      tag: 'Foto & Video',
      desc: 'Prewedding studio atau outdoor, lamaran, akad, dan resepsi',
      surface: 'bg-[#F2E9E4]',
      onPickStudio1: () => {
        localStorage.setItem('hamasapict_expanded_service', 'wedding');
        if (onSelectCategory) onSelectCategory('wedding-package', 'cabang-1');
        else onSelectBranch('cabang-1');
      },
      onPickStudio2: () => {
        localStorage.setItem('hamasapict_expanded_service', 'wedding');
        if (onSelectCategory) onSelectCategory('wedding-package', 'cabang-2');
        else onSelectBranch('cabang-2');
      },
    },
    {
      key: 'event',
      visible: isEventVisible,
      expanded: isEventCardExpanded,
      toggle: toggleEvent,
      icon: Calendar,
      title: 'Event & Dokumentasi',
      tag: 'Liputan',
      desc: 'Event outdoor, seminar, group trip, hingga company profile',
      surface: 'bg-[#FDFBF7]',
      onPickStudio1: () => {
        localStorage.setItem('hamasapict_expanded_service', 'event');
        if (onSelectCategory) onSelectCategory('event-dokumentasi', 'cabang-1');
        else onSelectBranch('cabang-1');
      },
      onPickStudio2: () => {
        localStorage.setItem('hamasapict_expanded_service', 'event');
        if (onSelectCategory) onSelectCategory('event-dokumentasi', 'cabang-2');
        else onSelectBranch('cabang-2');
      },
    },
    {
      key: 'mua',
      visible: isMuaVisible,
      expanded: isMuaCardExpanded,
      toggle: toggleMua,
      icon: Palette,
      title: 'MUA, Kebaya & Hairdo',
      tag: 'Rias & Busana',
      desc: 'Makeup, kebaya, hairdo, dan hijabdo siap sesi foto',
      surface: 'bg-[#F2E9E4]',
      onPickStudio1: () => {
        localStorage.setItem('hamasapict_expanded_service', 'mua');
        onOpenBeautyModal?.('Studio 1');
        setIsMuaCardExpanded(false);
      },
      onPickStudio2: () => {
        localStorage.setItem('hamasapict_expanded_service', 'mua');
        onOpenBeautyModal?.('Studio 2');
        setIsMuaCardExpanded(false);
      },
    },
  ].filter((item) => item.visible);

  const activeExpandedService = serviceItems.find((s) => s.expanded) || null;

  const instagramStripPhotos = useMemo(() => {
    const customShowcase = ((studioConfig as any)?.showcaseImages as any[]);
    const list = Array.isArray(customShowcase) && customShowcase.length > 0
      ? customShowcase.filter((s) => s && s.active !== false && !s.bgId)
      : STUDIO_PHOTO_RESULTS_SHOWCASE;
    return list.slice(0, 8);
  }, [studioConfig]);

  return (
    <div className="w-full overflow-x-clip flex flex-col bg-[#FAF6F1] relative">
      {/* 1. Full-Bleed Cinematic Hero (Lenscraft × ArtVista × Rooms of Light) */}
      <BackgroundHeroSlider
        isOpen={isOpen}
        onViewPlans={() => {
          const target = document.getElementById('section-services');
          if (target) {
            smoothScrollTo(target, { offset: -96, duration: 0.9 });
          } else {
            onSelectBranch(selectedBranch);
          }
        }}
        onOpenAbout={() => setIsAboutModalOpen(true)}
        onOpenBooking={() => onOpenBooking?.()}
        onNavigateToLocation={() => {
          if (onNavigateToLocation) {
            onNavigateToLocation();
          } else {
            setIsModalOpen(true);
          }
        }}
      />

      {/* 2. Overlapping Obsidian 6-Service Interactive Strip (Lenscraft Signature Move) */}
      {isQuickServicesActive && serviceItems.length > 0 && (
        <section
          id="section-services"
          aria-label="Pilih Layanan & Studio"
          className="relative z-30 w-full max-w-[1380px] mx-auto px-3 sm:px-6 lg:px-10 -mt-10 sm:-mt-14 scroll-mt-28"
        >
          <div className="bg-[#13100E] text-white rounded-2xl border border-[#D8B994]/22 shadow-[0_28px_70px_-20px_rgba(10,8,6,0.65)] overflow-hidden">
            {/* Compact Header Row inside Dark Strip */}
            <div className="px-4 py-3 sm:px-6 sm:py-3.5 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#0F0C0A]/70">
              <div className="flex items-center gap-2.5 text-left min-w-0">
                <span className="text-[10px] font-sans font-bold uppercase tracking-[0.2em] text-[#D8B994] shrink-0">
                  {quickServicesConfig?.badgeText || 'LAYANAN KAMI'}
                </span>
                <span className="text-white/20 hidden sm:inline">•</span>
                <p className="text-xs font-sans text-[#D6CBC0] truncate">
                  {(quickServicesConfig?.title || 'Pilih layanan di bawah untuk membuka Studio 1 atau Studio 2').replace(/\s*—\s*/g, ': ')}
                </p>
              </div>
              <span className="text-[11px] font-sans text-[#A9BCA7] shrink-0">
                Klik kategori untuk memilih studio
              </span>
            </div>

            {/* 6-Column Horizontal Service Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
              {serviceItems.map((item) => {
                const IconComponent = item.icon;
                const isActive = item.expanded;
                return (
                  <motion.button
                    key={item.key}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={item.toggle}
                    aria-expanded={isActive}
                    className={`relative group px-3.5 py-4 sm:px-4 sm:py-5 flex flex-col items-center text-center gap-2 transition-colors ${
                      isActive ? 'bg-[#1D1713]' : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="active-service-strip-accent"
                        transition={{ type: 'spring', bounce: 0.18, visualDuration: 0.3 }}
                        className="absolute top-0 inset-x-0 h-[2.5px] bg-[#D8B994]"
                      />
                    )}
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center border transition-colors ${
                        isActive
                          ? 'bg-[#D8B994] text-[#14110F] border-[#D8B994]'
                          : 'bg-white/[0.04] text-[#D8B994] border-[#E5C9A8]/20 group-hover:border-[#D8B994]/60'
                      }`}
                    >
                      <IconComponent className="w-4 h-4 stroke-[1.7]" aria-hidden="true" />
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="font-serif font-bold text-xs sm:text-[13px] tracking-wider uppercase text-white group-hover:text-[#E6CCA9] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-[11px] font-sans text-[#AFA398] line-clamp-2 leading-snug">
                        {item.desc}
                      </p>
                    </div>
                    <span
                      className={`mt-auto inline-flex items-center gap-1 text-[10px] font-sans font-bold uppercase tracking-widest ${
                        isActive ? 'text-[#D8B994]' : 'text-white/45 group-hover:text-[#D8B994]'
                      }`}
                    >
                      <span>{isActive ? 'Tutup' : 'Pilih'}</span>
                      <ChevronDown
                        className={`w-3 h-3 transition-transform duration-200 ${isActive ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* Integrated Expandable Studio 1 / Studio 2 Selector Drawer */}
            <AnimatePresence initial={false}>
              {activeExpandedService && (
                <motion.div
                  key={`drawer-${activeExpandedService.key}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
                  style={{ overflow: 'hidden' }}
                  className="border-t border-[#D8B994]/25 bg-[#1B1612]"
                >
                  <div className="p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="text-left space-y-1 max-w-md">
                      <span className="text-[10.5px] font-sans font-bold uppercase tracking-[0.18em] text-[#D8B994] block">
                        Pilih Lokasi untuk {activeExpandedService.title}
                      </span>
                      <p className="text-xs sm:text-sm font-sans text-[#D6CBC0]">
                        {activeExpandedService.desc}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-2xl">
                      <motion.button
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => activeExpandedService.onPickStudio1()}
                        className="min-h-[60px] p-3.5 rounded-xl bg-white/[0.06] hover:bg-[#D8B994] text-white hover:text-[#14110F] border border-[#E5C9A8]/22 hover:border-[#D8B994] transition-colors flex items-center justify-between gap-3 group/s1 text-left"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10.5px] font-sans font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#A9BCA7]/20 text-[#A9BCA7] group-hover/s1:bg-[#14110F] group-hover/s1:text-[#D8B994]">
                              Studio 1
                            </span>
                            <span className="font-serif font-bold text-sm">Junrejo</span>
                          </div>
                          <p className="text-[11px] text-[#C9BAAC] group-hover/s1:text-[#14110F]/80 truncate mt-1">
                            {studio1Branch.address || 'Junrejo, Kota Batu'}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#D8B994] group-hover/s1:text-[#14110F] shrink-0" aria-hidden="true" />
                      </motion.button>

                      <motion.button
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => activeExpandedService.onPickStudio2()}
                        className="min-h-[60px] p-3.5 rounded-xl bg-white/[0.06] hover:bg-[#D8B994] text-white hover:text-[#14110F] border border-[#E5C9A8]/22 hover:border-[#D8B994] transition-colors flex items-center justify-between gap-3 group/s2 text-left"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[10.5px] font-sans font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#D8B994]/20 text-[#D8B994] group-hover/s2:bg-[#14110F] group-hover/s2:text-[#D8B994]">
                              Studio 2
                            </span>
                            <span className="font-serif font-bold text-sm">Dinoyo</span>
                          </div>
                          <p className="text-[11px] text-[#C9BAAC] group-hover/s2:text-[#14110F]/80 truncate mt-1">
                            {studio2Branch.address || 'Dinoyo, Kota Malang'}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#D8B994] group-hover/s2:text-[#14110F] shrink-0" aria-hidden="true" />
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      )}

      {/* Main Warm Ivory Editorial Sections Container */}
      <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16 lg:py-20 space-y-16 sm:space-y-24 flex-1">
        {/* 3. Portfolio Gallery ("Moments We've Captured" — 5-Card Cinematic Grid) */}
        <MotionReveal as="section">
          <StudioTourAndEducationShowcase
            selectedBranch={selectedBranch}
            onSelectBranch={onSelectBranch}
            onSelectCategory={onSelectCategory}
          />
        </MotionReveal>

        {/* 4. Dark Atmospheric Highlights & Package Banner (Lenscraft Dark Showcase + Dynamic Dashboard Editorial) */}
        {((studioConfig as any)?.landingEditorial?.highlightsActive !== false) && (() => {
          const le = (studioConfig as any)?.landingEditorial || {};
          const defaultHighlights = [
            {
              title: 'Seluruh File Asli via Google Drive',
              description:
                'Semua foto hasil sesi dibagikan di hari yang sama (maksimal H+1 saat studio padat) tanpa biaya tambahan per file.'
            },
            {
              title: 'Arahan Gaya atau Foto Mandiri',
              description:
                'Fotografer membantu arahan pose pada paket studio, atau kendalikan sendiri shutter nirkabel di sesi SelfStudio.'
            },
            {
              title: 'Reschedule Bebas Biaya',
              description:
                'Jadwal bisa digeser ke hari atau jam lain tanpa biaya tambahan selama slot pengganti masih tersedia.'
            }
          ];
          const highlightItems =
            Array.isArray(le.highlights) && le.highlights.length > 0
              ? le.highlights
              : defaultHighlights;
          const highlightsTitle = le.highlightsTitle || 'Yang Anda Dapatkan di Setiap Sesi';
          const highlightsSubtitle =
            le.highlightsSubtitle ||
            'Ketentuan pemotretan yang jelas sejak awal agar sesi foto berjalan santai tanpa biaya kejutan.';
          const bannerAccentPhoto =
            instagramStripPhotos[0]?.src ||
            instagramStripPhotos[0]?.imageUrl ||
            '/images/backdrops/backdrop-4.jpg';

          return (
            <MotionReveal as="section">
              <div className="relative rounded-3xl bg-[#13100E] border border-[#D8B994]/22 overflow-hidden shadow-[0_28px_70px_-24px_rgba(14,10,7,0.55)]">
                {/* Warm Atmospheric Background Image Fade on Right */}
                <div aria-hidden="true" className="hidden lg:block absolute inset-y-0 right-0 w-[34%] pointer-events-none">
                  <img
                    src={bannerAccentPhoto}
                    alt=""
                    loading="lazy"
                    className="w-full h-full object-cover object-center opacity-45"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: 'linear-gradient(90deg, #13100E 0%, rgba(19,16,14,0.68) 45%, rgba(19,16,14,0.22) 100%)',
                    }}
                  />
                </div>

                <div className="relative z-10 p-6 sm:p-9 lg:p-11 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center text-left">
                  {/* Left Editorial Headline + Champagne CTA */}
                  <div className="lg:col-span-4 space-y-4 lg:pr-4">
                    <span className="text-[10.5px] font-sans font-bold uppercase tracking-[0.22em] text-[#D8B994] block">
                      Standar Pelayanan Hamasa.Pict
                    </span>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white leading-tight">
                      {highlightsTitle}
                    </h2>
                    {highlightsSubtitle && (
                      <p className="text-xs sm:text-sm font-sans text-[#D6CBC0] leading-relaxed">
                        {highlightsSubtitle}
                      </p>
                    )}
                    <div className="pt-1 flex flex-wrap gap-2.5">
                      <motion.button
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onOpenBooking?.()}
                        className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#D8B994] hover:bg-[#E6CCA9] text-[#14110F] text-xs font-sans font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>Booking Sekarang</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </motion.button>
                      <button
                        type="button"
                        onClick={() => onSelectBranch(selectedBranch)}
                        className="min-h-[44px] px-4 py-2.5 rounded-full border border-[#E5C9A8]/25 hover:border-[#D8B994] text-[#F2E9E4] text-xs font-sans font-semibold transition-colors"
                      >
                        Lihat Paket
                      </button>
                    </div>
                  </div>

                  {/* Right Hairline-Divided Highlights Columns */}
                  <dl
                    className={`lg:col-span-8 grid grid-cols-1 ${
                      highlightItems.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
                    } gap-6 lg:gap-0 lg:divide-x divide-white/10`}
                  >
                    {highlightItems.map((item: { title?: string; description?: string }, idx: number) => (
                      <div key={`hl-${idx}`} className="lg:px-6 first:lg:pl-2 space-y-2">
                        <div className="inline-flex items-center gap-2 text-[#D8B994]">
                          <span className="text-[11px] font-sans font-bold tracking-[0.18em]">
                            0{idx + 1}
                          </span>
                          <span className="w-5 h-px bg-[#D8B994]/50" aria-hidden="true" />
                        </div>
                        <dt className="font-serif font-bold text-base text-white leading-snug">
                          {item.title}
                        </dt>
                        <dd className="text-xs sm:text-[13px] font-sans text-[#CFC3B8] leading-[1.62]">
                          {item.description}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </MotionReveal>
          );
        })()}

        {/* 5. Spatial Smoked-Bronze Glass Exhibition Deck (Rooms of Light — Promo, Berita & Tim) */}
        <MotionReveal as="section">
          <PromoSpecialSection
            selectedBranch={selectedBranch}
            onSelectPromo={(promo) => setSelectedPromoModal(promo)}
          />
        </MotionReveal>

        {/* 6. Kind Words — Client Testimonials */}
        <MotionReveal as="section">
          <ClientReviewCarousel />
        </MotionReveal>
      </div>

      {/* 7. Dark Instagram Photo Strip (Lenscraft Footer Prelude) */}
      <section aria-label="Galeri Instagram Hamasa.Pict" className="w-full bg-[#15120F] border-t border-[#D8B994]/18">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-6 flex flex-col lg:flex-row items-center gap-5">
          <a
            href="https://instagram.com/hamasa.pict"
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center lg:items-start text-center lg:text-left shrink-0 lg:w-52 group"
          >
            <span className="text-[10px] font-sans font-bold uppercase tracking-[0.22em] text-[#D8B994]">
              Ikuti Kami di Instagram
            </span>
            <span className="font-serif font-bold text-base text-white group-hover:text-[#D8B994] transition-colors mt-0.5 inline-flex items-center gap-1.5">
              <Instagram className="w-4 h-4 text-[#D8B994]" aria-hidden="true" />
              <span>@hamasa.pict</span>
            </span>
          </a>

          <div className="flex-1 grid grid-cols-4 sm:grid-cols-8 gap-2 w-full">
            {instagramStripPhotos.map((item: any, idx: number) => {
              const src = item.src || item.imageUrl || item.image;
              return (
                <a
                  key={`ig-${idx}`}
                  href="https://instagram.com/hamasa.pict"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative aspect-square rounded-xl overflow-hidden bg-[#221D19] border border-white/10"
                >
                  <img
                    src={src}
                    alt={item.caption || 'Instagram Hamasa.Pict'}
                    width={240}
                    height={240}
                    loading="lazy"
                    className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors flex items-center justify-center">
                    <Instagram className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Multi-Column Obsidian Editorial Footer (Lenscraft Style + Dynamic Dashboard Footer) */}
      <footer className="w-full bg-[#0D0B0A] text-[#E6DDD5] border-t border-white/[0.08]">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-12 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 text-left">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/images/hamasa-icon-192.png"
                alt="Hamasa.Pict"
                width={44}
                height={44}
                className="w-11 h-11 rounded-xl bg-[#FDFBF7] p-1 object-contain shrink-0"
              />
              <div>
                <span className="font-serif font-bold text-xl tracking-wide text-white block">
                  Hamasa.Pict
                </span>
                <span className="text-xs font-sans text-[#D8B994] block">
                  {(studioConfig as any)?.landingEditorial?.footerTagline || 'Studio Foto & Self-Studio, Malang Raya'}
                </span>
              </div>
            </div>
            <p className="text-xs font-sans text-[#AFA398] leading-relaxed max-w-sm">
              {(studioConfig as any)?.landingEditorial?.footerLocationLine || 'Studio 1 Junrejo (Kota Batu) & Studio 2 Dinoyo (Kota Malang)'}
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-[#E5C9A8]/18 text-xs">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${isOpen ? 'bg-[#A9BCA7]' : 'bg-rose-400'}`}
                aria-hidden="true"
              />
              <span className={isOpen ? 'text-[#A9BCA7] font-semibold' : 'text-rose-200 font-semibold'}>
                {isOpen ? 'Buka hari ini • 08:00 - 21:00 WIB' : 'Tutup • Buka 08:00 WIB'}
              </span>
            </div>
          </div>

          {/* Quick Links Column */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-[11px] font-sans font-bold uppercase tracking-[0.2em] text-[#D8B994]">
              Navigasi
            </h3>
            <ul className="space-y-2 text-xs font-sans text-[#CFC3B8]">
              <li>
                <button
                  type="button"
                  onClick={() => smoothScrollTo(0, { duration: 0.8 })}
                  className="hover:text-[#D8B994] transition-colors"
                >
                  Beranda
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectBranch(selectedBranch)}
                  className="hover:text-[#D8B994] transition-colors"
                >
                  Pricelist &amp; Katalog
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setIsAboutModalOpen(true)}
                  className="hover:text-[#D8B994] transition-colors"
                >
                  Tentang Hamasa.Pict
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => (onNavigateToLocation ? onNavigateToLocation() : setIsModalOpen(true))}
                  className="hover:text-[#D8B994] transition-colors"
                >
                  Lokasi Studio
                </button>
              </li>
            </ul>
          </div>

          {/* Services Column */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-[11px] font-sans font-bold uppercase tracking-[0.2em] text-[#D8B994]">
              Layanan Utama
            </h3>
            <ul className="space-y-2 text-xs font-sans text-[#CFC3B8]">
              {serviceItems.slice(0, 5).map((srv) => (
                <li key={`ft-${srv.key}`}>
                  <button
                    type="button"
                    onClick={() => srv.onPickStudio1()}
                    className="hover:text-[#D8B994] transition-colors text-left"
                  >
                    {srv.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Social Column */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-[11px] font-sans font-bold uppercase tracking-[0.2em] text-[#D8B994]">
              Reservasi &amp; Kontak
            </h3>
            <p className="text-xs font-sans text-[#AFA398] leading-relaxed">
              Buka setiap hari pukul 08:00 - 21:00 WIB. Konsultasi jadwal atau konsep sesi langsung via WhatsApp Admin.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={`https://wa.me/${studio1Branch.whatsappNumber || '6287777538164'}?text=Halo%20Admin%20Hamasa.Pict`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#D8B994] hover:bg-[#E6CCA9] text-[#14110F] font-sans font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Chat WhatsApp</span>
              </a>
              <a
                href="https://instagram.com/hamasa.pict"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-[#E5C9A8]/20 text-white font-sans font-semibold text-xs inline-flex items-center gap-1.5 transition-colors"
              >
                <Instagram className="w-3.5 h-3.5 text-[#D8B994]" aria-hidden="true" />
                <span>Instagram</span>
              </a>
              <a
                href="https://tiktok.com/@hamasa.pict"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-[#E5C9A8]/20 text-white font-sans font-semibold text-xs inline-flex items-center gap-1.5 transition-colors"
              >
                <svg className="w-3.5 h-3.5 fill-[#D8B994] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.47 6.27 6.27 0 0 0 1.83-4.47V8.9a8.18 8.18 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-.83-.33z" />
                </svg>
                <span>TikTok</span>
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.06]">
          <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-12 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-sans text-[#8E8277]">
            <span>© {new Date().getFullYear()} Hamasa.Pict. Seluruh hak cipta dilindungi.</span>
            <span>Photography • Self-Studio • Creative Visuals</span>
          </div>
        </div>
      </footer>

      {/* Pop-up Modal Pilihan Studio 1 & Studio 2 */}
      <BranchSelectorModal
        isOpen={isModalOpen}
        selectedBranch={selectedBranch}
        onSelectBranch={(branch) => {
          onSelectBranch(branch);
          setIsModalOpen(false);
        }}
        onClose={() => setIsModalOpen(false)}
        canDismiss={true}
      />

      {/* Pop-up Detail Promo (Gaya Aplikasi PLN Mobile) */}
      <PromoDetailModal
        promo={selectedPromoModal}
        onClose={() => setSelectedPromoModal(null)}
        onApplyPromo={(promoCode, packageId, targetBranch) => {
          setSelectedPromoModal(null);
          if (onOpenBooking) {
            onOpenBooking(promoCode, packageId, targetBranch);
          } else {
            onSelectBranch(targetBranch || selectedBranch);
          }
        }}
        selectedBranch={selectedBranch}
      />

      {/* Modal Sejarah Berdirinya Hamasa.Pict */}
      <AlvieroHistoryModal
        isOpen={isAboutModalOpen}
        onClose={() => setIsAboutModalOpen(false)}
        onExploreStudios={() => {
          setIsAboutModalOpen(false);
          onSelectBranch(selectedBranch);
        }}
      />

      {/* Modal Notifikasi Layanan Masih Dalam Tahap Pengembangan */}
      {devNoticeModal && devNoticeModal.isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 animate-modal-backdrop"
          onClick={() => setDevNoticeModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Informasi layanan ${devNoticeModal.serviceName}`}
            className="w-full max-w-md bg-[#FDFBF7] rounded-2xl border border-[#E8DDD6] shadow-2xl p-6 sm:p-7 text-center relative overflow-hidden animate-modal-panel"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setDevNoticeModal(null)}
              className="absolute top-3.5 right-3.5 w-11 h-11 rounded-full bg-white hover:bg-[#F2E9E4] text-stone-700 flex items-center justify-center transition-colors cursor-pointer border border-[#E8DDD6]"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold font-mono tracking-wider uppercase bg-[#FAF0E6] text-[#6B4E3B] border border-[#EAD5C3] mb-3">
              <span>Tahap Pengembangan</span>
            </div>

            {/* Heading */}
            <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#2A2A2A] tracking-tight leading-snug">
              {devNoticeModal.serviceName}
            </h3>
            <p className="text-xs font-serif font-semibold text-[#465B45] mt-1">
              Hamasa.Pict ({devNoticeModal.branchName})
            </p>

            {/* Message Card */}
            <div className="bg-white rounded-xl p-4 border border-[#EFE5DC] text-left text-xs font-century space-y-2 mt-4 text-[#3A3A3A] leading-relaxed shadow-2xs">
              <p>
                Mohon maaf, halaman katalog &amp; rincian paket untuk <strong>{devNoticeModal.serviceName}</strong> di <strong>{devNoticeModal.branchName}</strong> saat ini <strong>masih dalam tahap pengembangan</strong>.
              </p>
              <p className="text-stone-600">
                Untuk konsultasi konsep foto, penawaran harga khusus, dan reservasi jadwal pemotretan, silakan langsung menghubungi nomor WhatsApp resmi Studio kami di bawah ini:
              </p>
              <div className="pt-2 border-t border-[#F2E9E4] flex items-center gap-2 text-[11px] text-[#2A2A2A]">
                <MapPin className="w-3.5 h-3.5 text-[#465B45] shrink-0" aria-hidden="true" />
                <span className="truncate">{devNoticeModal.address}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 space-y-2.5">
              <a
                href={devNoticeModal.waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-2xl bg-[#25D366] hover:bg-[#20ba59] active:bg-[#1da850] text-white font-serif font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer active:scale-98"
              >
                <MessageCircle className="w-4 h-4 fill-white" />
                <span>Hubungi WA {devNoticeModal.branchName} ({devNoticeModal.phoneDisplay})</span>
              </a>

              <button
                type="button"
                onClick={() => setDevNoticeModal(null)}
                className="w-full py-2.5 px-4 rounded-xl bg-transparent hover:bg-stone-100 text-stone-600 font-serif font-semibold text-xs tracking-wider uppercase transition-colors cursor-pointer"
              >
                Kembali ke Beranda
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface BranchSelectorModalProps {
  isOpen: boolean;
  selectedBranch: StudioBranch;
  onSelectBranch: (branch: StudioBranch) => void;
  onClose?: () => void;
  canDismiss?: boolean;
}

export const BranchSelectorModal: React.FC<BranchSelectorModalProps> = ({
  isOpen,
  selectedBranch,
  onSelectBranch,
  onClose,
  canDismiss = true,
}) => {
  const studioConfig = useStudioConfig();
  const branches: any[] = (studioConfig?.branches && Array.isArray(studioConfig.branches)) ? studioConfig.branches : STUDIO_BRANCHES;
  useMobileBackButton(isOpen && canDismiss, () => onClose?.(), 'branch-selector');
  useEscapeKey(isOpen && canDismiss, () => onClose?.());

  const handleChoose = (branchId: StudioBranch) => {
    onSelectBranch(branchId);
    if (onClose) onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="branch-selector-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          data-lenis-prevent
          className="fixed inset-0 z-[72] bg-black/65 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => {
            if (canDismiss && onClose) onClose();
          }}
        >
          <motion.div
            key="branch-selector-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="branch-selector-modal-title"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ type: 'spring', bounce: 0.12, visualDuration: 0.28 }}
            className="bg-[#FDFBF7] max-w-xl w-full rounded-2xl border border-[#E5D9D1] shadow-2xl overflow-hidden flex flex-col my-auto relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5D9D1] bg-white">
              <div className="space-y-0.5 text-left">
                <h2 id="branch-selector-modal-title" className="font-serif text-lg font-bold text-[#2A2A2A]">
                  Pilih Lokasi Studio
                </h2>
                <p className="text-xs font-sans text-[#57534E]">
                  Tentukan lokasi Hamasa.Pict untuk melihat katalog paket dan jadwal tersedia.
                </p>
              </div>

              {canDismiss && onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup pilihan lokasi studio"
                  className="w-11 h-11 rounded-xl bg-[#FAF6F2] hover:bg-[#2A2A2A] text-[#3A3A3A] hover:text-white flex items-center justify-center transition-colors border border-[#E5D9D1] shrink-0 motion-press"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="p-4 sm:p-5 space-y-3 bg-[#FDFBF7] flex-1">
              {branches.map((branch: any) => {
                const isSelected = selectedBranch === branch.id;
                const cleanBranchName = (branch.name || '').replace(/\s*—\s*/g, ' ');

                return (
                  <div
                    key={branch.id}
                    className={`p-4 sm:p-5 rounded-xl border transition-colors text-left ${isSelected
                        ? 'bg-white border-[#465B45] ring-1 ring-[#465B45]'
                        : 'bg-white hover:bg-[#FAF6F2] border-[#E5D9D1] hover:border-[#2A2A2A]'
                      }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-serif font-bold text-base text-[#2A2A2A]">
                            {cleanBranchName}
                          </h3>
                          <span
                            className={`text-[11px] font-sans font-bold px-2.5 py-0.5 rounded-lg border ${isSelected
                                ? 'bg-[#2A2A2A] text-white border-[#2A2A2A]'
                                : 'bg-[#EDF3EC] text-[#465B45] border-[#C6D8C4]'
                              }`}
                          >
                            {branch.badge}
                          </span>
                        </div>

                        <p className="text-xs font-sans text-[#57534E] leading-relaxed">
                          {branch.address}
                        </p>

                        {(branch.mapsUrl || branch.reviewUrl) && (
                          <div className="flex items-center gap-4 pt-1 flex-wrap">
                            {branch.mapsUrl && (
                              <a
                                href={branch.mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-sans font-semibold text-[#465B45] hover:text-[#2A2A2A] underline underline-offset-2 transition-colors"
                              >
                                Google Maps
                              </a>
                            )}
                            {branch.reviewUrl && (
                              <a
                                href={branch.reviewUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-sans font-semibold text-[#6B4E3B] hover:text-[#2A2A2A] underline underline-offset-2 transition-colors"
                              >
                                Ulasan Klien
                              </a>
                            )}
                          </div>
                        )}
                      </div>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => handleChoose(branch.id)}
                        className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-sans font-bold shrink-0 transition-colors ${isSelected
                            ? 'bg-[#465B45] text-white'
                            : 'bg-[#2A2A2A] hover:bg-[#1E1E1E] text-white'
                          }`}
                      >
                        {isSelected ? 'Aktif' : 'Pilih'}
                      </motion.button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-5 py-3.5 bg-[#F2E9E4] border-t border-[#E5D9D1] text-center text-xs text-[#3A3A3A] font-medium">
              Pilih salah satu studio untuk menampilkan pricelist dan ketersediaan jadwal.
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
