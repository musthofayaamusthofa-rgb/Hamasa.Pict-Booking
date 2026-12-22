import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Camera,
  Check,
  Clock3,
  Copy,
  CreditCard,
  Download,
  Instagram,
  LoaderCircle,
  Lock,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Smartphone,
  Trash2,
  Truck,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useStudioConfig, getPaymentConfig } from '../utils/studioConfigManager';
import {
  validateQrisEligibility,
  renderDynamicQrisPosterDataUrl,
  QRIS_DEFAULT_MAX_AMOUNT
} from '../utils/dynamicQris';
import {
  GOOGLE_SHEETS_SCRIPT_URL as GOOGLE_APPS_SCRIPT_URL,
  fetchBookingApi,
  getTodayJakartaYmd,
} from '../utils/bookingApi';
import {
  BookingInvoiceData,
  downloadBookingInvoicePng,
  saveClientInvoiceToHistory,
} from '../utils/downloadBookingInvoice';
import { useEscapeKey } from '../hooks/useEscapeKey';

const EXTRA_PENDING_QUEUE_KEY = 'hamasapict_pending_extra_bookings_v1';

function formatIndonesianExtraDate(ymd: string): string {
  try {
    const [y, m, d] = String(ymd || '').split('-').map(Number);
    if (!y || !m || !d) return ymd;
    const dt = new Date(y, m - 1, d);
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(dt);
  } catch {
    return ymd;
  }
}

function readPendingExtraQueue(): any[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(EXTRA_PENDING_QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePendingExtraQueue(items: any[]) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(EXTRA_PENDING_QUEUE_KEY, JSON.stringify(items.slice(-15)));
  } catch {}
}

export type ExtraCartCategory = 'MUA' | 'CETAK' | 'BINGKAI';

export interface ExtraCartItem {
  id: string;
  category: ExtraCartCategory;
  itemName: string;
  vendor?: string;
  price: number;
  qty: number;
}

const ADMIN_STUDIO_1_WA = '6287777538164';
const ADMIN_STUDIO_2_WA = '6285168879214';

const FORM_STORAGE_KEY = 'hamasapict_extra_checkout_form';

interface PersistedExtraForm {
  step?: 1 | 2 | 3;
  selectedStudio?: 'Studio 1' | 'Studio 2';
  selectedDate?: string;
  selectedTime?: string;
  pickupNote?: string;
  customerName?: string;
  customerPhone?: string;
  customerInstagram?: string;
  paymentType?: 'dp' | 'full';
  paymentMethod?: 'qris' | 'bca';
  isScheduleConfirmed?: boolean;
  confirmedDate?: string;
  confirmedTime?: string;
  confirmedStudio?: 'Studio 1' | 'Studio 2' | '';
}

const getSavedFormData = (): PersistedExtraForm => {
  try {
    const raw = localStorage.getItem(FORM_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

interface ExtraCheckoutModalProps {
  isOpen: boolean;
  items: ExtraCartItem[];
  onClose: () => void;
  onUpdateQty: (id: string, nextQty: number) => void;
  onRemoveItem: (id: string) => void;
  selectedMuaStudio: 'Studio 1' | 'Studio 2';
  onSelectStudio?: (studio: 'Studio 1' | 'Studio 2') => void;
  onSubmit: (payload: {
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
    paymentProofImage?: string;
    paymentProofFileName?: string;
  }) => string | void;
}

export const ExtraCheckoutModal: React.FC<ExtraCheckoutModalProps> = ({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  selectedMuaStudio,
  onSelectStudio,
  onSubmit,
}) => {
  const studioConfig = useStudioConfig();
  const paymentConfig = useMemo(() => getPaymentConfig(studioConfig), [studioConfig]);
  const savedData = useMemo(() => getSavedFormData(), [isOpen]);
  useEscapeKey(isOpen, onClose);

  const [step, setStep] = useState<1 | 2 | 3>(() => savedData.step || 1);
  const [selectedStudio, setSelectedStudio] = useState<'Studio 1' | 'Studio 2'>(() => {
    return savedData.selectedStudio || selectedMuaStudio || 'Studio 1';
  });
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return savedData.selectedDate || getTodayJakartaYmd();
  });
  const [selectedTime, setSelectedTime] = useState<string>(() => {
    return savedData.selectedTime || '10:00';
  });
  const [pickupNote, setPickupNote] = useState<string>(() => {
    return savedData.pickupNote || '';
  });
  const [customerName, setCustomerName] = useState<string>(() => {
    return savedData.customerName || '';
  });
  const [customerPhone, setCustomerPhone] = useState<string>(() => {
    return savedData.customerPhone || '';
  });
  const [customerInstagram, setCustomerInstagram] = useState<string>(() => {
    return savedData.customerInstagram || '';
  });
  const isQrisEnabled = paymentConfig.qrisEnabled !== false;
  const isBcaEnabled = paymentConfig.bcaEnabled !== false;
  const isDpEnabled = paymentConfig.dpEnabled !== false;
  const isFullPaymentEnabled = paymentConfig.fullPaymentEnabled !== false;

  const [paymentType, setPaymentType] = useState<'dp' | 'full'>(() => {
    const preferred = savedData.paymentType || 'dp';
    if (preferred === 'dp' && paymentConfig.dpEnabled === false && paymentConfig.fullPaymentEnabled !== false) return 'full';
    if (preferred === 'full' && paymentConfig.fullPaymentEnabled === false && paymentConfig.dpEnabled !== false) return 'dp';
    return preferred;
  });
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'bca'>(() => {
    const preferred = savedData.paymentMethod || 'qris';
    if (preferred === 'qris' && paymentConfig.qrisEnabled === false && paymentConfig.bcaEnabled !== false) return 'bca';
    if (preferred === 'bca' && paymentConfig.bcaEnabled === false && paymentConfig.qrisEnabled !== false) return 'qris';
    return preferred;
  });

  useEffect(() => {
    if (paymentType === 'dp' && !isDpEnabled && isFullPaymentEnabled) {
      setPaymentType('full');
    } else if (paymentType === 'full' && !isFullPaymentEnabled && isDpEnabled) {
      setPaymentType('dp');
    }
  }, [paymentType, isDpEnabled, isFullPaymentEnabled]);

  useEffect(() => {
    if (paymentMethod === 'qris' && !isQrisEnabled && isBcaEnabled) {
      setPaymentMethod('bca');
    } else if (paymentMethod === 'bca' && !isBcaEnabled && isQrisEnabled) {
      setPaymentMethod('qris');
    }
  }, [paymentMethod, isQrisEnabled, isBcaEnabled]);

  const [isScheduleConfirmed, setIsScheduleConfirmed] = useState<boolean>(() => {
    return Boolean(savedData.isScheduleConfirmed);
  });
  const [confirmedDate, setConfirmedDate] = useState<string>(() => savedData.confirmedDate || '');
  const [confirmedTime, setConfirmedTime] = useState<string>(() => savedData.confirmedTime || '');
  const [confirmedStudio, setConfirmedStudio] = useState<'Studio 1' | 'Studio 2' | ''>(() => savedData.confirmedStudio || '');

  const [copiedAccount, setCopiedAccount] = useState<boolean>(false);
  const [dynamicQrisDataUrl, setDynamicQrisDataUrl] = useState<string>('');
  const [paymentProofImage, setPaymentProofImage] = useState<string | null>(null);
  const [paymentProofFileName, setPaymentProofFileName] = useState<string>('');
  const [honeypotWebsite, setHoneypotWebsite] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState(false);
  const [invoiceDownloaded, setInvoiceDownloaded] = useState(false);
  const [extraWaReadyOverlay, setExtraWaReadyOverlay] = useState<{
    waUrl: string;
    sheetSaved: boolean;
    proofUploading: boolean;
    proofUploaded: boolean;
    customerName: string;
    packageName: string;
    scheduleText: string;
    studioName: string;
    invoiceData: BookingInvoiceData;
  } | null>(null);

  // Auto-flush antrean extra booking tertunda jika sebelumnya sinyal HP sempat terputus
  useEffect(() => {
    let active = true;
    const flushExtraQueue = async () => {
      const queue = readPendingExtraQueue();
      if (queue.length === 0) return;
      const now = Date.now();
      for (const item of queue) {
        if (!active) break;
        if (item._queuedAt && now - item._queuedAt > 24 * 60 * 60 * 1000) {
          writePendingExtraQueue(readPendingExtraQueue().filter((q) => q && q.booking_id !== item.booking_id));
          continue;
        }
        try {
          const { _queuedAt, _hp, website_url, ...cleanPayload } = item;
          const res = await fetchBookingApi('', {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(cleanPayload),
            keepalive: true,
          });
          if (res.ok) {
            const data = await res.json().catch(() => ({} as any));
            if (data?.status === 'SUCCESS' || data?.code === 'DUPLICATE') {
              writePendingExtraQueue(readPendingExtraQueue().filter((q) => q && q.booking_id !== item.booking_id));
            }
          }
        } catch {}
      }
    };
    void flushExtraQueue();
    window.addEventListener('online', flushExtraQueue);
    return () => {
      active = false;
      window.removeEventListener('online', flushExtraQueue);
    };
  }, []);

  // Sync studio if selectedMuaStudio changes and no local choice was explicitly made
  useEffect(() => {
    if (selectedMuaStudio && !savedData.selectedStudio) {
      setSelectedStudio(selectedMuaStudio);
    }
  }, [selectedMuaStudio, savedData.selectedStudio]);

  // Persist form data on changes
  useEffect(() => {
    if (extraWaReadyOverlay || items.length === 0) return;
    try {
      const dataToSave: PersistedExtraForm = {
        step,
        selectedStudio,
        selectedDate,
        selectedTime,
        pickupNote,
        customerName,
        customerPhone,
        customerInstagram,
        paymentType,
        paymentMethod,
        isScheduleConfirmed,
        confirmedDate,
        confirmedTime,
        confirmedStudio,
      };
      localStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(dataToSave));
    } catch (e) {
      console.warn('Gagal menyimpan form extra checkout:', e);
    }
  }, [
    step,
    selectedStudio,
    selectedDate,
    selectedTime,
    pickupNote,
    customerName,
    customerPhone,
    customerInstagram,
    paymentType,
    paymentMethod,
    isScheduleConfirmed,
    confirmedDate,
    confirmedTime,
    confirmedStudio,
  ]);

  // If user modifies schedule after confirming, reset confirmation status
  useEffect(() => {
    if (isScheduleConfirmed) {
      const isDateChanged = Boolean(confirmedDate && selectedDate !== confirmedDate);
      const isTimeChanged = Boolean(confirmedTime && selectedTime !== confirmedTime);
      const isStudioChanged = Boolean(confirmedStudio && selectedStudio !== confirmedStudio);

      if (isDateChanged || isTimeChanged || isStudioChanged) {
        setIsScheduleConfirmed(false);
      }
    }
  }, [selectedDate, selectedTime, selectedStudio, isScheduleConfirmed, confirmedDate, confirmedTime, confirmedStudio]);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.qty, 0),
    [items]
  );
  const qrisFeePercent = Math.min(100, Math.max(0, Math.round((Number(paymentConfig.qrisFeePercent ?? 1) || 0) * 100) / 100));
  const qrisFeePercentLabel = String(qrisFeePercent);
  const qrisMaxAmount = Number(paymentConfig.qrisMaxAmount ?? QRIS_DEFAULT_MAX_AMOUNT) || QRIS_DEFAULT_MAX_AMOUNT;
  const qrisDpOnly = paymentConfig.qrisDpOnly !== false;
  const qrisFee = qrisFeePercent > 0 ? Math.round(subtotal * (qrisFeePercent / 100)) : 0;
  const prospectiveQrisTotal = subtotal + qrisFee;
  const prospectiveQrisPayAmount = Math.round(paymentType === 'dp' ? prospectiveQrisTotal / 2 : prospectiveQrisTotal);
  const qrisEligibility = validateQrisEligibility({
    paymentOption: paymentType,
    amount: prospectiveQrisPayAmount,
    qrisEnabled: isQrisEnabled,
    maxAmount: qrisMaxAmount,
    dpOnly: qrisDpOnly
  });
  const isQrisSelectable = qrisEligibility.allowed;

  useEffect(() => {
    if (paymentMethod === 'qris' && !isQrisSelectable && isBcaEnabled) {
      setPaymentMethod('bca');
    }
  }, [paymentMethod, isQrisSelectable, isBcaEnabled]);

  const totalWithFee = subtotal + (paymentMethod === 'qris' && isQrisSelectable ? qrisFee : 0);
  const paymentAmount = Math.round(paymentType === 'dp' ? totalWithFee / 2 : totalWithFee);

  useEffect(() => {
    let cancelled = false;
    if (paymentMethod !== 'qris' || !isQrisSelectable || paymentAmount <= 0) {
      setDynamicQrisDataUrl('');
      return;
    }
    renderDynamicQrisPosterDataUrl({
      staticPayload: paymentConfig.qrisStaticPayload,
      amount: paymentAmount,
      referenceLabel: `Extra ${selectedStudio}`
    })
      .then((res) => {
        if (!cancelled) setDynamicQrisDataUrl(res.dataUrl);
      })
      .catch(() => {
        if (!cancelled) setDynamicQrisDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [paymentMethod, isQrisSelectable, paymentAmount, paymentConfig.qrisStaticPayload, selectedStudio]);

  const canSubmit =
    items.length > 0 &&
    customerName.trim() !== '' &&
    customerPhone.trim() !== '' &&
    selectedDate.trim() !== '' &&
    selectedTime.trim() !== '' &&
    !!paymentProofImage;

  const compressPaymentProof = async (file: File): Promise<string> => {
    const drawToJpeg = (source: CanvasImageSource, w: number, h: number, maxDim: number, q: number): string => {
      const scale = Math.min(1, maxDim / Math.max(1, w, h));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return '';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', q);
    };

    const passes: Array<[number, number]> = [[840, 0.66], [680, 0.56], [540, 0.48], [440, 0.42]];

    // Jalur 1: createImageBitmap (hemat RAM untuk HP)
    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(file);
        try {
          let best = '';
          for (const [dim, q] of passes) {
            const out = drawToJpeg(bitmap, bitmap.width, bitmap.height, dim, q);
            if (out) {
              best = out;
              if (out.length <= 220000) return out;
            }
          }
          if (best) return best;
        } finally {
          try { bitmap.close(); } catch {}
        }
      } catch {}
    }

    // Jalur 2: ObjectURL / FileReader
    return new Promise((resolve, reject) => {
      const objUrl = typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(file) : '';
      const cleanup = () => { if (objUrl) { try { URL.revokeObjectURL(objUrl); } catch {} } };
      const runImg = (src: string) => {
        const image = new Image();
        image.onerror = () => { cleanup(); reject(new Error('Format bukti transfer tidak valid.')); };
        image.onload = () => {
          let best = '';
          for (const [dim, q] of passes) {
            const out = drawToJpeg(image, image.naturalWidth || image.width, image.naturalHeight || image.height, dim, q);
            if (out) {
              best = out;
              if (out.length <= 220000) break;
            }
          }
          cleanup();
          if (best) resolve(best);
          else reject(new Error('Browser tidak mendukung kompresi gambar.'));
        };
        image.src = src;
      };
      if (objUrl) {
        runImg(objUrl);
      } else {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Bukti transfer tidak dapat dibaca.'));
        reader.onload = () => runImg(String(reader.result));
        reader.readAsDataURL(file);
      }
    });
  };

  const handleProofUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    if (!isImage) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Ukuran file terlalu besar. Maksimal 5MB.');
      return;
    }

    try {
      const compressedImage = await compressPaymentProof(file);
      setPaymentProofImage(compressedImage);
      setPaymentProofFileName(file.name);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Bukti transfer tidak dapat diproses.');
    } finally {
      event.target.value = '';
    }
  };

  const handleRemoveProof = () => {
    setPaymentProofImage(null);
    setPaymentProofFileName('');
  };

  const handleStudioChange = (newStudio: 'Studio 1' | 'Studio 2') => {
    setSelectedStudio(newStudio);
    if (onSelectStudio) {
      onSelectStudio(newStudio);
    }
  };

  const submitExtraBookingToSheets = async (itemsToSave: ExtraCartItem[]) => {
    const rincianItem = itemsToSave
      .map((item) => `- ${item.qty}x ${item.itemName}${item.vendor ? ` ${item.vendor}` : ''}`)
      .join('\n');

    const extraBookingId = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `extra-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const compactDate = String(selectedDate || getTodayJakartaYmd()).replace(/[^0-9]/g, '').slice(0, 8);
    const extraSuffix = extraBookingId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-5) || String(Date.now()).slice(-5);
    const extraInvoiceNo = `INV-EXT-${compactDate}-${extraSuffix}`;

    // Fase 1: Kirim data teks ringan (< 2 KB) terlebih dahulu agar pasti tersimpan ke Spreadsheet
    const lightPayload = {
      action: 'extra_booking',
      booking_id: extraBookingId,
      invoice_no: extraInvoiceNo,
      jenisPesanan: `EXTRA/MUA (${selectedStudio})`,
      namaLengkap: customerName,
      whatsapp: customerPhone,
      instagram: customerInstagram,
      jadwal: `${selectedDate} ${selectedTime}`,
      lokasi: pickupNote,
      studio: selectedStudio,
      rincianItem,
      totalBiaya: totalWithFee,
      paid_amount: paymentAmount,
      payment_option: paymentType,
      payment_method_code: paymentMethod,
      opsiPembayaran: paymentType === 'dp' ? 'DP 50%' : 'LUNAS',
      metodePembayaran: paymentMethod === 'qris' ? 'QRIS Dinamis' : `Transfer BCA ${paymentConfig.accountNumber || paymentConfig.bcaAccountNumber || '0113324021'}`,
      _hp: honeypotWebsite,
      paymentProofImage: '',
      paymentProofFileName: paymentProofFileName || '',
    };

    // Simpan ke antrean lokal terlebih dahulu (crash-proof)
    const prevQueue = readPendingExtraQueue().filter((q) => q && q.booking_id !== extraBookingId);
    writePendingExtraQueue([...prevQueue, { ...lightPayload, _queuedAt: Date.now() }]);

    const hasInlineProof = Boolean(paymentProofImage && paymentProofImage.length > 50 && paymentProofImage.length < 750000);
    const hasSafeProofToUpload = Boolean(paymentProofImage && paymentProofImage.length > 50 && paymentProofImage.length < 1100000);

    const tryPostExtra = async (payloadObj: Record<string, any>, timeoutMs: number, useKeepalive: boolean) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetchBookingApi('', {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payloadObj),
          signal: controller.signal,
          ...(useKeepalive ? { keepalive: true } : {}),
        });
        if (!res.ok) return { ok: false, row: 0, proofUrl: '' };
        const data = await res.json().catch(() => ({} as any));
        return {
          ok: data?.status === 'SUCCESS' || data?.code === 'DUPLICATE',
          row: Number(data?.row) || 0,
          proofUrl: String(data?.proofUrl || ''),
        };
      } catch {
        return { ok: false, row: 0, proofUrl: '' };
      } finally {
        clearTimeout(timer);
      }
    };

    // Percobaan 1 (Hybrid Direct): Kirim langsung dengan bukti terkompresi (< 220KB) agar link Drive langsung masuk Spreadsheet di HP & PC
    const firstPayload = hasInlineProof
      ? { ...lightPayload, paymentProofImage: paymentProofImage || '' }
      : lightPayload;
    let saveRes = await tryPostExtra(firstPayload, hasInlineProof ? 22000 : 12000, !hasInlineProof);

    // Percobaan 2 (Fallback Ringan): Jika timeout/gangguan jaringan, simpan teks ringan dulu
    if (!saveRes.ok) {
      await new Promise((r) => setTimeout(r, 700));
      saveRes = await tryPostExtra(lightPayload, 12000, true);
    }

    if (saveRes.ok) {
      writePendingExtraQueue(readPendingExtraQueue().filter((q) => q && q.booking_id !== extraBookingId));
    } else if (GOOGLE_APPS_SCRIPT_URL) {
      // Fallback darurat langsung ke Google Apps Script via sendBeacon / no-cors keepalive
      try {
        const blob = new Blob([JSON.stringify(lightPayload)], { type: 'text/plain;charset=utf-8' });
        if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
          navigator.sendBeacon(GOOGLE_APPS_SCRIPT_URL, blob);
        } else {
          void fetch(GOOGLE_APPS_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(lightPayload),
            keepalive: true,
          });
        }
      } catch {}
    }

    const proofUploadedInPhase1 = Boolean(saveRes.proofUrl && /^https?:\/\//i.test(saveRes.proofUrl));
    const needsPhase2ProofUpload = saveRes.ok && !proofUploadedInPhase1 && hasSafeProofToUpload;

    return {
      extraBookingId,
      extraInvoiceNo,
      sheetSaved: saveRes.ok,
      savedRow: saveRes.row || 0,
      proofUploadedInPhase1,
      needsPhase2ProofUpload,
    };
  };

  const handleSubmit = async () => {
    if (!canSubmit || isSubmitting) return;

    setIsSubmitting(true);
    const itemsSnapshot = [...items];
    const proofSnapshot = paymentProofImage;
    const proofNameSnapshot = paymentProofFileName || `bukti_extra_${Date.now()}.jpg`;

    // 1. SIMPAN KE GOOGLE SPREADSHEET TERLEBIH DAHULU
    let sheetResult = {
      extraBookingId: `extra-${Date.now()}`,
      extraInvoiceNo: `INV-EXT-${String(selectedDate || getTodayJakartaYmd()).replace(/[^0-9]/g, '').slice(0, 8)}-${String(Date.now()).slice(-5)}`,
      sheetSaved: false,
      savedRow: 0,
      proofUploadedInPhase1: false,
      needsPhase2ProofUpload: false,
    };
    try {
      sheetResult = await submitExtraBookingToSheets(itemsSnapshot);
    } catch (error) {
      console.error('Gagal menyimpan extra booking ke Google Sheets:', error);
    }

    const checkoutPayload = {
      invoiceNo: sheetResult.extraInvoiceNo,
      items: itemsSnapshot,
      selectedStudio,
      selectedDate,
      selectedTime,
      pickupNote,
      customerName,
      customerPhone,
      customerInstagram,
      paymentType,
      paymentMethod,
      paymentAmount,
      total: totalWithFee,
      paymentProofImage: proofSnapshot || undefined,
      paymentProofFileName: proofNameSnapshot || undefined,
    };

    const whatsappUrl = onSubmit(checkoutPayload) || '';

    // Susun data E-Invoice Resmi untuk layanan MUA, Kebaya, Hairdo / Cetak
    const totalQty = itemsSnapshot.reduce((acc, it) => acc + it.qty, 0);
    const hasMuaItems = itemsSnapshot.some((it) => it.category === 'MUA');
    const summaryTitle =
      itemsSnapshot.length === 1
        ? `${itemsSnapshot[0].qty}x ${itemsSnapshot[0].itemName}${itemsSnapshot[0].vendor ? ` (${itemsSnapshot[0].vendor})` : ''}`
        : hasMuaItems
          ? `MUA, Kebaya & Hairdo (${totalQty} Layanan)`
          : `Layanan Cetak & Bingkai (${totalQty} Item)`;

    const muaItemsText = itemsSnapshot
      .filter((it) => it.category === 'MUA')
      .map((it) => `${it.qty}x ${it.itemName}${it.vendor ? ` (${it.vendor})` : ''}`)
      .join(', ');
    const printFrameItemsText = itemsSnapshot
      .filter((it) => it.category !== 'MUA')
      .map((it) => `${it.qty}x ${it.itemName}`)
      .join(', ');

    const studioFullName =
      selectedStudio === 'Studio 2'
        ? 'Hamasa.Pict – Studio 2'
        : 'Hamasa.Pict – Studio 1';
    const studioAddress =
      selectedStudio === 'Studio 2'
        ? 'Ruko Gajayana, Jl. Simpang Gajayana No.Kav.P, Dinoyo, Kota Malang'
        : 'Ruko Hijau, Jl. Ir. Soekarno No.2, Dadaprejo, Junrejo, Kota Batu';
    const studioWhatsappDisplay =
      selectedStudio === 'Studio 2' ? '0851-6887-9214' : '0877-7753-8164';

    const formattedSchedule = `${formatIndonesianExtraDate(selectedDate)} • ${selectedTime} WIB`;
    const appliedQrisFee = paymentMethod === 'qris' ? Math.round(qrisFee) : 0;
    const roundedTotal = Math.round(totalWithFee);
    const paidNow = Math.round(paymentAmount);
    const remainingDue = Math.max(0, roundedTotal - paidNow);
    const issuedTimestamp =
      new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date()) + ' WIB';

    const frozenInvoiceData: BookingInvoiceData = {
      invoiceNo: sheetResult.extraInvoiceNo,
      issuedAt: issuedTimestamp,
      customerName: customerName || 'Pelanggan',
      customerPhone: customerPhone || '-',
      instagram: customerInstagram.trim().replace(/^@/, '') || undefined,
      studioName: studioFullName,
      studioAddress,
      studioWhatsappDisplay,
      packageName: summaryTitle,
      scheduleText: formattedSchedule,
      backdropText: pickupNote.trim() || `Di ${studioFullName}`,
      muaSummary: muaItemsText || undefined,
      addonsSummary: printFrameItemsText || undefined,
      packagePrice: Math.round(subtotal),
      addonsTotal: 0,
      muaTotal: 0,
      overtimeFee: 0,
      discountValue: 0,
      qrisFee: appliedQrisFee,
      qrisFeePercent,
      grandTotal: roundedTotal,
      paymentOption: paymentType,
      paidAmount: paidNow,
      remainingAmount: remainingDue,
      paymentMethodLabel:
        paymentMethod === 'bca'
          ? `Transfer BCA ${paymentConfig.accountNumber || paymentConfig.bcaAccountNumber || '0113324021'}`
          : (qrisFeePercent > 0 ? `QRIS Hamasa.Pict (Fee ${qrisFeePercentLabel}%)` : 'QRIS Hamasa.Pict'),
      proofUploaded: sheetResult.proofUploadedInPhase1,
    };

    // Simpan otomatis E-Invoice ke riwayat perangkat (tombol 🧾 E-Invoice Saya)
    saveClientInvoiceToHistory(frozenInvoiceData, whatsappUrl);

    setInvoiceDownloaded(false);
    setIsSubmitting(false);

    // Tampilkan Pop-up E-Invoice (klien wajib menekan Unduh E-Invoice terlebih dahulu sebelum tombol Buka WhatsApp terbuka!)
    setExtraWaReadyOverlay({
      waUrl: whatsappUrl,
      sheetSaved: sheetResult.sheetSaved,
      proofUploading: sheetResult.needsPhase2ProofUpload,
      proofUploaded: sheetResult.proofUploadedInPhase1,
      customerName: customerName || 'Pelanggan',
      packageName: summaryTitle,
      scheduleText: formattedSchedule,
      studioName: studioFullName,
      invoiceData: frozenInvoiceData,
    });

    // Clear form draft storage setelah tersimpan
    try {
      localStorage.removeItem(FORM_STORAGE_KEY);
      localStorage.removeItem('hamasapict_extra_cart');
    } catch {}

    // Fase 2 (di latar belakang jika Percobaan 1 belum menyertakan link Drive)
    if (sheetResult.needsPhase2ProofUpload && proofSnapshot) {
      void (async () => {
        const proofPayload = {
          action: 'upload_proof',
          target_type: 'extra_booking',
          booking_id: sheetResult.extraBookingId,
          row: sheetResult.savedRow || 0,
          name: customerName || 'Extra',
          time: selectedTime || 'extra',
          image_base64: proofSnapshot,
          image_name: proofNameSnapshot,
        };
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12000);
        try {
          const pRes = await fetchBookingApi('', {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(proofPayload),
            signal: controller.signal,
          });
          if (pRes.ok) {
            const pData = await pRes.json().catch(() => ({} as any));
            if (pData?.status === 'SUCCESS') {
              const updatedInv = { ...frozenInvoiceData, proofUploaded: true };
              saveClientInvoiceToHistory(updatedInv, whatsappUrl);
              setExtraWaReadyOverlay((prev) =>
                prev
                  ? {
                      ...prev,
                      proofUploading: false,
                      proofUploaded: true,
                      invoiceData: updatedInv,
                    }
                  : prev
              );
              return;
            }
          }
        } catch {} finally {
          clearTimeout(timer);
        }
        setExtraWaReadyOverlay((prev) => (prev ? { ...prev, proofUploading: false } : prev));
      })();
    }
  };

  const handleCopyBankAccount = async () => {
    try {
      await navigator.clipboard.writeText(paymentConfig.accountNumber || '0113324021');
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 1500);
    } catch {
      setCopiedAccount(false);
    }
  };

  const handleScheduleConfirmation = () => {
    if (!selectedDate || !selectedTime) {
      alert('Mohon pilih tanggal dan jam terlebih dahulu sebelum konfirmasi ke WA Admin.');
      return;
    }

    const cartDetailsString = items
      .map((item) => `- ${item.qty}x ${item.itemName}${item.vendor ? ` ${item.vendor}` : ''}`)
      .join('\n');
    const recipientWaNumber = selectedStudio === 'Studio 2' ? ADMIN_STUDIO_2_WA : ADMIN_STUDIO_1_WA;
    const locationName = selectedStudio === 'Studio 2' ? 'Dinoyo (Kota Malang)' : 'Junrejo / Karangploso (Kab. Malang)';

    const message = encodeURIComponent(
      `Halo Admin ${selectedStudio} Hamasa.Pict, saya ingin konfirmasi ketersediaan jadwal untuk pesanan layanan ekstra berikut:

*Rincian Pesanan:*
${cartDetailsString}

*Jadwal & Lokasi:*
- Studio Tujuan: ${selectedStudio} - ${locationName}
- Tanggal: ${selectedDate}
- Jam: ${selectedTime}
- Lokasi Layanan: ${pickupNote || 'Belum diisi'}

Apakah slot dan layanan di atas tersedia?`
    );

    setIsScheduleConfirmed(true);
    setConfirmedDate(selectedDate);
    setConfirmedTime(selectedTime);
    setConfirmedStudio(selectedStudio);

    // Save immediately to localStorage
    try {
      const dataToSave: PersistedExtraForm = {
        step: 2,
        selectedStudio,
        selectedDate,
        selectedTime,
        pickupNote,
        customerName,
        customerPhone,
        customerInstagram,
        paymentType,
        paymentMethod,
        isScheduleConfirmed: true,
        confirmedDate: selectedDate,
        confirmedTime: selectedTime,
        confirmedStudio: selectedStudio,
      };
      localStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(dataToSave));
    } catch {}

    window.open(`https://api.whatsapp.com/send?phone=${recipientWaNumber}&text=${message}`, '_blank', 'noopener,noreferrer');
  };

  if (!isOpen && !extraWaReadyOverlay) return null;

  if (extraWaReadyOverlay) {
    return (
      <div className="fixed inset-0 z-[110] bg-black/75 flex items-center justify-center p-4 animate-modal-backdrop">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Status pesanan dan unduh E-Invoice"
          className="relative max-w-md w-full max-h-[92vh] overflow-y-auto bg-[#FDFBF7] rounded-2xl shadow-2xl border border-[#E8DDD6] p-5 sm:p-6 space-y-4 text-center animate-modal-panel"
        >
          <div
            className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center shadow-sm border ${
              extraWaReadyOverlay.sheetSaved
                ? 'bg-[#EBF2EA] text-[#2D452B] border-[#CDE0CB]'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {extraWaReadyOverlay.sheetSaved ? <Check className="w-6 h-6" /> : <Clock3 className="w-6 h-6" />}
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F2E9E4] border border-[#E8DDD6] text-[10px] font-mono font-bold text-[#465B45] tracking-wider uppercase">
              E-INVOICE • {extraWaReadyOverlay.invoiceData.invoiceNo}
            </div>
            <h3 className="font-serif font-bold text-lg text-[#2A2A2A]">
              {extraWaReadyOverlay.sheetSaved
                ? 'Pesanan Berhasil Tersimpan'
                : 'Melanjutkan Konfirmasi WhatsApp'}
            </h3>
            <p className="text-xs text-stone-600 font-century leading-relaxed">
              {extraWaReadyOverlay.sheetSaved
                ? 'Data pesanan Anda sudah masuk ke sistem jadwal Hamasa.Pict. Wajib unduh E-Invoice resmi terlebih dahulu untuk membuka tombol konfirmasi WhatsApp Admin.'
                : 'Koneksi sedang kurang stabil. Data pesanan Anda otomatis antre kirim ulang di latar belakang. Wajib unduh E-Invoice terlebih dahulu untuk membuka tombol WhatsApp Admin.'}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-[#E8DDD6] p-3.5 text-left text-xs space-y-1.5 font-century">
            <div className="flex justify-between gap-2">
              <span className="text-stone-600">Pemesan:</span>
              <span className="font-bold text-[#3A3A3A] text-right">{extraWaReadyOverlay.customerName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-stone-600">Layanan:</span>
              <span className="font-bold text-[#3A3A3A] text-right">{extraWaReadyOverlay.packageName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-stone-600">Jadwal:</span>
              <span className="font-bold text-[#3A3A3A] text-right">{extraWaReadyOverlay.scheduleText}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-stone-600">Studio:</span>
              <span className="font-bold text-[#3A3A3A] text-right">{extraWaReadyOverlay.studioName}</span>
            </div>
            <div className="pt-1.5 border-t border-stone-100 flex justify-between gap-2">
              <span className="text-stone-600">Total Tagihan:</span>
              <span className="font-bold text-[#2A2A2A] text-right">
                Rp {extraWaReadyOverlay.invoiceData.grandTotal.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-stone-600">
                {extraWaReadyOverlay.invoiceData.paymentOption === 'dp' ? 'Nominal DP 50%:' : 'Dibayar (Lunas):'}
              </span>
              <span className="font-extrabold text-[#465B45] text-right">
                Rp {extraWaReadyOverlay.invoiceData.paidAmount.toLocaleString('id-ID')}
              </span>
            </div>
            {extraWaReadyOverlay.sheetSaved && (
              <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-stone-600">Bukti Transfer:</span>
                {extraWaReadyOverlay.proofUploaded ? (
                  <span className="text-xs sm:text-sm font-extrabold text-[#2D452B] bg-[#EEF4EE] border border-[#A9BCA7] px-2.5 py-1 rounded-lg">
                    Terunggah ke Drive
                  </span>
                ) : extraWaReadyOverlay.proofUploading ? (
                  <span className="text-xs sm:text-sm font-bold text-amber-800">
                    Mengunggah di latar...
                  </span>
                ) : (
                  <span className="text-xs sm:text-sm font-extrabold text-amber-900 bg-amber-100 border border-amber-300 px-3 py-1 rounded-lg shadow-2xs tracking-tight">
                    Lampirkan di chat WA
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={isDownloadingInvoice}
              onClick={async () => {
                if (isDownloadingInvoice) return;
                setIsDownloadingInvoice(true);
                try {
                  await downloadBookingInvoicePng(extraWaReadyOverlay.invoiceData);
                  setInvoiceDownloaded(true);
                } catch {
                  alert('Gagal membuat file E-Invoice. Silakan coba lagi atau screenshot layar ini.');
                } finally {
                  setIsDownloadingInvoice(false);
                }
              }}
              className={`w-full min-h-[46px] py-3 px-5 rounded-xl font-serif font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer border motion-press ${
                invoiceDownloaded
                  ? 'bg-[#EEF4EE] text-[#2D452B] border-[#A9BCA7] hover:bg-[#E2EDE1]'
                  : 'bg-[#3A3A3A] hover:bg-[#2A2A2A] text-white border-[#3A3A3A]'
              } disabled:opacity-60`}
            >
              {isDownloadingInvoice ? (
                <>
                  <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
                  <span>Menyiapkan E-Invoice...</span>
                </>
              ) : invoiceDownloaded ? (
                <>
                  <Check className="w-4 h-4 text-[#2D452B] shrink-0" />
                  <span>E-Invoice Terunduh (Unduh Ulang)</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 text-[#A9BCA7] shrink-0" />
                  <span>Unduh E-Invoice Resmi (PNG)</span>
                </>
              )}
            </button>

            {invoiceDownloaded ? (
              <a
                href={extraWaReadyOverlay.waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[46px] py-3.5 px-5 rounded-xl bg-[#157A3D] hover:bg-[#116432] text-white font-serif font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-colors motion-press animate-fade-in"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white shrink-0" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
                <span>Buka WhatsApp Admin Sekarang</span>
              </a>
            ) : (
              <div className="space-y-1.5">
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Unduh E-Invoice terlebih dahulu untuk membuka WhatsApp"
                  className="w-full min-h-[46px] py-3.5 px-5 rounded-xl bg-stone-200 text-stone-500 border border-stone-300 font-serif font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-not-allowed select-none"
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Buka WhatsApp Admin Sekarang</span>
                </button>
                <p className="text-xs font-century font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 leading-snug">
                  Silakan tekan tombol <strong>Unduh E-Invoice Resmi (PNG)</strong> di atas terlebih dahulu agar tombol WhatsApp terbuka.
                </p>
              </div>
            )}

            <p className="text-xs font-century font-semibold text-[#465B45] bg-[#EEF4EE] border border-[#CDE0CB] rounded-xl px-3 py-2 leading-snug">
              E-Invoice otomatis tersimpan di perangkat ini dan dapat dibuka kembali lewat tombol <strong>E-Invoice Saya</strong>.
            </p>
            <button
              type="button"
              onClick={() => {
                setExtraWaReadyOverlay(null);
                setStep(1);
                setIsScheduleConfirmed(false);
                setPaymentProofImage(null);
                setPaymentProofFileName('');
                try {
                  localStorage.removeItem(FORM_STORAGE_KEY);
                  localStorage.removeItem('hamasapict_extra_checkout_open');
                } catch {}
                onClose();
              }}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-white hover:bg-[#F2E9E4] text-stone-700 border border-[#E8DDD6] font-century font-bold text-xs cursor-pointer transition-colors"
            >
              Tutup Jendela Ini
            </button>
          </div>
        </div>
      </div>
    );
  }

  const steps = [
    { id: 1, label: 'Pesanan' },
    { id: 2, label: 'Jadwal' },
    { id: 3, label: 'Pembayaran' },
  ];

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-2 sm:p-4 animate-modal-backdrop">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keranjang layanan tambahan"
        className="flex max-h-[92vh] sm:max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#292929] bg-[#FDFBF7] shadow-2xl animate-modal-panel"
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between gap-3 bg-[#1C1C1C] px-3.5 py-2.5 sm:px-4 sm:py-3 text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-[#A9BCA7] shrink-0">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-xs sm:text-sm font-bold uppercase tracking-wider text-white truncate">
                Keranjang Layanan
              </h3>
              <p className="text-[11px] font-sans text-stone-300">
                Rias MUA, Busana & Cetak
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-stone-200 hover:text-white hover:bg-white/20 transition-colors cursor-pointer"
            aria-label="Tutup checkout"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Segmented Step Indicator */}
        <div className="px-3 pt-2.5 pb-1 sm:px-4 sm:pt-3 shrink-0">
          <div className="grid grid-cols-3 gap-1 bg-[#E8DDD6]/70 p-1 rounded-xl">
            {steps.map((item) => {
              const isActive = step === item.id;
              const isDone = step > item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 3 && !isScheduleConfirmed) {
                      alert(`Mohon konfirmasi jadwal ke WhatsApp Admin ${selectedStudio} terlebih dahulu sebelum lanjut ke tahap pembayaran.`);
                      return;
                    }
                    setStep(item.id as 1 | 2 | 3);
                  }}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 py-1.5 px-1 rounded-lg text-[11px] sm:text-xs font-serif font-bold uppercase tracking-wide transition-colors ${
                    isActive
                      ? 'bg-[#2D2D2D] text-white shadow-xs'
                      : isDone
                        ? 'bg-white/80 text-[#2D452B] hover:bg-white'
                        : 'text-stone-600 hover:text-stone-900'
                  } cursor-pointer`}
                >
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono font-bold shrink-0 ${
                      isActive ? 'bg-[#A9BCA7] text-[#1E1E1E]' : isDone ? 'bg-[#2D452B] text-white' : 'bg-stone-300 text-stone-700'
                    }`}
                  >
                    {isDone ? '✓' : item.id}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2 sm:px-4 sm:py-3 space-y-3">
          {/* STEP 1: RINCIAN PESANAN */}
          {step === 1 && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#E8DDD6] bg-white p-3 sm:p-3.5 shadow-2xs">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="font-serif text-xs font-bold uppercase tracking-wider text-[#2E2E2E]">
                    Daftar Item Terpilih
                  </span>
                  <span className="rounded-full border border-[#E8DDD6] bg-[#F2E9E4] px-2 py-0.5 text-[10px] font-mono font-bold uppercase text-[#2E2E2E]">
                    {items.length} item
                  </span>
                </div>

                {items.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#D9CFC7] bg-[#FDFBF7] p-6 text-center text-xs text-stone-600">
                    Keranjang masih kosong. Silakan pilih layanan terlebih dahulu.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#E8DDD6] bg-[#FDFBF7] p-2.5 sm:p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="rounded bg-[#2D2D2D] px-1.5 py-0.5 text-[9.5px] font-mono font-bold uppercase text-white">
                                {item.category}
                              </span>
                              {item.vendor && (
                                <span className="text-[10px] font-bold uppercase text-[#465B45]">
                                  {item.vendor}
                                </span>
                              )}
                            </div>
                            <h5 className="mt-1 font-serif text-xs sm:text-sm font-bold text-[#2E2E2E] leading-snug">
                              {item.itemName}
                            </h5>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            aria-label={`Hapus ${item.itemName}`}
                            className="w-9 h-9 flex items-center justify-center rounded-lg text-stone-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                            title="Hapus item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between border-t border-[#E8DDD6]/60 pt-2">
                          {/* Stepper Qty */}
                          <div className="flex items-center gap-1.5 rounded-lg border border-[#E8DDD6] bg-white p-0.5 shadow-2xs">
                            <button
                              type="button"
                              aria-label={`Kurangi jumlah ${item.itemName}`}
                              onClick={() => onUpdateQty(item.id, Math.max(item.qty - 1, 1))}
                              className="flex h-8 w-8 items-center justify-center rounded hover:bg-[#F2E9E4] text-stone-700 cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-6 text-center font-mono text-xs font-bold text-[#2E2E2E]">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Tambah jumlah ${item.itemName}`}
                              onClick={() => onUpdateQty(item.id, item.qty + 1)}
                              className="flex h-8 w-8 items-center justify-center rounded bg-[#2D2D2D] text-white hover:bg-black cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="font-mono text-xs sm:text-sm font-bold text-[#2E2E2E]">
                            Rp {(item.price * item.qty).toLocaleString('id-ID')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: JADWAL & LOKASI */}
          {step === 2 && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#E8DDD6] bg-white p-3.5 sm:p-4 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[#2E2E2E]">
                    <CalendarDays className="h-4 w-4 text-[#465B45]" aria-hidden="true" />
                    <h4 className="font-serif text-xs sm:text-sm font-bold uppercase tracking-wider">
                      Waktu, Studio & Lokasi
                    </h4>
                  </div>
                </div>

                {/* Studio Hamasa.Pict Tujuan */}
                <div>
                  <label className="mb-1.5 block text-[10px] font-mono font-bold uppercase tracking-wider text-stone-600">
                    Pilih Studio Hamasa.Pict Tujuan
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleStudioChange('Studio 1')}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        selectedStudio === 'Studio 1'
                          ? 'border-[#2D2D2D] bg-[#F2E9E4] ring-1 ring-[#2D2D2D] shadow-2xs'
                          : 'border-[#E8DDD6] bg-[#FDFBF7] hover:bg-stone-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-xs font-bold text-[#2E2E2E]">Studio 1 (Junrejo)</span>
                        {selectedStudio === 'Studio 1' && <span className="text-[10px] text-[#2D452B] font-bold">✓</span>}
                      </div>
                      <span className="text-[10px] text-stone-600 font-mono block mt-0.5">WA: 0877-7753-8164</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStudioChange('Studio 2')}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        selectedStudio === 'Studio 2'
                          ? 'border-[#2D2D2D] bg-[#F2E9E4] ring-1 ring-[#2D2D2D] shadow-2xs'
                          : 'border-[#E8DDD6] bg-[#FDFBF7] hover:bg-stone-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-xs font-bold text-[#2E2E2E]">Studio 2 (Dinoyo)</span>
                        {selectedStudio === 'Studio 2' && <span className="text-[10px] text-[#2D452B] font-bold">✓</span>}
                      </div>
                      <span className="text-[10px] text-stone-600 font-mono block mt-0.5">WA: 0851-6887-9214</span>
                    </button>
                  </div>
                </div>

                {/* Pilih Tanggal & Jam */}
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="extra-checkout-date" className="mb-1 block text-[10px] font-mono font-bold uppercase tracking-wider text-stone-600">
                      Pilih Tanggal
                    </label>
                    <input
                      id="extra-checkout-date"
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full min-h-[44px] rounded-lg border border-[#E8DDD6] bg-[#FDFBF7] px-2.5 text-xs text-[#2E2E2E]"
                    />
                  </div>

                  <div>
                    <label htmlFor="extra-checkout-time" className="mb-1 block text-[10px] font-mono font-bold uppercase tracking-wider text-stone-600">
                      Pilih Jam
                    </label>
                    <div className="relative">
                      <Clock3 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#465B45]" aria-hidden="true" />
                      <input
                        id="extra-checkout-time"
                        type="time"
                        value={selectedTime}
                        onChange={(e) => setSelectedTime(e.target.value)}
                        className="w-full min-h-[44px] rounded-lg border border-[#E8DDD6] bg-[#FDFBF7] pl-8 pr-2.5 text-xs text-[#2E2E2E]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    Jam Make Up disarankan minimal 1 jam sebelum jadwal sesi foto.
                  </p>
                </div>

                <div>
                  <label htmlFor="extra-checkout-note" className="mb-1 flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-stone-600">
                    <MapPin className="h-3 w-3 text-[#465B45]" aria-hidden="true" />
                    Lokasi / Catatan Layanan
                  </label>
                  <textarea
                    id="extra-checkout-note"
                    rows={2}
                    value={pickupNote}
                    onChange={(e) => setPickupNote(e.target.value)}
                    placeholder="Contoh: Rias di studio / di rumah klien / alamat venue"
                    className="w-full rounded-lg border border-[#E8DDD6] bg-[#FDFBF7] px-2.5 py-2 text-xs text-[#2E2E2E] placeholder:text-stone-500 resize-none"
                  />
                </div>

                {/* WA Schedule Confirmation Block */}
                <div className="pt-1">
                  {!isScheduleConfirmed ? (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-2">
                      <div>
                        <p className="font-serif text-xs font-bold text-amber-950 uppercase tracking-wide">
                          Wajib Konfirmasi Jadwal ke WA Admin
                        </p>
                        <p className="text-[11px] text-amber-900 leading-relaxed mt-0.5">
                          Sebelum melakukan pembayaran, pastikan jadwal dan ketersediaan layanan telah dikonfirmasi ke WhatsApp Admin <strong>{selectedStudio}</strong>.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleScheduleConfirmation}
                        className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-[#157A3D] hover:bg-[#116432] text-white py-2.5 px-3 text-xs font-serif font-bold uppercase tracking-wider shadow-xs transition-colors motion-press cursor-pointer"
                      >
                        <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" aria-hidden="true">
                          <path d="M16 2C8.268 2 2 8.268 2 16c0 2.478.672 4.8 1.84 6.796L2 30l7.41-1.814A13.93 13.93 0 0 0 16 30c7.732 0 14-6.268 14-14S23.732 2 16 2Z" fill="white"/>
                          <path d="M22.5 19.5c-.3-.15-1.77-.873-2.044-.972-.274-.1-.474-.15-.673.15-.2.3-.773.972-.947 1.173-.174.2-.348.225-.648.075-.3-.15-1.267-.467-2.413-1.49-.892-.796-1.494-1.779-1.669-2.079-.174-.3-.018-.462.131-.61.134-.134.3-.35.45-.524.15-.174.2-.3.3-.5.1-.2.05-.374-.025-.524-.075-.15-.673-1.622-.922-2.22-.243-.583-.49-.504-.673-.513l-.574-.01c-.2 0-.524.075-.8.374-.274.3-1.047 1.023-1.047 2.495 0 1.472 1.072 2.895 1.222 3.095.15.2 2.11 3.22 5.11 4.514.714.308 1.272.492 1.707.63.717.228 1.37.196 1.886.119.575-.086 1.77-.724 2.02-1.423.248-.7.248-1.298.173-1.423-.074-.124-.274-.2-.574-.35Z" fill="#157A3D"/>
                        </svg>
                        <span>Konfirmasi Jadwal via WA ({selectedStudio})</span>
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                            ✓
                          </div>
                          <div className="min-w-0">
                            <p className="font-serif text-xs font-bold text-emerald-950 uppercase tracking-wide truncate">
                              Jadwal Dikonfirmasi ke WA Admin
                            </p>
                            <p className="text-[10px] text-emerald-800 font-mono truncate">
                              Admin {selectedStudio} ({selectedStudio === 'Studio 2' ? '0851-6887-9214' : '0877-7753-8164'})
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleScheduleConfirmation}
                          className="text-[11px] font-bold text-emerald-900 hover:text-emerald-950 underline shrink-0 cursor-pointer"
                        >
                          Buka Ulang WA
                        </button>
                      </div>
                      <p className="text-[11px] text-emerald-900 font-sans">
                        Ketersediaan telah dicek. Anda sekarang dapat melanjutkan ke tahap pembayaran.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: DATA & PEMBAYARAN */}
          {step === 3 && (
            <div className="space-y-3">
              {/* Studio & Jadwal Summary Pill */}
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-700 text-[10px] font-bold text-white">
                    ✓
                  </span>
                  <div>
                    <span className="font-bold text-emerald-950 font-serif">
                      {selectedStudio === 'Studio 2' ? 'Studio 2 (Dinoyo)' : 'Studio 1 (Junrejo)'}
                    </span>
                    <span className="text-emerald-800 font-mono block text-[10px]">
                      {selectedDate} • {selectedTime} WIB
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-[11px] font-bold text-emerald-900 underline hover:text-emerald-950 cursor-pointer"
                >
                  Ubah Jadwal
                </button>
              </div>

              {/* Form Data Pemesan */}
              <div className="rounded-xl border border-[#E8DDD6] bg-white p-3 sm:p-3.5 shadow-2xs">
                <div className="mb-2.5 flex items-center gap-1.5 text-[#2E2E2E]">
                  <User className="h-3.5 w-3.5 text-[#465B45]" aria-hidden="true" />
                  <h4 className="font-serif text-xs font-bold uppercase tracking-wider">
                    Data Pemesan
                  </h4>
                </div>

                {/* Honeypot anti-bot field (aman dari false-positive Chrome Autofill) */}
                <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', overflow: 'hidden' }}>
                  <input
                    id="hamasapict_extra_fax_token"
                    type="text"
                    name="alv_extra_fax_token_9x"
                    tabIndex={-1}
                    autoComplete="new-password"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    value={honeypotWebsite}
                    onChange={(e) => {
                      if ((e.nativeEvent as any)?.inputType === 'insertReplacementText') return;
                      setHoneypotWebsite(e.target.value);
                    }}
                  />
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="extra-customer-name" className="mb-1 block text-[10px] font-mono font-bold uppercase text-stone-600">
                      Nama Lengkap *
                    </label>
                    <input
                      id="extra-customer-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Contoh: Anisa Putri"
                      className="w-full min-h-[44px] rounded-lg border border-[#E8DDD6] bg-[#FDFBF7] px-2.5 text-xs text-[#2E2E2E]"
                    />
                  </div>

                  <div>
                    <label htmlFor="extra-customer-phone" className="mb-1 block text-[10px] font-mono font-bold uppercase text-stone-600">
                      No. WhatsApp *
                    </label>
                    <div className="relative">
                      <Smartphone className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#465B45]" aria-hidden="true" />
                      <input
                        id="extra-customer-phone"
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="0812xxxxxxxx"
                        className="w-full min-h-[44px] rounded-lg border border-[#E8DDD6] bg-[#FDFBF7] pl-8 pr-2.5 text-xs text-[#2E2E2E]"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="extra-customer-ig" className="mb-1 flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-stone-600">
                      <Instagram className="h-3 w-3 text-[#465B45]" aria-hidden="true" />
                      Instagram (Opsional)
                    </label>
                    <input
                      id="extra-customer-ig"
                      type="text"
                      value={customerInstagram}
                      onChange={(e) => setCustomerInstagram(e.target.value)}
                      placeholder="@username"
                      className="w-full min-h-[44px] rounded-lg border border-[#E8DDD6] bg-[#FDFBF7] px-2.5 text-xs text-[#2E2E2E]"
                    />
                  </div>
                </div>

                {/* Pilihan Skema Pembayaran (DP 50% vs Lunas 100%) */}
                {(isDpEnabled || isFullPaymentEnabled) && (
                <div className="mt-3 border-t border-[#E8DDD6]/70 pt-2.5">
                  <label className="mb-1.5 flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-stone-600">
                    <CreditCard className="h-3 w-3 text-[#465B45]" aria-hidden="true" />
                    Opsi Pembayaran
                  </label>
                  <div className={`grid ${isDpEnabled && isFullPaymentEnabled ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                    {isDpEnabled && (
                    <button
                      type="button"
                      onClick={() => setPaymentType('dp')}
                      className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                        paymentType === 'dp'
                          ? 'border-[#2D2D2D] bg-[#F2E9E4]/60 ring-1 ring-[#2D2D2D] shadow-2xs'
                          : 'border-[#E8DDD6] bg-[#FDFBF7] hover:bg-[#F2E9E4]/30'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="block font-serif text-xs font-bold text-[#2E2E2E]">Bayar DP 50%</span>
                        <span className="text-[10px] font-mono font-bold text-[#465B45]">
                          Rp {Math.round(totalWithFee / 2).toLocaleString('id-ID')}
                        </span>
                      </div>
                      <span className="text-[9.5px] font-mono font-bold bg-[#EBF2EA] text-[#465B45] px-1.5 py-0.5 rounded border border-[#A9BCA7]">DP</span>
                    </button>
                    )}

                    {isFullPaymentEnabled && (
                    <button
                      type="button"
                      onClick={() => setPaymentType('full')}
                      className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                        paymentType === 'full'
                          ? 'border-[#2D2D2D] bg-[#F2E9E4]/60 ring-1 ring-[#2D2D2D] shadow-2xs'
                          : 'border-[#E8DDD6] bg-[#FDFBF7] hover:bg-[#F2E9E4]/30'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="block font-serif text-xs font-bold text-[#2E2E2E]">Bayar Lunas</span>
                        <span className="text-[10px] font-mono font-bold text-[#2E2E2E]">
                          Rp {Math.round(totalWithFee).toLocaleString('id-ID')}
                        </span>
                      </div>
                      <span className="text-[9.5px] font-mono font-bold bg-[#F2E9E4] text-stone-700 px-1.5 py-0.5 rounded border border-[#E8DDD6]">100%</span>
                    </button>
                    )}
                  </div>
                </div>
                )}

                {/* Pilihan Metode Bayar */}
                {(isQrisEnabled || isBcaEnabled) && (
                <div className="mt-3 border-t border-[#E8DDD6]/70 pt-2.5">
                  <label className="mb-1.5 flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-stone-600">
                    <CreditCard className="h-3 w-3 text-[#465B45]" aria-hidden="true" />
                    Metode Pembayaran
                  </label>

                  <div className={`grid ${isQrisEnabled && isBcaEnabled ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                    {isQrisEnabled && (
                    <button
                      type="button"
                      disabled={!isQrisSelectable}
                      title={!isQrisSelectable ? qrisEligibility.reason : 'QRIS Dinamis: Khusus DP maksimal Rp 500.000'}
                      onClick={() => {
                        if (isQrisSelectable) setPaymentMethod('qris');
                      }}
                      className={`flex items-center gap-2 rounded-lg border p-2 text-left transition-all ${
                        !isQrisSelectable
                          ? 'border-stone-200 bg-stone-100 text-stone-400 opacity-60 cursor-not-allowed'
                          : paymentMethod === 'qris'
                            ? 'border-[#2D2D2D] bg-[#F2E9E4]/60 ring-1 ring-[#2D2D2D] shadow-2xs cursor-pointer'
                            : 'border-[#E8DDD6] bg-[#FDFBF7] hover:bg-[#F2E9E4]/30 cursor-pointer'
                      }`}
                    >
                      <div className={`flex h-7 w-7 items-center justify-center rounded-md shrink-0 ${!isQrisSelectable ? 'bg-stone-300 text-stone-500' : 'bg-[#2D2D2D] text-[#A9BCA7]'}`}>
                        <QrCode className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <span className="block font-serif text-[10.5px] font-bold text-[#2E2E2E]">QRIS Dinamis</span>
                        <span className={`text-[8.5px] font-mono block ${!isQrisSelectable ? 'text-rose-600 font-bold' : 'text-stone-500'}`}>
                          {!isQrisSelectable
                            ? (paymentType !== 'dp' ? 'Khusus DP' : 'Maks. 500K')
                            : (qrisFeePercent > 0 ? `DP ≤ 500K • +${qrisFeePercentLabel}%` : 'DP ≤ 500K • Bebas Biaya')}
                        </span>
                      </div>
                    </button>
                    )}

                    {isBcaEnabled && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('bca')}
                      className={`flex items-center gap-2 rounded-lg border p-2 text-left transition-all cursor-pointer ${
                        paymentMethod === 'bca'
                          ? 'border-[#2D2D2D] bg-[#F2E9E4]/60 ring-1 ring-[#2D2D2D] shadow-2xs'
                          : 'border-[#E8DDD6] bg-[#FDFBF7] hover:bg-[#F2E9E4]/30'
                      }`}
                    >
                      <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#005EAA] text-[10px] font-black text-white shrink-0">
                        {paymentConfig.bankName || 'BCA'}
                      </div>
                      <div className="min-w-0">
                        <span className="block font-serif text-[10.5px] font-bold text-[#2E2E2E]">Transfer {paymentConfig.bankName || 'BCA'}</span>
                        <span className="text-[8.5px] font-mono text-stone-500">{paymentConfig.accountNumber || '0113324021'}</span>
                      </div>
                    </button>
                    )}
                  </div>
                </div>
                )}
              </div>

              {/* Rincian Total Bayar & Rekening / QRIS */}
              <div className="rounded-xl border border-[#3A3A3A] bg-[#222222] p-3 text-white shadow-xs">
                <div className="flex items-center justify-between text-xs border-b border-[#3A3A3A] pb-2">
                  <span className="text-[9.5px] font-mono uppercase tracking-wider text-[#A9BCA7]">Total Estimasi Biaya</span>
                  <span className="font-mono text-sm sm:text-base font-bold text-[#A9BCA7]">
                    Rp {totalWithFee.toLocaleString('id-ID')}
                  </span>
                </div>

                {/* QRIS / BCA details */}
                <div className="mt-2.5">
                  {paymentMethod === 'qris' ? (
                    <div className="flex items-center gap-3 bg-white/5 p-2.5 rounded-lg">
                      <div className="h-24 w-20 bg-white rounded-md p-1 shrink-0 flex items-center justify-center">
                        <img
                          src={dynamicQrisDataUrl || paymentConfig.qrisImageUrl || '/images/qris-alviero.png'}
                          alt={`QRIS Dinamis Hamasa.Pict Rp ${paymentAmount.toLocaleString('id-ID')}`}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="text-[10px] text-stone-300 space-y-1 flex-1 min-w-0">
                        <span className="font-bold text-white block">QRIS Dinamis Hamasa.Pict (Nominal Otomatis)</span>
                        <span className="block">Nominal DP <strong className="text-[#A9BCA7]">Rp {paymentAmount.toLocaleString('id-ID')}</strong> otomatis terisi saat scan.</span>
                        {dynamicQrisDataUrl && (
                          <a
                            href={dynamicQrisDataUrl}
                            download={`QRIS-Dinamis-HamasaPict-DP-Rp${paymentAmount}.png`}
                            className="inline-flex items-center gap-1 mt-1 px-2.5 py-1 rounded-md bg-[#A9BCA7] text-[#222222] font-bold text-[9.5px] hover:bg-[#b8cab6]"
                          >
                            <Download className="w-3 h-3" /> Unduh QRIS Dinamis
                          </a>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between bg-white/5 p-2 rounded-lg text-xs">
                      <div>
                        <span className="text-[9px] text-stone-400 block uppercase font-mono">{paymentConfig.bankName || 'BCA'} a.n {paymentConfig.accountHolder || 'Muhammad Azzam Fakhri'}</span>
                        <span className="font-mono font-bold text-white tracking-wider">{paymentConfig.accountNumber || '0113324021'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyBankAccount}
                        className="rounded-lg bg-white/10 hover:bg-white/20 px-2 py-1 text-[9.5px] font-mono font-bold uppercase text-white transition-colors cursor-pointer"
                      >
                        {copiedAccount ? 'Tersalin' : 'Salin'}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Upload Bukti Bayar */}
              <div className="rounded-xl border border-[#DDE9DF] bg-white p-3 shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="flex items-center gap-1.5 text-[9.5px] font-mono font-bold uppercase text-[#2E2E2E]">
                    <Camera className="h-3.5 w-3.5 text-[#6E856C]" />
                    Upload Bukti Transfer *
                  </span>
                  {paymentProofImage ? (
                    <span className="rounded bg-emerald-100 text-emerald-800 text-[8.5px] font-mono font-bold px-1.5 py-0.5">
                      ✓ Terlampir
                    </span>
                  ) : (
                    <span className="rounded bg-rose-100 text-rose-700 text-[8.5px] font-mono font-bold px-1.5 py-0.5">
                      Wajib
                    </span>
                  )}
                </div>

                {!paymentProofImage ? (
                  <label className="flex items-center justify-center gap-2 border-2 border-dashed border-[#A9BCA7] bg-[#FDFBF7] hover:bg-[#F2E9E4] p-3 rounded-lg cursor-pointer transition-colors">
                    <input type="file" accept="image/*" onChange={handleProofUpload} className="hidden" />
                    <Upload className="h-4 w-4 text-[#6E856C]" />
                    <span className="text-[10px] font-bold text-[#2E2E2E]">Pilih Foto Bukti Transfer (Maks. 5MB)</span>
                  </label>
                ) : (
                  <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 p-2 rounded-lg">
                    <div className="flex items-center gap-2 min-w-0">
                      <img src={paymentProofImage} alt="Bukti" className="h-9 w-9 rounded object-cover border border-emerald-200 shrink-0" />
                      <span className="text-[10px] text-emerald-900 font-bold truncate">
                        {paymentProofFileName || 'bukti-transfer.png'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveProof}
                      className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                      title="Hapus"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Unified Bottom Footer */}
        <div className="border-t border-[#E8DDD6] bg-white px-3 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-3 shrink-0">
          {step === 1 ? (
            <>
              <div>
                <span className="block text-[8.5px] font-mono font-bold uppercase tracking-wider text-stone-500">
                  Total Biaya
                </span>
                <span className="font-mono text-sm sm:text-base font-black text-[#2E2E2E]">
                  Rp {subtotal.toLocaleString('id-ID')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={items.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D2D2D] hover:bg-[#1E1E1E] px-4 py-2 text-xs font-serif font-bold uppercase tracking-wider text-white shadow-xs transition active:scale-95 disabled:opacity-40 cursor-pointer"
              >
                <span>Lanjut Jadwal</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </>
          ) : step === 2 ? (
            <>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#D9CFC7] bg-white hover:bg-[#FDFBF7] px-3 py-2 text-xs font-serif font-bold uppercase tracking-wider text-[#2E2E2E] transition active:scale-95 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Kembali</span>
              </button>
              {isScheduleConfirmed ? (
                <button
                  type="button"
                  onClick={() => {
                    if (!selectedDate || !selectedTime) {
                      alert('Mohon pilih tanggal dan jam terlebih dahulu.');
                      return;
                    }
                    setStep(3);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D2D2D] hover:bg-[#1E1E1E] px-4 py-2 text-xs font-serif font-bold uppercase tracking-wider text-white shadow-xs transition active:scale-95 cursor-pointer"
                >
                  <span>Lanjut Bayar</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    alert(`Mohon klik tombol "Konfirmasi Jadwal via WA (${selectedStudio})" terlebih dahulu untuk memastikan ketersediaan sebelum lanjut bayar.`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-300 text-stone-500 px-4 py-2 text-xs font-serif font-bold uppercase tracking-wider cursor-not-allowed opacity-60"
                  title={`Wajib konfirmasi jadwal ke WhatsApp Admin ${selectedStudio} terlebih dahulu`}
                >
                  <span>Lanjut Bayar</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#D9CFC7] bg-white hover:bg-[#FDFBF7] px-3 py-2 text-xs font-serif font-bold uppercase tracking-wider text-[#2E2E2E] transition active:scale-95 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Kembali</span>
              </button>
              <button
                type="button"
                disabled={!canSubmit || isSubmitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D2D2D] hover:bg-[#1E1E1E] px-4 py-2 text-xs font-serif font-bold uppercase tracking-wider text-white shadow-xs transition active:scale-95 disabled:opacity-40 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0">
                      <path d="M16 2C8.268 2 2 8.268 2 16c0 2.478.672 4.8 1.84 6.796L2 30l7.41-1.814A13.93 13.93 0 0 0 16 30c7.732 0 14-6.268 14-14S23.732 2 16 2Z" fill="#25D366"/>
                      <path d="M22.5 19.5c-.3-.15-1.77-.873-2.044-.972-.274-.1-.474-.15-.673.15-.2.3-.773.972-.947 1.173-.174.2-.348.225-.648.075-.3-.15-1.267-.467-2.413-1.49-.892-.796-1.494-1.779-1.669-2.079-.174-.3-.018-.462.131-.61.134-.134.3-.35.45-.524.15-.174.2-.3.3-.5.1-.2.05-.374-.025-.524-.075-.15-.673-1.622-.922-2.22-.243-.583-.49-.504-.673-.513l-.574-.01c-.2 0-.524.075-.8.374-.274.3-1.047 1.023-1.047 2.495 0 1.472 1.072 2.895 1.222 3.095.15.2 2.11 3.22 5.11 4.514.714.308 1.272.492 1.707.63.717.228 1.37.196 1.886.119.575-.086 1.77-.724 2.02-1.423.248-.7.248-1.298.173-1.423-.074-.124-.274-.2-.574-.35Z" fill="white"/>
                    </svg>
                    <span>Kirim Pesanan WA →</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExtraCheckoutModal;
