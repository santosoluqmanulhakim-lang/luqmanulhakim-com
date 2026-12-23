// Indeks pencarian, dibuat sekali saat build. Diunduh hanya ketika pencarian dibuka.
import { getCollection } from 'astro:content';
import { seoBookPages } from '../data/katalog';
import { lamanCari } from '../data/laman-cari';
import type { ButirCari } from '../scripts/cari';

const polos = (md: string) =>
  md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export async function GET() {
  const berita = (await getCollection('berita', ({ data }) => !data.draft))
    .sort((a, b) => b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf());

  const butir: ButirCari[] = [
    ...lamanCari.map((l) => ({ j: l.judul, r: l.ringkas, u: l.url, k: l.jenis, s: l.kunci })),
    ...seoBookPages.map((b) => ({
      j: b.title,
      r: `${b.bookLabel} · ${b.semesterLabel}`,
      u: `/buku/${b.slug}/`,
      k: 'Buku',
      s: `buku kumer kurikulum merdeka sd sdit ${b.code === 'bind' ? 'bindo' : b.code}`,
      t: polos(b.outline.replace('Daftar Isi Buku', '')),
    })),
    ...berita.map((p) => ({
      j: p.data.title,
      r: p.data.summary,
      u: `/berita/${p.id}/`,
      k: 'Berita',
      s: `artikel ${p.data.category}`,
      t: polos(p.body ?? ''),
    })),
  ];

  return new Response(JSON.stringify(butir), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
