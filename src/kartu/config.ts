// Satu-satunya berkas yang perlu diubah setiap tahun.
export const TAHUN = 1448;
export const PENERBIT = { nama: 'Penerbit Luqmanulhakim', url: 'https://luqmanulhakim.com' };

/** Lama kartu bertautan pendek disimpan. Samakan dengan UMUR_HARI di functions/api/kartu/index.ts. */
export const UMUR_HARI = 60;

export type Momen = 'ramadhan' | 'lebaran';
/** Sejak tanggal ini laman terbuka dalam mode Idul Fitri; sebelumnya mode Ramadhan. */
export const MULAI_LEBARAN = '2027-03-05';
export const MOMEN_AWAL: Momen = Date.now() >= Date.parse(MULAI_LEBARAN + 'T00:00:00+07:00') ? 'lebaran' : 'ramadhan';

export const ISI = {
  lebaran: {
    judul: 'Selamat Idul Fitri',
    pesan: 'Taqabbalallahu minna wa minkum. Maafkan kata yang tajam, janji yang terlewat, dan pesan yang lama tak dibalas.',
    dari: 'Keluarga di rumah',
    untuk: 'Kamu sekeluarga',
    asal: 'Jakarta',
    tujuan: 'Kampung',
  },
  ramadhan: {
    judul: 'Marhaban ya Ramadhan',
    pesan: 'Waktu berlalu, rindu pun bertemu. Selamat datang bulan penuh ampunan.',
    dari: 'Keluarga di rumah',
    untuk: 'Kamu sekeluarga',
    asal: "Sya'ban",
    tujuan: 'Syawal',
  },
} as const;

export const KUTIPAN: Record<Momen, string[]> = {
  lebaran: [
    'Taqabbalallahu minna wa minkum. Mohon maaf lahir dan batin.',
    'Maaf untuk grup keluarga yang sering saya baca tetapi jarang saya balas.',
    'Rumah boleh jauh, maaf semoga sampai lebih dulu.',
    'Tahun ini belum bisa pulang. Titip salam dan peluk untuk semua di rumah.',
    'Semoga Allah menerima puasa, shalat, dan sedekah kita, lalu mempertemukan kita lagi dengan Ramadhan.',
  ],
  ramadhan: [
    'Semoga dimudahkan puasanya, dilapangkan waktunya, dan diterima amalnya. Maafkan salah kami sebelum bulan ini dimulai.',
    'Mohon maaf lahir dan batin. Mari masuk Ramadhan dengan hati yang lebih ringan.',
    'Semoga sahurnya tidak kesiangan dan tilawahnya tidak ketinggalan.',
    'Selamat berpuasa. Semoga lelahnya bernilai ibadah.',
  ],
};

/** Suara kartu. Menambah suara: taruh NAMA.mp3 (untuk kartu) dan NAMA.aac (untuk video) di public/kartu-suara/,
 * lalu tambahkan satu baris di sini. Berkas .aac: ffmpeg -i NAMA.mp3 -ac 1 -ar 44100 -c:a aac -b:a 96k -f adts NAMA.aac */
export const SUARA: Record<string, { nama: string; berkas: string; momen: Momen }> = {
  ramadhan: { nama: 'Ramadhan', berkas: '/kartu-suara/ramadhan.mp3', momen: 'ramadhan' },
  takbir: { nama: 'Takbir', berkas: '/kartu-suara/takbir.mp3', momen: 'lebaran' },
};
/** Suara bawaan tiap momen; kosong berarti tanpa suara. */
export const SUARA_AWAL: Record<Momen, string> = { ramadhan: 'ramadhan', lebaran: 'takbir' };

export const TIKET = {
  lebaran: { jenis: 'Tiket mudik', nomor: `ID ${TAHUN}`, baris: [['Berangkat', "Ba'da shalat Id"], ['Kursi', 'Ruang tamu'], ['Bagasi', 'Rindu, 1 koper']] },
  ramadhan: { jenis: 'Tiket Ramadhan', nomor: `RM ${TAHUN}`, baris: [['Berangkat', 'Waktu sahur'], ['Kursi', 'Shaf depan'], ['Transit', 'Buka puasa']] },
};

export const KORAN = {
  lebaran: {
    nama: 'Kabar Lebaran', edisi: `1 Syawal ${TAHUN} H`, harga: 'Harga: satu senyuman',
    berita: [
      ['Kaleng biskuit dibuka, isinya rengginang', 'Tamu mengaku sudah menduga sejak tahun lalu, tetapi tetap mengambil dua.'],
      ['Cuaca', 'Cerah merata. Berpeluang opor dari pagi hingga malam.'],
      ['Stok maaf aman', 'Warga diminta tidak menimbun. Bagikan selagi hangat.'],
    ],
  },
  ramadhan: {
    nama: 'Kabar Ramadhan', edisi: `Ramadhan ${TAHUN} H`, harga: 'Harga: satu senyuman',
    berita: [
      ['Kolak habis sebelum magrib', 'Warga memilih sabar. Penjual berjanji menambah satu panci besok.'],
      ['Lalu lintas', 'Jalur tidur siang padat merayap selepas zuhur.'],
      ['Imbauan sahur', 'Pasang dua alarm. Alarm pertama terbukti mudah dimatikan.'],
    ],
  },
};

/** Baris kredit di poster film: [peran, orang]. */
export const KREDIT = {
  lebaran: { atas: 'Segera di ruang tamu terdekat', tanggal: `1 Syawal ${TAHUN} H`, peran: [['penata rasa', 'Nenek'], ['penata parkir', 'Paman'], ['pengarah foto keluarga', 'Ayah'], ['naskah maaf', 'Kita semua'], ['katering opor', 'Ibu'], ['pemeran pembantu cuci piring', 'Para sepupu']] },
  ramadhan: { atas: 'Tayang tiga puluh malam', tanggal: `Ramadhan ${TAHUN} H`, peran: [['penata sahur', 'Ibu'], ['alarm pertama', 'Ayah'], ['alarm kedua', 'Ibu lagi'], ['pengarah takjil', 'Paman'], ['pemburu kolak', 'Para sepupu'], ['doa dan dukungan', 'Nenek']] },
};

export const STRUK = {
  lebaran: {
    barang: [['30', 'Puasa', 'semoga diterima'], ['1', 'Salah kata', 'mohon maaf'], ['1', 'Salah sikap', 'mohon maaf'], ['1', 'Rindu kampung', 'terbayar'], ['3', 'Piring opor', 'boleh tambah']],
    total: ['Total', 'Maaf lahir batin'], bayar: ['Kembali', 'Senyum'],
  },
  ramadhan: {
    barang: [['30', 'Sahur', 'jangan telat'], ['5', 'Shalat sehari', 'tepat waktu'], ['1', 'Tilawah', 'tiap malam'], ['3', 'Kurma', 'saat berbuka'], ['0', 'Gibah', 'stok kosong']],
    total: ['Total', 'Semoga berkah'], bayar: ['Kembali', 'Hati lapang'],
  },
};
