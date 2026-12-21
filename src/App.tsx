import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { BranchSelectorModal, BranchSelectorLanding } from './components/BranchSelectorModal';
import type { ExtraCartItem } from './components/ExtraCheckoutModal';
import { StudioBranch } from './types';
import { PACKAGES } from './data/pricelistData';
import { useAutoHideScrollbar } from './hooks/useAutoHideScrollbar';
import { useMobileBackButton } from './hooks/useMobileBackButton';
import { useStudioConfig, getActivePhotoStripConfig, getActiveDisclaimer } from './utils/studioConfigManager';
import { readClientInvoiceHistory, CLIENT_INVOICES_UPDATED_EVENT } from './utils/downloadBookingInvoice';

// Helper React.lazy dengan proteksi auto-retry jika chunk lama 404 setelah redeploy Vercel
function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  chunkKey: string
) {
  return lazy(async () => {
    try {
      const mod = await factory();
      try {
        sessionStorage.removeItem(`hamasapict_chunk_retry_${chunkKey}`);
      } catch {}
      return mod;
    } catch (err) {
      let alreadyRetried = false;
      try {
        alreadyRetried = sessionStorage.getItem(`hamasapict_chunk_retry_${chunkKey}`) === '1';
        if (!alreadyRetried) {
          sessionStorage.setItem(`hamasapict_chunk_retry_${chunkKey}`, '1');
        }
      } catch {}
      if (!alreadyRetried && typeof window !== 'undefined') {
        window.location.reload();
        return new Promise<{ default: T }>(() => {});
      }
      throw err;
    }
  });
}

// Code-splitting (React.lazy + auto-retry) untuk komponen & modal berat agar muat awal di mobile jauh lebih cepat
const loadBookingCalculator = () => import('./components/BookingCalculator').then(m => ({ default: m.BookingCalculator }));
const PricelistViewer = lazyWithRetry(() => import('./components/PricelistViewer').then(m => ({ default: m.PricelistViewer })), 'pricelist');
const PhotoStripCustomizer = lazyWithRetry(() => import('./components/PhotoStripCustomizer').then(m => ({ default: m.PhotoStripCustomizer })), 'strip');
const StudioInfoAndRules = lazyWithRetry(() => import('./components/StudioInfoAndRules').then(m => ({ default: m.StudioInfoAndRules })), 'rules');
const BookingCalculator = lazyWithRetry(loadBookingCalculator, 'booking');
const DisclaimerModal = lazyWithRetry(() => import('./components/DisclaimerModal').then(m => ({ default: m.DisclaimerModal })), 'disclaimer');
const MUAPricelistModal = lazyWithRetry(() => import('./components/MUAPricelistModal').then(m => ({ default: m.MUAPricelistModal })), 'mua');
const ExtraCheckoutModal = lazyWithRetry(() => import('./components/ExtraCheckoutModal').then(m => ({ default: m.ExtraCheckoutModal })), 'extra');
const ClientInvoiceHistoryModal = lazyWithRetry(() => import('./components/ClientInvoiceHistoryModal').then(m => ({ default: m.ClientInvoiceHistoryModal })), 'client-invoice');

// Nomor WhatsApp Admin Studio 1 dalam format internasional tanpa tanda plus.
const ADMIN_STUDIO_1_WA = '6287777538164';
const ADMIN_STUDIO_2_WA = '6285168879214';

export default function App() {
  const studioConfig = useStudioConfig();

  useAutoHideScrollbar();

  const stripConfig = useMemo(() => getActivePhotoStripConfig(studioConfig), [studioConfig]);
  const [activeTab, setActiveTab] = useState<string>('katalog');

  useEffect(() => {
    if (activeTab === 'strip-builder' && stripConfig.active === false) {
      setActiveTab('katalog');
    }
  }, [activeTab, stripConfig.active]);
  const [isBookingOpen, setIsBookingOpen] = useState<boolean>(false);
  const [isInvoiceHistoryOpen, setIsInvoiceHistoryOpen] = useState<boolean>(false);
  const [savedInvoiceCount, setSavedInvoiceCount] = useState<number>(() => readClientInvoiceHistory().length);

  useEffect(() => {
    const syncInvoiceCount = () => setSavedInvoiceCount(readClientInvoiceHistory().length);
    window.addEventListener(CLIENT_INVOICES_UPDATED_EVENT, syncInvoiceCount);
    window.addEventListener('storage', syncInvoiceCount);
    return () => {
      window.removeEventListener(CLIENT_INVOICES_UPDATED_EVENT, syncInvoiceCount);
      window.removeEventListener('storage', syncInvoiceCount);
    };
  }, []);
  const [isDisclaimerModalOpen, setIsDisclaimerModalOpen] = useState<boolean>(false);
  const [pendingBookingPackageId, setPendingBookingPackageId] = useState<string | undefined>();
  const [preselectedPackageId, setPreselectedPackageId] = useState<string | undefined>();
  const [preselectedBackdropId, setPreselectedBackdropId] = useState<string | undefined>();
  const [preselectedFrameId, setPreselectedFrameId] = useState<string | undefined>();
  const [initialPromoCode, setInitialPromoCode] = useState<string | undefined>();

  const activeDisclaimer = useMemo(() => getActiveDisclaimer(studioConfig), [studioConfig]);

  const pendingBookingPackageName = useMemo(() => {
    if (!pendingBookingPackageId) return undefined;
    const sp = ((studioConfig as any)?.studioPackages || (studioConfig as any)?.indoorPackages || []) as any[];
    const bp = ((studioConfig as any)?.bundlingPackages || []) as any[];
    const op = ((studioConfig as any)?.outdoorPackages || []) as any[];
    const found = [...PACKAGES, ...sp, ...bp, ...op].find((p: any) => p && p.id === pendingBookingPackageId);
    return found?.name || found?.title || undefined;
  }, [pendingBookingPackageId, studioConfig]);

  // Controls whether user is on the Branch Landing Page (Gambar 1) or has entered a branch's catalog (Gambar 2)
  const [hasEnteredBranch, setHasEnteredBranch] = useState<boolean>(false);
  const [initialMenuCategory, setInitialMenuCategory] = useState<string | undefined>();
  const [initialCatalogTab, setInitialCatalogTab] = useState<'menu' | 'gallery' | 'guide'>('menu');

  // Selalu scroll halaman ke paling atas saat berganti halaman / tab
  useEffect(() => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    } catch {
      window.scrollTo(0, 0);
    }
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    const timer = setTimeout(() => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }, 15);
    return () => clearTimeout(timer);
  }, [activeTab, hasEnteredBranch]);

  // Studio Branch Selection State
  const [selectedBranch, setSelectedBranch] = useState<StudioBranch>(() => {
    const saved = localStorage.getItem('hamasapict_selected_branch');
    return (saved === 'cabang-2' ? 'cabang-2' : 'cabang-1') as StudioBranch;
  });

  const [isBranchModalOpen, setIsBranchModalOpen] = useState<boolean>(false);
  const [isBeautyModalOpen, setIsBeautyModalOpen] = useState<boolean>(false);
  const [selectedMuaStudio, setSelectedMuaStudio] = useState<'Studio 1' | 'Studio 2'>(() => {
    const saved = localStorage.getItem('hamasapict_selected_mua_studio');
    if (saved === 'Studio 2' || saved === 'Studio 1') return saved;
    const savedBranch = localStorage.getItem('hamasapict_selected_branch');
    return savedBranch === 'cabang-2' ? 'Studio 2' : 'Studio 1';
  });

  const [extraCart, setExtraCart] = useState<ExtraCartItem[]>(() => {
    try {
      const saved = localStorage.getItem('hamasapict_extra_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const extraCartCount = useMemo(() => extraCart.reduce((sum, item) => sum + (item?.qty || 1), 0), [extraCart]);

  const [isExtraCheckoutOpen, setIsExtraCheckoutOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem('hamasapict_extra_checkout_open') === 'true';
    } catch {
      return false;
    }
  });

  // Sync extra cart and checkout modal open state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('hamasapict_extra_cart', JSON.stringify(extraCart));
    } catch (e) {
      console.warn('Failed to save extraCart to localStorage', e);
    }
  }, [extraCart]);

  useEffect(() => {
    try {
      localStorage.setItem('hamasapict_extra_checkout_open', isExtraCheckoutOpen ? 'true' : 'false');
    } catch {}
  }, [isExtraCheckoutOpen]);

  useEffect(() => {
    try {
      localStorage.setItem('hamasapict_selected_mua_studio', selectedMuaStudio);
    } catch {}
  }, [selectedMuaStudio]);

  const handleAddExtraItem = (item: ExtraCartItem) => {
    setExtraCart((prev) => {
      const existing = prev.find((entry) => entry.id === item.id);
      if (existing) {
        return prev.map((entry) =>
          entry.id === item.id ? { ...entry, qty: entry.qty + item.qty } : entry
        );
      }
      return [...prev, item];
    });
  };

  const handleUpdateExtraQty = (id: string, nextQty: number) => {
    setExtraCart((prev) =>
      prev
        .map((entry) => (entry.id === id ? { ...entry, qty: Math.max(nextQty, 1) } : entry))
        .filter((entry) => entry.qty > 0)
    );
  };

  const handleRemoveExtraItem = (id: string) => {
    setExtraCart((prev) => prev.filter((entry) => entry.id !== id));
  };

  const handleExtraCheckoutSubmit = (payload: {
    invoiceNo?: string;
    items: ExtraCartItem[];
    selectedStudio?: 'Studio 1' | 'Studio 2';
    selectedDate: string;
    selectedTime: string;
    pickupNote: string;
    customerName: string;
    customerPhone: string;
    customerInstagram: string;
    paymentType: 'dp' | 'full';
    paymentMethod: 'qris' | 'bca';
    paymentAmount: number;
    total: number;
  }) => {
    const targetStudio = payload.selectedStudio || selectedMuaStudio;
    const cartDetailsString = payload.items
      .map((item) => `- ${item.qty}x ${item.itemName}${item.vendor ? ` ${item.vendor}` : ''}`)
      .join('\n');
    const paymentOption = payload.paymentType === 'dp' ? `DP 50% (Rp ${payload.paymentAmount.toLocaleString('id-ID')})` : `Lunas/Full (Rp ${payload.total.toLocaleString('id-ID')})`;
    const paymentMethod = payload.paymentMethod.toUpperCase();
    const branches = Array.isArray((studioConfig as any)?.branches) ? (studioConfig as any).branches : [];
    const studio1Wa = branches.find((b: any) => b.id === 'cabang-1')?.whatsappNumber || ADMIN_STUDIO_1_WA;
    const studio2Wa = branches.find((b: any) => b.id === 'cabang-2')?.whatsappNumber || ADMIN_STUDIO_2_WA;
    const targetWaNumber = targetStudio === 'Studio 2' ? studio2Wa : studio1Wa;

    const lines: string[] = [];
    lines.push(`Halo Admin ${targetStudio} Hamasa.Pict, saya ingin memproses pesanan layanan ekstra (MUA, Kebaya, Hairdo / Cetak).`);
    if (payload.invoiceNo) {
      lines.push(`*NO. INVOICE:* *${payload.invoiceNo}*`);
    }
    lines.push('');
    lines.push('*DATA PEMESAN:*');
    lines.push(`• Nama: ${payload.customerName}`);
    lines.push(`• WA: ${payload.customerPhone}`);
    lines.push(`• IG: ${payload.customerInstagram || '-'}`);
    lines.push('');
    lines.push('*RINCIAN PESANAN:*');
    lines.push(cartDetailsString);
    lines.push('');
    lines.push('*JADWAL & PENGAMBILAN:*');
    lines.push(`• Studio Tujuan: ${targetStudio}`);
    lines.push(`• Tanggal: ${payload.selectedDate}`);
    lines.push(`• Jam: ${payload.selectedTime} WIB`);
    lines.push(`• Catatan/Lokasi: ${payload.pickupNote || 'Belum diisi'}`);
    lines.push('');
    lines.push('*RINCIAN PEMBAYARAN:*');
    lines.push(`• Total Tagihan: *Rp ${payload.total.toLocaleString('id-ID')}*`);
    lines.push(`• Pembayaran: ${paymentOption}`);
    lines.push(`• Metode: ${paymentMethod}`);
    lines.push('');
    lines.push('Berikut saya lampirkan E-Invoice & bukti transfer pembayarannya. Mohon dikonfirmasi ya min. Terima kasih!');

    const encodedText = encodeURIComponent(lines.join('\n'));
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${targetWaNumber}&text=${encodedText}`;
    setExtraCart([]);
    setIsBeautyModalOpen(false);
    // JANGAN tutup isExtraCheckoutOpen di sini agar pop-up E-Invoice (wajib unduh sebelum buka WA) tetap tampil!
    try {
      localStorage.removeItem('hamasapict_extra_cart');
      localStorage.removeItem('hamasapict_extra_checkout_form');
    } catch {}
    return whatsappUrl;
  };

  const handleSelectBranch = (branch: StudioBranch) => {
    setSelectedBranch(branch);
    setSelectedMuaStudio(branch === 'cabang-2' ? 'Studio 2' : 'Studio 1');
    setInitialMenuCategory(undefined);
    setInitialCatalogTab('menu');
    localStorage.setItem('hamasapict_selected_branch', branch);
    localStorage.setItem('hamasapict_selected_mua_studio', branch === 'cabang-2' ? 'Studio 2' : 'Studio 1');
    setHasEnteredBranch(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategoryFromLanding = (category: string, branch?: StudioBranch) => {
    if (branch) {
      setSelectedBranch(branch);
      localStorage.setItem('hamasapict_selected_branch', branch);
    }
    if (category === 'bingkai-album' && branch) {
      setSelectedMuaStudio(branch === 'cabang-2' ? 'Studio 2' : 'Studio 1');
    }
    setInitialMenuCategory(category);
    setInitialCatalogTab('menu');
    setHasEnteredBranch(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateToFacilities = (branch?: StudioBranch) => {
    if (branch) {
      setSelectedBranch(branch);
      setSelectedMuaStudio(branch === 'cabang-2' ? 'Studio 2' : 'Studio 1');
      localStorage.setItem('hamasapict_selected_branch', branch);
      localStorage.setItem('hamasapict_selected_mua_studio', branch === 'cabang-2' ? 'Studio 2' : 'Studio 1');
    }
    setHasEnteredBranch(true);
    setInitialMenuCategory(undefined);
    setInitialCatalogTab('gallery');
    setActiveTab('katalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenBranchModal = () => {
    setIsBranchModalOpen(true);
  };

  const handleBackToLanding = (targetSectionId?: string) => {
    setHasEnteredBranch(false);
    setInitialMenuCategory(undefined);
    setActiveTab('katalog');
    if (targetSectionId) {
      setTimeout(() => {
        const el = document.getElementById(targetSectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 100);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNavigateToPricelist = () => {
    setActiveTab('katalog');
    if (!hasEnteredBranch) {
      setTimeout(() => {
        document.getElementById('section-services')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenBookingWithPackage = (packageId: string) => {
    setPendingBookingPackageId(packageId);
    setIsDisclaimerModalOpen(true);
  };

  // Preload chunk BookingCalculator secara diam-diam saat user membaca Disclaimer agar klik "Paham" terbuka instan (0ms)
  useEffect(() => {
    if (isDisclaimerModalOpen) {
      loadBookingCalculator().catch(() => {});
    }
  }, [isDisclaimerModalOpen]);

  const handleConfirmDisclaimer = () => {
    const targetPackageId = pendingBookingPackageId;
    setIsDisclaimerModalOpen(false);
    setPreselectedPackageId(targetPackageId);
    setIsBookingOpen(true);
  };

  const handleCloseDisclaimer = () => {
    setIsDisclaimerModalOpen(false);
    setPendingBookingPackageId(undefined);
    setInitialPromoCode(undefined);
  };

  const handleOpenBookingWithPromo = (promoCode?: string, packageId?: string, targetBranch?: StudioBranch) => {
    if (targetBranch) {
      setSelectedBranch(targetBranch);
      setSelectedMuaStudio(targetBranch === 'cabang-2' ? 'Studio 2' : 'Studio 1');
      localStorage.setItem('hamasapict_selected_branch', targetBranch);
      localStorage.setItem('hamasapict_selected_mua_studio', targetBranch === 'cabang-2' ? 'Studio 2' : 'Studio 1');
    }
    if (promoCode) {
      setInitialPromoCode(promoCode);
    } else {
      setInitialPromoCode(undefined);
    }
    if (packageId) {
      setPendingBookingPackageId(packageId);
    } else {
      setPendingBookingPackageId(undefined);
    }
    setIsDisclaimerModalOpen(true);
  };

  const handleDirectOpenBooking = () => {
    setPendingBookingPackageId(undefined);
    setInitialPromoCode(undefined);
    setIsDisclaimerModalOpen(true);
  };

  // =========================================================================
  // INTEGRASI HARDWARE BACK BUTTON / SWIPE BACK MOBILE (NATIVE PWA EXPERIENCE)
  // =========================================================================
  // 1. Jika modal MUA / Beauty aktif, tutup modal saat ditekan Back
  useMobileBackButton(isBeautyModalOpen, () => setIsBeautyModalOpen(false), 'mua-modal');
  // 2. Jika modal Extra Checkout aktif, tutup modal saat ditekan Back
  useMobileBackButton(isExtraCheckoutOpen, () => setIsExtraCheckoutOpen(false), 'extra-checkout-modal');
  // 3. Jika user sedang membuka katalog cabang, kembali ke halaman utama pemilihan studio
  useMobileBackButton(hasEnteredBranch, () => handleBackToLanding(), 'branch-catalog');
  // 4. Jika user sedang membuka tab selain 'katalog' (Strip / Lokasi), kembali ke tab utama katalog
  useMobileBackButton(activeTab !== 'katalog', () => setActiveTab('katalog'), 'main-tab');

  return (
    <div className="min-h-screen bg-[#EFE8DD] text-[#2D2A26] font-libre flex flex-col selection:bg-[#8DA4B8] selection:text-white pb-20 md:pb-0">
      {/* Top Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedBranch={selectedBranch}
        onOpenBranchModal={handleOpenBranchModal}
        onOpenBooking={handleDirectOpenBooking}
        onBackToLanding={handleBackToLanding}
        onNavigateToPricelist={handleNavigateToPricelist}
      />

      {/* Main View Area */}
      <main className="flex-1 pb-2 sm:pb-8">
        <Suspense
          fallback={
            <div className="min-h-[55vh] flex items-center justify-center p-8">
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="w-8 h-8 rounded-full border-2 border-[#A9BCA7] border-t-[#3A3A3A] animate-spin" />
                <span className="text-xs font-serif tracking-wider text-stone-500 uppercase">Memuat Hamasa.Pict...</span>
              </div>
            </div>
          }
        >
        {(activeTab === 'katalog' || activeTab === 'pricelist-sheets') && (
          !hasEnteredBranch ? (
            /* Gambar 1: Halaman Utama Pilih Lokasi Studio & Layanan Khusus */
            <BranchSelectorLanding
              selectedBranch={selectedBranch}
              onSelectBranch={handleSelectBranch}
              onSelectCategory={handleSelectCategoryFromLanding}
              onOpenBooking={handleOpenBookingWithPromo}
              onOpenBeautyModal={(studio) => {
                setSelectedMuaStudio(studio);
                setIsBeautyModalOpen(true);
              }}
              onNavigateToLocation={() => {
                setActiveTab('rules');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          ) : (
            /* Gambar 2: Menu Pricelist & Bio-Link Cabang Terpilih */
            <PricelistViewer
              selectedBranch={selectedBranch}
              initialTab={initialCatalogTab}
              initialCategory={initialMenuCategory}
              onOpenBranchModal={handleOpenBranchModal}
              onBackToLanding={handleBackToLanding}
              onSelectPackageForBooking={handleOpenBookingWithPackage}
              onNavigateToRules={() => {
                setInitialCatalogTab('guide');
                setActiveTab('katalog');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onNavigateToTab={(tab) => {
                setActiveTab(tab);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenBooking={handleDirectOpenBooking}
              onOpenBeautyModal={() => setIsBeautyModalOpen(true)}
            />
          )
        )}

        {activeTab === 'strip-builder' && (
          <PhotoStripCustomizer />
        )}

        {activeTab === 'rules' && (
          <StudioInfoAndRules
            selectedBranch={selectedBranch}
            onNavigateToFacilities={handleNavigateToFacilities}
          />
        )}
        </Suspense>
      </main>

      {/* Floating Bottom Navigation Bar for Mobile */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenBooking={handleDirectOpenBooking}
        onBackToLanding={handleBackToLanding}
        onNavigateToPricelist={handleNavigateToPricelist}
        extraCartCount={extraCartCount}
        onOpenExtraCheckout={() => setIsExtraCheckoutOpen(true)}
      />

      {/* Lazy-Loaded Modals (masing-masing punya Suspense terisolasi & overlay loading agar transisi selalu mulus) */}
      {/* Disclaimer Agreement Modal */}
      {isDisclaimerModalOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl px-6 py-4 border border-[#E8DDD6] shadow-xl flex items-center gap-3">
                <div className="w-5 h-5 rounded-full border-2 border-[#A9BCA7] border-t-[#3A3A3A] animate-spin" />
                <span className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider">Membuka Ketentuan...</span>
              </div>
            </div>
          }
        >
          <DisclaimerModal
            isOpen={isDisclaimerModalOpen}
            onClose={handleCloseDisclaimer}
            onConfirm={handleConfirmDisclaimer}
            selectedPackageName={pendingBookingPackageName}
            selectedBranch={selectedBranch}
            disclaimerData={activeDisclaimer}
          />
        </Suspense>
      )}

      {/* Booking Modal */}
      {isBookingOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-[65] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl px-6 py-5 border border-[#E8DDD6] shadow-2xl flex items-center gap-3.5">
                <div className="w-6 h-6 rounded-full border-2 border-[#A9BCA7] border-t-[#3A3A3A] animate-spin shrink-0" />
                <div>
                  <div className="text-xs font-serif font-bold text-[#3A3A3A] uppercase tracking-wider">Membuka Form Reservasi...</div>
                  <div className="text-[11px] font-sans text-stone-500">Menyiapkan jadwal &amp; kalkulator booking</div>
                </div>
              </div>
            </div>
          }
        >
          <BookingCalculator
            isOpen={isBookingOpen}
            onClose={() => {
              setIsBookingOpen(false);
              setInitialPromoCode(undefined);
            }}
            selectedBranch={selectedBranch}
            onSelectBranch={handleSelectBranch}
            onOpenBranchModal={() => setIsBranchModalOpen(true)}
            preselectedPackageId={preselectedPackageId}
            preselectedBackdropId={preselectedBackdropId}
            preselectedFrameId={preselectedFrameId}
            initialPromoCode={initialPromoCode}
          />
        </Suspense>
      )}

      {/* Branch Selector Modal (Popup inside Booking Calculator or Header) */}
      <BranchSelectorModal
        isOpen={isBranchModalOpen}
        selectedBranch={selectedBranch}
        onSelectBranch={(branch) => {
          handleSelectBranch(branch);
          setIsBranchModalOpen(false);
        }}
        onClose={() => setIsBranchModalOpen(false)}
        canDismiss={true}
      />

      {isBeautyModalOpen && (
        <Suspense fallback={null}>
          <MUAPricelistModal
            isOpen={isBeautyModalOpen}
            onClose={() => setIsBeautyModalOpen(false)}
            cartItems={extraCart}
            onAddExtraItem={handleAddExtraItem}
            onRemoveExtraItem={handleRemoveExtraItem}
            onUpdateQty={handleUpdateExtraQty}
            onOpenExtraCheckout={() => setIsExtraCheckoutOpen(true)}
          />
        </Suspense>
      )}

      {isExtraCheckoutOpen && (
        <Suspense fallback={null}>
          <ExtraCheckoutModal
            isOpen={isExtraCheckoutOpen}
            items={extraCart}
            onClose={() => setIsExtraCheckoutOpen(false)}
            onUpdateQty={handleUpdateExtraQty}
            onRemoveItem={handleRemoveExtraItem}
            selectedMuaStudio={selectedMuaStudio}
            onSelectStudio={(studio) => setSelectedMuaStudio(studio)}
            onSubmit={handleExtraCheckoutSubmit}
          />
        </Suspense>
      )}

      {isInvoiceHistoryOpen && (
        <Suspense fallback={null}>
          <ClientInvoiceHistoryModal
            isOpen={isInvoiceHistoryOpen}
            onClose={() => setIsInvoiceHistoryOpen(false)}
          />
        </Suspense>
      )}

      {/* Tombol Akses Cepat E-Invoice Tersimpan (otomatis muncul jika perangkat memiliki riwayat booking, tahan refresh) */}
      {savedInvoiceCount > 0 && !isBookingOpen && !isExtraCheckoutOpen && !isBeautyModalOpen && !isInvoiceHistoryOpen && (
        <button
          type="button"
          onClick={() => setIsInvoiceHistoryOpen(true)}
          className="fixed bottom-[76px] left-3 md:bottom-5 md:left-5 z-[84] inline-flex items-center gap-2 rounded-full bg-[#2A2A2A] hover:bg-[#1E1E1E] text-white border border-[#A9BCA7]/50 px-3.5 py-2.5 shadow-[0_14px_32px_rgba(0,0,0,0.28)] transition-all active:scale-95 cursor-pointer"
          aria-label="Lihat E-Invoice Booking Saya"
        >
          <span className="w-6 h-6 rounded-full bg-[#A9BCA7]/20 text-[#A9BCA7] flex items-center justify-center text-xs shrink-0">
            🧾
          </span>
          <span className="text-[11px] font-serif font-bold tracking-wide whitespace-nowrap">
            E-Invoice Saya ({savedInvoiceCount})
          </span>
        </button>
      )}

      {extraCart.length > 0 && (
        <button
          type="button"
          onClick={() => setIsExtraCheckoutOpen(true)}
          className="hidden md:flex fixed bottom-5 right-5 z-[85] items-center gap-3 rounded-full bg-[#2D2D2D] px-4 py-3 text-white shadow-[0_18px_40px_rgba(0,0,0,0.26)] transition hover:bg-[#1e1e1e]"
          aria-label="Lihat keranjang tambahan"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[#A9BCA7]">
            🛒
          </span>
          <span className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-[0.18em]">
            {extraCartCount} item
          </span>
        </button>
      )}
    </div>
  );
}
