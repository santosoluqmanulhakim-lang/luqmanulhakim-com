// Laman tetap yang ikut dicari lewat tombol "Cari" di header.
// Berita dan buku masuk otomatis (lihat src/pages/cari.json.ts).
// Setiap membuat laman baru, tambahkan satu baris di sini.
// `kunci`: kata lain yang mungkin diketik pengunjung, tidak ditampilkan.

export interface LamanCari {
  judul: string;
  ringkas: string;
  url: string;
  jenis: 'Laman' | 'Aplikasi' | 'Unduhan';
  kunci?: string;
}

export const lamanCari: LamanCari[] = [
  { judul: 'Buku Kurikulum Merdeka', ringkas: 'Daftar isi dan sampel buku IPAS, Matematika, dan Bahasa Indonesia sesuai CP 2025.', url: '/buku-kumer/', jenis: 'Laman', kunci: 'kumer sekolah islam sdit sd mi pkbm' },
  { judul: 'Katalog Buku', ringkas: 'Seri Anak Islam Belajar: IPAS, Matematika, Bahasa Indonesia, dan Tematik K13.', url: '/katalog/', jenis: 'Laman', kunci: 'daftar buku harga' },
  { judul: 'Buku Tematik K13', ringkas: 'Kelas 1–4, semester 1 dan 2, untuk sekolah yang masih memakai K13.', url: '/katalog/#tematik', jenis: 'Laman', kunci: 'kurikulum 2013' },
  { judul: 'Pratinjau Katalog', ringkas: 'Lihat katalog buku sebelum mengunduh PDF.', url: '/pratinjau-katalog/', jenis: 'Laman', kunci: 'download unduh katalog pdf' },
  { judul: 'Galeri Sampel Buku', ringkas: 'Contoh halaman setiap buku, bisa disaring per mapel dan kelas.', url: '/sampel/', jenis: 'Laman', kunci: 'contoh isi buku preview' },
  { judul: 'Pemesanan Buku', ringkas: 'Formulir pemesanan dan pre-order tahun pelajaran 2027/2028.', url: 'https://pesan.luqmanulhakim.com', jenis: 'Laman', kunci: 'pesan beli order preorder pre-order harga' },
  { judul: 'Dapatkan Penawaran', ringkas: 'Minta penawaran buku untuk sekolah, dikirim ke email.', url: '/penawaran/', jenis: 'Laman', kunci: 'harga surat penawaran sekolah' },
  { judul: 'Perangkat Ajar Guru', ringkas: 'Contoh gratis RPP, prota, prosem, dan ATP Kurikulum Merdeka.', url: '/perangkat-ajar/', jenis: 'Unduhan', kunci: 'modul ajar promes administrasi guru alur tujuan pembelajaran program tahunan semester download' },
  { judul: 'Daftar Isi Buku', ringkas: 'Materi per semester buku IPAS, Matematika, dan Bahasa Indonesia kelas 1–6.', url: '/daftar-isi-buku/', jenis: 'Laman', kunci: 'daftar isi materi bab kurikulum merdeka kumer sdit sd islam pdf' },
  { judul: 'Materi Pendukung', ringkas: 'Referensi dan materi pendukung pembelajaran untuk guru.', url: '/download-materi-pendukung/', jenis: 'Unduhan', kunci: 'download unduh referensi' },
  { judul: 'Lembar Kegiatan Ramadhan', ringkas: 'Pantauan ibadah 30 hari untuk Kelas 1–6, gratis dan siap cetak A4.', url: '/lembar-kegiatan-ramadhan/', jenis: 'Unduhan', kunci: 'puasa buku ramadhan worksheet mutabaah jurnal pdf download' },
  { judul: 'Kartu Ucapan Ramadhan & Idul Fitri', ringkas: 'Buat kartu ucapan sendiri, lalu bagikan.', url: '/kartu-ucapan/', jenis: 'Aplikasi', kunci: 'lebaran ied eid selamat hari raya' },
  { judul: 'Ayo Berlatih', ringkas: 'Latihan soal SD per bab, dengan petunjuk dan pembahasan.', url: 'https://latihan.luqmanulhakim.com', jenis: 'Aplikasi', kunci: 'latihan soal matematika bahasa indonesia ipas kelas 1 2 3 4 5 6 kuis ulangan' },
  { judul: 'Latihan TKA SD', ringkas: 'Latihan Tes Kemampuan Akademik Bahasa Indonesia dan Matematika.', url: 'https://tka.luqmanulhakim.com', jenis: 'Aplikasi', kunci: 'tes kemampuan akademik soal ujian kelas 6' },
  { judul: 'Uji Kemampuan Guru SDIT', ringkas: 'Tes penguasaan materi dan kompetensi guru, hasilnya langsung keluar.', url: '/tes', jenis: 'Aplikasi', kunci: 'tes kompetensi guru pedagogis adab ujian' },
  { judul: 'Alat Gratis untuk Guru', ringkas: 'Edit, gabung, dan kompres PDF serta perkecil foto, langsung di browser.', url: '/tools/', jenis: 'Aplikasi', kunci: 'tools gabung pisah edit pdf editor toolkit watermark' },
  { judul: 'Kompres & Perkecil Gambar', ringkas: 'Perkecil foto, ubah ke WebP, atau kompres PNG tetap transparan.', url: '/tools/kompres-gambar/', jenis: 'Aplikasi', kunci: 'kompres foto perkecil ukuran gambar png jpg jpeg webp tinypng resize' },
  { judul: 'Semua Aplikasi', ringkas: 'Aplikasi pendukung buku untuk sekolah Islam, termasuk PPDB/SPMB online.', url: '/app/', jenis: 'Laman', kunci: 'ppdb spmb pendaftaran murid baru' },
  { judul: 'Berita & Info', ringkas: 'Kabar dan informasi terbaru untuk sekolah dan keluarga.', url: '/berita/', jenis: 'Laman', kunci: 'artikel pengumuman' },
  { judul: 'Mitra Pemasaran', ringkas: 'Program mitra pemasaran buku dan cara mendaftar.', url: '/reseller/', jenis: 'Laman', kunci: 'agen reseller distributor gabung mitra' },
  { judul: 'Tentang Kami', ringkas: 'Mengenal Penerbit Luqmanulhakim.', url: '/tentang', jenis: 'Laman', kunci: 'profil penerbit' },
  { judul: 'Kontak', ringkas: 'WhatsApp, email, dan rekening pembayaran.', url: '/#kontak', jenis: 'Laman', kunci: 'alamat telepon wa nomor hubungi rekening transfer' },
  { judul: 'Kritik & Saran', ringkas: 'Sampaikan masukan untuk perbaikan buku.', url: '/masukan/', jenis: 'Laman', kunci: 'masukan ralat salah cetak koreksi' },
];

// Muncul sebelum pengunjung mengetik.
export const pintasanCari = ['/buku-kumer/', '/sampel/', '/perangkat-ajar/', '/lembar-kegiatan-ramadhan/'];
