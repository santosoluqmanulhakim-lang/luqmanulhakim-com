// Data laman /perangkat-ajar.
// Isi `url` dengan tautan Google Drive berkas contoh (akses: "Siapa saja yang memiliki link").
// Bila `url` kosong, tombol kartu membuka folder publik FOLDER_CONTOH.

export type MapelPA = 'bi' | 'mtk' | 'ipas';
export type JenisPA = 'rpp' | 'prota' | 'atp';

// Folder publik "Contoh Gratis". Kartu tanpa `url` membuka folder ini.
export const FOLDER_CONTOH = 'https://drive.google.com/drive/folders/1T6m6GF1hyObKfgTm-UYBGaJrYKxSLugN?usp=sharing';

export interface ContohPA {
  jenis: JenisPA;
  mapel: MapelPA;
  kelas: number;
  kelasLabel?: string;
  judul: string;
  keterangan: string;
  format: 'docx' | 'xlsx';
  url: string;
}

export const namaMapel: Record<MapelPA, string> = {
  bi: 'Bahasa Indonesia',
  mtk: 'Matematika',
  ipas: 'IPAS',
};

export const namaJenis: Record<JenisPA, string> = {
  rpp: 'RPP / Modul Ajar',
  prota: 'Prota dan Prosem',
  atp: 'Alur Tujuan Pembelajaran',
};

export const contohPerangkat: ContohPA[] = [
  { jenis: 'rpp', mapel: 'bi', kelas: 1, judul: 'RPP Bahasa Indonesia Kelas 1', keterangan: 'Bab 1 · tujuan, langkah per pertemuan, dan asesmen', format: 'docx', url: '' },
  { jenis: 'rpp', mapel: 'mtk', kelas: 2, judul: 'RPP Matematika Kelas 2', keterangan: 'Bab 1 · tujuan, langkah per pertemuan, dan asesmen', format: 'docx', url: '' },
  { jenis: 'rpp', mapel: 'ipas', kelas: 3, judul: 'RPP IPAS Kelas 3', keterangan: 'Bab 5 · lengkap dengan panduan Proyek Miniku', format: 'docx', url: '' },
  { jenis: 'rpp', mapel: 'bi', kelas: 4, judul: 'RPP Bahasa Indonesia Kelas 4', keterangan: 'Bab 1 · tujuan, langkah per pertemuan, dan asesmen', format: 'docx', url: '' },
  { jenis: 'rpp', mapel: 'mtk', kelas: 5, judul: 'RPP Matematika Kelas 5', keterangan: 'Bab 1 · lengkap dengan panduan Proyek Miniku', format: 'docx', url: '' },
  { jenis: 'rpp', mapel: 'ipas', kelas: 6, judul: 'RPP IPAS Kelas 6', keterangan: 'Bab 5 · lengkap dengan panduan Proyek Miniku', format: 'docx', url: '' },
  { jenis: 'prota', mapel: 'bi', kelas: 2, judul: 'Prota dan Prosem Bahasa Indonesia Kelas 2', keterangan: 'Satu berkas · prota setahun dan prosem semester 1–2, JP dan pekan dihitung otomatis', format: 'xlsx', url: '' },
  { jenis: 'prota', mapel: 'ipas', kelas: 5, judul: 'Prota dan Prosem IPAS Kelas 5', keterangan: 'Satu berkas · prota setahun dan prosem semester 1–2, JP dan pekan dihitung otomatis', format: 'xlsx', url: '' },
  { jenis: 'atp', mapel: 'ipas', kelas: 5, kelasLabel: 'Fase C · Kelas 5–6', judul: 'ATP IPAS Fase C', keterangan: 'Tujuan pembelajaran per subbab, keterampilan proses, dan peta materi esensial', format: 'docx', url: '' },
];

export const pratinjau = [
  { src: '/perangkat-ajar/pratinjau-prota.webp', judul: 'Program Tahunan', sub: 'IPAS Kelas 5 · Excel', format: 'xlsx' },
  { src: '/perangkat-ajar/pratinjau-promes.webp', judul: 'Program Semester', sub: 'IPAS Kelas 5 · Excel', format: 'xlsx' },
  { src: '/perangkat-ajar/pratinjau-atp.webp', judul: 'Alur Tujuan Pembelajaran', sub: 'IPAS Fase C · Word', format: 'docx' },
  { src: '/perangkat-ajar/pratinjau-rpp.webp', judul: 'RPP / Modul Ajar', sub: 'Matematika Kelas 3 · Word', format: 'docx' },
] as const;
