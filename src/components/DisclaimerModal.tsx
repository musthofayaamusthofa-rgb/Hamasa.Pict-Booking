import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, ChevronDown, CheckCircle2, X, AlertCircle, ArrowRight, Lock } from 'lucide-react';
import { StudioBranch } from '../types';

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
  selectedBranch = 'cabang-1',
  disclaimerData
}) => {
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState<boolean>(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Reset scroll dan state saat modal dibuka
  useEffect(() => {
    if (isOpen) {
      setHasScrolledToBottom(false);
      // Reset scroll posisi ke paling atas
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }

      // Cek apakah konten sudah muat tanpa perlu scroll (misal di layar monitor sangat tinggi)
      const timer = setTimeout(() => {
        const el = scrollContainerRef.current;
        if (el) {
          if (el.scrollHeight <= el.clientHeight + 15) {
            setHasScrolledToBottom(true);
          }
        }
      }, 150);

      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Handler pendeteksi scroll sampai ke dasar kontainer
  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el || hasScrolledToBottom) return;

    // Toleransi 25px dari bagian paling bawah
    const isAtBottom = el.scrollHeight - el.scrollTop <= el.clientHeight + 25;
    if (isAtBottom) {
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
          'Jam operasional buka setiap hari 08:00 - 21:00 WIB. Bisa request di luar jam operasional dengan biaya tambahan charge Rp 35.000 (kecuali wisuda outdoor tanpa biaya charge).',
          'Jika terlambat dikenakan biaya tambahan Rp 25.000 dan jika sesi melebihi jam 21.00 WIB dikenakan biaya overtime sebesar Rp 35.000.',
          'Link all file asli via Google Drive akan dikirim di hari yang sama dan maksimal H+1 apabila kondisi studio sedang ramai.'
        ]
      },
      {
        id: 'sec-file-edit',
        title: '2. File Edit dan Pengambilan Cetak Foto',
        items: [
          'Proses File edit maksimal 7 hari dan Cetak 5 hari (kecuali pass foto langsung jadi kilat) dihitung sejak Anda selesai memilih nomor foto di Google Drive.',
          'Hasil cetakan foto diambil kembali di Hamasa.Pict. Pengiriman via kurir online (Grab / Gojek / Gosend) diperbolehkan dengan pemesanan mandiri oleh klien.',
          'Batas waktu pengambilan cetakan foto maksimal 1 bulan. Di atas 1 bulan, kerusakan atau kehilangan cetakan berada di luar tanggung jawab studio.',
          'Pilihan foto yang akan diedit dan dicetak maksimal 1 bulan dari tanggal sesi foto.',
          'Retouch editing foto sebatas pembersihan background, pencahayaan, dan tone warna dasar studio.'
        ]
      },
      {
        id: 'sec-reschedule',
        title: '3. Keterlambatan dan Reschedule Jadwal',
        items: [
          'Apabila kondisi studio tidak ramai, keterlambatan diperbolehkan tanpa pengurangan menit atau dapat digeser ke jam kosong berikutnya.',
          'Dalam kondisi studio ramai/penuh, toleransi keterlambatan dihitung dari 5 menit pertama dari jam booking dan akan dialihkan ke klien berikutnya yang sudah siap.',
          'Boleh mengajukan reschedule ke hari lain tanpa biaya tambahan selama hari dan jam yang diajukan masih tersedia.'
        ]
      },
      {
        id: 'sec-pembayaran',
        title: '4. Reservasi dan Ketentuan Pembayaran',
        items: [
          'Booking jadwal sah setelah pembayaran DP minimal 50% dari total biaya.',
          'Pelunasan dapat diselesaikan sebelum atau setelah sesi foto di studio melalui Cash atau Transfer QRIS.',
          'Pembatalan sepihak oleh klien mengakibatkan DP tidak dapat dikembalikan (non-refundable).',
          'Klien diperbolehkan untuk upgrade paket, namun tidak dapat melakukan downgrade paket.'
        ]
      },
      {
        id: 'sec-properti',
        title: '5. Background dan Properti Studio',
        items: [
          'Properti studio bersifat fleksibel sesuai ketersediaan. Klien boleh me-request properti yang ada di studio selama keadaan tidak sedang padat.'
        ]
      }
    ];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg bg-white rounded-2xl sm:rounded-3xl border border-[#E8DDD6] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
        aria-labelledby="disclaimer-modal-title"
      >
        {/* Decorative Top Accent Bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-red-500 via-[#5C725A] to-[#3A3A3A]" />

        {/* Header Modal */}
        <div className="p-4 sm:p-5 border-b border-[#E8DDD6] bg-[#FAF8F5] flex items-start justify-between gap-3 text-left">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 text-[10px] font-mono font-bold tracking-widest uppercase px-2.5 py-0.5 rounded-full border border-rose-200">
              <ShieldCheck className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span>Ketentuan &amp; Tata Tertib Resmi</span>
            </div>
            <h3 id="disclaimer-modal-title" className="font-editorial text-lg sm:text-xl font-black text-[#3A3A3A] tracking-wide leading-tight">
              {disclaimerData?.title || 'Disclaimer & Aturan Studio'}
            </h3>
            {selectedPackageName && (
              <div className="pt-0.5">
                <span className="inline-block text-[11px] font-sans font-bold text-[#5C725A] bg-[#EFF6EE] border border-[#CCE0CB] px-2 py-0.5 rounded-md truncate max-w-xs">
                  Paket Dipilih: {selectedPackageName}
                </span>
              </div>
            )}
            <p className="text-[11px] font-sans text-stone-500">
              {disclaimerData?.subtitle || 'Wajib membaca ketentuan di bawah hingga akhir sebelum memilih jadwal.'}
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Tutup Disclaimer"
            className="w-8 h-8 rounded-full bg-white hover:bg-stone-100 text-stone-500 hover:text-stone-800 border border-[#E8DDD6] flex items-center justify-center transition-all cursor-pointer shadow-2xs shrink-0 active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Disclaimer Content */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="p-4 sm:p-6 overflow-y-auto space-y-4 text-left divide-y divide-stone-100 no-scrollbar focus:outline-hidden"
          tabIndex={0}
        >
          <div className="bg-amber-50/80 border border-amber-200/90 rounded-xl p-3 flex items-start gap-2.5 text-amber-900 text-xs">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold font-serif">Penting untuk Diketahui:</p>
              <p className="font-sans leading-relaxed text-[11.5px] text-amber-800">
                Demi kenyamanan bersama, harap membaca seluruh ketentuan operasional di bawah ini. Tombol persetujuan <strong>"Paham"</strong> akan otomatis aktif setelah Anda menggulir halaman hingga ke bagian paling bawah.
              </p>
            </div>
          </div>

          {sections.map((section, sIdx) => (
            <div key={section.id || sIdx} className="pt-3.5 space-y-2">
              <h4 className="font-serif font-bold text-rose-700 text-xs sm:text-sm flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0 inline-block" />
                <span>{section.title}</span>
              </h4>
              <ol className="list-decimal pl-5 space-y-1.5 text-stone-700 font-sans text-xs sm:text-[13px] leading-relaxed">
                {(section.items || []).map((itemText, iIdx) => (
                  <li key={iIdx} className="pl-0.5">{itemText}</li>
                ))}
              </ol>
            </div>
          ))}

          {/* Bottom Confirmation Check Banner */}
          <div className="pt-4">
            <div
              className={`p-3.5 rounded-xl border text-center transition-all duration-300 flex items-center justify-center gap-2 ${
                hasScrolledToBottom
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-2xs'
                  : 'bg-stone-50 border-stone-200 text-stone-500'
              }`}
            >
              {hasScrolledToBottom ? (
                <>
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
                  <span className="text-xs font-serif font-bold">
                    ✓ Anda telah membaca seluruh isi ketentuan disclaimer resmi.
                  </span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4 text-stone-400 animate-bounce shrink-0" />
                  <span className="text-[11.5px] font-sans">
                    Gulir terus ke bawah sampai bagian ini untuk mengaktifkan tombol <strong>Paham</strong>.
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="p-3.5 sm:p-4 border-t border-[#E8DDD6] bg-[#FAF8F5] space-y-2">
          {/* Scroll Guidance Helper */}
          {!hasScrolledToBottom && (
            <div className="flex items-center justify-center gap-1.5 text-[10.5px] font-sans text-stone-500">
              <Lock className="w-3 h-3 text-stone-400" />
              <span>Gulir ke bawah hingga akhir disclaimer untuk membuka tombol</span>
            </div>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl font-serif text-xs font-bold uppercase tracking-wider text-stone-600 bg-white hover:bg-stone-100 border border-[#E8DDD6] transition-all cursor-pointer shadow-2xs active:scale-95"
            >
              Batal
            </button>

            <button
              type="button"
              disabled={!hasScrolledToBottom}
              onClick={onConfirm}
              className={`flex-2 py-2.5 px-4 rounded-xl font-serif text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer ${
                hasScrolledToBottom
                  ? 'bg-[#3A3A3A] hover:bg-[#2A2A2A] text-white border border-[#2A2A2A] ring-2 ring-[#5C725A]/40'
                  : 'bg-stone-200 text-stone-400 border border-stone-300 cursor-not-allowed opacity-60'
              }`}
              title={hasScrolledToBottom ? 'Lanjut ke pemilihan jadwal' : 'Harap membaca disclaimer sampai bawah'}
            >
              {hasScrolledToBottom ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#A9BCA7]" />
                  <span>Paham, Lanjut ke Reservasi</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-stone-400" />
                  <span>Baca Sampai Bawah (Paham)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
