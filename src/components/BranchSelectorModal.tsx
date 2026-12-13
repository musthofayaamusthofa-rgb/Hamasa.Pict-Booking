import studioConfig from '../data/studioConfig.json';
import { useStudioConfig, getActiveReviews, getGoogleReviewSummary, isPromoApplicableToBranch, getPromoBranchRestrictionLabel, getPromoDateRangeLabel } from '../utils/studioConfigManager';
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
  Users
} from 'lucide-react';
import { AlvieroHistoryModal } from './AlvieroHistoryModal';
import { useMobileBackButton } from '../hooks/useMobileBackButton';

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
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const bannerSlides = useMemo(() => {
    const customSlides = ((studioConfig as any)?.heroBannerSlides as any[]);
    if (Array.isArray(customSlides) && customSlides.length > 0) {
      const activeOnly = customSlides.filter(s => s.active !== false);
      if (activeOnly.length > 0) return activeOnly;
    }
    return BACKGROUND_BANNER_IMAGES;
  }, [studioConfig]);

  const safeIdx = Math.min(currentIdx, Math.max(0, bannerSlides.length - 1));

  // Auto-scroll bergulir otomatis setiap 4.2 detik
  useEffect(() => {
    if (isPaused || bannerSlides.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % bannerSlides.length);
    }, 4200);

    return () => clearInterval(interval);
  }, [isPaused, bannerSlides.length]);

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

  const currentItem = bannerSlides[safeIdx] || bannerSlides[0];

  return (
    <div
      className="relative w-full overflow-hidden select-none bg-[#FDFBF7] group flex flex-col border-b border-[#E8DDD6]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* 1. Top Minimalist Navbar (Tegas & Mewah - Hanya Tampil di Mobile) */}
      <div className="w-full bg-[#FDFBF7] px-5 py-3.5 sm:px-8 flex lg:hidden flex-col items-center justify-center gap-1 border-b border-[#E8DDD6] z-30">
        <img
          src="/images/alviero-logo-official.png"
          alt="Alviero Studio"
          className="h-8 sm:h-9 w-auto object-contain"
        />
        <p className="font-serif italic text-[10.5px] sm:text-[11px] text-[#6E856C] tracking-wide">
          Perfecting Happiness in Every Moment
        </p>
      </div>

      {/* 2. Full Image Banner Container */}
      <div className="w-full aspect-[16/10] sm:aspect-auto sm:h-72 md:h-[420px] lg:h-[480px] relative overflow-hidden bg-[#2A2A2A]">
        {/* Slide Photo with Smooth Transition */}
        <img
          key={currentItem.id}
          src={currentItem.image}
          alt={currentItem.title}
          className="w-full h-full object-cover object-center transition-all duration-700 animate-in fade-in"
        />

        {/* Subtle Bottom Gradient for Caption & Controls Only */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent pointer-events-none" />

        {/* Bottom Left Background Theme Label */}
        <div className="absolute bottom-3 left-3.5 right-20 sm:bottom-4 sm:left-6 sm:right-auto z-20 text-left pointer-events-none">
          <span className="inline-block text-[8.5px] sm:text-[10px] font-mono font-bold tracking-widest text-[#A9BCA7] uppercase bg-black/65 px-2.5 py-0.5 rounded-full border border-[#A9BCA7]/40 backdrop-blur-xs">
            {currentItem.theme}
          </span>
          <p className="text-xs sm:text-sm font-serif text-white font-bold drop-shadow-md mt-1 truncate">
            {currentItem.title}
          </p>
        </div>

        {/* Manual Arrow Controls */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous Slide"
          className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/40 hover:bg-black/80 text-white backdrop-blur-xs flex items-center justify-center border border-white/25 cursor-pointer transition-all z-20 active:scale-90"
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2]" />
        </button>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Next Slide"
          className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/40 hover:bg-black/80 text-white backdrop-blur-xs flex items-center justify-center border border-white/25 cursor-pointer transition-all z-20 active:scale-90"
        >
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2]" />
        </button>

        {/* Mobile Compact Counter Pill (Anti Penuh & Anti Nabrak Judul) */}
        {bannerSlides.length > 1 && (
          <div className="sm:hidden absolute bottom-3 right-3.5 z-20 flex items-center gap-1 bg-black/60 backdrop-blur-xs px-2.5 py-1 rounded-full border border-white/20 text-[10px] font-mono font-bold text-white/90">
            <span className="text-[#A9BCA7]">{safeIdx + 1}</span>
            <span className="text-white/40">/</span>
            <span>{bannerSlides.length}</span>
          </div>
        )}

        {/* Desktop Minimalist Bar Pagination */}
        <div className="hidden sm:flex absolute bottom-4 right-6 items-center gap-1.5 z-20 bg-black/55 backdrop-blur-xs px-3 py-1.5 rounded-full border border-white/15">
          {bannerSlides.length <= 10 ? (
            bannerSlides.map((slide: any, idx: number) => {
              const isActive = safeIdx === idx;
              return (
                <button
                  key={slide.id}
                  onClick={() => setCurrentIdx(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`transition-all rounded-full cursor-pointer ${isActive
                    ? 'w-6 h-1 bg-[#A9BCA7]'
                    : 'w-2 h-1 bg-white/40 hover:bg-white'
                    }`}
                />
              );
            })
          ) : (
            <span className="text-[11px] font-mono font-bold text-white/90">
              <span className="text-[#A9BCA7]">{safeIdx + 1}</span> / {bannerSlides.length}
            </span>
          )}
        </div>
      </div>

      {/* 3. Hero Content Container */}
      <div className="w-full bg-[#FDFBF7] px-5 py-8 sm:py-10 md:py-12 text-center flex flex-col items-center justify-center space-y-3 sm:space-y-3.5 border-t border-[#E8DDD6]">
        <span className="text-[9.5px] sm:text-[11px] font-mono font-bold tracking-[0.22em] text-[#6E856C] uppercase bg-[#F2E9E4] px-3.5 py-1 rounded-full border border-[#E8DDD6]">
          ALVIERO STUDIO FOTO
        </span>

        <h2 className="font-serif font-black text-[20px] sm:text-2xl md:text-3xl lg:text-4xl text-[#3A3A3A] leading-[1.32] sm:leading-tight tracking-wide uppercase max-w-2xl px-1">
          Studio Foto Modern dengan Fasilitas Lengkap
        </h2>

        <p className="font-serif font-semibold text-[10.5px] sm:text-sm md:text-base text-[#6E856C] tracking-[0.1em] sm:tracking-[0.16em] uppercase leading-snug">
          Kenyamanan Maksimal • Kualitas Visual Premium
        </p>

        <p className="font-sans text-xs sm:text-sm md:text-base text-[#666666] max-w-xl mx-auto leading-relaxed px-1">
          Studio foto &amp; self-studio modern di Malang dengan tema background estetik, pencahayaan profesional, dan fasilitas lengkap.
        </p>

        {/* Tombol Tentang Alviero & Sejarah Berdirinya Studio */}
        {onOpenAbout && (
          <div className="pt-2.5 sm:pt-3">
            <button
              type="button"
              onClick={onOpenAbout}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#3A3A3A] hover:bg-[#2A2A2A] text-white text-xs sm:text-sm font-serif font-bold tracking-wider uppercase transition-all duration-300 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 cursor-pointer border border-[#3A3A3A] group"
              aria-label="Buka Sejarah Berdirinya Alviero Studio Foto"
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#A9BCA7] group-hover:rotate-12 transition-transform" />
              <span>Tentang Alviero</span>
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#A9BCA7]" />
            </button>
          </div>
        )}
      </div>

    </div>
  );
};

export const BackdropHeroSlider = BackgroundHeroSlider;

/**
 * Data Ulasan & Testimonial Klien Alviero Studio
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

export const GOOGLE_MAPS_STUDIO_1_URL =
  'https://www.google.com/maps/place/Alviero+Studio+Foto/@-7.8935471,112.5930502,17z/data=!4m18!1m9!3m8!1s0x2e788121b3705f25:0xed1add8fb06fdc8!2sAlviero+Studio+Foto!8m2!3d-7.8935471!4d112.5956251!9m1!1b1!16s%2Fg%2F11q9m93g86!3m7!1s0x2e788121b3705f25:0xed1add8fb06fdc8!8m2!3d-7.8935471!4d112.5956251!9m1!1b1!16s%2Fg%2F11q9m93g86?entry=ttu';

export const GOOGLE_MAPS_STUDIO_2_URL =
  'https://www.google.com/maps/place/Alviero+Studio+Foto+2/@-7.9465117,112.6053447,17z/data=!3m1!4b1!4m6!3m5!1s0x2e78830048878fc5:0x90e97fc84d555935!8m2!3d-7.946517!4d112.6079196!16s%2Fg%2F11yqbx4j72?entry=ttu&g_ep=EgoyMDI2MDkyMy4wIKXMDSoASAFQAw%3D%3D';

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
    text: 'Alviero Studio 2 di Dinoyo tempatnya super nyaman dan strategis di Ruko Gajayana! Konsep self photo studionya asik banget, lightingnya clean & estetik, properti lengkap. Puas banget foto bareng teman kampus!',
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
    text: 'Pelayanan di Alviero Studio 2 Dinoyo mantap pol! Fotografernya komunikatif dan pro ngarahin gaya buat yang kaku di depan kamera. Hasil file dan cetakan fotonya tajam, tempatnya sejuk ber-AC.',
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
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const filteredReviews = useMemo(() => {
    if (activeBranchFilter === 'all') return allReviews;
    return allReviews.filter((r) => r.branch === activeBranchFilter);
  }, [activeBranchFilter, allReviews]);

  const totalPages = Math.max(1, Math.ceil(filteredReviews.length / 2));

  // Reset page index jika filter berganti
  const handleFilterChange = (filter: 'all' | 'cabang-1' | 'cabang-2') => {
    setActiveBranchFilter(filter);
    setCurrentReviewIdx(0);
  };

  // Auto-scroll bergulir otomatis setiap 4.5 detik
  useEffect(() => {
    if (isPaused || totalPages <= 1) return;

    const interval = setInterval(() => {
      setCurrentReviewIdx((prev) => (prev + 1) % totalPages);
    }, 4500);

    return () => clearInterval(interval);
  }, [isPaused, totalPages]);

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
      className="space-y-4 relative select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="text-center space-y-1.5">
        <h3 className="font-serif text-xs sm:text-sm font-bold tracking-[0.2em] text-[#3A3A3A] uppercase">
          WHAT OUR CLIENTS SAY
        </h3>
        <p className="text-[11px] font-sans text-[#666666]">
          Ulasan jujur &amp; kepuasan dari klien Alviero Studio
        </p>

        {/* Akses Langsung Ulasan Google Maps Resmi Kedua Cabang (Studio 1 & Studio 2) */}
        <div className="pt-2 grid grid-cols-2 sm:flex sm:items-center sm:justify-center gap-2 sm:gap-3">
          {/* Studio 1 (Junrejo) Google Review Link */}
          <a
            href={reviewSummary.branch1ReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col sm:flex-row sm:inline-flex items-center justify-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 sm:py-1.5 rounded-2xl sm:rounded-full bg-white hover:bg-[#FAF7F2] text-[#3A3A3A] border border-[#E8DDD6] hover:border-[#3A3A3A] shadow-2xs hover:shadow-sm text-[11px] sm:text-xs font-sans transition-all group cursor-pointer"
            title={`Buka ulasan resmi Alviero Studio 1 (Junrejo) di Google Maps (${reviewSummary.branch1Rating} Rating & ${reviewSummary.branch1ReviewCount})`}
          >
            <div className="flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span className="font-bold text-[#3A3A3A] whitespace-nowrap">Studio 1</span>
              <ArrowUpRight className="w-3 h-3 text-[#6E856C] shrink-0 sm:hidden" />
            </div>
            <div className="flex items-center gap-1 text-[10.5px] sm:text-xs">
              <span className="font-bold text-[#3A3A3A]">{reviewSummary.branch1Rating}</span>
              <span className="text-amber-500 font-bold leading-none">★</span>
              <span className="text-stone-300">•</span>
              <span className="font-semibold text-stone-600 truncate">{reviewSummary.branch1ReviewCount}</span>
              <ArrowUpRight className="hidden sm:inline w-3.5 h-3.5 text-[#6E856C] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
            </div>
          </a>

          {/* Studio 2 (Dinoyo) Google Review Link */}
          <a
            href={reviewSummary.branch2ReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col sm:flex-row sm:inline-flex items-center justify-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 sm:py-1.5 rounded-2xl sm:rounded-full bg-white hover:bg-[#FAF7F2] text-[#3A3A3A] border border-[#E8DDD6] hover:border-[#3A3A3A] shadow-2xs hover:shadow-sm text-[11px] sm:text-xs font-sans transition-all group cursor-pointer"
            title={`Buka ulasan resmi Alviero Studio 2 (Dinoyo) di Google Maps (${reviewSummary.branch2Rating} Rating & ${reviewSummary.branch2ReviewCount})`}
          >
            <div className="flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span className="font-bold text-[#3A3A3A] whitespace-nowrap">Studio 2</span>
              <ArrowUpRight className="w-3 h-3 text-[#6E856C] shrink-0 sm:hidden" />
            </div>
            <div className="flex items-center gap-1 text-[10.5px] sm:text-xs">
              <span className="font-bold text-[#3A3A3A]">{reviewSummary.branch2Rating}</span>
              <span className="text-amber-500 font-bold leading-none">★</span>
              <span className="text-stone-300">•</span>
              <span className="font-semibold text-stone-600 truncate">{reviewSummary.branch2ReviewCount}</span>
              <ArrowUpRight className="hidden sm:inline w-3.5 h-3.5 text-[#6E856C] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
            </div>
          </a>
        </div>

        {/* Filter Tab Studio (Semua / Studio 1 / Studio 2) */}
        <div className="pt-1.5 flex items-center justify-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => handleFilterChange('all')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-sans transition-all cursor-pointer border ${activeBranchFilter === 'all'
                ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] font-semibold shadow-xs'
                : 'bg-white hover:bg-[#FAF7F2] text-[#666666] border-[#E8DDD6]'
              }`}
          >
            Semua ({allReviews.length})
          </button>
          <button
            type="button"
            onClick={() => handleFilterChange('cabang-1')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-sans transition-all cursor-pointer border ${activeBranchFilter === 'cabang-1'
                ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] font-semibold shadow-xs'
                : 'bg-white hover:bg-[#FAF7F2] text-[#666666] border-[#E8DDD6]'
              }`}
          >
            Studio 1
          </button>
          <button
            type="button"
            onClick={() => handleFilterChange('cabang-2')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-sans transition-all cursor-pointer border ${activeBranchFilter === 'cabang-2'
                ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] font-semibold shadow-xs'
                : 'bg-white hover:bg-[#FAF7F2] text-[#666666] border-[#E8DDD6]'
              }`}
          >
            Studio 2
          </button>
        </div>
      </div>

      {/* Container Slider dengan Tombol Panah Kiri & Kanan */}
      <div className="relative px-0 md:px-6">
        {/* Tombol Panah Kiri (<) — Khusus Desktop agar tidak menimpa kartu di mobile */}
        {totalPages > 1 && (
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous Reviews"
            className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white text-[#3A3A3A] hover:bg-[#3A3A3A] hover:text-white shadow-md border border-[#E8DDD6] items-center justify-center cursor-pointer z-10 transition-colors"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2]" />
          </button>
        )}

        {/* Tombol Panah Kanan (>) — Khusus Desktop */}
        {totalPages > 1 && (
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next Reviews"
            className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white text-[#3A3A3A] hover:bg-[#3A3A3A] hover:text-white shadow-md border border-[#E8DDD6] items-center justify-center cursor-pointer z-10 transition-colors"
          >
            <ChevronRight className="w-4 h-4 stroke-[2]" />
          </button>
        )}

        {/* Review Cards (Full-width rapi di Mobile, Grid 2 Kolom di Desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 px-0 md:px-4">
          {visibleReviews.map((review) => {
            const cardReviewUrl = review.reviewUrl ||
              (review.branch === 'cabang-2'
                ? (reviewSummary.branch2ReviewUrl || GOOGLE_MAPS_STUDIO_2_URL)
                : (reviewSummary.branch1ReviewUrl || GOOGLE_MAPS_STUDIO_1_URL));
            const starCount = Math.max(1, Math.min(5, Math.round(Number(review.stars) || 5)));
            const studioBadgeText = review.studioBadge || (review.branch === 'cabang-2' ? 'Studio 2 (Dinoyo)' : 'Studio 1 (Junrejo)');
            return (
              <a
                key={review.id}
                href={cardReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="relative bg-white p-4 sm:p-5 rounded-2xl border border-[#E8DDD6] hover:border-[#3A3A3A] shadow-sm hover:shadow-md animate-in fade-in duration-300 flex flex-col justify-between group/card transition-all cursor-pointer text-left block"
                title={`Klik untuk membuka ulasan langsung di Google Maps (${studioBadgeText})`}
              >
                {/* Watermark Tanda Kutip (Quote) */}
                <div className="absolute top-1.5 left-3 sm:left-4 text-2xl sm:text-3xl font-serif text-[#DFCFC5] select-none leading-none opacity-40">
                  “
                </div>

                {/* Konten Review */}
                <div className="space-y-1 text-left">
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="font-serif font-bold text-xs sm:text-sm text-[#3A3A3A] group-hover/card:text-black uppercase tracking-wider leading-tight">
                          {review.name}
                        </h4>
                        <span className={`text-[8.5px] font-sans font-bold px-2 py-0.5 rounded-full border ${review.branch === 'cabang-2'
                            ? 'bg-[#F4EBE2] text-[#8C6D58] border-[#E5D7CA]'
                            : 'bg-[#EBF2EA] text-[#6E856C] border-[#D5E5D3]'
                          }`}>
                          {studioBadgeText}
                        </span>
                      </div>
                      {review.reviewerMeta && (
                        <span className="text-[9.5px] font-sans text-stone-500 mt-0.5">
                          {review.reviewerMeta} {review.date && `• ${review.date}`}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[9px] font-sans font-semibold text-[#6E856C] bg-[#F2F7F2] px-2 py-0.5 rounded-full border border-[#D5E5D3] shrink-0">
                      <span>Google Maps</span>
                      <ArrowUpRight className="w-2.5 h-2.5 text-[#6E856C] group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5 transition-transform" />
                    </span>
                  </div>

                  {/* Bintang Rating (Dynamic Stars) */}
                  <div className="flex items-center gap-0.5 text-amber-500 text-xs leading-none pt-0.5">
                    {'★'.repeat(starCount) + '☆'.repeat(5 - starCount)}
                  </div>

                  <div className="h-px bg-[#F2E9E4] my-1" />

                  {/* Teks Testimonial */}
                  <p className="text-[10.5px] sm:text-[11px] font-sans text-[#5A5A5A] group-hover/card:text-[#333333] leading-relaxed line-clamp-4">
                    {review.text}
                  </p>
                </div>
              </a>
            );
          })}
        </div>

        {/* Bar Indikator Pagination + Navigasi Mobile Rapi */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-3">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Ulasan Sebelumnya"
              className="md:hidden w-8 h-8 rounded-full bg-white text-[#3A3A3A] active:bg-[#3A3A3A] active:text-white border border-[#E8DDD6] flex items-center justify-center shadow-2xs cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentReviewIdx(idx)}
                  aria-label={`Review page ${idx + 1}`}
                  className={`transition-all rounded-full cursor-pointer ${currentReviewIdx === idx
                      ? 'w-6 h-1.5 bg-[#3A3A3A]'
                      : 'w-2 h-1.5 bg-stone-300 hover:bg-stone-500'
                    }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Ulasan Berikutnya"
              className="md:hidden w-8 h-8 rounded-full bg-white text-[#3A3A3A] active:bg-[#3A3A3A] active:text-white border border-[#E8DDD6] flex items-center justify-center shadow-2xs cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Data Galeri Background & Hasil Foto Studio Alviero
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
    name: 'STUDIO 1 — JUNREJO',
    badge: 'STUDIO UTAMA & WISUDA',
    branchId: 'cabang-1',
    images: [
      {
        src: '/images/backdrops/backdrop-5.jpg',
        caption: 'European Royal Fireplace & Frame — Set Mewah Formal',
        tag: 'ROYAL FIREPLACE'
      },
      {
        src: '/images/backdrops/backdrop-1.jpg',
        caption: 'Mint Modern Aesthetic Sofa Theme — Wisuda & Keluarga',
        tag: 'MINT AESTHETIC'
      },
      {
        src: '/images/backdrops/backdrop-4.jpg',
        caption: 'Charcoal Deep Classic Sofa — Elegan & Timeless',
        tag: 'TIMELESS CLASSIC'
      },
      {
        src: '/images/backdrops/backdrop-6.jpg',
        caption: 'Warm Beige Classic Armchair — Cozy Editorial Tone',
        tag: 'COZY EDITORIAL'
      },
      {
        src: '/images/backdrops/backdrop-2.jpg',
        caption: 'Bohemian Rustic Texture Wall — Natural & Warm',
        tag: 'BOHEMIAN RUSTIC'
      },
      {
        src: '/images/backdrops/backdrop-3.jpg',
        caption: 'Black Arch Window Bar Stool Theme — Bold & Editorial',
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
    name: 'STUDIO 2 — DINOYO',
    badge: 'PREMIUM SUITE & WEDDING',
    branchId: 'cabang-2',
    images: [
      {
        src: '/images/backdrops/backdrop-5.jpg',
        caption: 'European Royal Fireplace & Frame — Set Mewah Formal',
        tag: 'ROYAL FIREPLACE'
      },
      {
        src: '/images/backdrops/backdrop-2.jpg',
        caption: 'Bohemian Rustic Texture Wall — Natural & Warm Aesthetic',
        tag: 'BOHEMIAN RUSTIC'
      },
      {
        src: '/images/backdrops/backdrop-3.jpg',
        caption: 'Black Arch Window Bar Stool Theme — Bold & Editorial',
        tag: 'ARCH WINDOW'
      },
      {
        src: '/images/backdrops/backdrop-7.jpg',
        caption: 'White Arch Windows & Grey Minimalist Set',
        tag: 'MINIMALIST BRIGHT'
      },
      {
        src: '/images/backdrops/backdrop-4.jpg',
        caption: 'Charcoal Deep Classic Sofa — Elegan & Timeless',
        tag: 'TIMELESS LUXURY'
      },
      {
        src: '/images/backdrops/backdrop-1.jpg',
        caption: 'Mint Modern Aesthetic Sofa Theme — Fresh & Elegant',
        tag: 'MINT AESTHETIC'
      },
      {
        src: '/images/backdrops/backdrop-6.jpg',
        caption: 'Warm Beige Classic Armchair — Cozy Tone',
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
 * Koleksi Hasil Foto Resmi Alviero Studio (Hasil Pemotretan Asli Klien)
 */
export const STUDIO_PHOTO_RESULTS_SHOWCASE = [
  {
    src: '/images/gallery/graduation-indoor/grad-indoor-1.jpg',
    caption: 'Wisuda Indoor — Momen Kelulusan Bersejarah',
    tag: 'HASIL FOTO WISUDA'
  },
  {
    src: '/images/categories/grad-outdoor.jpg',
    caption: 'Wisuda Outdoor — Area Kampus & Spot Ikonik',
    tag: 'WISUDA OUTDOOR'
  },
  {
    src: '/images/categories/prewedding.jpg',
    caption: 'Prewedding Studio — Nuansa Romantis & Elegan',
    tag: 'HASIL FOTO PREWEDDING'
  },
  {
    src: '/images/categories/family.jpg',
    caption: 'Foto Keluarga — Kehangatan Bersama Orang Tercinta',
    tag: 'HASIL FOTO KELUARGA'
  },
  {
    src: '/images/categories/group.jpg',
    caption: 'Group Session — Kompak Bersama Sahabat',
    tag: 'HASIL FOTO GROUP'
  },
  {
    src: '/images/categories/couple.jpg',
    caption: 'Couple Portrait — Chemistry Manis Berdua',
    tag: 'HASIL FOTO COUPLE'
  },
  {
    src: '/images/categories/personal.jpg',
    caption: 'Personal Portrait — Pose Elegan & Percaya Diri',
    tag: 'PERSONAL PORTRAIT'
  },
  {
    src: '/images/categories/maternity.jpg',
    caption: 'Maternity Studio — Keindahan Masa Kehamilan',
    tag: 'HASIL FOTO MATERNITY'
  },
  {
    src: '/images/categories/birthday.jpg',
    caption: 'Birthday Theme — Perayaan Ulang Tahun Penuh Ceria',
    tag: 'HASIL FOTO BIRTHDAY'
  },
  {
    src: '/images/categories/wedding.jpg',
    caption: 'Wedding Documentation — Abadikan Hari Bahagia',
    tag: 'HASIL FOTO WEDDING'
  },
  {
    src: '/images/categories/selfphoto.jpg',
    caption: 'SelfStudio — Bebas Berekspresi dengan Wireless Shutter',
    tag: 'HASIL FOTO SELFSTUDIO'
  },
  {
    src: '/images/gallery/graduation-indoor/grad-indoor-7.jpg',
    caption: 'Wisuda Studio — Senyum Hangat Wisudawan',
    tag: 'HASIL FOTO WISUDA'
  },
  {
    src: '/images/gallery/graduation-indoor/grad-indoor-4.jpg',
    caption: 'Wisuda Studio — Detail Anggun Kebaya & Toga',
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
    <div className="space-y-6 pt-6 pb-2 border-t border-[#E8DDD6]">
      {/* Editorial Luxury Studio Header */}
      <div className="text-center max-w-2xl mx-auto space-y-1.5 sm:space-y-2 px-3">
        <span className="inline-flex items-center gap-1.5 text-[9px] sm:text-[10.5px] font-mono font-bold tracking-[0.2em] sm:tracking-[0.25em] text-[#6E856C] uppercase bg-[#EBF2EA] px-2.5 py-0.5 sm:px-3.5 sm:py-1 border border-[#A9BCA7]">
          <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#6E856C]" />
          HASIL FOTO &amp; PORTFOLIO STUDIO
        </span>
        <h3 className="font-serif text-xl sm:text-3xl md:text-4xl font-bold text-[#3A3A3A] tracking-tight">
          Galeri Hasil Foto Studio
        </h3>
        <p className="text-[11px] sm:text-sm text-stone-500 font-sans max-w-lg mx-auto">
          Koleksi potret asli dan inspirasi pose terbaik dari sesi pemotretan klien Alviero Studio
        </p>
      </div>

      {/* Main Cinematic Visual Stage */}
      <div className="max-w-6xl mx-auto px-0 sm:px-0">
        <div
          className="relative w-full aspect-[4/3] sm:aspect-auto sm:h-96 md:h-[480px] lg:h-[560px] bg-[#222222] rounded-2xl sm:rounded-3xl overflow-hidden border border-[#E8DDD6] group flex flex-col justify-between shadow-lg sm:shadow-xl select-none cursor-pointer"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onClick={() => setIsPreviewOpen(true)}
          role="button"
          tabIndex={0}
          title="Klik foto untuk melihat dalam ukuran penuh (Preview Lightbox)"
          aria-label="Klik foto untuk melihat preview ukuran penuh"
        >
          <img
            key={currentSlideIdx}
            src={activeSlide.src || (activeSlide as any).imageUrl || (activeSlide as any).image}
            alt={activeSlide.caption || (activeSlide as any).title}
            className="absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 group-hover:scale-103"
          />

          {/* Subtle Ambient Shadow */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25 pointer-events-none" />

          {/* Top Floating Glassmorphism Tag & Preview Action Pill */}
          <div className="absolute top-2.5 sm:top-4 inset-x-2.5 sm:inset-x-4 z-10 pointer-events-none flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[8.5px] sm:text-[10.5px] font-mono font-bold tracking-wider sm:tracking-widest text-[#2A2A2A] uppercase bg-[#FDFBF7]/95 px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full border border-[#E8DDD6] backdrop-blur-md shadow-sm max-w-[60%] sm:max-w-[65%]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#6E856C] shrink-0" />
              <span className="truncate">{activeSlide.tag || (activeSlide as any).badge || 'STUDIO SHOWCASE'}</span>
            </span>

            {/* Click to Preview Indicator Badge */}
            <span className="inline-flex items-center gap-1 sm:gap-1.5 shrink-0 whitespace-nowrap text-[8.5px] sm:text-[10px] font-mono font-bold tracking-wider text-white uppercase bg-black/60 group-hover:bg-black/85 px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full border border-white/25 backdrop-blur-md shadow-md transition-all duration-300 group-hover:scale-105">
              <ZoomIn className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#A9BCA7] shrink-0" />
              <span className="hidden sm:inline">Klik untuk Preview</span>
              <span className="sm:hidden">Preview</span>
            </span>
          </div>

          {/* Bottom Floating Luxury Editorial Caption & Subtitle */}
          {(activeSlide.caption || (activeSlide as any).title) && (
            <div className="absolute bottom-9 sm:bottom-12 inset-x-2.5 sm:inset-x-8 z-10 pointer-events-none text-center">
              <div className="inline-block bg-black/65 backdrop-blur-md px-3 py-1 sm:px-6 sm:py-2 rounded-xl sm:rounded-2xl border border-white/20 shadow-lg max-w-[92%] sm:max-w-xl mx-auto">
                <h4 className="text-white font-serif font-bold text-[11px] xs:text-xs sm:text-base md:text-lg tracking-tight leading-snug drop-shadow-sm line-clamp-1 sm:line-clamp-none">
                  {activeSlide.caption || (activeSlide as any).title}
                </h4>
              </div>
            </div>
          )}

          {/* Minimalist Bottom Pagination Dots / Counter */}
          <div
            className="absolute bottom-2.5 sm:bottom-4 inset-x-0 z-20 flex items-center justify-center gap-1.5 sm:gap-2 pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {showcaseSlides.length <= 7 ? (
              showcaseSlides.map((_: any, idx: number) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentSlideIdx(idx);
                  }}
                  aria-label={`Slide ${idx + 1}`}
                  className={`transition-all rounded-full cursor-pointer ${currentSlideIdx === idx
                    ? 'w-6 sm:w-8 h-1.5 bg-[#A9BCA7] shadow-sm'
                    : 'w-1.5 sm:w-2 h-1.5 bg-white/50 hover:bg-white/80'
                    }`}
                />
              ))
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2 bg-black/65 backdrop-blur-md px-3 py-0.5 sm:px-3.5 sm:py-1 rounded-full border border-white/20 text-white font-mono text-[10px] sm:text-[11px] shadow-md select-none">
                <span className="text-[#A9BCA7] font-bold">{safeSlideIdx + 1}</span>
                <span className="text-white/40">/</span>
                <span className="text-white/85">{showcaseSlides.length} Foto</span>
              </div>
            )}
          </div>

          {/* Floating Navigation Controls */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handlePrevSlide();
            }}
            aria-label="Previous Photo"
            className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full bg-[#FDFBF7]/90 hover:bg-white text-[#2A2A2A] flex items-center justify-center border border-[#E8DDD6] z-20 cursor-pointer transition-all active:scale-90 shadow-lg backdrop-blur-xs"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 stroke-[2]" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleNextSlide();
            }}
            aria-label="Next Photo"
            className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full bg-[#FDFBF7]/90 hover:bg-white text-[#2A2A2A] flex items-center justify-center border border-[#E8DDD6] z-20 cursor-pointer transition-all active:scale-90 shadow-lg backdrop-blur-xs"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 stroke-[2]" />
          </button>
        </div>
      </div>

      {/* FULLSCREEN LIGHTBOX PREVIEW MODAL */}
      {isPreviewOpen && activeSlide && (
        <div
          className="fixed inset-0 z-[120] bg-black/92 backdrop-blur-md flex flex-col justify-between p-3 sm:p-5 select-none animate-in fade-in duration-200"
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
              <span className="text-[9px] sm:text-xs font-serif font-black uppercase tracking-wider bg-white/10 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full border border-white/15 text-[#A9BCA7] shrink-0">
                {activeSlide.tag || (activeSlide as any).badge || 'STUDIO SHOWCASE'}
              </span>
              <span className="text-[11px] sm:text-sm font-sans font-semibold text-white/90 truncate">
                {activeSlide.caption || (activeSlide as any).title}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {showcaseSlides.length > 1 && (
                <span className="text-[9.5px] sm:text-[11px] font-mono font-bold bg-white/10 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-white/75 border border-white/10">
                  {safeSlideIdx + 1} / {showcaseSlides.length}
                </span>
              )}
              <button
                type="button"
                onClick={() => setIsPreviewOpen(false)}
                className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/15 hover:bg-white/25 active:bg-white/35 text-white flex items-center justify-center border border-white/20 transition-all cursor-pointer shadow-lg active:scale-95"
                title="Tutup Preview (ESC)"
                aria-label="Tutup Preview"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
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
                className="absolute left-1 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center border border-white/25 hover:border-white/50 transition-all active:scale-90 cursor-pointer shadow-2xl backdrop-blur-xs"
                title="Foto Sebelumnya (←)"
                aria-label="Foto Sebelumnya"
              >
                <ChevronLeft className="w-4 h-4 sm:w-6 sm:h-6 stroke-[2.5]" />
              </button>
            )}

            <div
              className="relative max-h-[76vh] sm:max-h-[80vh] max-w-full flex items-center justify-center p-1"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                key={safeSlideIdx}
                src={activeSlide.src || (activeSlide as any).imageUrl || (activeSlide as any).image}
                alt={activeSlide.caption || (activeSlide as any).title}
                className="max-h-[76vh] sm:max-h-[80vh] max-w-[92vw] sm:max-w-[85vw] object-contain rounded-xl sm:rounded-2xl shadow-2xl border border-white/10 animate-in zoom-in-95 duration-200 select-none"
              />
            </div>

            {showcaseSlides.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNextSlide();
                }}
                className="absolute right-1 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center border border-white/25 hover:border-white/50 transition-all active:scale-90 cursor-pointer shadow-2xl backdrop-blur-xs"
                title="Foto Selanjutnya (→)"
                aria-label="Foto Selanjutnya"
              >
                <ChevronRight className="w-4 h-4 sm:w-6 sm:h-6 stroke-[2.5]" />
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
 * Struktur Data Promo & Kupon Alviero Studio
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
    caption: 'Briefing & Pendampingan Konsep Sesi Foto Alviero Studio',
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
    fullDesc: 'Dapatkan diskon istimewa 10% untuk seluruh paket Foto Wisuda Indoor (Studio) dan Wisuda Outdoor di Alviero Studio. Fasilitas lengkap mencakup ruang ganti privat, peminjaman toga wisuda, serta seluruh soft file resolusi tinggi via Google Drive.',
    discountHighlight: 'Potongan 10% Total Transaksi',
    period: 'Berlaku Setiap Hari • Kuota Terbatas',
    imageUrl: '/images/categories/graduation.jpg',
    terms: [
      'Berlaku untuk paket Graduation Indoor dan Outdoor di Studio 1 maupun Studio 2.',
      'Wajib menunjukkan Kartu Tanda Mahasiswa (KTM) aktif saat registrasi atau konfirmasi WhatsApp.',
      'Berlaku untuk pemesanan jadwal secara online via website Alviero Studio.',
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
    code: 'ALVIERO',
    badge: 'POTONGAN 10K',
    category: 'SEMUA LAYANAN & SELFSTUDIO',
    title: 'Welcome Voucher: Potongan Langsung Rp 10.000',
    shortDesc: 'Klaim voucher potongan langsung Rp 10.000 untuk semua pemesanan online di website.',
    fullDesc: 'Sebagai apresiasi untuk Anda yang melakukan reservasi online melalui website resmi Alviero Studio, nikmati potongan langsung Rp 10.000 tanpa minimal transaksi tinggi. Berlaku untuk SelfStudio, Foto Grup, Personal, hingga Sewa Studio.',
    discountHighlight: 'Potongan Langsung Rp 10.000',
    period: 'Eksklusif Pemesanan Website',
    imageUrl: '/images/categories/selfphoto.jpg',
    terms: [
      'Berlaku untuk semua paket foto (SelfStudio, Studio Foto, Sewa Studio).',
      'Khusus reservasi jadwal mandiri melalui website resmi Alviero Studio.',
      'Dapat digunakan 1 kali per nomor WhatsApp pelanggan.',
      'Langsung memotong nominal pembayaran DP atau pelunasan.'
    ],
    howToUse: [
      'Salin kode kupon ALVIERO.',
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
    category: 'BERITA ALVIERO',
    title: 'Setup Lighting Baru untuk Hasil Foto Lebih Berkarakter',
    shortDesc: 'Alviero Studio terus memperbarui peralatan lighting untuk mendukung foto portrait, wisuda, dan self studio.',
    fullDesc: 'Kami sedang menghadirkan pembaruan setup lighting agar pencahayaan sesi foto semakin fleksibel. Tim studio dapat membantu menyesuaikan karakter cahaya dengan konsep dan kebutuhan setiap klien.',
    discountHighlight: 'Pembaruan Fasilitas Studio',
    period: 'Informasi Studio',
    imageUrl: '/images/categories/selfphoto.jpg',
    terms: ['Ketersediaan setup menyesuaikan jenis sesi dan paket.', 'Konsultasikan kebutuhan lighting kepada admin atau fotografer.'],
    howToUse: ['Pilih paket dan jadwal sesi foto.', 'Sampaikan referensi konsep kepada admin.', 'Tim Alviero akan membantu menyiapkan setup yang sesuai.']
  },
  {
    id: 'team-alviero',
    kind: 'tim',
    code: 'TEAM',
    badge: 'TIM ALVIERO',
    category: 'TIM ALVIERO STUDIO',
    title: 'Kenali Tim yang Menemani Sesi Foto Anda',
    shortDesc: 'Tim Alviero Studio siap membantu pengarahan pose, persiapan konsep, dan kebutuhan teknis selama sesi foto.',
    fullDesc: 'Di balik setiap sesi foto ada tim yang memastikan pengalaman Anda tetap nyaman dan terarah. Fotografer, admin, dan kru studio bekerja bersama untuk membantu persiapan, pencahayaan, pose, hingga proses konfirmasi jadwal.',
    discountHighlight: 'Fotografer & Kru Studio',
    period: 'Tentang Tim Kami',
    imageUrl: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1000&q=85',
    terms: ['Komposisi tim menyesuaikan jenis layanan dan jadwal.', 'Konsultasi konsep dapat dilakukan sebelum sesi foto.'],
    howToUse: ['Hubungi admin untuk konsultasi konsep.', 'Datang sesuai jadwal reservasi.', 'Nikmati sesi foto dengan pendampingan tim Alviero.']
  }
];

const rawConfigPromos = ((studioConfig as any)?.promos as StudioPromo[]);
const sourcePromos = (rawConfigPromos && rawConfigPromos.length > 0) ? rawConfigPromos : STUDIO_PROMOS;
const activePromos = sourcePromos.filter(p => (p as any).active !== false);

// Tampilkan seluruh kartu promo, berita, dan tim yang aktif sesuai sinkronisasi dashboard
const DISPLAY_STUDIO_PROMOS = activePromos.length > 0 ? activePromos : sourcePromos;

/**
 * Komponen Bagian Promo Spesial Alviero Studio
 */
/**
 * Komponen Bagian Promo Spesial Alviero Studio (Geser ke Samping / Horizontal Carousel)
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
    <div className="space-y-3.5 text-left">
      {/* Header Section Promo */}
      <div className="flex items-center justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 bg-[#EBF2EA] text-[#6E856C] border border-[#A9BCA7] px-2.5 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-mono font-bold uppercase tracking-wider">
              <Gift className="w-3 h-3 text-[#6E856C]" />
              {(studioConfig as any)?.promoSection?.tag || 'PROMO & INFORMASI'}
            </span>
            <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
              {(studioConfig as any)?.promoSection?.badge || 'Terbatas'}
            </span>
          </div>
          <h3 className="font-serif font-black text-xl sm:text-2xl text-[#3A3A3A] uppercase tracking-wide">
            {(studioConfig as any)?.promoSection?.title || 'Promo dan Informasi Alviero Studio'}
          </h3>
          <p className="text-xs sm:text-sm text-stone-600 font-sans">
            {(studioConfig as any)?.promoSection?.subtitle || 'Geser ke samping untuk melihat promo, berita terbaru, dan tim Alviero Studio:'}
          </p>
        </div>

        {/* Desktop / Tablet Navigation Arrows */}
        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Promo Sebelumnya"
            className="w-8 h-8 rounded-full bg-white text-[#3A3A3A] hover:bg-[#3A3A3A] hover:text-white border border-[#E8DDD6] flex items-center justify-center cursor-pointer transition-colors shadow-2xs active:scale-95"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2]" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Promo Selanjutnya"
            className="w-8 h-8 rounded-full bg-white text-[#3A3A3A] hover:bg-[#3A3A3A] hover:text-white border border-[#E8DDD6] flex items-center justify-center cursor-pointer transition-colors shadow-2xs active:scale-95"
          >
            <ChevronRight className="w-4 h-4 stroke-[2]" />
          </button>
        </div>
      </div>

      {/* Filter Pill Studio (muncul otomatis jika ada promo khusus Studio 1 / Studio 2) */}
      {hasBranchRestrictedPromo && (
        <div className="flex items-center gap-1.5 flex-wrap">
          {([
            { id: 'all', label: 'Semua Studio' },
            { id: 'cabang-1', label: 'Studio 1 (Junrejo)' },
            { id: 'cabang-2', label: 'Studio 2 (Dinoyo)' }
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setBranchFilter(tab.id)}
              className={`px-3 py-1 rounded-full text-[11px] font-sans font-bold transition-all cursor-pointer border ${branchFilter === tab.id
                ? 'bg-[#3A3A3A] text-white border-[#3A3A3A] shadow-2xs'
                : 'bg-white text-stone-600 border-[#E8DDD6] hover:border-[#A9BCA7] hover:text-[#3A3A3A]'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Horizontal Carousel (Bisa digeser ke samping, dan TIDAK MENGUNCI scroll halaman ke bawah/atas) */}
      <div className="relative -mx-3.5 sm:-mx-6 md:mx-0 px-3.5 sm:px-6 md:px-0">
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex overflow-x-auto snap-x snap-mandatory gap-3.5 sm:gap-5 pb-3 scroll-smooth no-scrollbar overscroll-x-contain"
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y' }}
        >
          {displayPromos.map((promo) => {
            const branchRestrictionLabel = getPromoBranchRestrictionLabel(promo);
            return (
            <div
              key={promo.id}
              onClick={() => onSelectPromo(promo)}
              className="promo-card-item w-[85%] sm:w-[340px] md:w-[380px] shrink-0 snap-start rounded-2xl sm:rounded-3xl bg-white border border-[#E8DDD6] hover:border-[#A9BCA7] overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between cursor-pointer active:scale-98 group"
            >
              {/* Banner Foto Promo */}
              <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-stone-100">
                <img
                  src={(promo.images && promo.images[0]) || promo.imageUrl}
                  alt={promo.title}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement;
                    if (!target.src.includes('selfphoto.jpg')) {
                      target.src = '/images/categories/selfphoto.jpg';
                    }
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/15" />

                {/* Floating Badge Diskon di Gambar */}
                <div className="absolute top-3 left-3 right-3 z-10 flex items-start justify-between flex-wrap gap-1.5">
                  <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                    <span className="inline-flex items-center gap-1 bg-[#2A2A2A]/90 backdrop-blur-xs text-[#A9BCA7] border border-[#A9BCA7]/40 px-2.5 py-1 rounded-full text-[10px] font-mono font-black tracking-wider uppercase shadow-md shrink-0">
                      <Tag className="w-3 h-3 text-[#A9BCA7] shrink-0" />
                      {promo.badge}
                    </span>
                    {branchRestrictionLabel && (
                      <span className="inline-flex items-center gap-1 bg-white/95 backdrop-blur-xs text-[#3A3A3A] border border-[#A9BCA7] px-2 py-0.5 rounded-full text-[9.5px] font-sans font-bold shadow-md shrink-0">
                        <MapPin className="w-2.5 h-2.5 text-[#5C725A] shrink-0" />
                        {branchRestrictionLabel.replace(/\s*\([^)]*\)/, '')}
                      </span>
                    )}
                  </div>
                  {/* Floating Periode Pill (Desktop only agar foto mobile bersih, otomatis turun rapi jika panjang) */}
                  {promo.period && (
                    <span className="hidden sm:inline-flex items-center bg-white/95 backdrop-blur-xs text-stone-700 px-2.5 py-0.5 rounded-full text-[9px] font-sans font-bold shadow-xs max-w-full truncate">
                      {promo.period}
                    </span>
                  )}
                </div>

                {/* Multi-Photo Badge jika foto lebih dari 1 */}
                {promo.images && promo.images.length > 1 && (
                  <div className="absolute bottom-2.5 right-3 z-10">
                    <span className="bg-[#2A2A2A]/85 backdrop-blur-xs text-white border border-white/20 px-2 py-0.5 rounded-full text-[9.5px] font-mono font-bold flex items-center gap-1 shadow-xs">
                      <Images className="w-3 h-3 text-[#A9BCA7]" />
                      <span>{promo.images.length} Foto</span>
                    </span>
                  </div>
                )}

                {/* Highlight Potongan Bawah Gambar */}
                <div className="absolute bottom-2.5 left-3 right-16 sm:right-3">
                  <span className="text-white text-[11px] sm:text-xs font-serif font-bold drop-shadow-sm flex items-center gap-1 truncate">
                    <Sparkles className="w-3.5 h-3.5 text-[#A9BCA7] shrink-0" />
                    <span className="truncate">{promo.discountHighlight}</span>
                  </span>
                </div>
              </div>

              {/* Konten Rincian Kartu */}
              <div className="p-3.5 sm:p-5 flex-1 flex flex-col justify-between space-y-2.5 sm:space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-[#6E856C] truncate">
                      {promo.category}
                    </span>
                    <span className="sm:hidden text-[9px] font-sans font-semibold text-stone-500 shrink-0">
                      {promo.period}
                    </span>
                  </div>
                  <h4 className="font-serif font-bold text-sm sm:text-base text-[#3A3A3A] group-hover:text-[#6E856C] transition-colors leading-snug">
                    {promo.title}
                  </h4>
                  <p className="text-xs font-sans text-stone-600 line-clamp-2 leading-relaxed">
                    {promo.shortDesc}
                  </p>
                </div>

                {/* Action Bar Bawah: Kupon Tag & Tombol Detail */}
                <div className="pt-3 border-t border-[#E8DDD6] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 bg-[#F2E9E4] text-[#3A3A3A] border border-dashed border-[#A9BCA7] px-2 py-0.5 rounded-lg text-[9.5px] font-mono font-bold">
                    <span>{promo.kind === 'promo' ? 'KODE:' : promo.kind === 'berita' ? 'INFO:' : 'PROFIL:'}</span>
                    <span className="text-[#6E856C] font-black tracking-wider">{promo.code}</span>
                  </div>

                  <div className="text-xs font-serif font-bold text-[#6E856C] group-hover:text-[#3A3A3A] flex items-center gap-1 transition-transform group-hover:translate-x-0.5 shrink-0">
                    <span>Lihat Detail</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            </div>
            );
          })}
        </div>

        {/* Pagination Dots Indicator & Mobile Swipe Guide */}
        <div className="flex items-center justify-between pt-1 px-1">
          <span className="text-[10px] font-sans text-stone-600 flex items-center gap-1 sm:hidden">
            <span>👉 Geser untuk melihat informasi lainnya</span>
          </span>

          <div className="flex items-center gap-1.5 mx-auto sm:mx-0">
            {displayPromos.map((_, dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                onClick={() => scrollToIndex(dotIdx)}
                aria-label={`Promo ${dotIdx + 1}`}
                className={`transition-all rounded-full cursor-pointer ${activePromoIdx === dotIdx
                  ? 'w-6 h-1.5 bg-[#6E856C]'
                  : 'w-2 h-1.5 bg-stone-300 hover:bg-stone-400'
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

  // Integrasi tombol Back fisik / Swipe Back HP untuk modal info & promo
  useMobileBackButton(Boolean(promo), onClose, 'promo-detail');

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
  const whatsappUrl = `https://wa.me/${whatsappPhone}?text=Halo%20Admin%20Alviero%20Studio,%20saya%20tertarik%20dengan%20promo:%20${encodeURIComponent(promo.title)}%20(Kode%20Promo:%20${promo.code}).%20Bagaimana%20cara%20klaimnya?`;

  return (
    <div className="fixed inset-0 z-[72] bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-[#FDFBF7] max-w-lg w-full rounded-2xl sm:rounded-3xl border border-[#E8DDD6] shadow-2xl overflow-hidden flex flex-col my-auto relative max-h-[92vh] text-left animate-in zoom-in-95 duration-200">

        {/* Minimalist Top Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8DDD6] bg-white sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EBF2EA] text-[#6E856C] flex items-center justify-center border border-[#A9BCA7]">
              <Gift className="w-4 h-4 text-[#6E856C]" />
            </div>
            <div>
              <h3 className="font-serif font-black text-sm sm:text-base text-[#3A3A3A] uppercase tracking-wide">
                {promo.kind === 'promo' ? 'Detail Promo & Kupon' : 'Detail Informasi Alviero'}
              </h3>
              <span className="text-[10px] font-mono text-stone-500 block">
                Alviero Studio • {promo.kind === 'promo' ? 'Penawaran Terbatas' : 'Informasi Terbaru'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 hover:text-stone-900 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Tutup Detail Promo"
          >
            <X className="w-4 h-4" />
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
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs z-10"
                      >
                        <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentImgIndex((prev) => (prev < promoImages.length - 1 ? prev + 1 : 0));
                        }}
                        aria-label="Foto Selanjutnya"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs z-10"
                      >
                        <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                      </button>

                      {/* Indikator Angka Foto */}
                      <div className="absolute top-3 right-3 z-10">
                        <span className="bg-[#2A2A2A]/85 backdrop-blur-xs text-white border border-white/20 px-2 py-0.5 rounded-full text-[9.5px] font-mono font-bold flex items-center gap-1 shadow-sm">
                          <Images className="w-3 h-3 text-[#A9BCA7]" />
                          <span>{safeImgIndex + 1} / {promoImages.length}</span>
                        </span>
                      </div>
                    </>
                  )}

                  {/* Hint Perbesar Poster */}
                  <div className="absolute bottom-2.5 right-2.5 z-10 pointer-events-none">
                    <span className="bg-[#2A2A2A]/80 backdrop-blur-xs text-white border border-white/20 px-2.5 py-1 rounded-full text-[9.5px] font-sans font-semibold shadow-sm">
                      🔍 Ketuk untuk perbesar
                    </span>
                  </div>
                </div>

                {/* Strip Info Badge & Periode di bawah poster (tidak menimpa teks poster) */}
                <div className="flex items-center justify-between flex-wrap gap-2 px-0.5">
                  <span className="bg-[#2A2A2A] text-[#A9BCA7] border border-[#A9BCA7]/40 px-3 py-1 rounded-full text-[10px] font-mono font-black uppercase tracking-wider">
                    {promo.badge}
                  </span>
                  {promoImages.length > 1 ? (
                    <div className="flex items-center gap-1 bg-stone-200/80 px-2.5 py-1 rounded-full">
                      {promoImages.map((_, dotIdx) => (
                        <button
                          key={dotIdx}
                          type="button"
                          onClick={() => setCurrentImgIndex(dotIdx)}
                          aria-label={`Lihat Foto ${dotIdx + 1}`}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${safeImgIndex === dotIdx ? 'w-4 bg-[#5C725A]' : 'w-1.5 bg-stone-400 hover:bg-stone-600'}`}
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
                    className="fixed inset-0 z-70 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
                    onClick={() => setIsPosterZoomed(false)}
                  >
                    <button
                      type="button"
                      onClick={() => setIsPosterZoomed(false)}
                      aria-label="Tutup Perbesar Poster"
                      className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/20 hover:bg-white/35 text-white flex items-center justify-center cursor-pointer transition-all"
                    >
                      <X className="w-5 h-5" />
                    </button>
                    <img
                      src={promoImages[safeImgIndex] || promo.imageUrl}
                      alt={promo.title}
                      onClick={(e) => e.stopPropagation()}
                      className="max-h-[88vh] max-w-[95vw] w-auto object-contain rounded-2xl shadow-2xl border border-white/15"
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

          {/* Tombol Aksi Tambahan untuk Detail Informasi Tim Alviero: "Struktur" & "Our Galery" */}
          {(promo.kind === 'tim' || promo.id === 'team-alviero') && (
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
            /* Tampilan Dinamis Struktur Tim Alviero Studio */
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E8DDD6] space-y-4 sm:space-y-5 shadow-2xs animate-in fade-in duration-200 text-left">
              {/* Header Bagan Struktur */}
              <div className="flex items-center justify-between border-b border-[#E8DDD6] pb-3.5 flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#EBF2EA] text-[#5C725A] flex items-center justify-center border border-[#A9BCA7]/50 shadow-2xs shrink-0">
                    <Network className="w-4 h-4" />
                  </div>
                  <div>
                    <h6 className="font-serif font-black text-sm sm:text-base uppercase tracking-wider text-[#2E2E2E]">
                      Bagan Struktur Tim Alviero
                    </h6>
                    <span className="text-[10px] sm:text-[10.5px] font-mono text-stone-500 block">
                      {promo.structureSubtitle && promo.structureSubtitle !== 'Struktur Tim Alviero'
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
                        <strong>Standar Pelayanan:</strong> Seluruh personil Alviero Studio telah terlatih secara profesional untuk mengarahkan gaya pose terbaik, mengatur tata lampu studio yang proporsional, dan memastikan setiap sesi foto berjalan hangat dan menyenangkan.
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
                  <div className="w-8 h-8 rounded-lg bg-[#EBF2EA] text-[#5C725A] flex items-center justify-center shrink-0">
                    <Images className="w-4 h-4" />
                  </div>
                  <div>
                    <h6 className="font-serif font-black text-xs sm:text-sm uppercase tracking-wider text-[#2E2E2E]">
                      Our Gallery — Tim & Dokumentasi
                    </h6>
                    <span className="text-[10px] font-mono text-stone-500 block">
                      Behind The Scenes & Suasana Studio Alviero
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveView('default')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F2E9E4] hover:bg-[#E8DDD6] text-[#3A3A3A] text-[11px] font-serif font-bold uppercase tracking-wide transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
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
                      caption: idx === 0 ? 'Foto Sampul & Sesi Studio Alviero' : ('Dokumentasi Studio Alviero #' + (idx + 1)),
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
                            className={`px-2.5 py-1 rounded-full text-[10.5px] font-mono font-bold transition-all shrink-0 cursor-pointer ${
                              selectedGalleryCategory === cat
                                ? 'bg-[#5C725A] text-white shadow-2xs'
                                : 'bg-[#FAF8F5] text-stone-600 hover:bg-[#F0EAE3] border border-[#E8DDD6]'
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
                        <div
                          key={item.id || idx}
                          onClick={() => setLightboxIndex(idx)}
                          className="group relative aspect-4/3 sm:aspect-square rounded-xl overflow-hidden border border-[#E8DDD6] hover:border-[#5C725A] shadow-2xs hover:shadow-md transition-all duration-300 cursor-pointer bg-stone-100 flex flex-col justify-end"
                        >
                          <img
                            src={item.url}
                            alt={item.caption || 'Foto Galeri Alviero'}
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-108 transition-transform duration-500"
                            onError={(e) => {
                              const target = e.currentTarget as HTMLImageElement;
                              if (!target.src.includes('selfphoto.jpg')) {
                                target.src = '/images/categories/selfphoto.jpg';
                              }
                            }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent opacity-80 group-hover:opacity-90 transition-opacity" />

                          {/* Category Badge */}
                          {item.category && (
                            <div className="absolute top-2 left-2 z-10">
                              <span className="bg-black/65 backdrop-blur-xs text-[#A9BCA7] text-[8.5px] font-mono font-bold px-1.5 py-0.5 rounded border border-white/10 uppercase">
                                {item.category}
                              </span>
                            </div>
                          )}

                          {/* Zoom Hover Icon */}
                          <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="w-6 h-6 rounded-full bg-white/90 text-stone-800 flex items-center justify-center shadow-sm">
                              <ZoomIn className="w-3.5 h-3.5" />
                            </span>
                          </div>

                          {/* Caption Bar */}
                          <div className="relative z-10 p-2 sm:p-2.5">
                            <p className="text-[10.5px] sm:text-[11px] font-sans font-semibold text-white leading-tight line-clamp-2 drop-shadow">
                              {item.caption || 'Dokumentasi Alviero'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Footer Informasi Galeri */}
                    <div className="rounded-xl border border-[#A9BCA7]/40 bg-[#EBF2EA]/60 p-3 flex items-start gap-2.5 text-left mt-2">
                      <Sparkles className="w-4 h-4 text-[#5C725A] shrink-0 mt-0.5" />
                      <p className="text-[11px] font-sans text-stone-700 leading-relaxed">
                        <strong>Koleksi Our Gallery:</strong> Menampilkan suasana studio, persiapan tata lampu, dan dokumentasi kru Alviero Studio. Klik pada foto untuk melihat ukuran penuh.
                      </p>
                    </div>

                    {/* Lightbox Modal Fullscreen */}
                    {lightboxIndex !== null && displayedGallery[lightboxIndex] && (
                      <div
                        className="fixed inset-0 z-60 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
                        onClick={() => setLightboxIndex(null)}
                      >
                        {/* Close Lightbox */}
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(null)}
                          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/20 hover:bg-white/35 text-white flex items-center justify-center cursor-pointer transition-all z-20"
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
                            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center cursor-pointer transition-all z-20"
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
                            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center cursor-pointer transition-all z-20"
                            aria-label="Foto Selanjutnya"
                          >
                            <ChevronRight className="w-6 h-6" />
                          </button>
                        )}

                        {/* Lightbox Center Image Card */}
                        <div
                          className="max-w-2xl w-full flex flex-col items-center gap-3 my-auto z-10"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="relative rounded-2xl overflow-hidden border border-white/20 shadow-2xl max-h-[72vh] bg-black/40 flex items-center justify-center">
                            <img
                              src={displayedGallery[lightboxIndex].url}
                              alt={displayedGallery[lightboxIndex].caption || 'Galeri Alviero'}
                              className="max-h-[72vh] w-auto max-w-full object-contain rounded-2xl"
                            />
                          </div>

                          {/* Lightbox Caption Box */}
                          <div className="bg-[#1C1C1C]/90 border border-white/15 backdrop-blur-md rounded-xl px-4 py-2.5 text-center max-w-lg w-full space-y-1">
                            <div className="flex items-center justify-center gap-2">
                              {displayedGallery[lightboxIndex].category && (
                                <span className="bg-[#5C725A] text-white text-[9.5px] font-mono font-bold uppercase px-2 py-0.5 rounded-full">
                                  {displayedGallery[lightboxIndex].category}
                                </span>
                              )}
                              <span className="text-stone-400 text-[10px] font-mono">
                                Foto {lightboxIndex + 1} dari {displayedGallery.length}
                              </span>
                            </div>
                            <p className="text-white font-sans text-xs sm:text-sm font-medium leading-snug">
                              {displayedGallery[lightboxIndex].caption || 'Dokumentasi Studio Alviero'}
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
    return localStorage.getItem('alviero_expanded_service') === 'studio-foto';
  });
  const [isSelfStudioExpanded, setIsSelfStudioExpanded] = useState<boolean>(() => {
    return localStorage.getItem('alviero_expanded_service') === 'selfstudio';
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
        localStorage.setItem('alviero_expanded_service', 'studio-foto');
        setIsSelfStudioExpanded(false);
      } else {
        localStorage.removeItem('alviero_expanded_service');
      }
      return next;
    });
  };

  const toggleSelfStudio = () => {
    setIsSelfStudioExpanded((prev) => {
      const next = !prev;
      if (next) {
        localStorage.setItem('alviero_expanded_service', 'selfstudio');
        setIsStudioFotoExpanded(false);
      } else {
        localStorage.removeItem('alviero_expanded_service');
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

  return (
    <div className="w-full max-w-[1440px] mx-auto my-0 sm:my-4 md:my-6 px-0 sm:px-4 md:px-8 lg:px-12 animate-in fade-in duration-300">
      <div className="bg-[#FDFBF7] border-x-0 sm:border sm:border-[#E8DDD6] shadow-none sm:shadow-xl overflow-hidden flex flex-col relative w-full">

        {/* Top Hero Banner Slider */}
        <BackgroundHeroSlider
          onViewPlans={() => {
            const target = document.getElementById('section-services');
            if (target) {
              target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
              onSelectBranch(selectedBranch);
            }
          }}
          onOpenAbout={() => setIsAboutModalOpen(true)}
        />

        {/* Content Area */}
        <div className="px-4 py-8 sm:p-6 md:p-8 lg:p-10 space-y-10 sm:space-y-12 bg-[#FDFBF7] flex-1">

          {/* 1. Why Choose Alviero Studio? */}
          <div className="space-y-4">
            <div className="text-center space-y-1">
              <span className="text-[9px] sm:text-[10px] font-mono font-bold tracking-[0.22em] text-[#6E856C] uppercase">
                STANDAR LAYANAN TERBAIK
              </span>
              <h3 className="font-serif text-sm sm:text-base font-bold tracking-[0.16em] sm:tracking-[0.18em] text-[#3A3A3A] uppercase">
                WHY CHOOSE ALVIERO STUDIO?
              </h3>
            </div>

            {/* Symmetrical 2-Column Grid di Mobile (Rapi, Tanpa Kartu Terpotong), 3-col Tablet, 6-col Desktop */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-4 text-center">

              {/* Item 1: 10K+ Trusted Clients (#f3f2ed) */}
              <div className="rounded-2xl p-3.5 sm:p-5 bg-[#f3f2ed] hover:bg-[#e8e7e1] border border-[#e2ddd5] shadow-2xs hover:shadow-md flex flex-col items-center justify-start text-center transition-all duration-200">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-[#e2ddd5] text-[#3A3A3A] flex items-center justify-center mb-2.5 sm:mb-3 shadow-2xs">
                  <HeartHandshake className="w-4.5 h-4.5 sm:w-5 sm:h-5 stroke-[1.6] text-[#6E856C]" />
                </div>
                <h4 className="font-serif font-bold text-[11px] sm:text-xs text-[#3A3A3A] uppercase tracking-wide leading-snug">
                  10.000++ Clients
                </h4>
                <p className="text-[10.5px] sm:text-[11px] font-sans text-[#666666] leading-relaxed mt-1.5">
                  Dipercaya ribuan klien untuk mengabadikan momen berharga.
                </p>
              </div>

              {/* Item 2: Fully Equipped (#ab8a77) */}
              <div className="rounded-2xl p-3.5 sm:p-5 bg-[#ab8a77] hover:bg-[#9c7b69] border border-[#9c7b69] shadow-2xs hover:shadow-md flex flex-col items-center justify-start text-center transition-all duration-200 text-white">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/95 border border-white/40 text-[#ab8a77] flex items-center justify-center mb-2.5 sm:mb-3 shadow-2xs">
                  <Sparkles className="w-4.5 h-4.5 sm:w-5 sm:h-5 stroke-[1.6] text-[#ab8a77]" />
                </div>
                <h4 className="font-serif font-bold text-[11px] sm:text-xs text-white uppercase tracking-wide leading-snug">
                  Fully Equipped
                </h4>
                <p className="text-[10.5px] sm:text-[11px] font-sans text-[#f3f2ed] leading-relaxed mt-1.5">
                  Ruang AC, fitting room privat, wardrobe &amp; properti estetis.
                </p>
              </div>

              {/* Item 3: All-in-One Packages (#f3f2ed) */}
              <div className="rounded-2xl p-3.5 sm:p-5 bg-[#f3f2ed] hover:bg-[#e8e7e1] border border-[#e2ddd5] shadow-2xs hover:shadow-md flex flex-col items-center justify-start text-center transition-all duration-200">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-[#e2ddd5] text-[#3A3A3A] flex items-center justify-center mb-2.5 sm:mb-3 shadow-2xs">
                  <Layers className="w-4.5 h-4.5 sm:w-5 sm:h-5 stroke-[1.6] text-[#6E856C]" />
                </div>
                <h4 className="font-serif font-bold text-[11px] sm:text-xs text-[#3A3A3A] uppercase tracking-wide leading-snug">
                  All-in-One
                </h4>
                <p className="text-[10.5px] sm:text-[11px] font-sans text-[#666666] leading-relaxed mt-1.5">
                  Self-studio, wisuda, keluarga, wedding hingga cetak frame.
                </p>
              </div>

              {/* Item 4: Fast & Friendly (#ab8a77) */}
              <div className="rounded-2xl p-3.5 sm:p-5 bg-[#ab8a77] hover:bg-[#9c7b69] border border-[#9c7b69] shadow-2xs hover:shadow-md flex flex-col items-center justify-start text-center transition-all duration-200 text-white">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/95 border border-white/40 text-[#ab8a77] flex items-center justify-center mb-2.5 sm:mb-3 shadow-2xs">
                  <Clock className="w-4.5 h-4.5 sm:w-5 sm:h-5 stroke-[1.6] text-[#ab8a77]" />
                </div>
                <h4 className="font-serif font-bold text-[11px] sm:text-xs text-white uppercase tracking-wide leading-snug">
                  Fast &amp; Friendly
                </h4>
                <p className="text-[10.5px] sm:text-[11px] font-sans text-[#f3f2ed] leading-relaxed mt-1.5">
                  Booking instan tanpa antre dengan pendampingan staf ramah.
                </p>
              </div>

              {/* Item 5: Premium Quality (#f3f2ed) */}
              <div className="rounded-2xl p-3.5 sm:p-5 bg-[#f3f2ed] hover:bg-[#e8e7e1] border border-[#e2ddd5] shadow-2xs hover:shadow-md flex flex-col items-center justify-start text-center transition-all duration-200">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-[#e2ddd5] text-[#3A3A3A] flex items-center justify-center mb-2.5 sm:mb-3 shadow-2xs">
                  <Sliders className="w-4.5 h-4.5 sm:w-5 sm:h-5 stroke-[1.6] text-[#6E856C]" />
                </div>
                <h4 className="font-serif font-bold text-[11px] sm:text-xs text-[#3A3A3A] uppercase tracking-wide leading-snug">
                  Premium Quality
                </h4>
                <p className="text-[10.5px] sm:text-[11px] font-sans text-[#666666] leading-relaxed mt-1.5">
                  Peralatan standar industri, lighting presisi &amp; hasil HD tajam.
                </p>
              </div>

              {/* Item 6: Experienced Team (#ab8a77) */}
              <div className="rounded-2xl p-3.5 sm:p-5 bg-[#ab8a77] hover:bg-[#9c7b69] border border-[#9c7b69] shadow-2xs hover:shadow-md flex flex-col items-center justify-start text-center transition-all duration-200 text-white">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/95 border border-white/40 text-[#ab8a77] flex items-center justify-center mb-2.5 sm:mb-3 shadow-2xs">
                  <Camera className="w-4.5 h-4.5 sm:w-5 sm:h-5 stroke-[1.6] text-[#ab8a77]" />
                </div>
                <h4 className="font-serif font-bold text-[11px] sm:text-xs text-white uppercase tracking-wide leading-snug">
                  Experienced Team
                </h4>
                <p className="text-[10.5px] sm:text-[11px] font-sans text-[#f3f2ed] leading-relaxed mt-1.5">
                  Diarahkan langsung fotografer pro untuk pose natural terbaik.
                </p>
              </div>
            </div>

          </div>

          {/* 2. Client Reviews & Testimonials Carousel */}
          <div className="pt-6 sm:pt-8 border-t border-[#E8DDD6]">
            <ClientReviewCarousel />
          </div>

          {/* 3. Spesifikasi Studio & Edukasi Ruang Lengkap */}
          <div className="pt-6 sm:pt-8 border-t border-[#E8DDD6]">
            <StudioTourAndEducationShowcase
              selectedBranch={selectedBranch}
              onSelectBranch={onSelectBranch}
              onSelectCategory={onSelectCategory}
            />
          </div>

          {/* 3.5. Promo Spesial & Voucher Diskon (Gaya Aplikasi PLN Mobile) */}
          <div className="pt-6 sm:pt-8 border-t border-[#E8DDD6]">
            <PromoSpecialSection
              selectedBranch={selectedBranch}
              onSelectPromo={(promo) => setSelectedPromoModal(promo)}
            />
          </div>

          {/* 4. Lokasi Studio Aktif & Layanan Wedding / Cetak */}
          {isQuickServicesActive && (
          <div id="section-services" className="pt-6 sm:pt-8 pb-1 border-t border-[#E8DDD6]">

            {/* BIG EYE-CATCHING GRAND CALLOUT BOX & SPECIALIST SERVICES (Kontainer Border Hitam Sampai Bawah) */}
            <div className="w-full bg-[#2A2A2A] text-white p-4 sm:p-6 md:p-8 border border-[#3A3A3A] rounded-2xl sm:rounded-3xl shadow-xl relative overflow-hidden space-y-5 sm:space-y-6 text-left">
              {/* Subtle background ambient glow */}
              <div className="absolute -top-16 -right-16 w-64 h-64 bg-[#A9BCA7]/15 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-16 -left-16 w-64 h-64 bg-[#6E856C]/20 rounded-full blur-3xl pointer-events-none" />

              {/* Header Atas */}
              <div className="space-y-2 relative z-10">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 bg-[#3A3A3A] text-[#A9BCA7] border border-[#A9BCA7]/40 px-3 py-1 rounded-full text-[9.5px] sm:text-[10.5px] font-mono font-bold uppercase tracking-widest">
                    <Sparkles className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-[#A9BCA7] shrink-0" />
                    {quickServicesConfig?.badgeText || 'RESERVASI JADWAL ONLINE'}
                  </span>
                  {isOpen ? (
                    <span className="text-[9.5px] sm:text-[10.5px] font-sans font-bold uppercase tracking-wider text-[#A9BCA7] bg-[#1E2E1D]/80 px-3 py-1 rounded-full border border-[#A9BCA7]/40 flex items-center gap-1.5 shadow-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#A9BCA7] animate-pulse shrink-0"></span>
                      Buka 08:00 - 21:00 WIB
                    </span>
                  ) : (
                    <span className="text-[9.5px] sm:text-[10.5px] font-sans font-bold uppercase tracking-wider text-rose-300 bg-rose-950/80 px-3 py-1 rounded-full border border-rose-500/30 flex items-center gap-1.5 shadow-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse shrink-0"></span>
                      Tutup • Buka 08:00 WIB
                    </span>
                  )}
                </div>

                <h3 className="font-serif font-black text-lg sm:text-2xl md:text-3xl text-white uppercase tracking-wide leading-snug">
                  {quickServicesConfig?.title || 'Siap Berekspresi? Jelajahi Pricelist & Booking!'}
                </h3>
                <p className="text-xs sm:text-sm text-stone-300 font-sans">
                  {quickServicesConfig?.subtitle || 'Pilih layanan di bawah untuk melihat rincian paket, tema foto & estimasi biaya:'}
                </p>
              </div>

              {/* 6 Pilihan Kategori Terurut Sesuai Permintaan */}
              <div className="pt-2 border-t border-[#3A3A3A] relative z-10">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5 items-start">
                  {/* 1. Studio Foto - (#f3f2ed) */}
                  {isStudioFotoVisible && (
                  <div
                    className={`flex w-full flex-col justify-between rounded-xl sm:rounded-2xl p-3 sm:p-3.5 bg-[#f3f2ed] hover:bg-[#e8e7e1] border border-[#e2ddd5] transition-all duration-300 text-left relative overflow-hidden shadow-xs hover:shadow-md ${isStudioFotoExpanded
                      ? 'ring-2 ring-[#3A3A3A]/20 shadow-md'
                      : ''
                      }`}
                  >
                    {/* Card Top: Medallion Icon, Title + Jewel Badge, Description */}
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white border border-[#e2ddd5] text-[#6E856C] flex items-center justify-center shrink-0 shadow-2xs">
                        <Camera className="w-4 h-4 stroke-[1.8] text-[#6E856C]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <h4 className="font-serif font-bold text-xs sm:text-[13px] text-[#3A3A3A] tracking-wider uppercase truncate">
                            STUDIO FOTO
                          </h4>
                          <span className="text-[7.5px] sm:text-[8px] font-mono font-bold uppercase tracking-[0.15em] px-2 py-0.5 rounded-full bg-white text-[#6E856C] border border-[#e2ddd5] shrink-0 shadow-2xs">
                            Foto Studio
                          </span>
                        </div>
                        <p className="text-[10px] sm:text-[11px] font-sans text-[#666666] font-medium truncate mt-0.5">
                          Graduation, Group, Family, Personal, Maternity
                        </p>
                      </div>
                    </div>

                    {/* Card Bottom: White Luxury Studio Selector Button */}
                    <div className="mt-2.5 pt-2 border-t border-[#E8DDD6]">
                      <button
                        type="button"
                        onClick={toggleStudioFoto}
                        className={`w-full py-1.5 sm:py-2 px-3 rounded-lg border text-[10.5px] sm:text-[11px] font-serif font-bold uppercase tracking-[0.12em] flex items-center justify-between transition-all duration-200 cursor-pointer shadow-xs ${isStudioFotoExpanded
                          ? 'bg-[#FDFBF7] text-[#1E1E1E] border-[#3A3A3A] ring-1 ring-[#3A3A3A]/20 shadow-inner'
                          : 'bg-white hover:bg-[#FAF7F2] text-[#3A3A3A] border-[#D8CDC5] hover:border-[#3A3A3A]'
                          }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#6E856C]" />
                          <span>{isStudioFotoExpanded ? 'Tutup Pilihan Studio' : 'Pilih Studio'}</span>
                        </span>
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 text-[#555555] ${isStudioFotoExpanded ? 'rotate-180' : ''}`} />
                      </button>

                      {/* Drawer Pilihan Studio Foto */}
                      {isStudioFotoExpanded && (
                        <div className="mt-2.5 pt-2 border-t border-[#E8DDD6] space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                          <div className="flex items-center justify-between text-[9px] font-sans text-[#666666] font-bold uppercase tracking-wider px-0.5">
                            <span>PILIH LOKASI STUDIO FOTO:</span>
                            <span className="text-[8.5px] text-[#6E856C] font-mono bg-[#FDFBF7] px-1.5 py-0.5 rounded border border-[#E8DDD6]">08:00 - 21:00</span>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            {/* Opsi Studio 1 */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                localStorage.setItem('alviero_expanded_service', 'studio-foto');
                                onSelectBranch('cabang-1');
                              }}
                              className="p-2 sm:p-2.5 rounded-xl bg-[#FDFBF7] hover:bg-[#1E1E1E] text-[#3A3A3A] hover:text-white border border-[#E8DDD6] hover:border-[#1E1E1E] transition-all flex items-center justify-between gap-2 shadow-xs group/b1 cursor-pointer active:scale-98 text-left"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[8px] font-mono font-bold bg-[#A9BCA7] text-[#1E1E1E] px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    Studio 1
                                  </span>
                                  <span className="font-serif font-bold text-xs tracking-wide">Junrejo</span>
                                </div>
                                <p className="text-[9.5px] text-[#777777] group-hover/b1:text-stone-300 truncate mt-0.5">
                                  {studio1Branch.address || 'Junrejo, Kota Batu'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 text-[10.5px] font-serif font-bold text-[#6E856C] group-hover/b1:text-[#A9BCA7] shrink-0">
                                <span>Buka</span>
                                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2] group-hover/b1:translate-x-0.5 group-hover/b1:-translate-y-0.5 transition-transform" />
                              </div>
                            </button>

                            {/* Opsi Studio 2 */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                localStorage.setItem('alviero_expanded_service', 'studio-foto');
                                onSelectBranch('cabang-2');
                              }}
                              className="p-2 sm:p-2.5 rounded-xl bg-[#FDFBF7] hover:bg-[#1E1E1E] text-[#3A3A3A] hover:text-white border border-[#E8DDD6] hover:border-[#1E1E1E] transition-all flex items-center justify-between gap-2 shadow-xs group/b2 cursor-pointer active:scale-98 text-left"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[8px] font-mono font-bold bg-[#A9BCA7] text-[#1E1E1E] px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    Studio 2
                                  </span>
                                  <span className="font-serif font-bold text-xs tracking-wide">Dinoyo</span>
                                </div>
                                <p className="text-[9.5px] text-[#777777] group-hover/b2:text-stone-300 truncate mt-0.5">
                                  {studio2Branch.address || 'Dinoyo, Kota Malang'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 text-[10.5px] font-serif font-bold text-[#6E856C] group-hover/b2:text-[#A9BCA7] shrink-0">
                                <span>Buka</span>
                                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2] group-hover/b2:translate-x-0.5 group-hover/b2:-translate-y-0.5 transition-transform" />
                              </div>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  )}

                  {/* 2. SelfStudio - (#ab8a77) */}
                  {isSelfStudioVisible && (
                  <div
                    className={`flex w-full flex-col justify-between rounded-xl sm:rounded-2xl p-3 sm:p-3.5 bg-[#ab8a77] hover:bg-[#9c7b69] border border-[#9c7b69] transition-all duration-300 text-left relative overflow-hidden shadow-xs hover:shadow-md text-white ${isSelfStudioExpanded
                      ? 'ring-2 ring-white/40 shadow-md'
                      : ''
                      }`}
                  >
                    {/* Card Top: Medallion Icon, Title + Jewel Badge, Description */}
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/95 border border-white/40 text-[#ab8a77] flex items-center justify-center shrink-0 shadow-2xs">
                        <Sparkles className="w-4 h-4 stroke-[1.8] text-[#ab8a77]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <h4 className="font-serif font-bold text-xs sm:text-[13px] text-white tracking-wider uppercase truncate">
                            SELFSTUDIO
                          </h4>
                          <span className="text-[7.5px] sm:text-[8px] font-mono font-bold uppercase tracking-[0.15em] px-2 py-0.5 rounded-full bg-white/20 text-white border border-white/30 shrink-0 shadow-2xs">
                            Self Photo
                          </span>
                        </div>
                        <p className="text-[10px] sm:text-[11px] font-sans text-[#f3f2ed] font-medium truncate mt-0.5">
                          Foto Mandiri Wireless Shutter &amp; Cetak Kolase
                        </p>
                      </div>
                    </div>

                    {/* Card Bottom: White Luxury Studio Selector Button */}
                    <div className="mt-2.5 pt-2 border-t border-white/20">
                      <button
                        type="button"
                        onClick={toggleSelfStudio}
                        className={`w-full py-1.5 sm:py-2 px-3 rounded-lg border text-[10.5px] sm:text-[11px] font-serif font-bold uppercase tracking-[0.12em] flex items-center justify-between transition-all duration-200 cursor-pointer shadow-xs ${isSelfStudioExpanded
                          ? 'bg-[#FDFBF7] text-[#1E1E1E] border-white ring-1 ring-white/30 shadow-inner'
                          : 'bg-white hover:bg-[#FAF7F2] text-[#3A3A3A] border-white'
                          }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#6E856C]" />
                          <span>{isSelfStudioExpanded ? 'Tutup Pilihan Studio' : 'Pilih Studio'}</span>
                        </span>
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 text-[#555555] ${isSelfStudioExpanded ? 'rotate-180' : ''}`} />
                      </button>

                      {/* Drawer Pilihan Studio untuk SelfStudio */}
                      {isSelfStudioExpanded && (
                        <div className="mt-2.5 pt-2 border-t border-[#E8DDD6] space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                          <div className="flex items-center justify-between text-[9px] font-sans text-[#666666] font-bold uppercase tracking-wider px-0.5">
                            <span>PILIH LOKASI SELFSTUDIO:</span>
                            <span className="text-[8.5px] text-[#6E856C] font-mono bg-[#FDFBF7] px-1.5 py-0.5 rounded border border-[#E8DDD6]">08:00 - 21:00</span>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            {/* Opsi Studio 1 */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                localStorage.setItem('alviero_expanded_service', 'selfstudio');
                                if (onSelectCategory) {
                                  onSelectCategory('selfstudio', 'cabang-1');
                                } else {
                                  onSelectBranch('cabang-1');
                                }
                              }}
                              className="p-2 sm:p-2.5 rounded-xl bg-[#FDFBF7] hover:bg-[#1E1E1E] text-[#3A3A3A] hover:text-white border border-[#E8DDD6] hover:border-[#1E1E1E] transition-all flex items-center justify-between gap-2 shadow-xs group/s1 cursor-pointer active:scale-98 text-left"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[8px] font-mono font-bold bg-[#A9BCA7] text-[#1E1E1E] px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    Studio 1
                                  </span>
                                  <span className="font-serif font-bold text-xs tracking-wide">Junrejo</span>
                                </div>
                                <p className="text-[9.5px] text-[#777777] group-hover/s1:text-stone-300 truncate mt-0.5">
                                  {studio1Branch.address || 'Junrejo, Kota Batu'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 text-[10.5px] font-serif font-bold text-[#6E856C] group-hover/s1:text-[#A9BCA7] shrink-0">
                                <span>Buka</span>
                                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2] group-hover/s1:translate-x-0.5 group-hover/s1:-translate-y-0.5 transition-transform" />
                              </div>
                            </button>

                            {/* Opsi Studio 2 */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                localStorage.setItem('alviero_expanded_service', 'selfstudio');
                                if (onSelectCategory) {
                                  onSelectCategory('selfstudio', 'cabang-2');
                                } else {
                                  onSelectBranch('cabang-2');
                                }
                              }}
                              className="p-2 sm:p-2.5 rounded-xl bg-[#FDFBF7] hover:bg-[#1E1E1E] text-[#3A3A3A] hover:text-white border border-[#E8DDD6] hover:border-[#1E1E1E] transition-all flex items-center justify-between gap-2 shadow-xs group/s2 cursor-pointer active:scale-98 text-left"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[8px] font-mono font-bold bg-[#A9BCA7] text-[#1E1E1E] px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    Studio 2
                                  </span>
                                  <span className="font-serif font-bold text-xs tracking-wide">Dinoyo</span>
                                </div>
                                <p className="text-[9.5px] text-[#777777] group-hover/s2:text-stone-300 truncate mt-0.5">
                                  {studio2Branch.address || 'Dinoyo, Kota Malang'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 text-[10.5px] font-serif font-bold text-[#6E856C] group-hover/s2:text-[#A9BCA7] shrink-0">
                                <span>Buka</span>
                                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2] group-hover/s2:translate-x-0.5 group-hover/s2:-translate-y-0.5 transition-transform" />
                              </div>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  )}

                  {/* 3. Cetak & Bingkai - (#f3f2ed) */}
                  {isCetakBingkaiVisible && (
                  <div
                    className={`flex w-full flex-col justify-between rounded-xl sm:rounded-2xl p-3 sm:p-3.5 bg-[#f3f2ed] hover:bg-[#e8e7e1] border border-[#e2ddd5] transition-all duration-300 text-left relative overflow-hidden shadow-xs hover:shadow-md ${isCetakCardExpanded
                      ? 'ring-2 ring-[#3A3A3A]/20 shadow-md'
                      : ''
                      }`}
                  >
                    {/* Card Top: Medallion Icon, Title + Jewel Badge, Description */}
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white border border-[#e2ddd5] text-[#6E856C] flex items-center justify-center shrink-0 shadow-2xs">
                        <ImageIcon className="w-4 h-4 stroke-[1.8] text-[#6E856C]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <h4 className="font-serif font-bold text-xs sm:text-[13px] text-[#3A3A3A] tracking-wider uppercase truncate">
                            CETAK &amp; BINGKAI
                          </h4>
                          <span className="text-[7.5px] sm:text-[8px] font-mono font-bold uppercase tracking-[0.15em] px-2 py-0.5 rounded-full bg-white text-[#6E856C] border border-[#e2ddd5] shrink-0 shadow-2xs">
                            Frame
                          </span>
                        </div>
                        <p className="text-[10px] sm:text-[11px] font-sans text-[#666666] font-medium truncate mt-0.5">
                          Cetak Berkualitas, Bingkai Kayu &amp; Album
                        </p>
                      </div>
                    </div>

                    {/* Card Bottom: White Luxury Studio Selector Button */}
                    <div className="mt-2.5 pt-2 border-t border-[#E8DDD6]">
                      <button
                        type="button"
                        onClick={toggleCetak}
                        className={`w-full py-1.5 sm:py-2 px-3 rounded-lg border text-[10.5px] sm:text-[11px] font-serif font-bold uppercase tracking-[0.12em] flex items-center justify-between transition-all duration-200 cursor-pointer shadow-xs ${isCetakCardExpanded
                          ? 'bg-[#FDFBF7] text-[#1E1E1E] border-[#3A3A3A] ring-1 ring-[#3A3A3A]/20 shadow-inner'
                          : 'bg-white hover:bg-[#FAF7F2] text-[#3A3A3A] border-[#D8CDC5] hover:border-[#3A3A3A]'
                          }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#6E856C]" />
                          <span>{isCetakCardExpanded ? 'Tutup Pilihan Studio' : 'Pilih Studio'}</span>
                        </span>
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 text-[#555555] ${isCetakCardExpanded ? 'rotate-180' : ''}`} />
                      </button>

                      {/* Drawer Pilihan Studio untuk Cetak & Bingkai */}
                      {isCetakCardExpanded && (
                        <div className="mt-2.5 pt-2 border-t border-[#E8DDD6] space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                          <div className="flex items-center justify-between text-[9px] font-sans text-[#666666] font-bold uppercase tracking-wider px-0.5">
                            <span>PILIH LOKASI STUDIO CETAK:</span>
                            <span className="text-[8.5px] text-[#6E856C] font-mono bg-[#FDFBF7] px-1.5 py-0.5 rounded border border-[#E8DDD6]">08:00 - 21:00</span>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            {/* Opsi Studio 1 */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                localStorage.setItem('alviero_expanded_service', 'cetak');
                                if (onSelectCategory) {
                                  onSelectCategory('bingkai-album', 'cabang-1');
                                } else {
                                  onSelectBranch('cabang-1');
                                }
                              }}
                              className="p-2 sm:p-2.5 rounded-xl bg-[#FDFBF7] hover:bg-[#1E1E1E] text-[#3A3A3A] hover:text-white border border-[#E8DDD6] hover:border-[#1E1E1E] transition-all flex items-center justify-between gap-2 shadow-xs group/c1 cursor-pointer active:scale-98 text-left"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[8px] font-mono font-bold bg-[#A9BCA7] text-[#1E1E1E] px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    Studio 1
                                  </span>
                                  <span className="font-serif font-bold text-xs tracking-wide">Junrejo</span>
                                </div>
                                <p className="text-[9.5px] text-[#777777] group-hover/c1:text-stone-300 truncate mt-0.5">
                                  {studio1Branch.address || 'Junrejo, Kota Batu'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 text-[10.5px] font-serif font-bold text-[#6E856C] group-hover/c1:text-[#A9BCA7] shrink-0">
                                <span>Buka</span>
                                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2] group-hover/c1:translate-x-0.5 group-hover/c1:-translate-y-0.5 transition-transform" />
                              </div>
                            </button>

                            {/* Opsi Studio 2 */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                localStorage.setItem('alviero_expanded_service', 'cetak');
                                if (onSelectCategory) {
                                  onSelectCategory('bingkai-album', 'cabang-2');
                                } else {
                                  onSelectBranch('cabang-2');
                                }
                              }}
                              className="p-2 sm:p-2.5 rounded-xl bg-[#FDFBF7] hover:bg-[#1E1E1E] text-[#3A3A3A] hover:text-white border border-[#E8DDD6] hover:border-[#1E1E1E] transition-all flex items-center justify-between gap-2 shadow-xs group/c2 cursor-pointer active:scale-98 text-left"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[8px] font-mono font-bold bg-[#A9BCA7] text-[#1E1E1E] px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    Studio 2
                                  </span>
                                  <span className="font-serif font-bold text-xs tracking-wide">Dinoyo</span>
                                </div>
                                <p className="text-[9.5px] text-[#777777] group-hover/c2:text-stone-300 truncate mt-0.5">
                                  {studio2Branch.address || 'Dinoyo, Kota Malang'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 text-[10.5px] font-serif font-bold text-[#6E856C] group-hover/c2:text-[#A9BCA7] shrink-0">
                                <span>Buka</span>
                                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2] group-hover/c2:translate-x-0.5 group-hover/c2:-translate-y-0.5 transition-transform" />
                              </div>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  )}

                  {/* 4. Wedding & Prewedding - (#ab8a77) */}
                  {isWeddingVisible && (
                  <div
                    className={`flex w-full flex-col justify-between rounded-xl sm:rounded-2xl p-3 sm:p-3.5 bg-[#ab8a77] hover:bg-[#9c7b69] border border-[#9c7b69] transition-all duration-300 text-left relative overflow-hidden shadow-xs hover:shadow-md text-white ${isWeddingCardExpanded
                      ? 'ring-2 ring-white/40 shadow-md'
                      : ''
                      }`}
                  >
                    {/* Card Top: Medallion Icon, Title + Jewel Badge, Description */}
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/95 border border-white/40 text-[#ab8a77] flex items-center justify-center shrink-0 shadow-2xs">
                        <HeartHandshake className="w-4 h-4 stroke-[1.8] text-[#ab8a77]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <h4 className="font-serif font-bold text-xs sm:text-[13px] text-white tracking-wider uppercase truncate">
                            WEDDING &amp; PREWEDDING
                          </h4>
                          <span className="text-[7.5px] sm:text-[8px] font-mono font-bold uppercase tracking-[0.15em] px-2 py-0.5 rounded-full bg-white/20 text-white border border-white/30 shrink-0 shadow-2xs">
                            Suite
                          </span>
                        </div>
                        <p className="text-[10px] sm:text-[11px] font-sans text-[#f3f2ed] font-medium truncate mt-0.5">
                          Prewedding Outdoor/Studio, Akad &amp; Resepsi
                        </p>
                      </div>
                    </div>

                    {/* Card Bottom: White Luxury Studio Selector Button */}
                    <div className="mt-2.5 pt-2 border-t border-white/20">
                      <button
                        type="button"
                        onClick={toggleWedding}
                        className={`w-full py-1.5 sm:py-2 px-3 rounded-lg border text-[10.5px] sm:text-[11px] font-serif font-bold uppercase tracking-[0.12em] flex items-center justify-between transition-all duration-200 cursor-pointer shadow-xs ${isWeddingCardExpanded
                          ? 'bg-[#FDFBF7] text-[#1E1E1E] border-white ring-1 ring-white/30 shadow-inner'
                          : 'bg-white hover:bg-[#FAF7F2] text-[#3A3A3A] border-white'
                          }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#6E856C]" />
                          <span>{isWeddingCardExpanded ? 'Tutup Pilihan Studio' : 'Pilih Studio'}</span>
                        </span>
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 text-[#555555] ${isWeddingCardExpanded ? 'rotate-180' : ''}`} />
                      </button>

                      {/* Drawer Pilihan Studio untuk Wedding */}
                      {isWeddingCardExpanded && (
                        <div className="mt-2.5 pt-2 border-t border-[#E8DDD6] space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                          <div className="flex items-center justify-between text-[9px] font-sans text-[#666666] font-bold uppercase tracking-wider px-0.5">
                            <span>PILIH LOKASI STUDIO:</span>
                            <span className="text-[8.5px] text-[#6E856C] font-mono bg-[#FDFBF7] px-1.5 py-0.5 rounded border border-[#E8DDD6]">08:00 - 21:00</span>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            {/* Opsi Studio 1 */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                localStorage.setItem('alviero_expanded_service', 'wedding');
                                if (onSelectCategory) {
                                  onSelectCategory('wedding-package', 'cabang-1');
                                } else {
                                  onSelectBranch('cabang-1');
                                }
                              }}
                              className="p-2 sm:p-2.5 rounded-xl bg-[#FDFBF7] hover:bg-[#1E1E1E] text-[#3A3A3A] hover:text-white border border-[#E8DDD6] hover:border-[#1E1E1E] transition-all flex items-center justify-between gap-2 shadow-xs group/w1 cursor-pointer active:scale-98 text-left"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[8px] font-mono font-bold bg-[#A9BCA7] text-[#1E1E1E] px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    Studio 1
                                  </span>
                                  <span className="font-serif font-bold text-xs tracking-wide">Junrejo</span>
                                </div>
                                <p className="text-[9.5px] text-[#777777] group-hover/w1:text-stone-300 truncate mt-0.5">
                                  {studio1Branch.address || 'Junrejo, Kota Batu'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 text-[10.5px] font-serif font-bold text-[#6E856C] group-hover/w1:text-[#A9BCA7] shrink-0">
                                <span>Buka</span>
                                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2] group-hover/w1:translate-x-0.5 group-hover/w1:-translate-y-0.5 transition-transform" />
                              </div>
                            </button>

                            {/* Opsi Studio 2 */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                localStorage.setItem('alviero_expanded_service', 'wedding');
                                if (onSelectCategory) {
                                  onSelectCategory('wedding-package', 'cabang-2');
                                } else {
                                  onSelectBranch('cabang-2');
                                }
                              }}
                              className="p-2 sm:p-2.5 rounded-xl bg-[#FDFBF7] hover:bg-[#1E1E1E] text-[#3A3A3A] hover:text-white border border-[#E8DDD6] hover:border-[#1E1E1E] transition-all flex items-center justify-between gap-2 shadow-xs group/w2 cursor-pointer active:scale-98 text-left"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[8px] font-mono font-bold bg-[#A9BCA7] text-[#1E1E1E] px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    Studio 2
                                  </span>
                                  <span className="font-serif font-bold text-xs tracking-wide">Dinoyo</span>
                                </div>
                                <p className="text-[9.5px] text-[#777777] group-hover/w2:text-stone-300 truncate mt-0.5">
                                  {studio2Branch.address || 'Dinoyo, Kota Malang'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 text-[10.5px] font-serif font-bold text-[#6E856C] group-hover/w2:text-[#A9BCA7] shrink-0">
                                <span>Buka</span>
                                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2] group-hover/w2:translate-x-0.5 group-hover/w2:-translate-y-0.5 transition-transform" />
                              </div>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  )}

                  {/* 5. Event - (#f3f2ed) */}
                  {isEventVisible && (
                  <div
                    className={`flex w-full flex-col justify-between rounded-xl sm:rounded-2xl p-3 sm:p-3.5 bg-[#f3f2ed] hover:bg-[#e8e7e1] border border-[#e2ddd5] transition-all duration-300 text-left relative overflow-hidden shadow-xs hover:shadow-md ${isEventCardExpanded
                      ? 'ring-2 ring-[#3A3A3A]/20 shadow-md'
                      : ''
                      }`}
                  >
                    {/* Card Top: Medallion Icon, Title + Jewel Badge, Description */}
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white border border-[#e2ddd5] text-[#6E856C] flex items-center justify-center shrink-0 shadow-2xs">
                        <Calendar className="w-4 h-4 stroke-[1.8] text-[#6E856C]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <h4 className="font-serif font-bold text-xs sm:text-[13px] text-[#3A3A3A] tracking-wider uppercase truncate">
                            EVENT DOKUMENTASI
                          </h4>
                          <span className="text-[7.5px] sm:text-[8px] font-mono font-bold uppercase tracking-[0.15em] px-2 py-0.5 rounded-full bg-white text-[#6E856C] border border-[#e2ddd5] shrink-0 shadow-2xs">
                            Event
                          </span>
                        </div>
                        <p className="text-[10px] sm:text-[11px] font-sans text-[#666666] font-medium truncate mt-0.5">
                          Event Outdoor, Group, Travel &amp; Trip, Company Profile
                        </p>
                      </div>
                    </div>

                    {/* Card Bottom: White Luxury Studio Selector Button */}
                    <div className="mt-2.5 pt-2 border-t border-[#E8DDD6]">
                      <button
                        type="button"
                        onClick={toggleEvent}
                        className={`w-full py-1.5 sm:py-2 px-3 rounded-lg border text-[10.5px] sm:text-[11px] font-serif font-bold uppercase tracking-[0.12em] flex items-center justify-between transition-all duration-200 cursor-pointer shadow-xs ${isEventCardExpanded
                          ? 'bg-[#FDFBF7] text-[#1E1E1E] border-[#3A3A3A] ring-1 ring-[#3A3A3A]/20 shadow-inner'
                          : 'bg-white hover:bg-[#FAF7F2] text-[#3A3A3A] border-[#D8CDC5] hover:border-[#3A3A3A]'
                          }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#6E856C]" />
                          <span>{isEventCardExpanded ? 'Tutup Pilihan Studio' : 'Pilih Studio'}</span>
                        </span>
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 text-[#555555] ${isEventCardExpanded ? 'rotate-180' : ''}`} />
                      </button>

                      {/* Drawer Pilihan Studio untuk Event */}
                      {isEventCardExpanded && (
                        <div className="mt-2.5 pt-2 border-t border-[#E8DDD6] space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                          <div className="flex items-center justify-between text-[9px] font-sans text-[#666666] font-bold uppercase tracking-wider px-0.5">
                            <span>PILIH LOKASI STUDIO:</span>
                            <span className="text-[8.5px] text-[#6E856C] font-mono bg-[#FDFBF7] px-1.5 py-0.5 rounded border border-[#E8DDD6]">08:00 - 21:00</span>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            {/* Opsi Studio 1 */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                localStorage.setItem('alviero_expanded_service', 'event');
                                if (onSelectCategory) {
                                  onSelectCategory('event-dokumentasi', 'cabang-1');
                                } else {
                                  onSelectBranch('cabang-1');
                                }
                              }}
                              className="p-2 sm:p-2.5 rounded-xl bg-[#FDFBF7] hover:bg-[#1E1E1E] text-[#3A3A3A] hover:text-white border border-[#E8DDD6] hover:border-[#1E1E1E] transition-all flex items-center justify-between gap-2 shadow-xs group/e1 cursor-pointer active:scale-98 text-left"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[8px] font-mono font-bold bg-[#A9BCA7] text-[#1E1E1E] px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    Studio 1
                                  </span>
                                  <span className="font-serif font-bold text-xs tracking-wide">Junrejo</span>
                                </div>
                                <p className="text-[9.5px] text-[#777777] group-hover/e1:text-stone-300 truncate mt-0.5">
                                  {studio1Branch.address || 'Junrejo, Kota Batu'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 text-[10.5px] font-serif font-bold text-[#6E856C] group-hover/e1:text-[#A9BCA7] shrink-0">
                                <span>Buka</span>
                                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2] group-hover/e1:translate-x-0.5 group-hover/e1:-translate-y-0.5 transition-transform" />
                              </div>
                            </button>

                            {/* Opsi Studio 2 */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                localStorage.setItem('alviero_expanded_service', 'event');
                                if (onSelectCategory) {
                                  onSelectCategory('event-dokumentasi', 'cabang-2');
                                } else {
                                  onSelectBranch('cabang-2');
                                }
                              }}
                              className="p-2 sm:p-2.5 rounded-xl bg-[#FDFBF7] hover:bg-[#1E1E1E] text-[#3A3A3A] hover:text-white border border-[#E8DDD6] hover:border-[#1E1E1E] transition-all flex items-center justify-between gap-2 shadow-xs group/e2 cursor-pointer active:scale-98 text-left"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[8px] font-mono font-bold bg-[#A9BCA7] text-[#1E1E1E] px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    Studio 2
                                  </span>
                                  <span className="font-serif font-bold text-xs tracking-wide">Dinoyo</span>
                                </div>
                                <p className="text-[9.5px] text-[#777777] group-hover/e2:text-stone-300 truncate mt-0.5">
                                  {studio2Branch.address || 'Dinoyo, Kota Malang'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 text-[10.5px] font-serif font-bold text-[#6E856C] group-hover/e2:text-[#A9BCA7] shrink-0">
                                <span>Buka</span>
                                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2] group-hover/e2:translate-x-0.5 group-hover/e2:-translate-y-0.5 transition-transform" />
                              </div>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  )}

                  {/* 6. MUA, Kebaya, Hairdo & Hijabdo - (#ab8a77) */}
                  {isMuaVisible && (
                  <div
                    className={`flex w-full flex-col justify-between rounded-xl sm:rounded-2xl p-3 sm:p-3.5 bg-[#ab8a77] hover:bg-[#9c7b69] border border-[#9c7b69] transition-all duration-300 text-left relative overflow-hidden shadow-xs hover:shadow-md text-white ${isMuaCardExpanded
                      ? 'ring-2 ring-white/40 shadow-md'
                      : ''
                      }`}
                  >
                    {/* Card Top: Medallion Icon, Title + Jewel Badge, Description */}
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/95 border border-white/40 text-[#ab8a77] flex items-center justify-center shrink-0 shadow-2xs">
                        <Sparkles className="w-4 h-4 stroke-[1.8] text-[#ab8a77]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <h4 className="font-serif font-bold text-xs sm:text-[13px] text-white tracking-wider uppercase truncate">
                            MUA, KEBAYA &amp; HAIRDO
                          </h4>
                          <span className="text-[7.5px] sm:text-[8px] font-mono font-bold uppercase tracking-[0.15em] px-2 py-0.5 rounded-full bg-white/20 text-white border border-white/30 shrink-0 shadow-2xs">
                            Beauty
                          </span>
                        </div>
                        <p className="text-[10px] sm:text-[11px] font-sans text-[#f3f2ed] font-medium truncate mt-0.5">
                          Makeup, kebaya, hairdo &amp; hijabdo siap sesi foto
                        </p>
                      </div>
                    </div>

                    {/* Card Bottom: White Luxury Studio Selector Button */}
                    <div className="mt-2.5 pt-2 border-t border-white/20">
                      <button
                        type="button"
                        onClick={toggleMua}
                        className={`w-full py-1.5 sm:py-2 px-3 rounded-lg border text-[10.5px] sm:text-[11px] font-serif font-bold uppercase tracking-[0.12em] flex items-center justify-between transition-all duration-200 cursor-pointer shadow-xs ${isMuaCardExpanded
                          ? 'bg-[#FDFBF7] text-[#1E1E1E] border-white ring-1 ring-white/30 shadow-inner'
                          : 'bg-white hover:bg-[#FAF7F2] text-[#3A3A3A] border-white'
                          }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#6E856C]" />
                          <span>{isMuaCardExpanded ? 'Tutup Pilihan Studio' : 'Pilih Studio'}</span>
                        </span>
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 text-[#555555] ${isMuaCardExpanded ? 'rotate-180' : ''}`} />
                      </button>

                      {/* Drawer Pilihan Studio untuk MUA */}
                      {isMuaCardExpanded && (
                        <div className="mt-2.5 pt-2 border-t border-[#E8DDD6] space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                          <div className="flex items-center justify-between text-[9px] font-sans text-[#666666] font-bold uppercase tracking-wider px-0.5">
                            <span>PILIH LOKASI STUDIO / MUA:</span>
                            <span className="text-[8.5px] text-[#6E856C] font-mono bg-[#FDFBF7] px-1.5 py-0.5 rounded border border-[#E8DDD6]">08:00 - 21:00</span>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            {/* Opsi Studio 1 */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                localStorage.setItem('alviero_expanded_service', 'mua');
                                onOpenBeautyModal?.('Studio 1');
                                setIsMuaCardExpanded(false);
                              }}
                              className="p-2 sm:p-2.5 rounded-xl bg-[#FDFBF7] hover:bg-[#1E1E1E] text-[#3A3A3A] hover:text-white border border-[#E8DDD6] hover:border-[#1E1E1E] transition-all flex items-center justify-between gap-2 shadow-xs group/m1 cursor-pointer active:scale-98 text-left"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[8px] font-mono font-bold bg-[#A9BCA7] text-[#1E1E1E] px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    Studio 1
                                  </span>
                                  <span className="font-serif font-bold text-xs tracking-wide">Junrejo</span>
                                </div>
                                <p className="text-[9.5px] text-[#777777] group-hover/m1:text-stone-300 truncate mt-0.5">
                                  {studio1Branch.address || 'Junrejo, Kota Batu'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 text-[10.5px] font-serif font-bold text-[#6E856C] group-hover/m1:text-[#A9BCA7] shrink-0">
                                <span>Buka</span>
                                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2] group-hover/m1:translate-x-0.5 group-hover/m1:-translate-y-0.5 transition-transform" />
                              </div>
                            </button>

                            {/* Opsi Studio 2 */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                localStorage.setItem('alviero_expanded_service', 'mua');
                                onOpenBeautyModal?.('Studio 2');
                                setIsMuaCardExpanded(false);
                              }}
                              className="p-2 sm:p-2.5 rounded-xl bg-[#FDFBF7] hover:bg-[#1E1E1E] text-[#3A3A3A] hover:text-white border border-[#E8DDD6] hover:border-[#1E1E1E] transition-all flex items-center justify-between gap-2 shadow-xs group/m2 cursor-pointer active:scale-98 text-left"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[8px] font-mono font-bold bg-[#A9BCA7] text-[#1E1E1E] px-1.5 py-0.5 rounded tracking-wider uppercase">
                                    Studio 2
                                  </span>
                                  <span className="font-serif font-bold text-xs tracking-wide">Dinoyo</span>
                                </div>
                                <p className="text-[9.5px] text-[#777777] group-hover/m2:text-stone-300 truncate mt-0.5">
                                  {studio2Branch.address || 'Dinoyo, Kota Malang'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 text-[10.5px] font-serif font-bold text-[#6E856C] group-hover/m2:text-[#A9BCA7] shrink-0">
                                <span>Buka</span>
                                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2] group-hover/m2:translate-x-0.5 group-hover/m2:-translate-y-0.5 transition-transform" />
                              </div>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  )}

                </div>
              </div>

            </div>

          </div>
          )}

        </div>

        {/* LUXURY EDITORIAL DARK FOOTER */}
        <footer className="w-full bg-[#222222] text-[#F2E9E4] border-t border-[#3A3A3A] select-none">
          {/* Main Footer Row */}
          <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-12 py-8 sm:py-12 flex flex-col md:flex-row items-center justify-between gap-6">
            {/* Brand Logo / Text */}
            <div className="flex flex-col items-center md:items-start text-center md:text-left">
              <span className="font-serif font-black text-xl sm:text-2xl tracking-[0.25em] text-white uppercase">
                ALVIERO STUDIO
              </span>
              <span className="text-[10px] font-mono tracking-widest text-[#A9BCA7] uppercase mt-0.5">
                EST. MALANG • JAWA TIMUR
              </span>
            </div>

            {/* Studio Specialization Services */}
            <div className="text-center md:text-right font-sans text-xs text-stone-300 tracking-wider">
              <p className="font-medium text-stone-200">
                Photography <span className="text-[#A9BCA7] px-1">•</span> Videography <span className="text-[#A9BCA7] px-1">•</span> Creative Production
              </p>
              <p className="text-[11px] text-stone-400 mt-1">
                Studio 1 Junrejo & Studio 2 Dinoyo
              </p>
            </div>
          </div>

          {/* Sub-Footer Row */}
          <div className="border-t border-white/10 max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-12 py-4 sm:py-5 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-stone-300">
            {/* Copyright */}
            <div className="text-center md:text-left flex items-center justify-center md:justify-start gap-2.5 flex-wrap">
              <span>© {new Date().getFullYear()} Alviero Studio. All Rights Reserved.</span>
            </div>

            {/* Status Live Pill */}
            <div className={`px-3.5 py-1.5 border flex items-center gap-2 text-[10.5px] ${isOpen
              ? 'bg-[#1E2E1D] border-[#A9BCA7]/40'
              : 'bg-rose-950/80 border-rose-500/30'
              }`}>
              {isOpen ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#A9BCA7] animate-pulse"></span>
                  <span className="text-[#A9BCA7] font-medium tracking-wider uppercase text-[10px]">
                    Studio Buka Hari Ini • 08:00 - 21:00 WIB
                  </span>
                </>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse"></span>
                  <span className="text-rose-300 font-medium tracking-wider uppercase text-[10px]">
                    Studio Tutup • Buka Jam 08:00 - 21:00 WIB
                  </span>
                </>
              )}
            </div>

            {/* Quick Text Links with Logos / Icons */}
            <div className="flex items-center gap-4 sm:gap-6 font-sans text-[11px] text-stone-300 flex-wrap justify-center">
              <a
                href="https://instagram.com/alvierostudiofoto"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors group"
              >
                <Instagram className="w-3.5 h-3.5 text-[#A9BCA7] group-hover:text-white transition-colors shrink-0" />
                <span>Instagram</span>
              </a>
              <a
                href="https://tiktok.com/@alvierostudiofoto"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors group"
              >
                <svg className="w-3.5 h-3.5 fill-[#A9BCA7] group-hover:fill-white transition-colors shrink-0" viewBox="0 0 24 24">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.47 6.27 6.27 0 0 0 1.83-4.47V8.9a8.18 8.18 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-.83-.33z" />
                </svg>
                <span>Tiktok</span>
              </a>
              <a
                href="https://wa.me/6287777538164?text=Halo%20Admin%20Alviero%20Studio"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors group"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#A9BCA7] group-hover:text-white transition-colors shrink-0" />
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
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer group"
              >
                <MapPin className="w-3.5 h-3.5 text-[#A9BCA7] group-hover:text-white transition-colors shrink-0" />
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

      {/* Modal Sejarah Berdirinya Alviero Studio Foto */}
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setDevNoticeModal(null)}
        >
          <div
            className="w-full max-w-md bg-[#FDFBF7] rounded-3xl border border-[#E8DDD6] shadow-2xl p-6 sm:p-7 text-center relative overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setDevNoticeModal(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/80 hover:bg-stone-200 text-stone-600 flex items-center justify-center transition-colors cursor-pointer border border-[#E8DDD6]"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Icon Medallion */}
            <div className="w-16 h-16 rounded-2xl bg-[#EBF2EA] border border-[#CDE0CB] text-[#3D6345] flex items-center justify-center mx-auto mb-4 shadow-xs">
              <Sparkles className="w-8 h-8 stroke-[1.8]" />
            </div>

            {/* Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-bold font-mono tracking-widest uppercase bg-[#FAF0E6] text-[#8A5A36] border border-[#EAD5C3] mb-3">
              <span>⚠️ TAHAP PENGEMBANGAN</span>
            </div>

            {/* Heading */}
            <h3 className="text-xl sm:text-2xl font-serif font-black text-[#2A2A2A] tracking-tight leading-snug">
              {devNoticeModal.serviceName}
            </h3>
            <p className="text-xs font-serif font-semibold text-[#6E856C] mt-0.5">
              Alviero Studio — {devNoticeModal.branchName}
            </p>

            {/* Message Card */}
            <div className="bg-white rounded-2xl p-4 border border-[#EFE5DC] text-left text-xs font-century space-y-2 mt-4 text-[#3A3A3A] leading-relaxed shadow-2xs">
              <p>
                Mohon maaf, halaman katalog &amp; rincian paket untuk <strong>{devNoticeModal.serviceName}</strong> di <strong>{devNoticeModal.branchName}</strong> saat ini <strong>masih dalam tahap pengembangan</strong>.
              </p>
              <p className="text-[#666666]">
                Untuk konsultasi konsep foto, penawaran harga khusus, dan reservasi jadwal pemotretan, silakan langsung menghubungi nomor WhatsApp resmi Studio kami di bawah ini:
              </p>
              <div className="pt-2 border-t border-[#F2E9E4] flex items-center gap-2 text-[11px] text-[#2A2A2A]">
                <MapPin className="w-3.5 h-3.5 text-[#6E856C] shrink-0" />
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
  // Integrasi tombol Back fisik / Swipe Back HP untuk popup selector studio
  useMobileBackButton(isOpen && canDismiss, () => onClose?.(), 'branch-selector');

  if (!isOpen) return null;

  const handleChoose = (branchId: StudioBranch) => {
    onSelectBranch(branchId);
    if (onClose) onClose();
  };

  return (
    <div className="fixed inset-0 z-[72] bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fade-in">
      <div className="bg-[#FDFBF7] max-w-xl w-full rounded-2xl sm:rounded-3xl border border-[#E8DDD6] shadow-2xl overflow-hidden flex flex-col my-auto relative">

        {/* Minimalist Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8DDD6] bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FDFBF7] text-[#3A3A3A] flex items-center justify-center border border-[#E8DDD6] shadow-2xs">
              <MapPin className="w-5 h-5 stroke-[1.8] text-[#6E856C]" />
            </div>
            <div>
              <h3 className="font-serif text-sm sm:text-base font-bold tracking-[0.2em] text-[#3A3A3A] uppercase leading-none">
                PILIH LOKASI STUDIO
              </h3>
              <p className="text-[11px] font-sans text-[#666666] mt-1">
                Tentukan cabang studio foto yang ingin Anda kunjungi
              </p>
            </div>
          </div>

          {canDismiss && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-stone-100 hover:bg-[#3A3A3A] text-stone-600 hover:text-white flex items-center justify-center transition-colors cursor-pointer border border-[#E8DDD6]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Branch Cards */}
        <div className="p-4 sm:p-5 space-y-3 bg-[#FDFBF7] flex-1">
          {branches.map((branch: any) => {
            const isSelected = selectedBranch === branch.id;

            return (
              <div
                key={branch.id}
                onClick={() => handleChoose(branch.id)}
                className={`p-4 sm:p-5 rounded-2xl border transition-all duration-200 cursor-pointer relative group text-left ${isSelected
                  ? 'bg-white border-[#3A3A3A] ring-1 ring-[#3A3A3A] shadow-md'
                  : 'bg-[#FAF8F5] hover:bg-white border-[#E8DDD6] hover:border-[#3A3A3A] shadow-2xs'
                  }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    {/* Clean Left Icon Container */}
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-colors shadow-2xs ${isSelected ? 'bg-[#3A3A3A] text-white border-[#3A3A3A]' : 'bg-[#FDFBF7] text-[#3A3A3A] border-[#E8DDD6]'
                      }`}>
                      <MapPin className={`w-5 h-5 stroke-[1.8] ${isSelected ? 'text-[#A9BCA7]' : 'text-[#6E856C]'}`} />
                    </div>

                    {/* Main Studio Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-serif font-bold text-sm sm:text-base text-[#3A3A3A] uppercase tracking-wide">
                          {branch.name}
                        </h4>
                        <span className={`text-[9px] font-sans font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${isSelected ? 'bg-[#3A3A3A] text-white border-[#3A3A3A]' : 'bg-[#EBF2EA] text-[#6E856C] border-[#A9BCA7]'
                          }`}>
                          {branch.badge}
                        </span>
                      </div>

                      <p className="text-xs font-sans text-[#666666] font-normal leading-relaxed mt-1">
                        {branch.address}
                      </p>

                      {/* Fasilitas Cabang */}
                      <div className="flex items-center gap-2 mt-2.5 flex-wrap">
                        <span className="text-[10px] bg-white text-stone-700 px-2.5 py-0.5 rounded-full border border-[#E8DDD6] font-medium shadow-2xs">
                          ✓ Pro Studio Lighting
                        </span>
                        <span className="text-[10px] bg-white text-stone-700 px-2.5 py-0.5 rounded-full border border-[#E8DDD6] font-medium shadow-2xs">
                          ✓ 7+ Background
                        </span>
                        <span className="text-[10px] bg-white text-stone-700 px-2.5 py-0.5 rounded-full border border-[#E8DDD6] font-medium shadow-2xs">
                          ✓ Ruang AC
                        </span>
                      </div>

                      {/* Link Maps & Google Review */}
                      <div className="flex items-center gap-3 mt-2.5 flex-wrap">
                        <a
                          href={branch.mapsUrl || '#'}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[11px] font-sans font-semibold text-[#6E856C] hover:text-[#3A3A3A] underline underline-offset-2 transition-colors cursor-pointer"
                        >
                          <span>Petunjuk Arah Google Maps</span>
                          <span className="text-[10px]">↗</span>
                        </a>
                        {branch.reviewUrl && (
                          <a
                            href={branch.reviewUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[11px] font-sans font-semibold text-[#8C6D58] hover:text-[#3A3A3A] underline underline-offset-2 transition-colors cursor-pointer"
                          >
                            <span>Ulasan Google Maps</span>
                            <span className="text-[10px]">↗</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Radio Indicator */}
                  <div className="pt-1 shrink-0">
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${isSelected ? 'border-[#3A3A3A] bg-[#3A3A3A]' : 'border-stone-400 bg-transparent'
                      }`}>
                      {isSelected && <Check className="w-3.5 h-3.5 text-white stroke-[2.5]" />}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="p-3.5 bg-[#F2E9E4] border-t border-[#E8DDD6] text-center text-[11px] text-[#666666] font-medium">
          💡 Pilih salah satu studio untuk melihat pricelist dan katalog lengkap.
        </div>
      </div>
    </div>
  );
};
