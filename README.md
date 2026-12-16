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
  `/admin/indikator`, `/admin/faq`, `/admin/perawatan`, `/admin/bagikan`,
  `/admin/poster`, `/admin/properti`, `/admin/prediksi-harga`) untuk pengelola.
- **Target Pengguna:**
  1. **Calon Penghuni (Publik / Mahasiswa sekitar UPN Surabaya):** Melihat
     kamar paling banyak ditanyakan, memfilter kamar (termasuk tautan cepat
     `?tersedia=1`), memeriksa tanggal perkiraan tersedia kamar terisi, membaca
     halaman Biaya & Aturan, melihat detail & galeri foto kamar, bertanya lewat
     widget chat asisten, memeriksa estimasi harga pasar, membagikan tautan/QR,
     serta menghubungi pengelola via WhatsApp.
  2. **Pengelola / Admin:** Masuk ke portal admin untuk memantau ringkasan
     kamar, mengelola data & foto kamar beserta `available_from`, mengelola FAQ
     Biaya & Aturan, memantau ringkasan bulanan & indikator usaha 30 hari +
     unduh CSV, menyiapkan draf promosi & poster A4 siap cetak, mencatat contoh
     perawatan, serta mengatur profil properti dan tanggal mulai data resmi.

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
> `kost-umik-be` **wajib dijalankan ke database terlebih dahulu sebelum merge PR
> BE yang membutuhkannya** (dan sebelum PR FE yang memanggil endpoint baru
> tersebut digunakan di produksi).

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
2. **Katalog Kamar Publik & Atribusi Sumber Kunjungan (PR #17, PR #22, PR #23):**
   - [src/pages/CatalogPage.jsx](src/pages/CatalogPage.jsx) menyediakan filter
     kamar (status, AC, harga maksimal, dukungan query `?tersedia=1` dari
     tautan promosi), penanganan _loading_, _error_, dan _empty state_.
   - Mencatat atribusi sumber kunjungan anonim (`?sumber=poster|bagikan|tautan`,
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

8. **Login, Guard Sesi & Navigasi Panel v5 (PR #17, PR #19–#23):**
   - [src/pages/LoginPage.jsx](src/pages/LoginPage.jsx) dan
     [src/components/AdminLayout.jsx](src/components/AdminLayout.jsx) dengan
     sidebar desktop (10 menu), navigasi bawah mobile + drawer "Lainnya",
     autentikasi cookie `httpOnly`, dan penanganan otomatis sesi kedaluwarsa
     (`401`).
9. **Beranda Pengelola (`/admin`, PR #18):**
   - [src/pages/DashboardPage.jsx](src/pages/DashboardPage.jsx) menampilkan
     ringkasan jumlah kamar, daftar kamar belum terkonfirmasi, **pengingat
     kamar dengan tanggal tersedia lewat**, total klik WA 30 hari, serta jumlah
     draf FAQ dari `GET /api/admin/summary`.
10. **Kelola Data, Status, Tanggal Tersedia & Foto Kamar (`/admin/kamar`, PR #18):**
    - [src/pages/AdminRoomsPage.jsx](src/pages/AdminRoomsPage.jsx),
      [src/components/RoomFormModal.jsx](src/components/RoomFormModal.jsx), dan
      [src/components/RoomPhotoManager.jsx](src/components/RoomPhotoManager.jsx):
      CRUD kamar, ubah status cepat beserta `available_from`, kompresi gambar
      klien ([src/utils/imageCompress.js](src/utils/imageCompress.js)), dan
      manajemen sampul/urutan foto.
11. **Ringkasan Bulanan Pemilik (`/admin/ringkasan`, PR #20):**
    - [src/pages/AdminSummaryPage.jsx](src/pages/AdminSummaryPage.jsx) memanggil
      `GET /api/admin/owner-summary?bulan=YYYY-MM` untuk menampilkan ringkasan
      bulanan siap cetak (kamar, perpindahan status, kamar kosong terlama,
      trafik & klik WA per sumber, chatbot, saran bulanan, dan status masa uji
      coba vs. data resmi).
12. **Indikator Usaha 30 Hari & Ekspor CSV (`/admin/indikator`, PR #23):**
    - [src/pages/AdminIndicatorsPage.jsx](src/pages/AdminIndicatorsPage.jsx)
      memanggil `GET /api/admin/indicators` (filter rumah, AC, dan periode) dan
      menyediakan tombol unduh CSV UTF-8 (`GET /api/admin/indicators/export`)
      untuk riwayat status kamar dan rekap harian tanpa data pribadi.
13. **Kelola Biaya & Aturan / FAQ (`/admin/faq`, PR #18):**
    - [src/pages/AdminFaqPage.jsx](src/pages/AdminFaqPage.jsx) mengelola entri
      FAQ dalam 15 topik baku (`draft`/`verified`, aktif/nonaktif) melalui
      `/api/admin/faqs*`.
14. **Catatan Perawatan — Contoh Dummy Berlabel (`/admin/perawatan`, PR #21):**
    - [src/pages/AdminMaintenancePage.jsx](src/pages/AdminMaintenancePage.jsx)
      menyediakan pratinjau alur pencatatan perawatan & pengeluaran memakai data
      contoh dummy berlabel jelas
      ([src/data/maintenance.dummy.json](src/data/maintenance.dummy.json)) yang
      disimpan lokal di `sessionStorage` dan tidak dicampur ke ringkasan atau
      indikator resmi.
15. **Bagikan Promosi & Poster A4 Siap Cetak (`/admin/bagikan`, `/admin/poster`, PR #22):**
    - [src/pages/AdminSharePage.jsx](src/pages/AdminSharePage.jsx) menyusun
      prioritas kamar untuk dibagikan, tautan bertanda `?sumber=bagikan` &
      `?tersedia=1`, serta teks promosi siap salin ke WhatsApp/sosmed.
    - [src/pages/AdminPosterPage.jsx](src/pages/AdminPosterPage.jsx) menyusun
      poster A4 siap cetak dilengkapi QR katalog bertanda `?sumber=poster`.
16. **Profil Kost & Prediksi Harga Admin (`/admin/properti`, `/admin/prediksi-harga`, PR #18, PR #20):**
    - [src/pages/AdminPropertyPage.jsx](src/pages/AdminPropertyPage.jsx)
      mengelola profil dasar kost, nomor/template WhatsApp, jenis kost, listrik,
      fasilitas bersama, dan **tanggal mulai data resmi** (`official_data_from`).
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
| Testing    | Node.js Test Runner (`node:test`)            | Built-in Node                                | Unit test helper utilitas (**71 test**)                       |
| Container  | `node:26-alpine` & `nginx:1.27-alpine`       | Multi-stage Docker                           | Build static bundle & serving Cloud Run (`PORT=8080`)         |
| CI/CD      | GitHub Actions & Cloud Build                 | `.github/workflows/*.yml`, `cloudbuild.yaml` | CI lint/test/build & CD otomatis ke Google Cloud Run          |

---

## 4. System Architecture

Aplikasi menggunakan arsitektur SPA React murni tanpa _global state library_
(memakai state lokal React per halaman/komponen). Komunikasi backend terbagi
menjadi tiga klien API: [src/services/api.js](src/services/api.js) (katalog
publik, kamar populer, FAQ, kunjungan, chatbot, prediksi harga + fallback
dummy), [src/api/auth.js](src/api/auth.js) (autentikasi admin), dan
[src/api/admin.js](src/api/admin.js) (manajemen kamar, foto, FAQ, ringkasan,
indikator + CSV, dan properti berbasis _HTTP-only cookie_).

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
| [src/components/](src/components/)         | Direktori | Komponen publik & admin (`PublicHeader`, `PublicFooter`, `RoomCard`, `PopularRoomsSection`, `RoomGallery`, `WhatsAppButton`, `ShareQRModal`, `InlineShareSection`, `LocationSection`, `ChatbotWidget`, `SectionEntries`, `AdminLayout`, `RoomFormModal`, `RoomPhotoManager`, serta `ui/BrandLogo`, `ui/Icons`, `ui/PanelTitle`, `ui/StatusPill`) |
| [src/data/](src/data/)                     | Direktori | Data simulasi offline (`rooms.dummy.json`, `property.dummy.json`) & contoh dummy berlabel perawatan (`maintenance.dummy.json`)                                                                                  |
| [src/pages/](src/pages/)                   | Direktori | Halaman rute publik (`CatalogPage`, `RoomDetailPage`, `FaqPage`, `PricePredictionPage`, `NotFoundPage`) dan admin (`LoginPage`, `DashboardPage`, `AdminRoomsPage`, `AdminSummaryPage`, `AdminIndicatorsPage`, `AdminFaqPage`, `AdminMaintenancePage`, `AdminSharePage`, `AdminPosterPage`, `AdminPropertyPage`) |
| [src/services/](src/services/)             | Direktori | Klien REST API publik, kamar populer, FAQ, pelacakan kunjungan & event, chatbot, prediksi harga ([api.js](src/services/api.js))                                                                                 |
| [src/utils/](src/utils/)                   | Direktori | Helper murni & 71 unit test (`availableFrom`, `chatMessage`, `chatStorage`, `faq`, `imageCompress`, `indicators`, `maintenance`, `normalizeRoom`, `ownerSummary`, `popularRooms`, `promotion`, `roomAcHelper`, `roomStatus`, `similarRooms`, `summarizeRooms`, `trafficAttribution`, `whatsapp`, `adminAuthGuard`, `adminError`, `adminValidation`) |

---

## 6. Module & Feature Mapping

| Fitur / Modul                  | File Implementasi                                                                                                                                                                                             | Tanggung Jawab & Alur Antar-File                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Entry, SEO & Routing           | [src/main.jsx](src/main.jsx), [src/App.jsx](src/App.jsx), [src/components/CanonicalLink.jsx](src/components/CanonicalLink.jsx), [src/pages/NotFoundPage.jsx](src/pages/NotFoundPage.jsx)                      | Mount React 19, canonical URL, lazy-loading rute publik & `/admin/*`, serta fallback `*`.                                 |
| Katalog, Populer & Filter      | [src/pages/CatalogPage.jsx](src/pages/CatalogPage.jsx), [src/components/PopularRoomsSection.jsx](src/components/PopularRoomsSection.jsx), [src/components/RoomCard.jsx](src/components/RoomCard.jsx)          | Properti, kamar paling banyak ditanyakan (klik WA 30 hari), filter + `?tersedia=1`, atribusi sumber `?sumber=...`.       |
| Detail Kamar, Biaya & Aturan   | [src/pages/RoomDetailPage.jsx](src/pages/RoomDetailPage.jsx), [src/pages/FaqPage.jsx](src/pages/FaqPage.jsx), [src/components/RoomGallery.jsx](src/components/RoomGallery.jsx)                                | Detail kamar + `available_from`, galeri foto, kamar serupa, profil kost, dan daftar FAQ terverifikasi.                    |
| WhatsApp, Share QR & Chatbot   | [src/components/WhatsAppButton.jsx](src/components/WhatsAppButton.jsx), [src/components/ShareQRModal.jsx](src/components/ShareQRModal.jsx), [src/components/ChatbotWidget.jsx](src/components/ChatbotWidget.jsx) | Tautan `wa.me` + tracking `wa_click`, modal QR Code, serta widget chat v5 dengan pil saran & `sessionStorage`.            |
| Panel Admin & Operasional      | [src/components/AdminLayout.jsx](src/components/AdminLayout.jsx), [src/pages/DashboardPage.jsx](src/pages/DashboardPage.jsx), [src/pages/AdminRoomsPage.jsx](src/pages/AdminRoomsPage.jsx), [src/pages/AdminFaqPage.jsx](src/pages/AdminFaqPage.jsx), [src/pages/AdminPropertyPage.jsx](src/pages/AdminPropertyPage.jsx) | Sesi admin cookie `httpOnly`, beranda pengelola, CRUD kamar + `available_from` + foto, kelola FAQ, dan profil kost.       |
| Ringkasan, Indikator & Promosi | [src/pages/AdminSummaryPage.jsx](src/pages/AdminSummaryPage.jsx), [src/pages/AdminIndicatorsPage.jsx](src/pages/AdminIndicatorsPage.jsx), [src/pages/AdminSharePage.jsx](src/pages/AdminSharePage.jsx), [src/pages/AdminPosterPage.jsx](src/pages/AdminPosterPage.jsx), [src/pages/AdminMaintenancePage.jsx](src/pages/AdminMaintenancePage.jsx) | Ringkasan bulanan siap cetak, indikator 30 hari + ekspor CSV, draf promosi, poster A4 QR, dan demo perawatan berlabel.    |
| Unit Tests                     | `src/utils/*.test.js`                                                                                                                                                                                         | **71 unit test** `node:test` untuk seluruh utilitas murni publik & admin.                                                 |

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
     **Ringkasan** (`/admin/ringkasan`), **Indikator** (`/admin/indikator`),
     **Biaya & aturan** (`/admin/faq`), **Perawatan** (`/admin/perawatan`),
     **Bagikan** (`/admin/bagikan`), **Poster** (`/admin/poster`), **Profil
     kost** (`/admin/properti`), **Prediksi harga** (`/admin/prediksi-harga`),
     serta Logout.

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
| `GET`                                | `/api/admin/indicators/export`           | `downloadAdminIndicatorsCsv` ([src/api/admin.js](src/api/admin.js))                                               | `include`                     |
| `GET`                                | `/api/admin/facilities`                  | `getAdminFacilities` ([src/api/admin.js](src/api/admin.js))                                                       | `include`                     |
| `GET`/`POST`/`PUT`/`DELETE`          | `/api/admin/rooms(/:id)`                 | `getAdminRooms`, `createAdminRoom`, `updateAdminRoom`, `deleteAdminRoom` ([src/api/admin.js](src/api/admin.js))   | `include`                     |
| `PATCH`                              | `/api/admin/rooms/:id/status`            | `updateRoomStatus` ([src/api/admin.js](src/api/admin.js))                                                         | `include`                     |
| `POST`/`PATCH`/`DELETE`              | `/api/admin/rooms/:id/photos(/:photoId)` | `uploadRoomPhotos`, `updateRoomPhoto`, `deleteRoomPhoto` ([src/api/admin.js](src/api/admin.js))                   | `include`                     |
| `GET`/`POST`/`PUT`/`PATCH`           | `/api/admin/faqs(/:id)(/status)`         | `getAdminFaqs`, `createAdminFaq`, `updateAdminFaq`, `updateAdminFaqStatus` ([src/api/admin.js](src/api/admin.js)) | `include`                     |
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

# Menjalankan seluruh unit test utilitas (71 test, Node built-in test runner)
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
  Klien autentikasi & pengelolaan admin (termasuk ringkasan, indikator, CSV, dan
  FAQ).
- [src/components/AdminLayout.jsx](src/components/AdminLayout.jsx) — Kerangka
  panel pengelola dengan 10 menu navigasi dan guard sesi.
- [docs/testing/laporan-pengujian-dan-demo.md](docs/testing/laporan-pengujian-dan-demo.md)
  — Catatan pengujian internal dan demo PIC UMKM.
- [Dockerfile](Dockerfile), [nginx.conf.template](nginx.conf.template),
  [cloudbuild.yaml](cloudbuild.yaml), dan `.github/workflows/` — Pipeline
  container dan CI/CD Cloud Run.

---

## 13. Known Limitations & Technical Notes

1. **Halaman Perawatan (`/admin/perawatan`) Memakai Data Contoh Dummy:**
   Menu `/admin/perawatan` saat ini bersifat pratinjau alur dengan data contoh
   berlabel jelas (`src/data/maintenance.dummy.json`) yang disimpan di
   `sessionStorage` browser, belum tersimpan ke database, dan tidak dicampur ke
   `/admin/ringkasan` maupun `/admin/indikator`.
2. **Ketergantungan Migrasi Backend:**
   Saat menambah fitur baru yang membutuhkan kolom/tabel baru di `kost-umik-be`,
   berkas migrasi di `kost-umik-be/db/migrations` wajib dijalankan ke database
   terlebih dahulu sebelum merge PR BE yang membutuhkannya.
3. **Helper User Admin Belum Digunakan:** Fungsi `createAdmin` dan `listAdmins`
   di [src/api/auth.js](src/api/auth.js) belum dipakai di UI dan endpoint
   `/api/admin/users` belum tersedia di `kost-umik-be`.
4. **Inkonsistensi Fallback `VITE_API_BASE_URL`:** `src/services/api.js`
   fallback ke `""` (mode data dummy), sedangkan `src/api/auth.js` dan
   `src/api/admin.js` fallback ke `'http://localhost:3000'`.
5. **Skrip Unit Test:** Unit test dijalankan melalui
   `node --test src/utils/*.test.js` (juga dijalankan otomatis pada workflow CI
   GitHub Actions).
