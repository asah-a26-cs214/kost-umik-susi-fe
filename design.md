# Design System Spec - Kost Umik Susi (Katalog Publik)

Diukur dari referensi visual katalog Kost Umik Susi (`https://kost-web-748562195903.asia-southeast2.run.app/` dan screenshot katalog penuh yang dikirim pengguna).

- **Design Read:** Katalog kamar dan halaman detail kost publik untuk calon penghuni mahasiswa area kampus UPN Surabaya, dengan gaya utilitas editorial biru kobalt cerah di atas kanvas biru-es bersih.
- **Dial:** `ENERGY 2 / RHYTHM 3 / MOTION 1`
  - **ENERGY 2 (Balanced):** Hero biru kobalt tegas dan aksen kuning hangat pada dua titik fokus utama; sisanya tenang di atas kartu putih bersih.
  - **RHYTHM 3 (Varied):** Komposisi tiap bagian bervariasi mengikuti kebutuhan konten (hero 2-kolom dengan filter mengambang, katalog asimetris 8/4, peta status kamar + daftar keunggulan 7/5, lokasi + akordeon aturan 6/6, banner survei lebar penuh, kartu bagikan QR inline, footer navy gelap 2-kolom).
  - **MOTION 1 (Calm):** Hanya transisi hover/focus/active dan buka-tutup akordeon/drawer yang menghormati `prefers-reduced-motion: reduce`.

## `:root` Design Tokens

```css
:root {
  /* Surfaces */
  --bg-page: #f4f7fe;
  --bg-surface: #ffffff;
  --bg-tint: #eef4ff;
  --bg-tint-border: #dce7ff;
  --bg-footer: #0f1e4b;

  /* Brand & Accent */
  --brand-primary: #2563eb;
  --brand-primary-hover: #1d4ed8;
  --brand-hero-start: #225ce6;
  --brand-hero-end: #1d4ed8;
  --accent-warm: #facc15;
  --accent-warm-hover: #eab308;

  /* Ink & Borders */
  --ink-primary: #0f1e4b;
  --ink-body: #334155;
  --ink-muted: #475569;
  --border-subtle: #e2e8f0;
  --border-strong: #cbd5e1;

  /* Status */
  --status-available-bg: #ecfdf3;
  --status-available-border: #22c55e;
  --status-available-ink: #166534;
  --status-occupied-bg: #eef2f7;
  --status-occupied-border: #cbd5e1;
  --status-occupied-ink: #475569;
  --status-unconfirmed-bg: #fef3c7;
  --status-unconfirmed-border: #f59e0b;
  --status-unconfirmed-ink: #92400e;

  /* Typography */
  --font-sans: 'Plus Jakarta Sans', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;

  /* Radii (hierarchy) */
  --radius-hero: 24px;
  --radius-card: 16px;
  --radius-control: 12px;
  --radius-chip: 8px;
  --radius-pill: 9999px;

  /* Elevation (selective) */
  --shadow-card: 0 2px 12px rgba(15, 30, 75, 0.04);
  --shadow-floating: 0 12px 30px rgba(15, 30, 75, 0.10);
}
```

## Rasio Kontras Terverifikasi (WCAG AA)
- `#0F1E4B` di atas `#FFFFFF`: `16.06:1` (PASS)
- `#0F1E4B` di atas `#F4F7FE`: `14.98:1` (PASS)
- `#475569` di atas `#FFFFFF`: `7.58:1` (PASS)
- `#FFFFFF` di atas `#2563EB` / `#1D4ED8`: `5.17:1` - `6.70:1` (PASS)
- `#0F1E4B` di atas `#FACC15`: `10.49:1` (PASS)
- `#1D4ED8` di atas `#EEF4FF`: `6.07:1` (PASS)
- `#166534` di atas `#ECFDF3`: `6.76:1` (PASS)
- `#92400E` di atas `#FEF3C7`: `6.37:1` (PASS)
- `#CBD5E1` / `#FFFFFF` di atas `#0F1E4B`: `10.82:1` - `16.06:1` (PASS)

## Alasan Keputusan Utama (R-31)
- **Warna:** Kanvas `#F4F7FE` menjaga halaman katalog panjang tetap ringan dibaca; biru kobalt `#2563EB`/`#1D4ED8` menjadi jangkar identitas dan CTA utama; kuning hangat `#FACC15` dibatasi hanya pada 2 titik fokus (badge ketersediaan hero dan tombol survei).
- **Tipografi:** `Plus Jakarta Sans` dipilih karena keterbacaan angka harga Rupiah (`tabular-nums`) dan judul berbahasa Indonesia yang tegas serta hangat tanpa terkesan kaku.
- **Tata Letak:** Komposisi mengikuti urutan kebutuhan calon penghuni: konfirmasi ketersediaan & filter cepat di atas, kartu kamar horizontal agar foto dan spesifikasi terbaca sejajar, peta kode kamar agar seluruh unit langsung terlihat, lalu lokasi, aturan, dan cara menghubungi pengelola.
- **Interaksi & Data:** Seluruh metrik jumlah kamar, harga mulai, grid status kamar, kamar populer, dan chatbot terhubung langsung ke REST API backend tanpa angka fiktif.
