# Kost Umik Susi — Frontend Katalog Online (`kost-umik-susi-fe`)

Aplikasi web _mobile-first_ (Single Page Application) untuk **Katalog Online
Kamar Kost Umik Susi** di Surabaya (Area Kampus UPN Surabaya), dikembangkan oleh
**Tim Capstone A26-CS214** (Asah 2026).

- **URL Produksi (Cloud Run):** https://kost-umik-web-occyelso6q-et.a.run.app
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
- **Tujuan & Ruang Lingkup:** Menyediakan antarmuka publik tanpa login untuk
  melihat kamar terverifikasi Kost Umik Susi secara _real-time_ (status, harga
  bulanan, fasilitas, galeri foto, kamar paling diminati, lokasi peta, chatbot
  FAQ/RAG, prediksi harga pasar, dan tautan WhatsApp), serta portal admin
  terproteksi (`/admin/login`, `/admin`, `/admin/kamar`, `/admin/properti`,
  `/admin/prediksi-harga`) untuk pengelola.
- **Target Pengguna:**
  1. **Calon Penghuni (Publik / Mahasiswa sekitar UPN Surabaya):** Melihat
     kamar paling diminati, memfilter kamar berdasarkan status/AC/harga
     maksimal, melihat detail & galeri foto kamar, bertanya lewat Chatbot AI,
     memeriksa estimasi harga pasar, membagikan tautan/QR, serta menghubungi
     pengelola via WhatsApp.
  2. **Pengelola / Admin:** Masuk ke portal admin untuk memantau ringkasan
     kamar, mengelola data & foto kamar, memperbarui status ketersediaan, serta
     mengatur informasi properti dan kontak WhatsApp.

### Hubungan Antar-Project (Cross-Project Relationship)

Project ini adalah bagian dari arsitektur **3-repo terpisah** milik Tim
A26-CS214:

| Project                                          | Peran                                                       | Hubungan dengan `kost-umik-susi-fe`                                                                                                                               |
| ------------------------------------------------ | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`../kost-umik-be/`](../kost-umik-be/)           | Backend REST API (Express 5 + PostgreSQL Cloud SQL + GCS)   | **Sumber data & proxy utama** via `VITE_API_BASE_URL` (`/api/rooms`, `/api/rooms/popular`, `/api/rooms/:code`, `/api/property`, `/api/events`, `/api/chat`, `/api/price-options`, `/api/predict-price`, `/api/auth/*`, `/api/admin/*`). |
| [`../kost-umik-susi-ai/`](../kost-umik-susi-ai/) | Layanan AI FastAPI (Chatbot RAG, Intent, Harga, Clustering) | **Terhubung melalui backend (`kost-umik-be`)**; FE memanggil `/api/chat`, `/api/price-options`, dan `/api/predict-price` tanpa mengakses API key/model langsung. |

> [!NOTE] Jika `VITE_API_BASE_URL` dikosongkan, `src/services/api.js` otomatis
> berjalan dalam **mode simulasi lokal** menggunakan data dummy
> ([src/data/rooms.dummy.json](src/data/rooms.dummy.json) dan
> [src/data/property.dummy.json](src/data/property.dummy.json)) dengan banner
> pemberitahuan mode pengembangan. Khusus seksi **Kamar Paling Diminati**,
> peringkat tidak dibuat dari data simulasi.

---

## 2. Key Features

### Fitur Publik (Tanpa Login)

1. **Katalog Kamar Publik
   ([src/pages/CatalogPage.jsx](src/pages/CatalogPage.jsx)):**
   - Header lengket (_sticky_) menampilkan nama properti, label lokasi, lencana
     jumlah kamar tersedia, tautan **Prediksi Harga**, dan tombol **Bagikan**
     (modal QR).
   - Filter kamar berdasarkan **Status** (`available`, `occupied`,
     `unconfirmed`), **AC** (`true`/`false`), dan **Harga Maksimal** beserta
     tombol reset filter.
   - Penanganan status _loading_, _error_ (dengan tombol `Coba Lagi`), dan
     _empty state_ (membedakan hasil filter kosong vs. data memang kosong).
2. **Kamar Paling Diminati
   ([src/components/PopularRoomsSection.jsx](src/components/PopularRoomsSection.jsx)):**
   - Memanggil `GET /api/rooms/popular` yang bersumber hanya dari tabel acuan
     resmi (`popularity_reference`) yang disetujui pengelola.
   - Menampilkan lencana peringkat (`#1 Paling Diminati`, label `(Seri)` bila
     nilai sama), periode, dan sumber acuan; atau menampilkan pesan transparan
     bila data acuan belum tersedia.
3. **Kartu & Detail Kamar
   ([src/components/RoomCard.jsx](src/components/RoomCard.jsx),
   [src/pages/RoomDetailPage.jsx](src/pages/RoomDetailPage.jsx)):**
   - Foto sampul + _fallback_ ikon bila gambar kosong/gagal dimuat, galeri
     multi-foto interaktif
     ([src/components/RoomGallery.jsx](src/components/RoomGallery.jsx)),
     tombol Share QR detail kamar, pencatatan event `room_view`, serta
     pemisahan error jaringan vs. `404` (_Kamar Tidak Ditemukan_).
4. **CTA WhatsApp & Pelacakan Klik
   ([src/components/WhatsAppButton.jsx](src/components/WhatsAppButton.jsx)):**
   - Memprioritaskan `room.whatsapp_url` dari backend (atau fallback template
     properti `{kode}`/`{tipe}`), pesan dapat diedit sebelum dikirim, dan
     mengirim event `wa_click` ke `POST /api/events`.
5. **Bagikan Tautan & QR Code
   ([src/components/ShareQRModal.jsx](src/components/ShareQRModal.jsx)):**
   - Tersedia di Katalog (`/`) dan Detail Kamar (`/kamar/:code`), mencegah
     berbagi rute `/admin*`, mendukung salin tautan, bagikan ke WhatsApp, dan
     **Unduh QR** (PNG).
6. **Lokasi & Peta Kost
   ([src/components/LocationSection.jsx](src/components/LocationSection.jsx)):**
   - Alamat teks terpisah di luar peta, validasi koordinat, Google Maps iframe
     _lazy-load_, dan tombol **Buka di Google Maps**.
7. **Chatbot Asisten Kost
   ([src/components/ChatbotWidget.jsx](src/components/ChatbotWidget.jsx)):**
   - Widget chat mengambang di katalog yang memanggil `POST /api/chat`
     (gabungan fakta kamar aktual PostgreSQL + RAG Knowledge Base AI + fallback
     WhatsApp).
8. **Prediksi Harga Pasar Kost
   ([src/pages/PricePredictionPage.jsx](src/pages/PricePredictionPage.jsx)):**
   - Formulir estimasi harga pasar berbasis fitur & wilayah melalui
     `GET /api/price-options` dan `POST /api/predict-price` (tersedia di
     `/prediksi-harga` maupun di dalam panel admin `/admin/prediksi-harga`).
9. **Halaman 404 Catch-All
   ([src/pages/NotFoundPage.jsx](src/pages/NotFoundPage.jsx)):**
   - Menangani seluruh tautan tidak valid (`path="*"`) dengan pesan jelas dan
     tombol kembali ke katalog.

### Fitur Admin (Terproteksi Cookie Sesi)

10. **Login, Guard Sesi & Logout
    ([src/pages/LoginPage.jsx](src/pages/LoginPage.jsx),
    [src/components/AdminLayout.jsx](src/components/AdminLayout.jsx)):**
    - Autentikasi berbasis cookie `httpOnly` (`POST /api/auth/login`,
      `GET /api/auth/me`, `POST /api/auth/logout`) dengan proteksi rute via
      [src/utils/adminAuthGuard.js](src/utils/adminAuthGuard.js) dan penanganan
      otomatis sesi kedaluwarsa (`401`).
11. **Dashboard Ringkasan
    ([src/pages/DashboardPage.jsx](src/pages/DashboardPage.jsx)):**
    - Menampilkan total kamar aktif, tersedia, terisi, belum terkonfirmasi,
      daftar kamar yang perlu dikonfirmasi, dan waktu pembaruan terakhir dari
      `GET /api/admin/summary`.
12. **Kelola Data & Foto Kamar
    ([src/pages/AdminRoomsPage.jsx](src/pages/AdminRoomsPage.jsx),
    [src/components/RoomFormModal.jsx](src/components/RoomFormModal.jsx),
    [src/components/RoomPhotoManager.jsx](src/components/RoomPhotoManager.jsx)):**
    - CRUD kamar, ubah status cepat (`PATCH`), validasi form per field
      ([src/utils/adminValidation.js](src/utils/adminValidation.js)), pemilihan
      fasilitas & bantuan tipe AC otomatis, serta unggah/atur sampul/hapus foto.
13. **Pengaturan Properti & WhatsApp
    ([src/pages/AdminPropertyPage.jsx](src/pages/AdminPropertyPage.jsx)):**
    - Mengubah nama kost, alamat, koordinat, tautan peta, nomor WhatsApp resmi
      pengelola, dan template pesan WhatsApp (`GET`/`PUT /api/admin/property`).

---

## 3. Technology Stack

| Kategori   | Teknologi                              | Versi (`package.json` / `Dockerfile`) | Kegunaan                                                      |
| ---------- | -------------------------------------- | ------------------------------------- | ------------------------------------------------------------- |
| UI Library | React & React DOM                      | `^19.3.1`                             | Antarmuka SPA                                                 |
| Routing    | `react-router-dom`                     | `^7.18.7`                             | Client-side routing (`BrowserRouter`)                         |
| Styling    | Tailwind CSS & `@tailwindcss/vite`     | `^4.3.5`                              | Utility-first CSS (Tailwind v4)                               |
| Ikon       | `lucide-react`                         | `^1.82.0`                             | Ikon UI SVG                                                   |
| QR Code    | `qrcode.react`                         | `^4.2.0`                              | Render QR Code (`QRCodeCanvas`)                               |
| Build Tool | Vite & `@vitejs/plugin-react`          | `^8.4.0` / `^6.3.0`                   | Dev server & production bundler                               |
| Linter     | ESLint + React Hooks/Refresh plugins   | `^10.15.0`                            | Analisis statis JS/JSX ([eslint.config.js](eslint.config.js)) |
| Testing    | Node.js Test Runner (`node:test`)      | Built-in Node                         | Unit test helper utilitas (24 test)                           |
| Container  | `node:26-alpine` & `nginx:1.27-alpine` | Multi-stage Docker                    | Build static bundle & serving Cloud Run (`PORT=8080`)         |
| CI/CD      | GitHub Actions & Cloud Build           | `.github/workflows/*.yml`, `cloudbuild.yaml` | CI lint/test/build & CD otomatis ke Google Cloud Run    |

---

## 4. System Architecture

Aplikasi menggunakan arsitektur SPA React murni tanpa _global state library_
(memakai state lokal React per halaman/komponen). Komunikasi backend terbagi
menjadi tiga klien API: [src/services/api.js](src/services/api.js) (katalog
publik, kamar populer, chatbot, prediksi harga + fallback dummy),
[src/api/auth.js](src/api/auth.js) (autentikasi admin), dan
[src/api/admin.js](src/api/admin.js) (manajemen kamar, foto, ringkasan, dan
properti berbasis _HTTP-only cookie_).

```mermaid
flowchart LR
  User["Browser Pengguna / Admin"] -->|"HTTPS"| Nginx["Nginx 1.27 SPA (Cloud Run :8080)"]
  Nginx -->|"try_files -> index.html"| Router["React Router (src/App.jsx)"]
  Router -->|"Publik: /, /kamar/:code, /prediksi-harga"| PublicAPI["src/services/api.js"]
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

| Path                                       | Tipe      | Fungsi                                                                                                                                                              |
| ------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [index.html](index.html)                   | File      | Shell HTML utama (`lang="id"`, mount `#root`)                                                                                                                       |
| [package.json](package.json)               | File      | Dependensi React/Vite/Tailwind dan skrip npm                                                                                                                        |
| [vite.config.js](vite.config.js)           | File      | Konfigurasi Vite 8 + plugin React & Tailwind v4                                                                                                                     |
| [eslint.config.js](eslint.config.js)       | File      | Konfigurasi ESLint 10 (flat config)                                                                                                                                 |
| [Dockerfile](Dockerfile)                   | File      | Multi-stage build (`node:26-alpine` -> `nginx:1.27-alpine`)                                                                                                         |
| [nginx.conf.template](nginx.conf.template) | File      | Template Nginx SPA routing & caching `/assets/`                                                                                                                     |
| [cloudbuild.yaml](cloudbuild.yaml)         | File      | Pipeline Google Cloud Build                                                                                                                                         |
| [.github/workflows/](.github/workflows/)   | Direktori | Workflow GitHub Actions CI (`ci.yml`) & CD Cloud Run (`cd.yml`)                                                                                                     |
| [docs/testing/](docs/testing/)             | Direktori | Template laporan pengujian internal & catatan demo PIC UMKM ([laporan-pengujian-dan-demo.md](docs/testing/laporan-pengujian-dan-demo.md))                           |
| [src/api/](src/api/)                       | Direktori | Klien API autentikasi ([auth.js](src/api/auth.js)) & admin ([admin.js](src/api/admin.js))                                                                           |
| [src/components/](src/components/)         | Direktori | Komponen UI (`RoomCard`, `PopularRoomsSection`, `RoomGallery`, `WhatsAppButton`, `ShareQRModal`, `LocationSection`, `ChatbotWidget`, `AdminLayout`, `RoomFormModal`, `RoomPhotoManager`) |
| [src/data/](src/data/)                     | Direktori | Data simulasi offline ([rooms.dummy.json](src/data/rooms.dummy.json), [property.dummy.json](src/data/property.dummy.json))                                          |
| [src/pages/](src/pages/)                   | Direktori | Halaman rute (`CatalogPage`, `RoomDetailPage`, `PricePredictionPage`, `LoginPage`, `DashboardPage`, `AdminRoomsPage`, `AdminPropertyPage`, `NotFoundPage`)          |
| [src/services/](src/services/)             | Direktori | Klien REST API publik, kamar populer, chatbot, prediksi harga, & event tracking ([api.js](src/services/api.js))                                                     |
| [src/utils/](src/utils/)                   | Direktori | Helper murni & unit test (`normalizeRoom`, `popularRooms`, `summarizeRooms`, `adminAuthGuard`, `adminError`, `adminValidation`, `roomAcHelper`)                     |

---

## 6. Module & Feature Mapping

| Fitur / Modul             | File Implementasi                                                                                                                                                           | Tanggung Jawab & Alur Antar-File                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Entry & Routing           | [src/main.jsx](src/main.jsx), [src/App.jsx](src/App.jsx), [src/pages/NotFoundPage.jsx](src/pages/NotFoundPage.jsx)                                                          | Mount React 19, rute publik (`/`, `/kamar/:code`, `/prediksi-harga`), rute admin (`/admin/*`), dan fallback `*`.  |
| Katalog, Populer & Filter | [src/pages/CatalogPage.jsx](src/pages/CatalogPage.jsx), [src/components/PopularRoomsSection.jsx](src/components/PopularRoomsSection.jsx), [src/components/RoomCard.jsx](src/components/RoomCard.jsx) | Memuat properti, kamar populer (`getPopularRooms`), dan daftar kamar (`getRooms(filters)`).                       |
| Detail Kamar & Galeri     | [src/pages/RoomDetailPage.jsx](src/pages/RoomDetailPage.jsx), [src/components/RoomGallery.jsx](src/components/RoomGallery.jsx)                                              | Memuat detail kamar (`getRoomByCode`), mencatat `room_view`, carousel foto, Share QR, dan CTA WhatsApp.           |
| WhatsApp, Share QR & Peta | [src/components/WhatsAppButton.jsx](src/components/WhatsAppButton.jsx), [src/components/ShareQRModal.jsx](src/components/ShareQRModal.jsx), [src/components/LocationSection.jsx](src/components/LocationSection.jsx) | Tautan `wa.me` + tracking `wa_click`, modal QR Code + unduh PNG, serta pratinjau Google Maps.                     |
| Chatbot & Prediksi Harga  | [src/components/ChatbotWidget.jsx](src/components/ChatbotWidget.jsx), [src/pages/PricePredictionPage.jsx](src/pages/PricePredictionPage.jsx), [src/services/api.js](src/services/api.js) | Proxy pertanyaan chat (`/api/chat`) dan estimasi harga pasar (`/api/price-options`, `/api/predict-price`).        |
| Portal Admin Terproteksi  | [src/pages/LoginPage.jsx](src/pages/LoginPage.jsx), [src/components/AdminLayout.jsx](src/components/AdminLayout.jsx), [src/pages/DashboardPage.jsx](src/pages/DashboardPage.jsx), [src/pages/AdminRoomsPage.jsx](src/pages/AdminRoomsPage.jsx), [src/pages/AdminPropertyPage.jsx](src/pages/AdminPropertyPage.jsx) | Login/logout cookie sesi, guard `getCurrentAdmin`, dashboard ringkasan, CRUD kamar + foto, dan pengaturan properti. |
| Unit Tests                | `src/utils/*.test.js`                                                                                                                                                       | 24 unit test `node:test` untuk normalisasi kamar, kamar populer, ringkasan, validasi form, dan auth guard.        |

---

## 7. Application Workflow

1. **Alur Pencarian Calon Penghuni:**
   - Pengguna membuka `/` → `CatalogPage` memuat `getPropertySettings()`,
     `getPopularRooms()`, dan `getRooms(filters)`.
   - Pengguna dapat melihat seksi **Kamar Paling Diminati**, menyaring daftar
     kamar, bertanya ke `ChatbotWidget`, atau membuka `/prediksi-harga`.
   - Saat menekan kartu kamar menuju `/kamar/:code`, `RoomDetailPage` memuat
     detail kamar, mencatat `room_view`, lalu pengguna dapat melihat galeri,
     membagikan tautan/QR, atau menghubungi pengelola via WhatsApp (`wa_click`).
2. **Alur Pengelolaan Admin:**
   - Admin membuka `/admin/login` → `login()` mengirim `POST /api/auth/login`
     (`credentials: 'include'`) → navigasi ke `/admin`.
   - `AdminLayout` memverifikasi sesi via `GET /api/auth/me` dan menyediakan
     navigasi ke Dashboard (`/admin`), Kelola Kamar (`/admin/kamar`), Properti
     (`/admin/properti`), Prediksi Harga (`/admin/prediksi-harga`), serta Logout.

---

## 8. API Integration

Seluruh endpoint di bawah mengarah ke `kost-umik-be` melalui
`VITE_API_BASE_URL`:

| Method   | Endpoint                              | Fungsi & Lokasi                                                    | Credentials                   |
| -------- | ------------------------------------- | ------------------------------------------------------------------ | ----------------------------- |
| `GET`    | `/api/rooms`                          | `getRooms` ([src/services/api.js](src/services/api.js))            | Tidak                         |
| `GET`    | `/api/rooms/popular`                  | `getPopularRooms` ([src/services/api.js](src/services/api.js))     | Tidak                         |
| `GET`    | `/api/rooms/:code`                    | `getRoomByCode` ([src/services/api.js](src/services/api.js))       | Tidak                         |
| `GET`    | `/api/property`                       | `getPropertySettings` ([src/services/api.js](src/services/api.js)) | Tidak                         |
| `POST`   | `/api/events`                         | `trackRoomEvent` ([src/services/api.js](src/services/api.js))      | `include` (`keepalive: true`) |
| `POST`   | `/api/chat`                           | `sendChatMessage` ([src/services/api.js](src/services/api.js))     | Tidak                         |
| `GET`    | `/api/price-options`                  | `getPriceOptions` ([src/services/api.js](src/services/api.js))     | Tidak                         |
| `POST`   | `/api/predict-price`                  | `predictRoomPrice` ([src/services/api.js](src/services/api.js))    | Tidak                         |
| `POST`   | `/api/auth/login`                     | `login` ([src/api/auth.js](src/api/auth.js))                       | `include`                     |
| `POST`   | `/api/auth/logout`                    | `logout` ([src/api/auth.js](src/api/auth.js))                      | `include`                     |
| `GET`    | `/api/auth/me`                        | `getCurrentAdmin` ([src/api/auth.js](src/api/auth.js))             | `include`                     |
| `GET`    | `/api/admin/summary`                  | `getAdminSummary` ([src/api/admin.js](src/api/admin.js))           | `include`                     |
| `GET`    | `/api/admin/facilities`               | `getAdminFacilities` ([src/api/admin.js](src/api/admin.js))        | `include`                     |
| `GET/POST/PUT/DELETE` | `/api/admin/rooms(/:id)` | `getAdminRooms`, `createAdminRoom`, `updateAdminRoom`, `deleteAdminRoom` ([src/api/admin.js](src/api/admin.js)) | `include` |
| `PATCH`  | `/api/admin/rooms/:id/status`         | `updateRoomStatus` ([src/api/admin.js](src/api/admin.js))          | `include`                     |
| `POST/PATCH/DELETE` | `/api/admin/rooms/:id/photos(/:photoId)` | `uploadRoomPhotos`, `updateRoomPhoto`, `deleteRoomPhoto` ([src/api/admin.js](src/api/admin.js)) | `include` |
| `GET/PUT` | `/api/admin/property`                | `getAdminProperty`, `updateAdminProperty` ([src/api/admin.js](src/api/admin.js)) | `include` |

---

## 9. Configuration & Environment

| Variabel             | Lokasi Penggunaan                                                                                                                                             | Default                                                                                       | Fungsi                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `VITE_API_BASE_URL`  | [.env.example](.env.example), [src/services/api.js](src/services/api.js), [src/api/auth.js](src/api/auth.js), [src/api/admin.js](src/api/admin.js), [Dockerfile](Dockerfile) | `""` di `services/api.js` (mode dummy); `'http://localhost:3000'` di `api/auth.js` & `api/admin.js` | Base URL REST API `kost-umik-be` (disuntikkan saat build Vite) |
| `PORT`               | [Dockerfile](Dockerfile), [nginx.conf.template](nginx.conf.template)                                                                                          | `8080`                                                                                        | Port listen Nginx di dalam container                           |
| `_VITE_API_BASE_URL` | [cloudbuild.yaml](cloudbuild.yaml)                                                                                                                            | Substitusi Cloud Build                                                                        | Argumen build Docker untuk `VITE_API_BASE_URL`                 |
| `_IMAGE`             | [cloudbuild.yaml](cloudbuild.yaml)                                                                                                                            | Substitusi Cloud Build                                                                        | Tag image tujuan pada Cloud Build                              |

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

# Menjalankan seluruh unit test utilitas (Node built-in test runner)
node --test src/utils/*.test.js

# Build & jalankan container Docker lokal
docker build --build-arg VITE_API_BASE_URL="" -t kost-umik-susi-fe .
docker run -p 8080:8080 kost-umik-susi-fe
```

---

## 12. Important Files & Entry Points

- [index.html](index.html) & [src/main.jsx](src/main.jsx) — Entry point HTML dan
  React DOM.
- [src/App.jsx](src/App.jsx) — Tabel rute publik, admin terproteksi, dan 404.
- [src/services/api.js](src/services/api.js) — Klien API publik, kamar populer,
  chatbot, prediksi harga, mode fallback dummy, dan pelacakan event.
- [src/api/auth.js](src/api/auth.js) & [src/api/admin.js](src/api/admin.js) —
  Klien autentikasi & pengelolaan admin.
- [src/utils/normalizeRoom.js](src/utils/normalizeRoom.js) &
  [src/utils/popularRooms.js](src/utils/popularRooms.js) — Adapter normalisasi
  kamar & peringkat kamar paling diminati.
- [docs/testing/laporan-pengujian-dan-demo.md](docs/testing/laporan-pengujian-dan-demo.md)
  — Catatan pengujian internal dan demo PIC UMKM.
- [Dockerfile](Dockerfile), [nginx.conf.template](nginx.conf.template),
  [cloudbuild.yaml](cloudbuild.yaml), dan `.github/workflows/` — Pipeline
  container dan CI/CD Cloud Run.

---

## 13. Known Limitations & Technical Notes

1. **Data Acuan Kamar Paling Diminati:** Seksi **Kamar Paling Diminati** sudah
   terintegrasi dengan `GET /api/rooms/popular`, namun daftar kamar baru akan
   tampil setelah tabel `popularity_reference` diisi data acuan resmi yang
   disetujui pengelola/PIC. Bila kosong, UI menampilkan pemberitahuan transparan
   tanpa data buatan.
2. **Helper User Admin Belum Digunakan:** Fungsi `createAdmin` dan `listAdmins`
   di [src/api/auth.js](src/api/auth.js) belum dipakai di UI dan endpoint
   `/api/admin/users` belum tersedia di `kost-umik-be`.
3. **Klien HTTP:** Permintaan jaringan masih menggunakan `fetch` bawaan browser
   (belum menggunakan Axios).
4. **Inkonsistensi Fallback `VITE_API_BASE_URL`:** `src/services/api.js`
   fallback ke `""` (mode data dummy), sedangkan `src/api/auth.js` dan
   `src/api/admin.js` fallback ke `'http://localhost:3000'`.
5. **Skrip `test` di `package.json`:** Unit test dijalankan melalui
   `node --test src/utils/*.test.js` (juga dijalankan otomatis pada workflow CI
   GitHub Actions).
