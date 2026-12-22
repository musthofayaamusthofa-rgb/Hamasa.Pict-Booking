import React, { useState } from 'react';
import { Camera, Layers, MapPin, X, ShoppingBag } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { STUDIO_BRANCHES } from '../data/pricelistData';
import { useMobileBackButton } from '../hooks/useMobileBackButton';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useStudioConfig, getActivePhotoStripConfig } from '../utils/studioConfigManager';
import { smoothScrollTo } from './SmoothScrollProvider';

interface MobileBottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenBooking: () => void;
  onBackToLanding?: () => void;
  onNavigateToPricelist?: () => void;
  extraCartCount?: number;
  onOpenExtraCheckout?: () => void;
}

const scrollToTop = () => {
  smoothScrollTo(0, { immediate: true });
};

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
  onBackToLanding,
  onNavigateToPricelist,
  extraCartCount = 0,
  onOpenExtraCheckout
}) => {
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const studioConfig = useStudioConfig();
  const stripConfig = getActivePhotoStripConfig(studioConfig);
  const isStripEnabled = stripConfig.active !== false;
  const branches: any[] = (studioConfig?.branches && Array.isArray(studioConfig.branches)) ? studioConfig.branches : STUDIO_BRANCHES;
  const totalNavCols = 3 + (isStripEnabled ? 1 : 0) + (extraCartCount > 0 ? 1 : 0);
  const gridColClass = totalNavCols === 5 ? 'grid-cols-5' : totalNavCols === 4 ? 'grid-cols-4' : 'grid-cols-3';

  useMobileBackButton(isHelpOpen, () => setIsHelpOpen(false), 'bottom-nav-help');
  useEscapeKey(isHelpOpen, () => setIsHelpOpen(false));

  const openWhatsApp = (branchId?: string) => {
    const branch = (branchId ? branches.find((item: any) => item.id === branchId) : branches[0]) || branches[0];
    const phone = branch?.whatsappNumber || '6289524627688';
    const message = `Halo Admin Hamasa.Pict, saya ingin bertanya mengenai jadwal dan layanan fotografi.`;
    window.open(`https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    setIsHelpOpen(false);
  };

  const isPricelistActive = activeTab === 'katalog' || activeTab === 'pricelist-sheets';
  const isStripActive = activeTab === 'strip-builder';
  const isRulesActive = activeTab === 'rules';

  return (
    <nav
      aria-label="Navigasi seluler"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#15120F]/95 backdrop-blur-xl border-t border-[#E5C9A8]/18 px-2.5 pt-2 pb-safe shadow-[0_-12px_32px_rgba(0,0,0,0.45)]"
    >
      <AnimatePresence>
        {isHelpOpen && (
          <motion.div
            key="mobile-help-popover"
            role="dialog"
            aria-label="Pilih admin WhatsApp studio"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ type: 'spring', bounce: 0.14, visualDuration: 0.24 }}
            className="absolute bottom-[calc(100%+12px)] left-1/2 w-[min(92vw,320px)] -translate-x-1/2 rounded-2xl glass-bronze p-4 text-[#F2E9E4]"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-serif font-bold text-white">Hubungi Admin Studio</p>
                <p className="text-[11px] text-[#C9BAAC]">Pilih lokasi studio yang ingin dituju</p>
              </div>
              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                aria-label="Tutup pilihan studio"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#D8B994] hover:bg-white/10 transition-colors motion-press"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {branches.map((branch: any) => (
                <motion.button
                  key={branch.id}
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => openWhatsApp(branch.id)}
                  className="flex min-h-[48px] items-center justify-between rounded-xl border border-[#E5C9A8]/20 bg-white/[0.06] px-3.5 py-2.5 text-left transition-colors hover:border-[#D8B994]/60 hover:bg-white/[0.12]"
                >
                  <span>
                    <span className="block text-xs font-serif font-bold text-white">
                      {branch.shortName.replace(/^(Alviero Studio|Hamasa\.Pict)\s*[—–-]\s*/i, '')}
                    </span>
                    <span className="block text-[11px] text-[#D8B994]">{branch.whatsappDisplay}</span>
                  </span>
                  <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" aria-hidden="true">
                    <path d="M16 2C8.268 2 2 8.268 2 16c0 2.478.672 4.8 1.84 6.796L2 30l7.41-1.814A13.93 13.93 0 0 0 16 30c7.732 0 14-6.268 14-14S23.732 2 16 2Z" fill="#25D366"/>
                    <path d="M22.5 19.5c-.3-.15-1.77-.873-2.044-.972-.274-.1-.474-.15-.673.15-.2.3-.773.972-.947 1.173-.174.2-.348.225-.648.075-.3-.15-1.267-.467-2.413-1.49-.892-.796-1.494-1.779-1.669-2.079-.174-.3-.018-.462.131-.61.134-.134.3-.35.45-.524.15-.174.2-.3.3-.5.1-.2.05-.374-.025-.524-.075-.15-.673-1.622-.922-2.22-.243-.583-.49-.504-.673-.513l-.574-.01c-.2 0-.524.075-.8.374-.274.3-1.047 1.023-1.047 2.495 0 1.472 1.072 2.895 1.222 3.095.15.2 2.11 3.22 5.11 4.514.714.308 1.272.492 1.707.63.717.228 1.37.196 1.886.119.575-.086 1.77-.724 2.02-1.423.248-.7.248-1.298.173-1.423-.074-.124-.274-.2-.574-.35Z" fill="white"/>
                  </svg>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={`grid ${gridColClass} gap-1.5 text-center max-w-md mx-auto`}>
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => {
            if (onNavigateToPricelist) {
              onNavigateToPricelist();
            } else if (onBackToLanding) {
              onBackToLanding();
            } else {
              setActiveTab('katalog');
            }
            if (!onNavigateToPricelist) scrollToTop();
          }}
          className={`relative z-0 min-h-[48px] rounded-xl flex flex-col items-center justify-center py-1.5 px-1 transition-colors ${
            isPricelistActive ? 'text-[#14110F] font-bold' : 'text-[#E6DDD5] hover:bg-white/[0.06] font-semibold'
          }`}
        >
          {isPricelistActive && (
            <motion.span
              layoutId="mobile-bottom-active-tab"
              transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.3 }}
              className="absolute inset-0 rounded-xl bg-[#D8B994] -z-10"
            />
          )}
          <Camera className={`w-4 h-4 mb-1 stroke-[1.9] ${isPricelistActive ? 'text-[#14110F]' : 'text-[#D8B994]'}`} aria-hidden="true" />
          <span className="text-[11px] leading-none">Pricelist</span>
        </motion.button>

        {isStripEnabled && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              setActiveTab('strip-builder');
              scrollToTop();
            }}
            className={`relative z-0 min-h-[48px] rounded-xl flex flex-col items-center justify-center py-1.5 px-1 transition-colors ${
              isStripActive ? 'text-[#14110F] font-bold' : 'text-[#E6DDD5] hover:bg-white/[0.06] font-semibold'
            }`}
          >
            {isStripActive && (
              <motion.span
                layoutId="mobile-bottom-active-tab"
                transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.3 }}
                className="absolute inset-0 rounded-xl bg-[#D8B994] -z-10"
              />
            )}
            <Layers className={`w-4 h-4 mb-1 stroke-[1.9] ${isStripActive ? 'text-[#14110F]' : 'text-[#D8B994]'}`} aria-hidden="true" />
            <span className="text-[11px] leading-none">{stripConfig.mobileNavLabel || 'Strip'}</span>
          </motion.button>
        )}

        {extraCartCount > 0 && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={onOpenExtraCheckout}
            className="min-h-[48px] rounded-xl flex flex-col items-center justify-center py-1.5 px-1 transition-colors bg-white/[0.08] border border-[#D8B994]/30 text-white font-bold"
            aria-label={`Keranjang (${extraCartCount} item)`}
          >
            <div className="relative mb-1 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-[#D8B994]" aria-hidden="true" />
              <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D8B994] px-1 text-[10px] font-bold text-[#14110F]">
                {extraCartCount}
              </span>
            </div>
            <span className="text-[11px] leading-none text-[#F2E9E4]">
              {extraCartCount} Item
            </span>
          </motion.button>
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => {
            if (branches.length <= 1) {
              openWhatsApp();
            } else {
              setIsHelpOpen((previous) => !previous);
            }
          }}
          aria-expanded={branches.length > 1 ? isHelpOpen : undefined}
          className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center py-1.5 px-1 transition-colors ${
            isHelpOpen
              ? 'bg-[#25D366] text-[#0E1E13] font-bold'
              : 'text-[#E6DDD5] hover:bg-white/[0.06] font-semibold'
          }`}
        >
          <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 mb-1 shrink-0" aria-hidden="true">
            <path d="M16 2C8.268 2 2 8.268 2 16c0 2.478.672 4.8 1.84 6.796L2 30l7.41-1.814A13.93 13.93 0 0 0 16 30c7.732 0 14-6.268 14-14S23.732 2 16 2Z" fill={isHelpOpen ? '#0E1E13' : '#25D366'}/>
            <path d="M22.5 19.5c-.3-.15-1.77-.873-2.044-.972-.274-.1-.474-.15-.673.15-.2.3-.773.972-.947 1.173-.174.2-.348.225-.648.075-.3-.15-1.267-.467-2.413-1.49-.892-.796-1.494-1.779-1.669-2.079-.174-.3-.018-.462.131-.61.134-.134.3-.35.45-.524.15-.174.2-.3.3-.5.1-.2.05-.374-.025-.524-.075-.15-.673-1.622-.922-2.22-.243-.583-.49-.504-.673-.513l-.574-.01c-.2 0-.524.075-.8.374-.274.3-1.047 1.023-1.047 2.495 0 1.472 1.072 2.895 1.222 3.095.15.2 2.11 3.22 5.11 4.514.714.308 1.272.492 1.707.63.717.228 1.37.196 1.886.119.575-.086 1.77-.724 2.02-1.423.248-.7.248-1.298.173-1.423-.074-.124-.274-.2-.574-.35Z" fill={isHelpOpen ? '#25D366' : 'white'}/>
          </svg>
          <span className="text-[11px] leading-none">Bantuan</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => {
            setActiveTab('rules');
            scrollToTop();
          }}
          className={`relative z-0 min-h-[48px] rounded-xl flex flex-col items-center justify-center py-1.5 px-1 transition-colors ${
            isRulesActive ? 'text-[#14110F] font-bold' : 'text-[#E6DDD5] hover:bg-white/[0.06] font-semibold'
          }`}
        >
          {isRulesActive && (
            <motion.span
              layoutId="mobile-bottom-active-tab"
              transition={{ type: 'spring', bounce: 0.16, visualDuration: 0.3 }}
              className="absolute inset-0 rounded-xl bg-[#D8B994] -z-10"
            />
          )}
          <MapPin className={`w-4 h-4 mb-1 stroke-[1.9] ${isRulesActive ? 'text-[#14110F]' : 'text-[#D8B994]'}`} aria-hidden="true" />
          <span className="text-[11px] leading-none">Lokasi</span>
        </motion.button>
      </div>
    </nav>
  );
};
