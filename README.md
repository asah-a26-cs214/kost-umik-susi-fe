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
  "Biru"** tanpa login untuk melihat katalog aktif **20 kamar terverifikasi
  (`A-1`–`A-4` dan `B-1`–`B-16`; kamar lama `C`/`D` dinonaktifkan)** Kost Umik
  Susi secara _real-time_ (pencarian kamar dengan kalimat, status, perkiraan
  tanggal tersedia `available_from`, harga bulanan, fasilitas kamar terpisah
  dari fasilitas bersama, galeri foto, kamar **Paling banyak ditanyakan** 30
  hari, halaman **Biaya & Aturan** + FAQ, pratinjau peta OSM lokal, widget chat
  asisten v5, prediksi harga pasar, halaman "Kamar tidak ditemukan" + `noindex`,
  dan tautan WhatsApp), serta portal admin terproteksi (`/admin/login`,
  `/admin`, `/admin/kamar`, `/admin/kamar/baru`, `/admin/kamar/:code`,
  `/admin/ringkasan`, `/admin/indikator`, `/admin/chatbot`, `/admin/faq`,
  `/admin/perawatan`, `/admin/bagikan`, `/admin/poster`, `/admin/lab-promosi`,
  `/admin/analisis-tunggakan`, `/admin/properti`, `/admin/prediksi-harga`,
  `/admin/panduan`, `/admin/lainnya`) untuk pengelola.
- **Target Pengguna:**
  1. **Calon Penghuni (Publik / Mahasiswa sekitar UPN Surabaya):** Mencari kamar
     dengan kalimat alami atau saringan cepat (`?tersedia=1`), melihat kamar
     paling banyak ditanyakan, memeriksa tanggal perkiraan tersedia kamar
     terisi, membaca halaman Biaya & Aturan dan fasilitas bersama kost, melihat
     detail & galeri foto kamar, pratinjau peta lokasi, bertanya lewat widget
     chat asisten, memeriksa estimasi harga pasar, membagikan tautan/QR, serta
     menghubungi pengelola via WhatsApp.
  2. **Pengelola / Admin:** Masuk ke portal admin v5 untuk memantau beranda &
     kelengkapan data kamar, mengelola data, status aktif, & foto kamar di
     halaman tambah/edit khusus beserta `available_from`, perkiraan harga pasar,
     toast Urungkan, dan konfirmasi hapus dengan opsi nonaktifkan, mengelola FAQ
     Biaya & Aturan, mencatat & memperbarui perawatan berbasis database (plus
     perkiraan biaya perawatan berlabel `SIMULASI`), memantau ringkasan bulanan,
     indikator usaha ramah pemilik, perbandingan saluran promosi 2×28 hari,
     siklus hunian per kamar, riwayat jawaban chatbot tersamar, & unduh CSV,
     mencoba lab uji promosi A/B ramah pemilik, analisis tunggakan clustering
     RFM (`SIMULASI`), dan mode demo panel (`?demo=1`), menyiapkan draf promosi
     & poster A4 siap cetak, membaca panduan pengelola (`/admin/panduan`), serta
     mengatur profil properti (termasuk fasilitas bersama dan
     `official_data_from`).

### Hubungan Antar-Project (Cross-Project Relationship)

Project ini adalah bagian dari arsitektur **3-repo terpisah** milik Tim
A26-CS214:

| Project                                          | Peran                                                       | Hubungan dengan `kost-umik-susi-fe`                                                                                                                                                                            |
| ------------------------------------------------ | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`../kost-umik-be/`](../kost-umik-be/)           | Backend REST API (Express 5 + PostgreSQL Cloud SQL + GCS)   | **Sumber data & proxy utama** via `VITE_API_BASE_URL` dan Nginx (`nginx.conf.template` mem-proxy `/api/`, `/sitemap.xml`, dan `/share/*` ke `API_UPSTREAM_URL`). |
| [`../kost-umik-susi-ai/`](../kost-umik-susi-ai/) | Layanan AI FastAPI (Chatbot RAG, Intent, Harga, Clustering) | **Terhubung melalui backend (`kost-umik-be`)**; FE memanggil `/api/chat`, `/api/price-options`, dan `/api/predict-price` tanpa mengakses API key/model langsung.                                              |

> [!IMPORTANT]
> **Aturan Urutan Migrasi Backend:** Bila fitur FE bergantung pada perubahan
> skema di `kost-umik-be`, seluruh berkas migrasi di `db/migrations` pada repo
> `kost-umik-be` (`001`–`006`: `001_group2_available_from_faq_profile.sql`,
> `002_group3_summary_and_tracking.sql`, `003_maintenance_logs.sql`,
> `004_chat_answers.sql`, `005_shared_facilities_scope.sql`,
> `006_schema_migrations.sql`) beserta seed yang relevan (`db/seeds/001`–`003`)
> **wajib dijalankan ke database terlebih dahulu sebelum merge PR BE yang
> membutuhkannya** (periksa dengan `npm run db:status` di `kost-umik-be`).

> [!NOTE] Jika `VITE_API_BASE_URL` dikosongkan, `src/services/api.js` otomatis
> berjalan dalam **mode simulasi lokal** menggunakan data dummy
> ([src/data/rooms.dummy.json](src/data/rooms.dummy.json) dan
> [src/data/property.dummy.json](src/data/property.dummy.json)) dengan banner
> pemberitahuan mode pengembangan. Khusus seksi **Paling banyak ditanyakan**,
> peringkat tidak dibuat dari data simulasi.

---

## 2. Key Features

### Fitur Publik (Tanpa Login)

1. **Tampilan v5 "Biru", Animasi Gerak, Logo Resmi & Perbaikan Layar HP (PR #17, #19, #36–#37):**
   - Sistem desain v5 "Biru" di [src/index.css](src/index.css), header/footer
     publik ([src/components/PublicHeader.jsx](src/components/PublicHeader.jsx),
     [src/components/PublicFooter.jsx](src/components/PublicFooter.jsx)), serta
     animasi masuk seksi ([src/components/SectionEntries.jsx](src/components/SectionEntries.jsx))
     yang menghormati `prefers-reduced-motion`.
   - Logo resmi Kost Umik Susi ([src/components/ui/BrandLogo.jsx](src/components/ui/BrandLogo.jsx),
     `public/logo-kost-umik-susi.webp`/`.png`) tampil konsisten di header
     publik, footer, halaman masuk, dan panel admin.
   - Perbaikan tata letak layar HP 360–412 px (dijaga uji pengaman
     [src/utils/mobileLayoutGuards.test.js](src/utils/mobileLayoutGuards.test.js)):
     kartu "Kapan bisa survei kamar?" di beranda memakai satu tombol "Tanya
     pengelola" dengan jam survei `08.00–12.00`, dan bilah bawah halaman detail
     kamar tidak bertumpuk (harga utuh + tombol WhatsApp + satu akses chatbot).
2. **Katalog Kamar Publik (20 Kamar A/B), Pencarian Kalimat, Pemisahan Fasilitas Bersama & Atribusi Kunjungan (PR #17, #22–#23, #34, #41):**
   - Katalog produksi kini menampilkan **20 kamar aktif terverifikasi
     (`A-1`–`A-4` dan `B-1`–`B-16`)** beserta fotonya; kamar lama kode `C`/`D`
     dinonaktifkan tanpa dihapus.
   - [src/pages/CatalogPage.jsx](src/pages/CatalogPage.jsx) dan
     [src/components/CatalogSearch.jsx](src/components/CatalogSearch.jsx)
     menyediakan pencarian kamar dengan kalimat (aturan regex deterministik
     murni di [src/utils/catalogSearch.js](src/utils/catalogSearch.js) tanpa ML
     dan tanpa mengirim teks pencarian ke server/URL) yang terhubung ke saringan
     katalog (pendingin AC/Non-AC, rumah depan/belakang, kamar mandi dalam/luar
     eksplisit, batas harga `<` / `<=`, dan ketersediaan `?tersedia=1`), lengkap
     dengan permintaan klarifikasi untuk kalimat ambigu/di luar topik tanpa
     mengubah saringan sebelumnya.
   - **Fasilitas bersama vs. fasilitas kamar (PR #41):**
     [src/utils/sharedFacilities.js](src/utils/sharedFacilities.js) memisahkan
     fasilitas bersama (Dapur bersama, Listrik, Parkir motor, WiFi, dll.) agar
     tampil sekali sebagai fasilitas untuk semua penghuni di beranda/profil
     kost, bukan diulang di daftar fasilitas tiap kamar.
   - Mencatat atribusi sumber kunjungan anonim (`?dari=poster|bagikan|tautan`,
     disimpan per sesi via [src/utils/trafficAttribution.js](src/utils/trafficAttribution.js))
     ke `POST /api/visits` dan meneruskannya ke `POST /api/events` tanpa data
     pribadi.
3. **Seksi "Paling banyak ditanyakan" 30 Hari (PR #18):**
   - [src/components/PopularRoomsSection.jsx](src/components/PopularRoomsSection.jsx)
     memanggil `GET /api/rooms/popular` yang dihitung dari klik tombol WhatsApp
     nyata selama **30 hari terakhir (WIB)** (non-demo, maks 3 kamar, peringkat
     seri transparan, dan status kosong yang jujur bila belum ada klik).
4. **Kartu, Detail Kamar, Perkiraan Tanggal Tersedia & Halaman "Kamar tidak ditemukan" + `noindex` (PR #17–#18, #36, #42):**
   - [src/components/RoomCard.jsx](src/components/RoomCard.jsx) dan
     [src/pages/RoomDetailPage.jsx](src/pages/RoomDetailPage.jsx) menampilkan
     galeri foto ([src/components/RoomGallery.jsx](src/components/RoomGallery.jsx)),
     label **perkiraan tersedia** (`available_from`) untuk kamar terisi yang
     memiliki tanggal valid, daftar kamar serupa, Share QR, pelacakan
     `room_view`, dan bilah bawah mobile yang rapi.
   - Rute `/kamar/<kode tidak ada>` menampilkan halaman **"Kamar tidak
     ditemukan"** yang jelas serta memasang `<meta name="robots" content="noindex">`
     (dan tidak mengeluarkan `<link rel="canonical">`) melalui
     [src/components/HeadMetaContext.jsx](src/components/HeadMetaContext.jsx),
     [src/components/CanonicalLink.jsx](src/components/CanonicalLink.jsx), dan
     [src/utils/headMeta.js](src/utils/headMeta.js).
5. **Halaman Biaya & Aturan (`/biaya-dan-aturan`, PR #18, #38):**
   - [src/pages/FaqPage.jsx](src/pages/FaqPage.jsx) menampilkan ringkasan profil
     kost (jenis kost, listrik, fasilitas bersama) dan 19 entri FAQ
     terverifikasi dari `GET /api/faqs` dalam 15 topik baku.
   - Menu header **"Biaya & aturan"**, tautan footer, dan tautan **"Lihat semua
     biaya & aturan"** pada ringkasan FAQ beranda semuanya mengarah langsung ke
     `/biaya-dan-aturan`.
6. **Widget Chat Asisten v5 (PR #17):**
   - [src/components/ChatbotWidget.jsx](src/components/ChatbotWidget.jsx)
     terhubung ke `POST /api/chat` dengan pil saran cepat lokal, riwayat
     percakapan `sessionStorage` ([src/utils/chatStorage.js](src/utils/chatStorage.js)),
     render teks tebal & daftar markdown
     ([src/components/MarkdownAnswerText.jsx](src/components/MarkdownAnswerText.jsx)),
     kartu rekomendasi kamar cocok (`matched_rooms`), dan tombol fallback
     WhatsApp.
7. **CTA WhatsApp, Bagikan QR, Pratinjau Peta OSM Lokal, Prediksi Harga & Proxy `/sitemap.xml` (PR #35, #47):**
   - [src/components/LocationSection.jsx](src/components/LocationSection.jsx) dan
     [src/utils/mapPreview.js](src/utils/mapPreview.js) menampilkan pratinjau
     peta statis lokal ([src/components/map-preview-osm.webp](src/components/map-preview-osm.webp))
     tanpa permintaan ke layanan peta luar saat halaman dimuat; peta Google
     interaktif baru dimuat saat tombol **"Tampilkan peta"** ditekan, dan alamat
     teks tetap tampil bila gambar gagal dimuat.
   - [src/components/WhatsAppButton.jsx](src/components/WhatsAppButton.jsx)
     (`wa_click` + sumber atribusi),
     [src/components/ShareQRModal.jsx](src/components/ShareQRModal.jsx),
     [src/components/InlineShareSection.jsx](src/components/InlineShareSection.jsx),
     [src/pages/PricePredictionPage.jsx](src/pages/PricePredictionPage.jsx)
     (`/prediksi-harga`), serta halaman 404 + `noindex`
     ([src/pages/NotFoundPage.jsx](src/pages/NotFoundPage.jsx)).
   - [nginx.conf.template](nginx.conf.template) mem-proxy `GET /sitemap.xml` ke
     endpoint dinamis `${API_UPSTREAM_URL}/sitemap.xml` (berkas statis
     `public/sitemap.xml` telah dihapus).

### Fitur Admin (Terproteksi Cookie Sesi `/admin/*`)

8. **Login, Guard Sesi, Navigasi Panel Ringkas (5 Menu + `/admin/lainnya`) & Mode Demo (`?demo=1`, PR #17, #19–#23, #27–#28, #33, #45, #49):**
   - [src/pages/LoginPage.jsx](src/pages/LoginPage.jsx),
     [src/components/AdminLayout.jsx](src/components/AdminLayout.jsx),
     [src/pages/AdminMorePage.jsx](src/pages/AdminMorePage.jsx), dan
     [src/utils/adminNav.js](src/utils/adminNav.js) menyelaraskan sidebar
     desktop (`>= 1024 px`) dan bilah bawah mobile (`< 1024 px`) menjadi **5
     menu utama yang sama**: **Beranda** (`/admin`), **Kamar** (`/admin/kamar`),
     **Indikator** (`/admin/indikator`), **Bagikan** (`/admin/bagikan`), dan
     **Lainnya** (`/admin/lainnya`), dilengkapi autentikasi cookie `httpOnly`
     serta penanganan otomatis sesi kedaluwarsa (`401`).
   - Halaman **`/admin/lainnya`** dipakai baik di HP maupun PC dengan 3 kelompok
     berjudul jelas: **Konten kost** (Biaya & aturan, Profil kost, Poster),
     **Pantau & analisis** (Ringkasan, Riwayat chatbot, Perawatan, Prediksi
     harga, Lab promosi `SIMULASI`, Analisis tunggakan `SIMULASI`), dan
     **Bantuan** (Panduan, Lihat katalog publik, Keluar). Menu **Lainnya**
     otomatis tersorot saat membuka halaman mana pun di dalamnya.
   - **Mode demo panel (`?demo=1`, PR #28, #33, #50):** Beranda (`/admin`),
     Ringkasan (`/admin/ringkasan`), Indikator (`/admin/indikator`), dan Riwayat
     Chatbot (`/admin/chatbot`) mendukung mode simulasi berlabel jelas
     (`SIMULASI — bukan data usaha Kost Umik Susi`) melalui
     [src/utils/panelDemo.js](src/utils/panelDemo.js) dan
     [src/components/panel/DemoBanner.jsx](src/components/panel/DemoBanner.jsx)
     tanpa membaca atau menulis ke database.
9. **Beranda Panel `/admin` v5 (PR #18, #30–#31, #50):**
   - [src/pages/DashboardPage.jsx](src/pages/DashboardPage.jsx),
     [src/utils/adminDashboard.js](src/utils/adminDashboard.js), dan komponen di
     `src/components/dashboard/` (`DashboardHeader`, `AttentionCard`,
     `QuickActions`, `PanelMostAsked`, `RecentRoomsCard`) menyelaraskan tata
     letak beranda pengelola dengan web acuan v5: header biru mobile, 3 kotak
     status kamar + kartu Klik WhatsApp 30 hari, total katalog dengan stempel
     WIB, dan tata letak 2 kolom di layar lebar (daftar kamar terbaru di kiri;
     kartu perhatian, tindakan cepat, paling banyak ditanyakan, dan promosi di
     kanan), sambil mempertahankan pengingat kelengkapan data kamar, perawatan
     terbuka, tanggal tersedia lewat, serta mode `?demo=1` berlabel `SIMULASI`.
10. **Desain Ulang Kelola Kamar v5 (`/admin/kamar`, `/admin/kamar/baru`, `/admin/kamar/:code`, PR #18, #25, #31, #46):**
    - [src/pages/AdminRoomsPage.jsx](src/pages/AdminRoomsPage.jsx),
      [src/pages/AdminRoomNewPage.jsx](src/pages/AdminRoomNewPage.jsx),
      [src/pages/AdminRoomEditPage.jsx](src/pages/AdminRoomEditPage.jsx),
      [src/utils/adminRooms.js](src/utils/adminRooms.js), komponen di
      `src/components/rooms/*`, dan
      [src/components/panel/StatusToast.jsx](src/components/panel/StatusToast.jsx):
      daftar kamar v5 dengan saringan status, ubah status cepat beserta
      `available_from` dilengkapi toast **Urungkan**, **aktif/nonaktif kamar**
      (`PATCH /api/admin/rooms/:id/active`), halaman tambah/edit khusus,
      kompresi gambar klien ([src/utils/imageCompress.js](src/utils/imageCompress.js)),
      manajemen sampul/urutan foto (`RoomPhotoManagerCard.jsx`), kartu
      kelengkapan data (`RoomCompletenessCard.jsx`), dan dialog konfirmasi hapus
      (`RoomDeleteCard.jsx`) yang menyebut kode kamar serta menawarkan
      alternatif **"Nonaktifkan saja"**.
    - **Perkiraan harga pasar di form kamar (khusus panel admin, PR #25):**
      [src/components/RoomPriceEstimatePanel.jsx](src/components/RoomPriceEstimatePanel.jsx)
      dan [src/utils/roomPriceEstimate.js](src/utils/roomPriceEstimate.js)
      memetakan atribut kamar & profil kost ke model harga Andi lewat
      `GET /api/price-options` dan `POST /api/predict-price` dengan label jelas
      *"perkiraan, bukan harga resmi"*, perbandingan terhadap harga yang diisi
      pengelola, keterangan jujur bila atribut wajib belum lengkap (tanpa
      mengarang nilai), dan form tetap bisa disimpan walau layanan AI gagal atau
      lambat.
11. **Ringkasan Bulanan Pemilik (`/admin/ringkasan`, PR #20, #28–#30):**
    - [src/pages/AdminSummaryPage.jsx](src/pages/AdminSummaryPage.jsx) memanggil
      `GET /api/admin/owner-summary?bulan=YYYY-MM` (atau fixture `?demo=1`)
      untuk menampilkan ringkasan bulanan siap cetak: kamar, perpindahan status,
      kamar kosong terlama, trafik & klik WA per sumber, chatbot termasuk
      **topik chat belum terjawab**, ringkasan **catatan perawatan bulanan**
      dari database, saran bulanan, dan status masa uji coba vs. data resmi.
12. **Indikator Usaha Ramah Pemilik, Perbandingan Saluran, Siklus Hunian & Ekspor CSV (`/admin/indikator`, PR #23, #26, #28–#29, #40):**
    - [src/pages/AdminIndicatorsPage.jsx](src/pages/AdminIndicatorsPage.jsx),
      [src/utils/indicatorsOverview.js](src/utils/indicatorsOverview.js), dan
      [src/components/indicators/IndicatorSimpleCharts.jsx](src/components/indicators/IndicatorSimpleCharts.jsx)
      dirombak agar dapat dibaca pemilik awam dalam 10 detik di HP 360 px:
      baris paling atas berisi maksimal 4 kartu ringkas dengan panah pembanding
      30 hari sebelumnya (atau keterangan jujur bila data belum cukup), diikuti
      maksimal 3 tindakan konkret **"Yang perlu dilakukan"**, dan grafik batang
      per sumber serta grafik garis mingguan tanpa istilah statistik.
    - Tabel detail keterisian, **siklus hunian per kamar**
      (`/admin/indikator?siklus=1`,
      [src/components/indicators/OccupancyCyclesView.jsx](src/components/indicators/OccupancyCyclesView.jsx),
      `GET /api/admin/indicators/occupancy-cycles`), **perbandingan saluran
      promosi 2×28 hari**
      ([src/components/indicators/PromotionChannelInsightsSection.jsx](src/components/indicators/PromotionChannelInsightsSection.jsx)),
      **topik chat belum terjawab**, dan tombol unduh CSV UTF-8
      (`GET /api/admin/indicators/export`) ditempatkan di bagian **"Rincian"**
      yang tertutup secara bawaan.
13. **Riwayat Jawaban Chatbot Tersamar (`/admin/chatbot`, PR #33, #43):**
    - [src/pages/AdminChatbotPage.jsx](src/pages/AdminChatbotPage.jsx) dan
      [src/utils/chatAnswers.js](src/utils/chatAnswers.js) menampilkan maksimal
      50 jawaban chatbot terbaru dari `GET /api/admin/chat-answers` (retensi
      otomatis 90 hari, alamat/kontak/tautan disamarkan, nol pertanyaan/identitas
      pengunjung) dengan render teks tebal & daftar markdown
      ([src/components/MarkdownAnswerText.jsx](src/components/MarkdownAnswerText.jsx))
      seperti widget publik, lencana **Fallback / dialihkan**, filter
      `?fallback=1`, mode demo (`?demo=1`), serta tautan langsung dari kartu
      **Topik chatbot yang belum terjawab** di `/admin/indikator`.
14. **Lab Uji Promosi A/B Ramah Pemilik — Simulasi (`/admin/lab-promosi`, PR #27, #39):**
    - [src/pages/AdminPromotionLabPage.jsx](src/pages/AdminPromotionLabPage.jsx)
      dan [src/utils/promotionLab.js](src/utils/promotionLab.js) menampilkan
      ringkasan berbahasa sehari-hari di bagian atas (format *"X dari 100
      orang"*, satu kalimat kesimpulan, grafik batang sederhana A vs B, ukuran
      sampel minimum **686 per kelompok**, label `SIMULASI`), sementara seluruh
      istilah statistik (nilai p, interval kepercayaan, z, ukuran sampel,
      skenario efek/tanpa efek) berada di bagian **"Detail untuk analis"** yang
      tertutup secara bawaan. Tidak menyentuh database.
15. **Analisis Tunggakan — Simulasi Clustering RFM (`/admin/analisis-tunggakan`, PR #45):**
    - [src/pages/AdminArrearsAnalysisPage.jsx](src/pages/AdminArrearsAnalysisPage.jsx),
      [src/utils/arrearsAnalysis.js](src/utils/arrearsAnalysis.js), dan
      [src/data/arrearsAnalysis.simulated.json](src/data/arrearsAnalysis.simulated.json)
      menyajikan hasil simulasi clustering RFM dalam bahasa awam (tepat waktu,
      sering telat, berisiko menunggak) beserta daftar saran pengingat sebelum
      jatuh tempo. Berlabel jelas `SIMULASI`, memakai ID kontrak fiktif
      `SIM-XXXX` tanpa data penghuni asli dan tanpa pengiriman WhatsApp otomatis.
16. **Kelola Biaya & Aturan / FAQ (`/admin/faq`, PR #18):**
    - [src/pages/AdminFaqPage.jsx](src/pages/AdminFaqPage.jsx) mengelola entri
      FAQ dalam 15 topik baku (`draft`/`verified`, aktif/nonaktif) melalui
      `/api/admin/faqs*`.
17. **Catatan Perawatan Database & Perkiraan Biaya Perawatan SIMULASI (`/admin/perawatan`, PR #21, #30, #44):**
    - [src/pages/AdminMaintenancePage.jsx](src/pages/AdminMaintenancePage.jsx)
      dan [src/utils/maintenance.js](src/utils/maintenance.js) terhubung
      langsung ke PostgreSQL melalui `GET/POST /api/admin/maintenance` dan
      `PATCH /api/admin/maintenance/:id/status` (7 kategori, validasi anti-PII,
      tanpa biaya) serta terintegrasi ke Beranda, Ringkasan, Bagikan, dan
      Siklus Hunian.
    - Dilengkapi bagian terpisah berlabel `SIMULASI` **Perkiraan biaya
      perawatan** ([src/components/panel/MaintenanceBudgetForecastSection.jsx](src/components/panel/MaintenanceBudgetForecastSection.jsx),
      [src/utils/maintenanceBudget.js](src/utils/maintenanceBudget.js),
      [src/data/maintenanceBudget.simulated.json](src/data/maintenanceBudget.simulated.json)).
18. **Bagikan Promosi & Poster A4 Siap Cetak (`/admin/bagikan`, `/admin/poster`, PR #22, #30):**
    - [src/pages/AdminSharePage.jsx](src/pages/AdminSharePage.jsx) menyusun
      prioritas kamar untuk dibagikan (mempertimbangkan kamar dengan perawatan
      aktif), tautan bertanda `?sumber=bagikan` & `?tersedia=1`, serta teks
      promosi siap salin ke WhatsApp/sosmed.
    - [src/pages/AdminPosterPage.jsx](src/pages/AdminPosterPage.jsx),
      [src/components/poster/PosterSheet.jsx](src/components/poster/PosterSheet.jsx),
      [src/components/poster/PosterIcons.jsx](src/components/poster/PosterIcons.jsx),
      dan [src/utils/poster.js](src/utils/poster.js) menyusun poster berwarna A4
      portrait siap cetak (pas 1 halaman tanpa navigasi panel, aset ilustrasi
      rumah WebP transparan khusus rute lazy `/admin/poster`, 6 keunggulan berikon,
      tanpa harga/jumlah kamar) dengan QR dinamis `qrcode.react` ke
      `https://kostumiksusi.live/?dari=poster`.
19. **Profil Kost (`shared_facilities`, `official_data_from`) & Prediksi Harga Admin (`/admin/properti`, `/admin/prediksi-harga`, PR #18, #20, #29, #41):**
    - [src/pages/AdminPropertyPage.jsx](src/pages/AdminPropertyPage.jsx) dan
      [src/utils/officialDataStart.js](src/utils/officialDataStart.js) mengelola
      profil dasar kost, nomor/template WhatsApp, jenis kost, listrik, fasilitas
      bersama (dikelola terpusat di sini, bukan per kamar), serta **tanggal
      mulai data resmi** (`official_data_from`) lengkap dengan validasi
      anti-masa-depan WIB dan pratinjau tanggal siap perbandingan saluran
      (`+56 hari WIB`).
    - `/admin/prediksi-harga` menyematkan kalkulator estimasi harga pasar dengan
      gaya selaras v5.
20. **Panduan Pengelola (`/admin/panduan`, PR #49):**
    - [src/pages/AdminGuidePage.jsx](src/pages/AdminGuidePage.jsx),
      [src/data/adminGuideSections.js](src/data/adminGuideSections.js), dan
      [src/utils/adminGuide.js](src/utils/adminGuide.js) menyediakan 12 bagian
      panduan penggunaan panel yang disesuaikan dengan menu dan alur web tim
      (`/admin/*`, batas ukuran kamar 10 m², maks 10 foto/5 MB, pencarian teks,
      dan daftar isi responsif).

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
| Testing    | Node.js Test Runner (`node:test`) & Playwright | Built-in Node, `playwright@1.66.0` di CD    | **160 unit test** utilitas + uji asap Playwright pasca-deploy |
| Container  | `node:26-alpine` & `nginx:1.27-alpine`       | Multi-stage Docker                           | Build static bundle & serving Cloud Run (`PORT=8080`)         |
| CI/CD      | GitHub Actions & Cloud Build                 | `.github/workflows/*.yml`, `cloudbuild.yaml` | CI lint/test/build, CD Cloud Run + job `smoke-test` pasca-deploy |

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
  User["Browser Pengguna / Admin"] -->|"HTTPS"| Nginx["Nginx 1.27 SPA + Proxy (Cloud Run :8080)"]
  Nginx -->|"/api/*, /sitemap.xml, /share/*"| BE["kost-umik-be (Express 5 + Cloud SQL + GCS)"]
  Nginx -->|"try_files -> index.html"| Router["React Router (src/App.jsx)"]
  Router -->|"Publik: /, /kamar/:code, /biaya-dan-aturan, /prediksi-harga"| PublicAPI["src/services/api.js"]
  Router -->|"Admin: /admin/*"| AdminAPI["src/api/auth.js & src/api/admin.js"]
  PublicAPI -->|"VITE_API_BASE_URL terisi"| BE
  PublicAPI -->|"VITE_API_BASE_URL kosong"| Dummy["src/data/*.dummy.json"]
  AdminAPI -->|"credentials: include (Cookie)"| BE
  BE -.->|"Proxy /chat & /predict-price"| AI["kost-umik-susi-ai (FastAPI / Gradio)"]
```

> [!IMPORTANT] [nginx.conf.template](nginx.conf.template) meneruskan
> (_reverse-proxy_) `/api/`, `/sitemap.xml`, `/share/`, serta permintaan crawler
> media sosial (`@share_proxy`) ke `${API_UPSTREAM_URL}`, sedangkan rute SPA
> lain dilayani oleh `index.html`. Bila frontend dikonfigurasi memanggil origin
> backend secara langsung lintas-domain via `VITE_API_BASE_URL`, backend tetap
> wajib mengaktifkan CORS dengan `credentials: true`.

---

## 5. Project Directory Structure

| Path                                       | Tipe      | Fungsi                                                                                                                                                                                                          |
| ------------------------------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [index.html](index.html)                   | File      | Shell HTML utama (`lang="id"`, mount `#root`)                                                                                                                                                                   |
| [package.json](package.json)               | File      | Dependensi React/Vite/Tailwind dan skrip npm                                                                                                                                                                    |
| [vite.config.js](vite.config.js)           | File      | Konfigurasi Vite 8 + plugin React & Tailwind v4                                                                                                                                                                 |
| [eslint.config.js](eslint.config.js)       | File      | Konfigurasi ESLint 10 (flat config)                                                                                                                                                                             |
| [Dockerfile](Dockerfile)                   | File      | Multi-stage build (`node:26-alpine` -> `nginx:1.27-alpine`)                                                                                                                                                     |
| [nginx.conf.template](nginx.conf.template) | File      | Template Nginx: SPA routing, reverse-proxy `/api/`, `/sitemap.xml`, `/share/` + crawler OG, & caching `/assets/`                                                                                               |
| [cloudbuild.yaml](cloudbuild.yaml)         | File      | Pipeline Google Cloud Build                                                                                                                                                                                     |
| [.github/workflows/](.github/workflows/)   | Direktori | Workflow GitHub Actions CI ([ci.yml](.github/workflows/ci.yml): lint, 160 unit test, build) & CD Cloud Run ([cd.yml](.github/workflows/cd.yml): deploy + job `smoke-test` Playwright)                           |
| [scripts/smoke-post-deploy.mjs](scripts/smoke-post-deploy.mjs) | File | Skrip uji asap Playwright pasca-deploy (5 pemeriksaan produksi: beranda, detail kamar, WhatsApp, `/biaya-dan-aturan`, redirect `/admin`)                                                                 |
| [public/](public/)                         | Direktori | Aset statis: logo resmi (`logo-kost-umik-susi.webp`/`.png`), `favicon.svg`, `icons.svg`, `robots.txt` (`/sitemap.xml` disajikan dinamis via proxy backend)                                                      |
| [docs/](docs/)                             | Direktori | Dokumentasi pengujian ([docs/testing/laporan-pengujian-dan-demo.md](docs/testing/laporan-pengujian-dan-demo.md)) & tangkapan layar verifikasi ([docs/screenshots/admin-dashboard-v5/](docs/screenshots/admin-dashboard-v5/), [docs/screenshots/admin-sidebar-v5/](docs/screenshots/admin-sidebar-v5/)) |
| [src/api/](src/api/)                       | Direktori | Klien API autentikasi ([auth.js](src/api/auth.js)) & admin ([admin.js](src/api/admin.js))                                                                                                                       |
| [src/components/](src/components/)         | Direktori | Komponen publik & admin (`PublicHeader`, `PublicFooter`, `CanonicalLink`, `HeadMetaContext`, `CatalogSearch`, `RoomCard`, `PopularRoomsSection`, `RoomGallery`, `WhatsAppButton`, `ShareQRModal`, `InlineShareSection`, `LocationSection`, `map-preview-osm.webp`, `ChatbotWidget`, `MarkdownAnswerText`, `SectionEntries`, `AdminLayout`, `RoomPriceEstimatePanel`, `dashboard/*`, `rooms/*`, `indicators/*`, `panel/*`, `ui/*`) |
| [src/data/](src/data/)                     | Direktori | Data panduan admin (`adminGuideSections.js`), simulasi offline (`rooms.dummy.json`, `property.dummy.json`, `maintenance.dummy.json`), dan data simulasi berlabel (`maintenanceBudget.simulated.json`, `arrearsAnalysis.simulated.json`) |
| [src/pages/](src/pages/)                   | Direktori | Halaman rute publik (`CatalogPage`, `RoomDetailPage`, `FaqPage`, `PricePredictionPage`, `NotFoundPage`) dan admin (`LoginPage`, `DashboardPage`, `AdminRoomsPage`, `AdminRoomNewPage`, `AdminRoomEditPage`, `AdminMorePage`, `AdminSummaryPage`, `AdminIndicatorsPage`, `AdminChatbotPage`, `AdminPromotionLabPage`, `AdminArrearsAnalysisPage`, `AdminFaqPage`, `AdminMaintenancePage`, `AdminSharePage`, `AdminPosterPage`, `AdminPropertyPage`, `AdminGuidePage`) |
| [src/services/](src/services/)             | Direktori | Klien REST API publik, kamar populer, FAQ, pelacakan kunjungan & event, chatbot, prediksi harga ([api.js](src/services/api.js))                                                                                 |
| [src/utils/](src/utils/)                   | Direktori | Helper murni & **160 unit test** (`adminAuthGuard`, `adminDashboard`, `adminError`, `adminGuide`, `adminNav`, `adminRooms`, `adminValidation`, `arrearsAnalysis`, `availableFrom`, `catalogSearch`, `chatAnswers`, `chatMessage`, `chatOpenRequest`, `chatStorage`, `faq`, `headMeta`, `headMetaContext`, `imageCompress`, `indicators`, `indicatorsOverview`, `jsonLd`, `maintenance`, `maintenanceBudget`, `mapPreview`, `mobileLayoutGuards.test`, `normalizeRoom`, `occupancyCycles`, `officialDataStart`, `ownerSummary`, `panelDemo`, `popularRooms`, `promotion`, `promotionLab`, `roomAcHelper`, `roomPriceEstimate`, `roomStatus`, `sectionEntry`, `sharedFacilities`, `similarRooms`, `summarizeRooms`, `trafficAttribution`, `whatsapp`) |

---

## 6. Module & Feature Mapping

| Fitur / Modul                  | File Implementasi                                                                                                                                                                                             | Tanggung Jawab & Alur Antar-File                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Entry, SEO & Routing           | [src/main.jsx](src/main.jsx), [src/App.jsx](src/App.jsx), [src/components/HeadMetaContext.jsx](src/components/HeadMetaContext.jsx), [src/components/CanonicalLink.jsx](src/components/CanonicalLink.jsx), [src/utils/headMeta.js](src/utils/headMeta.js), [src/pages/NotFoundPage.jsx](src/pages/NotFoundPage.jsx) | Mount React 19, canonical URL, `<meta name="robots" content="noindex">` untuk 404 & kamar tidak ditemukan, lazy-loading rute publik & `/admin/*`. |
| Katalog, Populer, Peta & Filter | [src/pages/CatalogPage.jsx](src/pages/CatalogPage.jsx), [src/components/CatalogSearch.jsx](src/components/CatalogSearch.jsx), [src/utils/catalogSearch.js](src/utils/catalogSearch.js), [src/utils/sharedFacilities.js](src/utils/sharedFacilities.js), [src/components/PopularRoomsSection.jsx](src/components/PopularRoomsSection.jsx), [src/components/LocationSection.jsx](src/components/LocationSection.jsx), [src/components/RoomCard.jsx](src/components/RoomCard.jsx) | Properti + fasilitas bersama sekali tampil, kamar paling banyak ditanyakan (klik WA 30 hari), pencarian kalimat berbasis regex (tanpa ML), pratinjau peta OSM lokal (`map-preview-osm.webp`), filter AC/rumah/kamar mandi/harga/status + `?tersedia=1`, atribusi sumber `?dari=...`. |
| Detail Kamar, Biaya & Aturan   | [src/pages/RoomDetailPage.jsx](src/pages/RoomDetailPage.jsx), [src/pages/FaqPage.jsx](src/pages/FaqPage.jsx), [src/components/RoomGallery.jsx](src/components/RoomGallery.jsx)                                | Detail kamar + `available_from`, halaman "Kamar tidak ditemukan" + `noindex`, bilah bawah HP rapi, galeri foto, kamar serupa, profil kost, dan daftar FAQ terverifikasi. |
| WhatsApp, Share QR & Chatbot   | [src/components/WhatsAppButton.jsx](src/components/WhatsAppButton.jsx), [src/components/ShareQRModal.jsx](src/components/ShareQRModal.jsx), [src/components/ChatbotWidget.jsx](src/components/ChatbotWidget.jsx), [src/components/MarkdownAnswerText.jsx](src/components/MarkdownAnswerText.jsx) | Tautan `wa.me` + tracking `wa_click`, modal QR Code, serta widget chat v5 dengan pil saran, markdown, & `sessionStorage`. |
| Panel Admin, Beranda v5 & Kamar v5 | [src/components/AdminLayout.jsx](src/components/AdminLayout.jsx), [src/pages/AdminMorePage.jsx](src/pages/AdminMorePage.jsx), [src/utils/adminNav.js](src/utils/adminNav.js), [src/pages/DashboardPage.jsx](src/pages/DashboardPage.jsx), `src/components/dashboard/*`, [src/pages/AdminRoomsPage.jsx](src/pages/AdminRoomsPage.jsx), [src/pages/AdminRoomNewPage.jsx](src/pages/AdminRoomNewPage.jsx), [src/pages/AdminRoomEditPage.jsx](src/pages/AdminRoomEditPage.jsx), `src/components/rooms/*`, [src/components/RoomPriceEstimatePanel.jsx](src/components/RoomPriceEstimatePanel.jsx), [src/components/panel/StatusToast.jsx](src/components/panel/StatusToast.jsx), [src/pages/AdminFaqPage.jsx](src/pages/AdminFaqPage.jsx), [src/pages/AdminPropertyPage.jsx](src/pages/AdminPropertyPage.jsx), [src/pages/AdminGuidePage.jsx](src/pages/AdminGuidePage.jsx) | Sesi admin cookie `httpOnly` (5 menu utama + `/admin/lainnya` berkelompok), beranda panel v5, CRUD kamar di halaman terpisah + aktif/nonaktif + `available_from` + perkiraan harga pasar + dialog hapus opsi nonaktifkan + toast Urungkan, kelola FAQ, profil kost (`shared_facilities`, `official_data_from`), dan panduan pengelola (`/admin/panduan`). |
| Ringkasan, Indikator, Chatbot, Simulasi & Perawatan | [src/pages/AdminSummaryPage.jsx](src/pages/AdminSummaryPage.jsx), [src/pages/AdminIndicatorsPage.jsx](src/pages/AdminIndicatorsPage.jsx), `src/components/indicators/*`, [src/pages/AdminChatbotPage.jsx](src/pages/AdminChatbotPage.jsx), [src/pages/AdminPromotionLabPage.jsx](src/pages/AdminPromotionLabPage.jsx), [src/pages/AdminArrearsAnalysisPage.jsx](src/pages/AdminArrearsAnalysisPage.jsx), [src/components/panel/DemoBanner.jsx](src/components/panel/DemoBanner.jsx), [src/components/panel/MaintenanceBudgetForecastSection.jsx](src/components/panel/MaintenanceBudgetForecastSection.jsx), [src/pages/AdminMaintenancePage.jsx](src/pages/AdminMaintenancePage.jsx), [src/pages/AdminSharePage.jsx](src/pages/AdminSharePage.jsx), [src/pages/AdminPosterPage.jsx](src/pages/AdminPosterPage.jsx) | Ringkasan bulanan siap cetak, indikator ramah pemilik 10 detik + "Rincian" (siklus hunian, saluran 2×28h, CSV), riwayat jawaban chatbot tersamar + markdown, lab promosi ramah pemilik (`SIMULASI`), analisis tunggakan clustering RFM (`SIMULASI`), mode demo `?demo=1`, catatan perawatan DB + perkiraan biaya (`SIMULASI`), draf promosi, dan poster A4 QR. |
| Unit Tests & Post-Deploy Smoke | `src/utils/*.test.js`, [scripts/smoke-post-deploy.mjs](scripts/smoke-post-deploy.mjs)                                                                                                                          | **160 unit test** `node:test` di CI + uji asap Playwright pasca-deploy (5 cek) di CD.                                     |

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
     detail kamar & perkiraan tanggal tersedia (atau menampilkan halaman **"Kamar
     tidak ditemukan"** dengan `noindex` bila kode tidak ditemukan), mencatat
     `room_view`, lalu pengguna dapat melihat galeri, membagikan tautan/QR, atau
     menghubungi pengelola via WhatsApp (`wa_click` beserta sumber atribusi).
2. **Alur Pengelolaan Admin:**
   - Admin membuka `/admin/login` → `login()` mengirim `POST /api/auth/login`
     (`credentials: 'include'`) → navigasi ke `/admin`.
   - `AdminLayout` memverifikasi sesi via `GET /api/auth/me` dan menyediakan
     navigasi seragam di desktop maupun HP berisi **5 menu utama**: **Beranda**
     (`/admin`), **Kamar** (`/admin/kamar`, plus `/admin/kamar/baru` &
     `/admin/kamar/:code`), **Indikator** (`/admin/indikator`, termasuk
     `?siklus=1`), **Bagikan** (`/admin/bagikan`), dan **Lainnya**
     (`/admin/lainnya`). Halaman **Lainnya** mengelompokkan **Konten kost**
     (Biaya & aturan `/admin/faq`, Profil kost `/admin/properti`, Poster
     `/admin/poster`), **Pantau & analisis** (Ringkasan `/admin/ringkasan`,
     Riwayat chatbot `/admin/chatbot`, Perawatan `/admin/perawatan`, Prediksi
     harga `/admin/prediksi-harga`, Lab promosi `/admin/lab-promosi`, Analisis
     tunggakan `/admin/analisis-tunggakan`), serta **Bantuan** (Panduan
     `/admin/panduan`, Lihat katalog publik, dan Keluar). Halaman Beranda,
     Ringkasan, Indikator, dan Riwayat Chatbot juga dapat dibuka dengan
     `?demo=1` untuk menampilkan data simulasi berlabel tanpa menyentuh DB.

---

## 8. API Integration

Seluruh endpoint di bawah mengarah ke `kost-umik-be` melalui
`VITE_API_BASE_URL`:

| Method                               | Endpoint                                 | Fungsi & Lokasi                                                                                                   | Credentials                   |
| ------------------------------------ | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `GET`                                | `/sitemap.xml`                           | Proxy Nginx ke `${API_UPSTREAM_URL}/sitemap.xml` ([nginx.conf.template](nginx.conf.template))                     | Tidak                         |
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
| `GET`                                | `/api/admin/indicators/export`           | `downloadAdminIndicatorsCsv`, `getAdminDailyRecapCsvText` ([src/api/admin.js](src/api/admin.js))                  | `include`                     |
| `GET`                                | `/api/admin/chat-answers`                | `getAdminChatAnswers` ([src/api/admin.js](src/api/admin.js))                                                      | `include`                     |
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
| `API_UPSTREAM_URL`   | [Dockerfile](Dockerfile), [nginx.conf.template](nginx.conf.template)                                                                                                      | `https://kost-umik-api-occyelso6q-et.a.run.app`                                                   | Upstream Cloud Run backend untuk proxy `/api/`, `/sitemap.xml`, dan `/share/` |
| `SMOKE_BASE_URL`     | [.github/workflows/cd.yml](.github/workflows/cd.yml), [scripts/smoke-post-deploy.mjs](scripts/smoke-post-deploy.mjs)                                                      | `https://kostumiksusi.live`                                                                       | URL target uji asap Playwright pasca-deploy                    |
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

# Menjalankan seluruh unit test utilitas (162 test, Node built-in test runner)
node --test src/utils/*.test.js

# Menjalankan uji asap Playwright pasca-deploy terhadap produksi (butuh playwright + Chromium)
SMOKE_BASE_URL=https://kostumiksusi.live node scripts/smoke-post-deploy.mjs

# Build & jalankan container Docker lokal
docker build --build-arg VITE_API_BASE_URL="" -t kost-umik-susi-fe .
docker run -p 8080:8080 kost-umik-susi-fe
```

Pada GitHub Actions:
- **CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)):** menjalankan
  `npm run lint`, `node --test src/utils/*.test.js` (**162 test**), dan
  `npm run build` di setiap push/PR ke `main`.
- **CD ([.github/workflows/cd.yml](.github/workflows/cd.yml)):** setelah job
  `deploy` selesai menayangkan image baru ke Cloud Run, job `smoke-test`
  otomatis menjalankan [scripts/smoke-post-deploy.mjs](scripts/smoke-post-deploy.mjs)
  (beranda memuat `≥ 1` kartu kamar, detail kamar terbuka, tautan WhatsApp
  berisi kode kamar, `/biaya-dan-aturan` berisi entri, dan `/admin` dialihkan ke
  `/admin/login`). Bila salah satu pemeriksaan gagal, workflow berakhir merah
  (tanpa rollback otomatis).

---

## 12. Important Files & Entry Points

- [index.html](index.html) & [src/main.jsx](src/main.jsx) — Entry point HTML dan
  React DOM.
- [src/index.css](src/index.css) — Token warna, tipografi, dan utilitas gerak v5
  "Biru".
- [src/App.jsx](src/App.jsx) & [src/components/HeadMetaContext.jsx](src/components/HeadMetaContext.jsx) — Tabel rute publik, admin terproteksi, canonical URL, dan `noindex`.
- [src/services/api.js](src/services/api.js) — Klien API publik, kamar populer,
  FAQ, pelacakan kunjungan & event, chatbot, prediksi harga, dan mode fallback
  dummy.
- [src/api/auth.js](src/api/auth.js) & [src/api/admin.js](src/api/admin.js) —
  Klien autentikasi & pengelolaan admin (termasuk aktif/nonaktif kamar,
  perawatan DB, ringkasan, indikator, siklus hunian, riwayat chatbot, CSV, dan
  FAQ).
- [src/components/AdminLayout.jsx](src/components/AdminLayout.jsx),
  [src/pages/AdminMorePage.jsx](src/pages/AdminMorePage.jsx), &
  [src/utils/adminNav.js](src/utils/adminNav.js) — Kerangka panel pengelola
  dengan **5 menu utama** seragam (desktop & HP), halaman `/admin/lainnya`
  berkelompok, dan guard sesi.
- `src/components/dashboard/*` & `src/components/rooms/*` — Komponen modular
  untuk beranda panel `/admin` v5 serta kelola/tambah/edit kamar v5.
- [scripts/smoke-post-deploy.mjs](scripts/smoke-post-deploy.mjs) — Skrip uji
  asap Playwright pasca-deploy yang dijalankan di CD.
- [docs/testing/laporan-pengujian-dan-demo.md](docs/testing/laporan-pengujian-dan-demo.md)
  — Catatan pengujian internal dan demo PIC UMKM.
- [Dockerfile](Dockerfile), [nginx.conf.template](nginx.conf.template),
  [cloudbuild.yaml](cloudbuild.yaml), dan `.github/workflows/` — Pipeline
  container, reverse-proxy Nginx, dan CI/CD Cloud Run.

---

## 13. Known Limitations & Technical Notes

1. **Fitur Simulasi Berlabel (`SIMULASI`):**
   Mode demo panel (`?demo=1` di Beranda, Ringkasan, Indikator, dan Riwayat
   Chatbot), Lab Uji Promosi A/B (`/admin/lab-promosi`), Perkiraan Biaya
   Perawatan di `/admin/perawatan`, serta Analisis Tunggakan
   (`/admin/analisis-tunggakan`, tanpa data penghuni asli & tanpa WhatsApp
   otomatis) menggunakan data simulasi deterministik berlabel jelas `SIMULASI`
   dan tidak pernah membaca atau menulis ke database. Catatan perawatan utama di
   `/admin/perawatan` memakai database PostgreSQL sejak PR `#30` (`kost-umik-be`
   PR `#10` + migrasi `003_maintenance_logs.sql`).
2. **Ketergantungan Migrasi Backend (`001`–`006`) & Data Katalog Produksi:**
   Saat menambah fitur baru yang membutuhkan kolom/tabel baru di `kost-umik-be`,
   berkas migrasi di `kost-umik-be/db/migrations` (`001`–`006` dan seterusnya)
   wajib dijalankan ke database terlebih dahulu sebelum merge PR BE yang
   membutuhkannya. Katalog produksi saat ini menampilkan **20 kamar aktif
   terverifikasi (`A-1`–`A-4` dan `B-1`–`B-16`)** beserta foto WebP dari seed
   `003`; kamar lama `C`/`D` dinonaktifkan (`is_active = false`).
3. **Helper User Admin Belum Digunakan:** Fungsi `createAdmin` dan `listAdmins`
   di [src/api/auth.js](src/api/auth.js) belum dipakai di UI dan endpoint
   `/api/admin/users` belum tersedia di `kost-umik-be`.
4. **Inkonsistensi Fallback `VITE_API_BASE_URL`:** `src/services/api.js`
   fallback ke `""` (mode data dummy), sedangkan `src/api/auth.js` dan
   `src/api/admin.js` fallback ke `'http://localhost:3000'`.
5. **Pengujian Otomatis (CI & CD):** Unit test dijalankan melalui
   `node --test src/utils/*.test.js` (**160 test**) bersama lint dan build pada
   CI GitHub Actions; setelah deploy produksi ke Cloud Run, workflow CD otomatis
   menjalankan uji asap Playwright (`scripts/smoke-post-deploy.mjs`).
