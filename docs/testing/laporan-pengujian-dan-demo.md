# Laporan Pengujian & Demo UMKM — Katalog Online Kost Umik Susi

- **ID Tim:** A26-CS214 — Kost Umik Susi
- **Koordinator Pengujian & Demo:** Azim Saqyal Huda & Muhammad Darren Alfarezel
- **URL Aplikasi Publik (Frontend):** `https://kost-umik-web-occyelso6q-et.a.run.app`
- **URL Backend API:** `https://kost-umik-api-occyelso6q-et.a.run.app`
- **Versi Aplikasi:** *(isi versi/commit saat uji, mis. v1.0-prod)*
- **Perangkat & Browser Uji:** *(isi detail HP fisik & laptop, mis. Android Chrome + Desktop Edge)*
- **Tanggal Pengujian Internal:** *(isi tanggal)*
- **Tanggal Demo Bersama PIC UMKM:** *(isi tanggal)*

> **Prinsip Pelaporan (sesuai Project Plan bagian F):**
> 1. Hasil pengujian internal tim **dicatat terpisah** dari penilaian/masukan PIC UMKM.
> 2. Fitur wajib yang datanya belum tersedia (misalnya data acuan *Kamar Paling Diminati*) dicatat apa adanya sebagai **kendala fitur wajib / belum bisa divalidasi**, bukan dianggap lulus.
> 3. Bukti panggilan API tidak boleh menampilkan *secret*, *API key*, atau kredensial admin.

---

## 1. Pengujian Internal Tim — Fitur Wajib & Tambahan

### A. Modul Publik (Penanggung Jawab Utama: Darren & Azim)

| Fitur / Baris Uji | Langkah & Data Uji | Hasil yang Diharapkan | Hasil Aktual | Status (`Lulus` / `Gagal` / `Belum diuji`) | Bukti (Screenshot / Log) | Penanggung Jawab | Hasil Uji Ulang |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| **Katalog & Detail Kamar (Normal — HP & Desktop)** | Buka `/` dan `/kamar/<kode>` dari HP fisik & desktop. | Semua kamar aktif & `verified` tampil sesuai isi database (foto, kode, tipe, harga, lokasi rumah, fasilitas, status, waktu pembaruan). Responsif tanpa *horizontal scroll*. | *(Isi setelah uji di URL publik)* | Belum diuji | `screenshots/prod-katalog-hp.png` | Darren | - |
| **Katalog — Kondisi Data Kosong** | Uji kondisi hasil kosong (filter tanpa kecocokan atau DB tanpa kamar aktif). | Muncul penjelasan jelas (bukan layar kosong/error). | *(Isi setelah uji)* | Belum diuji | `screenshots/prod-data-kosong.png` | Darren | - |
| **Katalog & Detail — Foto Gagal Dimuat / Kosong** | Buka kamar tanpa foto atau URL gambar rusak. | Muncul tampilan pengganti (`Foto belum tersedia`) tanpa merusak tata letak. | *(Isi setelah uji)* | Belum diuji | `screenshots/prod-foto-fallback.png` | Darren | - |
| **Detail Kamar — Kode Invalid & Tautan Salah (404)** | Buka `/kamar/X-99` dan tautan acak `/tautan-salah`. | Muncul pesan jelas (`Kamar Tidak Ditemukan` / `Halaman Tidak Ditemukan`) dan tombol kembali ke `/`. | *(Isi setelah uji)* | Belum diuji | `screenshots/prod-404.png` | Darren | - |
| **Share Katalog & QR Code (Katalog `/`)** | Klik **Bagikan** di `/`, cek URL publik, coba **Salin**, **Share WA**, **Unduh QR**, dan pindai QR dari kamera HP lain. | QR & tautan mengarah ke URL publik `/` (bukan `localhost` atau `/admin`), terbuka di HP tanpa login. | *(Isi setelah uji)* | Belum diuji | `screenshots/prod-qr-katalog.png` | Darren | - |
| **Share Katalog & QR Code (Detail `/kamar/:code`)** | Klik **Bagikan** di `/kamar/<kode>`, lalu pindai QR dari HP lain. | QR & tautan mengarah langsung ke URL publik `/kamar/<kode>` tanpa login. | *(Isi setelah uji)* | Belum diuji | `screenshots/prod-qr-detail.png` | Darren | - |
| **Tombol WhatsApp** | Klik **Tanya via WhatsApp** di `/kamar/<kode>` lewat HP. | Membuka `wa.me` ke **nomor pengelola asli** (bukan `6281234567890`) dengan pesan template berisi kode & tipe kamar; pesan tidak terkirim otomatis dan dapat diedit. | *(Isi setelah uji)* | Belum diuji | `screenshots/prod-whatsapp-hp.png` | Darren | - |
| **Alamat & Peta Lokasi** | Buka bagian lokasi di `/` lewat HP, klik **Buka di Google Maps**, dan uji saat preview peta gagal dimuat. | Alamat dan koordinat sesuai verifikasi pengelola; tautan peta dapat dibuka di HP; alamat teks tetap tampil bila iframe peta gagal. | *(Isi setelah uji)* | Belum diuji | `screenshots/prod-lokasi-hp.png` | Azim | - |
| **Kamar Paling Diminati (FR-07 — Wajib)** | Cek seksi **Kamar Paling Diminati** di `/` dan bandingkan dengan data acuan, periode, urutan, kondisi kosong, dan penanganan nilai seri (`GET /api/rooms/popular`). | Jika data acuan resmi tersedia: peringkat, sumber, periode, dan aturan seri cocok dengan acuan PIC. Jika belum tersedia: tampil pesan transparan bahwa data acuan belum tersedia (tidak memakai dummy/klik/clustering). | *(Isi sesuai status data acuan PIC saat uji)* | Belum diuji | `screenshots/prod-popular.png` | Darren (dukungan Bondan/Abhista) | - |
| **Filter Pencarian Kamar *(Tambahan)*** | Uji kombinasi filter status, AC/Non-AC, dan harga maksimal termasuk hasil kosong dan tombol Reset. | Hasil sesuai data terkonfirmasi; kondisi kosong dijelaskan dengan tombol reset. | *(Isi setelah uji)* | Belum diuji | `screenshots/prod-filter.png` | Azim / Darren | - |

### B. Modul Admin, AI & Serving Online (Koordinasi Tim: Fawwaz, Azim, Andi, Bondan, Abhista)

| Fitur / Baris Uji | Langkah & Data Uji | Hasil yang Diharapkan | Hasil Aktual | Status | Bukti | Penanggung Jawab | Hasil Uji Ulang |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| **Login, Logout & Hak Akses Admin** | Uji kredensial benar, kredensial salah, akses `/admin` & `/api/admin/*` tanpa sesi, lalu logout dan buka ulang halaman admin. | Login valid berhasil, salah ditolak, akses tanpa sesi diblokir, sesi berakhir setelah logout. | *(Isi hasil tim)* | Belum diuji | *(tautan bukti)* | Fawwaz | - |
| **Pengelolaan Data, Foto & Status Kamar** | Tambah/ubah kamar (termasuk tipe sama dengan kode beda), uji kode duplikat, kolom kosong, harga negatif, foto format/ukuran invalid, serta ubah status (`available`/`occupied`/`unconfirmed`). | Data valid tersimpan & tercermin di katalog + dashboard dengan timestamp; input invalid ditolak dengan pesan jelas; status `unconfirmed` tidak dihitung tersedia. | *(Isi hasil tim)* | Belum diuji | *(tautan bukti)* | Fawwaz & Bondan | - |
| **Dashboard Ringkasan Kamar** | Bandingkan total aktif, tersedia, terisi, belum terkonfirmasi, dan waktu pembaruan antara dashboard, katalog, dan database. | Seluruh angka konsisten dengan data kamar aktif di database. | *(Isi hasil tim)* | Belum diuji | *(tautan bukti)* | Azim, Bondan, Fawwaz | - |
| **Chatbot Generatif, FastAPI & Penanganan Gangguan** | Ajukan pertanyaan fakta kamar, pertanyaan ambigu, di luar topik, dan simulasi timeout/gangguan AI melalui `/api/chat`. | Jawaban berbasis data terverifikasi, pertanyaan ambigu meminta klarifikasi, gangguan/di luar topik menghasilkan fallback sopan + arahan WhatsApp tanpa membocorkan secret. | *(Isi hasil tim)* | Belum diuji | *(tautan bukti)* | Andi, Azim, Fawwaz | - |

---

## 2. Catatan Kendala Fitur Wajib & Pekerjaan Tersisa

*(Catat secara terbuka apabila ada fitur wajib atau data yang belum terpenuhi pada saat pengujian akhir.)*

| Item | Status | Penyebab / Keterangan | Tindak Lanjut |
| :--- | :--- | :--- | :--- |
| **Data Acuan Kamar Paling Diminati (`popularity_reference`)** | *(Menunggu konfirmasi PIC / Sudah terisi)* | *(Contoh: Riwayat penyewaan historis belum tersedia di pengelola, sehingga seksi menampilkan pesan status transparan tanpa peringkat buatan.)* | *(Isi tindak lanjut bersama tim data & PIC)* |
| **Nomor WhatsApp Resmi Pengelola** | *(Menunggu konfirmasi PIC / Sudah diperbarui)* | *(Pastikan sudah diisi di `/admin/properti` dan bukan nomor dummy `6281234567890`.)* | *(Isi tindak lanjut)* |

---

## 3. Catatan Demo & Penilaian PIC UMKM (Terpisah dari Uji Internal)

- **Nama PIC / Pengelola:** *(isi nama)*
- **Tanggal & Lokasi / Media Demo:** *(isi tanggal & lokasi)*
- **Perangkat yang Dipakai PIC:** *(mis. HP pribadi PIC)*

### Skenario yang Dicoba Langsung oleh PIC
| Tugas yang Dicoba PIC | Waktu Dibutuhkan | Bantuan yang Diperlukan | Hasil & Pengamatan |
| :--- | :---: | :--- | :--- |
| 1. Membuka katalog publik & detail kamar dari HP (via tautan / scan QR) | *(mis. 1 menit)* | *(Tanpa bantuan / dibantu cara scan QR)* | *(Isi pengamatan)* |
| 2. Mencoba tombol WhatsApp dan melihat alamat/peta lokasi | *(isi)* | *(isi)* | *(Isi pengamatan)* |
| 3. Login ke panel admin mengikuti panduan pengelola | *(isi)* | *(isi)* | *(Isi pengamatan)* |
| 4. Mengubah status ketersediaan kamar / memperbarui data & foto kamar | *(isi)* | *(isi)* | *(Isi pengamatan)* |

### Masukan PIC, Perbaikan, dan Uji Ulang
| No | Masukan / Temuan dari PIC | Tindak Lanjut / Perbaikan Tim | Status Uji Ulang |
| :-: | :--- | :--- | :---: |
| 1 | *(Isi masukan PIC)* | *(Isi perbaikan yang dilakukan atau alasan jika menjadi pekerjaan tersisa)* | *(Lulus / Belum)* |
| 2 | *(Isi masukan PIC)* | *(Isi perbaikan)* | *(Lulus / Belum)* |
