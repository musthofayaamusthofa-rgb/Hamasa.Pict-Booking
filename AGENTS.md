# Alviero Studio Web Application — Agent Guidelines & Memory (AGENTS.md)

Dokumen ini berisi seluruh memori proyek, aturan desain, struktur data, dan instruksi permanen untuk AI Agent (Antigravity IDE / Pair Programmer) di perangkat mana pun saat membuka repositori ini.

---

## 📌 1. Project Overview & Tech Stack
- **Nama Proyek**: Alviero Studio & SelfStudio — Interactive Web Pricelist, Studio Selector & Strip Builder
- **Teknologi**: React 18, TypeScript, Tailwind CSS, Vite, Lucide React Icons, HTML5 Canvas API.
- **Port Dev Lokal**: `http://localhost:3000/`
- **Hosting / Deploy**: Vercel & GitHub Repository (`main` branch).
- **Alur Sinkronisasi**: Menggunakan script otomatis `.\scripts\sync.ps1`.

---

## ⚡ 2. Aturan Eksekusi Otonom (Autonomous Execution)
- **Izin Penuh**: Pengguna telah memberikan izin penuh kepada AI untuk menjalankan perintah terminal (`npm run build`, `npm run dev`, script PowerShell, `git commit`, `git pull`, & `git push`) secara mandiri tanpa perlu konfirmasi manual berulang.
- **Wajib Auto Commit, Pull & Push Setiap Perubahan**: Setiap kali pengguna meminta perubahan apa pun pada proyek ini, AI **wajib** langsung memvalidasi (`npm run build` untuk perubahan kode) lalu menjalankan sinkronisasi otomatis (`git add`, `git commit`, `git pull`, `git push` ke `https://github.com/musthofayaamusthofa-rgb/Hamasa.Pict-Booking.git` branch `main`) via `.\scripts\sync.ps1` di akhir setiap tugas tanpa menunggu diminta ulang.

---

## 🎨 3. Design Aesthetics & Luxury Guidelines
1. **Tema Warna Resmi (*Official 4-Color Luxury Palette*)**:
   - **Dusty Sage (Hijau Pastel Redup)**: `#A9BCA7` (Aksen tombol, border aktif, tag highlight, ikon; aksen pekat: `#6E856C`, `#5C725A`).
   - **Champagne (Krem Keemasan Halus)**: `#F2E9E4` (Latar belakang pill, border sekunder `#E8DDD6`, warm surface tints).
   - **Ivory (Putih Gading)**: `#FDFBF7` (Latar belakang body utama, kontainer kartu putih bersih `#FFFFFF`).
   - **Charcoal (Abu-abu Gelap untuk Teks/Kontras)**: `#3A3A3A` (Tipografi utama, heading, tombol aktif kontras, container gelap: `#2A2A2A`).
   - **Shadows**: Soft ambient elevation (`shadow-[0_4px_20px_-2px_rgba(0,0,0,0.05)]`).
2. **Standar Tipografi Resmi (*Official Typography System*)**:
   - **Kombinasi Tipografi Resmi**: Perpaduan elegan antara **Book Antiqua** (Serif Editorial Mewah) & **Century Gothic** (Sans-Serif Geometris Modern).
   - **Heading & Judul Editorial (`h1-h6`, `.font-serif`, `.font-heading`, `.font-editorial`)**: Menggunakan `Book Antiqua` (Regular 400 & Bold 700) dimuat secara lokal via `@font-face` di `/fonts/bookantiqua.ttf` dan `/fonts/bookantiqua_bold.ttf`. Memberikan sentuhan klasik, mewah, dan berkelas khas editorial majalah ternama.
   - **Body, Paragraf & UI Elements (`body`, `p`, `.font-sans`, `.font-body`, `.font-century`, form, tombol, navigasi, tabel, badges)**: Menggunakan `Century Gothic` (Regular 400 & Bold 700) dimuat secara lokal via `@font-face` di `/fonts/centurygothic.ttf` dan `/fonts/centurygothic_bold.ttf`. Memberikan keterbacaan yang sangat jernih, modern, dan seimbang.
3. **Standar Penamaan**:
   - **Wajib gunakan kata "Studio"** (bukan "Cabang"). Contoh: *Alviero Studio — Studio 1*, *Alviero Studio — Studio 2*.
   - **Logo Resmi**: Wajib menggunakan Logo Vektor Resmi (`/images/alviero-logo-official.png`), bukan ikon kotak kamera generic.

---

## 📍 4. Data Lokasi & WhatsApp Studio
| Studio | Nama Tampilan | Alamat Lengkap | Link Google Maps | Link Google Review | Nomor WhatsApp | Pilihan Background |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Studio 1** | Alviero Studio — Studio 1 (Junrejo) | Ruko Hijau, Jl. Ir. Soekarno No.2, Dadaprejo, Kec. Junrejo, Kota Batu, Jawa Timur 65233 | [https://maps.app.goo.gl/Jk52HH9ZxmBads9q6](https://maps.app.goo.gl/Jk52HH9ZxmBads9q6) | [Google Review Studio 1](https://www.google.com/maps/place/Alviero+Studio+Foto/@-7.8935471,112.5930502,17z/data=!4m18!1m9!3m8!1s0x2e788121b3705f25:0xed1add8fb06fdc8!2sAlviero+Studio+Foto!8m2!3d-7.8935471!4d112.5956251!9m1!1b1!16s%2Fg%2F11q9m93g86!3m7!1s0x2e788121b3705f25:0xed1add8fb06fdc8!8m2!3d-7.8935471!4d112.5956251!9m1!1b1!16s%2Fg%2F11q9m93g86?entry=ttu) | **087777538164** (`6287777538164`) | Hijau Pastel, Cream, Limbo, Putih Tengah, Putih Jendela |
| **Studio 2** | Alviero Studio — Studio 2 (Dinoyo) | Ruko Gajayana, Jl. Simpang Gajayana No.Kav.P, Dinoyo, Kec. Lowokwaru, Kota Malang, Jawa Timur 65144 | [https://maps.app.goo.gl/W4Jojd1B9TBZxWWP9](https://maps.app.goo.gl/W4Jojd1B9TBZxWWP9) | [Google Review Studio 2](https://www.google.com/maps/place/Alviero+Studio+Foto+2/@-7.9465117,112.6053447,17z/data=!3m1!4b1!4m6!3m5!1s0x2e78830048878fc5:0x90e97fc84d555935!8m2!3d-7.946517!4d112.6079196!16s%2Fg%2F11yqbx4j72?entry=ttu&g_ep=EgoyMDI2MDkyMy4wIKXMDSoASAFQAw%3D%3D) | **085168879214** (`6285168879214`) | **• Studio Foto:** 1. Hitam, 2. Putih, 3. Abu-abu, 4. Coklat Jendela, 5. Tematik Cream (Maks. 5 Orang)<br>**• SelfStudio:** 1. Abu-abu, 2. Biru, 3. Putih, 4. Tematik Cream (Maks. 5 Orang) |

> ⚠️ **Sistem Logika Pemesanan & Validasi Background (Booking Validation Rules):**
> - **A. Aturan Studio 2 (Kapasitas, Kuota Background & Bentrok Posisi):**
>   1. **Kapasitas**: Dalam 1 slot jam, Studio 2 dapat menerima **maksimal 3 klien sekaligus**.
>   2. **Kuota per Background (Single-Use per Slot)**: Setiap background (*Hitam, Putih, Abu-abu, Coklat Jendela, Tematik Cream*) hanya bisa dipilih **maksimal 1 kali** dalam 1 slot jam yang sama (1 background tidak bisa dipakai bersamaan oleh 2 klien berbeda).
>   3. **Aturan Khusus Bentrok Posisi (*Mutual Exclusion* Panggung Fisik)**:
>      - **Panggung Fisik Bersama (Coklat Jendela ⇄ Tematik Cream)**:
>        - Jika *Coklat* dipilih oleh klien mana pun di jam tersebut ➔ *Cream* otomatis **TIDAK TERSEDIA** (terkunci) untuk klien lain di jam tersebut (dan sebaliknya).
>        - Klien paket 2 background tidak dapat menggabungkan Coklat dan Cream dalam 1 sesi reservasi.
>      - **Panggung Mandiri (Putih, Abu-abu, Hitam)**:
>        - Background *Putih*, *Abu-abu*, dan *Hitam* masing-masing memiliki kuota 1x per slot jam.
>        - **Kombinasi 1 Klien**: 1 klien **DIPERBOLEHKAN** memilih kombinasi *Putih* dan *Abu-abu* sekaligus dalam formulir paket 2 background.
>        - Setelah klien memesan *Putih* dan *Abu-abu*, kuota kedua background tersebut terpakai sehingga klien lain di jam tersebut tidak dapat memilih keduanya.
>   4. **Skenario Validasi Studio 2**:
>      - Klien 1 pilih *Putih & Abu-abu* ➔ *Putih* & *Abu-abu* terkunci. Tersedia untuk Klien 2: *Hitam, Coklat, Cream*.
>      - Klien 2 pilih *Coklat* ➔ *Coklat* terkunci & *Cream* otomatis ikut terkunci.
>      - Klien 3 masuk ➔ Pilihan yang tersedia HANYA: ***Hitam***.
> - **B. Aturan Studio 1:** Background *Limbo* dan *Putih Tengah* berada di panggung yang sama dan tidak bisa dipilih bersamaan dalam 1 waktu / sesi oleh 1 klien.
> - **C. Aturan Khusus Ketersediaan Jam Self Studio (Studio 2):**
>   - Pada Studio 2, paket *"Self Studio"* memiliki syarat ketersediaan ruangan khusus karena menggunakan area panggung utama.
>   - Slot jam HANYA BISA AKTIF (Tersedia) untuk dipesan oleh paket Self Studio **JIKA DAN HANYA JIKA** 4 background: *Putih, Abu-abu, Cream, dan Coklat* **BELUM DIPILIH SAMA SEKALI** (jumlah pemakaian = 0) oleh klien lain di jam tersebut (`countPutih === 0 && countAbu === 0 && countCream === 0 && countCoklat === 0`).
>   - Jika ada klien lain yang sedang memakai background *"Hitam"* di jam tersebut, paket Self Studio **TETAP DIIZINKAN (Valid)**.
> - **D. Aturan Jarak Waktu Minimal Antar Sesi (Bundling Indoor & Outdoor):**
>   - Paket yang memiliki 2 sesi (seperti Paket Bundling Indoor + Outdoor) mewajibkan jarak waktu minimal **1 jam 30 menit (90 menit)** antar waktu mulai kedua sesi: `Math.abs(time2Minutes - time1Minutes) >= 90`.
>   - Urutan pemilihan bebas (klien boleh memilih Indoor terlebih dahulu maupun Outdoor terlebih dahulu).
>   - Jam kedua sesi tidak boleh sama / bentrok.
>   - Pada UI pemilihan sesi kedua, slot waktu yang selisihnya `< 90 menit` otomatis berstatus `disabled: true`, bercoret, dan berlabel badge `< 90m` / `< 90 Menit`.
>   - Sistem secara otomatis menyesuaikan slot pilihan kedua ke jam valid pertama jika jam sesi pertama diubah.


> ⏰ **Jam Operasional, Interval & Durasi Sesi Foto:**
> - Buka Setiap Hari: **08:00 - 21:00 WIB**
> - Interval Slot Dasar: **30 Menit per slot** (Total 26 slot mulai dari `08:00` s.d. `20:30`, kelipatan 30 menit: `08:00`, `08:30`, `09:00`, dst).
> - **Aturan Durasi Paket (60 Menit untuk 2 Background):**
>   - Paket 1 Background (Paket 1 / Standar): Durasi **30 Menit** (1 slot).
>   - Paket 2 Background ke atas (Paket 2, 3, 4 / 2 Background): Durasi otomatis **60 Menit** (mengalokasikan 2 slot waktu berturut-turut, contoh: `12:30 - 13:30 WIB`).
>   - Slot jam `20:30` pada paket 2 background ke atas (durasi 60 menit, selesai `21:30 WIB`) **dibuka / diizinkan** dan otomatis dikenakan **tambahan biaya overtime sebesar Rp 35.000** (melebihi jam operasional tutup studio 21.00 WIB).

---

## 🖼️ 5. Standar Menu Kategori & Thumbnail Foto Paket
Daftar kategori pada grid menu studio foto dan aset fotonya di `public/images/categories/`:

### A. Photo Studio Package (12 Kategori Utama):
1. **Graduation** 🎓 ➔ `graduation.jpg` *(Foto `DSCF0573.jpg`)*
2. **Grad Outdoor** 🌳 ➔ `grad-outdoor.jpg` *(Foto `XH2A6894.jpg`)*
3. **Group** 👥 ➔ `group.jpg` *(Foto `DSCF2569.jpg`)*
4. **Family** 👨‍👩‍👧‍👦 ➔ `family.jpg` *(Foto `DSCF4415 copy.jpg`)*
5. **Maternity** 🤰 ➔ `maternity.jpg` *(Foto `DSCF0022 10Rs.jpg`)*
6. **Personal** 👩‍💼 ➔ `personal.jpg` *(Foto `DSCF2857.jpg`, rotasi diputar 90° searah jarum jam agar tegak)*
7. **Couple** 💑 ➔ `couple.jpg` *(Foto `ALVR0641 copy.jpg`)*
8. **Birthday** 🎂 ➔ `birthday.jpg` *(Foto `DSCF9358 copy.jpg`)*
9. **Undangan** 💌 ➔ Icon Undangan
10. **Prewedding** 💍 ➔ `prewedding.jpg` *(Foto `ALVR9962.JPG`)*
11. **Pass photo** 🪪 ➔ Icon Pass Foto (Photo ID)
12. **Sewa Studio** 🏛️ ➔ `sewa-studio.jpg`

### B. Self Photo Package:
13. **SelfStudio** ✨ ➔ `selfphoto.jpg` *(Foto `DSCF9063.JPG`, rotasi diputar 90° & framing square fokus kepala/headroom)*

### C. Layanan Tambahan:
14. **Kebaya & Gaun** 👗 ➔ Icon Kebaya & Gaun
15. **Wedding** 💍 ➔ `wedding.jpg` *(Foto `DSCF7401 copy.jpg`)*
16. **Cetak Lab** 🖼️ ➔ Icon / Image Cetak Lab

> **Script Pemrosesan Foto**: Jalankan `.\scripts\process_logos.ps1` untuk memproses ulang foto dari folder master `Logo paket`.

---

## 🛠️ 6. Arsitektur Komponen Utama
- [`src/App.tsx`](src/App.tsx): Mengatur alur navigasi (`BranchSelectorLanding` ketika belum pilih studio, `PricelistViewer` setelah memilih studio).
- [`src/components/BranchSelectorModal.tsx`](src/components/BranchSelectorModal.tsx): Berisi Landing Page (`BranchSelectorLanding`) dengan bar pilihan studio mewah, hero banner carousel, dan Pop-Up Modal (`BranchSelectorModal`).
- [`src/components/PricelistViewer.tsx`](src/components/PricelistViewer.tsx): Komponen utama katalog harga, grid paket, filter kategori, switcher studio, dan preview detail paket.
- [`src/components/Header.tsx`](src/components/Header.tsx): Bilah navigasi atas dengan logo resmi Alviero Studio dan jam operasional.
- [`src/components/BookingCalculator.tsx`](src/components/BookingCalculator.tsx): Kalkulator simulasi booking, pembayaran QRIS Nasional resmi (`/images/qris-alviero.png`), fitur unduh QRIS, salin nominal, unggah wajib bukti transfer, dan invoice WhatsApp.
- [`src/components/PhotoStripCustomizer.tsx`](src/components/PhotoStripCustomizer.tsx): Fitur kustomisasi photo strip self studio.
- [`src/data/pricelistData.ts`](src/data/pricelistData.ts): Sumber data paket, cabang studio, backdrop, dan opsi add-on.
- [`scripts/google_apps_script.js`](scripts/google_apps_script.js): Kode Google Apps Script v2 untuk Google Spreadsheet (mendukung kapasitas 3 klien per slot jam & filter hanya status `BOOKED`).

---

## 💻 7. Perintah Rutin Operasional
```powershell
# 1. Menjalankan Dev Server Lokal
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH; & "C:\Program Files\nodejs\npm.cmd" run dev

# 2. Build Produksi
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH; & "C:\Program Files\nodejs\npm.cmd" run build

# 3. Sinkronisasi Otomatis ke GitHub
powershell -NoProfile -ExecutionPolicy Bypass -File ".\scripts\sync.ps1" -CommitMessage "<Pesan Komit Anda>"

# 4. Tarik Perubahan Terbaru dari GitHub
git pull origin main
```
