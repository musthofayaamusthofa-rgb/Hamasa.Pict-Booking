import fs from 'fs';
import vm from 'vm';
import {
  checkOutdoorSlotAvailability,
  checkTimeSlotAvailability,
  evaluateAlternatingBackdropAvailability,
  generateOutdoorTimeSlots,
  getPackageMaxBackdrops,
  getPackageIndoorSlotsCount,
  getCanonicalBackdropKeyForBranch,
  addDaysToYmd,
  isOutdoorLeadTimeValid
} from '../src/components/BookingCalculator';
import studioConfigData from '../src/data/studioConfig.json';
import { PACKAGES } from '../src/data/pricelistData';
import { getActivePackages, getPaymentConfig, getPromoBranchRestrictionLabel, getSlotEffectiveMaxCapacity, isPromoApplicableToBranch, parsePackageBackdropCount, validatePromoCodeForBooking } from '../src/utils/studioConfigManager';
import {
  resolveActiveSharedFloorRule,
  isRestrictedSharedFloorPackage,
  isAllowedBackdropForRestrictedPackage,
  evaluateGroup34ReverseSlotAvailability,
  evaluateBlockedByGroup34AtSlots
} from '../src/config/studioRulesConfig';
import {
  DEFAULT_ALVIERO_STATIC_QRIS,
  computeCrc16Ccitt,
  generateDynamicQrisPayload,
  validateQrisEligibility,
  extractQrisMerchantMeta
} from '../src/utils/dynamicQris';
import { validateServerQrisPaymentRules } from '../api/book.js';

const slots = ['10:00', '10:30', '11:00', '11:30'];
const outdoorSlots = generateOutdoorTimeSlots();

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`FAIL: ${message}`);
  }
  console.log(`PASS: ${message}`);
}

const packageOne = {
  id: 'paket-1',
  name: 'Paket 1',
  category: 'graduation-indoor',
  description: '1 background'
};

const packageTwo = {
  id: 'paket-2',
  name: 'Paket 2',
  category: 'graduation-indoor',
  description: '2 background'
};

const oneSlotResult = checkTimeSlotAvailability({
  allSlots: slots,
  selectedPackage: packageOne,
  selectedBranch: 'cabang-2',
  existingBookings: { '11:30': 3 },
  maxCapacityPerSlot: 3
});

assert(
  oneSlotResult.slots.find(slot => slot.slot === '11:00')?.isAvailable === true,
  'Paket 1 tetap tersedia jika slot berikutnya penuh'
);

const twoSlotResult = checkTimeSlotAvailability({
  allSlots: slots,
  selectedPackage: packageTwo,
  selectedBranch: 'cabang-2',
  existingBookings: { '11:30': 3 },
  maxCapacityPerSlot: 3
});

assert(
  twoSlotResult.slots.find(slot => slot.slot === '11:00')?.isAvailable === false,
  'Paket 2 ditolak jika slot lanjutan penuh'
);

const selfStudioResult = checkTimeSlotAvailability({
  allSlots: ['10:00', '10:30'],
  selectedPackage: 'selfstudio',
  selectedBranch: 'cabang-2',
  existingBookings: { '10:00': 1 },
  existingBackdrops: { '10:00': ['Hitam'] }
});

assert(
  selfStudioResult.slots.find(slot => slot.slot === '10:00')?.isAvailable === true,
  'Self Studio tetap tersedia ketika hanya background Hitam yang terpakai'
);

assert(outdoorSlots.length > 0 && outdoorSlots.includes('05:00') && outdoorSlots.includes('06:00'), 'Slot outdoor pagi mencakup 05:00 dan 06:00');
assert(outdoorSlots.includes('12:00') && outdoorSlots.includes('12:30') && outdoorSlots.includes('20:30'), 'Slot outdoor mengikuti konfigurasi interval 30 menit s.d. 20:30');
assert(outdoorSlots.every(s => /^\d{2}:\d{2}$/.test(s)), 'Seluruh slot outdoor memiliki format HH:MM yang valid');

assert(
  getPackageMaxBackdrops({
    id: 'grad-bundling-ultimate-1',
    name: 'Ultimate Scholar 1 (Graduation Bundling)',
    category: 'graduation-indoor',
    description: 'Paket bundling hemat'
  }) === 1,
  'Ultimate Scholar 1 hanya memakai 1 background'
);

assert(
  getPackageMaxBackdrops({
    id: 'grad-bundling-ultimate-2',
    name: 'Ultimate Scholar 2 (Graduation Bundling)',
    category: 'graduation-indoor',
    description: 'Paket bundling hemat'
  }) === 2,
  'Ultimate Scholar 2 tetap memakai 2 background'
);

assert(
  checkOutdoorSlotAvailability('06:00', { '06:00': 1 }).isAvailable === true,
  'Slot outdoor 06:00 masih menerima booking kedua ketika kapasitas 2 belum penuh'
);

assert(
  checkOutdoorSlotAvailability('06:00', { '06:00': 2 }).isAvailable === false,
  'Slot outdoor 06:00 menolak booking ketiga ketika kapasitas 2 sudah penuh'
);

assert(
  checkOutdoorSlotAvailability('06:00', { '06:00': 0 }).isAvailable === true,
  'Slot outdoor yang masih kosong tetap aktif untuk booking baru'
);

assert(
  checkOutdoorSlotAvailability('05:00', { '05:00': 2 }).isAvailable === false,
  'Slot outdoor 05:00 menolak booking ke-3 ketika kapasitas 2 sudah penuh'
);

assert(
  checkOutdoorSlotAvailability('05:00', { '05:00': 1 }).isAvailable === true,
  'Slot outdoor 05:00 masih tersedia untuk booking kedua'
);

assert(
  checkOutdoorSlotAvailability('12:00', { '12:00': 3 }).isAvailable === false,
  'Slot outdoor 12:00 menolak booking ketika kapasitas konfigurasi (3) sudah penuh'
);

assert(
  checkOutdoorSlotAvailability('12:00', { '12:00': 1 }, false, undefined, 1).isAvailable === false,
  'Slot outdoor 12:00 menolak booking ketika batas kapasitas eksplisit 1 sudah terisi'
);

// =========================================================================
// UJI PENJADWALAN BERGANTIAN (ROTASI 30m + 30m) PAKET 2 BACKGROUND STUDIO 2
// =========================================================================
const studio2ProBackdrops = [
  { id: 'c2-hitam', name: 'Hitam' },
  { id: 'c2-putih', name: 'Putih' },
  { id: 'c2-abu', name: 'Abu-abu' },
  { id: 'c2-coklat-jendela', name: 'Coklat Jendela' },
  { id: 'c2-tematik-cream', name: 'Tematik Cream' }
];

// Kasus 1 (Persis skenario lapangan): Klien 1 Paket 2 (16:00 - 17:00) pilih Putih & Coklat Jendela
const slotBackdropsK1 = {
  '16:00': ['Background 1: Putih & Background 2: Coklat Jendela'],
  '16:30': ['Background 1: Putih & Background 2: Coklat Jendela']
};

const k2PutihStep1 = evaluateAlternatingBackdropAvailability({
  branch: 'cabang-2',
  startSlot: '16:00',
  slotBackdrops: slotBackdropsK1,
  availableBackdrops: studio2ProBackdrops,
  maxBackdrops: 2,
  selectedBackdropIds: [],
  candidateBackdropId: 'c2-putih'
});
assert(
  k2PutihStep1.isAvailable === true && k2PutihStep1.isSharedRotation === true,
  'Klien 2 Paket 2 dapat memilih Putih secara bergantian dengan Klien 1 (Putih & Coklat Jendela)'
);

const k2CoklatStep2 = evaluateAlternatingBackdropAvailability({
  branch: 'cabang-2',
  startSlot: '16:00',
  slotBackdrops: slotBackdropsK1,
  availableBackdrops: studio2ProBackdrops,
  maxBackdrops: 2,
  selectedBackdropIds: ['c2-putih'],
  candidateBackdropId: 'c2-coklat-jendela'
});
assert(
  k2CoklatStep2.isAvailable === true && k2CoklatStep2.isSharedRotation === true,
  'Klien 2 Paket 2 dapat melengkapi pasangan Putih + Coklat Jendela secara bergantian di jam 16:00-17:00'
);

const k2CreamLocked = evaluateAlternatingBackdropAvailability({
  branch: 'cabang-2',
  startSlot: '16:00',
  slotBackdrops: slotBackdropsK1,
  availableBackdrops: studio2ProBackdrops,
  maxBackdrops: 2,
  selectedBackdropIds: [],
  candidateBackdropId: 'c2-tematik-cream'
});
assert(
  k2CreamLocked.isAvailable === false,
  'Tematik Cream tetap terkunci ketika Coklat Jendela aktif di jam 16:00-17:00 (panggung sama)'
);

// Kasus 2: Klien 1 & Klien 2 sudah memakai Putih & Coklat Jendela (2/2 penuh), Klien 3 masuk
const slotBackdropsK1K2 = {
  '16:00': [
    'Background 1: Putih & Background 2: Coklat Jendela',
    'Background 1: Coklat Jendela & Background 2: Putih'
  ],
  '16:30': [
    'Background 1: Putih & Background 2: Coklat Jendela',
    'Background 1: Coklat Jendela & Background 2: Putih'
  ]
};

assert(
  evaluateAlternatingBackdropAvailability({
    branch: 'cabang-2',
    startSlot: '16:00',
    slotBackdrops: slotBackdropsK1K2,
    availableBackdrops: studio2ProBackdrops,
    maxBackdrops: 2,
    selectedBackdropIds: [],
    candidateBackdropId: 'c2-putih'
  }).isAvailable === false,
  'Klien 3 ditolak memilih Putih ketika 2 klien sudah memakai Putih bergantian (2/2 penuh)'
);

assert(
  evaluateAlternatingBackdropAvailability({
    branch: 'cabang-2',
    startSlot: '16:00',
    slotBackdrops: slotBackdropsK1K2,
    availableBackdrops: studio2ProBackdrops,
    maxBackdrops: 2,
    selectedBackdropIds: [],
    candidateBackdropId: 'c2-coklat-jendela'
  }).isAvailable === false,
  'Klien 3 ditolak memilih Coklat Jendela ketika 2 klien sudah memakai Coklat bergantian (2/2 penuh)'
);

assert(
  evaluateAlternatingBackdropAvailability({
    branch: 'cabang-2',
    startSlot: '16:00',
    slotBackdrops: slotBackdropsK1K2,
    availableBackdrops: studio2ProBackdrops,
    maxBackdrops: 2,
    selectedBackdropIds: ['c2-hitam'],
    candidateBackdropId: 'c2-abu'
  }).isAvailable === true,
  'Klien 3 tetap dapat memilih Hitam & Abu-abu ketika Klien 1 & 2 memakai Putih & Coklat Jendela'
);

// Kasus 3: Rotasi siklis 3 klien (K1: Putih+Coklat, K2: Putih+Hitam, K3: Coklat+Hitam)
const slotBackdropsCyclic = {
  '16:00': [
    'Background 1: Putih & Background 2: Coklat Jendela',
    'Background 1: Putih & Background 2: Hitam'
  ],
  '16:30': [
    'Background 1: Putih & Background 2: Coklat Jendela',
    'Background 1: Putih & Background 2: Hitam'
  ]
};
assert(
  evaluateAlternatingBackdropAvailability({
    branch: 'cabang-2',
    startSlot: '16:00',
    slotBackdrops: slotBackdropsCyclic,
    availableBackdrops: studio2ProBackdrops,
    maxBackdrops: 2,
    selectedBackdropIds: ['c2-coklat-jendela'],
    candidateBackdropId: 'c2-hitam'
  }).isAvailable === true,
  'Rotasi siklis 3 klien (Putih+Coklat, Putih+Hitam, Coklat+Hitam) valid tanpa bentrok'
);

// Kasus 4: Paket 1 (30 menit) vs Paket 1 (30 menit) di background sama -> tetap ditolak
assert(
  evaluateAlternatingBackdropAvailability({
    branch: 'cabang-2',
    startSlot: '16:00',
    slotBackdrops: { '16:00': ['Putih'], '16:30': [] },
    availableBackdrops: studio2ProBackdrops,
    maxBackdrops: 1,
    selectedBackdropIds: [],
    candidateBackdropId: 'c2-putih'
  }).isAvailable === false,
  'Paket 1 (30 menit) ditolak jika klien Paket 1 lain sudah memakai Putih pada 16:00-16:30'
);

// Kasus 5: Validasi langsung Google Apps Script backend (v6.0 Freelance Edition / v5.x Studio Edition)
const gasSource = fs.readFileSync('scripts/google_apps_script.js', 'utf8');
const gasSandbox: any = {};
vm.runInNewContext(gasSource, gasSandbox);
const isGasFreelanceV6 = typeof gasSandbox.checkFreelanceSlotAvailability === 'function';

if (isGasFreelanceV6) {
  const v6Header = Array(20).fill('');
  const makeV6Row = (date: string, primaryTime: string, secondaryTime: string, pkgName: string, status = 'BOOKED') => {
    const r = Array(20).fill('');
    r[4] = date;        // Kolom E: Tanggal
    r[5] = primaryTime; // Kolom F: Jam Sesi
    r[6] = secondaryTime; // Kolom G: Jam Outdoor/Tambahan
    r[9] = pkgName;     // Kolom J: Paket
    r[18] = status;     // Kolom S: Status
    return r;
  };

  const v6Sheet = [
    v6Header,
    makeV6Row('2026-12-20', '09:00 - 10:00', '09:00 (60 Menit)', 'Wisuda Outdoor 60 Menit', 'BOOKED'),
    makeV6Row('2026-12-20', '09:00 - 10:00', '09:00 (60 Menit)', 'Group Outdoor (2 Wisudawan)', 'BOOKED'),
    makeV6Row('2026-12-20', '11:00 - 12:00', '11:00 (60 Menit)', 'Couple Session', 'CANCELLED')
  ];
  const v6Notes = [
    ['[SESSION_TYPE:outdoor_only] [OUTDOOR_TIME:09:00] [OUTDOOR_DURATION:60]'],
    ['[SESSION_TYPE:outdoor_only] [OUTDOOR_TIME:09:00] [OUTDOOR_DURATION:60]'],
    ['[SESSION_TYPE:outdoor_only] [OUTDOOR_TIME:11:00] [OUTDOOR_DURATION:60]']
  ];

  assert(
    gasSandbox.checkFreelanceSlotAvailability(v6Sheet, v6Notes, '2026-12-20', ['09:00', '09:30'], '09:00', 60, 3, 2).available === false,
    'Apps Script v6.0 menolak booking outdoor ke-3 pada jam 09:00 saat kapasitas outdoor 2 sudah penuh'
  );
  assert(
    gasSandbox.checkFreelanceSlotAvailability(v6Sheet, v6Notes, '2026-12-20', ['09:00', '09:30'], '09:00', 60, 3, 3).available === true,
    'Apps Script v6.0 mengizinkan booking outdoor ke-3 jika kapasitas outdoor dinamis diatur 3'
  );
  assert(
    gasSandbox.checkFreelanceSlotAvailability(v6Sheet, v6Notes, '2026-12-20', ['11:00', '11:30'], '11:00', 60, 1, 1).available === true,
    'Apps Script v6.0 mengabaikan baris berstatus CANCELLED saat menghitung kapasitas slot'
  );
  assert(
    gasSandbox.resolveServiceCategory({ studio_type: 'wedding', package: 'Akad & Resepsi' }) === 'Wedding & Prewedding' &&
    gasSandbox.resolveServiceCategory({ package: 'Event & Seminar' }) === 'Event & Dokumentasi' &&
    gasSandbox.resolveServiceCategory({ package: 'Wisuda Outdoor 60 Menit' }) === 'Fotografi Freelance',
    'Apps Script v6.0 mengklasifikasikan kategori layanan Wedding, Event, dan Fotografi Freelance secara akurat'
  );
} else {
  const gasK2Res = gasSandbox.validateRequestedBackdrops(
    { '16:00': ['Putih', 'Coklat Jendela'], '16:30': ['Putih', 'Coklat Jendela'] },
    ['16:00', '16:30'],
    'Background 1: Coklat Jendela & Background 2: Putih',
    'studio_foto',
    'Cabang 2',
    [{ slots: ['16:00', '16:30'], keys: ['putih', 'coklat'] }]
  );
  assert(
    gasK2Res && gasK2Res.available === true,
    'Apps Script v5.1 mengizinkan Klien 2 Paket 2 (Coklat Jendela & Putih) bergantian dengan Klien 1'
  );

  const gasK3Res = gasSandbox.validateRequestedBackdrops(
    {
      '16:00': ['Putih', 'Coklat Jendela', 'Coklat Jendela', 'Putih'],
      '16:30': ['Putih', 'Coklat Jendela', 'Coklat Jendela', 'Putih']
    },
    ['16:00', '16:30'],
    'Background 1: Putih & Background 2: Coklat Jendela',
    'studio_foto',
    'Cabang 2',
    [
      { slots: ['16:00', '16:30'], keys: ['putih', 'coklat'] },
      { slots: ['16:00', '16:30'], keys: ['coklat', 'putih'] }
    ]
  );
  assert(
    gasK3Res && gasK3Res.available === false,
    'Apps Script v5.1 menolak Klien 3 Paket 2 jika Putih & Coklat Jendela sudah dipakai 2 klien (2/2 penuh)'
  );

  const gasCreamRes = gasSandbox.validateRequestedBackdrops(
    { '16:00': ['Putih', 'Coklat Jendela'], '16:30': ['Putih', 'Coklat Jendela'] },
    ['16:00', '16:30'],
    'Background 1: Putih & Background 2: Tematik Cream',
    'studio_foto',
    'Cabang 2',
    [{ slots: ['16:00', '16:30'], keys: ['putih', 'coklat'] }]
  );
  assert(
    gasCreamRes && gasCreamRes.available === false,
    'Apps Script v5.1 tetap menolak Tematik Cream jika Coklat Jendela sedang aktif di slot yang sama'
  );
}

// Kasus 6: Pengaturan Dashboard (Matikan Rotasi / Eksklusif per Background / Matikan Paket 1 <-> Paket 2)
assert(
  evaluateAlternatingBackdropAvailability({
    branch: 'cabang-2',
    startSlot: '16:00',
    slotBackdrops: slotBackdropsK1,
    availableBackdrops: studio2ProBackdrops,
    maxBackdrops: 2,
    selectedBackdropIds: [],
    candidateBackdropId: 'c2-putih',
    rotationSettings: { enabled: false }
  }).isAvailable === false,
  'Dashboard Toggle OFF: Mode Strict 1 Klien/Jam mengunci Putih bagi Klien 2'
);

assert(
  evaluateAlternatingBackdropAvailability({
    branch: 'cabang-2',
    startSlot: '16:00',
    slotBackdrops: slotBackdropsK1,
    availableBackdrops: studio2ProBackdrops,
    maxBackdrops: 2,
    selectedBackdropIds: [],
    candidateBackdropId: 'c2-coklat-jendela',
    rotationSettings: { enabled: true, excludedBackdropIds: ['c2-coklat-jendela'] }
  }).isAvailable === false,
  'Dashboard Pengecualian Background: Coklat Jendela diatur Eksklusif 1 Klien -> terkunci bagi Klien 2'
);

assert(
  evaluateAlternatingBackdropAvailability({
    branch: 'cabang-2',
    startSlot: '16:00',
    slotBackdrops: slotBackdropsK1,
    availableBackdrops: studio2ProBackdrops,
    maxBackdrops: 1,
    selectedBackdropIds: [],
    candidateBackdropId: 'c2-putih',
    rotationSettings: { enabled: true, allowPaket1WithPaket2: false }
  }).isAvailable === false,
  'Dashboard Toggle Paket 1 <-> Paket 2 OFF: Paket 1 tidak boleh bergantian dengan Paket 2'
);

if (!isGasFreelanceV6) {
  const gasStrictRes = gasSandbox.validateRequestedBackdrops(
    { '16:00': ['Putih', 'Coklat Jendela'], '16:30': ['Putih', 'Coklat Jendela'] },
    ['16:00', '16:30'],
    'Background 1: Coklat Jendela & Background 2: Putih',
    'studio_foto',
    'Cabang 2',
    [{ slots: ['16:00', '16:30'], keys: ['putih', 'coklat'] }],
    { allowRotation: false, allowPaket1Rotation: false, excludedKeys: [] }
  );
  assert(
    gasStrictRes && gasStrictRes.available === false,
    'Apps Script menghormati Dashboard allow_rotation=false (menolak Klien 2 saat mode strict)'
  );

  const gasExcludedRes = gasSandbox.validateRequestedBackdrops(
    { '16:00': ['Putih', 'Coklat Jendela'], '16:30': ['Putih', 'Coklat Jendela'] },
    ['16:00', '16:30'],
    'Background 1: Coklat Jendela & Background 2: Putih',
    'studio_foto',
    'Cabang 2',
    [{ slots: ['16:00', '16:30'], keys: ['putih', 'coklat'] }],
    { allowRotation: true, allowPaket1Rotation: true, excludedKeys: ['coklat'] }
  );
  assert(
    gasExcludedRes && gasExcludedRes.available === false,
    'Apps Script menghormati Dashboard excludedKeys=[coklat] (menolak Klien 2 pada background eksklusif)'
  );
}

// Kasus 7 (Regresi Foto 2 jam 15:00): Nama Inggris Studio 2 (Black Noir, List White Panel, Misty Grey, Classic Brown Window, Cozy Cream Corner)
const studio2EnglishBackdrops = [
  { id: 'c2-hitam', name: 'Black Noir' },
  { id: 'c2-putih', name: 'List White Panel' },
  { id: 'c2-abu', name: 'Misty Grey' },
  { id: 'c2-coklat-jendela', name: 'Classic Brown Window' },
  { id: 'c2-tematik-cream', name: 'Cozy Cream Corner' }
];

const slot15English = {
  '15:00': [
    'Background 1: List White Panel & Background 2: Classic Brown Window',
    'Background 1: List White Panel & Background 2: Misty Grey'
  ],
  '15:30': [
    'Background 1: List White Panel & Background 2: Classic Brown Window',
    'Background 1: List White Panel & Background 2: Misty Grey'
  ]
};

assert(
  evaluateAlternatingBackdropAvailability({
    branch: 'cabang-2',
    startSlot: '15:00',
    slotBackdrops: slot15English,
    availableBackdrops: studio2EnglishBackdrops,
    maxBackdrops: 2,
    selectedBackdropIds: [],
    candidateBackdropId: 'c2-hitam'
  }).isAvailable === true,
  'Nama Inggris (15:00): Black Noir tetap TERSEDIA saat List White Panel + Classic Brown Window & Misty Grey terpakai'
);

assert(
  evaluateAlternatingBackdropAvailability({
    branch: 'cabang-2',
    startSlot: '15:00',
    slotBackdrops: slot15English,
    availableBackdrops: studio2EnglishBackdrops,
    maxBackdrops: 2,
    selectedBackdropIds: [],
    candidateBackdropId: 'c2-putih'
  }).isAvailable === false,
  'Nama Inggris (15:00): List White Panel terkunci 2/2 penuh untuk Klien 3'
);

// Kasus 8: Isolasi komponen terhubung (jika ada 2 booking manual/legacy Putih di 15:00, Black Noir & Misty Grey TIDAK ikut terkunci!)
const legacyDuplicatePutih = {
  '15:00': ['List White Panel', 'List White Panel'],
  '15:30': ['List White Panel', 'List White Panel']
};
assert(
  evaluateAlternatingBackdropAvailability({
    branch: 'cabang-2',
    startSlot: '15:00',
    slotBackdrops: legacyDuplicatePutih,
    availableBackdrops: studio2EnglishBackdrops,
    maxBackdrops: 2,
    selectedBackdropIds: ['c2-hitam'],
    candidateBackdropId: 'c2-abu'
  }).isAvailable === true,
  'Isolasi konflik legacy: duplikat manual List White Panel TIDAK mengunci Black Noir & Misty Grey'
);

if (!isGasFreelanceV6) {
  assert(
    gasSandbox.getCanonicalBackdropKey('Classic Brown Window', 'Cabang 2') === 'coklat' &&
    gasSandbox.getCanonicalBackdropKey('Misty Grey', 'Cabang 2') === 'abu' &&
    gasSandbox.getCanonicalBackdropKey('Black Noir', 'Cabang 2') === 'hitam' &&
    gasSandbox.getCanonicalBackdropKey('List White Panel', 'Cabang 2') === 'putih' &&
    gasSandbox.getCanonicalBackdropKey('Cozy Cream Corner', 'Cabang 2') === 'cream',
    'Apps Script mengenali seluruh 5 nama Inggris Studio 2 (Black Noir, List White Panel, Misty Grey, Classic Brown Window, Cozy Cream Corner)'
  );

  // Kasus 9 (Audit Zero-Lost-Booking v5.2): 5 paket 2-background, kapasitas outdoor dinamis, slot 05:00/custom, & upload_proof
  const previouslyRejectedPackages = [
    'Bundling Smart 2',
    'Prewed Bundling 2',
    'Sweet Luxe',
    'Family Group 2',
    'Sewa Studio Hourly 2'
  ];
  for (const pkgName of previouslyRejectedPackages) {
    assert(
      gasSandbox.getBackendMaxBackdrops(pkgName) === 2,
      `Apps Script v5.2 mengizinkan 2 background untuk paket "${pkgName}"`
    );
  }

  assert(
    gasSandbox.getBackendMaxBackdrops('Paket Custom Baru Dashboard', 2) === 2,
    'Apps Script v5.2 menghormati explicit max_backdrops=2 untuk paket custom baru dari Dashboard'
  );

  assert(
    gasSandbox.getOutdoorSlotCapacity('08:00', 3) === 3 && gasSandbox.getOutdoorSlotCapacity('08:00') === 2,
    'Apps Script v5.2 menghormati kapasitas slot outdoor dinamis dari Dashboard'
  );
}

assert(
  gasSandbox.ALL_30M_SLOTS.includes('05:00') &&
  gasSandbox.ALL_30M_SLOTS.includes('05:30') &&
  gasSandbox.getOccupiedSlotsForRow('05:00 - 06:00', 'Wisuda Outdoor 60 Menit').length === 2 &&
  gasSandbox.getOccupiedSlotsForRow('07:15 - 08:15', 'Paket 60 Menit').join(',') === '07:15,07:45',
  'Apps Script mendukung slot ekstra pagi 05:00, 05:30, dan jam custom Tanggal Tertentu'
);

assert(
  typeof gasSandbox.handleUploadProof === 'function',
  'Apps Script menyediakan endpoint upload_proof untuk arsitektur 2-fase anti-gagal'
);

// Kasus 10: Sistem Kode Promo Dinamis Berbasis Dashboard & Paket Spesifik
const mockPromoCfg = {
  studioPackages: [
    { id: 'grad-indoor-elegant-scholar', name: 'Elegant Scholar', category: 'grad-indoor' },
    { id: 'couple-eternal-love', name: 'Eternal Love', category: 'couple' },
    { id: 'self-special-narsis', name: 'Spesial Narsis', category: 'self-studio' }
  ],
  promos: [
    {
      id: 'promo-inactive-student',
      kind: 'promo',
      code: 'STUDENT10',
      active: false,
      discountType: 'percent',
      discountValue: 10,
      applicableScope: 'categories',
      applicableCategories: ['grad-indoor']
    },
    {
      id: 'team-alviero',
      kind: 'tim',
      code: 'TEAM',
      active: true
    },
    {
      id: 'promo-wisuda-exact',
      kind: 'promo',
      code: 'WISUDA20',
      active: true,
      discountType: 'percent',
      discountValue: 20,
      maxDiscountAmount: 50000,
      applicableScope: 'packages',
      applicablePackageIds: ['grad-indoor-elegant-scholar'],
      applicableBranches: 'all',
      validUntil: '2026-12-31'
    },
    {
      id: 'promo-self-dinoyo',
      kind: 'promo',
      code: 'SELFDINOYO',
      active: true,
      discountType: 'amount',
      discountValue: 15000,
      minTransaction: 70000,
      applicableScope: 'categories',
      applicableCategories: ['self-studio'],
      applicableBranches: 'cabang-2'
    }
  ]
};

assert(
  validatePromoCodeForBooking({
    cfg: mockPromoCfg,
    code: 'STUDENT10',
    packageId: 'grad-indoor-elegant-scholar',
    packageCategory: 'grad-indoor',
    branch: 'cabang-1',
    subtotal: 300000
  }).valid === false,
  'Promo non-aktif (STUDENT10 active:false) wajib ditolak'
);

assert(
  validatePromoCodeForBooking({
    cfg: mockPromoCfg,
    code: 'COUPLE15',
    packageId: 'couple-eternal-love',
    packageCategory: 'couple',
    branch: 'cabang-1',
    subtotal: 250000
  }).valid === false &&
  validatePromoCodeForBooking({
    cfg: mockPromoCfg,
    code: 'ALVIERO',
    packageId: 'couple-eternal-love',
    packageCategory: 'couple',
    branch: 'cabang-1',
    subtotal: 250000
  }).valid === false &&
  validatePromoCodeForBooking({
    cfg: mockPromoCfg,
    code: 'TEAM',
    packageId: 'couple-eternal-love',
    packageCategory: 'couple',
    branch: 'cabang-1',
    subtotal: 250000
  }).valid === false,
  'Kode promo hardcoded lama (COUPLE15, ALVIERO) & kartu Tim (TEAM) tidak bisa digunakan sebagai voucher'
);

const validExactPkgRes = validatePromoCodeForBooking({
  cfg: mockPromoCfg,
  code: 'wisuda20',
  packageId: 'grad-indoor-elegant-scholar',
  packageCategory: 'grad-indoor',
  branch: 'cabang-1',
  subtotal: 350000,
  todayDateStr: '2026-12-04'
});
assert(
  validExactPkgRes.valid === true && validExactPkgRes.discountAmountCalculated === 50000,
  'Promo paket spesifik (WISUDA20) berhasil pada paket target & menghormati batas maks diskon Rp 50.000'
);

const wrongPkgRes = validatePromoCodeForBooking({
  cfg: mockPromoCfg,
  code: 'WISUDA20',
  packageId: 'couple-eternal-love',
  packageCategory: 'couple',
  branch: 'cabang-1',
  subtotal: 350000,
  todayDateStr: '2026-12-04'
});
assert(
  wrongPkgRes.valid === false && Boolean(wrongPkgRes.error?.includes('Elegant Scholar')),
  'Promo paket spesifik (WISUDA20) ditolak saat dipakai pada paket lain (Couple) dengan pesan paket yang jelas'
);

const expiredRes = validatePromoCodeForBooking({
  cfg: mockPromoCfg,
  code: 'WISUDA20',
  packageId: 'grad-indoor-elegant-scholar',
  packageCategory: 'grad-indoor',
  branch: 'cabang-1',
  subtotal: 350000,
  todayDateStr: '2027-01-01'
});
assert(
  expiredRes.valid === false,
  'Promo melewati tanggal validUntil otomatis ditolak'
);

assert(
  validatePromoCodeForBooking({
    cfg: mockPromoCfg,
    code: 'SELFDINOYO',
    packageId: 'self-special-narsis',
    packageCategory: 'self-studio',
    branch: 'cabang-1',
    subtotal: 80000
  }).valid === false &&
  validatePromoCodeForBooking({
    cfg: mockPromoCfg,
    code: 'SELFDINOYO',
    packageId: 'self-special-narsis',
    packageCategory: 'self-studio',
    branch: 'cabang-2',
    subtotal: 55000
  }).valid === false &&
  validatePromoCodeForBooking({
    cfg: mockPromoCfg,
    code: 'SELFDINOYO',
    packageId: 'self-special-narsis',
    packageCategory: 'self-studio',
    branch: 'cabang-2',
    subtotal: 80000
  }).discountAmountCalculated === 15000,
  'Promo kategori Self Studio + khusus Studio 2 + minimal transaksi Rp 70.000 tervalidasi ketat'
);

// Kasus 11: Audit Paritas Menyeluruh Seluruh Paket (studioConfig.json <-> Frontend <-> Apps Script)
const allActiveFromConfig = getActivePackages(studioConfigData, PACKAGES);
const allCfgPkgs: any[] = (studioConfigData as any).studioPackages || [];
if (!isGasFreelanceV6) {
  let parityMismatches: string[] = [];
  for (const cp of allCfgPkgs) {
    const cat = String(cp.category || '').toLowerCase();
    if (cat === 'grad-outdoor' || cat === 'wedding' || cat === 'event-dokumentasi') continue;
    const expectedBg = parsePackageBackdropCount(cp);
    if (!expectedBg) continue;
    const activePkg = allActiveFromConfig.find(p => p.id === cp.id);
    const feBg = activePkg ? getPackageMaxBackdrops(activePkg) : -1;
    const gasBg = gasSandbox.getBackendMaxBackdrops(cp.name);
    if (feBg !== expectedBg || gasBg !== expectedBg) {
      parityMismatches.push(`${cp.id} (${cp.name}): expected=${expectedBg}, FE=${feBg}, GAS=${gasBg}`);
    }
  }
  assert(
    parityMismatches.length === 0,
    `Paritas maxBackdrops 100% cocok untuk seluruh paket indoor di studioConfig.json <-> Frontend <-> Apps Script (${parityMismatches.join('; ') || '0 mismatch'})`
  );
} else {
  const publicCfgText = fs.readFileSync('public/data/studioConfig.json', 'utf8');
  const srcCfgText = fs.readFileSync('src/data/studioConfig.json', 'utf8');
  assert(
    publicCfgText === srcCfgText,
    'Mirror src/data/studioConfig.json dan public/data/studioConfig.json 100% sinkron'
  );
  assert(
    !allCfgPkgs.some((p: any) => /harga template|dashboard admin/i.test(String(p.note || ''))),
    'Tidak ada catatan internal admin ("Harga template") tersisa pada studioPackages di studioConfig.json'
  );
}

const sigSquadPkg = allActiveFromConfig.find(p => p.id === 'group-signature-squad') || PACKAGES.find(p => p.id === 'group-signature-squad');
const royalPkg = allActiveFromConfig.find(p => p.id === 'group-royal-ensemble') || PACKAGES.find(p => p.id === 'group-royal-ensemble');
const imperialPkg = allActiveFromConfig.find(p => p.id === 'group-imperial-union') || PACKAGES.find(p => p.id === 'group-imperial-union');
const sweetLightPkg = allActiveFromConfig.find(p => p.id === 'birthday-sweet-light') || PACKAGES.find(p => p.id === 'birthday-sweet-light');
const bundling1Pkg = allActiveFromConfig.find(p => p.id === 'grad-bundling-ultimate-1') || PACKAGES.find(p => p.id === 'grad-bundling-ultimate-1');

if (sigSquadPkg && royalPkg && imperialPkg && sweetLightPkg && bundling1Pkg) {
  assert(
    getPackageMaxBackdrops(sigSquadPkg) === 1 &&
    getPackageMaxBackdrops(royalPkg) === 1 &&
    getPackageMaxBackdrops(imperialPkg) === 1 &&
    getPackageMaxBackdrops(sweetLightPkg) === 1 &&
    (isGasFreelanceV6 || (
      gasSandbox.getBackendMaxBackdrops('Signature Squad') === 1 &&
      gasSandbox.getBackendMaxBackdrops('Royal Ensemble') === 1 &&
      gasSandbox.getBackendMaxBackdrops('Imperial Union') === 1 &&
      gasSandbox.getBackendMaxBackdrops('Sweet Light') === 1
    )),
    'Signature Squad, Royal Ensemble, Imperial Union, dan Sweet Light konsisten 1 Background'
  );

  assert(
    getPackageIndoorSlotsCount(sigSquadPkg) === 2 &&
    getPackageIndoorSlotsCount(royalPkg) === 2 &&
    getPackageIndoorSlotsCount(imperialPkg) === 2 &&
    getPackageIndoorSlotsCount(sweetLightPkg) === 1 &&
    gasSandbox.getOccupiedSlotsForRow('10:00 - 11:00', 'Wisuda Outdoor 60 Menit').length === 2 &&
    gasSandbox.getOccupiedSlotsForRow('10:00 - 10:30', 'Wisuda Outdoor 30 Menit').length === 1 &&
    gasSandbox.getOccupiedSlotsForRow('10:00 - 11:30', 'Group Outdoor (3 Wisudawan)').length === 3,
    'Durasi slot akurat: 45-60m = 2 slot; 30m = 1 slot; 90m = 3 slot'
  );
}

assert(
  evaluateAlternatingBackdropAvailability({
    branch: 'cabang-1',
    startSlot: '10:00',
    slotBackdrops: { '10:00': [], '10:30': ['Classic White Window'] },
    availableBackdrops: [{ id: 'c1-putih-jendela', name: 'Classic White Window' }],
    maxBackdrops: 1,
    requiredSlotsCount: 2,
    selectedBackdropIds: [],
    candidateBackdropId: 'c1-putih-jendela'
  }).isAvailable === false,
  'Paket 1-BG durasi 45-55m (2 slot) menolak background yang sudah terpakai di sub-slot kedua (10:30)'
);

// Kasus 12: Paritas Kunci Kanonik Background Studio 1 (Frontend <-> Apps Script)
const studio1ParityCases: Array<[string, string]> = [
  ['Classic White Window', 'putih-jendela'],
  ['Black Noir', 'hitam'],
  ['Amber Wood', 'amber-wood'],
  ['List White Panel', 'white-panel'],
  ['Ivory Mediterania', 'ivory-mediterania'],
  ['Limbo', 'limbo']
];
for (const [bgName, expectedKey] of studio1ParityCases) {
  assert(
    getCanonicalBackdropKeyForBranch(bgName, 'cabang-1') === expectedKey &&
    (isGasFreelanceV6 || gasSandbox.getCanonicalBackdropKey(bgName, 'Cabang 1') === expectedKey),
    `Paritas kunci Studio 1 untuk "${bgName}" === "${expectedKey}"`
  );
}

// Kasus 13: Kolom No. Invoice di Spreadsheet (Apps Script)
assert(
  gasSandbox.buildBackendInvoiceNo('INV-HMS', '2026-12-06', 'abc12345') === 'INV-HMS-20261206-12345' &&
  gasSource.includes("'No. Invoice'"),
  'Apps Script mendukung kolom No. Invoice dengan format INV-HMS-YYYYMMDD-XXXXX'
);

// Kasus 14: Jadwal Khusus Tanggal Tertentu — Kapasitas Massal 1 Klien (08:00 - 21:00) & Validasi Server
const bulkDateSlotsOverride: Record<string, { maxCapacity: number }> = {};
for (let mins = 8 * 60; mins <= 21 * 60; mins += 30) {
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  bulkDateSlotsOverride[`${hh}:${mm}`] = { maxCapacity: 1 };
}
const mockBulkDateCapConfig = {
  ...(studioConfigData as any),
  dateScheduleOverrides: [
    {
      id: 'ov-tgl-14',
      date: '2026-12-14',
      branches: ['cabang-1', 'cabang-2'],
      mode: 'custom_slots',
      active: true,
      note: 'Batasi 1 klien per slot',
      closedSlots: [],
      openedSlots: [],
      slotOverrides: bulkDateSlotsOverride
    }
  ]
};
assert(
  getSlotEffectiveMaxCapacity('08:00', mockBulkDateCapConfig, 'cabang-1', '2026-12-14') === 1 &&
  getSlotEffectiveMaxCapacity('14:30', mockBulkDateCapConfig, 'cabang-2', '2026-12-14') === 1 &&
  getSlotEffectiveMaxCapacity('21:00', mockBulkDateCapConfig, 'cabang-1', '2026-12-14') === 1 &&
  getSlotEffectiveMaxCapacity('14:30', mockBulkDateCapConfig, 'cabang-1', '2026-12-15') === 3 &&
  getSlotEffectiveMaxCapacity('21:00', mockBulkDateCapConfig, 'cabang-1', '2026-12-15') === 2 &&
  gasSource.includes('params.indoor_max_capacity') &&
  (gasSource.includes('effectiveIndoorMaxCapacity') || gasSource.includes('explicitRegularCap')),
  'Jadwal Khusus Tanggal Tertentu (14 Des, 08:00-21:00) membatasi kapasitas ke 1 klien (tanggal lain tetap reguler 3/2) & Apps Script menerima indoor_max_capacity'
);

// Kasus 15: Pengaturan Biaya Layanan QRIS (%) Dinamis dari Dashboard
assert(
  getPaymentConfig({ paymentConfig: { qrisFeePercent: 0 } }).qrisFeePercent === 0 &&
  getPaymentConfig({ paymentConfig: { qrisFeePercent: 0.7 } }).qrisFeePercent === 0.7 &&
  getPaymentConfig({ paymentConfig: { qrisFeePercent: 1.5 } }).qrisFeePercent === 1.5 &&
  getPaymentConfig({ paymentConfig: { qris: { feePercent: 2.5 } } }).qrisFeePercent === 2.5 &&
  getPaymentConfig({ paymentConfig: {} }).qrisFeePercent === 1,
  'getPaymentConfig membaca biaya QRIS (%) dinamis (0%, 0.7%, 1.5%, fallback nested qris.feePercent & default 1%)'
);

// Kasus 16: Pembatasan Background & Room-Blocking Dinamis 2-Arah Studio 2 (Dinoyo)
const activeRuleS2 = resolveActiveSharedFloorRule(studioConfigData, 'cabang-2');
const ruleS1 = resolveActiveSharedFloorRule(studioConfigData, 'cabang-1');
const disabledRuleS2 = resolveActiveSharedFloorRule(
  { ...(studioConfigData as any), sharedFloorBlocking: { enableSharedFloorBlocking: false } },
  'cabang-2'
);

assert(activeRuleS2 !== null && activeRuleS2.enableSharedFloorBlocking === true, 'Studio 2 Shared Floor rule aktif secara default');
assert(ruleS1 === null, 'Studio 1 (cabang-1) tidak terpengaruh sama sekali oleh aturan Shared Floor Studio 2');
assert(disabledRuleS2 === null, 'Master flag enableSharedFloorBlocking=false mematikan aturan Studio 2 dengan bersih');

// 16a. Package-to-Background Mapping
const pkgGroup1 = { id: 'group-friendly-frame', name: 'Friendly Frame', subtitle: 'Group 1' };
const pkgGroup2 = { id: 'group-signature-squad', name: 'Signature Squad', subtitle: 'Group 2' };
const pkgGroup3 = { id: 'group-royal-ensemble', name: 'Royal Ensemble', subtitle: 'Group 3' };
const pkgGroup4 = { id: 'group-imperial-union', name: 'Imperial Union', subtitle: 'Group 4' };

assert(!isRestrictedSharedFloorPackage(activeRuleS2, pkgGroup1), 'Studio 2 Group Paket 1 (Friendly Frame) tetap bebas semua background');
assert(!isRestrictedSharedFloorPackage(activeRuleS2, pkgGroup2), 'Studio 2 Group Paket 2 (Signature Squad) tetap bebas semua background');
assert(isRestrictedSharedFloorPackage(activeRuleS2, pkgGroup3), 'Studio 2 Group Paket 3 (Royal Ensemble) terdeteksi restricted');
assert(isRestrictedSharedFloorPackage(activeRuleS2, pkgGroup4), 'Studio 2 Group Paket 4 (Imperial Union) terdeteksi restricted');

assert(isAllowedBackdropForRestrictedPackage(activeRuleS2, { id: 'c2-putih', name: 'List White Panel' }), 'Group Paket 3 & 4 mengizinkan List White Panel');
assert(!isAllowedBackdropForRestrictedPackage(activeRuleS2, { id: 'c2-hitam', name: 'Black Noir' }), 'Group Paket 3 & 4 menolak Black Noir');
assert(!isAllowedBackdropForRestrictedPackage(activeRuleS2, { id: 'c2-coklat-jendela', name: 'Classic Brown Window' }), 'Group Paket 3 & 4 menolak Classic Brown Window');
assert(!isAllowedBackdropForRestrictedPackage(activeRuleS2, { id: 'c2-tematik-cream', name: 'Cozy Cream Corner' }), 'Group Paket 3 & 4 menolak Cozy Cream Corner');
assert(!isAllowedBackdropForRestrictedPackage(activeRuleS2, { id: 'c2-abu', name: 'Misty Grey' }), 'Group Paket 3 & 4 menolak Misty Grey');

// 16b. Arah 1 (Jika sudah ada booking Group 3/4 di 14:00-15:00)
const group34Occupancy = { '14:00': 1, '14:30': 1 };
assert(
  evaluateBlockedByGroup34AtSlots({
    rule: activeRuleS2,
    occupiedSlots: ['14:00'],
    slotSharedFloorGroupBookings: group34Occupancy,
    isSelfStudio: false,
    candidateBackdrop: { id: 'c2-coklat-jendela', name: 'Classic Brown Window' }
  }).isAvailable === false,
  'Arah 1: Classic Brown Window terblokir saat Group 3/4 aktif'
);
assert(
  evaluateBlockedByGroup34AtSlots({
    rule: activeRuleS2,
    occupiedSlots: ['14:30'],
    slotSharedFloorGroupBookings: group34Occupancy,
    isSelfStudio: false,
    candidateBackdrop: { id: 'c2-tematik-cream', name: 'Cozy Cream Corner' }
  }).isAvailable === false,
  'Arah 1: Cozy Cream Corner terblokir di slot lanjutan (14:30) saat Group 3/4 aktif'
);
assert(
  evaluateBlockedByGroup34AtSlots({
    rule: activeRuleS2,
    occupiedSlots: ['14:00'],
    slotSharedFloorGroupBookings: group34Occupancy,
    isSelfStudio: false,
    candidateBackdrop: { id: 'c2-abu', name: 'Misty Grey' }
  }).isAvailable === false,
  'Arah 1: Misty Grey terblokir saat Group 3/4 aktif'
);
assert(
  evaluateBlockedByGroup34AtSlots({
    rule: activeRuleS2,
    occupiedSlots: ['14:00'],
    slotSharedFloorGroupBookings: group34Occupancy,
    isSelfStudio: true,
    candidateBackdrop: { id: 'c2-self-abu', name: 'Abu-abu Self' }
  }).isAvailable === false,
  'Arah 1: Semua kategori Self-Photo terblokir saat Group 3/4 aktif'
);
assert(
  evaluateBlockedByGroup34AtSlots({
    rule: activeRuleS2,
    occupiedSlots: ['14:00'],
    slotSharedFloorGroupBookings: group34Occupancy,
    isSelfStudio: false,
    candidateBackdrop: { id: 'c2-hitam', name: 'Black Noir' }
  }).isAvailable === true,
  'Arah 1 Pengecualian: Black Noir (non-Self) tetap TERBUKA saat Group 3/4 aktif'
);

// 16c. Arah 2 (Reverse Check: klien mau booking Group 3/4 di 14:00-15:00)
assert(
  evaluateGroup34ReverseSlotAvailability({
    rule: activeRuleS2,
    occupiedSlots: ['14:00', '14:30'],
    slotBackdrops: { '14:00': ['Black Noir'], '14:30': ['Black Noir'] },
    slotSelfStudioBookings: {}
  }).isAvailable === true,
  'Arah 2 Pengecualian: Group 3/4 tetap BISA dibooking jika yang terisi hanya Black Noir (non-Self)'
);
assert(
  evaluateGroup34ReverseSlotAvailability({
    rule: activeRuleS2,
    occupiedSlots: ['14:00', '14:30'],
    slotBackdrops: { '14:30': ['Classic Brown Window'] },
    slotSelfStudioBookings: {}
  }).isAvailable === false,
  'Arah 2: Group 3/4 terblokir jika slot kedua (14:30) ada Classic Brown Window'
);
assert(
  evaluateGroup34ReverseSlotAvailability({
    rule: activeRuleS2,
    occupiedSlots: ['14:00', '14:30'],
    slotBackdrops: { '14:00': ['Cozy Cream Corner'] },
    slotSelfStudioBookings: {}
  }).isAvailable === false,
  'Arah 2: Group 3/4 terblokir jika ada Cozy Cream Corner'
);
assert(
  evaluateGroup34ReverseSlotAvailability({
    rule: activeRuleS2,
    occupiedSlots: ['14:00', '14:30'],
    slotBackdrops: { '14:00': ['Misty Grey'] },
    slotSelfStudioBookings: {}
  }).isAvailable === false,
  'Arah 2: Group 3/4 terblokir jika ada Misty Grey'
);
assert(
  evaluateGroup34ReverseSlotAvailability({
    rule: activeRuleS2,
    occupiedSlots: ['14:00', '14:30'],
    slotBackdrops: {},
    slotSelfStudioBookings: { '14:00': 1 }
  }).isAvailable === false,
  'Arah 2: Group 3/4 terblokir jika ada Self-Photo'
);

// 16d. Backend Google Apps Script v5.4 Parity Check (getBookingAvailability)
const makeMockSheetRow = (opts: {
  studioLabel: string;
  date: string;
  timeRange: string;
  backdrop: string;
  pkg: string;
  status?: string;
}) => {
  const row = new Array(21).fill('');
  row[1] = opts.studioLabel;
  row[4] = opts.date;
  row[6] = opts.timeRange;
  row[7] = opts.backdrop;
  row[11] = opts.pkg;
  row[20] = opts.status || 'BOOKED';
  return row;
};

const headerRow = new Array(21).fill('H');
const sheetWithGroup3 = [
  headerRow,
  makeMockSheetRow({
    studioLabel: 'Studio Foto Profesional',
    date: '2026-12-20',
    timeRange: '14:00 - 15:00',
    backdrop: 'List White Panel',
    pkg: 'Royal Ensemble'
  })
];
const sheetWithBlackNoirOnly = [
  headerRow,
  makeMockSheetRow({
    studioLabel: 'Studio Foto Profesional',
    date: '2026-12-20',
    timeRange: '14:00 - 14:30',
    backdrop: 'Black Noir',
    pkg: 'Friendly Frame'
  })
];
const sheetWithMistyGrey = [
  headerRow,
  makeMockSheetRow({
    studioLabel: 'Studio Foto Profesional',
    date: '2026-12-20',
    timeRange: '14:30 - 15:00',
    backdrop: 'Misty Grey',
    pkg: 'Friendly Frame'
  })
];

if (!isGasFreelanceV6) {
  // Package-to-Background Mapping di Apps Script
  assert(
    gasSandbox.getBookingAvailability(
      [headerRow], [], 'Cabang 2', '2026-12-20', 'studio_foto', ['14:00', '14:30'],
      'Classic Brown Window', '', 0, 3, 'Royal Ensemble', { enableSharedFloorBlocking: true }
    ).available === false,
    'Apps Script v5.4 menolak Group 3 (Royal Ensemble) jika memilih Classic Brown Window di Studio 2'
  );
  assert(
    gasSandbox.getBookingAvailability(
      [headerRow], [], 'Cabang 1', '2026-12-20', 'studio_foto', ['14:00', '14:30'],
      'Amber Wood', '', 0, 3, 'Royal Ensemble', { enableSharedFloorBlocking: true }
    ).available === true,
    'Apps Script v5.4 tidak membatasi Group 3 (Royal Ensemble) di Studio 1 (Cabang 1)'
  );

  // Arah 1 di Apps Script
  assert(
    gasSandbox.getBookingAvailability(
      sheetWithGroup3, [[]], 'Cabang 2', '2026-12-20', 'studio_foto', ['14:00'],
      'Black Noir', '', 0, 3, 'Friendly Frame', { enableSharedFloorBlocking: true }
    ).available === true,
    'Apps Script v5.4 Arah 1: Black Noir (non-Self) TETAP TERBUKA saat Royal Ensemble aktif di Studio 2'
  );
  assert(
    gasSandbox.getBookingAvailability(
      sheetWithGroup3, [[]], 'Cabang 2', '2026-12-20', 'studio_foto', ['14:30'],
      'Classic Brown Window', '', 0, 3, 'Friendly Frame', { enableSharedFloorBlocking: true }
    ).available === false,
    'Apps Script v5.4 Arah 1: Classic Brown Window TERBLOKIR di 14:30 saat Royal Ensemble (14:00-15:00) aktif'
  );
  assert(
    gasSandbox.getBookingAvailability(
      sheetWithGroup3, [[]], 'Cabang 2', '2026-12-20', 'selfstudio', ['14:00'],
      'Abu-abu Self', '', 0, 3, 'Self Studio Paket 1', { enableSharedFloorBlocking: true }
    ).available === false,
    'Apps Script v5.4 Arah 1: Self-Photo TERBLOKIR saat Royal Ensemble aktif di Studio 2'
  );

  // Arah 2 di Apps Script
  assert(
    gasSandbox.getBookingAvailability(
      sheetWithBlackNoirOnly, [[]], 'Cabang 2', '2026-12-20', 'studio_foto', ['14:00', '14:30'],
      'List White Panel', '', 0, 3, 'Imperial Union', { enableSharedFloorBlocking: true }
    ).available === true,
    'Apps Script v5.4 Arah 2: Imperial Union (Group 4) TETAP BISA dibooking saat hanya Black Noir non-Self yang terisi'
  );
  assert(
    gasSandbox.getBookingAvailability(
      sheetWithMistyGrey, [[]], 'Cabang 2', '2026-12-20', 'studio_foto', ['14:00', '14:30'],
      'List White Panel', '', 0, 3, 'Imperial Union', { enableSharedFloorBlocking: true }
    ).available === false,
    'Apps Script v5.4 Arah 2: Imperial Union (Group 4) TERBLOKIR saat 14:30 ada Misty Grey'
  );

  // Toggle OFF di Apps Script
  assert(
    gasSandbox.getBookingAvailability(
      sheetWithMistyGrey, [[]], 'Cabang 2', '2026-12-20', 'studio_foto', ['14:00', '14:30'],
      'List White Panel', '', 0, 3, 'Imperial Union', { enableSharedFloorBlocking: false }
    ).available === true,
    'Apps Script v5.4 Toggle OFF (enableSharedFloorBlocking=false) mengembalikan perilaku normal tanpa error'
  );
}

// Kasus 17: Promo / Informasi Khusus Studio 1 atau Studio 2 (Visibilitas Kartu & Validasi Checkout)
const promoStudio1Only = {
  id: 'promo-st1',
  kind: 'promo',
  code: 'BATU15',
  title: 'Promo Khusus Studio 1',
  active: true,
  discountType: 'percent',
  discountValue: 15,
  applicableBranches: 'cabang-1',
  applicableScope: 'all'
};
const promoStudio2Only = {
  id: 'promo-st2',
  kind: 'promo',
  code: 'DINOYO20',
  title: 'Promo Khusus Studio 2',
  active: true,
  discountType: 'percent',
  discountValue: 20,
  applicableBranches: 'cabang-2',
  applicableScope: 'all'
};
const promoAllStudios = {
  id: 'promo-all',
  kind: 'berita',
  code: 'INFO',
  title: 'Info Umum',
  active: true,
  applicableBranches: 'all'
};
assert(
  isPromoApplicableToBranch(promoStudio1Only, 'cabang-1') === true &&
  isPromoApplicableToBranch(promoStudio1Only, 'cabang-2') === false &&
  isPromoApplicableToBranch(promoStudio2Only, 'cabang-2') === true &&
  isPromoApplicableToBranch(promoStudio2Only, 'cabang-1') === false &&
  isPromoApplicableToBranch(promoAllStudios, 'cabang-1') === true &&
  isPromoApplicableToBranch(promoAllStudios, 'cabang-2') === true &&
  getPromoBranchRestrictionLabel(promoStudio1Only) === 'Khusus Studio 1 (Junrejo)' &&
  getPromoBranchRestrictionLabel(promoStudio2Only) === 'Khusus Studio 2 (Dinoyo)' &&
  getPromoBranchRestrictionLabel(promoAllStudios) === null,
  'Filter visibilitas & badge promo per studio memisahkan Studio 1, Studio 2, dan Semua Studio dengan tepat'
);

const mockBranchPromoCfg = { promos: [promoStudio1Only, promoStudio2Only] };
assert(
  validatePromoCodeForBooking({
    cfg: mockBranchPromoCfg,
    code: 'BATU15',
    branch: 'cabang-1',
    packageId: 'paket-1',
    subtotal: 200000
  }).valid === true &&
  validatePromoCodeForBooking({
    cfg: mockBranchPromoCfg,
    code: 'BATU15',
    branch: 'cabang-2',
    packageId: 'paket-1',
    subtotal: 200000
  }).valid === false &&
  validatePromoCodeForBooking({
    cfg: mockBranchPromoCfg,
    code: 'DINOYO20',
    branch: 'cabang-2',
    packageId: 'paket-1',
    subtotal: 200000
  }).valid === true &&
  validatePromoCodeForBooking({
    cfg: mockBranchPromoCfg,
    code: 'DINOYO20',
    branch: 'cabang-1',
    packageId: 'paket-1',
    subtotal: 200000
  }).valid === false,
  'Validasi checkout promo menolak kode khusus Studio 1 di Studio 2 dan menolak kode khusus Studio 2 di Studio 1'
);

// Kasus 18: Promo Tanggal Khusus (mis. ANNIVSTUD2 khusus 14 Des 2026) — Validasi Booking Date & Basis Paket Saja
const mockAnnivPromoCfg = {
  promos: [
    {
      id: 'anniv-test',
      kind: 'promo',
      code: 'ANNIVSTUD2',
      title: 'One Year Anniversary Studio 2',
      active: true,
      discountType: 'percent',
      discountValue: 50,
      applicableBranches: 'cabang-2',
      applicableScope: 'all',
      validFrom: '2026-12-14',
      validUntil: '2026-12-14',
      dateValidationMode: 'booking_date'
    },
    {
      id: 'anniv-strict',
      kind: 'promo',
      code: 'ANNIVSTRICT',
      title: 'Strict Both Dates',
      active: true,
      discountType: 'percent',
      discountValue: 50,
      applicableBranches: 'cabang-2',
      applicableScope: 'all',
      validFrom: '2026-12-14',
      validUntil: '2026-12-14',
      dateValidationMode: 'both',
      discountApplyTarget: 'package_only'
    }
  ]
};

assert(
  // Booking lebih awal di tanggal 12 Des untuk sesi foto 14 Des -> VALID!
  validatePromoCodeForBooking({
    cfg: mockAnnivPromoCfg,
    code: 'ANNIVSTUD2',
    branch: 'cabang-2',
    packageId: 'paket-1',
    subtotal: 300000,
    todayDateStr: '2026-12-12',
    bookingDateStr: '2026-12-14'
  }).valid === true &&
  // Booking di tanggal 14 Des tapi memilih sesi foto 15 Des -> DITOLAK!
  validatePromoCodeForBooking({
    cfg: mockAnnivPromoCfg,
    code: 'ANNIVSTUD2',
    branch: 'cabang-2',
    packageId: 'paket-1',
    subtotal: 300000,
    todayDateStr: '2026-12-14',
    bookingDateStr: '2026-12-15'
  }).valid === false &&
  // Booking di tanggal 12 Des untuk sesi foto 13 Des -> DITOLAK!
  validatePromoCodeForBooking({
    cfg: mockAnnivPromoCfg,
    code: 'ANNIVSTUD2',
    branch: 'cabang-2',
    packageId: 'paket-1',
    subtotal: 300000,
    todayDateStr: '2026-12-12',
    bookingDateStr: '2026-12-13'
  }).valid === false &&
  // Setelah tanggal 14 Des lewat (hari ini 15 Des) -> DITOLAK!
  validatePromoCodeForBooking({
    cfg: mockAnnivPromoCfg,
    code: 'ANNIVSTUD2',
    branch: 'cabang-2',
    packageId: 'paket-1',
    subtotal: 300000,
    todayDateStr: '2026-12-15',
    bookingDateStr: '2026-12-14'
  }).valid === false &&
  // Mode ketat keduanya (both): booking tgl 12 untuk tgl 14 -> DITOLAK, tgl 14 untuk tgl 14 -> VALID
  validatePromoCodeForBooking({
    cfg: mockAnnivPromoCfg,
    code: 'ANNIVSTRICT',
    branch: 'cabang-2',
    packageId: 'paket-1',
    subtotal: 500000,
    packagePrice: 200000,
    todayDateStr: '2026-12-12',
    bookingDateStr: '2026-12-14'
  }).valid === false &&
  validatePromoCodeForBooking({
    cfg: mockAnnivPromoCfg,
    code: 'ANNIVSTRICT',
    branch: 'cabang-2',
    packageId: 'paket-1',
    subtotal: 500000,
    packagePrice: 200000,
    todayDateStr: '2026-12-14',
    bookingDateStr: '2026-12-14'
  }).discountAmountCalculated === 100000,
  'Validasi tanggal sesi promo (ANNIVSTUD2 khusus 14 Des), mode ketat keduanya, dan basis potongan khusus harga paket (package_only) berfungsi akurat'
);

// Kasus 17: Aturan Minimal H-2 (2 Hari Sebelum Hari H) untuk Jadwal Outdoor
assert(addDaysToYmd('2026-12-20', 2) === '2026-12-22', 'addDaysToYmd menghitung H+2 dengan akurat (2026-12-20 -> 2026-12-22)');
assert(addDaysToYmd('2026-12-30', 2) === '2027-01-01', 'addDaysToYmd menangani pergantian tahun dengan akurat');
assert(!isOutdoorLeadTimeValid('2026-12-20', '2026-12-20', 2), 'Outdoor H-0 (hari ini) ditolak (tidak bisa dadakan)');
assert(!isOutdoorLeadTimeValid('2026-12-21', '2026-12-20', 2), 'Outdoor H-1 (besok) ditolak (minimal H-2)');
assert(isOutdoorLeadTimeValid('2026-12-22', '2026-12-20', 2), 'Outdoor H-2 (lusa) DIIZINKAN');
assert(isOutdoorLeadTimeValid('2026-12-28', '2026-12-20', 2), 'Outdoor H+8 DIIZINKAN');
assert(
  gasSandbox.getDaysDiffYmd('2026-12-20', '2026-12-20') === 0 &&
  gasSandbox.getDaysDiffYmd('2026-12-21', '2026-12-20') === 1 &&
  gasSandbox.getDaysDiffYmd('2026-12-22', '2026-12-20') === 2 &&
  gasSource.includes('OUTDOOR_MIN_LEAD_TIME'),
  'Apps Script memvalidasi minimal H-2 untuk jadwal Outdoor secara akurat'
);

// Kasus 18: QRIS Dinamis Mandiri (EMVCo + CRC16) & Aturan Ketat Khusus DP <= Rp 500.000 (Frontend + Server api/book.js + Apps Script)
const staticWithoutCrc = DEFAULT_ALVIERO_STATIC_QRIS.slice(0, -4);
const staticExpectedCrc = DEFAULT_ALVIERO_STATIC_QRIS.slice(-4);
assert(
  computeCrc16Ccitt(staticWithoutCrc) === staticExpectedCrc,
  `CRC16-CCITT cocok 100% dengan QRIS statis resmi Alviero Studio (${staticExpectedCrc})`
);

const dynQris150k = generateDynamicQrisPayload(DEFAULT_ALVIERO_STATIC_QRIS, 150000);
assert(
  dynQris150k.includes('010212') &&
  dynQris150k.includes('5406150000') &&
  computeCrc16Ccitt(dynQris150k.slice(0, -4)) === dynQris150k.slice(-4),
  'generateDynamicQrisPayload menghasilkan QRIS Dinamis valid (Tag 01=12, Tag 54=150000, CRC16 valid)'
);

const qrisMeta = extractQrisMerchantMeta(dynQris150k);
assert(
  qrisMeta.merchantName === 'ALVIERO STUDIO 1' && qrisMeta.nmid === 'ID1026539313332',
  'QRIS Dinamis mempertahankan identitas merchant resmi (ALVIERO STUDIO 1 / NMID ID1026539313332)'
);

assert(validateQrisEligibility({ paymentOption: 'dp', amount: 150000, qrisEnabled: true }).allowed === true, 'Frontend QRIS mengizinkan DP Rp 150.000');
assert(validateQrisEligibility({ paymentOption: 'dp', amount: 500000, qrisEnabled: true }).allowed === true, 'Frontend QRIS mengizinkan DP tepat batas Rp 500.000');
assert(validateQrisEligibility({ paymentOption: 'dp', amount: 500001, qrisEnabled: true }).code === 'QRIS_LIMIT_EXCEEDED', 'Frontend QRIS menolak DP > Rp 500.000');
assert(validateQrisEligibility({ paymentOption: 'full', amount: 150000, qrisEnabled: true }).code === 'QRIS_DP_ONLY', 'Frontend QRIS menolak pembayaran Lunas (khusus DP)');

assert(
  validateServerQrisPaymentRules({ payment_option: 'dp', payment_method_code: 'qris', dp: 250000, paid_amount: 250000, paymentMethod: 'DP via QRIS Dinamis' }, 'book_slot').valid === true,
  'Server api/book.js mengizinkan book_slot QRIS DP Rp 250.000'
);
assert(
  validateServerQrisPaymentRules({ payment_option: 'dp', payment_method_code: 'qris', dp: 500000, paid_amount: 500000, paymentMethod: 'DP via QRIS Dinamis' }, 'book_slot').valid === true,
  'Server api/book.js mengizinkan book_slot QRIS DP Rp 500.000'
);
assert(
  validateServerQrisPaymentRules({ payment_option: 'dp', payment_method_code: 'qris', dp: 550000, paid_amount: 550000, paymentMethod: 'DP via QRIS Dinamis' }, 'book_slot').code === 'QRIS_LIMIT_EXCEEDED',
  'Server api/book.js menolak manipulasi request book_slot QRIS DP > Rp 500.000'
);
assert(
  validateServerQrisPaymentRules({ payment_option: 'full', payment_method_code: 'qris', dp: 150000, paid_amount: 300000, paymentMethod: 'FULL via QRIS Dinamis' }, 'book_slot').code === 'QRIS_DP_ONLY',
  'Server api/book.js menolak manipulasi request book_slot QRIS Lunas (FULL)'
);
assert(
  validateServerQrisPaymentRules({ payment_option: 'full', payment_method_code: 'bca', dp: 750000, paid_amount: 1500000, paymentMethod: 'FULL via Transfer BCA' }, 'book_slot').valid === true,
  'Server api/book.js tetap mengizinkan Transfer BCA Lunas Rp 1.500.000 tanpa batas'
);
assert(
  validateServerQrisPaymentRules({ payment_option: 'full', payment_method_code: 'qris', totalBiaya: 200000, paid_amount: 200000, opsiPembayaran: 'LUNAS', metodePembayaran: 'QRIS Dinamis' }, 'extra_booking').code === 'QRIS_DP_ONLY' &&
  validateServerQrisPaymentRules({ payment_option: 'dp', payment_method_code: 'qris', totalBiaya: 1200000, paid_amount: 600000, opsiPembayaran: 'DP 50%', metodePembayaran: 'QRIS Dinamis' }, 'extra_booking').code === 'QRIS_LIMIT_EXCEEDED',
  'Server api/book.js menegakkan aturan QRIS khusus DP <= 500K pada extra_booking'
);
assert(
  gasSandbox.validateBackendQrisRule({ payment_option: 'dp', payment_method_code: 'qris', dp: 450000, paid_amount: 450000 }, false).valid === true &&
  gasSandbox.validateBackendQrisRule({ payment_option: 'full', payment_method_code: 'qris', dp: 200000, paid_amount: 400000 }, false).code === 'QRIS_DP_ONLY' &&
  gasSandbox.validateBackendQrisRule({ payment_option: 'dp', payment_method_code: 'qris', dp: 500001, paid_amount: 500001 }, false).code === 'QRIS_LIMIT_EXCEEDED',
  'Apps Script menegakkan aturan server-side QRIS khusus DP <= Rp 500.000 (paritas penuh)'
);

// Kasus 20: Paritas Add-Ons Freelance (bebas item studio fisik lama) & mirror admin-ui.html
const cfgAddOns = Array.isArray((studioConfigData as any).addOns) ? (studioConfigData as any).addOns : [];
assert(
  cfgAddOns.length >= 25 &&
  cfgAddOns.every((a: any) => !['background', 'selfstudio', 'pass-foto'].includes(String(a.category || '').toLowerCase())) &&
  cfgAddOns.every((a: any) => !/background tambahan|kostum dino|bilik foto|sewa studio|ms 300|balon latex/i.test(`${a.name || ''} ${a.description || ''}`)),
  'Add-Ons Freelance bersih dari item studio fisik lama (background studio, self studio, sewa studio, pass foto, balon)'
);
assert(
  cfgAddOns.some((a: any) => a.id === 'freelance-extra-time-60m') &&
  cfgAddOns.some((a: any) => a.id === 'freelance-video-reels') &&
  cfgAddOns.some((a: any) => a.id === 'wedding-drone') &&
  cfgAddOns.some((a: any) => a.id === 'global-keep-drive-1m'),
  'Add-Ons inti Freelance (Durasi +1 Jam, Video Reels, Drone, Google Drive) tersedia lengkap'
);
assert(
  fs.readFileSync('public/adminsalto/index.html', 'utf8') ===
  fs.readFileSync('scripts/admin-ui.html', 'utf8'),
  'Mirror public/adminsalto/index.html dan scripts/admin-ui.html 100% sinkron'
);

console.log('Production booking logic tests passed.');
