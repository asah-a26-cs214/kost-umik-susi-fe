# Kost Umik Susi — Frontend Katalog Online (`kost-umik-susi-fe`)

Aplikasi web _mobile-first_ (Single Page Application) untuk **Katalog Online
Kamar Kost Umik Susi** di Surabaya (Area Kampus UPN Surabaya), dikembangkan oleh
**Tim Capstone A26-CS214** (Asah 2026).

- **URL Produksi:** https://kostumiksusi.live (Cloud Run:
  https://kost-umik-web-occyelso6q-et.a.run.app)
- **Backend API (Cloud Run):** https://kost-umik-api-occyelso6q-et.a.run.app

---

## Table of Contents

- [1. Project Overview](#1-project-overview)
  - [Hubungan Antar-Project (Cross-Project Relationship)](#hubungan-antar-project-cross-project-relationship)
- [2. Key Features](#2-key-features)
- [3. Technology Stack](#3-technology-stack)
- [4. System Architecture](#4-system-architecture)
- [5. Project Directory Structure](#5-project-directory-structure)
- [6. Module & Feature Mapping](#6-module--feature-mapping)
- [7. Application Workflow](#7-application-workflow)
- [8. API Integration](#8-api-integration)
- [9. Configuration & Environment](#9-configuration--environment)
- [10. Installation & Setup](#10-installation--setup)
- [11. Running & Testing](#11-running--testing)
- [12. Important Files & Entry Points](#12-important-files--entry-points)
- [13. Known Limitations & Technical Notes](#13-known-limitations--technical-notes)

---

## 1. Project Overview

- **Nama Paket:** `frontend` (pada [package.json](package.json), versi `0.0.0`,
  ESM)
- **Judul Aplikasi:** `Katalog Kamar — Kost Umik Susi`
  ([index.html](index.html))
- **Tujuan & Ruang Lingkup:** Menyediakan antarmuka publik **tampilan v5
  "Biru"** tanpa login untuk melihat kamar terverifikasi Kost Umik Susi secara
  _real-time_ (status, perkiraan tanggal tersedia `available_from`, harga
  bulanan, fasilitas, galeri foto, kamar **Paling banyak ditanyakan** 30 hari,
  halaman **Biaya & Aturan** + FAQ, lokasi peta, widget chat asisten v5,
  prediksi harga pasar, dan tautan WhatsApp), serta portal admin terproteksi
  (`/admin/login`, `/admin`, `/admin/kamar`, `/admin/ringkasan`,
  `/admin/indikator`, `/admin/lab-promosi`, `/admin/faq`, `/admin/perawatan`,
  `/admin/bagikan`, `/admin/poster`, `/admin/properti`, `/admin/prediksi-harga`)
  untuk pengelola.
- **Target Pengguna:**
  1. **Calon Penghuni (Publik / Mahasiswa sekitar UPN Surabaya):** Melihat
     kamar paling banyak ditanyakan, memfilter kamar (termasuk tautan cepat
     `?tersedia=1`), memeriksa tanggal perkiraan tersedia kamar terisi, membaca
     halaman Biaya & Aturan, melihat detail & galeri foto kamar, bertanya lewat
     widget chat asisten, memeriksa estimasi harga pasar, membagikan tautan/QR,
     serta menghubungi pengelola via WhatsApp.
  2. **Pengelola / Admin:** Masuk ke portal admin untuk memantau ringkasan &
     kelengkapan data kamar, mengelola data, status aktif, & foto kamar beserta
     `available_from` dan perkiraan harga pasar di form kamar, mengelola FAQ
     Biaya & Aturan, mencatat & memperbarui perawatan berbasis database,
     memantau ringkasan bulanan, indikator usaha 30 hari, perbandingan saluran
     promosi 2×28 hari, siklus hunian per kamar, topik chat belum terjawab, &
     unduh CSV, mencoba simulasi lab uji promosi A/B dan mode demo panel
     (`?demo=1`), menyiapkan draf promosi & poster A4 siap cetak, serta mengatur
     profil properti dan tanggal mulai data resmi (`official_data_from`).

### Hubungan Antar-Project (Cross-Project Relationship)

Project ini adalah bagian dari arsitektur **3-repo terpisah** milik Tim
A26-CS214:

| Project                                          | Peran                                                       | Hubungan dengan `kost-umik-susi-fe`                                                                                                                                                                            |
| ------------------------------------------------ | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`../kost-umik-be/`](../kost-umik-be/)           | Backend REST API (Express 5 + PostgreSQL Cloud SQL + GCS)   | **Sumber data & proxy utama** via `VITE_API_BASE_URL` (`/api/rooms`, `/api/rooms/popular`, `/api/rooms/:code`, `/api/faqs`, `/api/property`, `/api/events`, `/api/visits`, `/api/chat`, `/api/price-options`, `/api/predict-price`, `/api/auth/*`, `/api/admin/*`). |
| [`../kost-umik-susi-ai/`](../kost-umik-susi-ai/) | Layanan AI FastAPI (Chatbot RAG, Intent, Harga, Clustering) | **Terhubung melalui backend (`kost-umik-be`)**; FE memanggil `/api/chat`, `/api/price-options`, dan `/api/predict-price` tanpa mengakses API key/model langsung.                                              |

> [!IMPORTANT]
> **Aturan Urutan Migrasi Backend:** Bila fitur FE bergantung pada perubahan
> skema di `kost-umik-be`, seluruh berkas migrasi di `db/migrations` pada repo
> `kost-umik-be` (`001_group2_available_from_faq_profile.sql`,
> `002_group3_summary_and_tracking.sql`, `003_maintenance_logs.sql`) **wajib
> dijalankan ke database terlebih dahulu sebelum merge PR BE yang
> membutuhkannya** (dan sebelum PR FE yang memanggil endpoint baru tersebut
> digunakan di produksi).

> [!NOTE] Jika `VITE_API_BASE_URL` dikosongkan, `src/services/api.js` otomatis
> berjalan dalam **mode simulasi lokal** menggunakan data dummy
> ([src/data/rooms.dummy.json](src/data/rooms.dummy.json) dan
> [src/data/property.dummy.json](src/data/property.dummy.json)) dengan banner
> pemberitahuan mode pengembangan. Khusus seksi **Paling banyak ditanyakan**,
> peringkat tidak dibuat dari data simulasi.

---

## 2. Key Features

### Fitur Publik (Tanpa Login)

1. **Tampilan v5 "Biru", Animasi Gerak & Logo Resmi (PR #17, PR #19):**
   - Sistem desain v5 "Biru" di [src/index.css](src/index.css), header/footer
     publik ([src/components/PublicHeader.jsx](src/components/PublicHeader.jsx),
     [src/components/PublicFooter.jsx](src/components/PublicFooter.jsx)), serta
     animasi masuk seksi ([src/components/SectionEntries.jsx](src/components/SectionEntries.jsx))
     yang menghormati `prefers-reduced-motion`.
   - Logo resmi Kost Umik Susi ([src/components/ui/BrandLogo.jsx](src/components/ui/BrandLogo.jsx),
     `public/logo-kost-umik-susi.webp`/`.png`) tampil konsisten di header
     publik, footer, halaman masuk, dan panel admin.
2. **Katalog Kamar Publik, Pencarian Kalimat & Atribusi Sumber Kunjungan (PR #17, PR #22, PR #23):**
   - [src/pages/CatalogPage.jsx](src/pages/CatalogPage.jsx) dan
     [src/components/CatalogSearch.jsx](src/components/CatalogSearch.jsx)
     menyediakan pencarian kamar dengan kalimat (aturan regex deterministik
     murni di [src/utils/catalogSearch.js](src/utils/catalogSearch.js) tanpa ML
     dan tanpa mengirim teks pencarian ke server/URL) yang terhubung ke saringan
     katalog (pendingin AC/Non-AC, rumah depan/belakang, kamar mandi dalam/luar
     eksplisit, batas harga `<` / `<=`, dan ketersediaan `?tersedia=1`), lengkap
     dengan permintaan klarifikasi untuk kalimat ambigu/di luar topik tanpa
     mengubah saringan sebelumnya.
   - Mencatat atribusi sumber kunjungan anonim (`?dari=poster|bagikan|tautan`,
     disimpan per sesi via [src/utils/trafficAttribution.js](src/utils/trafficAttribution.js))
     ke `POST /api/visits` dan meneruskannya ke `POST /api/events` tanpa data
     pribadi.
3. **Seksi "Paling banyak ditanyakan" 30 Hari (PR #18):**
   - [src/components/PopularRoomsSection.jsx](src/components/PopularRoomsSection.jsx)
     memanggil `GET /api/rooms/popular` yang dihitung dari klik tombol WhatsApp
     nyata selama **30 hari terakhir (WIB)** (non-demo, maks 3 kamar, peringkat
     seri transparan, dan status kosong yang jujur bila belum ada klik).
4. **Kartu, Detail Kamar & Perkiraan Tanggal Tersedia (PR #17, PR #18):**
   - [src/components/RoomCard.jsx](src/components/RoomCard.jsx) dan
     [src/pages/RoomDetailPage.jsx](src/pages/RoomDetailPage.jsx) menampilkan
     galeri foto ([src/components/RoomGallery.jsx](src/components/RoomGallery.jsx)),
     label **perkiraan tersedia** (`available_from`) untuk kamar terisi yang
     memiliki tanggal valid, daftar kamar serupa, Share QR, dan pelacakan
     `room_view`.
5. **Halaman Biaya & Aturan (`/biaya-dan-aturan`, PR #18):**
   - [src/pages/FaqPage.jsx](src/pages/FaqPage.jsx) menampilkan ringkasan profil
     kost (jenis kost, listrik, fasilitas bersama) dan daftar FAQ terverifikasi
     dari `GET /api/faqs` yang dikelompokkan dalam 15 topik baku.
6. **Widget Chat Asisten v5 (PR #17):**
   - [src/components/ChatbotWidget.jsx](src/components/ChatbotWidget.jsx)
     terhubung ke `POST /api/chat` dengan pil saran cepat lokal, riwayat
     percakapan `sessionStorage` ([src/utils/chatStorage.js](src/utils/chatStorage.js)),
     kartu rekomendasi kamar cocok (`matched_rooms`), dan tombol fallback
     WhatsApp.
7. **CTA WhatsApp, Bagikan QR, Lokasi & Prediksi Harga:**
   - [src/components/WhatsAppButton.jsx](src/components/WhatsAppButton.jsx)
     (`wa_click` + sumber atribusi),
     [src/components/ShareQRModal.jsx](src/components/ShareQRModal.jsx),
     [src/components/InlineShareSection.jsx](src/components/InlineShareSection.jsx),
     [src/components/LocationSection.jsx](src/components/LocationSection.jsx),
     [src/pages/PricePredictionPage.jsx](src/pages/PricePredictionPage.jsx)
     (`/prediksi-harga`), serta halaman 404
     ([src/pages/NotFoundPage.jsx](src/pages/NotFoundPage.jsx)).

### Fitur Admin (Terproteksi Cookie Sesi `/admin/*`)

8. **Login, Guard Sesi, Navigasi Panel v5 & Mode Demo (`?demo=1`, PR #17, PR #19–#23, PR #27–#28):**
   - [src/pages/LoginPage.jsx](src/pages/LoginPage.jsx) dan
     [src/components/AdminLayout.jsx](src/components/AdminLayout.jsx) dengan
     sidebar desktop (12 menu), navigasi bawah mobile + drawer "Lainnya",
     autentikasi cookie `httpOnly`, dan penanganan otomatis sesi kedaluwarsa
     (`401`).
   - **Mode demo panel (`?demo=1`, PR #28):** Beranda (`/admin`), Ringkasan
     (`/admin/ringkasan`), Indikator (`/admin/indikator`), dan Riwayat Chatbot
     (`/admin/chatbot`) mendukung mode
     simulasi berlabel jelas (`SIMULASI — bukan data usaha Kost Umik Susi`)
     melalui [src/utils/panelDemo.js](src/utils/panelDemo.js) dan
     [src/components/panel/DemoBanner.jsx](src/components/panel/DemoBanner.jsx)
     tanpa membaca atau menulis ke database.
9. **Beranda Pengelola & Kelengkapan Data Kamar (`/admin`, PR #18, PR #30–#31):**
   - [src/pages/DashboardPage.jsx](src/pages/DashboardPage.jsx) menampilkan
     ringkasan jumlah kamar, daftar kamar belum terkonfirmasi, **pengingat
     kamar dengan tanggal tersedia lewat**, total klik WA 30 hari, jumlah draf
     FAQ, ringkasan perawatan terbuka dari database, serta **kartu kelengkapan
     data kamar** (`incomplete_rooms`: tanpa foto, ukuran, fasilitas, atau
     status lama) dari `GET /api/admin/summary`.
10. **Kelola Kamar, Aktif/Nonaktif, Perkiraan Harga Pasar & Toast Urungkan (`/admin/kamar`, PR #18, PR #25, PR #31):**
    - [src/pages/AdminRoomsPage.jsx](src/pages/AdminRoomsPage.jsx),
      [src/components/RoomFormModal.jsx](src/components/RoomFormModal.jsx),
      [src/components/RoomPhotoManager.jsx](src/components/RoomPhotoManager.jsx),
      dan [src/components/panel/StatusToast.jsx](src/components/panel/StatusToast.jsx):
      CRUD kamar, ubah status cepat beserta `available_from` dilengkapi toast
      **Urungkan**, **aktif/nonaktif kamar** (`PATCH /api/admin/rooms/:id/active`)
      tanpa menghapus data kamar, kompresi gambar klien
      ([src/utils/imageCompress.js](src/utils/imageCompress.js)), dan manajemen
      sampul/urutan foto.
    - **Perkiraan harga pasar di form kamar (khusus panel admin, PR #25):**
      [src/components/RoomPriceEstimatePanel.jsx](src/components/RoomPriceEstimatePanel.jsx)
      dan [src/utils/roomPriceEstimate.js](src/utils/roomPriceEstimate.js)
      memetakan atribut kamar & profil kost ke model harga Andi lewat
      `GET /api/price-options` dan `POST /api/predict-price` dengan label jelas
      *"perkiraan, bukan harga resmi"*, perbandingan terhadap harga yang diisi
      pengelola, keterangan jujur bila atribut wajib belum lengkap (tanpa
      mengarang nilai), dan form tetap bisa disimpan walau layanan AI gagal atau
      lambat.
11. **Ringkasan Bulanan Pemilik (`/admin/ringkasan`, PR #20, PR #28–#30):**
    - [src/pages/AdminSummaryPage.jsx](src/pages/AdminSummaryPage.jsx) memanggil
      `GET /api/admin/owner-summary?bulan=YYYY-MM` (atau fixture `?demo=1`)
      untuk menampilkan ringkasan bulanan siap cetak: kamar, perpindahan status,
      kamar kosong terlama, trafik & klik WA per sumber, chatbot termasuk
      **topik chat belum terjawab**, ringkasan **catatan perawatan bulanan**
      dari database, saran bulanan, dan status masa uji coba vs. data resmi.
12. **Indikator Usaha 30 Hari, Perbandingan Saluran, Siklus Hunian & Ekspor CSV (`/admin/indikator`, PR #23, PR #26, PR #28–#29):**
    - [src/pages/AdminIndicatorsPage.jsx](src/pages/AdminIndicatorsPage.jsx)
      memanggil `GET /api/admin/indicators` (filter rumah, AC, dan periode)
      untuk tren keterisian, trafik & chatbot 30 hari beserta **topik chat belum
      terjawab**, serta menyediakan tombol unduh CSV UTF-8
      (`GET /api/admin/indicators/export`) tanpa data pribadi.
    - **Perbandingan saluran promosi 2×28 hari (PR #29):**
      [src/components/indicators/PromotionChannelInsightsSection.jsx](src/components/indicators/PromotionChannelInsightsSection.jsx)
      membandingkan saluran `poster`, `bagikan`, `tautan`, dan `langsung`
      setelah minimal 56 hari sejak `official_data_from`.
    - **Siklus hunian per kamar (`/admin/indikator?siklus=1`, PR #26):**
      [src/components/indicators/OccupancyCyclesView.jsx](src/components/indicators/OccupancyCyclesView.jsx)
      dan [src/utils/occupancyCycles.js](src/utils/occupancyCycles.js)
      menampilkan siklus terisi/kosong per kamar, median hari kosong, kekosongan
      berjalan, serta catatan perawatan berulang dari
      `GET /api/admin/indicators/occupancy-cycles`.
13. **Riwayat Jawaban Chatbot Tersamar (`/admin/chatbot`):**
    - [src/pages/AdminChatbotPage.jsx](src/pages/AdminChatbotPage.jsx) dan
      [src/utils/chatAnswers.js](src/utils/chatAnswers.js) menampilkan maksimal
      50 jawaban chatbot terbaru dari `GET /api/admin/chat-answers` (retensi
      otomatis 90 hari, alamat/kontak/tautan disamarkan, nol pertanyaan/identitas
      pengunjung) lengkap dengan lencana **Fallback / dialihkan**, filter
      `?fallback=1`, mode demo (`?demo=1`), serta tautan langsung dari kartu
      **Topik chatbot yang belum terjawab** di `/admin/indikator`.
14. **Lab Uji Promosi A/B — Simulasi (`/admin/lab-promosi`, PR #27):**
    - [src/pages/AdminPromotionLabPage.jsx](src/pages/AdminPromotionLabPage.jsx)
      dan [src/utils/promotionLab.js](src/utils/promotionLab.js) menyediakan
      kalkulator perencanaan sampel dan simulasi eksperimen promosi A/B
      deterministik berlabel jelas `SIMULASI` (tidak menyentuh database).
14. **Kelola Biaya & Aturan / FAQ (`/admin/faq`, PR #18):**
    - [src/pages/AdminFaqPage.jsx](src/pages/AdminFaqPage.jsx) mengelola entri
      FAQ dalam 15 topik baku (`draft`/`verified`, aktif/nonaktif) melalui
      `/api/admin/faqs*`.
15. **Catatan Perawatan Berbasis Database (`/admin/perawatan`, PR #21, PR #30):**
    - [src/pages/AdminMaintenancePage.jsx](src/pages/AdminMaintenancePage.jsx)
      dan [src/utils/maintenance.js](src/utils/maintenance.js) kini terhubung
      langsung ke PostgreSQL melalui `GET/POST /api/admin/maintenance` dan
      `PATCH /api/admin/maintenance/:id/status` (7 kategori, validasi anti-PII,
      tanpa biaya) serta terintegrasi ke Beranda, Ringkasan, Bagikan, dan
      Siklus Hunian.
16. **Bagikan Promosi & Poster A4 Siap Cetak (`/admin/bagikan`, `/admin/poster`, PR #22, PR #30):**
    - [src/pages/AdminSharePage.jsx](src/pages/AdminSharePage.jsx) menyusun
      prioritas kamar untuk dibagikan (mempertimbangkan kamar dengan perawatan
      aktif), tautan bertanda `?sumber=bagikan` & `?tersedia=1`, serta teks
      promosi siap salin ke WhatsApp/sosmed.
    - [src/pages/AdminPosterPage.jsx](src/pages/AdminPosterPage.jsx) menyusun
      poster A4 siap cetak dilengkapi QR katalog bertanda `?sumber=poster`.
17. **Profil Kost (`official_data_from`) & Prediksi Harga Admin (`/admin/properti`, `/admin/prediksi-harga`, PR #18, PR #20, PR #29):**
    - [src/pages/AdminPropertyPage.jsx](src/pages/AdminPropertyPage.jsx) dan
      [src/utils/officialDataStart.js](src/utils/officialDataStart.js) mengelola
      profil dasar kost, nomor/template WhatsApp, jenis kost, listrik, fasilitas
      bersama, serta **tanggal mulai data resmi** (`official_data_from`) lengkap
      dengan validasi anti-masa-depan WIB dan pratinjau tanggal siap perbandingan
      saluran (`+56 hari WIB`).
    - `/admin/prediksi-harga` menyematkan kalkulator estimasi harga pasar dengan
      gaya selaras v5.

---

## 3. Technology Stack

| Kategori   | Teknologi                                    | Versi (`package.json` / `Dockerfile`)        | Kegunaan                                                      |
| ---------- | -------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------- |
| UI Library | React & React DOM                            | `^19.3.1`                                    | Antarmuka SPA                                                 |
| Routing    | `react-router-dom`                           | `^7.18.7`                                    | Client-side routing (`BrowserRouter`)                         |
| Styling    | Tailwind CSS & `@tailwindcss/vite`           | `^4.3.5`                                     | Utility-first CSS (Tailwind v4) & token desain v5             |
| Ikon       | `lucide-react` & ikon UI kustom              | `^1.82.0`                                    | Ikon UI SVG (`src/components/ui/Icons.jsx`)                   |
| QR Code    | `qrcode.react`                               | `^4.2.0`                                     | Render QR Code (`QRCodeCanvas`) untuk modal share & poster A4 |
| Build Tool | Vite & `@vitejs/plugin-react`                | `^8.4.0` / `^6.3.0`                          | Dev server & production bundler                               |
| Linter     | ESLint + React Hooks/Refresh plugins         | `^10.15.0`                                   | Analisis statis JS/JSX ([eslint.config.js](eslint.config.js)) |
| Testing    | Node.js Test Runner (`node:test`)            | Built-in Node                                | Unit test helper utilitas (**100 test**)                      |
| Container  | `node:26-alpine` & `nginx:1.27-alpine`       | Multi-stage Docker                           | Build static bundle & serving Cloud Run (`PORT=8080`)         |
| CI/CD      | GitHub Actions & Cloud Build                 | `.github/workflows/*.yml`, `cloudbuild.yaml` | CI lint/test/build & CD otomatis ke Google Cloud Run          |

---

## 4. System Architecture

Aplikasi menggunakan arsitektur SPA React murni tanpa _global state library_
(memakai state lokal React per halaman/komponen). Komunikasi backend terbagi
menjadi tiga klien API: [src/services/api.js](src/services/api.js) (katalog
publik, kamar populer, FAQ, kunjungan, chatbot, prediksi harga + fallback
dummy), [src/api/auth.js](src/api/auth.js) (autentikasi admin), dan
[src/api/admin.js](src/api/admin.js) (manajemen kamar, aktif/nonaktif, foto,
FAQ, perawatan database, ringkasan, indikator, siklus hunian, CSV, dan properti
berbasis _HTTP-only cookie_).

```mermaid
flowchart LR
  User["Browser Pengguna / Admin"] -->|"HTTPS"| Nginx["Nginx 1.27 SPA (Cloud Run :8080)"]
  Nginx -->|"try_files -> index.html"| Router["React Router (src/App.jsx)"]
  Router -->|"Publik: /, /kamar/:code, /biaya-dan-aturan, /prediksi-harga"| PublicAPI["src/services/api.js"]
  Router -->|"Admin: /admin/*"| AdminAPI["src/api/auth.js & src/api/admin.js"]
  PublicAPI -->|"VITE_API_BASE_URL terisi"| BE["kost-umik-be (Express 5 + Cloud SQL + GCS)"]
  PublicAPI -->|"VITE_API_BASE_URL kosong"| Dummy["src/data/*.dummy.json"]
  AdminAPI -->|"credentials: include (Cookie)"| BE
  BE -.->|"Proxy /chat & /predict-price"| AI["kost-umik-susi-ai (FastAPI / Gradio)"]
```

> [!IMPORTANT] [nginx.conf.template](nginx.conf.template) **tidak** melakukan
> _reverse-proxy_ ke `/api`. Browser memanggil `VITE_API_BASE_URL` secara
> langsung, sehingga backend wajib mengaktifkan CORS dengan `credentials: true`.

---

## 5. Project Directory Structure

| Path                                       | Tipe      | Fungsi                                                                                                                                                                                                          |
| ------------------------------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [index.html](index.html)                   | File      | Shell HTML utama (`lang="id"`, mount `#root`)                                                                                                                                                                   |
| [package.json](package.json)               | File      | Dependensi React/Vite/Tailwind dan skrip npm                                                                                                                                                                    |
| [vite.config.js](vite.config.js)           | File      | Konfigurasi Vite 8 + plugin React & Tailwind v4                                                                                                                                                                 |
| [eslint.config.js](eslint.config.js)       | File      | Konfigurasi ESLint 10 (flat config)                                                                                                                                                                             |
| [Dockerfile](Dockerfile)                   | File      | Multi-stage build (`node:26-alpine` -> `nginx:1.27-alpine`)                                                                                                                                                     |
| [nginx.conf.template](nginx.conf.template) | File      | Template Nginx SPA routing & caching `/assets/`                                                                                                                                                                 |
| [cloudbuild.yaml](cloudbuild.yaml)         | File      | Pipeline Google Cloud Build                                                                                                                                                                                     |
| [.github/workflows/](.github/workflows/)   | Direktori | Workflow GitHub Actions CI ([ci.yml](.github/workflows/ci.yml)) & CD Cloud Run ([cd.yml](.github/workflows/cd.yml))                                                                                             |
| [public/](public/)                         | Direktori | Aset statis termasuk logo resmi (`logo-kost-umik-susi.webp`/`.png`), `favicon.svg`, `robots.txt`, `sitemap.xml`                                                                                                 |
| [docs/testing/](docs/testing/)             | Direktori | Template laporan pengujian internal & catatan demo PIC UMKM ([laporan-pengujian-dan-demo.md](docs/testing/laporan-pengujian-dan-demo.md))                                                                       |
| [src/api/](src/api/)                       | Direktori | Klien API autentikasi ([auth.js](src/api/auth.js)) & admin ([admin.js](src/api/admin.js))                                                                                                                       |
| [src/components/](src/components/)         | Direktori | Komponen publik & admin (`PublicHeader`, `PublicFooter`, `CatalogSearch`, `RoomCard`, `PopularRoomsSection`, `RoomGallery`, `WhatsAppButton`, `ShareQRModal`, `InlineShareSection`, `LocationSection`, `ChatbotWidget`, `SectionEntries`, `AdminLayout`, `RoomFormModal`, `RoomPriceEstimatePanel`, `RoomPhotoManager`, `indicators/OccupancyCyclesView`, `indicators/PromotionChannelInsightsSection`, `panel/DemoBanner`, `panel/StatusToast`, serta `ui/BrandLogo`, `ui/Icons`, `ui/PanelTitle`, `ui/StatusPill`) |
| [src/data/](src/data/)                     | Direktori | Data simulasi offline (`rooms.dummy.json`, `property.dummy.json`) & arsip contoh dummy perawatan (`maintenance.dummy.json`)                                                                                  |
| [src/pages/](src/pages/)                   | Direktori | Halaman rute publik (`CatalogPage`, `RoomDetailPage`, `FaqPage`, `PricePredictionPage`, `NotFoundPage`) dan admin (`LoginPage`, `DashboardPage`, `AdminRoomsPage`, `AdminSummaryPage`, `AdminIndicatorsPage`, `AdminChatbotPage`, `AdminPromotionLabPage`, `AdminFaqPage`, `AdminMaintenancePage`, `AdminSharePage`, `AdminPosterPage`, `AdminPropertyPage`) |
| [src/services/](src/services/)             | Direktori | Klien REST API publik, kamar populer, FAQ, pelacakan kunjungan & event, chatbot, prediksi harga ([api.js](src/services/api.js))                                                                                 |
| [src/utils/](src/utils/)                   | Direktori | Helper murni & 100 unit test (`availableFrom`, `catalogSearch`, `chatAnswers`, `chatMessage`, `chatStorage`, `faq`, `imageCompress`, `indicators`, `maintenance`, `normalizeRoom`, `occupancyCycles`, `officialDataStart`, `ownerSummary`, `panelDemo`, `popularRooms`, `promotion`, `promotionLab`, `roomAcHelper`, `roomPriceEstimate`, `roomStatus`, `similarRooms`, `summarizeRooms`, `trafficAttribution`, `whatsapp`, `adminAuthGuard`, `adminError`, `adminValidation`) |

---

## 6. Module & Feature Mapping

| Fitur / Modul                  | File Implementasi                                                                                                                                                                                             | Tanggung Jawab & Alur Antar-File                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Entry, SEO & Routing           | [src/main.jsx](src/main.jsx), [src/App.jsx](src/App.jsx), [src/components/CanonicalLink.jsx](src/components/CanonicalLink.jsx), [src/pages/NotFoundPage.jsx](src/pages/NotFoundPage.jsx)                      | Mount React 19, canonical URL, lazy-loading rute publik & `/admin/*`, serta fallback `*`.                                 |
| Katalog, Populer & Filter      | [src/pages/CatalogPage.jsx](src/pages/CatalogPage.jsx), [src/components/CatalogSearch.jsx](src/components/CatalogSearch.jsx), [src/utils/catalogSearch.js](src/utils/catalogSearch.js), [src/components/PopularRoomsSection.jsx](src/components/PopularRoomsSection.jsx), [src/components/RoomCard.jsx](src/components/RoomCard.jsx) | Properti, kamar paling banyak ditanyakan (klik WA 30 hari), pencarian kalimat berbasis regex (tanpa ML), filter AC/rumah/kamar mandi/harga/status + `?tersedia=1`, atribusi sumber `?dari=...`. |
| Detail Kamar, Biaya & Aturan   | [src/pages/RoomDetailPage.jsx](src/pages/RoomDetailPage.jsx), [src/pages/FaqPage.jsx](src/pages/FaqPage.jsx), [src/components/RoomGallery.jsx](src/components/RoomGallery.jsx)                                | Detail kamar + `available_from`, galeri foto, kamar serupa, profil kost, dan daftar FAQ terverifikasi.                    |
| WhatsApp, Share QR & Chatbot   | [src/components/WhatsAppButton.jsx](src/components/WhatsAppButton.jsx), [src/components/ShareQRModal.jsx](src/components/ShareQRModal.jsx), [src/components/ChatbotWidget.jsx](src/components/ChatbotWidget.jsx) | Tautan `wa.me` + tracking `wa_click`, modal QR Code, serta widget chat v5 dengan pil saran & `sessionStorage`.            |
| Panel Admin & Operasional      | [src/components/AdminLayout.jsx](src/components/AdminLayout.jsx), [src/pages/DashboardPage.jsx](src/pages/DashboardPage.jsx), [src/pages/AdminRoomsPage.jsx](src/pages/AdminRoomsPage.jsx), [src/components/RoomPriceEstimatePanel.jsx](src/components/RoomPriceEstimatePanel.jsx), [src/components/panel/StatusToast.jsx](src/components/panel/StatusToast.jsx), [src/pages/AdminFaqPage.jsx](src/pages/AdminFaqPage.jsx), [src/pages/AdminPropertyPage.jsx](src/pages/AdminPropertyPage.jsx) | Sesi admin cookie `httpOnly`, beranda + kelengkapan kamar, CRUD kamar + aktif/nonaktif + `available_from` + perkiraan harga pasar + toast Urungkan, kelola FAQ, dan profil kost (`official_data_from` + pratinjau `+56 hari WIB`). |
| Ringkasan, Indikator, Lab & Perawatan | [src/pages/AdminSummaryPage.jsx](src/pages/AdminSummaryPage.jsx), [src/pages/AdminIndicatorsPage.jsx](src/pages/AdminIndicatorsPage.jsx), [src/components/indicators/OccupancyCyclesView.jsx](src/components/indicators/OccupancyCyclesView.jsx), [src/components/indicators/PromotionChannelInsightsSection.jsx](src/components/indicators/PromotionChannelInsightsSection.jsx), [src/pages/AdminPromotionLabPage.jsx](src/pages/AdminPromotionLabPage.jsx), [src/components/panel/DemoBanner.jsx](src/components/panel/DemoBanner.jsx), [src/pages/AdminMaintenancePage.jsx](src/pages/AdminMaintenancePage.jsx), [src/pages/AdminSharePage.jsx](src/pages/AdminSharePage.jsx), [src/pages/AdminPosterPage.jsx](src/pages/AdminPosterPage.jsx) | Ringkasan bulanan siap cetak, indikator 30 hari + perbandingan saluran 2×28h + topik chat belum terjawab + siklus hunian + CSV, lab uji promosi A/B & mode demo `?demo=1` berlabel `SIMULASI`, catatan perawatan DB, draf promosi, dan poster A4 QR. |
| Unit Tests                     | `src/utils/*.test.js`                                                                                                                                                                                         | **100 unit test** `node:test` untuk seluruh utilitas murni publik & admin.                                                |

---

## 7. Application Workflow

1. **Alur Pencarian Calon Penghuni:**
   - Pengguna membuka `/` (opsional dengan `?sumber=poster|bagikan|tautan` atau
     `?tersedia=1`) → `CatalogPage` mencatat kunjungan anonim (`POST /api/visits`)
     lalu memuat `getPropertySettings()`, `getPopularRooms()`, dan `getRooms()`.
   - Pengguna dapat melihat seksi **Paling banyak ditanyakan**, menyaring daftar
     kamar, membuka `/biaya-dan-aturan`, bertanya lewat `ChatbotWidget`, atau
     membuka `/prediksi-harga`.
   - Saat menekan kartu kamar menuju `/kamar/:code`, `RoomDetailPage` memuat
     detail kamar & perkiraan tanggal tersedia, mencatat `room_view`, lalu
     pengguna dapat melihat galeri, membagikan tautan/QR, atau menghubungi
     pengelola via WhatsApp (`wa_click` beserta sumber atribusi).
2. **Alur Pengelolaan Admin:**
   - Admin membuka `/admin/login` → `login()` mengirim `POST /api/auth/login`
     (`credentials: 'include'`) → navigasi ke `/admin`.
   - `AdminLayout` memverifikasi sesi via `GET /api/auth/me` dan menyediakan
     navigasi ke **Beranda** (`/admin`), **Kamar** (`/admin/kamar`),
     **Ringkasan** (`/admin/ringkasan`), **Indikator** (`/admin/indikator`,
     termasuk `?siklus=1`), **Biaya & aturan** (`/admin/faq`), **Perawatan**
     (`/admin/perawatan`), **Bagikan** (`/admin/bagikan`), **Poster**
     (`/admin/poster`), **Lab promosi** (`/admin/lab-promosi`), **Profil kost**
     (`/admin/properti`), **Prediksi harga** (`/admin/prediksi-harga`), serta
     Logout. Halaman Beranda, Ringkasan, dan Indikator juga dapat dibuka dengan
     `?demo=1` untuk menampilkan data simulasi berlabel tanpa menyentuh DB.

---

## 8. API Integration

Seluruh endpoint di bawah mengarah ke `kost-umik-be` melalui
`VITE_API_BASE_URL`:

| Method                               | Endpoint                                 | Fungsi & Lokasi                                                                                                   | Credentials                   |
| ------------------------------------ | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `GET`                                | `/api/rooms`                             | `getRooms` ([src/services/api.js](src/services/api.js))                                                           | Tidak                         |
| `GET`                                | `/api/rooms/popular`                     | `getPopularRooms` ([src/services/api.js](src/services/api.js))                                                    | Tidak                         |
| `GET`                                | `/api/rooms/:code`                       | `getRoomByCode` ([src/services/api.js](src/services/api.js))                                                      | Tidak                         |
| `GET`                                | `/api/faqs`                              | `getPublicFaqs` ([src/services/api.js](src/services/api.js))                                                      | Tidak                         |
| `GET`                                | `/api/property`                          | `getPropertySettings` ([src/services/api.js](src/services/api.js))                                                | Tidak                         |
| `POST`                               | `/api/events`                            | `trackRoomEvent` ([src/services/api.js](src/services/api.js))                                                     | `include` (`keepalive: true`) |
| `POST`                               | `/api/visits`                            | `trackCatalogVisit` ([src/services/api.js](src/services/api.js))                                                  | `include` (`keepalive: true`) |
| `POST`                               | `/api/chat`                              | `sendChatMessage` ([src/services/api.js](src/services/api.js))                                                    | Tidak                         |
| `GET`                                | `/api/price-options`                     | `getPriceOptions` ([src/services/api.js](src/services/api.js))                                                    | Tidak                         |
| `POST`                               | `/api/predict-price`                     | `predictRoomPrice` ([src/services/api.js](src/services/api.js))                                                   | Tidak                         |
| `POST` / `GET`                       | `/api/auth/login`, `/logout`, `/me`      | `login`, `logout`, `getCurrentAdmin` ([src/api/auth.js](src/api/auth.js))                                         | `include`                     |
| `GET`                                | `/api/admin/summary`                     | `getAdminSummary` ([src/api/admin.js](src/api/admin.js))                                                          | `include`                     |
| `GET`                                | `/api/admin/owner-summary`               | `getAdminOwnerSummary` ([src/api/admin.js](src/api/admin.js))                                                     | `include`                     |
| `GET`                                | `/api/admin/indicators`                  | `getAdminIndicators` ([src/api/admin.js](src/api/admin.js))                                                       | `include`                     |
| `GET`                                | `/api/admin/indicators/occupancy-cycles` | `getAdminOccupancyCycles` ([src/api/admin.js](src/api/admin.js))                                                  | `include`                     |
| `GET`                                | `/api/admin/indicators/export`           | `downloadAdminIndicatorsCsv` ([src/api/admin.js](src/api/admin.js))                                               | `include`                     |
| `GET`                                | `/api/admin/facilities`                  | `getAdminFacilities` ([src/api/admin.js](src/api/admin.js))                                                       | `include`                     |
| `GET`/`POST`/`PUT`/`DELETE`          | `/api/admin/rooms(/:id)`                 | `getAdminRooms`, `createAdminRoom`, `updateAdminRoom`, `deleteAdminRoom` ([src/api/admin.js](src/api/admin.js))   | `include`                     |
| `PATCH`                              | `/api/admin/rooms/:id/active`            | `updateRoomActive` ([src/api/admin.js](src/api/admin.js))                                                         | `include`                     |
| `PATCH`                              | `/api/admin/rooms/:id/status`            | `updateRoomStatus` ([src/api/admin.js](src/api/admin.js))                                                         | `include`                     |
| `POST`/`PATCH`/`DELETE`              | `/api/admin/rooms/:id/photos(/:photoId)` | `uploadRoomPhotos`, `updateRoomPhoto`, `deleteRoomPhoto` ([src/api/admin.js](src/api/admin.js))                   | `include`                     |
| `GET`/`POST`/`PUT`/`PATCH`           | `/api/admin/faqs(/:id)(/status)`         | `getAdminFaqs`, `createAdminFaq`, `updateAdminFaq`, `updateAdminFaqStatus` ([src/api/admin.js](src/api/admin.js)) | `include`                     |
| `GET`/`POST`/`PATCH`                 | `/api/admin/maintenance(/:id/status)`    | `getAdminMaintenanceLogs`, `createAdminMaintenanceLog`, `updateAdminMaintenanceStatus` ([src/api/admin.js](src/api/admin.js)) | `include`         |
| `GET`/`PUT`                          | `/api/admin/property`                    | `getAdminProperty`, `updateAdminProperty` ([src/api/admin.js](src/api/admin.js))                                  | `include`                     |

---

## 9. Configuration & Environment

| Variabel             | Lokasi Penggunaan                                                                                                                                                         | Default                                                                                           | Fungsi                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `VITE_API_BASE_URL`  | [.env.example](.env.example), [src/services/api.js](src/services/api.js), [src/api/auth.js](src/api/auth.js), [src/api/admin.js](src/api/admin.js), [Dockerfile](Dockerfile) | `""` di `services/api.js` (mode dummy); `'http://localhost:3000'` di `api/auth.js` & `api/admin.js` | Base URL REST API `kost-umik-be` (disuntikkan saat build Vite) |
| `PORT`               | [Dockerfile](Dockerfile), [nginx.conf.template](nginx.conf.template)                                                                                                      | `8080`                                                                                            | Port listen Nginx di dalam container                           |
| `_VITE_API_BASE_URL` | [cloudbuild.yaml](cloudbuild.yaml)                                                                                                                                        | Substitusi Cloud Build                                                                            | Argumen build Docker untuk `VITE_API_BASE_URL`                 |
| `_IMAGE`             | [cloudbuild.yaml](cloudbuild.yaml)                                                                                                                                        | Substitusi Cloud Build                                                                            | Tag image tujuan pada Cloud Build                              |

---

## 10. Installation & Setup

```bash
# 1. Instal dependensi
npm install

# 2. Salin konfigurasi environment
cp .env.example .env
# Kosongkan VITE_API_BASE_URL untuk mode simulasi data dummy lokal,
# atau isi dengan URL backend (mis. http://localhost:3000) untuk integrasi langsung.
```

---

## 11. Running & Testing

```bash
# Menjalankan dev server Vite
npm run dev

# Build produksi (menghasilkan dist/)
npm run build

# Pratinjau hasil build produksi
npm run preview

# Menjalankan ESLint
npm run lint

# Menjalankan seluruh unit test utilitas (100 test, Node built-in test runner)
node --test src/utils/*.test.js

# Build & jalankan container Docker lokal
docker build --build-arg VITE_API_BASE_URL="" -t kost-umik-susi-fe .
docker run -p 8080:8080 kost-umik-susi-fe
```

---

## 12. Important Files & Entry Points

- [index.html](index.html) & [src/main.jsx](src/main.jsx) — Entry point HTML dan
  React DOM.
- [src/index.css](src/index.css) — Token warna, tipografi, dan utilitas gerak v5
  "Biru".
- [src/App.jsx](src/App.jsx) — Tabel rute publik, admin terproteksi, dan 404.
- [src/services/api.js](src/services/api.js) — Klien API publik, kamar populer,
  FAQ, pelacakan kunjungan & event, chatbot, prediksi harga, dan mode fallback
  dummy.
- [src/api/auth.js](src/api/auth.js) & [src/api/admin.js](src/api/admin.js) —
  Klien autentikasi & pengelolaan admin (termasuk aktif/nonaktif kamar,
  perawatan DB, ringkasan, indikator, siklus hunian, CSV, dan FAQ).
- [src/components/AdminLayout.jsx](src/components/AdminLayout.jsx) — Kerangka
  panel pengelola dengan 11 menu navigasi dan guard sesi.
- [docs/testing/laporan-pengujian-dan-demo.md](docs/testing/laporan-pengujian-dan-demo.md)
  — Catatan pengujian internal dan demo PIC UMKM.
- [Dockerfile](Dockerfile), [nginx.conf.template](nginx.conf.template),
  [cloudbuild.yaml](cloudbuild.yaml), dan `.github/workflows/` — Pipeline
  container dan CI/CD Cloud Run.

---

## 13. Known Limitations & Technical Notes

1. **Fitur Simulasi Berlabel (`?demo=1` & `/admin/lab-promosi`):**
   Mode demo panel (`?demo=1` di Beranda, Ringkasan, Indikator) dan Lab Uji
   Promosi A/B (`/admin/lab-promosi`) menggunakan data simulasi deterministik
   berlabel jelas `SIMULASI` dan tidak pernah membaca atau menulis ke database.
   Catatan perawatan (`/admin/perawatan`) sudah memakai database PostgreSQL
   sejak PR `#30` (`kost-umik-be` PR `#10` + migrasi `003_maintenance_logs.sql`).
2. **Ketergantungan Migrasi Backend (`001`–`003`):**
   Saat menambah fitur baru yang membutuhkan kolom/tabel baru di `kost-umik-be`,
   berkas migrasi di `kost-umik-be/db/migrations` (`001`–`003` dan seterusnya)
   wajib dijalankan ke database terlebih dahulu sebelum merge PR BE yang
   membutuhkannya.
3. **Helper User Admin Belum Digunakan:** Fungsi `createAdmin` dan `listAdmins`
   di [src/api/auth.js](src/api/auth.js) belum dipakai di UI dan endpoint
   `/api/admin/users` belum tersedia di `kost-umik-be`.
4. **Inkonsistensi Fallback `VITE_API_BASE_URL`:** `src/services/api.js`
   fallback ke `""` (mode data dummy), sedangkan `src/api/auth.js` dan
   `src/api/admin.js` fallback ke `'http://localhost:3000'`.
5. **Skrip Unit Test:** Unit test dijalankan melalui
   `node --test src/utils/*.test.js` (juga dijalankan otomatis pada workflow CI
   GitHub Actions).
