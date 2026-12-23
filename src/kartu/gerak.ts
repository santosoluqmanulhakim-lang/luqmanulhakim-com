// Animasi ringan: tulisan masuk berurutan, stiker dan hiasan terus bergerak pelan.
// Semua dihitung dari waktu, digambar di kanvas yang sama. Tidak ada pustaka animasi.
import { isiTeks, milikUser, type Doc, type Layer } from './model';
import type { Gerak } from './lukis';

export type Jenis = 'urut' | 'jatuh' | 'pop' | 'diam';
export const JENIS: Record<Jenis, string> = { urut: 'Berurutan', jatuh: 'Jatuh', pop: 'Membesar', diam: 'Diam' };
/** Keadaan satu kata; dx dan dy dalam satuan kartu. */
export interface Kata { a: number; dy: number; k: number }

const batas = (u: number) => (u < 0 ? 0 : u > 1 ? 1 : u);
const halus = (u: number) => 1 - (1 - u) ** 3;
const lewat = (u: number) => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2; // sedikit melewati ukuran akhir
function pantul(u: number) {
  if (u < 0.55) return (u / 0.55) ** 2;
  if (u < 0.82) return 1 - 0.09 * (1 - ((u - 0.685) / 0.135) ** 2);
  return 1 - 0.02 * (1 - ((u - 0.91) / 0.09) ** 2);
}
export function kataPada(j: Jenis, u0: number, jauh = 300): Kata {
  const u = batas(u0);
  if (j === 'jatuh') return { a: batas(u * 5), dy: (pantul(u) - 1) * jauh, k: 1 };
  if (j === 'pop') return { a: batas(u * 4), dy: 0, k: Math.max(0.01, lewat(u)) };
  return { a: halus(u), dy: (1 - halus(u)) * 34, k: 1 };
}

const DIAM = new Set(['selotip', 'klip', 'prangko', 'capmaaf', 'lunas']);
interface Jadwal { jauh: number; mulai: number; jeda: number; lama: number }
export interface Rencana { jadwal: Map<string, Jadwal>; benda: Map<string, number>; usai: number }

/** Tulisan masuk sesuai urutan baca, dari atas ke bawah; nama di bawah judul menunggu pesannya. */
export function rencana(d: Doc, j: Jenis): Rencana {
  const jadwal = new Map<string, Jadwal>(), benda = new Map<string, number>(); let t = 0.3;
  if (j === 'diam') return { jadwal, benda, usai: 0 };
  d.layers.filter((l) => l.bingkai === 'polaroid').forEach((l) => { benda.set(l.id, t); t += 0.28; });
  const yj = d.layers.find((l) => l.key === 'judul')?.y ?? 0, urutan = (l: Layer) => l.y + ((l.key === 'dari' || l.key === 'untuk') && l.y > yj ? 260 : 0);
  for (const l of d.layers.filter((a) => a.k === 't' && !a.label).sort((a, b) => urutan(a) - urutan(b) || a.x - b.x)) {
    const n = isiTeks(d, l).split(/\s+/).filter(Boolean).length || 1, besar = l.key === 'judul', jeda = Math.min(besar ? 0.2 : 0.085, 2 / n), lama = besar ? 0.75 : 0.55;
    jadwal.set(l.id, { jauh: l.size! * 2.4, mulai: t, jeda, lama }); t += n * jeda + (besar ? 0.4 : 0.22);
  }
  let s = 0.6; for (const l of d.layers) if (l.k === 's' || l.label) { benda.set(l.id, s); s += 0.16; }
  return { jadwal, benda, usai: Math.max(t, s) + 0.8 };
}

export function gerakPada(d: Doc, r: Rencana, j: Jenis, t: number) {
  const m = new Map<string, Gerak>(); if (j === 'diam') return m;
  d.layers.forEach((l: Layer, i) => {
    const b = r.benda.get(l.id); if (b === undefined) return;
    const q = kataPada(j, (t - b) / 0.75), g: Gerak = { angkat: 0, miring: 0, dx: 0, dy: q.dy, k: q.k, a: q.a };
    if (l.k === 's' && milikUser(l) && !DIAM.has(l.stiker!)) {
      const w = Math.max(0, t - b), kuat = batas(w / 1.5);
      if (l.stiker === 'bintang') g.miring = w * 0.45; else { g.miring = Math.sin(w * 1.5 + i) * 0.085 * kuat; g.dy += Math.sin(w * 1.15 + i * 2) * 7 * kuat; }
    }
    m.set(l.id, g);
  });
  return m;
}
/** Dipanggil pelukis untuk tiap kata; tanpa jadwal berarti tampil biasa. */
export const kataDari = (r: Rencana, j: Jenis, t: number, id: string) => { const s = r.jadwal.get(id); return s && t < r.usai ? (i: number) => kataPada(j, (t - s.mulai - i * s.jeda) / s.lama, s.jauh) : undefined; };
