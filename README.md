# Kost Umik Susi — Frontend Katalog Online (`kost-umik-susi-fe`)

Aplikasi web _mobile-first_ (Single Page Application) untuk **Katalog Online
Kamar Kost Umik Susi** di Surabaya (Area Kampus UPN Surabaya), dikembangkan oleh
**Tim Capstone A26-CS214** (Asah 2026).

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
- **Tujuan & Ruang Lingkup:** Menyediakan antarmuka publik untuk melihat kamar
  terverifikasi Kost Umik Susi secara _real-time_ (status, harga bulanan,
  fasilitas, galeri foto, lokasi peta, dan tautan WhatsApp) tanpa perlu login,
  serta portal admin dasar (`/admin/login` dan `/admin`) untuk pengelola.
- **Target Pengguna:**
  1. **Calon Penghuni (Publik / Mahasiswa sekitar UPN Surabaya):** Mencari
     kamar, memfilter berdasarkan status/AC/harga maksimal, melihat foto &
     fasilitas kamar, membagikan QR/tautan, serta menghubungi pengelola via
     WhatsApp.
  2. **Pengelola / Admin:** Masuk ke portal admin untuk memantau ringkasan kamar
     (dan pengelolaan kamar yang direncanakan pada `/admin/kamar`).

### Hubungan Antar-Project (Cross-Project Relationship)

Di dalam workspace `asah-capstone/`, project ini adalah bagian dari arsitektur
**3-repo terpisah** milik Tim A26-CS214:

| Project                                            | Peran                                                            | Hubungan dengan `kost-umik-susi-fe`                                                                                              |
| -------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| [`../kost-umik-be/`](../kost-umik-be/)             | Backend REST API (Express 5 + PostgreSQL)                        | **Sumber data utama** via `VITE_API_BASE_URL` (`/api/rooms`, `/api/rooms/:code`, `/api/property`, `/api/events`, `/api/auth/*`). |
| [`../kost-umik-susi-ai/`](../kost-umik-susi-ai/)   | Layanan AI FastAPI (Chatbot RAG, Intent, Harga, Clustering)      | **Belum terhubung** secara langsung; saat ini belum ada UI chatbot maupun pemanggilan endpoint AI di codebase FE ini.            |
| [`../asah-capstone-kost/`](../asah-capstone-kost/) | Implementasi referensi terpadu (Next.js + Firestore + Vertex AI) | **Independen** — tidak ada ketergantungan kode atau runtime dengan repo ini.                                                     |

> [!NOTE] Jika `VITE_API_BASE_URL` dikosongkan, `src/services/api.js` otomatis
> berjalan dalam **mode simulasi lokal** menggunakan data dummy
> ([src/data/rooms.dummy.json](src/data/rooms.dummy.json) dan
> [src/data/property.dummy.json](src/data/property.dummy.json)), dan banner
> pemberitahuan mode pengembangan ditampilkan di halaman katalog.

---

## 2. Key Features

### Fitur Publik (Tanpa Login)

1. **Katalog Kamar Publik
   ([src/pages/CatalogPage.jsx](src/pages/CatalogPage.jsx)):**
   - Header lengket (_sticky_) menampilkan nama properti, label lokasi
     (`Area Kampus UPN Surabaya`), lencana jumlah kamar tersedia (`sm+`), dan
     tombol **Bagikan** (modal QR).
   - Filter kamar berdasarkan **Status** (`available`, `occupied`,
     `unconfirmed`), **AC** (`true`/`false`), dan **Harga Maksimal** (`600000`,
     `750000`, `850000`, `1000000` IDR) beserta tombol reset filter.
   - Penanganan status _loading_, _error_ (dengan tombol `Coba Lagi`), dan
     _empty state_ (membedakan hasil filter kosong vs. data memang kosong).
2. **Kartu Kamar ([src/components/RoomCard.jsx](src/components/RoomCard.jsx)):**
   - Menampilkan foto sampul dengan _fallback_ ikon jika gambar gagal dimuat,
     lencana status & kode kamar, indikator bangunan
     (`Bangunan depan/belakang`), lencana AC, format harga Rupiah
     (`Intl.NumberFormat('id-ID')`), serta hingga 3 tag fasilitas (+ indikator
     `+N lainnya`).
3. **Halaman Detail Kamar
   ([src/pages/RoomDetailPage.jsx](src/pages/RoomDetailPage.jsx)):**
   - Galeri multi-foto interaktif
     ([src/components/RoomGallery.jsx](src/components/RoomGallery.jsx)) dengan
     pengurutan `sort_order`, navigasi prev/next, indikator `1 / N`, _thumbnail
     strip_, dan _fallback_ per indeks gambar.
   - Mengirim _event_ analitik `room_view` secara _fire-and-forget_ saat halaman
     dimuat.
   - Penanganan eksplisit status _loading_, _error_ jaringan/server, dan kamar
     tidak ditemukan (`404` — _Kamar Tidak Ditemukan_).
   - Bar bawah lengket dengan CTA WhatsApp
     ([src/components/WhatsAppButton.jsx](src/components/WhatsAppButton.jsx)).
4. **CTA WhatsApp & Pelacakan Klik
   ([src/components/WhatsAppButton.jsx](src/components/WhatsAppButton.jsx)):**
   - Memprioritaskan `room.whatsapp_url` dari backend; jika tidak ada, membentuk
     tautan `https://wa.me/{phone}?text=...` dari `wa_message_template` milik
     properti (mengganti `{kode}`, `{tipe}`, `{code}`, `{room_type}`).
   - Mengirim _event_ `wa_click` ke `POST /api/events` saat diklik.
5. **Bagikan Tautan & QR Code
   ([src/components/ShareQRModal.jsx](src/components/ShareQRModal.jsx)):**
   - Tersedia di Katalog (`/`) dan Detail Kamar (`/kamar/:code`), mencegah
     berbagi rute `/admin*`.
   - Menampilkan QR Code (`QRCodeCanvas`), tombol salin tautan, bagikan ke
     WhatsApp, dan **Unduh QR** dalam format PNG.
6. **Lokasi & Peta Kost
   ([src/components/LocationSection.jsx](src/components/LocationSection.jsx)):**
   - Menampilkan alamat teks di luar peta, memvalidasi koordinat
     `latitude`/`longitude`, menyematkan Google Maps iframe secara _lazy-load_,
     serta menyediakan tombol eksternal **Buka di Google Maps**.

### Fitur Admin (Sebagian / Tahap Awal)

7. **Login Admin ([src/pages/LoginPage.jsx](src/pages/LoginPage.jsx)):**
   - Form email + password dengan tombol lihat/sembunyikan password, alert error
     (`role="alert"`), dan login berbasis cookie sesi (`credentials: 'include'`)
     ke `/api/auth/login`.
8. **Dashboard Ringkasan Admin
   ([src/pages/DashboardPage.jsx](src/pages/DashboardPage.jsx)):**
   - Menampilkan 4 kartu metrik (`Total Kamar Aktif`, `Tersedia`, `Terisi`,
     `Belum Terkonfirmasi`) dan tanggal pembaruan terakhir via
     [src/utils/summarizeRooms.js](src/utils/summarizeRooms.js). _(Catatan: saat
     ini masih memakai `const rooms = []` sambil menunggu integrasi endpoint
     admin.)_
9. **Placeholder Kelola Kamar (`/admin/kamar`):**
   - Ditangani komponen `Placeholder` di [src/App.jsx](src/App.jsx).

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
| Testing    | Node.js Test Runner (`node:test`)      | Built-in Node                         | Unit test helper utilitas                                     |
| Container  | `node:26-alpine` & `nginx:1.27-alpine` | Multi-stage Docker                    | Build static bundle & serving Cloud Run (`PORT=8080`)         |
| CI/CD      | Google Cloud Build                     | [cloudbuild.yaml](cloudbuild.yaml)    | Build & push container image                                  |

---

## 4. System Architecture

Aplikasi menggunakan arsitektur SPA React murni tanpa _global state library_
(menggunakan state lokal `useState`/`useEffect` per halaman/komponen).
Komunikasi backend terbagi menjadi dua klien API:
[src/services/api.js](src/services/api.js) (katalog publik + _fallback_ dummy
lokal) dan [src/api/auth.js](src/api/auth.js) (autentikasi admin berbasis
_HTTP-only cookie_).

```mermaid
flowchart LR
  User["Browser Pengguna / Admin"] -->|"HTTP/HTTPS"| Nginx["Nginx 1.27 SPA (Port 8080)"]
  Nginx -->|"try_files -> index.html"| Router["React Router (src/App.jsx)"]
  Router -->|"Rute Publik / & /kamar/:code"| PublicAPI["src/services/api.js"]
  Router -->|"Rute Admin /admin/login"| AuthAPI["src/api/auth.js"]
  PublicAPI -->|"VITE_API_BASE_URL terisi"| BE["kost-umik-be REST API"]
  PublicAPI -->|"VITE_API_BASE_URL kosong"| Dummy["src/data/*.dummy.json"]
  AuthAPI -->|"credentials: include (Cookie)"| BE
```

> [!IMPORTANT] [nginx.conf.template](nginx.conf.template) **tidak** melakukan
> _reverse-proxy_ ke `/api`. Browser memanggil `VITE_API_BASE_URL` secara
> langsung, sehingga backend wajib mengaktifkan CORS dengan `credentials: true`.

---

## 5. Project Directory Structure

| Path                                       | Tipe      | Fungsi                                                                                                                     |
| ------------------------------------------ | --------- | -------------------------------------------------------------------------------------------------------------------------- |
| [index.html](index.html)                   | File      | Shell HTML utama (`lang="id"`, mount `#root`)                                                                              |
| [package.json](package.json)               | File      | Dependensi React/Vite/Tailwind dan skrip npm                                                                               |
| [vite.config.js](vite.config.js)           | File      | Konfigurasi Vite 8 + plugin React & Tailwind v4                                                                            |
| [eslint.config.js](eslint.config.js)       | File      | Konfigurasi ESLint 10 (flat config)                                                                                        |
| [Dockerfile](Dockerfile)                   | File      | Multi-stage build (`node:26-alpine` -> `nginx:1.27-alpine`)                                                                |
| [nginx.conf.template](nginx.conf.template) | File      | Template Nginx SPA routing & caching `/assets/`                                                                            |
| [cloudbuild.yaml](cloudbuild.yaml)         | File      | Pipeline Google Cloud Build untuk build & push image                                                                       |
| [.env.example](.env.example)               | File      | Contoh variabel environment (`VITE_API_BASE_URL`)                                                                          |
| [public/](public/)                         | Direktori | Aset statis publik (`favicon.svg`, `icons.svg`)                                                                            |
| [src/api/](src/api/)                       | Direktori | Klien API autentikasi admin ([auth.js](src/api/auth.js))                                                                   |
| [src/components/](src/components/)         | Direktori | Komponen UI modular (`RoomCard`, `RoomGallery`, `WhatsAppButton`, `ShareQRModal`, `LocationSection`)                       |
| [src/data/](src/data/)                     | Direktori | Data simulasi offline ([rooms.dummy.json](src/data/rooms.dummy.json), [property.dummy.json](src/data/property.dummy.json)) |
| [src/pages/](src/pages/)                   | Direktori | Halaman rute aplikasi (`CatalogPage`, `RoomDetailPage`, `LoginPage`, `DashboardPage`)                                      |
| [src/services/](src/services/)             | Direktori | Klien REST API publik & _event tracking_ ([api.js](src/services/api.js))                                                   |
| [src/utils/](src/utils/)                   | Direktori | Utilitas normalisasi/agregasi data beserta unit test (`*.test.js`)                                                         |

---

## 6. Module & Feature Mapping

| Fitur / Modul           | File Implementasi                                                                                                                                                                                                        | Tanggung Jawab & Alur Antar-File                                                                                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Entry & Routing         | [src/main.jsx](src/main.jsx), [src/App.jsx](src/App.jsx), [src/index.css](src/index.css)                                                                                                                                 | Mount React 19, memuat Tailwind v4, mendefinisikan rute `/`, `/kamar/:code`, `/admin/login`, `/admin`, dan `/admin/kamar`.                                                              |
| Katalog & Filter        | [src/pages/CatalogPage.jsx](src/pages/CatalogPage.jsx), [src/services/api.js](src/services/api.js), [src/utils/normalizeRoom.js](src/utils/normalizeRoom.js), [src/components/RoomCard.jsx](src/components/RoomCard.jsx) | `CatalogPage` mengambil properti & kamar via `getRooms(filters)`; jika mode dummy, `filterRooms()` & `normalizeRoom()` menyaring dan menyeragamkan data sebelum dirender di `RoomCard`. |
| Detail Kamar & Galeri   | [src/pages/RoomDetailPage.jsx](src/pages/RoomDetailPage.jsx), [src/components/RoomGallery.jsx](src/components/RoomGallery.jsx)                                                                                           | Mengambil detail kamar via `getRoomByCode(code)`, mencatat event `room_view`, dan merender carousel foto.                                                                               |
| WhatsApp & Pelacakan    | [src/components/WhatsAppButton.jsx](src/components/WhatsAppButton.jsx), [src/services/api.js](src/services/api.js)                                                                                                       | Membentuk tautan `wa.me` dari `room.whatsapp_url` atau `getPropertySettings()`, lalu memanggil `trackRoomEvent(code, 'wa_click')`.                                                      |
| Share QR & Peta Lokasi  | [src/components/ShareQRModal.jsx](src/components/ShareQRModal.jsx), [src/components/LocationSection.jsx](src/components/LocationSection.jsx)                                                                             | Render QR Code + unduh PNG; validasi koordinat & embed Google Maps.                                                                                                                     |
| Login & Dashboard Admin | [src/pages/LoginPage.jsx](src/pages/LoginPage.jsx), [src/api/auth.js](src/api/auth.js), [src/pages/DashboardPage.jsx](src/pages/DashboardPage.jsx), [src/utils/summarizeRooms.js](src/utils/summarizeRooms.js)           | `AdminLoginRoute` di `App.jsx` mengarahkan sukses login ke `/admin`; `DashboardPage` menghitung statistik lewat `summarizeRooms()`.                                                     |
| Unit Tests              | [src/utils/normalizeRoom.test.js](src/utils/normalizeRoom.test.js), [src/utils/summarizeRooms.test.js](src/utils/summarizeRooms.test.js)                                                                                 | Pengujian fungsi normalisasi, filter, dan ringkasan kamar dengan `node:test`.                                                                                                           |

---

## 7. Application Workflow

1. **Alur Pencarian Calon Penghuni:**
   - Pengguna membuka `/` → `CatalogPage` memanggil `getPropertySettings()` dan
     `getRooms(filters)` secara paralel.
   - Pengguna memilih filter status/AC/harga maksimal → daftar kamar diperbarui
     → pengguna menekan salah satu `RoomCard` menuju `/kamar/:code`.
   - `RoomDetailPage` memuat detail kamar dan mengirim `POST /api/events`
     (`room_view`), lalu pengguna dapat melihat galeri, membuka modal QR, atau
     menekan CTA WhatsApp (`wa_click` + buka `wa.me`).
2. **Alur Login Admin:**
   - Admin membuka `/admin/login` → memasukkan email & password →
     `src/api/auth.js#login` mengirim `POST /api/auth/login` dengan
     `credentials: 'include'`.
   - Backend menetapkan cookie sesi HTTP-only dan frontend menavigasi ke
     `/admin`.

---

## 8. API Integration

Seluruh endpoint di bawah mengarah ke `kost-umik-be` melalui
`VITE_API_BASE_URL`:

| Method | Endpoint           | Parameter / Body                                | Fungsi & Lokasi                                                    | Credentials                   | Dipanggil Oleh                                            |
| ------ | ------------------ | ----------------------------------------------- | ------------------------------------------------------------------ | ----------------------------- | --------------------------------------------------------- |
| `GET`  | `/api/rooms`       | Query: `status`, `ac`, `min_price`, `max_price` | [src/services/api.js](src/services/api.js) (`getRooms`)            | Tidak                         | `CatalogPage.jsx`                                         |
| `GET`  | `/api/rooms/:code` | Path: `:code`                                   | [src/services/api.js](src/services/api.js) (`getRoomByCode`)       | Tidak                         | `RoomDetailPage.jsx`                                      |
| `GET`  | `/api/property`    | —                                               | [src/services/api.js](src/services/api.js) (`getPropertySettings`) | Tidak                         | `CatalogPage.jsx`, `WhatsAppButton.jsx`                   |
| `POST` | `/api/events`      | `{ room_code, event_type }`                     | [src/services/api.js](src/services/api.js) (`trackRoomEvent`)      | `include` (`keepalive: true`) | `RoomDetailPage.jsx`, `WhatsAppButton.jsx`                |
| `POST` | `/api/auth/login`  | `{ email, password }`                           | [src/api/auth.js](src/api/auth.js) (`login`)                       | `include`                     | `LoginPage.jsx`                                           |
| `POST` | `/api/auth/logout` | —                                               | [src/api/auth.js](src/api/auth.js) (`logout`)                      | `include`                     | _(Belum dipakai di UI)_                                   |
| `GET`  | `/api/auth/me`     | —                                               | [src/api/auth.js](src/api/auth.js) (`getCurrentAdmin`)             | `include`                     | _(Belum dipakai di UI)_                                   |
| `POST` | `/api/admin/users` | `{ email, password }`                           | [src/api/auth.js](src/api/auth.js) (`createAdmin`)                 | `include`                     | _(Belum dipakai di UI; belum tersedia di `kost-umik-be`)_ |
| `GET`  | `/api/admin/users` | —                                               | [src/api/auth.js](src/api/auth.js) (`listAdmins`)                  | `include`                     | _(Belum dipakai di UI; belum tersedia di `kost-umik-be`)_ |

---

## 9. Configuration & Environment

| Variabel             | Lokasi Penggunaan                                                                                                                      | Default                                                                            | Fungsi                                                         |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `VITE_API_BASE_URL`  | [.env.example](.env.example), [src/services/api.js](src/services/api.js), [src/api/auth.js](src/api/auth.js), [Dockerfile](Dockerfile) | `""` di `services/api.js` (mode dummy); `'http://localhost:3000'` di `api/auth.js` | Base URL REST API `kost-umik-be` (disuntikkan saat build Vite) |
| `PORT`               | [Dockerfile](Dockerfile), [nginx.conf.template](nginx.conf.template)                                                                   | `8080`                                                                             | Port listen Nginx di dalam container                           |
| `_VITE_API_BASE_URL` | [cloudbuild.yaml](cloudbuild.yaml)                                                                                                     | Substitusi Cloud Build                                                             | Argumen build Docker untuk `VITE_API_BASE_URL`                 |
| `_IMAGE`             | [cloudbuild.yaml](cloudbuild.yaml)                                                                                                     | Substitusi Cloud Build                                                             | Tag image tujuan pada Cloud Build                              |

---

## 10. Installation & Setup.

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

# Menjalankan unit test utilitas (Node built-in test runner)
node --test src/utils/*.test.js

# Build & jalankan container Docker lokal
docker build --build-arg VITE_API_BASE_URL="" -t kost-umik-susi-fe .
docker run -p 8080:8080 kost-umik-susi-fe
```

---

## 12. Important Files & Entry Points

- [index.html](index.html) & [src/main.jsx](src/main.jsx) — Entry point HTML dan
  React DOM.
- [src/App.jsx](src/App.jsx) — Tabel rute publik dan admin.
- [src/services/api.js](src/services/api.js) — Klien API publik, mode fallback
  dummy, dan pelacakan event.
- [src/api/auth.js](src/api/auth.js) — Klien autentikasi & manajemen admin.
- [src/utils/normalizeRoom.js](src/utils/normalizeRoom.js) — Adapter normalisasi
  struktur kamar API vs. dummy JSON.
- [Dockerfile](Dockerfile), [nginx.conf.template](nginx.conf.template),
  [cloudbuild.yaml](cloudbuild.yaml) — Pipeline container dan Cloud Build.

---

## 13. Known Limitations & Technical Notes

1. **Dashboard Admin Belum Terhubung ke API:**
   [src/pages/DashboardPage.jsx](src/pages/DashboardPage.jsx) masih menggunakan
   `const rooms = []` (dengan komentar
   `// shortcut: data sengaja kosong, ambil dari API admin setelah kontraknya disepakati`).
2. **Belum Ada Proteksi Rute Admin:** Rute `/admin` dan `/admin/kamar` di
   [src/App.jsx](src/App.jsx) belum memanggil `getCurrentAdmin()` untuk
   memblokir akses tanpa login; tombol _logout_ juga belum terpasang di UI.
3. **Helper Admin Tidak Terpakai & Kontrak Belum Sinkron:** `logout`,
   `getCurrentAdmin`, `createAdmin`, dan `listAdmins` di
   [src/api/auth.js](src/api/auth.js) belum dipanggil di UI, dan endpoint
   `/api/admin/users` belum tersedia di `kost-umik-be`.
4. **Halaman Kelola Kamar Masih Placeholder:** Rute `/admin/kamar` masih
   merender komponen statis `Placeholder`.
5. **Tidak Ada Rute 404 Catch-All:** Hanya `/kamar/:code` yang memiliki tampilan
   _not found_; rute acak lain tidak menampilkan halaman 404 khusus.
6. **Inkonsistensi Fallback `VITE_API_BASE_URL`:** `src/services/api.js`
   fallback ke `""` (data dummy), sedangkan `src/api/auth.js` fallback ke
   `'http://localhost:3000'`.
7. **Inkonsistensi Styling Halaman Login:**
   [src/pages/LoginPage.jsx](src/pages/LoginPage.jsx) menggunakan inline
   `styles` object, berbeda dengan halaman lain yang memakai Tailwind CSS.
8. **Belum Ada Integrasi Chatbot AI:** Meskipun terdapat repo
   `kost-umik-susi-ai`, belum ada komponen UI chatbot atau pemanggilan
   `/api/chat` di frontend ini.
9. **Skrip `test` Belum Terdaftar di `package.json`:** Unit test dijalankan
   manual melalui `node --test src/utils/*.test.js` dan konfigurasi ESLint belum
   memisahkan global Node untuk file `*.test.js`.
