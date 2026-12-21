/**
 * =========================================================================
 * ALVIERO STUDIO — GOOGLE APPS SCRIPT FOR GOOGLE SHEETS
 * Versi: 5.3 (Zero-Lost-Booking Edition — Kolom W Kritik & Saran, 2-Phase Save + upload_proof,
 *             Dynamic max_backdrops & outdoor_max_capacity, 05:00-23:30 & Custom Slots,
 *             Alternating 2-Background Rotation, Studio 1 & 2 English/ID Names)
 * =========================================================================
 *
 * FITUR & PERBAIKAN UTAMA v5.3:
 * - Menambahkan kolom baru Kolom W (23): `Kritik & Saran` untuk menyimpan
 *   masukan klien dari formulir booking secara otomatis tanpa menggeser kolom A-V.
 *
 * FITUR & PERBAIKAN UTAMA v5.2:
 * - Endpoint baru `upload_proof`: Memungkinkan penyimpanan baris booking teks
 *   super ringan (< 2 KB) terlebih dahulu sebelum upload foto bukti bayar ke Drive,
 *   sehingga booking tidak pernah hilang meski koneksi HP terputus saat buka WA.
 * - Mendukung `max_backdrops` & `outdoor_max_capacity` dinamis dari Dashboard
 *   (memperbaiki penolakan pada Bundling Smart 2, Prewed Bundling 2, Sweet Luxe,
 *   Family Group 2, Sewa Studio Hourly 2, dan kapasitas outdoor 2-3 klien).
 * - Mendukung slot 05:00, 05:30 s.d. 23:30 WIB & jam custom dari Jadwal Tanggal Tertentu.
 * - Idempotensi `booking_id` untuk Extra Booking (anti duplikasi saat auto-retry).
 *
 * FITUR & PERBAIKAN UTAMA v5.1:
 * 0. Penjadwalan Bergantian (Rotasi 30m + 30m) Paket 2 Background:
 *    - Hingga 2 klien Paket 2 Background (60 menit) di jam yang sama dapat
 *      memilih pasangan background yang sama (contoh: Putih & Coklat Jendela)
 *      karena digunakan secara bergantian (30 menit pertama & 30 menit kedua).
 *    - Klien ke-3 yang mencoba mengambil background yang sudah terisi 2/2 tetap
 *      ditolak otomatis; bentrok panggung (Coklat <-> Cream & Limbo <-> Putih Tengah)
 *      tetap dijaga ketat lintas klien.
 * 1. Non-Destructive Header Guard: Tidak pernah mengacak/menghapus baris
 *    skema modern meskipun admin mengubah teks/huruf pada judul kolom.
 * 2. Batch getNotes() (1 RPC call, bukan N+1 loop): 100x lebih cepat &
 *    menghilangkan risiko timeout 30 detik saat data booking bertambah.
 * 3. Lock-Free check_slots & Drive Upload di luar ScriptLock: Mencegah
 *    SERVER_BUSY saat banyak pengunjung mengecek jadwal bersamaan.
 * 4. Validasi Studio 1 & Studio 2 presisi:
 *    - Studio 1: Putih Tengah vs Putih Jendela dibedakan, Limbo <-> Putih Tengah,
 *      serta mutual exclusion Ivory Mediterania <-> Self Studio.
 *    - Studio 2: Coklat <-> Cream, serta Self Studio <-> (Putih/Abu/Cream/Coklat)
 *      sementara Hitam tetap diizinkan bersamaan dengan Self Studio.
 *    - Pass Foto (termasuk Warna Cetak Putih) tidak bentrok dengan backdrop studio.
 * 5. Isolasi Slot Indoor vs Outdoor/Wedding: Booking outdoor/wedding tidak
 *    memakan kuota slot/backdrop indoor studio.
 * 6. Format WIB (Asia/Jakarta) & Pelindung Angka 0 di Depan Nomor WhatsApp.
 * 7. Mendukung slot ekstra pagi 06:00, 06:30, 07:00, 07:30 s.d. 21:00 WIB.
 *
 * -------------------------------------------------------------------------
 * PANDUAN PEMASANGAN / UPDATE (HANYA 1 MENIT):
 * 1. Buka Spreadsheet Anda: https://docs.google.com/spreadsheets/d/1Wahcv51L357M1K_JtJozY6JcKwZfJzUQW-JAnFH6sKg/edit
 * 2. Klik menu atas: "Ekstensi" (Extensions) > "Apps Script".
 * 3. Hapus SELURUH isi script lama (tekan Ctrl+A lalu Delete — pastikan kosong).
 * 4. Salin (Copy) & Tempel (Paste) seluruh kode file ini ke editor Apps Script.
 * 5. Klik ikon Simpan (Save 💾 / Ctrl+S).
 * 6. Klik tombol biru "Terapkan" (Deploy) > "Kelola penerapan" (Manage deployments).
 * 7. Klik ikon Pensil (Edit) di sebelah deployment yang aktif.
 * 8. Pada bagian "Versi" (Version), pilih: "Baru" (New version).
 * 9. Pastikan "Akses" (Who has access) = "Siapa saja" (Anyone).
 * 10. Klik "Terapkan" (Deploy).
 * =========================================================================
 */

var SPREADSHEET_ID = '1Wahcv51L357M1K_JtJozY6JcKwZfJzUQW-JAnFH6sKg';
var TIMEZONE = 'Asia/Jakarta';
var PROOF_FOLDER_NAME = 'Bukti Pembayaran Alviero Studio';
var OUTDOOR_MIN_LEAD_DAYS = 2;
var QRIS_MAX_AMOUNT_IDR = 500000;

function validateBackendQrisRule(params, isExtra) {
  var methodCode = String(params.payment_method_code || '').trim().toLowerCase();
  var methodText = String(params.paymentMethod || params.metodePembayaran || '').trim().toLowerCase();
  var isQris = methodCode === 'qris' || methodText.indexOf('qris') !== -1;
  if (!isQris) return { valid: true };

  var optCode = String(params.payment_option || '').trim().toLowerCase();
  var optText = String(params.opsiPembayaran || params.paymentMethod || '').trim().toLowerCase();
  var isFull = optCode === 'full' || optCode === 'lunas' || optText.indexOf('full') !== -1 || optText.indexOf('lunas') !== -1;
  var isDp = optCode === 'dp' || optText.indexOf('dp') !== -1;
  if (isFull || !isDp) {
    return {
      valid: false,
      code: 'QRIS_DP_ONLY',
      message: 'Pembayaran QRIS hanya berlaku untuk DP (maksimal Rp 500.000). Untuk pembayaran Lunas, silakan gunakan Transfer BCA.'
    };
  }

  var paidAmt = Number(params.paid_amount) || 0;
  var dpAmt = isExtra ? (Math.round((Number(params.totalBiaya) || 0) / 2)) : (Number(params.dp) || 0);
  var effectiveAmt = Math.max(paidAmt, dpAmt);
  if (effectiveAmt <= 0 || effectiveAmt > QRIS_MAX_AMOUNT_IDR) {
    return {
      valid: false,
      code: 'QRIS_LIMIT_EXCEEDED',
      message: 'Nominal DP QRIS melebihi batas maksimal Rp 500.000. Silakan gunakan Transfer BCA.'
    };
  }
  return { valid: true };
}

function getDaysDiffYmd(targetYmd, baseYmd) {
  var tMatch = String(targetYmd || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  var bMatch = String(baseYmd || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!tMatch || !bMatch) return NaN;
  var tUtc = Date.UTC(Number(tMatch[1]), Number(tMatch[2]) - 1, Number(tMatch[3]));
  var bUtc = Date.UTC(Number(bMatch[1]), Number(bMatch[2]) - 1, Number(bMatch[3]));
  return Math.round((tUtc - bUtc) / 86400000);
}

function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function isProxyAuthorized(params) {
  try {
    var expected = PropertiesService.getScriptProperties().getProperty('BOOKING_PROXY_SECRET');
    if (!expected) return true; // Opsional: jika belum diset di Script Properties, izinkan kompatibilitas langsung
    return String(params.proxy_secret || '') === String(expected);
  } catch (e) {
    return true;
  }
}

function checkPhoneBurstGuard(rawPhone, bookingId) {
  try {
    var digits = String(rawPhone || '').replace(/\D/g, '');
    if (!digits || digits.length < 6) return { allowed: true };
    var cache = CacheService.getScriptCache();
    if (!cache) return { allowed: true };
    var key = 'alv_rl_' + digits.slice(-12);
    var raw = cache.get(key);
    var ids = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(ids)) ids = [];
    var bid = String(bookingId || 'anon-' + new Date().getTime());
    // Retry idempoten dengan booking_id yang sama selalu diizinkan
    if (arrayContains(ids, bid)) {
      return { allowed: true };
    }
    if (ids.length >= 6) {
      return {
        allowed: false,
        message: 'Terlalu banyak percobaan booking dalam waktu singkat. Mohon tunggu 3 menit sebelum mencoba lagi.'
      };
    }
    ids.push(bid);
    cache.put(key, JSON.stringify(ids), 180); // Jendela 3 menit
    return { allowed: true };
  } catch (e) {
    return { allowed: true };
  }
}

function handleRequest(e) {
  var params = extractRequestParams(e);
  var action = String(params.action || '').trim();

  try {
    // Anti-Bot Honeypot Guard (sebelum menyentuh LockService / Spreadsheet / Drive)
    if (params._hp || params.website_url) {
      return jsonResponse({
        status: 'ERROR',
        code: 'SPAM_REJECTED',
        message: 'Permintaan tidak valid.'
      });
    }

    // =========================================================================
    // 1. ACTION: CHECK SLOTS (Read-Only, Tanpa ScriptLock agar anti SERVER_BUSY)
    // =========================================================================
    if (action === 'check_slots') {
      return handleCheckSlots(params);
    }

    // Proteksi opsional BOOKING_PROXY_SECRET untuk seluruh endpoint tulis
    if (
      (action === 'book_slot' || action === 'upload_proof' || action === 'extra_booking' || String(params.jenisPesanan || '').indexOf('EXTRA/MUA') !== -1) &&
      !isProxyAuthorized(params)
    ) {
      return jsonResponse({
        status: 'ERROR',
        code: 'UNAUTHORIZED_PROXY',
        message: 'Akses langsung ke endpoint tidak diizinkan.'
      });
    }

    // =========================================================================
    // 1B. ACTION: EXTRA BOOKING (MUA / KEBAYA / LAYANAN TAMBAHAN)
    // =========================================================================
    if (action === 'extra_booking' || String(params.jenisPesanan || '').indexOf('EXTRA/MUA') !== -1) {
      var extraBurst = checkPhoneBurstGuard(params.whatsapp || params.phone, params.booking_id);
      if (!extraBurst.allowed) {
        return jsonResponse({ status: 'ERROR', code: 'RATE_LIMITED', message: extraBurst.message });
      }
      return handleExtraBooking(params);
    }

    // =========================================================================
    // 2. ACTION: BOOK SLOT (Simpan Reservasi di dalam Lock, Upload Drive di luar Lock)
    // =========================================================================
    if (action === 'book_slot') {
      var bookBurst = checkPhoneBurstGuard(params.phone, params.booking_id);
      if (!bookBurst.allowed) {
        return jsonResponse({ status: 'ERROR', code: 'RATE_LIMITED', message: bookBurst.message });
      }
      return handleBookSlot(params);
    }

    // =========================================================================
    // 2B. ACTION: UPLOAD PROOF (Fase 2 — Unggah Bukti Bayar ke Drive & Update Baris)
    // =========================================================================
    if (action === 'upload_proof') {
      return handleUploadProof(params);
    }

    return jsonResponse({
      status: 'OK',
      version: '5.4',
      message: 'Server Alviero Studio aktif'
    });
  } catch (error) {
    return jsonResponse({
      status: 'ERROR',
      message: error && error.toString ? error.toString() : String(error)
    });
  }
}

function extractRequestParams(e) {
  var params = {};
  if (e && e.postData && e.postData.contents) {
    try {
      params = JSON.parse(e.postData.contents);
    } catch (err) {
      params = e.parameter || {};
    }
  } else if (e && e.parameter) {
    params = e.parameter;
  }

  if (params && params.payload && typeof params.payload === 'string') {
    try {
      params = JSON.parse(params.payload);
    } catch (pErr) { }
  }

  return params || {};
}

// =========================================================================
// 1. HANDLER: CHECK SLOTS (Read-Only, Batch O(1) Notes)
// =========================================================================
function handleCheckSlots(params) {
  var dateParam = formatDate(params.date || '');
  var branchParam = String(params.branch || 'cabang-1').toLowerCase();
  var studioTypeParam = String(params.studio_type || '').toLowerCase();

  var sheetName = resolveSheetName(branchParam);
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(sheetName);

  var bookedSlots = [];
  var slotCounts = {};
  var outdoorSlotCounts = {};
  var slotBackdrops = {};
  var slotSelfStudioCounts = {};
  var slotSharedFloorGroupCounts = {};
  var ivoryConflictSlots = {};
  var selfStudioConflictSlots = {};
  var maxCap = 3;

  if (sheet && sheet.getLastRow() > 1) {
    var lastRow = sheet.getLastRow();
    var data = sheet.getDataRange().getValues();
    var allNotes = sheet.getRange(2, 15, lastRow - 1, 1).getNotes();
    var isStudio1 = sheetName === 'Cabang 1';
    var isStudio2 = sheetName === 'Cabang 2';

    for (var i = 1; i < data.length; i++) {
      var row = data[i];
      if (!row || row.length < 2) continue;

      var rowDate = formatDate(row[4]);
      if (rowDate !== dateParam) continue;

      var rowStatus = String(row[20] || '').trim().toUpperCase();
      if (!isActiveBookingStatus(rowStatus)) continue;

      var rowIndoorRaw = String(row[6] || '').trim();
      var rowStudioType = getRowStudioType(row);
      var rowPackage = String(row[11] || '').trim();
      var rowBackdrop = String(row[7] || '').trim();
      var rowInternalNote = (allNotes[i - 1] && allNotes[i - 1][0]) ? String(allNotes[i - 1][0]) : '';

      var outdoorSlot = extractOutdoorTime(row[8]) || extractOutdoorTime(rowInternalNote);
      var isOutdoorOnlyRow = isOutdoorOnlyBookingRow(rowIndoorRaw, outdoorSlot);
      var occupiedSlots = isOutdoorOnlyRow
        ? []
        : getOccupiedSlotsForRow(rowIndoorRaw, rowPackage, rowBackdrop);

      var rowBackdropText = rowBackdrop.toLowerCase();
      var isIvoryBooking = rowBackdropText.indexOf('ivory mediterania') !== -1 || rowBackdropText.indexOf('ivory-mediterania') !== -1;
      var isSelfStudioBooking = rowStudioType === 'selfstudio';

      // Cross-validation untuk panggung fisik Ivory Studio 1 <-> Self Studio 1
      if (isStudio1 && isIvoryBooking && rowStudioType === 'studio_foto') {
        for (var ivIdx = 0; ivIdx < occupiedSlots.length; ivIdx++) {
          var ivorySlot = occupiedSlots[ivIdx];
          if (ivorySlot) ivoryConflictSlots[ivorySlot] = (ivoryConflictSlots[ivorySlot] || 0) + 1;
        }
      }
      if (isStudio1 && isSelfStudioBooking) {
        for (var sfIdx = 0; sfIdx < occupiedSlots.length; sfIdx++) {
          var selfSlot = occupiedSlots[sfIdx];
          if (selfSlot) selfStudioConflictSlots[selfSlot] = (selfStudioConflictSlots[selfSlot] || 0) + 1;
        }
      }
      // Tracking Shared Floor Blocking Studio 2 (Dinoyo): Foto Group Paket 3 & 4
      if (isStudio2 && !isSelfStudioBooking && isStudio2Group34Package(rowPackage)) {
        for (var grpIdx = 0; grpIdx < occupiedSlots.length; grpIdx++) {
          var grpSlot = occupiedSlots[grpIdx];
          if (grpSlot) slotSharedFloorGroupCounts[grpSlot] = (slotSharedFloorGroupCounts[grpSlot] || 0) + 1;
        }
      }

      // Hitung okupansi outdoor secara independen (tidak mencemari backdrop indoor studio!)
      if (outdoorSlot) {
        var outDuration = extractOutdoorDuration(row[8]) || extractOutdoorDuration(rowInternalNote) || 60;
        addOutdoorOccupancy(
          outdoorSlotCounts,
          null,
          null,
          outdoorSlot,
          outDuration,
          null,
          1
        );
      }

      var isRequestedStudioType = (
        !studioTypeParam ||
        studioTypeParam === 'all' ||
        rowStudioType === studioTypeParam ||
        (studioTypeParam === 'studio_foto' && rowStudioType === 'wedding')
      );

      if (!isRequestedStudioType) {
        continue;
      }

      for (var sIdx = 0; sIdx < occupiedSlots.length; sIdx++) {
        var s = occupiedSlots[sIdx];
        if (!s) continue;

        slotCounts[s] = (slotCounts[s] || 0) + 1;

        if (!slotBackdrops[s]) {
          slotBackdrops[s] = [];
        }
        if (rowBackdrop && rowBackdrop !== '-') {
          var isPassFotoRow = isPassFotoBooking(rowPackage, rowBackdrop);
          if (!isPassFotoRow) {
            slotBackdrops[s].push(rowBackdrop);
          }
        }
        if (isSelfStudioBooking) {
          slotSelfStudioCounts[s] = (slotSelfStudioCounts[s] || 0) + 1;
        }
        if (slotCounts[s] >= maxCap && !arrayContains(bookedSlots, s)) {
          bookedSlots.push(s);
        }
      }
    }
  }

  return jsonResponse({
    status: 'SUCCESS',
    branch: branchParam,
    sheet: sheetName,
    date: dateParam,
    bookedSlots: bookedSlots,
    slotCounts: slotCounts,
    outdoorSlotCounts: outdoorSlotCounts,
    slotBackdrops: slotBackdrops,
    slotSelfStudioCounts: slotSelfStudioCounts,
    slotSharedFloorGroupCounts: slotSharedFloorGroupCounts,
    ivoryConflictSlots: ivoryConflictSlots,
    selfStudioConflictSlots: selfStudioConflictSlots
  });
}

// =========================================================================
// 1B. HANDLER: EXTRA BOOKING (MUA / KEBAYA / CETAK / LAYANAN TAMBAHAN)
// =========================================================================
function handleExtraBooking(params) {
  var extraQrisCheck = validateBackendQrisRule(params, true);
  if (!extraQrisCheck.valid) {
    return jsonResponse({
      status: 'ERROR',
      code: extraQrisCheck.code,
      message: extraQrisCheck.message
    });
  }

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return jsonResponse({
      status: 'ERROR',
      code: 'SERVER_BUSY',
      message: 'Server sedang memproses pesanan lain. Silakan coba lagi.'
    });
  }

  var extraSheetName = 'Extra Booking';
  var extraSheet;
  var savedRow = 0;
  var extraBookingId = String(params.booking_id || '').trim();

  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    extraSheet = ss.getSheetByName(extraSheetName);

    if (!extraSheet) {
      extraSheet = ss.insertSheet(extraSheetName);
      setupExtraBookingHeaders(extraSheet);
    } else {
      ensureExtraBookingHeaders(extraSheet);
    }

    // Cek idempotensi (anti duplikasi saat auto-retry)
    if (extraBookingId && extraSheet.getLastRow() > 1) {
      var existingExtraNotes = extraSheet.getRange(2, 13, extraSheet.getLastRow() - 1, 1).getNotes();
      for (var exI = 0; exI < existingExtraNotes.length; exI++) {
        if (String(existingExtraNotes[exI][0] || '').indexOf('[EXTRA_ID:' + extraBookingId + ']') !== -1) {
          return jsonResponse({
            status: 'SUCCESS',
            code: 'DUPLICATE',
            message: 'Extra booking sudah pernah diterima.',
            sheet: extraSheetName,
            row: exI + 2,
            bookingId: extraBookingId
          });
        }
      }
    }

    var extraInvoiceNo = String(params.invoice_no || '').trim() || buildBackendInvoiceNo('INV-EXT', String(params.jadwal || ''), extraBookingId);

    var timestamp = new Date();
    extraSheet.appendRow([
      timestamp,
      params.jenisPesanan || 'EXTRA/MUA',
      params.namaLengkap || '-',
      formatPhoneForSheet(params.whatsapp || '-'),
      params.instagram || '-',
      params.jadwal || '-',
      params.lokasi || '-',
      params.rincianItem || '-',
      Number(params.totalBiaya) || 0,
      params.opsiPembayaran || '-',
      params.metodePembayaran || '-',
      'Menunggu bukti bayar',
      params.paymentProofFileName || '-',
      extraInvoiceNo
    ]);

    savedRow = extraSheet.getLastRow();
    if (extraBookingId) {
      try {
        extraSheet.getRange(savedRow, 13).setNote('[EXTRA_ID:' + extraBookingId + ']');
      } catch (noteErr) { }
    }
    try {
      extraSheet.getRange(savedRow, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
      extraSheet.getRange(savedRow, 4).setNumberFormat('@');
      extraSheet.getRange(savedRow, 9).setNumberFormat('#,##0');
      extraSheet.getRange(savedRow, 14).setNumberFormat('@');
    } catch (fmtErr) { }
  } finally {
    try {
      lock.releaseLock();
    } catch (e) { }
  }

  // Upload bukti pembayaran di luar ScriptLock agar tidak menahan antrean booking lain
  var extraProofUrl = 'Belum ada';
  if (savedRow > 0 && params.paymentProofImage && String(params.paymentProofImage).length > 50) {
    extraProofUrl = uploadProofImageToDrive(
      String(params.paymentProofImage),
      String(params.namaLengkap || 'Extra'),
      'extra',
      String(params.paymentProofFileName || 'bukti-pembayaran.jpg')
    );
    try {
      extraSheet.getRange(savedRow, 12).setValue(extraProofUrl);
    } catch (updErr) { }
  }

  return jsonResponse({
    status: 'SUCCESS',
    message: 'Extra booking berhasil disimpan.',
    sheet: extraSheetName,
    row: savedRow,
    proofUrl: extraProofUrl,
    invoiceNo: extraInvoiceNo
  });
}

// =========================================================================
// 2. HANDLER: BOOK SLOT (Atomic Check + Append di dalam Lock, Drive Upload di luar Lock)
// =========================================================================
function handleBookSlot(params) {
  var bookingId = String(params.booking_id || '').trim();
  var bookingDate = formatDate(params.date || '');
  var timeSlot = normalizeTime(params.time || '');
  var indoorTimeRaw = String(params.indoor_time || '').trim();
  var outdoorTimeRaw = String(params.outdoor_time || '').trim();
  var indoorTime = normalizeTime(indoorTimeRaw);
  var outdoorTime = normalizeTime(outdoorTimeRaw);
  var isOutdoorOnlyBooking = !indoorTime && Boolean(outdoorTime);
  var outdoorLocation = String(params.outdoor_location || '').trim();
  var outdoorDuration = Number(params.outdoor_duration) || extractOutdoorDuration(String(params.notes || '')) || 60;
  var instagram = String(params.instagram || '').trim().replace(/^@/, '');
  var publicationPermission = String(params.izin_publikasi || '').trim();
  var studioType = String(params.studio_type || 'studio_foto').toLowerCase();
  var rawBranch = String(params.branch || 'cabang-1').toLowerCase();

  var isValidTimeFormat = function (t) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t || '').trim());
  };
  var outdoorSlotsAllowed = generateOutdoorTimeSlots();
  var isPrimaryTimeValid = isValidTimeFormat(timeSlot);

  if (
    !bookingId ||
    !bookingDate ||
    !isPrimaryTimeValid ||
    (outdoorTime && !isValidTimeFormat(outdoorTime)) ||
    (!isOutdoorOnlyBooking && outdoorTime && outdoorTime === timeSlot)
  ) {
    return jsonResponse({
      status: 'ERROR',
      code: 'INVALID_BOOKING_INPUT',
      message: 'Booking ID, tanggal, atau slot tidak valid.'
    });
  }

  if (outdoorTime && !outdoorLocation) {
    return jsonResponse({
      status: 'ERROR',
      code: 'MISSING_OUTDOOR_LOCATION',
      message: 'Lokasi foto outdoor / acara wajib diisi.'
    });
  }

  // Aturan Minimal H-2 (2 hari sebelum hari H) untuk seluruh jadwal sesi Outdoor
  if (outdoorTime) {
    var todayWibYmd = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
    var outdoorLeadDiff = getDaysDiffYmd(bookingDate, todayWibYmd);
    if (!isNaN(outdoorLeadDiff) && outdoorLeadDiff < OUTDOOR_MIN_LEAD_DAYS) {
      return jsonResponse({
        status: 'ERROR',
        code: 'OUTDOOR_MIN_LEAD_TIME',
        message: 'Booking jadwal Outdoor tidak bisa dadakan — wajib minimal ' + OUTDOOR_MIN_LEAD_DAYS + ' hari sebelum hari H (H-' + OUTDOOR_MIN_LEAD_DAYS + ').'
      });
    }
  }

  if (publicationPermission !== 'Ya' && publicationPermission !== 'Tidak') {
    return jsonResponse({
      status: 'ERROR',
      code: 'MISSING_PUBLICATION_DATA',
      message: 'Pilihan izin publikasi wajib dipilih.'
    });
  }

  if (publicationPermission === 'Ya' && !instagram) {
    return jsonResponse({
      status: 'ERROR',
      code: 'MISSING_INSTAGRAM_ACCOUNT',
      message: 'Akun Instagram wajib diisi jika bersedia foto dipublikasikan.'
    });
  }

  if (!arrayContains(['studio_foto', 'selfstudio', 'wedding'], studioType)) {
    return jsonResponse({
      status: 'ERROR',
      code: 'INVALID_STUDIO_TYPE',
      message: 'Tipe studio tidak valid.'
    });
  }

  var qrisRuleCheck = validateBackendQrisRule(params, false);
  if (!qrisRuleCheck.valid) {
    return jsonResponse({
      status: 'ERROR',
      code: qrisRuleCheck.code,
      message: qrisRuleCheck.message
    });
  }

  var sheetName = resolveSheetName(rawBranch);
  var studioLabel = params.studio_label || (
    studioType === 'selfstudio'
      ? 'Self Studio'
      : (studioType === 'wedding' ? 'Wedding & Prewedding' : 'Studio Foto Profesional')
  );
  var customerName = String(params.name || 'Pelanggan').trim() || 'Pelanggan';
  var customerPhone = String(params.phone || '-').trim() || '-';
  var packageName = String(params.package || '-').trim() || '-';
  var backdrop = String(params.backdrop || '-').trim() || '-';
  var frame = String(params.frame || '-').trim() || '-';
  var addons = String(params.addons || '-').trim() || '-';
  var university = String(params.universitas || '').trim();
  var total = Number(params.total) || 0;
  var dp = Number(params.dp) || 0;
  var paymentMethod = String(params.paymentMethod || 'DP 50%').trim();
  var notes = String(params.notes || '').trim();
  var kritikSaran = String(params.kritik_saran || params.kritikSaran || params.feedback || '').trim();
  var status = 'PENDING';
  var proofUrl = 'Menunggu bukti bayar';

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return jsonResponse({
      status: 'ERROR',
      code: 'SERVER_BUSY',
      message: 'Server sedang memproses booking lain. Silakan coba lagi.'
    });
  }

  var sheet;
  var lastRow = 0;

  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    sheet = ss.getSheetByName(sheetName);

    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      setupSheetHeaders(sheet);
    } else {
      ensureSheetHeaders(sheet);
    }

    var existingLastRow = sheet.getLastRow();
    var existingData = existingLastRow > 0 ? sheet.getDataRange().getValues() : [];
    var existingAllNotes = existingLastRow > 1 ? sheet.getRange(2, 15, existingLastRow - 1, 1).getNotes() : [];

    // Cek idempotensi (anti duplikasi klik ganda) secara O(1) RPC
    for (var existingIndex = 1; existingIndex < existingData.length; existingIndex++) {
      var existingInternalNote = (existingAllNotes[existingIndex - 1] && existingAllNotes[existingIndex - 1][0])
        ? String(existingAllNotes[existingIndex - 1][0])
        : '';
      var existingNotesCell = String(existingData[existingIndex][14] || '');
      if (
        existingInternalNote.indexOf('[BOOKING_ID:' + bookingId + ']') !== -1 ||
        existingNotesCell.indexOf('[BOOKING_ID:' + bookingId + ']') !== -1
      ) {
        return jsonResponse({
          status: 'SUCCESS',
          code: 'DUPLICATE',
          message: 'Booking sudah pernah diterima.',
          bookingId: bookingId
        });
      }
    }

    var requestedSlots = isOutdoorOnlyBooking
      ? []
      : getOccupiedSlotsForRow(indoorTimeRaw || timeSlot, packageName, backdrop);

    var rotationOptions = {
      allowRotation: String(params.allow_rotation || 'true').toLowerCase() !== 'false',
      allowPaket1Rotation: String(params.allow_paket1_rotation || 'true').toLowerCase() !== 'false',
      excludedKeys: String(params.rotation_excluded_keys || '')
        .split(',')
        .map(function (k) { return String(k || '').trim().toLowerCase(); })
        .filter(Boolean),
      explicitMaxBackdrops: Number(params.max_backdrops) || 0,
      explicitOutdoorMaxCapacity: Number(params.outdoor_max_capacity) || 0,
      enableSharedFloorBlocking: params.enable_shared_floor_blocking !== undefined
        ? String(params.enable_shared_floor_blocking).toLowerCase() !== 'false'
        : STUDIO2_SHARED_FLOOR_DEFAULT_ENABLED
    };

    var explicitIndoorCap = Number(params.indoor_max_capacity) || 0;
    var effectiveIndoorMaxCapacity = (explicitIndoorCap >= 1 && explicitIndoorCap <= 10)
      ? Math.round(explicitIndoorCap)
      : 3;

    var availability = getBookingAvailability(
      existingData,
      existingAllNotes,
      sheetName,
      bookingDate,
      studioType,
      requestedSlots,
      backdrop,
      outdoorTime,
      outdoorDuration,
      effectiveIndoorMaxCapacity,
      packageName,
      rotationOptions
    );

    if (!availability.available) {
      return jsonResponse({
        status: 'ERROR',
        code: 'SLOT_UNAVAILABLE',
        message: availability.message,
        occupiedSlots: availability.occupiedSlots
      });
    }

    var invoiceNo = String(params.invoice_no || '').trim() || buildBackendInvoiceNo('INV-ALV', bookingDate, bookingId);

    var internalBookingNote = '[BOOKING_ID:' + bookingId + ']' +
      ' [INVOICE_NO:' + invoiceNo + ']' +
      (outdoorTime ? ' [OUTDOOR_TIME:' + outdoorTime + ']' : '') +
      ' [OUTDOOR_DURATION:' + outdoorDuration + ']';

    // LANGKAH 1 (FAIL-SAFE): Simpan baris ke Spreadsheet di dalam ScriptLock
    var timestamp = new Date();
    sheet.appendRow([
      timestamp,                              // 1  (A). Timestamp Submit
      studioLabel,                            // 2  (B). Label Studio
      customerName,                           // 3  (C). Nama Klien
      instagram || '-',                       // 4  (D). Instagram
      "'" + bookingDate,                      // 5  (E). Tanggal Booking (YYYY-MM-DD aman lintas locale)
      frame,                                  // 6  (F). Frame Template
      indoorTimeRaw || indoorTime || '-',     // 7  (G). Jam Indoor
      backdrop,                               // 8  (H). Backdrop
      outdoorTimeRaw || outdoorTime || '-',   // 9  (I). Jam Outdoor
      outdoorLocation || '-',                 // 10 (J). Lokasi Outdoor
      formatPhoneForSheet(customerPhone),     // 11 (K). No. WhatsApp (angka 0 di depan tetap utuh)
      packageName,                            // 12 (L). Paket Utama
      publicationPermission || '-',           // 13 (M). Izin Publikasi
      addons,                                 // 14 (N). Add-ons
      notes,                                  // 15 (O). Catatan khusus (opsional), hanya isi klien
      university || '-',                      // 16 (P). Nama universitas / kampus
      total,                                  // 17 (Q). Total Biaya (Rp)
      dp,                                     // 18 (R). DP Dibayar (Rp)
      paymentMethod,                          // 19 (S). Metode Pembayaran
      proofUrl,                               // 20 (T). Link Bukti Pembayaran (Drive)
      status,                                 // 21 (U). Status
      invoiceNo,                              // 22 (V). No. Invoice
      kritikSaran || '-'                      // 23 (W). Kritik & Saran (opsional)
    ]);

    lastRow = sheet.getLastRow();
    sheet.getRange(lastRow, 15).setNote(internalBookingNote);

    try {
      sheet.getRange(lastRow, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
      sheet.getRange(lastRow, 5).setNumberFormat('@');
      sheet.getRange(lastRow, 11).setNumberFormat('@');
      sheet.getRange(lastRow, 17, 1, 2).setNumberFormat('#,##0');
      sheet.getRange(lastRow, 22).setNumberFormat('@');
    } catch (fmtErr) { }
  } finally {
    try {
      lock.releaseLock();
    } catch (e) { }
  }

  // LANGKAH 2 (TERISOLASI DI LUAR LOCK): Upload foto bukti bayar ke Google Drive lalu update Kolom T (20)
  if (lastRow > 0 && params.image_base64 && typeof params.image_base64 === 'string' && params.image_base64.length > 50) {
    proofUrl = uploadProofImageToDrive(
      params.image_base64,
      customerName,
      timeSlot.replace(':', ''),
      String(params.image_name || 'bukti_bayar.jpg')
    );
    try {
      sheet.getRange(lastRow, 20).setValue(proofUrl);
    } catch (updErr) { }
  }

  return jsonResponse({
    status: 'SUCCESS',
    message: 'Reservasi berhasil disimpan ke baris ' + lastRow + ' (' + sheetName + ')',
    sheet: sheetName,
    row: lastRow,
    proofUrl: proofUrl,
    bookingId: bookingId,
    invoiceNo: invoiceNo
  });
}

// =========================================================================
// 2B. HANDLER: UPLOAD PROOF (Fase 2 Terpisah — Tanpa Lock, Patch Kolom Bukti Bayar)
// =========================================================================
function handleUploadProof(params) {
  var bookingId = String(params.booking_id || '').trim();
  var targetType = String(params.target_type || 'book_slot').toLowerCase();
  var rawBranch = String(params.branch || 'cabang-1').toLowerCase();
  var imageBase64 = String(params.image_base64 || '');
  var imageName = String(params.image_name || 'bukti_bayar.jpg');
  var customerName = String(params.name || 'Klien').trim() || 'Klien';
  var slotTag = normalizeTime(params.time || '').replace(':', '') || 'slot';
  var hintRow = Number(params.row) || 0;

  if (!bookingId || imageBase64.length < 50) {
    return jsonResponse({
      status: 'ERROR',
      code: 'INVALID_PROOF_INPUT',
      message: 'Booking ID atau foto bukti bayar tidak valid.'
    });
  }

  var proofUrl = uploadProofImageToDrive(imageBase64, customerName, slotTag, imageName);
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheetName = targetType === 'extra_booking' ? 'Extra Booking' : resolveSheetName(rawBranch);
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    return jsonResponse({
      status: 'ERROR',
      code: 'SHEET_NOT_FOUND',
      message: 'Sheet ' + sheetName + ' tidak ditemukan.',
      proofUrl: proofUrl
    });
  }

  var noteCol = targetType === 'extra_booking' ? 13 : 15;
  var proofCol = targetType === 'extra_booking' ? 12 : 20;
  var marker = targetType === 'extra_booking' ? ('[EXTRA_ID:' + bookingId + ']') : ('[BOOKING_ID:' + bookingId + ']');

  var targetRow = 0;
  var lastRow = sheet.getLastRow();
  if (hintRow >= 2 && hintRow <= lastRow) {
    try {
      var hintNote = String(sheet.getRange(hintRow, noteCol).getNote() || '');
      if (hintNote.indexOf(marker) !== -1) {
        targetRow = hintRow;
      }
    } catch (e) { }
  }

  if (!targetRow && lastRow > 1) {
    var allNotes = sheet.getRange(2, noteCol, lastRow - 1, 1).getNotes();
    for (var i = allNotes.length - 1; i >= 0; i--) {
      if (String(allNotes[i][0] || '').indexOf(marker) !== -1) {
        targetRow = i + 2;
        break;
      }
    }
  }

  if (targetRow > 0) {
    sheet.getRange(targetRow, proofCol).setValue(proofUrl);
  }

  return jsonResponse({
    status: 'SUCCESS',
    message: targetRow > 0 ? ('Bukti pembayaran berhasil ditautkan ke baris ' + targetRow) : 'Bukti tersimpan di Drive.',
    sheet: sheetName,
    row: targetRow,
    proofUrl: proofUrl,
    bookingId: bookingId
  });
}

function uploadProofImageToDrive(base64Raw, customerName, slotTag, rawFileName) {
  try {
    var folders = DriveApp.getFoldersByName(PROOF_FOLDER_NAME);
    var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(PROOF_FOLDER_NAME);

    var base64Data = String(base64Raw || '');
    var contentType = 'image/jpeg';
    if (base64Data.indexOf('data:') === 0) {
      var parts = base64Data.split(';base64,');
      contentType = parts[0].replace('data:', '') || contentType;
      base64Data = parts[1] || '';
    }

    var decoded = Utilities.base64Decode(base64Data);
    var cleanCustName = String(customerName || 'Klien').replace(/[^a-zA-Z0-9]/g, '_') || 'Klien';
    var cleanFileName = String(rawFileName || 'bukti_bayar.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
    var fileName = cleanCustName + '_' + (slotTag || 'slot') + '_' + cleanFileName;

    var blob = Utilities.newBlob(decoded, contentType, fileName);
    var file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return file.getUrl();
  } catch (imgErr) {
    return 'Bukti terlampir via WA (Izin Drive: ' + imgErr.toString() + ')';
  }
}

/**
 * FUNGSI PENGUJIAN INSTAN:
 * Jalankan fungsi ini langsung di editor Apps Script (pilih "testInsertBooking" lalu klik "Jalankan ▶️").
 */
function testInsertBooking() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet2 = ss.getSheetByName('Cabang 2') || ss.insertSheet('Cabang 2');
  ensureSheetHeaders(sheet2);

  var now = new Date();
  sheet2.appendRow([
    now,
    'Studio Foto Profesional',
    'Uji Coba Script v5',
    'uji_coba',
    "'" + formatDate(now),
    '-',
    '15:00 - 16:00',
    'Hitam & Putih',
    '-',
    '-',
    formatPhoneForSheet('081234567890'),
    'Supreme Scholar (Graduation)',
    'Ya',
    '-',
    '',
    '-',
    380000,
    190000,
    'DP 50% via BCA 0113324021',
    'https://drive.google.com/',
    'PENDING',
    buildBackendInvoiceNo('INV-ALV', formatDate(now), 'TEST1'),
    'Pelayanan ramah dan studio nyaman (uji coba)'
  ]);

  var r = sheet2.getLastRow();
  sheet2.getRange(r, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
  sheet2.getRange(r, 5).setNumberFormat('@');
  sheet2.getRange(r, 11).setNumberFormat('@');
  sheet2.getRange(r, 17, 1, 2).setNumberFormat('#,##0');
  sheet2.getRange(r, 22).setNumberFormat('@');

  Logger.log('✅ Uji coba sukses! Baris baru masuk rapi ke Cabang 2 (baris ' + r + ').');
}

function resolveSheetName(branchRaw) {
  var b = String(branchRaw || '').toLowerCase();
  return (b.indexOf('2') !== -1 || b.indexOf('dinoyo') !== -1) ? 'Cabang 2' : 'Cabang 1';
}

function formatPhoneForSheet(phone) {
  var str = String(phone || '-').trim();
  if (!str || str === '-') return '-';
  if (str.charAt(0) === "'") return str;
  return "'" + str;
}

function arrayContains(arr, val) {
  return Array.isArray(arr) && arr.indexOf(val) !== -1;
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function isActiveBookingStatus(status) {
  var normalizedStatus = String(status || '').trim().toUpperCase();
  var confirmedStatuses = [
    'BOOKED', 'PENDING', 'CONFIRMED', 'LUNAS', 'DP', 'PAID', 'SUCCESS'
  ];
  return arrayContains(confirmedStatuses, normalizedStatus);
}

function isPassFotoBooking(packageName, backdrop) {
  var pkgLower = String(packageName || '').toLowerCase();
  var bdLower = String(backdrop || '').toLowerCase();
  return (
    bdLower.indexOf('pass foto') !== -1 ||
    bdLower.indexOf('passfoto') !== -1 ||
    pkgLower.indexOf('pass foto') !== -1 ||
    pkgLower.indexOf('passfoto') !== -1
  );
}

// =========================================================================
// VALIDASI KETERSEDIAAN SLOT & ATURAN STUDIO 1 / STUDIO 2 / OUTDOOR
// =========================================================================
function getBookingAvailability(
  data,
  allNotes,
  sheetName,
  bookingDate,
  studioType,
  requestedSlots,
  backdrop,
  outdoorTime,
  outdoorDuration,
  maxCapacity,
  packageName,
  rotationOptions
) {
  var slotCounts = {};
  var slotBackdrops = {};
  var studioBookingRecords = [];
  var allBranchBackdropsBySlot = {};
  var selfStudioCountsBySlot = {};
  var ivoryConflictBySlot = {};
  var outdoorSlotCountsForCheck = {};

  var isStudio1 = sheetName === 'Cabang 1';
  var isStudio2 = sheetName === 'Cabang 2';
  var enableSharedFloorBlocking = (rotationOptions && typeof rotationOptions.enableSharedFloorBlocking === 'boolean')
    ? rotationOptions.enableSharedFloorBlocking
    : STUDIO2_SHARED_FLOOR_DEFAULT_ENABLED;
  var sharedFloorGroupCountsBySlot = {};
  var isReqPassFoto = isPassFotoBooking(packageName, backdrop);
  var isReqGroup34 = isStudio2 && enableSharedFloorBlocking && studioType !== 'selfstudio' && !isReqPassFoto && isStudio2Group34Package(packageName);
  var normalizedBackdrop = String(backdrop || '').trim().toLowerCase();
  var requestedBackdropCount = isReqPassFoto ? 1 : splitBackdropNames(backdrop).length;
  var explicitMaxBg = (rotationOptions && Number(rotationOptions.explicitMaxBackdrops)) || 0;
  var maxBackdrops = getBackendMaxBackdrops(packageName, explicitMaxBg);

  if (requestedSlots.length > 0 && !isReqPassFoto && requestedBackdropCount > maxBackdrops) {
    return {
      available: false,
      message: 'Paket ini maksimal menggunakan ' + maxBackdrops + ' background.',
      occupiedSlots: requestedSlots
    };
  }

  // Aturan Package-to-Background Studio 2 (Dinoyo): Foto Group Paket 3 & 4 hanya boleh List White Panel
  if (isReqGroup34 && requestedSlots.length > 0) {
    var reqBdNamesForRule = splitBackdropNames(backdrop);
    for (var g34Idx = 0; g34Idx < reqBdNamesForRule.length; g34Idx++) {
      if (!isStudio2AllowedGroup34Backdrop(reqBdNamesForRule[g34Idx])) {
        return {
          available: false,
          message: 'Khusus Foto Group Paket 3 & 4 di Studio 2 (Dinoyo) hanya boleh menggunakan background List White Panel.',
          occupiedSlots: requestedSlots
        };
      }
    }
  }

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row || row.length < 18) continue;

    var rowDate = formatDate(row[4]);
    if (rowDate !== bookingDate) continue;

    var rowStatus = String(row[20] || '').trim().toUpperCase();
    if (!isActiveBookingStatus(rowStatus)) continue;

    var rowStudioType = getRowStudioType(row);
    var rowIndoorRaw = String(row[6] || '').trim();
    var rowBackdrop = String(row[7] || '').trim();
    var rowPackage = String(row[11] || '').trim();
    var rowInternalNote = (allNotes && allNotes[i - 1] && allNotes[i - 1][0])
      ? String(allNotes[i - 1][0])
      : '';

    var existingOutdoorTime = extractOutdoorTime(row[8]) || extractOutdoorTime(rowInternalNote);
    var isOutdoorOnlyRow = isOutdoorOnlyBookingRow(rowIndoorRaw, existingOutdoorTime);

    // 1. Akumulasi slot outdoor/wedding secara terpisah (tidak mengganggu kapasitas indoor studio!)
    if (existingOutdoorTime) {
      var existingOutDur = extractOutdoorDuration(row[8]) || extractOutdoorDuration(rowInternalNote) || 60;
      addOutdoorOccupancy(
        outdoorSlotCountsForCheck,
        null,
        null,
        existingOutdoorTime,
        existingOutDur,
        null,
        1
      );
    }

    // 2. Akumulasi slot indoor studio
    var occupiedSlots = isOutdoorOnlyRow
      ? []
      : getOccupiedSlotsForRow(rowIndoorRaw, rowPackage, rowBackdrop);

    var rowBackdropLower = rowBackdrop.toLowerCase();
    var isRowPassFoto = isPassFotoBooking(rowPackage, rowBackdrop);
    var isRowSelfStudio = rowStudioType === 'selfstudio';
    var isRowIvory = rowBackdropLower.indexOf('ivory mediterania') !== -1 || rowBackdropLower.indexOf('ivory-mediterania') !== -1;

    if (
      occupiedSlots.length > 0 &&
      rowBackdrop &&
      rowBackdrop !== '-' &&
      !isRowPassFoto &&
      (rowStudioType === 'studio_foto' || (isStudio2 && isRowSelfStudio))
    ) {
      var rowNames = splitBackdropNames(rowBackdrop);
      var rowKeys = [];
      for (var rk = 0; rk < rowNames.length; rk++) {
        var cKey = getCanonicalBackdropKey(rowNames[rk], sheetName);
        if (cKey && !arrayContains(rowKeys, cKey)) {
          rowKeys.push(cKey);
        }
      }
      if (rowKeys.length > 0) {
        var effSlots = occupiedSlots.slice();
        if (effSlots.length === 1 && effSlots[0] === '20:30' && rowKeys.length >= 2) {
          effSlots.push('21:00');
        }
        studioBookingRecords.push({
          slots: effSlots,
          keys: rowKeys
        });
      }
    }

    for (var sIdx = 0; sIdx < occupiedSlots.length; sIdx++) {
      var slot = occupiedSlots[sIdx];
      if (!slot) continue;

      // Cross-studio tracking (dipakai untuk Studio 1 Ivory <-> Self Studio & Studio 2 Self Studio)
      if (!allBranchBackdropsBySlot[slot]) allBranchBackdropsBySlot[slot] = [];
      if (rowBackdrop && rowBackdrop !== '-' && !isRowPassFoto) {
        allBranchBackdropsBySlot[slot] = allBranchBackdropsBySlot[slot].concat(splitBackdropNames(rowBackdrop));
      }
      if (isRowSelfStudio) {
        selfStudioCountsBySlot[slot] = (selfStudioCountsBySlot[slot] || 0) + 1;
      }
      if (isRowIvory && rowStudioType === 'studio_foto') {
        ivoryConflictBySlot[slot] = (ivoryConflictBySlot[slot] || 0) + 1;
      }
      if (isStudio2 && !isRowSelfStudio && isStudio2Group34Package(rowPackage)) {
        sharedFloorGroupCountsBySlot[slot] = (sharedFloorGroupCountsBySlot[slot] || 0) + 1;
      }

      // Kapasitas & backdrop untuk tipe studio yang sama
      if (rowStudioType === studioType) {
        slotCounts[slot] = (slotCounts[slot] || 0) + 1;
        if (!slotBackdrops[slot]) slotBackdrops[slot] = [];
        if (rowBackdrop && rowBackdrop !== '-' && !isRowPassFoto) {
          slotBackdrops[slot] = slotBackdrops[slot].concat(splitBackdropNames(rowBackdrop));
        }
      }
    }
  }

  // Validasi kapasitas slot indoor
  for (var j = 0; j < requestedSlots.length; j++) {
    var requestedSlot = requestedSlots[j];

    if (studioType === 'selfstudio') {
      if ((selfStudioCountsBySlot[requestedSlot] || 0) >= 1) {
        return {
          available: false,
          message: 'Bilik Self Studio pada slot ' + requestedSlot + ' sudah terisi.',
          occupiedSlots: [requestedSlot]
        };
      }
      // Aturan Studio 1: Self Studio tidak bisa dipakai jika Ivory Mediterania aktif di slot yang sama
      if (isStudio1 && (ivoryConflictBySlot[requestedSlot] || 0) > 0) {
        return {
          available: false,
          message: 'Self Studio Studio 1 tidak tersedia karena area Ivory Mediterania sedang dipakai pada slot ' + requestedSlot + '.',
          occupiedSlots: [requestedSlot]
        };
      }
      // Aturan Studio 2: Self Studio hanya boleh jika Putih, Abu-abu, Cream, Coklat = 0 (Hitam tetap boleh!)
      if (isStudio2) {
        if (enableSharedFloorBlocking && (sharedFloorGroupCountsBySlot[requestedSlot] || 0) > 0) {
          return {
            available: false,
            message: 'Self Studio Studio 2 tidak tersedia pada slot ' + requestedSlot + ' karena area lantai sedang dipakai Foto Group Paket 3/4.',
            occupiedSlots: [requestedSlot]
          };
        }
        var usedAtSlot = allBranchBackdropsBySlot[requestedSlot] || [];
        var blockingBackdrop = usedAtSlot.some(function (name) {
          return (
            hasBackdropKeyword(name, ['putih', 'white']) ||
            hasBackdropKeyword(name, ['abu', 'grey', 'gray', 'misty']) ||
            hasBackdropKeyword(name, ['cream', 'krem', 'cozy']) ||
            hasBackdropKeyword(name, ['coklat', 'cokelat', 'brown', 'jendela', 'window'])
          );
        });
        if (blockingBackdrop) {
          return {
            available: false,
            message: 'Self Studio Studio 2 tidak tersedia karena panggung utama (Putih/Abu/Cream/Coklat) sedang dipakai pada slot ' + requestedSlot + '.',
            occupiedSlots: [requestedSlot]
          };
        }
      }
    } else {
      if ((slotCounts[requestedSlot] || 0) >= maxCapacity) {
        return {
          available: false,
          message: 'Slot ' + requestedSlot + ' sudah penuh.',
          occupiedSlots: requestedSlots
        };
      }
      // Aturan Studio 1: Ivory Mediterania tidak bisa dipakai jika Self Studio aktif pada slot sama
      var reqIsIvory = normalizedBackdrop.indexOf('ivory mediterania') !== -1 || normalizedBackdrop.indexOf('ivory-mediterania') !== -1;
      if (isStudio1 && reqIsIvory && (selfStudioCountsBySlot[requestedSlot] || 0) > 0) {
        return {
          available: false,
          message: 'Background Ivory Mediterania tidak tersedia karena Self Studio sedang aktif pada slot ' + requestedSlot + '.',
          occupiedSlots: [requestedSlot]
        };
      }
      // Aturan Shared Floor Blocking 2-Arah Studio 2 (Dinoyo)
      if (isStudio2 && enableSharedFloorBlocking && !isReqPassFoto) {
        // Arah 1: Jika slot sudah dipakai Foto Group Paket 3/4 -> hanya Black Noir (non-Self) yang terbuka
        if ((sharedFloorGroupCountsBySlot[requestedSlot] || 0) > 0) {
          var reqBdListDir1 = splitBackdropNames(backdrop);
          for (var d1Idx = 0; d1Idx < reqBdListDir1.length; d1Idx++) {
            if (!isStudio2BlackNoirBackdrop(reqBdListDir1[d1Idx])) {
              return {
                available: false,
                message: 'Background ' + reqBdListDir1[d1Idx] + ' tidak tersedia pada slot ' + requestedSlot + ' karena area lantai Studio 2 sedang dipakai Foto Group Paket 3/4 (hanya Black Noir non-Self yang tersedia).',
                occupiedSlots: [requestedSlot]
              };
            }
          }
        }
        // Arah 2 (Reverse Check): Jika klien memilih Foto Group Paket 3/4 -> blokir jika ada
        // Classic Brown Window, Cozy Cream Corner, Misty Grey, List White Panel, atau Self-Photo
        // (Black Noir non-Self tetap diizinkan!)
        if (isReqGroup34) {
          if ((selfStudioCountsBySlot[requestedSlot] || 0) > 0) {
            return {
              available: false,
              message: 'Foto Group Paket 3/4 tidak tersedia pada slot ' + requestedSlot + ' karena area lantai Studio 2 sedang dipakai Self-Photo.',
              occupiedSlots: [requestedSlot]
            };
          }
          var existingAtSlotForGroup34 = allBranchBackdropsBySlot[requestedSlot] || [];
          for (var d2Idx = 0; d2Idx < existingAtSlotForGroup34.length; d2Idx++) {
            var existingBdName = existingAtSlotForGroup34[d2Idx];
            if (isStudio2SharedFloorBlockedBackdrop(existingBdName)) {
              return {
                available: false,
                message: 'Foto Group Paket 3/4 tidak tersedia pada slot ' + requestedSlot + ' karena area lantai Studio 2 sedang dipakai (' + existingBdName + ').',
                occupiedSlots: [requestedSlot]
              };
            }
          }
        }
      }
    }
  }

  // Validasi kapasitas slot outdoor / acara
  if (outdoorTime) {
    var explicitOutCap = (rotationOptions && Number(rotationOptions.explicitOutdoorMaxCapacity)) || 0;
    var outdoorMaxCapacity = getOutdoorSlotCapacity(outdoorTime, explicitOutCap);
    if ((outdoorSlotCountsForCheck[outdoorTime] || 0) >= outdoorMaxCapacity) {
      return {
        available: false,
        message: 'Slot outdoor ' + outdoorTime + ' sudah penuh untuk kapasitas ' + outdoorMaxCapacity + ' klien.',
        occupiedSlots: requestedSlots.concat([outdoorTime])
      };
    }
  }

  // Validasi bentrok fisik background (lewati jika Pass Foto)
  if (!isReqPassFoto) {
    var backdropValidation = validateRequestedBackdrops(
      slotBackdrops,
      requestedSlots,
      normalizedBackdrop,
      studioType,
      sheetName,
      studioBookingRecords,
      rotationOptions
    );
    if (!backdropValidation.available) {
      return backdropValidation;
    }
  }

  return {
    available: true,
    requestedBackdrop: normalizedBackdrop,
    occupiedSlots: requestedSlots
  };
}

// =========================================================================
// KONFIGURASI & HELPER SHARED FLOOR BLOCKING STUDIO 2 (DINOYO)
// Ubah STUDIO2_SHARED_FLOOR_DEFAULT_ENABLED ke false untuk menonaktifkan
// secara default di sisi backend (frontend juga mengirim flag dinamis).
// =========================================================================
var STUDIO2_SHARED_FLOOR_DEFAULT_ENABLED = true;

function isStudio2Group34Package(packageName) {
  var p = String(packageName || '').toLowerCase().trim();
  if (!p) return false;
  return (
    p.indexOf('royal ensemble') !== -1 ||
    p.indexOf('imperial union') !== -1 ||
    p.indexOf('group-royal-ensemble') !== -1 ||
    p.indexOf('group-imperial-union') !== -1 ||
    p.indexOf('foto group paket 3') !== -1 ||
    p.indexOf('foto group paket 4') !== -1 ||
    p.indexOf('paket 3 group') !== -1 ||
    p.indexOf('paket 4 group') !== -1 ||
    p === 'group 3' ||
    p === 'group 4'
  );
}

function isStudio2AllowedGroup34Backdrop(backdropName) {
  return hasBackdropKeyword(backdropName, ['list white panel', 'c2-putih', 'putih', 'white panel']);
}

function isStudio2BlackNoirBackdrop(backdropName) {
  return hasBackdropKeyword(backdropName, ['black noir', 'blacknoir', 'c2-hitam', 'hitam', 'black']);
}

function isStudio2SharedFloorBlockedBackdrop(backdropName) {
  var lower = String(backdropName || '').toLowerCase().trim();
  if (!lower || lower === '-' || lower.indexOf('pass foto') !== -1 || lower.indexOf('passfoto') !== -1) {
    return false;
  }
  return (
    hasBackdropKeyword(lower, ['classic brown window', 'c2-coklat-jendela', 'coklat', 'cokelat', 'brown', 'window', 'jendela']) ||
    hasBackdropKeyword(lower, ['cozy cream corner', 'c2-tematik-cream', 'cream', 'krem', 'cozy']) ||
    hasBackdropKeyword(lower, ['misty grey', 'c2-abu', 'abu', 'grey', 'gray', 'misty']) ||
    hasBackdropKeyword(lower, ['list white panel', 'c2-putih', 'putih', 'white panel']) ||
    hasBackdropKeyword(lower, ['self', 'biru', 'blue'])
  );
}

function getBackendMaxBackdrops(packageName, explicitMaxBackdrops) {
  var explicitNum = Number(explicitMaxBackdrops) || 0;
  if (explicitNum >= 1 && explicitNum <= 4) {
    return explicitNum;
  }
  var pkgLower = String(packageName || '').toLowerCase();
  // Daftar eksplisit paket 1-background (termasuk Group 2-4, Sweet Light, Prewed 1, Family Group 1, Bundling 1)
  if (
    pkgLower.indexOf('1 background') !== -1 ||
    pkgLower.indexOf('ultimate scholar 1') !== -1 ||
    pkgLower.indexOf('grad-bundling-ultimate-1') !== -1 ||
    pkgLower.indexOf('bundling smart 1') !== -1 ||
    pkgLower.indexOf('prewed bundling 1') !== -1 ||
    pkgLower.indexOf('family group 1') !== -1 ||
    pkgLower.indexOf('signature squad') !== -1 ||
    pkgLower.indexOf('royal ensemble') !== -1 ||
    pkgLower.indexOf('imperial union') !== -1 ||
    pkgLower.indexOf('sweet light') !== -1 ||
    pkgLower.indexOf('sweet promise') !== -1 ||
    pkgLower.indexOf('sweet celebration') !== -1 ||
    pkgLower.indexOf('friendly frame') !== -1 ||
    pkgLower.indexOf('sweet together') !== -1 ||
    pkgLower.indexOf('eternal love') !== -1 ||
    pkgLower.indexOf('bold statement') !== -1 ||
    pkgLower.indexOf('warm embrace') !== -1 ||
    pkgLower.indexOf('paket lite') !== -1
  ) {
    return 1;
  }
  if (
    pkgLower.indexOf('2 background') !== -1 ||
    pkgLower.indexOf('paket 2') !== -1 ||
    pkgLower.indexOf('paket 3') !== -1 ||
    pkgLower.indexOf('paket 4') !== -1 ||
    pkgLower.indexOf('supreme') !== -1 ||
    pkgLower.indexOf('infinity') !== -1 ||
    pkgLower.indexOf('ultimate scholar 2') !== -1 ||
    pkgLower.indexOf('bundling smart 2') !== -1 ||
    pkgLower.indexOf('prewed bundling 2') !== -1 ||
    pkgLower.indexOf('bundling 2') !== -1 ||
    pkgLower.indexOf('family group 2') !== -1 ||
    pkgLower.indexOf('sewa studio hourly 2') !== -1 ||
    pkgLower.indexOf('hourly 2') !== -1 ||
    pkgLower.indexOf('happy nest') !== -1 ||
    pkgLower.indexOf('opulent') !== -1 ||
    pkgLower.indexOf('golden') !== -1 ||
    pkgLower.indexOf('sweet memories') !== -1 ||
    pkgLower.indexOf('sweet luxe') !== -1 ||
    pkgLower.indexOf('glow sweet') !== -1 ||
    pkgLower.indexOf('timeless') !== -1 ||
    pkgLower.indexOf('velvet') !== -1
  ) {
    return 2;
  }
  return 1;
}

function timeToMinutes(time) {
  var normalized = normalizeTime(time);
  var parts = normalized.split(':');
  if (parts.length !== 2) return NaN;
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function extractOutdoorDuration(notes) {
  var match = String(notes || '').match(/\[OUTDOOR_DURATION:(\d+)\]/);
  if (match) return Number(match[1]);

  var times = String(notes || '').match(/\d{1,2}[:.]\d{2}/g);
  if (times && times.length >= 2) {
    var start = timeToMinutes(times[0]);
    var end = timeToMinutes(times[1]);
    if (!isNaN(start) && !isNaN(end) && end > start) return end - start;
  }

  return 0;
}

function getOutdoorSlotCapacity(slotTime, explicitMaxCapacity) {
  var exp = Number(explicitMaxCapacity) || 0;
  if (exp >= 1 && exp <= 10) return exp;
  var normalized = normalizeTime(slotTime);
  if (normalized === '05:00' || normalized === '06:00') return 2;
  return 2;
}

function addOutdoorOccupancy(slotCounts, bookedSlots, slotBackdrops, startSlot, durationMinutes, backdrop, maxCapacity) {
  var startMinutes = timeToMinutes(startSlot);
  if (isNaN(startMinutes)) return;

  var endMinutes = startMinutes + (Number(durationMinutes) || 60);
  var outdoorSlots = generateOutdoorTimeSlots();
  for (var i = 0; i < outdoorSlots.length; i++) {
    var candidate = outdoorSlots[i];
    var candidateMinutes = timeToMinutes(candidate);
    if (candidateMinutes >= startMinutes && candidateMinutes < endMinutes) {
      var candidateCapacity = getOutdoorSlotCapacity(candidate);
      var effectiveCapacity = typeof maxCapacity === 'number' && maxCapacity > 0 ? maxCapacity : candidateCapacity;
      slotCounts[candidate] = (slotCounts[candidate] || 0) + 1;
      if (slotBackdrops && backdrop) {
        if (!slotBackdrops[candidate]) slotBackdrops[candidate] = [];
        slotBackdrops[candidate] = slotBackdrops[candidate].concat(splitBackdropNames(backdrop));
      }
      if (bookedSlots && slotCounts[candidate] >= effectiveCapacity && !arrayContains(bookedSlots, candidate)) {
        bookedSlots.push(candidate);
      }
    }
  }
}

function isOutdoorOnlyBookingRow(indoorCellRaw, outdoorSlot) {
  var indoorValue = String(indoorCellRaw || '').trim();
  return Boolean(outdoorSlot && (!indoorValue || indoorValue === '-'));
}

function splitBackdropNames(backdrop) {
  var cleaned = String(backdrop || '')
    .replace(/background\s*\d+\s*:/gi, '');
  return cleaned
    .split(/\s*(?:&|,|\+|\|)\s*/)
    .map(function (item) { return item.trim().toLowerCase(); })
    .filter(function (item) { return Boolean(item) && item !== '-'; });
}

function hasBackdropKeyword(backdrop, keywords) {
  var value = String(backdrop || '').toLowerCase();
  for (var i = 0; i < keywords.length; i++) {
    if (value.indexOf(keywords[i]) !== -1) return true;
  }
  return false;
}

function getCanonicalBackdropKey(name, sheetName) {
  var lower = String(name || '').toLowerCase();
  if (!lower || lower === '-') return '';
  if (lower.indexOf('pass foto') !== -1 || lower.indexOf('passfoto') !== -1) return '';

  // Studio 1 membedakan setiap background secara presisi (100% selaras dengan Frontend getCanonicalBackdropKeyForBranch)
  if (sheetName === 'Cabang 1') {
    if (hasBackdropKeyword(lower, ['limbo'])) return 'limbo';
    if (hasBackdropKeyword(lower, ['putih tengah', 'putih-tengah'])) return 'putih-tengah';
    if (hasBackdropKeyword(lower, ['putih jendela', 'putih-jendela', 'classic white window', 'putih-tematik'])) return 'putih-jendela';
    if (hasBackdropKeyword(lower, ['ivory'])) return 'ivory-mediterania';
    if (hasBackdropKeyword(lower, ['hijau pastel', 'hijau'])) return 'hijau-pastel';
    if (hasBackdropKeyword(lower, ['hitam', 'black noir', 'hitam-list'])) return 'hitam';
    if (hasBackdropKeyword(lower, ['amber wood', 'coklat-tematik'])) return 'amber-wood';
    if (hasBackdropKeyword(lower, ['white panel', 'list white', 'putih-list'])) return 'white-panel';
    if (hasBackdropKeyword(lower, ['cream', 'krem'])) return 'cream';
  }

  // Studio 2 & umum (mendukung penamaan Indonesia & Inggris: Black Noir, List White Panel, Misty Grey, Classic Brown Window, Cozy Cream Corner)
  if (hasBackdropKeyword(lower, ['coklat', 'cokelat', 'brown', 'jendela', 'window'])) return 'coklat';
  if (hasBackdropKeyword(lower, ['cream', 'krem', 'cozy'])) return 'cream';
  if (hasBackdropKeyword(lower, ['hitam', 'black', 'noir'])) return 'hitam';
  if (hasBackdropKeyword(lower, ['abu', 'grey', 'gray', 'misty'])) return 'abu';
  if (hasBackdropKeyword(lower, ['putih', 'white'])) return 'putih';
  if (hasBackdropKeyword(lower, ['biru', 'blue'])) return 'biru';
  if (hasBackdropKeyword(lower, ['limbo'])) return 'limbo';
  if (hasBackdropKeyword(lower, ['ivory'])) return 'ivory-mediterania';
  return lower;
}

function isBackdropUsedInSlot(slotBackdrops, slot, requestedName, sheetName) {
  var existing = slotBackdrops[slot] || [];
  var reqKey = getCanonicalBackdropKey(requestedName, sheetName);
  if (!reqKey) return false;

  for (var i = 0; i < existing.length; i++) {
    var exKey = getCanonicalBackdropKey(existing[i], sheetName);
    if (exKey && exKey === reqKey) return true;
  }
  return false;
}

function add30MinutesToSlotBackend(slotStr) {
  var mins = timeToMinutes(slotStr);
  if (isNaN(mins)) return '';
  var total = mins + 30;
  var hh = Math.floor(total / 60) % 24;
  var mm = total % 60;
  return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
}

function canScheduleAlternatingJobsBackend(jobs) {
  var usedS1 = {};
  var usedS2 = {};
  var ordered = jobs.slice().sort(function (a, b) {
    var ra = a.type === 'single' ? 0 : (a.type === 'half' ? 1 : 2);
    var rb = b.type === 'single' ? 0 : (b.type === 'half' ? 1 : 2);
    return ra - rb;
  });

  function backtrack(idx) {
    if (idx >= ordered.length) return true;
    var job = ordered[idx];

    if (job.type === 'single') {
      var target = job.slot === 's1' ? usedS1 : usedS2;
      if (target[job.key]) return false;
      target[job.key] = true;
      var okSingle = backtrack(idx + 1);
      delete target[job.key];
      return okSingle;
    }

    if (job.type === 'half') {
      var targetHalf = job.slot === 's1' ? usedS1 : usedS2;
      for (var kIdx = 0; kIdx < job.keys.length; kIdx++) {
        var hk = job.keys[kIdx];
        if (!targetHalf[hk]) {
          targetHalf[hk] = true;
          if (backtrack(idx + 1)) {
            delete targetHalf[hk];
            return true;
          }
          delete targetHalf[hk];
        }
      }
      return false;
    }

    // job.type === 'pair': rotasi bergantian (A di s1 & B di s2 ATAU B di s1 & A di s2)
    var a = job.keys[0];
    var b = job.keys[1];
    if (!usedS1[a] && !usedS2[b]) {
      usedS1[a] = true;
      usedS2[b] = true;
      if (backtrack(idx + 1)) {
        delete usedS1[a];
        delete usedS2[b];
        return true;
      }
      delete usedS1[a];
      delete usedS2[b];
    }
    if (!usedS1[b] && !usedS2[a]) {
      usedS1[b] = true;
      usedS2[a] = true;
      if (backtrack(idx + 1)) {
        delete usedS1[b];
        delete usedS2[a];
        return true;
      }
      delete usedS1[b];
      delete usedS2[a];
    }
    return false;
  }

  return backtrack(0);
}

function validateRequestedBackdrops(slotBackdrops, requestedSlots, backdrop, studioType, sheetName, studioBookingRecords, rotationOptions) {
  if (!backdrop || backdrop === '-' || requestedSlots.length === 0) {
    return { available: true };
  }

  var rotOpts = rotationOptions || {};
  var allowRotation = rotOpts.allowRotation !== false;
  var allowPaket1Rotation = rotOpts.allowPaket1Rotation !== false;
  var excludedKeys = Array.isArray(rotOpts.excludedKeys) ? rotOpts.excludedKeys : [];

  var requested = splitBackdropNames(backdrop);
  var requestedKeys = [];
  for (var rkIdx = 0; rkIdx < requested.length; rkIdx++) {
    var rkVal = getCanonicalBackdropKey(requested[rkIdx], sheetName);
    if (rkVal) requestedKeys.push(rkVal);
  }

  for (var requestedIndex = 0; requestedIndex < requested.length; requestedIndex++) {
    for (var otherIndex = requestedIndex + 1; otherIndex < requested.length; otherIndex++) {
      var firstKey = getCanonicalBackdropKey(requested[requestedIndex], sheetName);
      var secondKey = getCanonicalBackdropKey(requested[otherIndex], sheetName);

      var samePhysicalBackdrop = Boolean(firstKey && firstKey === secondKey);
      var limboPutihConflict = sheetName === 'Cabang 1' && (
        (firstKey === 'limbo' && secondKey === 'putih-tengah') ||
        (secondKey === 'limbo' && firstKey === 'putih-tengah')
      );
      var coklatCreamConflict = sheetName === 'Cabang 2' && (
        (firstKey === 'coklat' && secondKey === 'cream') ||
        (secondKey === 'coklat' && firstKey === 'cream')
      );

      if (samePhysicalBackdrop || limboPutihConflict || coklatCreamConflict) {
        return {
          available: false,
          message: 'Kombinasi background yang dipilih tidak diizinkan pada satu sesi.',
          occupiedSlots: requestedSlots
        };
      }
    }
  }

  // Cek bentrok fisik panggung bersama lintas klien (Limbo <-> Putih Tengah, Coklat <-> Cream) pada setiap slot yang dipakai
  for (var i = 0; i < requestedSlots.length; i++) {
    var slot = requestedSlots[i];
    var existing = slotBackdrops[slot] || [];

    if (studioType === 'studio_foto') {
      if (sheetName === 'Cabang 1') {
        for (var r = 0; r < requested.length; r++) {
          var reqKey = getCanonicalBackdropKey(requested[r], sheetName);
          for (var exIdx = 0; exIdx < existing.length; exIdx++) {
            var exKey = getCanonicalBackdropKey(existing[exIdx], sheetName);
            if ((reqKey === 'limbo' && exKey === 'putih-tengah') || (reqKey === 'putih-tengah' && exKey === 'limbo')) {
              return {
                available: false,
                message: 'Background Limbo dan Putih Tengah memakai panggung yang sama pada slot ' + slot + '.',
                occupiedSlots: [slot]
              };
            }
          }
        }
      }

      if (sheetName === 'Cabang 2') {
        var combined = existing.concat(requested);
        var hasCoklat = combined.some(function (name) { return getCanonicalBackdropKey(name, sheetName) === 'coklat'; });
        var hasCream = combined.some(function (name) { return getCanonicalBackdropKey(name, sheetName) === 'cream'; });
        if (hasCoklat && hasCream) {
          return {
            available: false,
            message: 'Background Coklat dan Cream tidak dapat dipakai bersamaan pada slot ' + slot + '.',
            occupiedSlots: [slot]
          };
        }
      }
    }
  }

  // Validasi penjadwalan bergantian (Rotasi 30 Menit + 30 Menit) sesuai pengaturan Admin Dashboard
  if (studioType === 'studio_foto' && requestedKeys.length > 0) {
    // Jika mode rotasi dimatikan di dashboard, atau Paket 1 tidak diizinkan bergantian, atau background dikecualikan (eksklusif 1 klien)
    var isSingleReq = requestedKeys.length <= 1;
    for (var sCheckIdx = 0; sCheckIdx < requestedSlots.length; sCheckIdx++) {
      var checkSlot = requestedSlots[sCheckIdx];
      for (var rCheckIdx = 0; rCheckIdx < requested.length; rCheckIdx++) {
        var rName = requested[rCheckIdx];
        var rKey = getCanonicalBackdropKey(rName, sheetName);
        var isExcluded = Boolean(rKey && arrayContains(excludedKeys, rKey));
        var enforceSingleUse = !allowRotation || isExcluded || (isSingleReq && !allowPaket1Rotation);
        if (enforceSingleUse && isBackdropUsedInSlot(slotBackdrops, checkSlot, rName, sheetName)) {
          return {
            available: false,
            message: isExcluded
              ? 'Background ' + rName + ' diatur eksklusif 1 klien dan sudah terpakai pada slot ' + checkSlot + '.'
              : 'Background ' + rName + ' sudah terpakai pada slot ' + checkSlot + '.',
            occupiedSlots: [checkSlot]
          };
        }
      }
    }

    var s1 = requestedSlots[0];
    var s2 = requestedSlots.length > 1 ? requestedSlots[1] : add30MinutesToSlotBackend(s1);
    var jobs = [];
    var records = Array.isArray(studioBookingRecords) ? studioBookingRecords : [];

    for (var recIdx = 0; recIdx < records.length; recIdx++) {
      var rec = records[recIdx];
      var hasS1 = arrayContains(rec.slots, s1);
      var hasS2 = Boolean(s2 && arrayContains(rec.slots, s2));
      if (!hasS1 && !hasS2) continue;

      if (rec.keys.length >= 2) {
        if (hasS1 && hasS2) {
          jobs.push({ type: 'pair', keys: [rec.keys[0], rec.keys[1]] });
        } else if (hasS1) {
          jobs.push({ type: 'half', slot: 's1', keys: [rec.keys[0], rec.keys[1]] });
        } else if (hasS2) {
          jobs.push({ type: 'half', slot: 's2', keys: [rec.keys[0], rec.keys[1]] });
        }
      } else if (rec.keys.length === 1) {
        if (hasS1) jobs.push({ type: 'single', slot: 's1', key: rec.keys[0] });
        if (hasS2) jobs.push({ type: 'single', slot: 's2', key: rec.keys[0] });
      }
    }

    // Tambahkan booking yang sedang diminta & isolasi komponen terhubung agar konflik legacy/manual di background lain tidak memblokir background kosong
    var candidateJobs = requestedKeys.length >= 2
      ? [{ type: 'pair', keys: [requestedKeys[0], requestedKeys[1]] }]
      : (requestedSlots.length >= 2
        ? [{ type: 'single', slot: 's1', key: requestedKeys[0] }, { type: 'single', slot: 's2', key: requestedKeys[0] }]
        : [{ type: 'single', slot: 's1', key: requestedKeys[0] }]);

    var relatedKeysMap = {};
    for (var ckIdx = 0; ckIdx < candidateJobs.length; ckIdx++) {
      var cj = candidateJobs[ckIdx];
      if (cj.type === 'single') {
        relatedKeysMap[cj.key] = true;
      } else {
        relatedKeysMap[cj.keys[0]] = true;
        relatedKeysMap[cj.keys[1]] = true;
      }
    }
    var expanded = true;
    while (expanded) {
      expanded = false;
      for (var expIdx = 0; expIdx < jobs.length; expIdx++) {
        var ej = jobs[expIdx];
        var eKeys = ej.type === 'single' ? [ej.key] : [ej.keys[0], ej.keys[1]];
        var touches = false;
        for (var tk = 0; tk < eKeys.length; tk++) {
          if (relatedKeysMap[eKeys[tk]]) { touches = true; break; }
        }
        if (touches) {
          for (var ak = 0; ak < eKeys.length; ak++) {
            if (!relatedKeysMap[eKeys[ak]]) {
              relatedKeysMap[eKeys[ak]] = true;
              expanded = true;
            }
          }
        }
      }
    }
    var relevantJobs = [];
    for (var fIdx = 0; fIdx < jobs.length; fIdx++) {
      var fj = jobs[fIdx];
      var fKeys = fj.type === 'single' ? [fj.key] : [fj.keys[0], fj.keys[1]];
      var keep = false;
      for (var fk = 0; fk < fKeys.length; fk++) {
        if (relatedKeysMap[fKeys[fk]]) { keep = true; break; }
      }
      if (keep) relevantJobs.push(fj);
    }
    for (var cjPush = 0; cjPush < candidateJobs.length; cjPush++) {
      relevantJobs.push(candidateJobs[cjPush]);
    }

    if (!canScheduleAlternatingJobsBackend(relevantJobs)) {
      return {
        available: false,
        message: 'Background yang dipilih sudah penuh (maks. 2 klien bergantian) pada slot ' + requestedSlots.join(' - ') + '.',
        occupiedSlots: requestedSlots
      };
    }
  }

  return { available: true };
}

function generateOutdoorTimeSlots() {
  return [
    '05:00', '05:30', '06:00', '06:30', '07:00', '07:30',
    '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
    '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30',
    '20:00', '20:30', '21:00'
  ];
}

function extractOutdoorTime(notes) {
  var match = String(notes || '').match(/\[OUTDOOR_TIME:(\d{2}:\d{2})\]/);
  if (!match) match = String(notes || '').match(/(\d{1,2}[:.]\d{2})/);
  return match ? normalizeTime(match[1]) : '';
}

function buildBackendInvoiceNo(prefix, dateStr, seedId) {
  var pref = String(prefix || 'INV-ALV').trim() || 'INV-ALV';
  var compactDate = String(dateStr || '').replace(/[^0-9]/g, '').slice(0, 8);
  if (compactDate.length < 8) {
    var now = new Date();
    var y = now.getFullYear();
    var m = ('0' + (now.getMonth() + 1)).slice(-2);
    var d = ('0' + now.getDate()).slice(-2);
    compactDate = '' + y + m + d;
  }
  var cleanSeed = String(seedId || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  var suffix = cleanSeed.length >= 5 ? cleanSeed.slice(-5) : String(Date.now()).slice(-5);
  return pref + '-' + compactDate + '-' + suffix;
}

function setupExtraBookingHeaders(sheet) {
  var headers = [
    'Timestamp Submit', 'Jenis Pesanan', 'Nama Lengkap', 'WhatsApp',
    'Instagram', 'Jadwal', 'Lokasi', 'Rincian Item', 'Total Biaya (Rp)',
    'Opsi Pembayaran', 'Metode Pembayaran', 'Link Bukti Bayar', 'Nama File Bukti', 'No. Invoice'
  ];
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#EFEFEF');
}

function ensureExtraBookingHeaders(sheet) {
  if (sheet.getLastRow() === 0) {
    setupExtraBookingHeaders(sheet);
    return;
  }
  var headers = [
    'Timestamp Submit', 'Jenis Pesanan', 'Nama Lengkap', 'WhatsApp',
    'Instagram', 'Jadwal', 'Lokasi', 'Rincian Item', 'Total Biaya (Rp)',
    'Opsi Pembayaran', 'Metode Pembayaran', 'Link Bukti Bayar', 'Nama File Bukti', 'No. Invoice'
  ];
  var existingHeaders = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  for (var colIdx = 0; colIdx < headers.length; colIdx++) {
    if (!String(existingHeaders[colIdx] || '').trim()) {
      sheet.getRange(1, colIdx + 1).setValue(headers[colIdx]).setFontWeight('bold').setBackground('#EFEFEF');
    }
  }
}

// Inisialisasi Header Kolom (23 Kolom Standar termasuk No. Invoice di Kolom V & Kritik & Saran di Kolom W)
function setupSheetHeaders(sheet) {
  var headers = [
    'Timestamp Submit', 'Label Studio', 'Nama Klien', 'Instagram',
    'Tanggal Booking', 'Frame Template', 'Jam Indoor', 'Backdrop',
    'Jam Outdoor', 'Lokasi Outdoor', 'No. WhatsApp', 'Paket Utama',
    'Izin Publikasi', 'Add-ons', 'Catatan khusus (opsional)',
    'Nama universitas / kampus', 'Total Biaya (Rp)', 'DP Dibayar (Rp)',
    'Metode Pembayaran', 'Link Bukti Pembayaran (Drive)', 'Status', 'No. Invoice',
    'Kritik & Saran'
  ];
  if (sheet.getMaxColumns() < headers.length) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
  }
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#EFEFEF');
}

function ensureSheetHeaders(sheet) {
  var headers = [
    'Timestamp Submit', 'Label Studio', 'Nama Klien', 'Instagram',
    'Tanggal Booking', 'Frame Template', 'Jam Indoor', 'Backdrop',
    'Jam Outdoor', 'Lokasi Outdoor', 'No. WhatsApp', 'Paket Utama',
    'Izin Publikasi', 'Add-ons', 'Catatan khusus (opsional)',
    'Nama universitas / kampus', 'Total Biaya (Rp)', 'DP Dibayar (Rp)',
    'Metode Pembayaran', 'Link Bukti Pembayaran (Drive)', 'Status', 'No. Invoice',
    'Kritik & Saran'
  ];

  // Jika sheet benar-benar kosong, buat header baru
  if (sheet.getLastRow() === 0) {
    setupSheetHeaders(sheet);
    return;
  }

  if (sheet.getMaxColumns() < headers.length) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
  }

  var maxCols = Math.max(sheet.getLastColumn(), headers.length);
  var existingHeaders = sheet.getRange(1, 1, 1, maxCols).getValues()[0];
  var firstHeaderLower = String(existingHeaders[0] || '').trim().toLowerCase();
  var secondHeaderLower = String(existingHeaders[1] || '').trim().toLowerCase();

  // PENGAMAN ANTI-ACAK (100% NON-DESTRUCTIVE):
  // Jika kolom A sudah 'Timestamp Submit' atau kolom B 'Label Studio', JANGAN PERNAH
  // mengacak/clearContents baris data meskipun admin mengedit 1 huruf judul header!
  var isAlreadyModernSchema = (
    firstHeaderLower.indexOf('timestamp') !== -1 ||
    secondHeaderLower.indexOf('label studio') !== -1
  );

  if (isAlreadyModernSchema) {
    for (var colIdx = 0; colIdx < headers.length; colIdx++) {
      if (!String(existingHeaders[colIdx] || '').trim()) {
        sheet.getRange(1, colIdx + 1).setValue(headers[colIdx]).setFontWeight('bold').setBackground('#EFEFEF');
      }
    }
    cleanCurrentSchemaNotes(sheet);
    return;
  }

  // Migrasi HANYA berjalan jika 100% terkonfirmasi skema lama v1/v2 (Kolom A = "Tanggal Booking")
  var isVerifiedLegacySchema = (
    firstHeaderLower === 'tanggal booking' &&
    secondHeaderLower.indexOf('jam') !== -1
  );

  if (!isVerifiedLegacySchema) {
    // Jika struktur header kustom / tidak dikenali, JANGAN hapus atau acak data!
    return;
  }

  var oldRows = sheet.getDataRange().getValues();
  var migratedRows = [headers];
  for (var rowIndex = 1; rowIndex < oldRows.length; rowIndex++) {
    var oldRow = oldRows[rowIndex];
    if (!oldRow || oldRow.every(function (value) { return value === ''; })) continue;

    var oldNotes = String(oldRow[14] || '');
    var oldClientNotes = extractClientNotes(oldNotes);
    var oldLabel = String(oldRow[3] || '-');
    migratedRows.push([
      oldRow[17] || '-',
      oldLabel,
      oldRow[5] || '-',
      extractInstagram(oldNotes) || '-',
      oldRow[0] || '-',
      oldRow[9] || '-',
      oldRow[18] || oldRow[1] || '-',
      oldRow[8] || '-',
      oldRow[19] || extractOutdoorTime(oldNotes) || '-',
      oldRow[20] || extractOutdoorLocation(oldNotes) || '-',
      formatPhoneForSheet(oldRow[6] || '-'),
      oldRow[7] || '-',
      extractPublicationPermission(oldNotes) || '-',
      oldRow[10] || '-',
      oldClientNotes,
      extractUniversity(oldNotes) || '-',
      oldRow[11] || 0,
      oldRow[12] || 0,
      oldRow[13] || '-',
      oldRow[16] || '-',
      oldRow[15] || '-',
      '-',
      '-'
    ]);
  }

  sheet.clearContents();
  sheet.getRange(1, 1, migratedRows.length, headers.length).setValues(migratedRows);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#EFEFEF');
}

function cleanCurrentSchemaNotes(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  var range = sheet.getRange(2, 15, lastRow - 1, 1);
  var values = range.getValues();
  var existingNotes = range.getNotes();
  var hasChanges = false;

  for (var index = 0; index < values.length; index++) {
    var currentNotes = String(values[index][0] || '');
    if (!/\[(?:BOOKING_ID|OUTDOOR_TIME|OUTDOOR_DURATION|Durasi|Izin\s+IG|Universitas|Promo|Biaya\s+QRIS):/i.test(currentNotes)) {
      continue;
    }

    if (!existingNotes[index][0]) {
      existingNotes[index][0] = currentNotes;
    }
    values[index][0] = extractClientNotes(currentNotes);
    hasChanges = true;
  }

  if (hasChanges) {
    range.setNotes(existingNotes);
    range.setValues(values);
  }
}

function getRowStudioType(row) {
  var label = String(row[1] || '').toLowerCase();
  if (label.indexOf('self') !== -1) return 'selfstudio';
  if (label.indexOf('wedding') !== -1) return 'wedding';
  return 'studio_foto';
}

function extractInstagram(notes) {
  var match = String(notes || '').match(/(?:Akun|Instagram)\s*:\s*@?([\w.]+)/i);
  return match ? match[1] : '';
}

function extractPublicationPermission(notes) {
  var match = String(notes || '').match(/\[Izin\s+IG:\s*(Boleh|Privat)/i);
  return match ? (match[1].toLowerCase() === 'boleh' ? 'Ya' : 'Tidak') : '';
}

function extractUniversity(notes) {
  var match = String(notes || '').match(/\[Universitas:\s*([^\]]+)\]/i);
  return match ? match[1].trim() : '';
}

function extractOutdoorLocation(notes) {
  var match = String(notes || '').match(/Lokasi\s+Outdoor:\s*([^\]]+)/i);
  return match ? match[1].trim() : '';
}

function extractClientNotes(notes) {
  return String(notes || '')
    .replace(/\[BOOKING_ID:[^\]]+\]/gi, '')
    .replace(/\[OUTDOOR_TIME:[^\]]+\]/gi, '')
    .replace(/\[OUTDOOR_DURATION:[^\]]+\]/gi, '')
    .replace(/\[Durasi:[^\]]+\]/gi, '')
    .replace(/\[Indoor:[^\]]+\]/gi, '')
    .replace(/\[Universitas:[^\]]+\]/gi, '')
    .replace(/\[Izin\s+IG:[^\]]+\]/gi, '')
    .replace(/\[Promo:[^\]]+\]/gi, '')
    .replace(/\[Biaya\s+QRIS[^\]]+\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Format Tanggal YYYY-MM-DD (WIB Asia/Jakarta Safe)
function formatDate(val) {
  if (!val) return '';
  if (val instanceof Date) {
    try {
      return Utilities.formatDate(val, TIMEZONE, 'yyyy-MM-dd');
    } catch (e) {
      var yyyy = val.getFullYear();
      var mm = pad2(val.getMonth() + 1);
      var dd = pad2(val.getDate());
      return yyyy + '-' + mm + '-' + dd;
    }
  }
  var str = String(val).trim().replace(/^'/, '');
  var mIso = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (mIso) {
    return mIso[1] + '-' + pad2(mIso[2]) + '-' + pad2(mIso[3]);
  }
  var mDmy = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (mDmy) {
    return mDmy[3] + '-' + pad2(mDmy[2]) + '-' + pad2(mDmy[1]);
  }
  return str;
}

function pad2(n) {
  var s = String(n);
  return s.length < 2 ? '0' + s : s;
}

// Format Jam HH:MM
function normalizeTime(val) {
  if (!val) return '';
  var str = String(val).trim();
  var match = str.match(/(\d{1,2})[:.](\d{2})/);
  if (match) {
    return pad2(match[1]) + ':' + match[2];
  }
  return str;
}

// Slot Jadwal Indoor (termasuk Ekstra Pagi 05:00-07:30 dan Malam 21:00-23:30 WIB)
var ALL_30M_SLOTS = [
  '05:00', '05:30',
  '06:00', '06:30',
  '07:00', '07:30',
  '08:00', '08:30',
  '09:00', '09:30',
  '10:00', '10:30',
  '11:00', '11:30',
  '12:00', '12:30',
  '13:00', '13:30',
  '14:00', '14:30',
  '15:00', '15:30',
  '16:00', '16:30',
  '17:00', '17:30',
  '18:00', '18:30',
  '19:00', '19:30',
  '20:00', '20:30',
  '21:00', '21:30',
  '22:00', '22:30',
  '23:00', '23:30'
];

// Helper: Menghitung slot apa saja yang terpakai oleh 1 baris booking (1 slot vs 2 slot)
function getOccupiedSlotsForRow(rowSlotRaw, rowPackageRaw, rowBackdropRaw) {
  var rawStr = String(rowSlotRaw || '').trim();
  if (!rawStr || rawStr === '-') return [];
  var slots = [];

  var matches = rawStr.match(/(\d{1,2})[:.](\d{2})/g);
  if (matches && matches.length > 0) {
    var startSlot = normalizeTime(matches[0]);
    var idx = ALL_30M_SLOTS.indexOf(startSlot);
    if (idx !== -1 || /^([01]\d|2[0-3]):[0-5]\d$/.test(startSlot)) {
      slots.push(startSlot);

      var pkgLower = String(rowPackageRaw || '').toLowerCase();
      var bdLower = String(rowBackdropRaw || '').toLowerCase();
      var isOneSlotIndoor = (
        pkgLower.indexOf('grad-bundling-ultimate-1') !== -1 ||
        pkgLower.indexOf('ultimate scholar 1') !== -1 ||
        pkgLower.indexOf('bundling smart 1') !== -1 ||
        pkgLower.indexOf('sweet light') !== -1
      );
      var is2Slot = !isOneSlotIndoor && (
        pkgLower.indexOf('paket 2') !== -1 ||
        pkgLower.indexOf('paket 3') !== -1 ||
        pkgLower.indexOf('paket 4') !== -1 ||
        pkgLower.indexOf('2 background') !== -1 ||
        pkgLower.indexOf('supreme') !== -1 ||
        pkgLower.indexOf('infinity') !== -1 ||
        pkgLower.indexOf('ultimate') !== -1 ||
        pkgLower.indexOf('cumlaude') !== -1 ||
        pkgLower.indexOf('group outdoor') !== -1 ||
        pkgLower.indexOf('happy nest') !== -1 ||
        pkgLower.indexOf('opulent') !== -1 ||
        pkgLower.indexOf('golden') !== -1 ||
        pkgLower.indexOf('sweet memories') !== -1 ||
        pkgLower.indexOf('sweet luxe') !== -1 ||
        pkgLower.indexOf('glow sweet') !== -1 ||
        pkgLower.indexOf('timeless') !== -1 ||
        pkgLower.indexOf('signature') !== -1 ||
        pkgLower.indexOf('royal') !== -1 ||
        pkgLower.indexOf('imperial') !== -1 ||
        pkgLower.indexOf('family group 1') !== -1 ||
        pkgLower.indexOf('family group 2') !== -1 ||
        pkgLower.indexOf('sweet promise') !== -1 ||
        pkgLower.indexOf('prewed bundling 1') !== -1 ||
        pkgLower.indexOf('prewed bundling 2') !== -1 ||
        pkgLower.indexOf('velvet') !== -1 ||
        pkgLower.indexOf('bundling smart 2') !== -1 ||
        pkgLower.indexOf('hourly 2') !== -1 ||
        pkgLower.indexOf('60 menit') !== -1 ||
        pkgLower.indexOf('55 menit') !== -1 ||
        pkgLower.indexOf('50 menit') !== -1 ||
        pkgLower.indexOf('45 menit') !== -1 ||
        pkgLower.indexOf('40 menit') !== -1 ||
        bdLower.indexOf(',') !== -1 ||
        bdLower.indexOf('&') !== -1 ||
        (matches.length > 1 && timeToMinutes(normalizeTime(matches[1])) - timeToMinutes(startSlot) >= 60)
      );

      if (is2Slot) {
        var nextSlot = idx !== -1 && idx + 1 < ALL_30M_SLOTS.length
          ? ALL_30M_SLOTS[idx + 1]
          : add30MinutesToSlotBackend(startSlot);
        if (nextSlot && nextSlot !== startSlot) {
          slots.push(nextSlot);
        }
      }
    }
  }

  return slots;
}
