/**
 * Hamasa.Pict — Official Luxury E-Invoice & Booking Receipt PNG Generator
 * Menggunakan HTML5 Canvas API dengan palet resmi Hamasa.Pict:
 * - Ivory (#FDFBF7), Champagne (#F2E9E4 / #E8DDD6), Dusty Sage (#A9BCA7 / #5C725A), Charcoal (#3A3A3A / #2A2A2A)
 * - Tipografi resmi: Book Antiqua (Heading) & Century Gothic (Body)
 */

export interface BookingInvoiceLineItem {
  label: string;
  amountText: string;
  highlight?: 'discount' | 'fee' | 'normal';
}

import { getTodayJakartaYmd } from './bookingApi';

export interface BookingInvoiceData {
  invoiceNo: string;
  issuedAt: string;
  customerName: string;
  customerPhone: string;
  instagram?: string;
  studioName: string;
  studioAddress: string;
  studioWhatsappDisplay: string;
  packageName: string;
  scheduleText: string;
  durationLabel?: string;
  outdoorScheduleText?: string;
  outdoorLocation?: string;
  backdropText: string;
  frameText?: string;
  addonsSummary?: string;
  muaSummary?: string;
  notes?: string;
  packagePrice: number;
  addonsTotal: number;
  muaTotal: number;
  overtimeFee: number;
  overtimeLabel?: string;
  promoCode?: string;
  discountValue: number;
  qrisFee: number;
  qrisFeePercent?: number;
  grandTotal: number;
  paymentOption: 'dp' | 'full';
  paidAmount: number;
  remainingAmount: number;
  paymentMethodLabel: string;
  proofUploaded: boolean;
}

const formatRupiah = (n: number): string => {
  const val = Math.max(0, Math.round(Number(n) || 0));
  return `Rp ${val.toLocaleString('id-ID')}`;
};

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

const wrapTextLines = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] => {
  const clean = String(text || '').trim();
  if (!clean) return ['-'];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      // Pecah kata super panjang jika perlu
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : ['-'];
};

const loadImageSafe = (src: string): Promise<HTMLImageElement | null> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 3000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
};

export function generateInvoiceNumber(bookingId: string, bookingDate: string): string {
  const dateCompact = String(bookingDate || '').replace(/[^0-9]/g, '').slice(0, 8) ||
    getTodayJakartaYmd().replace(/-/g, '');
  const suffixRaw = String(bookingId || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix = suffixRaw.slice(-5) || String(Date.now()).slice(-5);
  return `INV-HMS-${dateCompact}-${suffix}`;
}

export async function renderBookingInvoiceDataUrl(data: BookingInvoiceData): Promise<string> {
  try {
    if (typeof document !== 'undefined' && (document as any).fonts?.ready) {
      await (document as any).fonts.ready;
    }
  } catch { }

  const logoImg = await loadImageSafe('/images/hamasa-logo-official.png');

  const W = 1080;
  const PAD = 56;
  const INNER_W = W - PAD * 2;
  const SERIF = '"Book Antiqua", Georgia, serif';
  const SANS = '"Century Gothic", "Segoe UI", Arial, sans-serif';

  // Pre-measure canvas untuk menghitung tinggi dinamis secara presisi
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = W;
  measureCanvas.height = 100;
  const mCtx = measureCanvas.getContext('2d')!;

  const isExtraServiceInvoice = String(data.invoiceNo || '').toUpperCase().startsWith('INV-EXT-');

  // Siapkan baris detail sesi
  const sessionRows: Array<{ label: string; value: string }> = [
    { label: isExtraServiceInvoice ? 'Layanan Pesanan' : 'Paket Foto', value: data.packageName },
    {
      label: isExtraServiceInvoice ? 'Jadwal Layanan' : 'Jadwal Sesi',
      value: data.durationLabel ? `${data.scheduleText} (${data.durationLabel})` : data.scheduleText
    }
  ];
  if (data.backdropText && data.backdropText !== '-') {
    sessionRows.push({
      label: isExtraServiceInvoice ? 'Lokasi / Pengambilan' : 'Background / Warna',
      value: data.backdropText
    });
  }
  if (data.outdoorScheduleText) {
    sessionRows.push({ label: 'Jadwal Outdoor', value: data.outdoorScheduleText });
  }
  if (data.outdoorLocation) {
    sessionRows.push({ label: 'Lokasi Pemotretan', value: data.outdoorLocation });
  }
  if (data.frameText && data.frameText !== '-') {
    sessionRows.push({ label: 'Frame / Layout', value: data.frameText });
  }
  if (data.addonsSummary && data.addonsSummary !== '-') {
    sessionRows.push({
      label: isExtraServiceInvoice ? 'Item Cetak / Bingkai' : 'Tambahan (Add-Ons)',
      value: data.addonsSummary
    });
  }
  if (data.muaSummary && data.muaSummary !== '-') {
    sessionRows.push({
      label: isExtraServiceInvoice ? 'Rincian Layanan' : 'Layanan MUA',
      value: data.muaSummary
    });
  }
  if (data.notes && data.notes.trim()) {
    sessionRows.push({ label: 'Catatan Klien', value: data.notes.trim() });
  }

  // Siapkan baris rincian biaya
  const billingRows: BookingInvoiceLineItem[] = [
    {
      label: isExtraServiceInvoice ? `Subtotal Layanan (${data.packageName})` : `Harga Paket (${data.packageName})`,
      amountText: formatRupiah(data.packagePrice),
      highlight: 'normal'
    }
  ];
  if (data.addonsTotal > 0) {
    billingRows.push({ label: 'Tambahan Add-Ons', amountText: formatRupiah(data.addonsTotal), highlight: 'normal' });
  }
  if (data.muaTotal > 0) {
    billingRows.push({ label: 'Layanan Make Up (MUA)', amountText: formatRupiah(data.muaTotal), highlight: 'normal' });
  }
  if (data.overtimeFee > 0) {
    billingRows.push({
      label: data.overtimeLabel || 'Biaya Tambahan Jam / Overtime',
      amountText: formatRupiah(data.overtimeFee),
      highlight: 'fee'
    });
  }
  if (data.discountValue > 0) {
    billingRows.push({
      label: data.promoCode ? `Diskon Kode Promo (${data.promoCode})` : 'Diskon Promo',
      amountText: `- ${formatRupiah(data.discountValue)}`,
      highlight: 'discount'
    });
  }
  if (data.qrisFee > 0) {
    const rawPct = typeof data.qrisFeePercent === 'number' && Number.isFinite(data.qrisFeePercent) && data.qrisFeePercent > 0
      ? Math.round(data.qrisFeePercent * 100) / 100
      : 1;
    const pctLabel = Number.isInteger(rawPct) ? String(rawPct) : String(rawPct);
    billingRows.push({
      label: `Biaya Layanan QRIS (${pctLabel}%)`,
      amountText: formatRupiah(data.qrisFee),
      highlight: 'fee'
    });
  }

  // Hitung tinggi tiap seksi
  mCtx.font = `600 22px ${SANS}`;
  const addrLines = wrapTextLines(mCtx, data.studioAddress || '-', (INNER_W - 80) / 2);

  const HEADER_H = 228;
  const STATUS_BAR_H = 74;
  const INFO_CARD_H = Math.max(198, 128 + addrLines.length * 28);

  mCtx.font = `700 22px ${SANS}`;
  const sessionRowLayouts = sessionRows.map((row) => {
    const lines = wrapTextLines(mCtx, row.value, INNER_W - 320);
    const rowH = Math.max(40, lines.length * 30 + 14);
    return { ...row, lines, rowH };
  });
  const SESSION_CARD_H = 84 + sessionRowLayouts.reduce((sum, r) => sum + r.rowH, 0) + 18;

  const BILLING_ROWS_H = billingRows.length * 44;
  const PAYMENT_SUMMARY_H = data.paymentOption === 'dp' ? 196 : 148;
  const BILLING_CARD_H = 84 + BILLING_ROWS_H + 24 + PAYMENT_SUMMARY_H + 24;

  const FOOTER_H = 156;
  const TOTAL_H = HEADER_H + 28 + STATUS_BAR_H + 24 + INFO_CARD_H + 24 + SESSION_CARD_H + 24 + BILLING_CARD_H + 28 + FOOTER_H + 40;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = TOTAL_H;
  const ctx = canvas.getContext('2d')!;

  // 1. Latar belakang Ivory mewah
  ctx.fillStyle = '#FDFBF7';
  ctx.fillRect(0, 0, W, TOTAL_H);

  // Bingkai luar halus
  drawRoundedRect(ctx, 22, 22, W - 44, TOTAL_H - 44, 34);
  ctx.strokeStyle = '#E8DDD6';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. Header Charcoal Luxury + Aksen Dusty Sage
  ctx.save();
  drawRoundedRect(ctx, 22, 22, W - 44, HEADER_H - 22, 34);
  ctx.clip();
  ctx.fillStyle = '#2A2A2A';
  ctx.fillRect(22, 22, W - 44, HEADER_H - 22);
  // Garis aksen Dusty Sage di bawah header
  ctx.fillStyle = '#A9BCA7';
  ctx.fillRect(22, HEADER_H - 8, W - 44, 8);
  ctx.restore();

  // Logo resmi Hamasa.Pict di kiri header
  if (logoImg) {
    const logoBoxSize = 104;
    const lx = PAD + 14;
    const ly = 64;
    drawRoundedRect(ctx, lx, ly, logoBoxSize, logoBoxSize, 22);
    ctx.fillStyle = '#FDFBF7';
    ctx.fill();
    const scale = Math.min((logoBoxSize - 18) / logoImg.width, (logoBoxSize - 18) / logoImg.height);
    const dw = logoImg.width * scale;
    const dh = logoImg.height * scale;
    ctx.drawImage(logoImg, lx + (logoBoxSize - dw) / 2, ly + (logoBoxSize - dh) / 2, dw, dh);
  }

  const titleStartX = logoImg ? PAD + 140 : PAD + 14;
  ctx.fillStyle = '#A9BCA7';
  ctx.font = `700 18px ${SANS}`;
  ctx.fillText('E-INVOICE & BUKTI RESERVASI RESMI', titleStartX, 94);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 38px ${SERIF}`;
  ctx.fillText('HAMASA.PICT', titleStartX, 140);

  ctx.fillStyle = '#D6D3D1';
  ctx.font = `400 19px ${SANS}`;
  ctx.fillText(`No. Invoice: ${data.invoiceNo}`, titleStartX, 174);

  // Tanggal terbit di kanan atas
  ctx.textAlign = 'right';
  ctx.fillStyle = '#A9BCA7';
  ctx.font = `700 16px ${SANS}`;
  ctx.fillText('TANGGAL TERBIT', W - PAD - 12, 102);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 20px ${SANS}`;
  ctx.fillText(data.issuedAt, W - PAD - 12, 132);
  ctx.fillStyle = '#E8DDD6';
  ctx.font = `400 17px ${SANS}`;
  ctx.fillText(data.paymentOption === 'dp' ? 'Opsi: DP 50%' : 'Opsi: Bayar Lunas', W - PAD - 12, 162);
  ctx.textAlign = 'left';

  let cursorY = HEADER_H + 28;

  // 3. Status Strip Bar
  drawRoundedRect(ctx, PAD, cursorY, INNER_W, STATUS_BAR_H, 20);
  ctx.fillStyle = '#EEF4EE';
  ctx.fill();
  ctx.strokeStyle = '#A9BCA7';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#2D452B';
  ctx.font = `700 22px ${SANS}`;
  ctx.fillText(
    isExtraServiceInvoice ? '✓  PESANAN TERDAFTAR DI SISTEM HAMASA.PICT' : '✓  JADWAL TERDAFTAR DI SISTEM HAMASA.PICT',
    PAD + 26,
    cursorY + 45
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = data.proofUploaded ? '#2D452B' : '#92400E';
  ctx.font = `700 19px ${SANS}`;
  ctx.fillText(
    data.proofUploaded ? 'Bukti Bayar: Terunggah ✓' : 'Bukti Bayar: Lampirkan di WA',
    W - PAD - 26,
    cursorY + 45
  );
  ctx.textAlign = 'left';

  cursorY += STATUS_BAR_H + 24;

  // 4. Kartu Informasi Pemesan & Lokasi Studio (2 kolom)
  drawRoundedRect(ctx, PAD, cursorY, INNER_W, INFO_CARD_H, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E8DDD6';
  ctx.lineWidth = 2;
  ctx.stroke();

  const colW = (INNER_W - 72) / 2;
  const col1X = PAD + 28;
  const col2X = PAD + 44 + colW;

  // Divider vertikal tengah
  ctx.beginPath();
  ctx.moveTo(PAD + INNER_W / 2, cursorY + 24);
  ctx.lineTo(PAD + INNER_W / 2, cursorY + INFO_CARD_H - 24);
  ctx.strokeStyle = '#F2E9E4';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Kolom Kiri: Data Pemesan
  ctx.fillStyle = '#6E856C';
  ctx.font = `700 16px ${SANS}`;
  ctx.fillText('DATA PEMESAN', col1X, cursorY + 40);

  ctx.fillStyle = '#2A2A2A';
  ctx.font = `700 26px ${SERIF}`;
  ctx.fillText(data.customerName || 'Pelanggan', col1X, cursorY + 78);

  ctx.fillStyle = '#57534E';
  ctx.font = `600 20px ${SANS}`;
  ctx.fillText(`WhatsApp: ${data.customerPhone || '-'}`, col1X, cursorY + 112);

  if (data.instagram && data.instagram !== '-') {
    ctx.fillStyle = '#57534E';
    ctx.font = `400 19px ${SANS}`;
    ctx.fillText(`Instagram: @${data.instagram.replace(/^@/, '')}`, col1X, cursorY + 144);
  }
  ctx.fillStyle = '#5C725A';
  ctx.font = `700 17px ${SANS}`;
  ctx.fillText(`Metode: ${data.paymentMethodLabel}`, col1X, cursorY + INFO_CARD_H - 24);

  // Kolom Kanan: Lokasi Studio
  ctx.fillStyle = '#6E856C';
  ctx.font = `700 16px ${SANS}`;
  ctx.fillText('LOKASI STUDIO', col2X, cursorY + 40);

  ctx.fillStyle = '#2A2A2A';
  ctx.font = `700 24px ${SERIF}`;
  ctx.fillText(data.studioName, col2X, cursorY + 76);

  ctx.fillStyle = '#57534E';
  ctx.font = `400 18px ${SANS}`;
  addrLines.forEach((line, idx) => {
    ctx.fillText(line, col2X, cursorY + 108 + idx * 26);
  });

  ctx.fillStyle = '#5C725A';
  ctx.font = `700 17px ${SANS}`;
  ctx.fillText(`WA Admin: ${data.studioWhatsappDisplay}`, col2X, cursorY + INFO_CARD_H - 24);

  cursorY += INFO_CARD_H + 24;

  // 5. Kartu Detail Sesi Foto
  drawRoundedRect(ctx, PAD, cursorY, INNER_W, SESSION_CARD_H, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E8DDD6';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#6E856C';
  ctx.font = `700 17px ${SANS}`;
  ctx.fillText('DETAIL RESERVASI SESI FOTO', PAD + 28, cursorY + 42);

  ctx.beginPath();
  ctx.moveTo(PAD + 28, cursorY + 58);
  ctx.lineTo(W - PAD - 28, cursorY + 58);
  ctx.strokeStyle = '#F2E9E4';
  ctx.lineWidth = 2;
  ctx.stroke();

  let rowY = cursorY + 90;
  for (const row of sessionRowLayouts) {
    ctx.fillStyle = '#78716C';
    ctx.font = `600 20px ${SANS}`;
    ctx.fillText(row.label, PAD + 28, rowY);

    ctx.fillStyle = '#2A2A2A';
    ctx.font = `700 21px ${SANS}`;
    ctx.textAlign = 'right';
    row.lines.forEach((ln, idx) => {
      ctx.fillText(ln, W - PAD - 28, rowY + idx * 29);
    });
    ctx.textAlign = 'left';
    rowY += row.rowH;
  }

  cursorY += SESSION_CARD_H + 24;

  // 6. Kartu Rincian Biaya & Pembayaran
  drawRoundedRect(ctx, PAD, cursorY, INNER_W, BILLING_CARD_H, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E8DDD6';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#6E856C';
  ctx.font = `700 17px ${SANS}`;
  ctx.fillText('RINCIAN BIAYA & PEMBAYARAN', PAD + 28, cursorY + 42);

  ctx.beginPath();
  ctx.moveTo(PAD + 28, cursorY + 58);
  ctx.lineTo(W - PAD - 28, cursorY + 58);
  ctx.strokeStyle = '#F2E9E4';
  ctx.lineWidth = 2;
  ctx.stroke();

  let billY = cursorY + 94;
  for (const item of billingRows) {
    ctx.fillStyle = item.highlight === 'discount' ? '#2D452B' : '#57534E';
    ctx.font = `${item.highlight === 'discount' ? '700' : '400'} 21px ${SANS}`;
    ctx.fillText(item.label, PAD + 28, billY);

    ctx.textAlign = 'right';
    ctx.fillStyle = item.highlight === 'discount' ? '#166534' : '#2A2A2A';
    ctx.font = `700 21px ${SANS}`;
    ctx.fillText(item.amountText, W - PAD - 28, billY);
    ctx.textAlign = 'left';
    billY += 44;
  }

  // Kotak Ringkasan Total & DP/Lunas
  const sumBoxY = billY + 8;
  drawRoundedRect(ctx, PAD + 24, sumBoxY, INNER_W - 48, PAYMENT_SUMMARY_H, 20);
  ctx.fillStyle = '#2A2A2A';
  ctx.fill();

  ctx.fillStyle = '#D6D3D1';
  ctx.font = `600 20px ${SANS}`;
  ctx.fillText('TOTAL TAGIHAN', PAD + 50, sumBoxY + 48);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 28px ${SERIF}`;
  ctx.fillText(formatRupiah(data.grandTotal), W - PAD - 50, sumBoxY + 50);
  ctx.textAlign = 'left';

  ctx.beginPath();
  ctx.moveTo(PAD + 50, sumBoxY + 72);
  ctx.lineTo(W - PAD - 50, sumBoxY + 72);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#A9BCA7';
  ctx.font = `700 21px ${SANS}`;
  ctx.fillText(
    data.paymentOption === 'dp' ? 'NOMINAL DP 50% (DIBAYAR SEKARANG)' : 'NOMINAL PELUNASAN (LUNAS)',
    PAD + 50,
    sumBoxY + 114
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = '#A9BCA7';
  ctx.font = `700 32px ${SERIF}`;
  ctx.fillText(formatRupiah(data.paidAmount), W - PAD - 50, sumBoxY + 116);
  ctx.textAlign = 'left';

  if (data.paymentOption === 'dp') {
    ctx.fillStyle = '#F2E9E4';
    ctx.font = `600 19px ${SANS}`;
    ctx.fillText('SISA PELUNASAN DI STUDIO', PAD + 50, sumBoxY + 162);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FDE68A';
    ctx.font = `700 24px ${SANS}`;
    ctx.fillText(formatRupiah(data.remainingAmount), W - PAD - 50, sumBoxY + 162);
    ctx.textAlign = 'left';
  }

  cursorY += BILLING_CARD_H + 28;

  // 7. Footer Resmi Hamasa.Pict
  drawRoundedRect(ctx, PAD, cursorY, INNER_W, FOOTER_H, 20);
  ctx.fillStyle = '#F2E9E4';
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#3A3A3A';
  ctx.font = `700 20px ${SERIF}`;
  ctx.fillText('Terima kasih telah mempercayakan momen berharga Anda bersama Hamasa.Pict', W / 2, cursorY + 46);

  ctx.fillStyle = '#57534E';
  ctx.font = `400 18px ${SANS}`;
  ctx.fillText('Tunjukkan E-Invoice ini & konfirmasi via WhatsApp Admin saat kedatangan di studio.', W / 2, cursorY + 80);
  ctx.fillText('Disarankan hadir 10 menit sebelum jadwal sesi dimulai • Buka Setiap Hari 08:00 - 21:00 WIB', W / 2, cursorY + 108);

  ctx.fillStyle = '#5C725A';
  ctx.font = `700 17px ${SANS}`;
  ctx.fillText('Hamasa.Pict • Professional Photography & SelfStudio', W / 2, cursorY + 138);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png', 1.0);
}

export async function downloadBookingInvoicePng(data: BookingInvoiceData): Promise<string> {
  const dataUrl = await renderBookingInvoiceDataUrl(data);
  const safeName = String(data.customerName || 'Klien').replace(/[^a-zA-Z0-9]/g, '_').slice(0, 24) || 'Klien';
  const fileName = `E-Invoice-HamasaPict-${safeName}-${data.invoiceNo}.png`;

  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => {
      try { URL.revokeObjectURL(blobUrl); } catch { }
    }, 3000);
  } catch {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return dataUrl;
}

// =========================================================================
// PENYIMPANAN OTOMATIS E-INVOICE DI PERANGKAT KLIEN (TAHAN REFRESH / TUTUP TAB)
// =========================================================================

export interface SavedClientInvoice {
  invoiceNo: string;
  savedAt: string;
  waUrl: string;
  invoiceData: BookingInvoiceData;
}

export const CLIENT_INVOICES_STORAGE_KEY = 'hamasapict_client_invoices_v1';
export const CLIENT_INVOICES_UPDATED_EVENT = 'hamasapict:invoices-updated';

export function readClientInvoiceHistory(): SavedClientInvoice[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(CLIENT_INVOICES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item: any) => item && item.invoiceNo && item.invoiceData);
  } catch {
    return [];
  }
}

export function saveClientInvoiceToHistory(
  invoiceData: BookingInvoiceData,
  waUrl: string
): SavedClientInvoice[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const existing = readClientInvoiceHistory();
    const entry: SavedClientInvoice = {
      invoiceNo: invoiceData.invoiceNo,
      savedAt: new Date().toISOString(),
      waUrl,
      invoiceData
    };
    const filtered = existing.filter(item => item.invoiceNo !== invoiceData.invoiceNo);
    const updated = [entry, ...filtered].slice(0, 20);
    window.localStorage.setItem(CLIENT_INVOICES_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent(CLIENT_INVOICES_UPDATED_EVENT, { detail: { count: updated.length } }));
    return updated;
  } catch {
    return [];
  }
}

export function deleteClientInvoiceFromHistory(invoiceNo: string): SavedClientInvoice[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const updated = readClientInvoiceHistory().filter(item => item.invoiceNo !== invoiceNo);
    window.localStorage.setItem(CLIENT_INVOICES_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent(CLIENT_INVOICES_UPDATED_EVENT, { detail: { count: updated.length } }));
    return updated;
  } catch {
    return [];
  }
}

