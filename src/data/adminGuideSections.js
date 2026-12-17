// Konten panduan pengelola untuk /admin/panduan.
// Diadaptasi dari panduan pengelola acuan dan disesuaikan penuh dengan menu, rute (/admin/*),
// serta alur nyata web Kost Umik Susi (https://kostumiksusi.live).

export const ADMIN_GUIDE_PRIVACY_NOTE =
  'Jangan menuliskan nama penghuni, nomor HP penghuni, kontak keluarga, nomor rekening, atau catatan pribadi penghuni di kolom mana pun.';

export const ADMIN_GUIDE_SECTIONS = [
  {
    id: 'masuk-dan-keluar',
    number: 1,
    shortLabel: 'Masuk & keluar',
    title: 'Masuk, bantuan lupa kata sandi, dan keluar',
    summary:
      'Cara membuka panel pengelola di https://kostumiksusi.live/admin/login, meminta pengaturan ulang kata sandi, dan keluar dari sesi.',
    quickLink: { to: '/admin', label: 'Buka Beranda panel' },
    blocks: [
      {
        heading: 'Masuk ke panel pengelola',
        steps: [
          'Buka browser di HP atau komputer, lalu kunjungi https://kostumiksusi.live/admin/login (membuka /admin saat belum masuk juga otomatis diarahkan ke halaman ini).',
          'Isi kolom Email dan Kata sandi akun pengelola. Ketuk ikon mata di kanan kolom bila ingin memeriksa ketikan kata sandi.',
          'Ketuk tombol Masuk. Bila berhasil, halaman Ringkasan kamar (/admin) langsung terbuka.',
        ],
      },
      {
        heading: 'Jika lupa kata sandi',
        paragraphs: [
          'Di bawah tombol Masuk tersedia tautan Lupa kata sandi?. Di sistem tim ini, pengaturan ulang kata sandi dilakukan oleh admin teknis melalui perintah server (bukan tautan reset email otomatis). Hubungi pengelola sistem bila Anda kesulitan masuk.',
        ],
      },
      {
        heading: 'Keluar dari panel pengelola',
        steps: [
          'Di HP maupun laptop: buka menu Lainnya (/admin/lainnya), lalu ketuk Keluar di kelompok Bantuan.',
          'Pintasan tambahan: di HP tersedia ikon Keluar pada kepala biru beranda, dan di laptop tersedia tombol Keluar di bagian bawah menu samping kiri.',
        ],
      },
    ],
  },
  {
    id: 'beranda-dan-navigasi',
    number: 2,
    shortLabel: 'Beranda & menu',
    title: 'Membaca beranda dan berpindah halaman',
    summary:
      'Memahami angka pada Ringkasan kamar (/admin), kartu Perlu perhatian, Klik WhatsApp 30 hari, serta tata letak menu HP dan desktop.',
    quickLink: { to: '/admin', label: 'Lihat Ringkasan kamar' },
    blocks: [
      {
        heading: 'Cara membaca Ringkasan kamar',
        bullets: [
          'Tiga kotak status (Tersedia, Belum terkonfirmasi, Terisi): hanya menghitung kamar aktif yang sudah terverifikasi dan tampil di katalog umum.',
          'Kartu Klik WhatsApp: total ketukan tombol WhatsApp di katalog selama 30 hari terakhir (WIB). Klik saat Anda sedang masuk sebagai pengelola tidak ikut dihitung, dan angka ini bukan jumlah penyewa.',
          'Kartu Perlu perhatian: menyusun hal mendesak secara berurutan — tanggal tersedia yang sudah lewat, catatan perawatan belum selesai, kamar draf atau datanya belum lengkap (dengan rincian per kamar), entri FAQ masih draf, kelengkapan profil kost / tanggal mulai data resmi, serta kamar tersedia yang siap dibagikan.',
          'Kartu Paling banyak ditanyakan: hingga 3 kamar dengan klik WhatsApp terbanyak dalam 30 hari terakhir (sama dengan bagian di katalog publik).',
          'Di HP tersedia Aksi cepat (Tambah kamar, Bagikan, Poster, Lihat katalog). Di laptop tersedia kartu Kamar berisi 6 kamar katalog yang paling baru diperbarui.',
        ],
      },
      {
        heading: 'Berpindah halaman di panel',
        bullets: [
          'Di HP (bilah bawah layar) dan di desktop (menu samping kiri), keduanya memakai 5 menu utama yang sama: Beranda, Kamar, Indikator, Bagikan, dan Lainnya. Saat membuka form Tambah atau Ubah kamar di HP, bilah bawah disembunyikan agar bilah simpan tidak tertutup.',
          'Menu Lainnya (/admin/lainnya) dipakai di HP maupun desktop dan mengelompokkan halaman lain secara rapi: Konten kost (Biaya & aturan, Profil kost, Poster), Pantau & analisis (Ringkasan, Riwayat chatbot, Perawatan, Prediksi harga, Lab promosi, Analisis tunggakan), serta Bantuan (Panduan, Lihat katalog publik, Keluar). Menu Lainnya otomatis tersorot saat Anda membuka halaman mana pun di dalamnya.',
        ],
      },
    ],
  },
  {
    id: 'kelola-kamar',
    number: 3,
    shortLabel: 'Tambah & ubah kamar',
    title: 'Menambah dan mengubah data kamar',
    summary:
      'Langkah menambah kamar baru di /admin/kamar/baru, menyaring daftar kamar, mengisi luas (maks 10 m²), dan membedakan fasilitas kamar vs fasilitas bersama.',
    quickLink: { to: '/admin/kamar', label: 'Buka halaman Kamar' },
    blocks: [
      {
        heading: 'Menambah kamar baru',
        steps: [
          'Buka menu Kamar (/admin/kamar), lalu ketuk Tambah kamar (/admin/kamar/baru).',
          'Isi Kode kamar (huruf, angka, tanda hubung, tanpa spasi — tidak bisa diubah setelah disimpan), Tipe kamar, Harga per bulan (Rp), Luas kamar (m², opsional, maks 10 m²), Letak kamar (Rumah depan / Rumah belakang), dan Pendingin (Ada AC / Tanpa AC).',
          'Centang Fasilitas kamar yang memang berada di dalam kamar (misalnya Kasur, Lemari, Meja belajar, Kamar mandi dalam). Fasilitas bersama seperti Dapur bersama, Parkir motor, dan WiFi dikelola satu kali di Profil kost, tidak diulang per kamar.',
          'Ketuk Simpan kamar di bilah bawah. Kamar baru otomatis tersimpan sebagai Draf dengan status Belum terkonfirmasi agar Anda bisa melengkapi foto dan memeriksa data sebelum ditayangkan.',
        ],
      },
      {
        heading: 'Menyaring daftar dan mengubah data kamar',
        bullets: [
          'Di halaman Kamar, gunakan chip saringan Semua, Tersedia, Terisi, atau Belum untuk menyaring kamar katalog. Kamar draf dan kamar tidak aktif berada di bagian Tampilkan kamar nonaktif (N).',
          'Ketuk baris kamar (atau ikon pensil di desktop) untuk membuka halaman ubah kamar (/admin/kamar/[kode]). Setiap kartu — Status, Foto, Data & Fasilitas, Verifikasi, Keaktifan — menyimpan sendiri sehingga isian yang sedang diketik tidak hilang.',
          'Gunakan kartu Kelengkapan data di halaman kamar untuk mengecek apakah foto, luas kamar, fasilitas, dan pembaruan status <= 30 hari sudah terpenuhi.',
        ],
      },
    ],
  },
  {
    id: 'foto-kamar',
    number: 4,
    shortLabel: 'Foto kamar',
    title: 'Mengunggah, mengurutkan, dan menghapus foto',
    summary:
      'Aturan privasi foto, batas hingga 10 foto per kamar (maks 5 MB, JPEG/PNG/WebP), dan pengaturan foto sampul.',
    quickLink: { to: '/admin/kamar', label: 'Kelola foto kamar' },
    note: 'Aturan privasi foto: foto tidak boleh menampilkan penghuni, barang pribadi, KTP, surat, atau dokumen apa pun.',
    blocks: [
      {
        heading: 'Unggah dan kelola foto di halaman kamar',
        steps: [
          'Buka halaman ubah kamar (/admin/kamar/[kode]) lalu menuju kartu Foto kamar.',
          'Ketuk Pilih foto (format JPEG, PNG, atau WebP; maks 5 MB per berkas; hingga 10 foto per kamar). Foto diperkecil otomatis sebelum dikirim agar hemat kuota.',
          'Ketuk Unggah foto dan tunggu pesan konfirmasi.',
          'Foto urutan pertama dipakai sebagai sampul kartu katalog dan pratinjau tautan WhatsApp. Gunakan tombol sampul / urutan untuk mengatur posisi foto, atau Hapus untuk menghapus foto tertentu.',
        ],
      },
    ],
  },
  {
    id: 'status-dan-tanggal-tersedia',
    number: 5,
    shortLabel: 'Status & tanggal',
    title: 'Memperbarui status kamar, Urungkan, dan Tersedia mulai',
    summary:
      'Ubah status langsung satu ketukan, batalkan kesalahan dengan Urungkan, pastikan ulang status rutin, dan atur tanggal Tersedia mulai untuk kamar terisi.',
    quickLink: { to: '/admin/kamar', label: 'Perbarui status kamar' },
    blocks: [
      {
        heading: 'Ubah status satu ketukan dan Urungkan',
        steps: [
          'Di baris daftar kamar (/admin/kamar) atau kartu Status kamar pada halaman detail kamar, ketuk Tersedia, Terisi, atau Belum.',
          'Perubahan langsung tersimpan dan katalog publik langsung ikut terbarui. Notifikasi di bawah layar menampilkan tombol Urungkan bila Anda salah pilih.',
          'Jika status tidak berubah tetapi ingin memperbarui tanggal "Diperbarui ..." agar calon penghuni yakin data masih segar, ketuk tombol Status masih benar di kartu Status kamar.',
        ],
      },
      {
        heading: 'Mengisi tanggal "Tersedia mulai" untuk kamar terisi',
        steps: [
          'Buka halaman ubah kamar yang berstatus Terisi, lalu isi kolom Tersedia mulai (opsional) dengan tanggal antara hari ini sampai 6 bulan ke depan.',
          'Ketuk Simpan tanggal. Selama tanggal belum lewat, katalog dan chatbot menampilkan informasi bahwa kamar akan tersedia mulai tanggal tersebut (bukan kosong sekarang).',
          'Setelah tanggalnya lewat, tulisan otomatis hilang dari katalog dan muncul pengingat di kartu Perlu perhatian agar Anda memeriksa status sebenarnya.',
        ],
      },
    ],
  },
  {
    id: 'verifikasi-nonaktif-hapus',
    number: 6,
    shortLabel: 'Draf, nonaktif & hapus',
    title: 'Draf, verifikasi, menonaktifkan, dan menghapus kamar',
    summary:
      'Cara menayangkan kamar draf ke katalog, menyembunyikan kamar tanpa menghapus data, serta peringatan penghapusan permanen.',
    quickLink: { to: '/admin/kamar', label: 'Atur status kamar' },
    blocks: [
      {
        heading: 'Draf dan Terverifikasi',
        bullets: [
          'Draf: hanya terlihat di panel pengelola, tidak tampil di katalog maupun peta situs (/sitemap.xml).',
          'Terverifikasi: tampil di katalog publik selama kamar aktif. Pastikan harga per bulan sudah terisi sebelum menandai kamar sebagai Terverifikasi di kartu Verifikasi.',
        ],
      },
      {
        heading: 'Nonaktifkan vs Hapus permanen',
        bullets: [
          'Nonaktifkan (disarankan): di kartu Keaktifan, kamar langsung hilang dari katalog dan /sitemap.xml, namun data, foto, dan riwayatnya tetap aman tersimpan. Saat diaktifkan kembali, status otomatis menjadi Belum terkonfirmasi sampai Anda memastikan ulang.',
          'Hapus kamar permanen: tersedia di kartu Hapus kamar dengan dialog konfirmasi yang menyebut kode kamar dan menawarkan alternatif "Nonaktifkan saja". Penghapusan permanen tidak dapat dibatalkan.',
        ],
      },
    ],
  },
  {
    id: 'profil-kost-dan-harga',
    number: 7,
    shortLabel: 'Profil & perkiraan harga',
    title: 'Profil kost dan perkiraan harga pasar (AI tim)',
    summary:
      'Melengkapi profil umum kost, fasilitas bersama, tanggal mulai data resmi, serta membaca perkiraan harga pasar dari model AI tim.',
    quickLink: { to: '/admin/properti', label: 'Buka Profil kost' },
    blocks: [
      {
        heading: 'Mengisi Profil kost (Lainnya → Profil kost)',
        bullets: [
          'Buka Lainnya → Profil kost (/admin/properti), lalu lengkapi nama kost, alamat, nomor WhatsApp pengelola (format 628...), tautan Google Maps, jenis kost (Putra / Putri / Campur), ketentuan listrik, kampus terdekat, dan daftar Fasilitas bersama untuk semua penghuni.',
          'Isi Tanggal mulai data resmi (WIB) setelah penggunaan operasional resmi dimulai. Hari sebelum tanggal tersebut ditandai sebagai masa uji coba pada Ringkasan bulanan dan ekspor CSV Indikator.',
        ],
      },
      {
        heading: 'Perkiraan harga pasar (hanya di panel pengelola)',
        bullets: [
          'Di halaman ubah kamar (/admin/kamar/[kode]) maupun menu Lainnya → Prediksi harga (/admin/prediksi-harga), sistem menampilkan perkiraan kisaran harga pasar dari model AI tim melalui layanan backend.',
          'Angka tersebut selalu berlabel perkiraan, bukan harga resmi. Jika layanan AI sedang tidak tersedia atau lambat, form kamar tetap dapat disimpan seperti biasa.',
        ],
      },
    ],
  },
  {
    id: 'bagikan-dan-poster',
    number: 8,
    shortLabel: 'Bagikan & Poster',
    title: 'Membagikan daftar kamar kosong dan mencetak poster A4',
    summary:
      'Menyusun pesan daftar kamar tersedia dengan urutan prioritas promosi (/admin/bagikan) dan mencetak poster QR A4 (/admin/poster).',
    quickLink: { to: '/admin/bagikan', label: 'Buka halaman Bagikan' },
    blocks: [
      {
        heading: 'Bagikan kamar kosong (/admin/bagikan)',
        steps: [
          'Buka menu Bagikan untuk melihat kelompok Prioritas promosi: Periksa kondisi (punya laporan perawatan terbuka), Lengkapi informasi (foto/ukuran/fasilitas kurang), dan Siap dibagikan (urut dari yang paling lama kosong).',
          'Salin teks yang sudah disusun otomatis dari kamar aktif terverifikasi berstatus Tersedia, lengkap dengan tautan bertanda ?dari=bagikan untuk pencatatan sumber trafik.',
          'Pesan tidak pernah dikirim otomatis — periksa dan sesuaikan teks sebelum menempelkannya ke WhatsApp atau grup kampus.',
        ],
      },
      {
        heading: 'Poster cetak A4 (Lainnya → Poster)',
        steps: [
          'Buka Lainnya → Poster (/admin/poster) untuk menampilkan poster berwarna ukuran A4 siap cetak dengan 6 keunggulan utama dan QR dinamis (mengarah ke https://kostumiksusi.live/?dari=poster).',
          'Poster sengaja tidak mencantumkan harga atau jumlah kamar kosong agar tidak cepat basi saat ditempel lama.',
          'Ketuk Cetak / simpan PDF lalu pilih kertas A4 posisi tegak (portrait); navigasi panel dan tombol otomatis disembunyikan agar pas satu halaman.',
        ],
      },
    ],
  },
  {
    id: 'ringkasan-dan-indikator',
    number: 9,
    shortLabel: 'Ringkasan & Indikator',
    title: 'Ringkasan bulanan pemilik dan Indikator usaha',
    summary:
      'Membaca laporan bulanan siap cetak (/admin/ringkasan), memantau grafik 30 hari, siklus hunian, perbandingan saluran 2×28 hari, dan unduh CSV (/admin/indikator).',
    quickLink: { to: '/admin/indikator', label: 'Buka Indikator usaha' },
    blocks: [
      {
        heading: 'Ringkasan bulanan (Lainnya → Ringkasan)',
        bullets: [
          'Buka Lainnya → Ringkasan (/admin/ringkasan) untuk merangkum satu bulan dalam angka besar dan kalimat ringkas (keadaan kamar, perpindahan masuk/keluar berdasarkan perubahan status, kamar paling lama kosong, kunjungan & klik WhatsApp per sumber, aktivitas chatbot, perawatan, serta bahan pertimbangan pemilik).',
          'Gunakan tombol bulan sebelumnya/berikutnya dan Cetak / simpan PDF (A4) untuk dibagikan kepada pemilik kost.',
        ],
      },
      {
        heading: 'Indikator usaha (/admin/indikator)',
        bullets: [
          'Bagian atas menampilkan maks 4 kartu ringkas (kamar tersedia/terisi, klik WhatsApp 30 hari, kunjungan 30 hari, kamar perlu perhatian), diikuti daftar Yang perlu dilakukan serta grafik sumber klik WhatsApp dan tren mingguan.',
          'Bagian Rincian (tertutup secara bawaan) memuat tabel keterisian bulanan, Siklus hunian & perawatan per kamar, Perbandingan saluran promosi (2×28 hari setelah genap 56 hari data resmi), topik chat belum terjawab, dan tombol Unduh CSV (riwayat status & rekap harian, UTF-8 tanpa data pribadi).',
        ],
      },
    ],
  },
  {
    id: 'faq-dan-katalog-publik',
    number: 10,
    shortLabel: 'Biaya & aturan',
    title: 'Mengelola Biaya & aturan (FAQ) dan fitur katalog publik',
    summary:
      'Menambah, mengubah, memverifikasi entri FAQ di /admin/faq agar tampil di /biaya-dan-aturan dan dipakai chatbot, serta cara kerja katalog publik.',
    quickLink: { to: '/admin/faq', label: 'Kelola Biaya & aturan' },
    blocks: [
      {
        heading: 'Alur verifikasi Biaya & aturan (Lainnya → Biaya & aturan)',
        steps: [
          'Buka Lainnya → Biaya & aturan (/admin/faq), lalu tambahkan entri baru dengan memilih topik, pertanyaan, jawaban, dan catatan sumber opsional. Entri baru otomatis berstatus Draf.',
          'Setelah diperiksa, ketuk Tandai terverifikasi agar langsung muncul di halaman publik /biaya-dan-aturan serta dipakai sebagai fakta konsisten.',
          'Gunakan Kembalikan ke draf atau Nonaktifkan bila aturan berubah (tanpa menghapus riwayat). Jangan tulis nomor rekening atau data pribadi pada jawaban FAQ.',
        ],
      },
      {
        heading: 'Fitur katalog publik yang dilihat calon penghuni',
        bullets: [
          'Bagian Kamar tersedia menampilkan kamar kosong sekarang; semua kamar katalog juga tampil per rumah (Rumah depan / Rumah belakang) beserta statusnya.',
          'Calon penghuni dapat menyaring dengan tombol saringan biasa maupun fitur Cari dengan kalimat (aturan pola teks lokal tanpa mengirim pertanyaan pribadi ke server).',
          'Pada kamar berstatus Terisi atau Belum terkonfirmasi, tampil saran Kamar lain yang mirip (AC dan kamar mandi sama) agar calon penghuni tetap menemukan alternatif tersedia.',
        ],
      },
    ],
  },
  {
    id: 'chatbot-dan-perawatan',
    number: 11,
    shortLabel: 'Chatbot & Perawatan',
    title: 'Riwayat jawaban chatbot dan Catatan perawatan kamar',
    summary:
      'Meninjau 50 jawaban chatbot tersamar (/admin/chatbot) serta mencatat laporan kerusakan kamar/area bersama (/admin/perawatan).',
    quickLink: { to: '/admin/perawatan', label: 'Buka Perawatan' },
    blocks: [
      {
        heading: 'Riwayat jawaban chatbot (Lainnya → Riwayat chatbot)',
        bullets: [
          'Buka Lainnya → Riwayat chatbot (/admin/chatbot) untuk meninjau hingga 50 jawaban chatbot terbaru dengan penanda waktu WIB, kategori intent, dan tanda Fallback bila chatbot mengalihkan pengunjung ke WhatsApp pengelola.',
          'Privasi terjaga: pertanyaan pengunjung, identitas, dan sesi tidak pernah disimpan; alamat, nomor HP, email, dan tautan peta pada teks jawaban disamarkan otomatis; data terhapus otomatis setelah 90 hari.',
          'Bila ada jawaban kurang tepat, perbaiki data sumbernya di menu Kamar, Lainnya → Profil kost, atau Lainnya → Biaya & aturan.',
        ],
      },
      {
        heading: 'Catatan perawatan kamar (Lainnya → Perawatan)',
        steps: [
          'Buka Lainnya → Perawatan (/admin/perawatan), lalu pilih lokasi (kode kamar atau Area bersama), kategori kerusakan, keterangan singkat maks 200 karakter (tanpa nama/kontak penghuni), dan tanggal lapor.',
          'Perbarui status dari Dilaporkan → Dikerjakan → Selesai (isi tanggal selesai tidak lebih awal dari tanggal lapor).',
          'Di halaman yang sama juga tersedia bagian Perkiraan biaya perawatan berlabel SIMULASI sebagai gambaran perencanaan anggaran (bukan biaya aktual tercatat).',
        ],
      },
    ],
  },
  {
    id: 'simulasi-demo-dan-google',
    number: 12,
    shortLabel: 'Demo, Simulasi & SEO',
    title: 'Mode demo, fitur simulasi, penanganan galat, dan Google',
    summary:
      'Menggunakan mode ?demo=1 untuk presentasi, memahami halaman Lab promosi & Analisis tunggakan berlabel SIMULASI, menangani galat jaringan, dan peta situs Google.',
    quickLink: { to: '/admin/lab-promosi', label: 'Buka Lab promosi' },
    blocks: [
      {
        heading: 'Mode demo (?demo=1) dan halaman berlabel SIMULASI',
        bullets: [
          'Beranda (/admin?demo=1), Ringkasan, Indikator, dan Riwayat chatbot menyediakan mode demo dengan spanduk jelas SIMULASI — bukan data usaha Kost Umik Susi agar metrik bisa diperagakan saat data operasional masih baru. Unduh CSV otomatis dinonaktifkan selama mode demo.',
          'Di kelompok Lainnya → Pantau & analisis, halaman Lab promosi (/admin/lab-promosi) dan Analisis tunggakan (/admin/analisis-tunggakan) menggunakan data simulasi berlabel SIMULASI (tanpa data penghuni asli dan tanpa pengiriman WhatsApp otomatis) untuk membantu memahami konsep uji pesan promosi dan pengingat sebelum jatuh tempo.',
        ],
      },
      {
        heading: 'Bila muncul pesan gagal & agar mudah ditemukan di Google',
        bullets: [
          'Jika koneksi terputus saat menyimpan data atau mengunggah foto, jangan panik — data lama tidak rusak. Muat ulang halaman atau daftar foto dulu sebelum mengulang aksi agar tidak tercatat ganda.',
          'Situs sudah menyediakan peta situs dinamis di https://kostumiksusi.live/sitemap.xml (otomatis mengikuti kamar aktif terverifikasi dan /biaya-dan-aturan, mengecualikan kamar nonaktif dan /admin) serta https://kostumiksusi.live/robots.txt.',
          'Untuk Profil Bisnis Google di Google Maps, klaim dan kelola langsung memakai akun Google pengelola sendiri lalu cantumkan alamat https://kostumiksusi.live pada kolom situs web. Jangan bagikan kata sandi akun Google usaha ke siapa pun.',
        ],
      },
    ],
  },
];
