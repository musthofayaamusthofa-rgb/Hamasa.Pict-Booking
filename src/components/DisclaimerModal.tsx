import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, CheckCircle2, X, AlertCircle, Lock } from 'lucide-react';
import { motion } from 'motion/react';
import { StudioBranch } from '../types';
import { useEscapeKey } from '../hooks/useEscapeKey';

export interface DisclaimerSection {
  id?: string;
  title: string;
  items: string[];
}

export interface DisclaimerConfig {
  tag?: string;
  title?: string;
  subtitle?: string;
  sections?: DisclaimerSection[];
}

interface DisclaimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  selectedPackageName?: string;
  selectedBranch?: StudioBranch;
  disclaimerData?: DisclaimerConfig | null;
}

export const DisclaimerModal: React.FC<DisclaimerModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  selectedPackageName,
  disclaimerData
}) => {
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState<boolean>(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEscapeKey(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      setHasScrolledToBottom(false);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }

      const timer = setTimeout(() => {
        const el = scrollContainerRef.current;
        if (el && el.scrollHeight <= el.clientHeight + 15) {
          setHasScrolledToBottom(true);
        }
      }, 150);

      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el || hasScrolledToBottom) return;
    if (el.scrollHeight - el.scrollTop <= el.clientHeight + 25) {
      setHasScrolledToBottom(true);
    }
  };

  if (!isOpen) return null;

  const sections: DisclaimerSection[] = disclaimerData?.sections && disclaimerData.sections.length > 0
    ? disclaimerData.sections
    : [
      {
        id: 'sec-operasional',
        title: '1. Ketentuan Umum Operasional',
        items: [
          'Jam operasional buka setiap hari 08:00 - 21:00 WIB. Request di luar jam operasional dikenakan biaya tambahan Rp 35.000 (kecuali wisuda outdoor tanpa biaya tambahan).',
          'Keterlambatan dikenakan biaya tambahan Rp 25.000, dan sesi yang melewati 21.00 WIB dikenakan biaya overtime sebesar Rp 35.000.',
          'Tautan seluruh file asli via Google Drive dikirim di hari yang sama, dan maksimal H+1 saat studio sedang padat.'
        ]
      },
      {
        id: 'sec-file-edit',
        title: '2. File Edit dan Pengambilan Cetak Foto',
        items: [
          'Proses edit maksimal 7 hari dan cetak 5 hari (kecuali pass foto selesai kilat) dihitung sejak Anda selesai memilih nomor foto di Google Drive.',
          'Hasil cetakan foto diambil di Hamasa.Pict. Pengiriman via kurir instan (Grab, Gojek, atau Gosend) diperbolehkan dengan pemesanan mandiri oleh klien.',
          'Batas waktu pengambilan cetakan foto maksimal 1 bulan. Di atas 1 bulan, kerusakan atau kehilangan cetakan berada di luar tanggung jawab studio.',
          'Pilihan foto untuk edit dan cetak maksimal 1 bulan sejak tanggal sesi foto.',
          'Retouch foto mencakup pembersihan background, pencahayaan, dan penyesuaian warna dasar studio.'
        ]
      },
      {
        id: 'sec-reschedule',
        title: '3. Keterlambatan dan Reschedule Jadwal',
        items: [
          'Jika kondisi studio tidak padat, keterlambatan dapat disesuaikan tanpa pengurangan durasi atau digeser ke slot kosong berikutnya.',
          'Saat kondisi studio penuh, toleransi keterlambatan adalah 5 menit dari jam booking, lalu slot dialihkan ke klien berikutnya yang sudah siap.',
          'Reschedule ke hari lain bebas biaya selama tanggal dan jam pengganti masih tersedia.'
        ]
      },
      {
        id: 'sec-pembayaran',
        title: '4. Reservasi dan Ketentuan Pembayaran',
        items: [
          'Booking jadwal sah setelah pembayaran DP minimal 50% dari total biaya.',
          'Pelunasan dapat diselesaikan sebelum atau setelah sesi foto di studio melalui tunai atau QRIS.',
          'Pembatalan sepihak oleh klien menyebabkan DP tidak dapat dikembalikan (non-refundable).',
          'Klien diperbolehkan upgrade paket, namun tidak dapat melakukan downgrade paket.'
        ]
      },
      {
        id: 'sec-properti',
        title: '5. Background dan Properti Studio',
        items: [
          'Properti studio bersifat fleksibel sesuai ketersediaan dan dapat diminta selama jadwal studio tidak sedang padat.'
        ]
      }
    ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      data-lenis-prevent
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-black/60"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', bounce: 0.12, visualDuration: 0.28 }}
        className="relative w-full max-w-lg bg-white rounded-2xl border border-[#E5D9D1] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="disclaimer-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="p-4 sm:p-5 border-b border-[#E5D9D1] bg-[#FDFBF7] flex items-start justify-between gap-3 text-left">
          <div className="space-y-1.5 min-w-0">
            <h2 id="disclaimer-modal-title" className="font-serif text-lg sm:text-xl font-bold text-[#2A2A2A] leading-tight">
              {disclaimerData?.title || 'Ketentuan & Aturan Studio'}
            </h2>
            {selectedPackageName && (
              <div>
                <span className="inline-block text-xs font-sans font-bold text-[#465B45] bg-[#EDF3EC] border border-[#C6D8C4] px-2.5 py-0.5 rounded-lg truncate max-w-xs">
                  Paket: {selectedPackageName}
                </span>
              </div>
            )}
            <p className="text-xs font-sans text-[#57534E]">
              {disclaimerData?.subtitle || 'Baca ketentuan di bawah hingga akhir sebelum memilih jadwal.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup ketentuan studio"
            className="w-11 h-11 rounded-xl bg-white hover:bg-[#F2E9E4] text-[#3A3A3A] border border-[#E5D9D1] flex items-center justify-center transition-colors shrink-0 motion-press"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Disclaimer Content */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          data-lenis-prevent
          className="p-4 sm:p-6 overflow-y-auto space-y-5 text-left divide-y divide-[#F2E9E4]"
          tabIndex={0}
        >
          <div className="bg-[#FAF6F2] border border-[#E5D9D1] rounded-xl p-3.5 flex items-start gap-2.5 text-[#3A3A3A] text-xs">
            <AlertCircle className="w-4 h-4 text-[#465B45] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="font-bold font-serif text-[#2A2A2A]">Sebelum memilih jadwal</p>
              <p className="font-sans leading-relaxed text-[#57534E]">
                Gulir sampai bagian paling bawah untuk mengaktifkan tombol persetujuan.
              </p>
            </div>
          </div>

          {sections.map((section, sIdx) => (
            <div key={section.id || sIdx} className="pt-4 space-y-2">
              <h3 className="font-serif font-bold text-[#2A2A2A] text-sm">
                {section.title}
              </h3>
              <ol className="list-decimal pl-5 space-y-1.5 text-[#3A3A3A] font-sans text-xs sm:text-[13px] leading-relaxed">
                {(section.items || []).map((itemText, iIdx) => (
                  <li key={iIdx} className="pl-0.5">{itemText}</li>
                ))}
              </ol>
            </div>
          ))}

          {/* Bottom Confirmation Check Banner */}
          <div className="pt-4">
            <div
              className={`p-3.5 rounded-xl border text-center transition-colors flex items-center justify-center gap-2 ${
                hasScrolledToBottom
                  ? 'bg-[#EDF3EC] border-[#A9BCA7] text-[#2F422E]'
                  : 'bg-[#FAF6F2] border-[#E5D9D1] text-[#57534E]'
              }`}
            >
              {hasScrolledToBottom ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#465B45] shrink-0" aria-hidden="true" />
                  <span className="text-xs font-sans font-bold">
                    Seluruh ketentuan studio telah dibaca.
                  </span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4 text-[#57534E] shrink-0" aria-hidden="true" />
                  <span className="text-xs font-sans">
                    Gulir sampai bagian ini untuk mengaktifkan tombol <strong>Lanjut ke Reservasi</strong>.
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="p-3.5 sm:p-4 border-t border-[#E5D9D1] bg-[#FDFBF7] space-y-2">
          {!hasScrolledToBottom && (
            <div className="flex items-center justify-center gap-1.5 text-xs font-sans text-[#57534E]">
              <Lock className="w-3.5 h-3.5 text-[#57534E]" aria-hidden="true" />
              <span>Gulir hingga bawah untuk membuka tombol persetujuan</span>
            </div>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl font-sans text-xs font-bold text-[#3A3A3A] bg-white hover:bg-[#F2E9E4] border border-[#E5D9D1] transition-colors motion-press"
            >
              Batal
            </button>

            <button
              type="button"
              disabled={!hasScrolledToBottom}
              onClick={onConfirm}
              className={`flex-[2] min-h-[44px] py-2.5 px-4 rounded-xl font-sans text-xs font-bold flex items-center justify-center gap-2 transition-colors motion-press ${
                hasScrolledToBottom
                  ? 'bg-[#2A2A2A] hover:bg-[#1E1E1E] text-white border border-[#2A2A2A]'
                  : 'bg-[#E5D9D1] text-[#57534E] border border-[#D8C9BE] opacity-75'
              }`}
              title={hasScrolledToBottom ? 'Lanjut ke pemilihan jadwal' : 'Baca ketentuan sampai bawah'}
            >
              {hasScrolledToBottom ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#A9BCA7]" aria-hidden="true" />
                  <span>Paham, Lanjut ke Reservasi</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Baca Sampai Bawah</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
