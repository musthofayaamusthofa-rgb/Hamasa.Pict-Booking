import React from 'react';
import { motion } from 'motion/react';
import {
  X,
  MapPin,
  Heart,
  Award,
  Camera,
  Users,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { useMobileBackButton } from '../hooks/useMobileBackButton';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useStudioConfig } from '../utils/studioConfigManager';

interface MilestoneItem {
  id?: string;
  icon?: string;
  title: string;
  badge?: string;
  badgeStyle?: 'green' | 'dark' | 'amber' | string;
  description: string;
}

interface ValueItem {
  id?: string;
  icon?: string;
  title: string;
  description: string;
}

interface AlvieroHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExploreStudios?: () => void;
}

const stripEmDashes = (text?: string) => (text ? text.replace(/\s*—\s*/g, ': ') : '');

export const AlvieroHistoryModal: React.FC<AlvieroHistoryModalProps> = ({
  isOpen,
  onClose,
  onExploreStudios
}) => {
  const studioConfig = useStudioConfig();
  useMobileBackButton(isOpen, onClose, 'hamasapict-history');
  useEscapeKey(isOpen, onClose);

  if (!isOpen) return null;

  const history = (studioConfig as any).history || {};

  const header = {
    title: stripEmDashes(history.header?.title || 'Tentang Hamasa.Pict')
  };

  const prologue = {
    title: stripEmDashes(
      history.prologue?.title || 'Ruang Pemotretan yang Nyaman dan Bebas Canggung'
    ),
    paragraph1: stripEmDashes(
      history.prologue?.paragraph1 ||
        'Hamasa.Pict hadir untuk menghadirkan sesi pemotretan yang hangat, tertata, dan tidak terasa kaku. Baik untuk wisuda, potret keluarga, pasangan, maupun sesi mandiri di self-studio, kami berfokus pada kenyamanan ruangan, arahan pose yang komunikatif, dan tata cahaya yang terjaga.'
    ),
    paragraph2: stripEmDashes(
      history.prologue?.paragraph2 ||
        'Setiap sesi dirancang transparan: seluruh file asli dibagikan via Google Drive tanpa biaya tersembunyi, fotografer mendampingi arahan gaya dengan sabar, dan jadwal dapat diatur ulang selama slot pengganti tersedia.'
    )
  };

  const milestonesSectionTitle = stripEmDashes(
    history.milestonesSectionTitle || 'Perjalanan Studio Hamasa.Pict'
  );
  const rawMilestones: MilestoneItem[] = history.milestones || [
    {
      id: 'milestone-1',
      icon: 'pin',
      title: 'Hamasa.Pict Studio 1 (Junrejo, Kota Batu)',
      badge: 'Studio 1',
      badgeStyle: 'green',
      description:
        'Dilengkapi panggung Limbo Putih (Infinity Curve), pencahayaan softbox studio, serta ruang yang memadai untuk sesi wisuda, grup, dan keluarga besar.'
    },
    {
      id: 'milestone-2',
      icon: 'camera',
      title: 'Hamasa.Pict Studio 2 (Dinoyo, Kota Malang)',
      badge: 'Studio 2',
      badgeStyle: 'dark',
      description:
        'Menghadirkan pilihan ruang Studio Foto sekaligus SelfStudio nirkabel mandiri, pilihan warna spotlight, serta background tematik Cream dan Coklat Jendela.'
    },
    {
      id: 'milestone-3',
      icon: 'award',
      title: 'Layanan Lengkap dari Sesi Foto hingga Cetak',
      badge: 'Layanan Terpadu',
      badgeStyle: 'amber',
      description:
        'Melayani foto wisuda indoor dan outdoor, keluarga, pasangan, maternity, ulang tahun, prewedding, wedding, pass foto, hingga layanan cetak lab dan bingkai.'
    }
  ];

  // Clean unverified 10.000++ claim & em dashes if coming from legacy config
  const milestones = rawMilestones.map((m) => ({
    ...m,
    title: stripEmDashes(
      (m.title || '').replace(/Lebih dari\s*10\.000\+\+\s*Momen Berharga Terabadikan/i, 'Layanan Lengkap dari Sesi Foto hingga Cetak')
    ),
    description: stripEmDashes(
      (m.description || '')
        .replace(/setara majalah terkemuka/gi, 'rapi dan terjaga')
        .replace(/10\.000\+\+/g, 'berbagai')
    )
  }));

  const valuesSectionTitle = stripEmDashes(
    history.valuesSectionTitle || 'Prinsip Pelayanan Hamasa.Pict'
  );
  const values: ValueItem[] = history.values || [
    {
      id: 'value-1',
      icon: 'heart',
      title: 'Ramah & Sabar',
      description: 'Fotografer dan staf mendampingi arahan pose sehingga klien tetap santai di depan kamera.'
    },
    {
      id: 'value-2',
      icon: 'shield',
      title: 'Harga Transparan',
      description: 'Tidak ada biaya tersembunyi. Seluruh file asli dibagikan langsung melalui Google Drive.'
    },
    {
      id: 'value-3',
      icon: 'check',
      title: 'Hasil Terjaga',
      description: 'Pencahayaan terkalibrasi dan hasil cetak lab yang rapi untuk koleksi jangka panjang.'
    }
  ];

  const quote = history.quote || {
    text: 'Bagi kami, setiap sesi foto adalah kenangan yang layak disimpan dengan nyaman sejak proses pemotretan hingga hasil akhir di tangan Anda.',
    author: 'Tim Hamasa.Pict'
  };

  const operationalHoursText = studioConfig.operationalHours
    ? `Layanan setiap hari: ${studioConfig.operationalHours}`
    : 'Layanan setiap hari: 08:00 - 21:00 WIB';

  const renderFormattedText = (text?: string) => {
    if (!text) return null;
    const cleaned = stripEmDashes(text).replace(/setara majalah terkemuka/gi, 'rapi dan terjaga');
    const parts = cleaned.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={index} className="font-bold text-[#2A2A2A]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <strong key={index} className="font-bold text-[#2A2A2A]">
            {part.slice(1, -1)}
          </strong>
        );
      }
      return part;
    });
  };

  const renderMilestoneIcon = (icon?: string) => {
    switch (icon) {
      case 'award':
        return <Award className="w-4 h-4 stroke-[2]" aria-hidden="true" />;
      case 'camera':
      case 'sparkles':
        return <Camera className="w-4 h-4 stroke-[2]" aria-hidden="true" />;
      case 'users':
        return <Users className="w-4 h-4 stroke-[2]" aria-hidden="true" />;
      case 'pin':
      default:
        return <MapPin className="w-4 h-4 stroke-[2]" aria-hidden="true" />;
    }
  };

  const renderValueIcon = (icon?: string, index: number = 0) => {
    const effectiveIcon = icon || (index === 0 ? 'heart' : index === 1 ? 'shield' : 'check');
    switch (effectiveIcon) {
      case 'shield':
        return <ShieldCheck className="w-4 h-4 text-[#465B45]" aria-hidden="true" />;
      case 'check':
      case 'star':
        return <CheckCircle2 className="w-4 h-4 text-[#465B45]" aria-hidden="true" />;
      case 'heart':
      default:
        return <Heart className="w-4 h-4 text-[#465B45]" aria-hidden="true" />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      data-lenis-prevent
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', bounce: 0.14, visualDuration: 0.3 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-modal-title"
        className="relative w-full max-w-3xl max-h-[90vh] bg-[#FDFBF7] rounded-2xl border border-[#E5D9D1] shadow-2xl overflow-hidden flex flex-col text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 py-3.5 sm:px-7 sm:py-5 border-b border-[#E5D9D1] bg-white flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/images/hamasa-icon-192.png"
              alt=""
              width={40}
              height={40}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-[#E5D9D1] object-contain shrink-0"
            />
            <div className="min-w-0">
              <h2 id="history-modal-title" className="text-[16px] sm:text-xl font-serif font-bold text-[#2A2A2A] leading-snug">
                {header.title}
              </h2>
              <p className="text-[11.5px] sm:text-xs text-[#57534E] font-sans">
                Layanan Fotografi Profesional On-Location &amp; Outdoor
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela tentang Hamasa.Pict"
            className="w-11 h-11 rounded-xl bg-[#FAF6F2] hover:bg-[#2A2A2A] text-[#3A3A3A] hover:text-white border border-[#E5D9D1] flex items-center justify-center transition-colors shrink-0 motion-press"
          >
            <X className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div data-lenis-prevent className="p-5 sm:p-8 overflow-y-auto space-y-7 flex-1 bg-[#FDFBF7]">
          {/* 1. Prologue */}
          <div className="space-y-3 border-b border-[#E5D9D1] pb-6">
            <h3 className="text-[17px] sm:text-xl font-serif font-bold text-[#2A2A2A] leading-snug">
              {prologue.title}
            </h3>
            {prologue.paragraph1 && (
              <p className="text-xs sm:text-sm text-[#3A3A3A] font-sans leading-relaxed">
                {renderFormattedText(prologue.paragraph1)}
              </p>
            )}
            {prologue.paragraph2 && (
              <p className="text-xs sm:text-sm text-[#57534E] font-sans leading-relaxed">
                {renderFormattedText(prologue.paragraph2)}
              </p>
            )}
          </div>

          {/* 2. Milestones (Rendered only when items exist) */}
          {milestones.length > 0 && (
            <div className="space-y-4 border-b border-[#E5D9D1] pb-6">
              <h4 className="font-serif font-bold text-base text-[#2A2A2A]">
                {milestonesSectionTitle}
              </h4>

              <div className="space-y-4">
                {milestones.map((m, idx) => (
                  <div key={m.id || idx} className="flex items-start gap-3.5 bg-white p-4 sm:p-5 rounded-xl border border-[#E5D9D1]">
                    <div className="w-9 h-9 rounded-xl bg-[#EDF3EC] text-[#465B45] flex items-center justify-center shrink-0 mt-0.5">
                      {renderMilestoneIcon(m.icon)}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-serif font-bold text-[#2A2A2A]">
                          {m.title}
                        </span>
                        {m.badge && (
                          <span className="text-[11px] font-sans font-bold px-2 py-0.5 rounded-md bg-[#FAF6F2] text-[#465B45] border border-[#E5D9D1]">
                            {m.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-[#57534E] font-sans leading-relaxed">
                        {renderFormattedText(m.description)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Visi, Misi & Nilai */}
          {values.length > 0 && (
            <div className="space-y-4">
              <h4 className="font-serif font-bold text-base text-[#2A2A2A]">
                {valuesSectionTitle}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {values.map((v, vIdx) => (
                  <div key={v.id || vIdx} className="bg-white p-4 rounded-xl border border-[#E5D9D1] space-y-2">
                    <div className="flex items-center gap-2">
                      {renderValueIcon(v.icon, vIdx)}
                      <h5 className="font-serif font-bold text-sm text-[#2A2A2A]">{stripEmDashes(v.title)}</h5>
                    </div>
                    <div className="text-xs text-[#57534E] font-sans leading-relaxed whitespace-pre-line">
                      {renderFormattedText(v.description)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Quote */}
          {quote.text && (
            <blockquote className="border-l-2 border-[#465B45] pl-4 py-1 space-y-1">
              <p className="font-serif italic text-sm text-[#3A3A3A] leading-relaxed">
                {renderFormattedText(quote.text.replace(/^"|"$/g, ''))}
              </p>
              {quote.author && (
                <footer className="text-xs font-sans font-bold text-[#465B45]">
                  {quote.author.replace(/^[—–-]\s*/, '')}
                </footer>
              )}
            </blockquote>
          )}
        </div>

        {/* Modal Bottom Actions */}
        <div className="p-4 sm:px-7 bg-white border-t border-[#E5D9D1] flex flex-col sm:flex-row items-center justify-between gap-3 sticky bottom-0 z-20">
          <div className="text-xs text-[#57534E] font-sans hidden sm:block">
            {operationalHoursText}
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial min-h-[44px] px-5 py-2.5 rounded-xl border border-[#E5D9D1] bg-[#FAF6F2] hover:bg-[#F2E9E4] text-[#2A2A2A] font-sans text-xs font-bold transition-colors motion-press"
            >
              Tutup
            </button>

            {onExploreStudios && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onExploreStudios();
                }}
                className="flex-1 sm:flex-initial min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2A2A2A] hover:bg-[#1E1E1E] text-white font-sans text-xs font-bold transition-colors motion-press"
              >
                Lihat Paket &amp; Jadwal
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
