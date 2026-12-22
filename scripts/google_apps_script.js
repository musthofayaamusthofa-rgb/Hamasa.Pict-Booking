/**
 * =========================================================================
 * HAMASA.PICT — GOOGLE APPS SCRIPT FOR GOOGLE SHEETS
 * Versi: 6.0 (Freelance Photography Vendor Edition)
 * =========================================================================
 *
 * DIRANCANG KHUSUS UNTUK SISTEM BOOKING VENDOR FOTOGRAFI FREELANCE:
 * - Single Vendor (1 Sheet Utama: "Booking Hamasa.Pict" + 1 Sheet "Pesanan Cetak & Extra")
 * - Tanpa fitur studio fisik (tanpa Cabang 1/2, tanpa Backdrop/Background,
 *   tanpa Self Studio, tanpa Frame Photo Strip, tanpa MUA/Kebaya).
 * - Skema 21 Kolom rapi (A-U) dengan Lokasi Pemotretan / Venue untuk semua sesi,
 *   No. Invoice (INV-HMS-...), Link Bukti Bayar Google Drive, & Kritik & Saran.
 * - Zero-Lost-Booking 2-Fase (`book_slot` ringan + `upload_proof` di luar LockService).
 * - Validasi kapasitas slot dinamis (mengikuti pengaturan Dashboard Admin),
 *   batas minimal H-2 untuk sesi Outdoor/Wedding/Event, aturan QRIS DP maks Rp 500.000,
 *   anti-bot honeypot, idempotensi booking_id, & pelindung angka 0 WhatsApp.
 *
 * -------------------------------------------------------------------------
 * PANDUAN PEMASANGAN / UPDATE (1 MENIT):
 * 1. Buka Google Spreadsheet Anda di https://docs.google.com/spreadsheets/
 * 2. Salin SPREADSHEET_ID dari URL:
 *    https://docs.google.com/spreadsheets/d/>>> SPREADSHEET_ID_DI_SINI <<</edit
 * 3. Klik menu atas: "Ekstensi" (Extensions) > "Apps Script".
 * 4. Hapus SELURUH isi script lama (Ctrl+A lalu Delete).
 * 5. Tempel (Paste) seluruh kode ini, lalu isi variabel SPREADSHEET_ID di bawah.
 * 6. Klik Simpan (Ctrl+S).
 * 7. Klik "Terapkan" (Deploy) > "Deployment baru" / "Kelola penerapan" (Edit -> Versi Baru).
 * 8. Pilih Jenis: "Aplikasi web" (Web app), Jalankan sebagai: "Saya" (Me),
 *    Yang memiliki akses: "Siapa saja" (Anyone).
 * 9. Klik "Terapkan" (Deploy) & salin URL Web App ke Environment Variable Vercel:
 *    `GOOGLE_SHEETS_SCRIPT_URL`
 * =========================================================================
 */

var SPREADSHEET_ID = 'GANTI_DENGAN_SPREADSHEET_ID_ANDA';
var TIMEZONE = 'Asia/Jakarta';

// Nama Sheet & Folder Google Drive
var BOOKING_SHEET_NAME = 'Booking Hamasa.Pict';
var EXTRA_SHEET_NAME = 'Pesanan Cetak & Extra';
var PROOF_FOLDER_NAME = 'Bukti Pembayaran Hamasa.Pict';

// Pengaturan Kapasitas & Aturan Default Freelance (dapat dioverride otomatis dari Dashboard)
var DEFAULT_MAX_CAPACITY_PER_SLOT = 3;   // Maks. klien reguler di jam yang sama (ubah ke 1 jika solo fotografer)
var DEFAULT_OUTDOOR_MAX_CAPACITY = 2;    // Maks. jadwal outdoor/wedding/event di jam yang sama
var OUTDOOR_MIN_LEAD_DAYS = 2;           // Minimal H-2 untuk sesi Outdoor / Wedding / Event (0 = boleh hari H)
var QRIS_MAX_AMOUNT_IDR = 500000;        // Batas maksimal DP via QRIS

// Slot waktu standar 30 menit (05:00 s.d. 23:30 WIB)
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

// Indeks Kolom Sheet Booking Utama (1-based untuk getRange, 0-based untuk row[])
var COL_NOTES = 13; // Kolom M: Catatan Klien (menyimpan cell note [BOOKING_ID:...])
var COL_PROOF = 18; // Kolom R: Link Bukti Pembayaran (Drive)
var COL_STATUS = 19; // Kolom S: Status Booking

function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  var params = extractRequestParams(e);
  var action = String(params.action || '').trim();

  try {
    // 1. Anti-Bot Honeypot Guard
    if (params._hp || params.website_url) {
      return jsonResponse({
        status: 'ERROR',
        code: 'SPAM_REJECTED',
        message: 'Permintaan tidak valid.'
      });
    }

    // 2. ACTION: CHECK SLOTS (Read-Only, Tanpa LockService agar anti SERVER_BUSY)
    if (action === 'check_slots') {
      return handleCheckSlots(params);
    }

    // 3. Proteksi Opsional BOOKING_PROXY_SECRET (set di Script Properties jika ingin kunci akses proxy)
    var isWriteAction = (
      action === 'book_slot' ||
      action === 'upload_proof' ||
      action === 'extra_booking' ||
      String(params.jenisPesanan || '').toUpperCase().indexOf('EXTRA') !== -1
    );
    if (isWriteAction && !isProxyAuthorized(params)) {
      return jsonResponse({
        status: 'ERROR',
        code: 'UNAUTHORIZED_PROXY',
        message: 'Akses langsung ke endpoint tidak diizinkan.'
      });
    }

    // 4. ACTION: EXTRA BOOKING (Cetak Lab / Bingkai / Album)
    if (action === 'extra_booking' || String(params.jenisPesanan || '').toUpperCase().indexOf('EXTRA') !== -1) {
      var extraBurst = checkPhoneBurstGuard(params.whatsapp || params.phone, params.booking_id);
      if (!extraBurst.allowed) {
        return jsonResponse({ status: 'ERROR', code: 'RATE_LIMITED', message: extraBurst.message });
      }
      return handleExtraBooking(params);
    }

    // 5. ACTION: BOOK SLOT (Reservasi Jadwal Fotografi)
    if (action === 'book_slot') {
      var bookBurst = checkPhoneBurstGuard(params.phone, params.booking_id);
      if (!bookBurst.allowed) {
        return jsonResponse({ status: 'ERROR', code: 'RATE_LIMITED', message: bookBurst.message });
      }
      return handleBookSlot(params);
    }

    // 6. ACTION: UPLOAD PROOF (Fase 2 — Unggah Bukti Bayar ke Google Drive)
    if (action === 'upload_proof') {
      return handleUploadProof(params);
    }

    return jsonResponse({
      status: 'OK',
      version: '6.0-freelance',
      vendor: 'Hamasa.Pict',
      sheet: BOOKING_SHEET_NAME,
      message: 'Server Booking Freelance Hamasa.Pict aktif'
    });
  } catch (error) {
    return jsonResponse({
      status: 'ERROR',
      message: error && error.toString ? error.toString() : String(error)
    });
  }
}

// =========================================================================
// 1. HANDLER: CHECK SLOTS (Read-Only, Cepat O(1) Batch Notes)
// =========================================================================
function handleCheckSlots(params) {
  var dateParam = formatDate(params.date || '');
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(BOOKING_SHEET_NAME);

  var bookedSlots = [];
  var slotCounts = {};
  var outdoorSlotCounts = {};

  if (sheet && sheet.getLastRow() > 1) {
    var lastRow = sheet.getLastRow();
    var data = sheet.getDataRange().getValues();
    var allNotes = sheet.getRange(2, COL_NOTES, lastRow - 1, 1).getNotes();

    for (var i = 1; i < data.length; i++) {
      var row = data[i];
      if (!row || row.length < 6) continue;

      var rowDate = formatDate(row[4]); // Kolom E: Tanggal Pemotretan
      if (rowDate !== dateParam) continue;

      var rowStatus = String(row[COL_STATUS - 1] || '').trim().toUpperCase(); // Kolom S: Status
      if (!isActiveBookingStatus(rowStatus)) continue;

      var rowPrimaryTime = String(row[5] || '').trim();    // Kolom F: Jam Sesi Utama
      var rowSecondaryTime = String(row[6] || '').trim();  // Kolom G: Jam Sesi 2 / Outdoor
      var rowPackage = String(row[9] || '').trim();        // Kolom J: Paket Fotografi
      var rowInternalNote = (allNotes[i - 1] && allNotes[i - 1][0]) ? String(allNotes[i - 1][0]) : '';

      var isOutdoorOnlyRow = rowInternalNote.indexOf('[SESSION_TYPE:outdoor_only]') !== -1;
      var outdoorSlot = extractOutdoorTime(rowInternalNote) || extractOutdoorTime(rowSecondaryTime);
      var outdoorDur = extractOutdoorDuration(rowInternalNote) || extractOutdoorDuration(rowSecondaryTime) || extractOutdoorDuration(rowPrimaryTime) || 60;

      // Hitung okupansi sesi Outdoor / Wedding / Event
      if (outdoorSlot) {
        addOutdoorOccupancy(outdoorSlotCounts, outdoorSlot, outdoorDur);
      }

      // Hitung okupansi sesi Reguler / Portrait (jika bukan outdoor-only)
      if (!isOutdoorOnlyRow) {
        var occupiedSlots = getOccupiedSlotsForRow(rowPrimaryTime, rowPackage);
        for (var sIdx = 0; sIdx < occupiedSlots.length; sIdx++) {
          var s = occupiedSlots[sIdx];
          if (!s) continue;
          slotCounts[s] = (slotCounts[s] || 0) + 1;
          if (slotCounts[s] >= DEFAULT_MAX_CAPACITY_PER_SLOT && !arrayContains(bookedSlots, s)) {
            bookedSlots.push(s);
          }
        }
      }
    }
  }

  return jsonResponse({
    status: 'SUCCESS',
    branch: 'cabang-1',
    vendor: 'Hamasa.Pict',
    sheet: BOOKING_SHEET_NAME,
    date: dateParam,
    bookedSlots: bookedSlots,
    slotCounts: slotCounts,
    outdoorSlotCounts: outdoorSlotCounts,
    slotBackdrops: {},
    slotSelfStudioCounts: {},
    slotSharedFloorGroupCounts: {},
    ivoryConflictSlots: {},
    selfStudioConflictSlots: {}
  });
}

// =========================================================================
// 2. HANDLER: BOOK SLOT (Reservasi Jadwal Freelance)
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
  var locationText = String(params.outdoor_location || params.location || '').trim();
  var outdoorDuration = Number(params.outdoor_duration) || extractOutdoorDuration(String(params.notes || '')) || 60;
  var instagram = String(params.instagram || '').trim().replace(/^@/, '');
  var publicationPermission = String(params.izin_publikasi || '').trim();

  var isValidTimeFormat = function (t) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t || '').trim());
  };

  if (
    !bookingId ||
    !bookingDate ||
    !isValidTimeFormat(timeSlot) ||
    (outdoorTime && !isValidTimeFormat(outdoorTime)) ||
    (!isOutdoorOnlyBooking && outdoorTime && outdoorTime === timeSlot)
  ) {
    return jsonResponse({
      status: 'ERROR',
      code: 'INVALID_BOOKING_INPUT',
      message: 'Booking ID, tanggal, atau jam sesi tidak valid.'
    });
  }

  if (outdoorTime && !locationText) {
    return jsonResponse({
      status: 'ERROR',
      code: 'MISSING_OUTDOOR_LOCATION',
      message: 'Lokasi pemotretan / venue acara wajib diisi.'
    });
  }

  // Aturan Minimal H-2 untuk sesi Outdoor / Wedding / Event
  if (outdoorTime && OUTDOOR_MIN_LEAD_DAYS > 0) {
    var todayWibYmd = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
    var outdoorLeadDiff = getDaysDiffYmd(bookingDate, todayWibYmd);
    if (!isNaN(outdoorLeadDiff) && outdoorLeadDiff < OUTDOOR_MIN_LEAD_DAYS) {
      return jsonResponse({
        status: 'ERROR',
        code: 'OUTDOOR_MIN_LEAD_TIME',
        message: 'Booking jadwal Outdoor / Event wajib minimal ' + OUTDOOR_MIN_LEAD_DAYS + ' hari sebelum hari H (H-' + OUTDOOR_MIN_LEAD_DAYS + ').'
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

  var qrisRuleCheck = validateBackendQrisRule(params, false);
  if (!qrisRuleCheck.valid) {
    return jsonResponse({
      status: 'ERROR',
      code: qrisRuleCheck.code,
      message: qrisRuleCheck.message
    });
  }

  var serviceCategory = resolveServiceCategory(params);
  var customerName = String(params.name || 'Pelanggan').trim() || 'Pelanggan';
  var customerPhone = String(params.phone || '-').trim() || '-';
  var packageName = String(params.package || '-').trim() || '-';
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
  var invoiceNo = '';

  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    sheet = ss.getSheetByName(BOOKING_SHEET_NAME);

    if (!sheet) {
      sheet = ss.insertSheet(BOOKING_SHEET_NAME);
      setupBookingSheetHeaders(sheet);
    } else {
      ensureBookingSheetHeaders(sheet);
    }

    var existingLastRow = sheet.getLastRow();
    var existingData = existingLastRow > 0 ? sheet.getDataRange().getValues() : [];
    var existingAllNotes = existingLastRow > 1 ? sheet.getRange(2, COL_NOTES, existingLastRow - 1, 1).getNotes() : [];

    // Cek idempotensi (anti duplikasi klik ganda / retry)
    for (var existingIndex = 1; existingIndex < existingData.length; existingIndex++) {
      var existingInternalNote = (existingAllNotes[existingIndex - 1] && existingAllNotes[existingIndex - 1][0])
        ? String(existingAllNotes[existingIndex - 1][0])
        : '';
      var existingNotesCell = String(existingData[existingIndex][COL_NOTES - 1] || '');
      if (
        existingInternalNote.indexOf('[BOOKING_ID:' + bookingId + ']') !== -1 ||
        existingNotesCell.indexOf('[BOOKING_ID:' + bookingId + ']') !== -1
      ) {
        return jsonResponse({
          status: 'SUCCESS',
          code: 'DUPLICATE',
          message: 'Booking sudah pernah diterima.',
          bookingId: bookingId,
          row: existingIndex + 1
        });
      }
    }

    var requestedSlots = isOutdoorOnlyBooking
      ? []
      : getOccupiedSlotsForRow(indoorTimeRaw || timeSlot, packageName);

    var explicitRegularCap = Number(params.indoor_max_capacity) || 0;
    var effectiveRegularCap = (explicitRegularCap >= 1 && explicitRegularCap <= 10)
      ? Math.round(explicitRegularCap)
      : DEFAULT_MAX_CAPACITY_PER_SLOT;

    var explicitOutdoorCap = Number(params.outdoor_max_capacity) || 0;
    var effectiveOutdoorCap = (explicitOutdoorCap >= 1 && explicitOutdoorCap <= 10)
      ? Math.round(explicitOutdoorCap)
      : DEFAULT_OUTDOOR_MAX_CAPACITY;

    var availability = checkFreelanceSlotAvailability(
      existingData,
      existingAllNotes,
      bookingDate,
      requestedSlots,
      outdoorTime,
      outdoorDuration,
      effectiveRegularCap,
      effectiveOutdoorCap
    );

    if (!availability.available) {
      return jsonResponse({
        status: 'ERROR',
        code: 'SLOT_UNAVAILABLE',
        message: availability.message,
        occupiedSlots: availability.occupiedSlots
      });
    }

    invoiceNo = String(params.invoice_no || '').trim() || buildBackendInvoiceNo('INV-HMS', bookingDate, bookingId);

    var primaryTimeDisplay = isOutdoorOnlyBooking
      ? formatTimeRangeDisplay(outdoorTimeRaw || outdoorTime, outdoorDuration)
      : (indoorTimeRaw || indoorTime || timeSlot);
    var secondaryTimeDisplay = (!isOutdoorOnlyBooking && outdoorTime)
      ? formatTimeRangeDisplay(outdoorTimeRaw || outdoorTime, outdoorDuration)
      : '-';

    var internalBookingNote = '[BOOKING_ID:' + bookingId + ']' +
      ' [INVOICE_NO:' + invoiceNo + ']' +
      (isOutdoorOnlyBooking ? ' [SESSION_TYPE:outdoor_only]' : ' [SESSION_TYPE:regular]') +
      (outdoorTime ? ' [OUTDOOR_TIME:' + outdoorTime + ']' : '') +
      ' [OUTDOOR_DURATION:' + outdoorDuration + ']';

    // LANGKAH 1 (FAIL-SAFE): Simpan baris ke Spreadsheet di dalam ScriptLock
    var timestamp = new Date();
    sheet.appendRow([
      timestamp,                              // 1  (A). Timestamp Submit
      serviceCategory,                        // 2  (B). Kategori Layanan
      customerName,                           // 3  (C). Nama Klien
      instagram || '-',                       // 4  (D). Instagram
      "'" + bookingDate,                      // 5  (E). Tanggal Pemotretan (YYYY-MM-DD)
      primaryTimeDisplay || '-',              // 6  (F). Jam Sesi Utama
      secondaryTimeDisplay,                   // 7  (G). Jam Sesi 2 / Outdoor
      locationText || '-',                    // 8  (H). Lokasi Pemotretan / Venue
      formatPhoneForSheet(customerPhone),     // 9  (I). No. WhatsApp
      packageName,                            // 10 (J). Paket Fotografi
      publicationPermission || '-',           // 11 (K). Izin Publikasi
      addons,                                 // 12 (L). Add-Ons & Tambahan
      notes,                                  // 13 (M). Catatan Klien
      university || '-',                      // 14 (N). Universitas / Instansi
      total,                                  // 15 (O). Total Biaya (Rp)
      dp,                                     // 16 (P). DP Dibayar (Rp)
      paymentMethod,                          // 17 (Q). Metode Pembayaran
      proofUrl,                               // 18 (R). Link Bukti Pembayaran (Drive)
      status,                                 // 19 (S). Status
      invoiceNo,                              // 20 (T). No. Invoice
      kritikSaran || '-'                      // 21 (U). Kritik & Saran
    ]);

    lastRow = sheet.getLastRow();
    sheet.getRange(lastRow, COL_NOTES).setNote(internalBookingNote);

    try {
      sheet.getRange(lastRow, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
      sheet.getRange(lastRow, 5).setNumberFormat('@');
      sheet.getRange(lastRow, 9).setNumberFormat('@');
      sheet.getRange(lastRow, 15, 1, 2).setNumberFormat('#,##0');
      sheet.getRange(lastRow, 20).setNumberFormat('@');
    } catch (fmtErr) { }
  } finally {
    try {
      lock.releaseLock();
    } catch (e) { }
  }

  // LANGKAH 2 (DI LUAR LOCK): Upload foto bukti bayar ke Google Drive lalu update Kolom R (18)
  if (lastRow > 0 && params.image_base64 && typeof params.image_base64 === 'string' && params.image_base64.length > 50) {
    proofUrl = uploadProofImageToDrive(
      params.image_base64,
      customerName,
      timeSlot.replace(':', ''),
      String(params.image_name || 'bukti_bayar.jpg')
    );
    try {
      sheet.getRange(lastRow, COL_PROOF).setValue(proofUrl);
    } catch (updErr) { }
  }

  return jsonResponse({
    status: 'SUCCESS',
    message: 'Reservasi berhasil disimpan ke baris ' + lastRow + ' (' + BOOKING_SHEET_NAME + ')',
    sheet: BOOKING_SHEET_NAME,
    row: lastRow,
    proofUrl: proofUrl,
    bookingId: bookingId,
    invoiceNo: invoiceNo
  });
}

// =========================================================================
// 3. HANDLER: EXTRA BOOKING (Cetak Lab / Bingkai / Album)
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

  var extraSheet;
  var savedRow = 0;
  var extraBookingId = String(params.booking_id || '').trim();
  var extraInvoiceNo = '';

  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    extraSheet = ss.getSheetByName(EXTRA_SHEET_NAME);

    if (!extraSheet) {
      extraSheet = ss.insertSheet(EXTRA_SHEET_NAME);
      setupExtraBookingHeaders(extraSheet);
    } else {
      ensureExtraBookingHeaders(extraSheet);
    }

    // Cek idempotensi (anti duplikasi auto-retry)
    if (extraBookingId && extraSheet.getLastRow() > 1) {
      var existingExtraNotes = extraSheet.getRange(2, 13, extraSheet.getLastRow() - 1, 1).getNotes();
      for (var exI = 0; exI < existingExtraNotes.length; exI++) {
        if (String(existingExtraNotes[exI][0] || '').indexOf('[EXTRA_ID:' + extraBookingId + ']') !== -1) {
          return jsonResponse({
            status: 'SUCCESS',
            code: 'DUPLICATE',
            message: 'Pesanan cetak / extra sudah pernah diterima.',
            sheet: EXTRA_SHEET_NAME,
            row: exI + 2,
            bookingId: extraBookingId
          });
        }
      }
    }

    extraInvoiceNo = String(params.invoice_no || '').trim() || buildBackendInvoiceNo('INV-EXT', String(params.jadwal || ''), extraBookingId);

    var timestamp = new Date();
    extraSheet.appendRow([
      timestamp,
      String(params.jenisPesanan || 'EXTRA/CETAK').replace(/EXTRA\/MUA/gi, 'EXTRA/CETAK'),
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

  // Upload bukti pembayaran di luar ScriptLock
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
    message: 'Pesanan cetak / extra berhasil disimpan.',
    sheet: EXTRA_SHEET_NAME,
    row: savedRow,
    proofUrl: extraProofUrl,
    invoiceNo: extraInvoiceNo
  });
}

// =========================================================================
// 4. HANDLER: UPLOAD PROOF (Fase 2 Terpisah — Patch Kolom Bukti Bayar)
// =========================================================================
function handleUploadProof(params) {
  var bookingId = String(params.booking_id || '').trim();
  var targetType = String(params.target_type || 'book_slot').toLowerCase();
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
  var sheetName = targetType === 'extra_booking' ? EXTRA_SHEET_NAME : BOOKING_SHEET_NAME;
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    return jsonResponse({
      status: 'ERROR',
      code: 'SHEET_NOT_FOUND',
      message: 'Sheet ' + sheetName + ' tidak ditemukan.',
      proofUrl: proofUrl
    });
  }

  var noteCol = targetType === 'extra_booking' ? 13 : COL_NOTES;
  var proofCol = targetType === 'extra_booking' ? 12 : COL_PROOF;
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

// =========================================================================
// 5. VALIDASI KAPASITAS JADWAL FREELANCE (TANPA BACKDROP / STUDIO FISIK)
// =========================================================================
function checkFreelanceSlotAvailability(
  data,
  allNotes,
  bookingDate,
  requestedSlots,
  outdoorTime,
  outdoorDuration,
  maxRegularCapacity,
  maxOutdoorCapacity
) {
  var slotCounts = {};
  var outdoorSlotCounts = {};

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row || row.length < 15) continue;

    var rowDate = formatDate(row[4]); // Kolom E
    if (rowDate !== bookingDate) continue;

    var rowStatus = String(row[COL_STATUS - 1] || '').trim().toUpperCase(); // Kolom S
    if (!isActiveBookingStatus(rowStatus)) continue;

    var rowPrimaryTime = String(row[5] || '').trim();    // Kolom F
    var rowSecondaryTime = String(row[6] || '').trim();  // Kolom G
    var rowPackage = String(row[9] || '').trim();        // Kolom J
    var rowInternalNote = (allNotes && allNotes[i - 1] && allNotes[i - 1][0])
      ? String(allNotes[i - 1][0])
      : '';

    var isOutdoorOnlyRow = rowInternalNote.indexOf('[SESSION_TYPE:outdoor_only]') !== -1;
    var existingOutdoorTime = extractOutdoorTime(rowInternalNote) || extractOutdoorTime(rowSecondaryTime);
    var existingOutdoorDur = extractOutdoorDuration(rowInternalNote) || extractOutdoorDuration(rowSecondaryTime) || extractOutdoorDuration(rowPrimaryTime) || 60;

    if (existingOutdoorTime) {
      addOutdoorOccupancy(outdoorSlotCounts, existingOutdoorTime, existingOutdoorDur);
    }

    if (!isOutdoorOnlyRow) {
      var occupiedSlots = getOccupiedSlotsForRow(rowPrimaryTime, rowPackage);
      for (var sIdx = 0; sIdx < occupiedSlots.length; sIdx++) {
        var slot = occupiedSlots[sIdx];
        if (!slot) continue;
        slotCounts[slot] = (slotCounts[slot] || 0) + 1;
      }
    }
  }

  // Validasi kapasitas sesi reguler
  for (var j = 0; j < requestedSlots.length; j++) {
    var reqSlot = requestedSlots[j];
    if ((slotCounts[reqSlot] || 0) >= maxRegularCapacity) {
      return {
        available: false,
        message: 'Slot jam ' + reqSlot + ' WIB sudah penuh (maksimal ' + maxRegularCapacity + ' sesi). Silakan pilih jam lain.',
        occupiedSlots: requestedSlots
      };
    }
  }

  // Validasi kapasitas sesi outdoor / wedding / event
  if (outdoorTime) {
    if ((outdoorSlotCounts[outdoorTime] || 0) >= maxOutdoorCapacity) {
      return {
        available: false,
        message: 'Slot jadwal ' + outdoorTime + ' WIB sudah penuh untuk kapasitas ' + maxOutdoorCapacity + ' klien. Silakan pilih jam lain.',
        occupiedSlots: requestedSlots.concat([outdoorTime])
      };
    }
  }

  return {
    available: true,
    occupiedSlots: requestedSlots
  };
}

// =========================================================================
// 6. FUNGSI PENGUJIAN INSTAN (Jalankan langsung dari Editor Apps Script)
// =========================================================================
function testInsertBooking() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(BOOKING_SHEET_NAME) || ss.insertSheet(BOOKING_SHEET_NAME);
  ensureBookingSheetHeaders(sheet);

  var now = new Date();
  var todayYmd = formatDate(now);
  var invoiceNo = buildBackendInvoiceNo('INV-HMS', todayYmd, 'TEST1');

  sheet.appendRow([
    now,
    'Fotografi Freelance',
    'Uji Coba Booking Freelance',
    'hamasa.pict',
    "'" + todayYmd,
    '09:00 - 10:00 WIB',
    '-',
    'Universitas Brawijaya, Malang',
    formatPhoneForSheet('089524627688'),
    'Graduation Outdoor 60 Menit',
    'Ya',
    '-',
    'Uji coba skrip v6.0 Freelance',
    'Universitas Brawijaya',
    350000,
    175000,
    'DP 50% via Transfer BCA',
    'https://drive.google.com/',
    'PENDING',
    invoiceNo,
    'Pelayanan sangat ramah dan hasil memuaskan'
  ]);

  var r = sheet.getLastRow();
  sheet.getRange(r, COL_NOTES).setNote('[BOOKING_ID:test-' + now.getTime() + '] [INVOICE_NO:' + invoiceNo + '] [SESSION_TYPE:regular]');
  sheet.getRange(r, 1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
  sheet.getRange(r, 5).setNumberFormat('@');
  sheet.getRange(r, 9).setNumberFormat('@');
  sheet.getRange(r, 15, 1, 2).setNumberFormat('#,##0');
  sheet.getRange(r, 20).setNumberFormat('@');

  Logger.log('✅ Uji coba sukses! Baris baru masuk rapi ke "' + BOOKING_SHEET_NAME + '" (baris ' + r + ').');
}

// =========================================================================
// 7. HELPER HEADERS, DRIVE, VALIDASI & UTILITAS
// =========================================================================
function setupBookingSheetHeaders(sheet) {
  var headers = getBookingHeadersList();
  if (sheet.getMaxColumns() < headers.length) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
  }
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#EDE7DD');
  try {
    sheet.setFrozenRows(1);
  } catch (e) { }
}

function ensureBookingSheetHeaders(sheet) {
  var headers = getBookingHeadersList();
  if (sheet.getLastRow() === 0) {
    setupBookingSheetHeaders(sheet);
    return;
  }
  if (sheet.getMaxColumns() < headers.length) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
  }
  var existingHeaders = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  for (var colIdx = 0; colIdx < headers.length; colIdx++) {
    if (!String(existingHeaders[colIdx] || '').trim()) {
      sheet.getRange(1, colIdx + 1).setValue(headers[colIdx]).setFontWeight('bold').setBackground('#EDE7DD');
    }
  }
}

function getBookingHeadersList() {
  return [
    'Timestamp Submit',                 // 1  (A)
    'Kategori Layanan',                 // 2  (B)
    'Nama Klien',                       // 3  (C)
    'Instagram',                        // 4  (D)
    'Tanggal Pemotretan',               // 5  (E)
    'Jam Sesi Utama',                   // 6  (F)
    'Jam Sesi 2 / Outdoor',             // 7  (G)
    'Lokasi Pemotretan / Venue',        // 8  (H)
    'No. WhatsApp',                     // 9  (I)
    'Paket Fotografi',                  // 10 (J)
    'Izin Publikasi',                   // 11 (K)
    'Add-Ons & Tambahan',               // 12 (L)
    'Catatan Klien',                    // 13 (M)
    'Universitas / Instansi',           // 14 (N)
    'Total Biaya (Rp)',                 // 15 (O)
    'DP Dibayar (Rp)',                  // 16 (P)
    'Metode Pembayaran',                // 17 (Q)
    'Link Bukti Pembayaran (Drive)',    // 18 (R)
    'Status',                           // 19 (S)
    'No. Invoice',                      // 20 (T)
    'Kritik & Saran'                    // 21 (U)
  ];
}

function setupExtraBookingHeaders(sheet) {
  var headers = [
    'Timestamp Submit', 'Jenis Pesanan', 'Nama Lengkap', 'WhatsApp',
    'Instagram', 'Jadwal', 'Catatan / Alamat', 'Rincian Item', 'Total Biaya (Rp)',
    'Opsi Pembayaran', 'Metode Pembayaran', 'Link Bukti Bayar', 'Nama File Bukti', 'No. Invoice'
  ];
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#EDE7DD');
  try {
    sheet.setFrozenRows(1);
  } catch (e) { }
}

function ensureExtraBookingHeaders(sheet) {
  if (sheet.getLastRow() === 0) {
    setupExtraBookingHeaders(sheet);
    return;
  }
  var headers = [
    'Timestamp Submit', 'Jenis Pesanan', 'Nama Lengkap', 'WhatsApp',
    'Instagram', 'Jadwal', 'Catatan / Alamat', 'Rincian Item', 'Total Biaya (Rp)',
    'Opsi Pembayaran', 'Metode Pembayaran', 'Link Bukti Bayar', 'Nama File Bukti', 'No. Invoice'
  ];
  var existingHeaders = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  for (var colIdx = 0; colIdx < headers.length; colIdx++) {
    if (!String(existingHeaders[colIdx] || '').trim()) {
      sheet.getRange(1, colIdx + 1).setValue(headers[colIdx]).setFontWeight('bold').setBackground('#EDE7DD');
    }
  }
}

function resolveServiceCategory(params) {
  var rawLabel = String(params.studio_label || '').trim();
  var pkgLower = String(params.package || '').toLowerCase();
  var typeLower = String(params.studio_type || '').toLowerCase();

  if (typeLower === 'wedding' || rawLabel.toLowerCase().indexOf('wedding') !== -1 || pkgLower.indexOf('wedding') !== -1 || pkgLower.indexOf('akad') !== -1 || pkgLower.indexOf('resepsi') !== -1 || pkgLower.indexOf('prewed') !== -1) {
    return 'Wedding & Prewedding';
  }
  if (rawLabel.toLowerCase().indexOf('event') !== -1 || pkgLower.indexOf('event') !== -1 || pkgLower.indexOf('dokumentasi') !== -1 || pkgLower.indexOf('seminar') !== -1 || pkgLower.indexOf('travel') !== -1 || pkgLower.indexOf('company profile') !== -1) {
    return 'Event & Dokumentasi';
  }
  if (rawLabel && rawLabel.toLowerCase().indexOf('studio') === -1) {
    return rawLabel;
  }
  return 'Fotografi Freelance';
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

function isProxyAuthorized(params) {
  try {
    var expected = PropertiesService.getScriptProperties().getProperty('BOOKING_PROXY_SECRET');
    if (!expected) return true;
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
    var key = 'hamasa_rl_' + digits.slice(-12);
    var raw = cache.get(key);
    var ids = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(ids)) ids = [];
    var bid = String(bookingId || 'anon-' + new Date().getTime());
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
    cache.put(key, JSON.stringify(ids), 180);
    return { allowed: true };
  } catch (e) {
    return { allowed: true };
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

function isActiveBookingStatus(status) {
  var normalizedStatus = String(status || '').trim().toUpperCase();
  var confirmedStatuses = ['BOOKED', 'PENDING', 'CONFIRMED', 'LUNAS', 'DP', 'PAID', 'SUCCESS'];
  return arrayContains(confirmedStatuses, normalizedStatus);
}

function getDaysDiffYmd(targetYmd, baseYmd) {
  var tMatch = String(targetYmd || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  var bMatch = String(baseYmd || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!tMatch || !bMatch) return NaN;
  var tUtc = Date.UTC(Number(tMatch[1]), Number(tMatch[2]) - 1, Number(tMatch[3]));
  var bUtc = Date.UTC(Number(bMatch[1]), Number(bMatch[2]) - 1, Number(bMatch[3]));
  return Math.round((tUtc - bUtc) / 86400000);
}

function formatDate(val) {
  if (!val) return '';
  if (val instanceof Date) {
    try {
      return Utilities.formatDate(val, TIMEZONE, 'yyyy-MM-dd');
    } catch (e) {
      return val.getFullYear() + '-' + pad2(val.getMonth() + 1) + '-' + pad2(val.getDate());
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

function normalizeTime(val) {
  if (!val) return '';
  var str = String(val).trim();
  var match = str.match(/(\d{1,2})[:.](\d{2})/);
  if (match) {
    return pad2(match[1]) + ':' + match[2];
  }
  return str;
}

function timeToMinutes(time) {
  var normalized = normalizeTime(time);
  var parts = normalized.split(':');
  if (parts.length !== 2) return NaN;
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function addMinutesToSlot(slotStr, addMins) {
  var mins = timeToMinutes(slotStr);
  if (isNaN(mins)) return '';
  var delta = (typeof addMins === 'number' && !isNaN(addMins)) ? addMins : 30;
  var total = mins + delta;
  var hh = Math.floor(total / 60) % 24;
  var mm = total % 60;
  return pad2(hh) + ':' + pad2(mm);
}

function formatTimeRangeDisplay(rawTime, durationMinutes) {
  var str = String(rawTime || '').trim();
  if (!str || str === '-') return '-';
  if (str.indexOf('-') !== -1) return str;
  var start = normalizeTime(str);
  var end = addMinutesToSlot(start, Number(durationMinutes) || 60);
  return end ? (start + ' - ' + end + ' WIB') : start;
}

function extractOutdoorTime(text) {
  var str = String(text || '').trim();
  if (!str || str === '-') return '';
  var match = str.match(/\[OUTDOOR_TIME:(\d{2}:\d{2})\]/);
  if (!match) match = str.match(/(\d{1,2}[:.]\d{2})/);
  return match ? normalizeTime(match[1]) : '';
}

function extractOutdoorDuration(text) {
  var str = String(text || '');
  var match = str.match(/\[OUTDOOR_DURATION:(\d+)\]/);
  if (match) return Number(match[1]);

  var times = str.match(/\d{1,2}[:.]\d{2}/g);
  if (times && times.length >= 2) {
    var start = timeToMinutes(times[0]);
    var end = timeToMinutes(times[1]);
    if (!isNaN(start) && !isNaN(end) && end > start) return end - start;
  }
  return 0;
}

function addOutdoorOccupancy(slotCounts, startSlot, durationMinutes) {
  var startMinutes = timeToMinutes(startSlot);
  if (isNaN(startMinutes)) return;
  var endMinutes = startMinutes + (Number(durationMinutes) || 60);
  for (var i = 0; i < ALL_30M_SLOTS.length; i++) {
    var candidate = ALL_30M_SLOTS[i];
    var candidateMinutes = timeToMinutes(candidate);
    if (candidateMinutes >= startMinutes && candidateMinutes < endMinutes) {
      slotCounts[candidate] = (slotCounts[candidate] || 0) + 1;
    }
  }
}

function getOccupiedSlotsForRow(rowSlotRaw, rowPackageRaw) {
  var rawStr = String(rowSlotRaw || '').trim();
  if (!rawStr || rawStr === '-') return [];
  var slots = [];

  var matches = rawStr.match(/(\d{1,2})[:.](\d{2})/g);
  if (matches && matches.length > 0) {
    var startSlot = normalizeTime(matches[0]);
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(startSlot)) {
      var startMins = timeToMinutes(startSlot);
      var durationMins = 30;

      if (matches.length > 1) {
        var endMins = timeToMinutes(normalizeTime(matches[1]));
        if (!isNaN(startMins) && !isNaN(endMins) && endMins > startMins) {
          durationMins = endMins - startMins;
        }
      } else {
        var pkgLower = String(rowPackageRaw || '').toLowerCase();
        var isLongSession = (
          pkgLower.indexOf('60 menit') !== -1 ||
          pkgLower.indexOf('55 menit') !== -1 ||
          pkgLower.indexOf('50 menit') !== -1 ||
          pkgLower.indexOf('45 menit') !== -1 ||
          pkgLower.indexOf('40 menit') !== -1 ||
          pkgLower.indexOf('paket 2') !== -1 ||
          pkgLower.indexOf('paket 3') !== -1 ||
          pkgLower.indexOf('paket 4') !== -1 ||
          pkgLower.indexOf('supreme') !== -1 ||
          pkgLower.indexOf('infinity') !== -1 ||
          pkgLower.indexOf('ultimate') !== -1 ||
          pkgLower.indexOf('cumlaude') !== -1
        );
        if (isLongSession) durationMins = 60;
      }

      var slotSteps = Math.max(1, Math.min(24, Math.ceil(durationMins / 30)));
      for (var step = 0; step < slotSteps; step++) {
        var candidate = addMinutesToSlot(startSlot, step * 30);
        if (candidate && !arrayContains(slots, candidate)) {
          slots.push(candidate);
        }
      }
    }
  }

  return slots;
}

function buildBackendInvoiceNo(prefix, dateStr, seedId) {
  var pref = String(prefix || 'INV-HMS').trim() || 'INV-HMS';
  var compactDate = String(dateStr || '').replace(/[^0-9]/g, '').slice(0, 8);
  if (compactDate.length < 8) {
    var now = new Date();
    compactDate = '' + now.getFullYear() + pad2(now.getMonth() + 1) + pad2(now.getDate());
  }
  var cleanSeed = String(seedId || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  var suffix = cleanSeed.length >= 5 ? cleanSeed.slice(-5) : String(Date.now()).slice(-5);
  return pref + '-' + compactDate + '-' + suffix;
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
