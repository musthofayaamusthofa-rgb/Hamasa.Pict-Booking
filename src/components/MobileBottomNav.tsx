import React, { useState } from 'react';
import { Camera, Sparkles, MapPin, X } from 'lucide-react';
import { STUDIO_BRANCHES } from '../data/pricelistData';
import { useMobileBackButton } from '../hooks/useMobileBackButton';
import { useStudioConfig, getActivePhotoStripConfig } from '../utils/studioConfigManager';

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
  try {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  } catch {
    window.scrollTo(0, 0);
  }
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
};

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenBooking,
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

  // Integrasi tombol Back fisik / Swipe Back HP untuk popup Info Bantuan
  useMobileBackButton(isHelpOpen, () => setIsHelpOpen(false), 'bottom-nav-help');

  const openWhatsApp = (branchId: string) => {
    const branch = branches.find((item: any) => item.id === branchId) || branches[0];
    const message = `Halo Admin ${branch.name}, saya ingin bertanya mengenai jadwal dan layanan Hamasa.Pict.`;
    window.open(`https://api.whatsapp.com/send?phone=${branch.whatsappNumber}&text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    setIsHelpOpen(false);
  };

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FDFBF7]/95 backdrop-blur-xl border-t border-[#E8DDD6] px-3 pt-1.5 pb-safe shadow-[0_-6px_24px_rgba(42,42,42,0.07)]">
      {isHelpOpen && (
        <div className="absolute bottom-[calc(100%+10px)] left-1/2 w-[min(92vw,300px)] -translate-x-1/2 rounded-2xl border border-[#E8DDD6] bg-[#FDFBF7] p-3.5 shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-serif font-bold uppercase tracking-wider text-[#3A3A3A]">Info Bantuan</p>
              <p className="text-[10.5px] text-stone-500">Pilih studio yang ingin dihubungi</p>
            </div>
            <button
              type="button"
              onClick={() => setIsHelpOpen(false)}
              aria-label="Tutup pilihan studio"
              className="w-7 h-7 rounded-full flex items-center justify-center text-stone-500 hover:bg-[#F2E9E4] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {branches.map((branch: any) => (
              <button
                key={branch.id}
                type="button"
                onClick={() => openWhatsApp(branch.id)}
                className="flex min-h-[46px] items-center justify-between rounded-xl border border-[#E8DDD6] bg-white px-3.5 py-2 text-left transition-colors hover:border-[#6E856C] hover:bg-[#F2E9E4]/60 active:scale-98 cursor-pointer"
              >
                <span>
                  <span className="block text-xs font-serif font-bold text-[#3A3A3A]">{branch.shortName.replace(/^(Alviero Studio|Hamasa\.Pict)\s*[—–-]\s*/i, '')}</span>
                  <span className="block text-[10.5px] text-stone-500">{branch.whatsappDisplay}</span>
                </span>
                <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0">
                  <path d="M16 2C8.268 2 2 8.268 2 16c0 2.478.672 4.8 1.84 6.796L2 30l7.41-1.814A13.93 13.93 0 0 0 16 30c7.732 0 14-6.268 14-14S23.732 2 16 2Z" fill="#25D366"/>
                  <path d="M22.5 19.5c-.3-.15-1.77-.873-2.044-.972-.274-.1-.474-.15-.673.15-.2.3-.773.972-.947 1.173-.174.2-.348.225-.648.075-.3-.15-1.267-.467-2.413-1.49-.892-.796-1.494-1.779-1.669-2.079-.174-.3-.018-.462.131-.61.134-.134.3-.35.45-.524.15-.174.2-.3.3-.5.1-.2.05-.374-.025-.524-.075-.15-.673-1.622-.922-2.22-.243-.583-.49-.504-.673-.513l-.574-.01c-.2 0-.524.075-.8.374-.274.3-1.047 1.023-1.047 2.495 0 1.472 1.072 2.895 1.222 3.095.15.2 2.11 3.22 5.11 4.514.714.308 1.272.492 1.707.63.717.228 1.37.196 1.886.119.575-.086 1.77-.724 2.02-1.423.248-.7.248-1.298.173-1.423-.074-.124-.274-.2-.574-.35Z" fill="white"/>
                </svg>
              </button>
            ))}
            
          </div>
        </div>
      )}

      <div className={`grid ${gridColClass} gap-1.5 text-center max-w-md mx-auto`}>
        <button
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
          className={`min-h-[46px] rounded-xl flex flex-col items-center justify-center py-1.5 px-1 transition-all duration-200 cursor-pointer active:scale-95 ${
            activeTab === 'katalog' || activeTab === 'pricelist-sheets'
              ? 'text-white bg-[#3A3A3A] font-bold shadow-sm'
              : 'text-[#5A5A5A] hover:text-[#3A3A3A] hover:bg-[#F2E9E4]/70 font-medium'
          }`}
        >
          <Camera className={`w-4 h-4 mb-1 stroke-[1.9] ${activeTab === 'katalog' || activeTab === 'pricelist-sheets' ? 'text-[#A9BCA7]' : 'text-[#6E856C]'}`} />
          <span className="text-[9.5px] tracking-wide leading-none font-bold">Pricelist</span>
        </button>

        {isStripEnabled && (
          <button
            onClick={() => {
              setActiveTab('strip-builder');
              scrollToTop();
            }}
            className={`min-h-[46px] rounded-xl flex flex-col items-center justify-center py-1.5 px-1 transition-all duration-200 cursor-pointer active:scale-95 ${
              activeTab === 'strip-builder'
                ? 'text-white bg-[#3A3A3A] font-bold shadow-sm'
                : 'text-[#5A5A5A] hover:text-[#3A3A3A] hover:bg-[#F2E9E4]/70 font-medium'
            }`}
          >
            <Sparkles className={`w-4 h-4 mb-1 stroke-[1.9] ${activeTab === 'strip-builder' ? 'text-[#A9BCA7]' : 'text-[#6E856C]'}`} />
            <span className="text-[9.5px] tracking-wide leading-none font-bold">{stripConfig.mobileNavLabel || 'Strip'}</span>
          </button>
        )}

        {extraCartCount > 0 && (
          <button
            type="button"
            onClick={onOpenExtraCheckout}
            className="min-h-[46px] rounded-xl flex flex-col items-center justify-center py-1.5 px-1 transition-all duration-200 cursor-pointer bg-[#2D2D2D] hover:bg-[#1E1E1E] text-white font-bold shadow-sm active:scale-95"
            aria-label={`Keranjang (${extraCartCount} item)`}
          >
            <div className="relative mb-1 flex items-center justify-center">
              <span className="text-sm leading-none">🛒</span>
              <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E57373] px-1 text-[8px] font-mono font-black text-white shadow-2xs">
                {extraCartCount}
              </span>
            </div>
            <span className="text-[9px] tracking-wide leading-none font-bold text-[#A9BCA7]">
              {extraCartCount} Item
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setIsHelpOpen(previous => !previous)}
          aria-expanded={isHelpOpen}
          className={`min-h-[46px] rounded-xl flex flex-col items-center justify-center py-1.5 px-1 transition-all duration-200 cursor-pointer active:scale-95 ${isHelpOpen
            ? 'bg-[#25D366] text-white font-bold shadow-sm'
            : 'text-[#5A5A5A] hover:bg-[#EAF8EE] hover:text-[#168C45] font-medium'
            }`}
        >
          <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 mb-1 shrink-0">
            <path d="M16 2C8.268 2 2 8.268 2 16c0 2.478.672 4.8 1.84 6.796L2 30l7.41-1.814A13.93 13.93 0 0 0 16 30c7.732 0 14-6.268 14-14S23.732 2 16 2Z" fill={isHelpOpen ? 'white' : '#25D366'}/>
            <path d="M22.5 19.5c-.3-.15-1.77-.873-2.044-.972-.274-.1-.474-.15-.673.15-.2.3-.773.972-.947 1.173-.174.2-.348.225-.648.075-.3-.15-1.267-.467-2.413-1.49-.892-.796-1.494-1.779-1.669-2.079-.174-.3-.018-.462.131-.61.134-.134.3-.35.45-.524.15-.174.2-.3.3-.5.1-.2.05-.374-.025-.524-.075-.15-.673-1.622-.922-2.22-.243-.583-.49-.504-.673-.513l-.574-.01c-.2 0-.524.075-.8.374-.274.3-1.047 1.023-1.047 2.495 0 1.472 1.072 2.895 1.222 3.095.15.2 2.11 3.22 5.11 4.514.714.308 1.272.492 1.707.63.717.228 1.37.196 1.886.119.575-.086 1.77-.724 2.02-1.423.248-.7.248-1.298.173-1.423-.074-.124-.274-.2-.574-.35Z" fill={isHelpOpen ? '#25D366' : 'white'}/>
          </svg>
          <span className="text-[9.5px] tracking-wide leading-none font-bold">Bantuan</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('rules');
            scrollToTop();
          }}
          className={`min-h-[46px] rounded-xl flex flex-col items-center justify-center py-1.5 px-1 transition-all duration-200 cursor-pointer active:scale-95 ${
            activeTab === 'rules'
              ? 'text-white bg-[#3A3A3A] font-bold shadow-sm'
              : 'text-[#5A5A5A] hover:text-[#3A3A3A] hover:bg-[#F2E9E4]/70 font-medium'
          }`}
        >
          <MapPin className={`w-4 h-4 mb-1 stroke-[1.9] ${activeTab === 'rules' ? 'text-[#A9BCA7]' : 'text-[#6E856C]'}`} />
          <span className="text-[9.5px] tracking-wide leading-none font-bold">Lokasi</span>
        </button>

      </div>
    </div>
  );
};
