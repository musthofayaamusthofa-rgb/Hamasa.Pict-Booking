# Hamasa.Pict Web Application — Agent Guidelines & Memory (AGENTS.md)

Dokumen ini berisi seluruh memori proyek, aturan desain, arsitektur, dan instruksi permanen untuk AI Agent saat bekerja pada repositori **Hamasa.Pict — Freelance Photography Vendor Booking System**.

---

## 📌 1. Project Overview & Tech Stack
- **Nama Proyek**: Hamasa.Pict — Freelance Photography Vendor Pricelist, Portfolio & Booking System
- **Mode Bisnis**: **Single-Vendor Freelance Fotografer** (On-Location, Outdoor, Wedding, Prewedding, Event Dokumentasi, Portrait, & Cetak Lab) — **BUKAN** studio foto fisik (tanpa Cabang 1/2, tanpa Backdrop/Background Studio, tanpa Self Studio, tanpa Photo Strip, tanpa Sewa Studio, tanpa Pass Foto, tanpa MUA/Kebaya).
- **Teknologi**: React 19, TypeScript, Tailwind CSS v4, Vite, Lucide React, GSAP + ScrollTrigger, Motion (`motion/react`), Lenis Smooth Scroll, HTML5 Canvas API.
- **Port Dev Lokal**: `http://localhost:3000/`
- **Hosting / Deploy**: Vercel (`https://hamasapict-booking.vercel.app/`) & GitHub Repository (`https://github.com/musthofayaamusthofa-rgb/Hamasa.Pict-Booking.git`, branch `main`).
- **Alur Sinkronisasi**: Menggunakan script otomatis `.\scripts\sync.ps1`.

---

## ⚡ 2. Aturan Eksekusi Otonom (Autonomous Execution)
- **Izin Penuh**: Pengguna telah memberikan izin penuh kepada AI untuk menjalankan perintah terminal (`npm run build`, `npm run test:booking:production`, script PowerShell, `git commit`, `git pull`, & `git push`) secara mandiri tanpa konfirmasi manual berulang.
- **Wajib Auto Commit, Pull & Push Setiap Perubahan**: Setiap kali pengguna meminta perubahan pada proyek ini, AI **wajib** memvalidasi (`npm run build` / tes terkait) lalu menjalankan sinkronisasi otomatis via `.\scripts\sync.ps1` di akhir setiap tugas tanpa menunggu diminta ulang.
- **Mirror Wajib Sinkron**:
  - `src/data/studioConfig.json` ⇄ `public/data/studioConfig.json`
  - `scripts/admin-ui.html` ⇄ `public/adminsalto/index.html`

---

## 🎨 3. Design Aesthetics & Typography Guidelines
1. **Palet Warna Resmi (*Amore Editorial Palette*)**:
   - **Alabaster Ivory**: `#FBF9F5` (Latar belakang utama bersih & hangat).
   - **Warm Linen Sand**: `#EDE7DD` / `#EFEAE1` (Pita editorial bergantian, kontainer lembut, border `#DDD4C7` / `#E2DACE`).
   - **Soft Taupe**: `#8A7B6A` / `#B5A695` / `#DFD2C0` (Aksen editorial, eyebrow, detail halus).
   - **Matte Charcoal**: `#262422` / `#1C1A18` (Tipografi utama, Service Strip kontras tinggi, tombol CTA primer, footer gelap).
   - **Dusty Sage Accent**: `#465B45` / `#5C725A` (Status aktif, badge konfirmasi positif).
2. **Standar Tipografi Resmi**:
   - **Heading & Judul Editorial (`h1–h6`, `.font-serif`, `.font-heading`, `.font-editorial`)**: `Book Antiqua` (lokal via `/fonts/bookantiqua.ttf` & `/fonts/bookantiqua_bold.ttf`).
   - **Body & UI Elements (`body`, `p`, `.font-sans`, `.font-body`, `.font-century`)**: `Century Gothic` (lokal via `/fonts/centurygothic.ttf` & `/fonts/centurygothic_bold.ttf`).
3. **Standar Identitas & Logo**:
   - Gunakan **Logo Resmi Hamasa.Pict** (`/images/hamasa-logo-official.png`, `/images/hamasa-icon-192.png`, `/images/og-hamasa-logo.jpg`).
   - Jangan gunakan istilah "Cabang", "Studio 1", "Studio 2", "Junrejo", "Dinoyo", "Self Studio", atau "Background Studio" pada tampilan publik maupun Dashboard Admin.

---

## 📍 4. Kontak Resmi & Aturan Booking Freelance
| Vendor | Nama Tampilan | Nomor WhatsApp |
| :--- | :--- | :--- |
| **Hamasa.Pict (Single Vendor)** | Hamasa.Pict | **089524627688** (`6289524627688` / `0895-2462-7688`) |

- **Jam Layanan**: Buka setiap hari pukul **08:00 - 21:00 WIB** (interval slot 30 menit).
- **Lokasi Pemotretan**: Setiap pemesanan mendukung input **Lokasi / Alamat Pemotretan (On-Location / Outdoor)** tanpa pemilihan background fisik.
- **Aturan Sesi Outdoor / Wedding / Event**: Minimal pemesanan **H-2** (2 hari sebelum hari H).
- **Aturan QRIS**: Khusus pembayaran DP dengan batas maksimal **Rp 500.000** (validasi berlapis di Frontend, `api/book.js`, dan `scripts/google_apps_script.js`).
- **Format Nomor Invoice**: `INV-HMS-YYYYMMDD-XXXXX` (Booking Utama) dan `INV-EXT-YYYYMMDD-XXXXX` (Pesanan Cetak & Extra).

---

## 🛠️ 5. Arsitektur File Utama
- [`src/App.tsx`](src/App.tsx): Root navigasi (`BranchSelectorLanding`, `PricelistViewer`, `StudioInfoAndRules`, `BookingCalculator`).
- [`src/components/BranchSelectorModal.tsx`](src/components/BranchSelectorModal.tsx): Landing Page utama dengan Hero Slider GSAP, Matte Charcoal Service Strip, Portofolio, Highlights, Promo/Tim, Ulasan, Instagram Strip, & Footer.
- [`src/components/PricelistViewer.tsx`](src/components/PricelistViewer.tsx): Katalog paket freelance (44 paket template), Peralatan & Gear, dan Ketentuan Booking.
- [`src/components/BookingCalculator.tsx`](src/components/BookingCalculator.tsx): Formulir reservasi 3 langkah, input Lokasi Pemotretan, Add-Ons freelance, pembayaran, E-Invoice PNG, dan kirim WhatsApp.
- [`src/data/studioConfig.json`](src/data/studioConfig.json) & [`public/data/studioConfig.json`](public/data/studioConfig.json): Konfigurasi data paket, jadwal, promo, add-ons, galeri, dan pembayaran.
- [`scripts/admin-ui.html`](scripts/admin-ui.html) & [`public/adminsalto/index.html`](public/adminsalto/index.html): Dashboard Admin Hamasa.Pict (jangan ubah `_AUTH_SALT = 'alviero::2026::salt::v2'` agar hash login tetap valid).
- [`scripts/google_apps_script.js`](scripts/google_apps_script.js): Google Apps Script **v6.0 Freelance Photography Vendor Edition** (2 sheet: `Booking Hamasa.Pict` 21 kolom A–U & `Pesanan Cetak & Extra`, 2-fase `book_slot` + `upload_proof`).
- [`api/book.js`](api/book.js), [`api/config.js`](api/config.js), [`api/_auth.js`](api/_auth.js): Vercel Serverless Proxy dengan rate-limiting, micro-cache, validasi QRIS, dan GitHub Cloud Sync.

---

## 💻 6. Perintah Rutin Operasional
```powershell
# 1. Dev Server Lokal
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH; & "C:\Program Files\nodejs\npm.cmd" run dev

# 2. Build Produksi
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH; & "C:\Program Files\nodejs\npm.cmd" run build

# 3. Uji Logika Booking Produksi
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH; & "C:\Program Files\nodejs\npm.cmd" run test:booking:production

# 4. Sinkronisasi Otomatis ke GitHub
powershell -NoProfile -ExecutionPolicy Bypass -File ".\scripts\sync.ps1" -CommitMessage "<Pesan Komit Anda>"
```
