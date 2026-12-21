import React, { useEffect, useState } from 'react';
import { X, Download, Eye, Trash2, MessageCircle, Check, Receipt } from 'lucide-react';
import {
  SavedClientInvoice,
  readClientInvoiceHistory,
  deleteClientInvoiceFromHistory,
  downloadBookingInvoicePng,
  renderBookingInvoiceDataUrl,
  CLIENT_INVOICES_UPDATED_EVENT
} from '../utils/downloadBookingInvoice';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface ClientInvoiceHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ClientInvoiceHistoryModal: React.FC<ClientInvoiceHistoryModalProps> = ({
  isOpen,
  onClose
}) => {
  const [invoices, setInvoices] = useState<SavedClientInvoice[]>([]);
  const [downloadingNo, setDownloadingNo] = useState<string | null>(null);
  const [downloadedNo, setDownloadedNo] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<{ invoiceNo: string; dataUrl: string } | null>(null);
  const [loadingPreviewNo, setLoadingPreviewNo] = useState<string | null>(null);

  useEscapeKey(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) {
      setPreviewState(null);
      return;
    }
    const load = () => setInvoices(readClientInvoiceHistory());
    load();
    window.addEventListener(CLIENT_INVOICES_UPDATED_EVENT, load);
    window.addEventListener('storage', load);
    return () => {
      window.removeEventListener(CLIENT_INVOICES_UPDATED_EVENT, load);
      window.removeEventListener('storage', load);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDownload = async (item: SavedClientInvoice) => {
    setDownloadingNo(item.invoiceNo);
    try {
      await downloadBookingInvoicePng(item.invoiceData);
      setDownloadedNo(item.invoiceNo);
      setTimeout(() => {
        setDownloadedNo((prev) => (prev === item.invoiceNo ? null : prev));
      }, 3000);
    } catch {
      alert('Gagal mengunduh E-Invoice. Klik "Lihat Gambar" lalu simpan gambarnya.');
    } finally {
      setDownloadingNo(null);
    }
  };

  const handlePreview = async (item: SavedClientInvoice) => {
    setLoadingPreviewNo(item.invoiceNo);
    try {
      const dataUrl = await renderBookingInvoiceDataUrl(item.invoiceData);
      setPreviewState({ invoiceNo: item.invoiceNo, dataUrl });
    } catch {
      alert('Gagal memuat pratinjau E-Invoice.');
    } finally {
      setLoadingPreviewNo(null);
    }
  };

  const handleDelete = (invoiceNo: string) => {
    if (!window.confirm(`Hapus arsip E-Invoice ${invoiceNo} dari perangkat ini?`)) return;
    setInvoices(deleteClientInvoiceFromHistory(invoiceNo));
    if (previewState?.invoiceNo === invoiceNo) {
      setPreviewState(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/65 flex items-center justify-center p-3 sm:p-5 animate-modal-backdrop"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invoice-history-title"
        className="relative max-w-lg w-full max-h-[90vh] bg-[#FDFBF7] rounded-2xl shadow-2xl border border-[#E5D9D1] flex flex-col overflow-hidden animate-modal-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#2A2A2A] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <Receipt className="w-5 h-5 text-[#A9BCA7] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="invoice-history-title" className="font-serif font-bold text-base text-white truncate">
                Riwayat E-Invoice Saya
              </h2>
              <p className="text-xs text-[#F2E9E4]/85 font-sans truncate">
                Tersimpan otomatis di perangkat ini
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0 motion-press"
            aria-label="Tutup riwayat E-Invoice"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {previewState ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewState(null)}
                  className="min-h-[44px] text-xs font-sans font-bold text-[#2A2A2A] bg-[#F2E9E4] hover:bg-[#E5D9D1] px-3.5 py-2 rounded-xl transition-colors motion-press"
                >
                  Kembali ke Daftar
                </button>
                <span className="text-xs font-sans font-bold text-[#465B45]">
                  {previewState.invoiceNo}
                </span>
              </div>
              <div className="rounded-xl overflow-hidden border border-[#E5D9D1] bg-white">
                <img
                  src={previewState.dataUrl}
                  alt={`E-Invoice ${previewState.invoiceNo}`}
                  width={800}
                  height={1100}
                  className="w-full h-auto block"
                />
              </div>
              <p className="text-xs text-[#57534E] text-center font-sans">
                Pada ponsel, tekan dan tahan gambar di atas untuk langsung menyimpannya ke galeri.
              </p>
            </div>
          ) : invoices.length === 0 ? (
            <div className="py-10 text-center space-y-2.5">
              <Receipt className="w-8 h-8 text-[#465B45] mx-auto" aria-hidden="true" />
              <p className="font-serif font-bold text-base text-[#2A2A2A]">Belum ada E-Invoice tersimpan</p>
              <p className="text-xs text-[#57534E] font-sans max-w-xs mx-auto leading-relaxed">
                Reservasi yang telah Anda selesaikan dari perangkat ini akan tampil otomatis di sini.
              </p>
            </div>
          ) : (
            invoices.map((item) => {
              const inv = item.invoiceData;
              const isDl = downloadingNo === item.invoiceNo;
              const isDone = downloadedNo === item.invoiceNo;
              const isLoadingPrev = loadingPreviewNo === item.invoiceNo;
              return (
                <div
                  key={item.invoiceNo}
                  className="bg-white rounded-xl border border-[#E5D9D1] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block text-[11px] font-sans font-bold text-[#465B45] bg-[#EDF3EC] border border-[#C6D8C4] px-2.5 py-0.5 rounded-lg">
                        {inv.invoiceNo}
                      </span>
                      <h3 className="font-serif font-bold text-sm text-[#2A2A2A] mt-1.5 truncate">
                        {inv.packageName}
                      </h3>
                      <p className="text-xs text-[#57534E] font-sans">
                        {inv.customerName} ({inv.studioName})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.invoiceNo)}
                      className="w-11 h-11 rounded-xl text-[#57534E] hover:text-[#991B1B] hover:bg-rose-50 transition-colors flex items-center justify-center shrink-0 motion-press"
                      aria-label={`Hapus E-Invoice ${item.invoiceNo}`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="bg-[#FAF6F2] rounded-xl p-3 text-xs font-sans space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#57534E]">Jadwal</span>
                      <span className="font-bold text-[#2A2A2A] text-right">{inv.scheduleText}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#57534E]">Total Tagihan</span>
                      <span className="font-bold text-[#2A2A2A]">Rp {inv.grandTotal.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#57534E]">
                        {inv.paymentOption === 'dp' ? 'Nominal DP 50%' : 'Dibayar (Lunas)'}
                      </span>
                      <span className="font-bold text-[#465B45]">Rp {inv.paidAmount.toLocaleString('id-ID')}</span>
                    </div>
                    {inv.paymentOption === 'dp' && inv.remainingAmount > 0 && (
                      <div className="flex justify-between gap-2">
                        <span className="text-[#57534E]">Sisa di Studio</span>
                        <span className="font-bold text-[#6B4E3B]">Rp {inv.remainingAmount.toLocaleString('id-ID')}</span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isDl}
                      onClick={() => handleDownload(item)}
                      className={`min-h-[44px] py-2.5 px-3 rounded-xl font-sans font-bold text-xs flex items-center justify-center gap-1.5 transition-colors border motion-press ${
                        isDone
                          ? 'bg-[#EDF3EC] text-[#2F422E] border-[#A9BCA7]'
                          : 'bg-[#2A2A2A] hover:bg-[#1E1E1E] text-white border-[#2A2A2A]'
                      } disabled:opacity-60`}
                    >
                      {isDone ? <Check className="w-4 h-4" aria-hidden="true" /> : <Download className="w-4 h-4 text-[#A9BCA7]" aria-hidden="true" />}
                      <span>{isDl ? 'Menyiapkan...' : isDone ? 'Terunduh' : 'Unduh PNG'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isLoadingPrev}
                      onClick={() => handlePreview(item)}
                      className="min-h-[44px] py-2.5 px-3 rounded-xl bg-[#F2E9E4] hover:bg-[#E5D9D1] text-[#2A2A2A] border border-[#E5D9D1] font-sans font-bold text-xs flex items-center justify-center gap-1.5 transition-colors motion-press disabled:opacity-60"
                    >
                      <Eye className="w-4 h-4 text-[#465B45]" aria-hidden="true" />
                      <span>{isLoadingPrev ? 'Memuat...' : 'Lihat Gambar'}</span>
                    </button>
                  </div>

                  {item.waUrl && (
                    <a
                      href={item.waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#EDF3EC] hover:bg-[#DFEBDD] text-[#2F422E] border border-[#C6D8C4] font-sans font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Buka Konfirmasi WhatsApp Admin</span>
                    </a>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
