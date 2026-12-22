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
}

export type BackdropHeroSliderProps = BackgroundHeroSliderProps;

/**
 * Hero Slider Banner Background Studio (Desain Tegas, Modern, Responsif Mobile & Desktop)
 */
export const BackgroundHeroSlider: React.FC<BackgroundHeroSliderProps> = ({ onViewPlans, onOpenAbout }) => {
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
    }, 4800);

    return () => clearInterval(interval);
  }, [isPaused, isHoverPaused, bannerSlides.length]);

  useGSAP(
    () => {
      const section = heroSectionRef.current;
      const parallax = parallaxRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.hero-stagger', {
          opacity: 0,
          y: 16,
          duration: 0.72,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      });

      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        if (!parallax) return;
        gsap.fromTo(
          parallax,
          { yPercent: -3.5, scale: 1.07 },
          {
            yPercent: 3.5,
            scale: 1.07,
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

  const currentItem = bannerSlides[safeIdx] || bannerSlides[0];

  return (
    <section
      ref={heroSectionRef}
      aria-label="Galeri latar studio Hamasa.Pict"
      className="relative w-full overflow-hidden select-none bg-[#FDFBF7] flex flex-col border-b border-[#E5D9D1]"
      onMouseEnter={() => setIsHoverPaused(true)}
      onMouseLeave={() => setIsHoverPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* 1. Mobile Brand Header (Hamasa.Pict Logo) */}
      <div className="w-full bg-[#FDFBF7] px-5 py-3.5 sm:px-8 flex lg:hidden flex-col items-center justify-center gap-1 border-b border-[#E5D9D1] z-30">
        <img
          src="/images/hamasa-logo-official.png"
          alt="Hamasa.Pict"
          width={180}
          height={79}
          className="h-9 sm:h-10 w-auto object-contain"
        />
      </div>

      {/* 2. Hero Image Banner with GSAP ScrollTrigger Parallax + Motion Crossfade */}
      <div className="w-full aspect-[16/10] sm:aspect-auto sm:h-80 md:h-[440px] lg:h-[500px] relative overflow-hidden bg-[#2A2A2A]">
        <div ref={parallaxRef} className="w-full h-full relative">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.img
              key={currentItem.id}
              src={currentItem.image}
              alt={currentItem.title}
              width={1440}
              height={900}
              fetchPriority="high"
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
              className="w-full h-full object-cover object-center absolute inset-0"
            />
          </AnimatePresence>
        </div>

        {/* Scrim for guaranteed AA contrast on bottom caption */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none" />

        {/* Bottom Left Background Title */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`caption-${currentItem.id}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
            className="absolute bottom-3.5 left-4 right-28 sm:bottom-5 sm:left-7 sm:right-auto z-20 text-left pointer-events-none"
          >
            <p className="text-[11px] sm:text-xs font-sans font-bold tracking-wide text-[#A9BCA7]">
              {currentItem.theme}
            </p>
            <p className="text-sm sm:text-base font-serif text-white font-bold mt-0.5 truncate">
              {currentItem.title}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Manual Arrow Controls (44x44px tap target) */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={handlePrev}
          aria-label="Slide background sebelumnya"
          className="absolute left-2.5 sm:left-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-xl bg-black/55 hover:bg-black/80 text-white flex items-center justify-center border border-white/25 transition-colors z-20"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2]" aria-hidden="true" />
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={handleNext}
          aria-label="Slide background berikutnya"
          className="absolute right-2.5 sm:right-5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-xl bg-black/55 hover:bg-black/80 text-white flex items-center justify-center border border-white/25 transition-colors z-20"
        >
          <ChevronRight className="w-5 h-5 stroke-[2]" aria-hidden="true" />
        </motion.button>

        {/* Bottom Right Counter & Pause Control */}
        {bannerSlides.length > 1 && (
          <div className="absolute bottom-3.5 right-3.5 sm:bottom-5 sm:right-7 z-20 flex items-center gap-2">
            <div className="flex items-center gap-1 bg-black/70 px-3 py-1.5 rounded-xl border border-white/20 text-xs font-sans font-bold text-white">
              <span className="text-[#A9BCA7]">{safeIdx + 1}</span>
              <span className="text-white/50">/</span>
              <span>{bannerSlides.length}</span>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Putar otomatis galeri hero' : 'Jeda galeri hero'}
              className="w-11 h-11 rounded-xl bg-black/70 hover:bg-black/90 text-white border border-white/20 flex items-center justify-center transition-colors"
            >
              {isPaused ? <Play className="w-4 h-4" aria-hidden="true" /> : <Pause className="w-4 h-4" aria-hidden="true" />}
            </motion.button>
          </div>
        )}
      </div>

      {/* 3. Hero Editorial Content */}
      <div className="w-full bg-[#FDFBF7] px-4 py-5 sm:px-6 sm:py-10 md:py-12">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-end md:justify-between gap-4 sm:gap-6 text-left">
          <div className="space-y-2 sm:space-y-3 max-w-2xl">
            <h1 className="hero-stagger font-serif font-bold text-[20px] sm:text-3xl lg:text-[42px] text-[#2A2A2A] leading-[1.24] sm:leading-[1.18]">
              {heroTitle}
            </h1>
            <p className="hero-stagger font-sans text-[12.5px] sm:text-base text-[#57534E] leading-[1.6]">
              {heroSubtitle}
            </p>
          </div>

          <div className="hero-stagger grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto shrink-0">
            {onViewPlans && (
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={onViewPlans}
                className="min-h-[44px] sm:min-h-[46px] px-3 sm:px-5 py-2.5 rounded-xl bg-[#2A2A2A] hover:bg-[#1E1E1E] text-white text-[11.5px] sm:text-sm font-sans font-bold tracking-normal sm:tracking-wide transition-colors text-center"
              >
                {heroPrimaryCta}
              </motion.button>
            )}
            {onOpenAbout && (
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={onOpenAbout}
                className="min-h-[44px] sm:min-h-[46px] px-3 sm:px-5 py-2.5 rounded-xl bg-[#F2E9E4] hover:bg-[#E5D9D1] text-[#2A2A2A] text-[11.5px] sm:text-sm font-sans font-bold tracking-normal sm:tracking-wide border border-[#DFCFC5] transition-colors text-center"
              >
                {heroSecondaryCta}
              </motion.button>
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

  const totalPages = Math.max(1, Math.ceil(filteredReviews.length / 2));

  const handleFilterChange = (filter: 'all' | 'cabang-1' | 'cabang-2') => {
    setActiveBranchFilter(filter);
    setCurrentReviewIdx(0);
  };

  useEffect(() => {
    if (isPaused || isHoverPaused || totalPages <= 1) return;

    const interval = setInterval(() => {
      setCurrentReviewIdx((prev) => (prev + 1) % totalPages);
    }, 5200);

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

  const visibleReviews = filteredReviews.slice(currentReviewIdx * 2, currentReviewIdx * 2 + 2);

  return (
    <div
      className="space-y-5 relative select-none"
      onMouseEnter={() => setIsHoverPaused(true)}
      onMouseLeave={() => setIsHoverPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Editorial Asymmetric Header: Left Title + Right Verified Rating Summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 text-left">
        <div className="space-y-1">
          <h2 className="font-serif text-[17.5px] sm:text-2xl font-bold text-[#2A2A2A]">
            Ulasan Klien Hamasa.Pict
          </h2>
          <p className="text-xs sm:text-sm font-sans text-[#57534E]">
            {reviewSummary.branch1ReviewUrl || reviewSummary.branch2ReviewUrl
              ? 'Klik kartu ulasan atau tautan studio di samping untuk membaca langsung di Google Maps.'
              : 'Testimoni asli dari klien yang telah berfoto di Studio 1 Junrejo dan Studio 2 Dinoyo.'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 shrink-0">
          {reviewSummary.branch1ReviewUrl ? (
            <a
              href={reviewSummary.branch1ReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] flex flex-col sm:flex-row sm:inline-flex items-center justify-center gap-1 sm:gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-[#FAF6F2] text-[#2A2A2A] border border-[#E5D9D1] hover:border-[#2A2A2A] text-xs font-sans transition-colors"
              title="Buka ulasan Google Maps Hamasa.Pict Studio 1 (Junrejo)"
            >
              <span className="font-bold text-[#2A2A2A] whitespace-nowrap">Studio 1</span>
              <span className="flex items-center gap-1 text-xs">
                <span className="font-bold text-[#2A2A2A]">{reviewSummary.branch1Rating}</span>
                <span className="text-amber-700 font-bold leading-none" aria-hidden="true">★</span>
                <span className="text-[#57534E] font-medium truncate">({reviewSummary.branch1ReviewCount})</span>
              </span>
            </a>
          ) : (
            <div className="min-h-[44px] flex flex-col sm:flex-row sm:inline-flex items-center justify-center gap-1 sm:gap-2 px-3.5 py-2 rounded-xl bg-white text-[#2A2A2A] border border-[#E5D9D1] text-xs font-sans">
              <span className="font-bold text-[#2A2A2A] whitespace-nowrap">Studio 1</span>
              <span className="flex items-center gap-1 text-xs">
                <span className="font-bold text-[#2A2A2A]">{reviewSummary.branch1Rating}</span>
                <span className="text-amber-700 font-bold leading-none" aria-hidden="true">★</span>
                <span className="text-[#57534E] font-medium truncate">({reviewSummary.branch1ReviewCount})</span>
              </span>
            </div>
          )}

          {reviewSummary.branch2ReviewUrl ? (
            <a
              href={reviewSummary.branch2ReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] flex flex-col sm:flex-row sm:inline-flex items-center justify-center gap-1 sm:gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-[#FAF6F2] text-[#2A2A2A] border border-[#E5D9D1] hover:border-[#2A2A2A] text-xs font-sans transition-colors"
              title="Buka ulasan Google Maps Hamasa.Pict Studio 2 (Dinoyo)"
            >
              <span className="font-bold text-[#2A2A2A] whitespace-nowrap">Studio 2</span>
              <span className="flex items-center gap-1 text-xs">
                <span className="font-bold text-[#2A2A2A]">{reviewSummary.branch2Rating}</span>
                <span className="text-amber-700 font-bold leading-none" aria-hidden="true">★</span>
                <span className="text-[#57534E] font-medium truncate">({reviewSummary.branch2ReviewCount})</span>
              </span>
            </a>
          ) : (
            <div className="min-h-[44px] flex flex-col sm:flex-row sm:inline-flex items-center justify-center gap-1 sm:gap-2 px-3.5 py-2 rounded-xl bg-white text-[#2A2A2A] border border-[#E5D9D1] text-xs font-sans">
              <span className="font-bold text-[#2A2A2A] whitespace-nowrap">Studio 2</span>
              <span className="flex items-center gap-1 text-xs">
                <span className="font-bold text-[#2A2A2A]">{reviewSummary.branch2Rating}</span>
                <span className="text-amber-700 font-bold leading-none" aria-hidden="true">★</span>
                <span className="text-[#57534E] font-medium truncate">({reviewSummary.branch2ReviewCount})</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Filter & Playback Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 flex-wrap">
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
                className={`relative z-0 min-h-[44px] px-4 py-2 rounded-xl text-xs font-sans font-bold transition-colors border ${isTabActive
                    ? 'text-white border-[#2A2A2A]'
                    : 'bg-white hover:bg-[#F2E9E4] text-[#3A3A3A] border-[#E5D9D1]'
                  }`}
              >
                {isTabActive && (
                  <motion.span
                    layoutId="reviews-branch-filter-pill"
                    transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.3 }}
                    className="absolute inset-0 rounded-xl bg-[#2A2A2A] -z-10"
                  />
                )}
                {tab.label}
              </motion.button>
            );
          })}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Putar otomatis ulasan' : 'Jeda ulasan otomatis'}
              className="w-11 h-11 rounded-xl bg-white hover:bg-[#F2E9E4] text-[#2A2A2A] border border-[#E5D9D1] flex items-center justify-center transition-colors motion-press"
            >
              {isPaused ? <Play className="w-4 h-4" aria-hidden="true" /> : <Pause className="w-4 h-4" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Ulasan sebelumnya"
              className="w-11 h-11 rounded-xl bg-white hover:bg-[#2A2A2A] text-[#2A2A2A] hover:text-white border border-[#E5D9D1] flex items-center justify-center transition-colors motion-press"
            >
              <ChevronLeft className="w-4 h-4 stroke-[2]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Ulasan berikutnya"
              className="w-11 h-11 rounded-xl bg-white hover:bg-[#2A2A2A] text-[#2A2A2A] hover:text-white border border-[#E5D9D1] flex items-center justify-center transition-colors motion-press"
            >
              <ChevronRight className="w-4 h-4 stroke-[2]" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Review Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

          const cardBody = (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2 flex-nowrap">
                <div className="min-w-0 flex-1">
                  <h3 className="font-serif font-bold text-[13.5px] sm:text-base text-[#2A2A2A] leading-tight truncate">
                    {review.name}
                  </h3>
                  {review.reviewerMeta && (
                    <p className="text-[11px] sm:text-xs font-sans text-[#57534E] mt-0.5 truncate">
                      {review.reviewerMeta} {review.date ? `(${review.date})` : ''}
                    </p>
                  )}
                </div>

                <span
                  className={`text-[10.5px] sm:text-[11px] font-sans font-bold px-2 py-0.5 rounded-lg border shrink-0 whitespace-nowrap ${review.branch === 'cabang-2'
                      ? 'bg-[#F4EBE2] text-[#6B4E3B] border-[#E0CFC0]'
                      : 'bg-[#EDF3EC] text-[#465B45] border-[#C6D8C4]'
                    }`}
                >
                  {studioBadgeText}
                </span>
              </div>

              <div className="text-amber-700 text-xs tracking-wide" aria-label={`${starCount} dari 5 bintang`}>
                {'★'.repeat(starCount) + '☆'.repeat(5 - starCount)}
              </div>

              <p className="text-[12px] sm:text-sm font-sans text-[#3A3A3A] leading-[1.58] line-clamp-4">
                {review.text}
              </p>
            </div>
          );

          if (!cardReviewUrl) {
            return (
              <article
                key={review.id}
                className="bg-white p-4 sm:p-6 rounded-2xl border border-[#E5D9D1] flex flex-col justify-between gap-2.5 text-left animate-fade-in"
              >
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
              className="bg-white p-4 sm:p-6 rounded-2xl border border-[#E5D9D1] hover:border-[#465B45] flex flex-col justify-between gap-2.5 text-left motion-card animate-fade-in"
              title={`Buka ulasan langsung di Google Maps (${studioBadgeText})`}
            >
              {cardBody}
            </a>
          );
        })}
      </div>

      {/* Pagination Counter */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-1">
          {Array.from({ length: totalPages }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentReviewIdx(idx)}
              aria-label={`Halaman ulasan ${idx + 1} dari ${totalPages}`}
              className={`h-2 rounded-full transition-[width,background-color] duration-200 ${currentReviewIdx === idx ? 'w-7 bg-[#2A2A2A]' : 'w-2.5 bg-[#D4C7BE] hover:bg-[#57534E]'
                }`}
            />
          ))}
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

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-left">
        <div className="space-y-1">
          <h2 className="font-serif text-[17.5px] sm:text-2xl font-bold text-[#2A2A2A]">
            Galeri Hasil Foto Studio
          </h2>
          <p className="text-xs sm:text-sm text-[#57534E] font-sans max-w-xl">
            Potret asli dan inspirasi gaya dari sesi pemotretan klien Hamasa.Pict. Klik foto untuk memperbesar.
          </p>
        </div>

        {showcaseSlides.length > 1 && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Putar otomatis galeri foto' : 'Jeda galeri foto'}
              className="w-11 h-11 rounded-xl bg-white hover:bg-[#F2E9E4] text-[#2A2A2A] border border-[#E5D9D1] flex items-center justify-center transition-colors motion-press"
            >
              {isPaused ? <Play className="w-4 h-4" aria-hidden="true" /> : <Pause className="w-4 h-4" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={handlePrevSlide}
              aria-label="Foto sebelumnya"
              className="w-11 h-11 rounded-xl bg-white hover:bg-[#2A2A2A] text-[#2A2A2A] hover:text-white border border-[#E5D9D1] flex items-center justify-center transition-colors motion-press"
            >
              <ChevronLeft className="w-4 h-4 stroke-[2]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNextSlide}
              aria-label="Foto berikutnya"
              className="w-11 h-11 rounded-xl bg-white hover:bg-[#2A2A2A] text-[#2A2A2A] hover:text-white border border-[#E5D9D1] flex items-center justify-center transition-colors motion-press"
            >
              <ChevronRight className="w-4 h-4 stroke-[2]" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Main Visual Stage */}
      <div className="max-w-6xl mx-auto">
        <div
          className="relative w-full aspect-[4/3] sm:aspect-auto sm:h-96 md:h-[460px] lg:h-[520px] bg-[#222222] rounded-2xl overflow-hidden border border-[#E5D9D1] group flex flex-col justify-between select-none cursor-pointer"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onClick={() => setIsPreviewOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsPreviewOpen(true);
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Buka pratinjau foto ukuran penuh"
        >
          <img
            key={currentSlideIdx}
            src={activeSlide.src || (activeSlide as any).imageUrl || (activeSlide as any).image}
            alt={(activeSlide.caption || (activeSlide as any).title || 'Hasil foto Hamasa.Pict').replace(/\s*—\s*/g, ': ')}
            width={1200}
            height={800}
            className="absolute inset-0 w-full h-full object-cover object-center motion-img-zoom animate-hero-slide"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/25 pointer-events-none" />

          {/* Top Bar Tag & Preview Hint */}
          <div className="absolute top-3 sm:top-4 inset-x-3 sm:inset-x-5 z-10 pointer-events-none flex items-center justify-between gap-2">
            <span className="inline-flex items-center text-[11px] font-sans font-bold text-[#2A2A2A] bg-[#FDFBF7] px-3 py-1 rounded-lg border border-[#E5D9D1] max-w-[65%] truncate">
              {activeSlide.tag || (activeSlide as any).badge || 'Portofolio Studio'}
            </span>

            <span className="inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap text-[11px] font-sans font-bold text-white bg-black/75 px-3 py-1 rounded-lg border border-white/20">
              <ZoomIn className="w-3.5 h-3.5 text-[#A9BCA7] shrink-0" aria-hidden="true" />
              <span>Perbesar</span>
            </span>
          </div>

          {/* Bottom Caption & Counter */}
          <div className="absolute bottom-3.5 sm:bottom-5 inset-x-3.5 sm:inset-x-5 z-10 pointer-events-none flex items-end justify-between gap-3">
            {(activeSlide.caption || (activeSlide as any).title) && (
              <p className="text-white font-serif font-bold text-sm sm:text-lg leading-snug line-clamp-2 max-w-xl text-left">
                {(activeSlide.caption || (activeSlide as any).title).replace(/\s*—\s*/g, ': ')}
              </p>
            )}
            <div className="shrink-0 bg-black/75 px-3 py-1 rounded-lg border border-white/20 text-white font-sans text-xs font-bold">
              <span className="text-[#A9BCA7]">{safeSlideIdx + 1}</span>
              <span className="text-white/50"> / </span>
              <span>{showcaseSlides.length}</span>
            </div>
          </div>
        </div>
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

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [activePromoIdx, setActivePromoIdx] = useState<number>(0);

  useEffect(() => {
    setActivePromoIdx(0);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  }, [branchFilter, selectedBranch]);

  if (allActivePromos.length === 0) {
    return null;
  }

  const scrollToIndex = (index: number) => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const cards = container.querySelectorAll<HTMLElement>('.promo-card-item');
    if (cards[index]) {
      cards[index].scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'start'
      });
      setActivePromoIdx(index);
    }
  };

  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const scrollLeft = container.scrollLeft;
    const itemWidth = container.querySelector<HTMLElement>('.promo-card-item')?.offsetWidth || 300;
    const newIdx = Math.round(scrollLeft / (itemWidth + 14));
    if (newIdx >= 0 && newIdx < displayPromos.length && newIdx !== activePromoIdx) {
      setActivePromoIdx(newIdx);
    }
  };

  const handleNext = () => {
    const nextIdx = (activePromoIdx + 1) % Math.max(1, displayPromos.length);
    scrollToIndex(nextIdx);
  };

  const handlePrev = () => {
    const len = Math.max(1, displayPromos.length);
    const prevIdx = (activePromoIdx - 1 + len) % len;
    scrollToIndex(prevIdx);
  };

  return (
    <div className="space-y-4 text-left">
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-serif font-bold text-xl sm:text-2xl text-[#2A2A2A]">
            {(studioConfig as any)?.promoSection?.title || 'Promo & Informasi Terbaru'}
          </h2>
          <p className="text-xs sm:text-sm text-[#57534E] font-sans">
            {(studioConfig as any)?.promoSection?.subtitle || 'Geser untuk melihat promo aktif, kabar terbaru, dan profil tim Hamasa.Pict.'}
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Promo sebelumnya"
            className="w-11 h-11 rounded-xl bg-white text-[#2A2A2A] hover:bg-[#2A2A2A] hover:text-white border border-[#E5D9D1] flex items-center justify-center transition-colors motion-press"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Promo selanjutnya"
            className="w-11 h-11 rounded-xl bg-white text-[#2A2A2A] hover:bg-[#2A2A2A] hover:text-white border border-[#E5D9D1] flex items-center justify-center transition-colors motion-press"
          >
            <ChevronRight className="w-4 h-4 stroke-[2]" aria-hidden="true" />
          </button>
        </div>
      </div>

      {hasBranchRestrictedPromo && (
        <div className="flex items-center gap-2 flex-wrap">
          {([
            { id: 'all', label: 'Semua Studio' },
            { id: 'cabang-1', label: 'Studio 1 (Junrejo)' },
            { id: 'cabang-2', label: 'Studio 2 (Dinoyo)' }
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setBranchFilter(tab.id)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-sans font-bold transition-colors border motion-press ${branchFilter === tab.id
                  ? 'bg-[#2A2A2A] text-white border-[#2A2A2A]'
                  : 'bg-white text-[#3A3A3A] border-[#E5D9D1] hover:bg-[#F2E9E4]'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <div className="relative -mx-3.5 sm:-mx-6 md:mx-0 px-3.5 sm:px-6 md:px-0">
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-5 pb-3 scroll-smooth no-scrollbar overscroll-x-contain"
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y' }}
        >
          {displayPromos.map((promo) => {
            const branchRestrictionLabel = getPromoBranchRestrictionLabel(promo);
            return (
              <button
                key={promo.id}
                type="button"
                onClick={() => onSelectPromo(promo)}
                className="promo-card-item w-[86%] sm:w-[340px] md:w-[380px] shrink-0 snap-start rounded-2xl bg-white border border-[#E5D9D1] hover:border-[#465B45] overflow-hidden flex flex-col justify-between text-left motion-card group"
              >
                <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-[#F2E9E4]">
                  <img
                    src={(promo.images && promo.images[0]) || promo.imageUrl}
                    alt={promo.title}
                    width={760}
                    height={384}
                    className="w-full h-full object-cover object-center motion-img-zoom"
                    loading="lazy"
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      if (tryGitHubRawImageFallback(target)) return;
                      if (!target.src.includes('selfphoto.jpg')) {
                        target.src = '/images/categories/selfphoto.jpg';
                      }
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/15" />

                  <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 bg-[#2A2A2A] text-[#A9BCA7] border border-[#A9BCA7]/40 px-2.5 py-1 rounded-lg text-[11px] font-sans font-bold shrink-0">
                      <Tag className="w-3 h-3 shrink-0" aria-hidden="true" />
                      {promo.badge}
                    </span>
                    {branchRestrictionLabel && (
                      <span className="inline-flex items-center gap-1 bg-white text-[#2A2A2A] border border-[#E5D9D1] px-2.5 py-1 rounded-lg text-[11px] font-sans font-bold truncate max-w-[55%]">
                        <MapPin className="w-3 h-3 text-[#465B45] shrink-0" aria-hidden="true" />
                        <span className="truncate">{branchRestrictionLabel.replace(/\s*\([^)]*\)/, '')}</span>
                      </span>
                    )}
                  </div>

                  {promo.images && promo.images.length > 1 && (
                    <div className="absolute bottom-2.5 right-3 z-10">
                      <span className="bg-black/80 text-white border border-white/20 px-2 py-0.5 rounded-lg text-[11px] font-sans font-bold flex items-center gap-1">
                        <Images className="w-3 h-3 text-[#A9BCA7]" aria-hidden="true" />
                        <span>{promo.images.length} Foto</span>
                      </span>
                    </div>
                  )}

                  <div className="absolute bottom-2.5 left-3 right-20">
                    <span className="text-white text-xs font-serif font-bold truncate block">
                      {promo.discountHighlight}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 sm:p-5 flex-1 flex flex-col justify-between space-y-2.5 sm:space-y-3 w-full">
                  <div className="space-y-1">
                    {(promo.period || (promo.category && promo.category.trim().toLowerCase() !== String(promo.badge || '').trim().toLowerCase())) && (
                      <div className="flex items-center justify-between flex-wrap gap-x-2 gap-y-1">
                        {promo.category && promo.category.trim().toLowerCase() !== String(promo.badge || '').trim().toLowerCase() && (
                          <span className="text-[11px] font-sans font-bold text-[#465B45] truncate">
                            {promo.category}
                          </span>
                        )}
                        {promo.period && (
                          <span className="text-[10.5px] sm:text-[11px] font-sans font-medium text-[#57534E] bg-[#FAF6F2] border border-[#E5D9D1] px-2 py-0.5 rounded-lg truncate max-w-full">
                            {promo.period}
                          </span>
                        )}
                      </div>
                    )}
                    <h3 className="font-serif font-bold text-[14.5px] sm:text-base text-[#2A2A2A] group-hover:text-[#465B45] transition-colors leading-snug">
                      {promo.title}
                    </h3>
                    <p className="text-[11.5px] sm:text-xs font-sans text-[#57534E] line-clamp-2 leading-[1.55]">
                      {promo.shortDesc}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#F2E9E4] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 bg-[#FAF6F2] text-[#2A2A2A] border border-[#E5D9D1] px-2.5 py-1 rounded-lg text-[11px] font-sans font-bold">
                      <span>{promo.kind === 'promo' ? 'Kode:' : promo.kind === 'berita' ? 'Info:' : 'Profil:'}</span>
                      <span className="text-[#465B45]">{promo.code}</span>
                    </div>
                    <span className="text-xs font-sans font-bold text-[#465B45] group-hover:text-[#2A2A2A] shrink-0">
                      Lihat detail
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-1 px-1">
          <span className="text-xs font-sans text-[#57534E] sm:hidden">
            Geser ke samping untuk melihat lainnya
          </span>

          <div className="flex items-center gap-2 mx-auto sm:mx-0">
            {displayPromos.map((_, dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                onClick={() => scrollToIndex(dotIdx)}
                aria-label={`Promo ${dotIdx + 1}`}
                className={`h-2 rounded-full transition-[width,background-color] duration-200 ${activePromoIdx === dotIdx
                    ? 'w-7 bg-[#465B45]'
                    : 'w-2.5 bg-[#D4C7BE] hover:bg-[#57534E]'
                  }`}
              />
            ))}
          </div>
        </div>
      </div>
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

  const toggleStudioFoto = () => {
    setIsStudioFotoExpanded((prev) => {
      const next = !prev;
      if (next) {
        localStorage.setItem('hamasapict_expanded_service', 'studio-foto');
        setIsSelfStudioExpanded(false);
      } else {
        localStorage.removeItem('hamasapict_expanded_service');
      }
      return next;
    });
  };

  const toggleSelfStudio = () => {
    setIsSelfStudioExpanded((prev) => {
      const next = !prev;
      if (next) {
        localStorage.setItem('hamasapict_expanded_service', 'selfstudio');
        setIsStudioFotoExpanded(false);
      } else {
        localStorage.removeItem('hamasapict_expanded_service');
      }
      return next;
    });
  };

  const toggleMua = () => {
    setIsMuaCardExpanded((previous) => !previous);
    setIsStudioFotoExpanded(false);
    setIsSelfStudioExpanded(false);
  };

  const toggleCetak = () => {
    setIsCetakCardExpanded((previous) => !previous);
    setIsStudioFotoExpanded(false);
    setIsSelfStudioExpanded(false);
  };

  const toggleEvent = () => {
    setIsEventCardExpanded((previous) => !previous);
    setIsStudioFotoExpanded(false);
    setIsSelfStudioExpanded(false);
  };

  const toggleWedding = () => {
    setIsWeddingCardExpanded((previous) => !previous);
    setIsStudioFotoExpanded(false);
    setIsSelfStudioExpanded(false);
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

  return (
    <div className="w-full max-w-[1440px] mx-auto my-0 sm:my-4 md:my-6 px-0 sm:px-4 md:px-8 lg:px-10">
      <div className="bg-[#FDFBF7] border-x-0 sm:border sm:border-[#E5D9D1] sm:rounded-2xl overflow-hidden flex flex-col relative w-full">
        {/* Top Hero Banner Slider */}
        <BackgroundHeroSlider
          onViewPlans={() => {
            const target = document.getElementById('section-services');
            if (target) {
              smoothScrollTo(target, { offset: -88, duration: 0.9 });
            } else {
              onSelectBranch(selectedBranch);
            }
          }}
          onOpenAbout={() => setIsAboutModalOpen(true)}
        />

        {/* Main Content Flow (Varied Rhythm, Action First) */}
        <div className="px-3 py-5 sm:p-6 md:p-8 lg:p-10 space-y-8 sm:space-y-14 bg-[#FDFBF7] flex-1">
          {/* 1. Primary Destination: Pilih Layanan & Lokasi Studio */}
          {isQuickServicesActive && (
            <MotionReveal as="section" className="scroll-mt-24">
              <div
                id="section-services"
                className="w-full bg-[#2A2A2A] text-white p-3.5 sm:p-7 md:p-8 rounded-2xl border border-[#3A3A3A] space-y-4 sm:space-y-6 text-left"
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 border-b border-white/10 pb-4 sm:pb-5">
                  <div className="space-y-1 max-w-2xl">
                    <h2 className="font-serif font-bold text-[17.5px] sm:text-2xl md:text-3xl text-white leading-snug">
                      {(quickServicesConfig?.title || 'Pilih Layanan & Studio').replace(/\s*—\s*/g, ': ')}
                    </h2>
                    <p className="text-[11.5px] sm:text-sm text-[#F2E9E4]/85 font-sans leading-relaxed">
                      {quickServicesConfig?.subtitle || 'Pilih kategori di bawah lalu tentukan Studio 1 (Junrejo) atau Studio 2 (Dinoyo) untuk membuka pricelist.'}
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-2 self-start md:self-auto px-2.5 py-1.5 rounded-xl bg-[#1E1E1E] border border-white/15 text-[11px] sm:text-xs font-sans font-semibold shrink-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${isOpen ? 'bg-[#A9BCA7]' : 'bg-rose-400'}`}
                      aria-hidden="true"
                    />
                    <span className={isOpen ? 'text-[#A9BCA7]' : 'text-rose-200'}>
                      {isOpen ? 'Buka 08:00 - 21:00 WIB' : 'Tutup (Buka 08:00 WIB)'}
                    </span>
                  </div>
                </div>

                {/* 6 Service Cards in Official Ivory & Champagne (WCAG AA Verified) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 items-start">
                  {serviceItems.map((item) => {
                    const IconComponent = item.icon;
                    return (
                      <div
                        key={item.key}
                        className={`flex w-full flex-col justify-between rounded-xl p-3.5 sm:p-4 ${item.surface} text-[#2A2A2A] border border-[#E5D9D1] transition-colors text-left`}
                      >
                        <div className="flex items-start gap-2.5 sm:gap-3">
                          <IconComponent className="w-4 h-4 sm:w-5 sm:h-5 stroke-[1.8] text-[#465B45] shrink-0 mt-0.5" aria-hidden="true" />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <h3 className="font-serif font-bold text-[13.5px] sm:text-base text-[#2A2A2A] leading-tight">
                                {item.title}
                              </h3>
                              <span className="text-[10px] sm:text-[11px] font-sans font-bold text-[#465B45] bg-white px-1.5 sm:px-2 py-0.5 rounded-md border border-[#E5D9D1] shrink-0 whitespace-nowrap">
                                {item.tag}
                              </span>
                            </div>
                            <p className="text-[11.5px] sm:text-xs font-sans text-[#57534E] leading-[1.55]">
                              {item.desc}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 sm:mt-3.5 sm:pt-3 border-t border-[#E5D9D1]">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.98 }}
                            onClick={item.toggle}
                            aria-expanded={item.expanded}
                            className={`w-full min-h-[44px] py-2 px-3 sm:px-3.5 rounded-xl border text-xs font-sans font-bold flex items-center justify-between transition-colors ${item.expanded
                                ? 'bg-[#2A2A2A] text-white border-[#2A2A2A]'
                                : 'bg-white hover:bg-[#FAF6F2] text-[#2A2A2A] border-[#D8C9BE] hover:border-[#2A2A2A]'
                              }`}
                          >
                            <span>{item.expanded ? 'Tutup Pilihan Studio' : 'Pilih Studio'}</span>
                            <ChevronDown
                              className={`w-4 h-4 transition-transform duration-200 ${item.expanded ? 'rotate-180 text-[#A9BCA7]' : 'text-[#57534E]'}`}
                              aria-hidden="true"
                            />
                          </motion.button>

                          <AnimatePresence initial={false}>
                            {item.expanded && (
                              <motion.div
                                key={`${item.key}-studios`}
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                                style={{ overflow: 'hidden' }}
                              >
                                <div className="pt-2.5 space-y-2">
                                  <motion.button
                                    type="button"
                                    whileTap={{ scale: 0.98 }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      item.onPickStudio1();
                                    }}
                                    className="w-full min-h-[48px] p-2.5 rounded-xl bg-white hover:bg-[#2A2A2A] text-[#2A2A2A] hover:text-white border border-[#E5D9D1] hover:border-[#2A2A2A] transition-colors flex items-center justify-between gap-2 group/s1 text-left"
                                  >
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[11px] font-sans font-bold bg-[#EDF3EC] text-[#2F422E] group-hover/s1:bg-[#A9BCA7] group-hover/s1:text-[#1E1E1E] px-2 py-0.5 rounded-md">
                                          Studio 1
                                        </span>
                                        <span className="font-serif font-bold text-xs">Junrejo</span>
                                      </div>
                                      <p className="text-[11px] text-[#57534E] group-hover/s1:text-[#F2E9E4]/85 truncate mt-0.5">
                                        {studio1Branch.address || 'Junrejo, Kota Batu'}
                                      </p>
                                    </div>
                                    <span className="text-xs font-sans font-bold text-[#465B45] group-hover/s1:text-[#A9BCA7] shrink-0">
                                      Buka
                                    </span>
                                  </motion.button>

                                  <motion.button
                                    type="button"
                                    whileTap={{ scale: 0.98 }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      item.onPickStudio2();
                                    }}
                                    className="w-full min-h-[48px] p-2.5 rounded-xl bg-white hover:bg-[#2A2A2A] text-[#2A2A2A] hover:text-white border border-[#E5D9D1] hover:border-[#2A2A2A] transition-colors flex items-center justify-between gap-2 group/s2 text-left"
                                  >
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[11px] font-sans font-bold bg-[#F4EBE2] text-[#6B4E3B] group-hover/s2:bg-[#A9BCA7] group-hover/s2:text-[#1E1E1E] px-2 py-0.5 rounded-md">
                                          Studio 2
                                        </span>
                                        <span className="font-serif font-bold text-xs">Dinoyo</span>
                                      </div>
                                      <p className="text-[11px] text-[#57534E] group-hover/s2:text-[#F2E9E4]/85 truncate mt-0.5">
                                        {studio2Branch.address || 'Dinoyo, Kota Malang'}
                                      </p>
                                    </div>
                                    <span className="text-xs font-sans font-bold text-[#465B45] group-hover/s2:text-[#A9BCA7] shrink-0">
                                      Buka
                                    </span>
                                  </motion.button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </MotionReveal>
          )}

          {/* 2. Galeri Hasil Foto Studio */}
          <MotionReveal as="section" className="pt-1">
            <StudioTourAndEducationShowcase
              selectedBranch={selectedBranch}
              onSelectBranch={onSelectBranch}
              onSelectCategory={onSelectCategory}
            />
          </MotionReveal>

          {/* 3. Promo & Informasi Terbaru */}
          <MotionReveal as="section" className="pt-5 sm:pt-6 border-t border-[#E5D9D1]">
            <PromoSpecialSection
              selectedBranch={selectedBranch}
              onSelectPromo={(promo) => setSelectedPromoModal(promo)}
            />
          </MotionReveal>

          {/* 4. Asymmetric Editorial Studio Highlights (Dynamic from Dashboard Admin) */}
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

            return (
              <MotionReveal as="section" className="pt-5 sm:pt-8 border-t border-[#E5D9D1]">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-10 items-start text-left">
                  <div className="lg:col-span-4 space-y-1.5 sm:space-y-2.5">
                    <h2 className="font-serif text-[17.5px] sm:text-2xl font-bold text-[#2A2A2A] leading-snug">
                      {highlightsTitle}
                    </h2>
                    {highlightsSubtitle && (
                      <p className="text-[12.5px] sm:text-sm font-sans text-[#57534E] leading-[1.58]">
                        {highlightsSubtitle}
                      </p>
                    )}
                  </div>

                  <dl className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 sm:gap-y-6">
                    {highlightItems.map((item: { title?: string; description?: string }, idx: number) => (
                      <div key={`hl-${idx}`} className="border-t border-[#E5D9D1] pt-2.5 sm:pt-3.5 space-y-1">
                        <dt className="font-serif font-bold text-[14px] sm:text-base text-[#2A2A2A]">
                          {item.title}
                        </dt>
                        <dd className="text-[12px] sm:text-sm font-sans text-[#57534E] leading-[1.58]">
                          {item.description}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </MotionReveal>
            );
          })()}

          {/* 5. Ulasan Klien di Google Maps */}
          <MotionReveal as="section" className="pt-5 sm:pt-8 border-t border-[#E5D9D1]">
            <ClientReviewCarousel />
          </MotionReveal>
        </div>

        {/* EDITORIAL DARK FOOTER */}
        <footer className="w-full bg-[#222222] text-[#F2E9E4] border-t border-[#3A3A3A]">
          <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-12 py-8 sm:py-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3.5 text-left">
              <img
                src="/images/hamasa-icon-192.png"
                alt="Hamasa.Pict"
                width={44}
                height={44}
                className="w-11 h-11 rounded-xl bg-[#FDFBF7] p-1 object-contain shrink-0"
              />
              <div>
                <span className="font-serif font-bold text-lg sm:text-xl tracking-wide text-white block">
                  Hamasa.Pict
                </span>
                <span className="text-xs font-sans text-[#A9BCA7] block">
                  {(studioConfig as any)?.landingEditorial?.footerTagline || 'Studio Foto & Self-Studio, Malang Raya'}
                </span>
              </div>
            </div>

            <div className="text-center md:text-right font-sans text-xs text-[#F2E9E4]/85 space-y-1">
              <p className="font-semibold text-white">
                {(studioConfig as any)?.landingEditorial?.footerLocationLine || 'Studio 1 Junrejo (Kota Batu) & Studio 2 Dinoyo (Kota Malang)'}
              </p>
              <p className="text-[#F2E9E4]/75">
                Buka setiap hari pukul 08:00 - 21:00 WIB
              </p>
            </div>
          </div>

          <div className="border-t border-white/10 max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-12 py-4 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#F2E9E4]/80">
            <div>
              <span>© {new Date().getFullYear()} Hamasa.Pict. Seluruh hak cipta dilindungi.</span>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1A1A1A] border border-white/10">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${isOpen ? 'bg-[#A9BCA7]' : 'bg-rose-400'}`}
                aria-hidden="true"
              />
              <span className={isOpen ? 'text-[#A9BCA7] font-semibold' : 'text-rose-200 font-semibold'}>
                {isOpen ? 'Studio buka hari ini (08:00 - 21:00 WIB)' : 'Studio tutup (buka 08:00 WIB)'}
              </span>
            </div>

            <div className="flex items-center gap-5 font-sans text-xs text-[#F2E9E4] flex-wrap justify-center">
              <a
                href="https://instagram.com/hamasa.pict"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center gap-1.5 hover:text-[#A9BCA7] transition-colors"
              >
                <Instagram className="w-4 h-4 text-[#A9BCA7] shrink-0" aria-hidden="true" />
                <span>Instagram</span>
              </a>
              <a
                href="https://tiktok.com/@hamasa.pict"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center gap-1.5 hover:text-[#A9BCA7] transition-colors"
              >
                <svg className="w-4 h-4 fill-[#A9BCA7] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.47 6.27 6.27 0 0 0 1.83-4.47V8.9a8.18 8.18 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-.83-.33z" />
                </svg>
                <span>TikTok</span>
              </a>
              <a
                href="https://wa.me/6287777538164?text=Halo%20Admin%20Hamasa.Pict"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center gap-1.5 hover:text-[#A9BCA7] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#A9BCA7] shrink-0" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  if (onNavigateToLocation) {
                    onNavigateToLocation();
                  } else {
                    setIsModalOpen(true);
                  }
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 hover:text-[#A9BCA7] transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#A9BCA7] shrink-0" aria-hidden="true" />
                <span>Lokasi Studio</span>
              </button>
            </div>
          </div>
        </footer>
      </div>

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
