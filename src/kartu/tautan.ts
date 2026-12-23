// Dua cara mengirim: tautan pendek /k/ID (kartu dan foto jernih disimpan sementara di server),
// dan cadangan #k=... yang memuat semuanya di alamat, dipakai bila server tidak tersedia.
import { KUTIPAN, SUARA } from './config';
import { isiPenuh, kanvas, muatFoto } from './gambar';
import { JENIS, type Jenis } from './gerak';
import type { Foto } from './lukis';
import { dokBaru, jepit, milikUser, PALET, type Doc, type Isi, type Kunci, type Layer, type Olah } from './model';
import { STIKER } from './stiker';
import { TEMA } from './tema';
import { HURUF } from './teks';

const KUNCI: Kunci[] = ['judul', 'pesan', 'dari', 'untuk', 'asal', 'tujuan'];
const SEL = 4200; // jumlah titik foto dalam satu tautan
const b64 = (u: Uint8Array) => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const b = (v: number, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k; };

function perasFoto(d: Doc, foto: Foto) {
  const ada = d.layers.filter((l) => l.k === 'f' && foto[l.slot!]);
  return ada.map((l) => {
    const rasio = l.w! / l.h!, n = SEL / ada.length, h = Math.round(Math.sqrt(n / rasio)), w = Math.round(h * rasio);
    // diperkecil bertahap supaya wajah tidak bergerigi
    const besar = kanvas(w * 4, h * 4), c = kanvas(w, h), x = c.getContext('2d', { willReadFrequently: true })!, y = besar.getContext('2d')!;
    y.imageSmoothingQuality = x.imageSmoothingQuality = 'high'; isiPenuh(y, foto[l.slot!]!, w * 4, h * 4, d.potong[l.slot!]); x.drawImage(besar, 0, 0, w, h);
    const px = x.getImageData(0, 0, w, h).data, u = new Uint8Array(Math.ceil((w * h) / 2));
    let lo = 255, hi = 0; const g = Array.from({ length: w * h }, (_, i) => { const v = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11; lo = Math.min(lo, v); hi = Math.max(hi, v); return v; });
    g.forEach((v, i) => { const q = jepit(Math.round(((v - lo) / Math.max(1, hi - lo)) * 15 + (Math.random() - 0.5) * 0.8), 0, 15); u[i >> 1] |= i & 1 ? q : q << 4; });
    return [l.slot, w, h, b64(u)];
  });
}
/** Untuk olahan berwarna: foto kecil WebP/JPEG, mutunya diturunkan sampai muat dalam jatah tautan. */
const JATAH = 5400;
function fotoWarna(d: Doc, foto: Foto) {
  const ada = d.layers.filter((l) => l.k === 'f' && foto[l.slot!]), jatah = JATAH / ada.length;
  return ada.map((l) => {
    for (let sisi = 300 / Math.sqrt(ada.length); ; sisi *= 0.85) {
      const r = Math.sqrt(l.w! / l.h!), c = kanvas(sisi * r, sisi / r), x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; isiPenuh(x, foto[l.slot!]!, c.width, c.height, d.potong[l.slot!]);
      for (const m of [0.6, 0.45, 0.32, 0.2]) {
        let u = c.toDataURL('image/webp', m), t = 'w'; if (!u.startsWith('data:image/webp')) { u = c.toDataURL('image/jpeg', m); t = 'j'; }
        const s = u.slice(u.indexOf(',') + 1); if (s.length * 0.75 <= jatah || sisi < 40) return [l.slot, t, s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')];
      }
    }
  });
}
function bukaFoto(w: number, h: number, s: string) {
  if (!(w > 0 && h > 0 && w * h <= SEL * 1.2)) return null;
  const u = un64(s), c = kanvas(w, h), x = c.getContext('2d')!, im = x.createImageData(w, h);
  for (let i = 0; i < w * h; i++) { const q = ((i & 1 ? u[i >> 1] & 15 : u[i >> 1] >> 4) || 0) * 17; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = q; im.data[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); return c;
}

export function kemas(d: Doc, foto: Foto, rahasia: string, denganFoto: boolean) {
  const asli = new Map(TEMA[d.tpl].layers(d).map((l) => [l.id, l])), geser: unknown[] = [], punya: unknown[] = [];
  for (const l of d.layers) {
    const pos = [b(l.x), b(l.y), b(l.r, 3), b(l.s, 2)];
    if (milikUser(l)) punya.push(l.k === 's' ? [l.stiker, ...pos] : ['', ...pos, l.text, l.font, b(l.w!), l.size, l.warna, l.label ? 1 : 0]);
    else { const a = asli.get(l.id); asli.delete(l.id); if (a && (Math.abs(a.x - l.x) > 0.5 || Math.abs(a.y - l.y) > 0.5 || Math.abs(a.r - l.r) > 0.001 || Math.abs(a.s - l.s) > 0.005)) geser.push([l.id, ...pos]); }
  }
  const o: Record<string, unknown> = { m: d.momen === 'lebaran' ? 1 : 0, t: d.tpl, p: d.pal, r: d.rasio, o: d.olah, a: d.anim, s: d.suara, f: KUNCI.map((k) => d.f[k]) };
  if (geser.length) o.g = geser; if (punya.length) o.u = punya; if (asli.size) o.h = [...asli.keys()];
  let ekor = '';
  if (rahasia.trim()) o.x = rahasia.trim();
  if (denganFoto) { const f = d.olah === 'tinta' || d.olah === 'koran' ? perasFoto(d, foto) : fotoWarna(d, foto); if (f.length) { o.b = f.map((a) => a.slice(0, -1)); ekor = f.map((a) => '.' + a.at(-1)).join(''); } }
  // data foto ditaruh di luar JSON supaya tidak disandikan base64 dua kali
  return '#k=' + b64(new TextEncoder().encode(JSON.stringify(o))) + ekor;
}

export interface Kiriman { d: Doc; foto: Foto; rahasia: string }
/** Isi tautan berasal dari orang lain: semua nilai diperiksa, dan teks hanya pernah digambar, tidak pernah menjadi HTML. */
/** Foto untuk tautan pendek: dipotong sesuai bingkainya, sisi panjang sampai 1500 px. */
const fotoJernih = (d: Doc, foto: Foto) => Promise.all(d.layers.filter((l) => l.k === 'f' && foto[l.slot!]).map(async (l) => {
  const f = foto[l.slot!]!, p = d.potong[l.slot!], asli = Math.min(f.width / l.w!, f.height / l.h!) / p.z, k = Math.min(1.5, Math.max(asli, 0.5), 1500 / Math.max(l.w!, l.h!)), c = kanvas(l.w! * k, l.h! * k), x = c.getContext('2d')!;
  x.imageSmoothingQuality = 'high'; isiPenuh(x, f, c.width, c.height, p);
  return { slot: l.slot!, blob: await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('foto'))), 'image/jpeg', 0.86)) };
}));
/** Isi kiriman: 4 bita panjang kepala, kepala JSON, lalu foto JPEG berurutan. */
export async function simpanKartu(d: Doc, foto: Foto, rahasia: string, denganFoto: boolean) {
  const f = denganFoto ? await fotoJernih(d, foto) : [], kepala = new TextEncoder().encode(JSON.stringify({ k: kemas(d, foto, rahasia, false), j: d.f.dari, u: d.f.untuk, f: f.map((a) => [a.slot, a.blob.size]) })), n = new Uint8Array(4);
  new DataView(n.buffer).setUint32(0, kepala.length);
  const r = await fetch('/api/kartu', { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: new Blob([n, kepala, ...f.map((a) => a.blob)]), signal: AbortSignal.timeout(30000) });
  const o = r.ok ? await r.json() : null; if (!o?.id) throw new Error('server ' + r.status);
  return `${location.origin}/k/${o.id}`;
}
export async function ambilKartu(id: string): Promise<Kiriman | null> {
  const r = await fetch('/api/kartu/' + id); if (!r.ok) return null;
  const a = await r.arrayBuffer(), n = new DataView(a).getUint32(0), h = JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, n))), q = await buka(h.k); if (!q) return null;
  let i = 4 + n; for (const [slot, b] of h.f) { if ([0, 1, 2].includes(slot)) q.foto[slot] = await muatFoto(new Blob([a.slice(i, i + b)], { type: 'image/jpeg' })).catch(() => null); i += b; }
  return q;
}

export async function buka(hash: string): Promise<Kiriman | null> {
  if (!hash.startsWith('#k=')) return null;
  try {
    const [inti, ...ekor] = hash.slice(3).split('.'), o = JSON.parse(new TextDecoder().decode(un64(inti))), d = dokBaru(o?.m ? 'lebaran' : 'ramadhan');
    if (!Object.hasOwn(TEMA, o?.t) || !Array.isArray(o.f)) return null;
    const pilih = <V extends string>(v: unknown, ada: object, asal: V) => (typeof v === 'string' && Object.hasOwn(ada, v) ? (v as V) : asal);
    const teks = (v: unknown, n = 400) => (typeof v === 'string' ? v.slice(0, n) : '');
    const angka = (v: unknown, a: number, z: number, asal: number) => (typeof v === 'number' && isFinite(v) ? jepit(v, a, z) : asal);
    d.tpl = pilih(o.t, TEMA, d.tpl); d.pal = pilih(o.p, PALET, d.pal); d.rasio = o.r === '916' ? '916' : '45';
    d.olah = pilih<Olah>(o.o, { asli: 1, pudar: 1, tinta: 1, koran: 1, sinema: 1, cerah: 1, mono: 1 }, 'tinta');
    d.suara = pilih(o.s, SUARA, '');
    d.anim = pilih<Jenis>(o.a, JENIS, 'urut');
    KUNCI.forEach((k, i) => ((d.f as Isi)[k] = teks(o.f?.[i])));
    const pos = (l: Layer, a: unknown[]) => { l.x = angka(a[0], -400, 1500, l.x); l.y = angka(a[1], -400, 2400, l.y); l.r = angka(a[2], -99, 99, l.r); l.s = angka(a[3], 0.2, 5, l.s); return l; };
    const buang = new Set(Array.isArray(o.h) ? o.h : []);
    d.layers = TEMA[d.tpl].layers(d).filter((l) => !buang.has(l.id));
    for (const g of Array.isArray(o.g) ? o.g : []) { const l = d.layers.find((q) => q.id === g[0]); if (l) pos(l, g.slice(1)); }
    (Array.isArray(o.u) ? o.u : []).slice(0, 40).forEach((u: unknown[], i: number) => {
      const l: Layer = { id: '_' + i, k: 's', x: 540, y: 540, r: 0, s: 1 };
      if (u[0]) { if (!Object.hasOwn(STIKER, String(u[0]))) return; l.stiker = String(u[0]); }
      else Object.assign(l, { k: 't', text: teks(u[5]), font: pilih(u[6], HURUF, 'beanie'), w: angka(u[7], 60, 1000, 500), size: angka(u[8], 14, 200, 60), lh: 1.1, align: 'center', tengah: true, warna: pilih(u[9], { ink: 1, spot: 1, paper: 1 }, 'ink'), label: !!u[10] });
      d.layers.push(pos(l, u.slice(1, 5)));
    });
    const foto: Foto = [null, null, null];
    for (const [i, f] of (Array.isArray(o.b) ? o.b : []).slice(0, 3).entries()) if ([0, 1, 2].includes(f[0])) {
      if (f[1] === 'w' || f[1] === 'j') { const u = un64((ekor[i] ?? '').slice(0, 20000)); foto[f[0]] = await muatFoto(new Blob([u], { type: f[1] === 'w' ? 'image/webp' : 'image/jpeg' }), 600).catch(() => null); }
      else foto[f[0]] = bukaFoto(f[1], f[2], ekor[i] ?? '');
    }
    return { d, foto, rahasia: teks(o.x, 500) };
  } catch { return null; }
}
export const kutipanAcak = (m: Doc['momen']) => KUTIPAN[m][(Math.random() * KUTIPAN[m].length) | 0];
