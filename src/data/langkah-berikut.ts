// Kotak "langkah berikutnya" di akhir berita, menyesuaikan topik tulisan.
// Topik ditebak dari judul, ringkasan, dan kategori. Untuk menentukan sendiri,
// tulis di frontmatter berita, misalnya: topik: ramadhan
import type { CollectionEntry } from 'astro:content';

type Berita = CollectionEntry<'berita'>;
export type Topik = 'kurikulum' | 'ujian' | 'ramadhan' | 'umum';

interface Langkah {
  tanya: string;
  tautan: { teks: string; ket: string; href: string }[];
}

export const langkah: Record<Topik, Langkah> = {
  kurikulum: {
    tanya: 'Sedang menyiapkan materi semester ini?',
    tautan: [
      { teks: 'Lihat perangkat ajar', ket: 'Contoh gratis RPP, prota, prosem, dan ATP', href: '/perangkat-ajar/' },
      { teks: 'Baca daftar isi buku', ket: 'IPAS, Matematika, dan Bahasa Indonesia kelas 1–6', href: '/daftar-isi-buku/' },
    ],
  },
  ujian: {
    tanya: 'Bantu anak berlatih mandiri di rumah',
    tautan: [
      { teks: 'Latihan TKA SD', ket: 'Bahasa Indonesia dan Matematika', href: 'https://tka.luqmanulhakim.com' },
      { teks: 'Latihan soal per bab', ket: 'Kelas 1–6, dengan petunjuk dan pembahasan', href: 'https://latihan.luqmanulhakim.com' },
    ],
  },
  ramadhan: {
    tanya: 'Siapkan kegiatan untuk murid dan guru',
    tautan: [
      { teks: 'Unduh Lembar Kegiatan Ramadhan', ket: 'Gratis untuk Kelas 1–6, siap cetak A4', href: '/lembar-kegiatan-ramadhan/' },
      { teks: 'Ikuti Uji Kemampuan Guru', ket: 'Tes daring, hasilnya langsung keluar', href: '/tes' },
    ],
  },
  umum: {
    tanya: 'Mencari bahan untuk kelas Anda?',
    tautan: [
      { teks: 'Lihat sampel buku', ket: 'Contoh halaman per mapel dan kelas', href: '/sampel/' },
      { teks: 'Lihat perangkat ajar', ket: 'Contoh gratis RPP, prota, prosem, dan ATP', href: '/perangkat-ajar/' },
    ],
  },
};

const POLA: [Exclude<Topik, 'umum'>, RegExp][] = [
  ['ramadhan', /\b(ramadh?an|puasa|idul|lebaran|zakat|kegiatan sekolah|pesantren kilat)\b/gi],
  ['ujian', /\b(tka|ujian|latihan|berlatih|soal|asesmen|ulangan|tips belajar|belajar anak)\b/gi],
  ['kurikulum', /\b(kurikulum|merdeka|k13|cp|capaian|perangkat ajar|buku ajar|rpp|prota|prosem|atp|modul|mengajar)\b/gi],
];

export function topikBerita({ data }: Berita): Topik {
  if (data.topik) return data.topik;
  const teks = `${`${data.title} ${data.category} `.repeat(3)} ${data.summary}`;
  const [topik, skor] = POLA.map(([t, pola]) => [t, teks.match(pola)?.length ?? 0] as const)
    .reduce((a, b) => (b[1] > a[1] ? b : a));
  return skor > 0 ? topik : 'umum';
}

// Topik yang sama didahulukan, sisanya dari yang terbaru.
export function beritaTerkait(ini: Berita, semua: Berita[], jumlah = 2): Berita[] {
  const topik = topikBerita(ini);
  return semua
    .filter((p) => p.id !== ini.id)
    .sort((a, b) =>
      Number(topikBerita(b) === topik) - Number(topikBerita(a) === topik) ||
      b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf())
    .slice(0, jumlah);
}
