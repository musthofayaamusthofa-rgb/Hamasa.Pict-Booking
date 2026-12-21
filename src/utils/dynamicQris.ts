import QRCode from 'qrcode';

/**
 * Payload EMVCo default (diekstrak dari /images/qris-alviero.png hingga QRIS Hamasa.Pict diunggah via Dashboard).
 * Merchant: ALVIERO STUDIO 1 (MALANG) • NMID: ID1026539313332
 */
export const DEFAULT_ALVIERO_STATIC_QRIS =
  '00020101021126650013ID.CO.BCA.WWW011893600014000465708502150008850046570850303UMI51440014ID.CO.QRIS.WWW0215ID10265393133320303UMI5204722153033605802ID5916ALVIERO STUDIO 16006MALANG61056515262070703A01630422E3';

export const QRIS_DEFAULT_MAX_AMOUNT = 500000;
export const QRIS_DEFAULT_DP_ONLY = true;

export interface QrisEligibilityResult {
  allowed: boolean;
  code?: 'QRIS_DISABLED' | 'QRIS_DP_ONLY' | 'QRIS_LIMIT_EXCEEDED' | 'QRIS_INVALID_AMOUNT';
  reason?: string;
}

/**
 * Menghitung checksum CRC-16/CCITT-FALSE (ISO/IEC 13239) sesuai standar EMVCo QRIS.
 */
export function computeCrc16Ccitt(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

interface EmvTlvNode {
  tag: string;
  value: string;
}

/**
 * Parse top-level EMVCo TLV nodes (Tag 2 digit + Length 2 digit + Value).
 */
export function parseEmvTlv(payload: string): EmvTlvNode[] {
  const clean = String(payload || '').trim();
  const nodes: EmvTlvNode[] = [];
  let idx = 0;
  while (idx + 4 <= clean.length) {
    const tag = clean.slice(idx, idx + 2);
    const lenStr = clean.slice(idx + 2, idx + 4);
    if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(lenStr)) {
      break;
    }
    const len = parseInt(lenStr, 10);
    const valStart = idx + 4;
    const valEnd = valStart + len;
    if (valEnd > clean.length) {
      break;
    }
    nodes.push({ tag, value: clean.slice(valStart, valEnd) });
    idx = valEnd;
  }
  return nodes;
}

function serializeEmvTlv(nodes: EmvTlvNode[]): string {
  return nodes
    .map((n) => `${n.tag}${String(n.value.length).padStart(2, '0')}${n.value}`)
    .join('');
}

/**
 * Mengubah payload QRIS statis menjadi QRIS Dinamis EMVCo dengan nominal terkunci (Tag 54)
 * dan Point of Initiation Method = 12 (Dynamic), lengkap dengan CRC-16 valid.
 */
export function generateDynamicQrisPayload(
  staticPayload: string,
  amountIdr: number
): string {
  const roundedAmount = Math.round(Number(amountIdr) || 0);
  if (roundedAmount <= 0) {
    throw new Error('Nominal QRIS dinamis harus lebih dari 0.');
  }

  const basePayload = String(staticPayload || DEFAULT_ALVIERO_STATIC_QRIS).trim();
  const nodes = parseEmvTlv(basePayload);
  if (nodes.length === 0 || nodes[0].tag !== '00') {
    throw new Error('Format payload QRIS statis tidak valid.');
  }

  const filtered: EmvTlvNode[] = [];
  let hasTag01 = false;
  let insertedAmount = false;
  const amountNode: EmvTlvNode = { tag: '54', value: String(roundedAmount) };

  for (const node of nodes) {
    if (node.tag === '54' || node.tag === '63') {
      continue;
    }
    if (node.tag === '01') {
      hasTag01 = true;
      filtered.push({ tag: '01', value: '12' }); // 12 = Dynamic QRIS
      continue;
    }
    if (node.tag === '58' && !insertedAmount) {
      filtered.push(amountNode);
      insertedAmount = true;
    }
    filtered.push(node);
    if (node.tag === '53' && !insertedAmount) {
      filtered.push(amountNode);
      insertedAmount = true;
    }
  }

  if (!hasTag01) {
    filtered.splice(1, 0, { tag: '01', value: '12' });
  }
  if (!insertedAmount) {
    filtered.push(amountNode);
  }

  const bodyWithCrcPrefix = `${serializeEmvTlv(filtered)}6304`;
  const crc = computeCrc16Ccitt(bodyWithCrcPrefix);
  return `${bodyWithCrcPrefix}${crc}`;
}

/**
 * Mengekstrak informasi merchant (nama & NMID) dari payload QRIS EMVCo.
 */
export function extractQrisMerchantMeta(payload: string): { merchantName: string; merchantCity: string; nmid: string } {
  const nodes = parseEmvTlv(payload || DEFAULT_ALVIERO_STATIC_QRIS);
  const merchantName = nodes.find((n) => n.tag === '59')?.value || 'HAMASA.PICT';
  const merchantCity = nodes.find((n) => n.tag === '60')?.value || 'MALANG';
  const tag51 = nodes.find((n) => n.tag === '51')?.value || '';
  const sub51 = parseEmvTlv(tag51);
  const nmid = sub51.find((n) => n.tag === '02')?.value || 'ID1026539313332';
  return { merchantName, merchantCity, nmid };
}

/**
 * Validasi aturan bisnis QRIS Hamasa.Pict:
 * 1. Hanya aktif untuk pembayaran DP (`paymentOption === 'dp'`).
 * 2. Nominal pembayaran tidak boleh melebihi Rp 500.000 (`amount <= 500000`).
 */
export function validateQrisEligibility(params: {
  paymentOption: 'dp' | 'full';
  amount: number;
  qrisEnabled?: boolean;
  maxAmount?: number;
  dpOnly?: boolean;
}): QrisEligibilityResult {
  const {
    paymentOption,
    amount,
    qrisEnabled = true,
    maxAmount = QRIS_DEFAULT_MAX_AMOUNT,
    dpOnly = QRIS_DEFAULT_DP_ONLY
  } = params;

  if (!qrisEnabled) {
    return {
      allowed: false,
      code: 'QRIS_DISABLED',
      reason: 'Metode QRIS sedang dinonaktifkan oleh studio.'
    };
  }

  if (dpOnly && paymentOption !== 'dp') {
    return {
      allowed: false,
      code: 'QRIS_DP_ONLY',
      reason: `QRIS khusus untuk pembayaran DP (maks. Rp ${maxAmount.toLocaleString('id-ID')}). Untuk pembayaran Lunas, silakan gunakan Transfer BCA.`
    };
  }

  const rounded = Math.round(Number(amount) || 0);
  if (rounded <= 0) {
    return {
      allowed: false,
      code: 'QRIS_INVALID_AMOUNT',
      reason: 'Nominal pembayaran QRIS tidak valid.'
    };
  }

  if (rounded > maxAmount) {
    return {
      allowed: false,
      code: 'QRIS_LIMIT_EXCEEDED',
      reason: `Nominal DP Rp ${rounded.toLocaleString('id-ID')} melebihi batas maksimal QRIS (Rp ${maxAmount.toLocaleString('id-ID')}). Silakan gunakan Transfer BCA.`
    };
  }

  return { allowed: true };
}

/**
 * Merender kartu QRIS Dinamis beresolusi tinggi (PNG DataURL) yang siap di-scan langsung
 * maupun diunduh oleh klien dari galeri HP (nominal otomatis terisi saat scan).
 */
export async function renderDynamicQrisPosterDataUrl(params: {
  staticPayload?: string;
  amount: number;
  referenceLabel?: string;
}): Promise<{ payload: string; dataUrl: string; merchantName: string; nmid: string }> {
  const staticStr = String(params.staticPayload || DEFAULT_ALVIERO_STATIC_QRIS).trim();
  const roundedAmount = Math.round(Number(params.amount) || 0);
  const payload = generateDynamicQrisPayload(staticStr, roundedAmount);
  const { merchantName, merchantCity, nmid } = extractQrisMerchantMeta(staticStr);

  // Fallback jika dijalankan di non-browser environment
  if (typeof document === 'undefined') {
    const rawQr = await QRCode.toDataURL(payload, { errorCorrectionLevel: 'M', margin: 2, width: 420 });
    return { payload, dataUrl: rawQr, merchantName, nmid };
  }

  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, payload, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 440,
    color: {
      dark: '#1E1E1E',
      light: '#FFFFFF'
    }
  });

  const width = 600;
  const height = 780;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { payload, dataUrl: qrCanvas.toDataURL('image/png'), merchantName, nmid };
  }

  // Background putih gading mewah
  ctx.fillStyle = '#FDFBF7';
  ctx.fillRect(0, 0, width, height);

  // Header strip charcoal gelap
  ctx.fillStyle = '#2A2A2A';
  ctx.fillRect(0, 0, width, 118);

  // Garis aksen Dusty Sage
  ctx.fillStyle = '#A9BCA7';
  ctx.fillRect(0, 118, width, 6);

  // Judul Header
  ctx.fillStyle = '#A9BCA7';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('QRIS DINAMIS • NOMINAL OTOMATIS', width / 2, 46);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText(merchantName, width / 2, 84);

  ctx.fillStyle = '#D6D3D1';
  ctx.font = '14px sans-serif';
  ctx.fillText(`NMID: ${nmid} • ${merchantCity}`, width / 2, 106);

  // Kartu putih di tengah untuk QR
  const cardX = 68;
  const cardY = 148;
  const cardW = width - cardX * 2;
  const cardH = 464;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E8DDD6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 24);
  ctx.fill();
  ctx.stroke();

  // Gambar QR Code di tengah kartu
  const qrSize = 420;
  const qrX = (width - qrSize) / 2;
  const qrY = cardY + 22;
  ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

  // Box Nominal DP
  const nomY = 636;
  ctx.fillStyle = '#EBF2EA';
  ctx.strokeStyle = '#A9BCA7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(68, nomY, width - 136, 86, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#5C725A';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('NOMINAL DP OTOMATIS TERISI SAAT SCAN', width / 2, nomY + 28);

  ctx.fillStyle = '#2A2A2A';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(`Rp ${roundedAmount.toLocaleString('id-ID')}`, width / 2, nomY + 68);

  // Footer catatan
  ctx.fillStyle = '#78716C';
  ctx.font = '13px sans-serif';
  const refNote = params.referenceLabel ? `${params.referenceLabel} • ` : '';
  ctx.fillText(`${refNote}Khusus DP (Maks. Rp 500.000) • Scan via M-Banking / E-Wallet`, width / 2, height - 24);

  return {
    payload,
    dataUrl: canvas.toDataURL('image/png'),
    merchantName,
    nmid
  };
}
