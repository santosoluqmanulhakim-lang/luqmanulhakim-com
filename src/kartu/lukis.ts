// Satu pelukis untuk layar, gambar kecil, dan PNG. Yang terlihat di editor persis yang terunduh.
import { PENERBIT } from './config';
import { adegan } from './adegan';
import { gerakPada, kataDari, type Kata, type Rencana } from './gerak';
import { campur, ilustrasi, kanvas, olahFoto, type Ctx } from './gambar';
import { isiTeks, PALET, tinggi, W, type Doc, type Layer } from './model';
import { STIKER, ukuranStiker } from './stiker';
import { bayang, bentukPotong, TEMA, tanpaBayang } from './tema';
import { fontCss, muatHuruf, tata, tulis, type Tata } from './teks';

export interface Gerak { angkat: number; miring: number; dx: number; dy: number; k: number; /** keburaman 0–1 */ a?: number }
export type Foto = (HTMLCanvasElement | null)[];
interface Opsi { foto: Foto; sembunyi?: string; gerak?: Map<string, Gerak>; kasar?: string; /** animasi: detik sejak kartu mulai diputar */ putar?: { t: number; r: Rencana } }

const simpan = new Map<string, HTMLCanvasElement>();
const nomor = new WeakMap<object, number>(); let nn = 0;
const noFoto = (o: object) => { if (!nomor.has(o)) nomor.set(o, ++nn); return nomor.get(o)!; };
function ambil(kunci: string, buat: () => HTMLCanvasElement) {
  let c = simpan.get(kunci);
  if (c) { simpan.delete(kunci); simpan.set(kunci, c); return c; }
  c = buat(); simpan.set(kunci, c);
  if (simpan.size > 70) simpan.delete(simpan.keys().next().value!);
  return c;
}
export const lupakan = () => { simpan.clear(); tataSimpan.clear(); };
const tataSimpan = new Map<string, Tata>();
export function tataLapis(d: Doc, l: Layer): Tata {
  const t = isiTeks(d, l) || ' ', k = [l.font, l.size, l.w, l.h, l.lh, l.spasi, t].join('|');
  let r = tataSimpan.get(k);
  if (!r) { if (tataSimpan.size > 200) tataSimpan.clear(); tataSimpan.set(k, (r = tata(t, l.font!, l.size!, l.w!, l.h, l.lh ?? 1.2, l.spasi))); }
  return r;
}
/** Ukuran kotak lapisan sebelum skala: dipakai untuk sentuhan dan bingkai pilihan. */
export function kotak(d: Doc, l: Layer): [number, number] {
  if (l.k === 't') { const h = l.h ?? tataLapis(d, l).tinggi; return l.label ? [l.w! + 44, h + 26] : [l.w!, h]; }
  if (l.k === 's') return [...ukuranStiker(l.stiker!)];
  return l.bingkai === 'polaroid' ? [l.w! + 48, l.h! + 136] : [l.w!, l.h!];
}
/** Polaroid tidak simetris: foto berada sedikit di atas titik tengahnya. */
export const geserKotak = (l: Layer) => (l.bingkai === 'polaroid' ? 44 : 0);

/** Adegan mahal dibuat, jadi disimpan terpisah dan tidak ikut dibersihkan. */
const adeganJadi: HTMLCanvasElement[] = [];
const adeganSiap = (i: number) => (adeganJadi[i] ??= adegan(i));

function gambarFoto(x: Ctx, d: Doc, l: Layer, o: Opsi, res: number, a: number) {
  const p = PALET[d.pal], i = l.slot!, src = o.foto[i] ?? (l.adegan !== undefined ? adeganSiap(l.adegan) : null) ?? ambil(`il|${d.pal}|${i}`, () => ilustrasi(i, p));
  const w = l.w!, h = l.h!, pol = l.bingkai === 'polaroid', bulat = l.bingkai === 'bulat', q = o.foto[i] ? d.potong[i] : l.fokus ?? { x: 0.5, y: 0.5, z: 1 };
  const rs = o.kasar === l.id ? Math.min(res, 0.4) : Math.min(1.5, res * (pol ? Math.max(1, l.s) : 1));
  const hasil = ambil(['f', noFoto(src), w, h, rs.toFixed(3), q.x.toFixed(3), q.y.toFixed(3), q.z.toFixed(3), d.olah, d.pal, bulat].join('|'), () => olahFoto(src, w, h, rs, q, d.olah, p, bulat));
  if (l.bingkai === 'penuh' && o.putar && d.anim !== 'diam') { // foto mendekat pelan seperti gerak kamera
    const z = 1 + 0.03 * (1 - Math.cos(o.putar.t * 0.3)); x.save(); x.beginPath(); x.rect(-w / 2, -h / 2, w, h); x.clip(); x.scale(z, z); x.drawImage(hasil, -w / 2, -h / 2, w, h); x.restore(); return;
  }
  if (l.bingkai === 'bentuk') { x.save(); bentukPotong(x, l.bentuk, w, h); x.clip(); x.drawImage(hasil, -w / 2, -h / 2, w, h); x.restore(); return; }
  if (l.bingkai === 'cetak') { bayang(x, 60 + a * 30, 26 + a * 20, 0.3); x.drawImage(hasil, -w / 2, -h / 2, w, h); tanpaBayang(x); return; }
  if (pol) {
    x.fillStyle = '#fdfcf9'; bayang(x, 34 + a * 34, 14 + a * 26, 0.34); x.fillRect(-w / 2 - 24, -h / 2 - 24, w + 48, h + 136); tanpaBayang(x);
    x.drawImage(hasil, -w / 2, -h / 2, w, h); x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 2; x.strokeRect(-w / 2, -h / 2, w, h);
  } else if (bulat) {
    x.save(); x.beginPath(); x.arc(0, 0, w / 2, 0, 7); x.clip(); x.globalCompositeOperation = 'multiply'; x.drawImage(hasil, -w / 2, -h / 2, w, h); x.restore();
  } else x.drawImage(hasil, -w / 2, -h / 2, w, h);
}

function gambarStiker(x: Ctx, d: Doc, l: Layer, res: number, a: number) {
  const st = STIKER[l.stiker!]; if (!st) return;
  const p = PALET[d.pal], [w, h] = ukuranStiker(l.stiker!), T = 14, rs = Math.min(3, Math.max(0.25, Math.ceil(res * l.s * 4) / 4));
  const c = ambil(['s', l.stiker, d.pal, rs].join('|'), () => {
    const inti = kanvas((w + T * 2) * rs, (h + T * 2) * rs), y = inti.getContext('2d')!;
    y.setTransform(rs, 0, 0, rs, inti.width / 2, inti.height / 2); st.g(y, p);
    if (!st.tepi) return inti;
    const putih = kanvas(inti.width, inti.height), b = putih.getContext('2d')!;
    for (let k = 0; k < 28; k++) b.drawImage(inti, Math.cos((k / 28) * 6.283) * 8 * rs, Math.sin((k / 28) * 6.283) * 8 * rs);
    b.globalCompositeOperation = 'source-in'; b.fillStyle = '#fff'; b.fillRect(0, 0, putih.width, putih.height);
    const jadi = kanvas(inti.width, inti.height), z = jadi.getContext('2d')!;
    z.shadowColor = 'rgba(8,14,20,.35)'; z.shadowBlur = 5 * rs; z.shadowOffsetY = 2.5 * rs; z.drawImage(putih, 0, 0); z.shadowColor = 'transparent'; z.drawImage(inti, 0, 0);
    return jadi;
  });
  if (st.cap) x.globalCompositeOperation = 'multiply';
  if (a > 0.02 && !st.cap) bayang(x, 20 * a, 20 * a, 0.3);
  x.drawImage(c, -w / 2 - T, -h / 2 - T, w + T * 2, h + T * 2);
  tanpaBayang(x);
  x.globalCompositeOperation = 'source-over';
}

function gambarTeks(x: Ctx, d: Doc, l: Layer, kata?: (i: number) => Kata) {
  const p = PALET[d.pal], t = tataLapis(d, l), [, h0] = kotak(d, { ...l, label: false }), lh = l.lh ?? 1.2;
  if (l.label) {
    const w = l.w! / 2 + 22, h = h0 / 2 + 13; x.fillStyle = '#fffef8'; bayang(x, 12, 5, 0.28);
    x.beginPath(); x.moveTo(-w, -h); for (let k = 0; k <= 5; k++) x.lineTo(w - (k & 1 ? 7 : 0), -h + (k * h * 2) / 5); for (let k = 5; k >= 0; k--) x.lineTo(-w + (k & 1 ? 7 : 0), -h + (k * h * 2) / 5); x.fill(); tanpaBayang(x);
  }
  const warna = l.warna === 'paper' ? p.paper : l.warna === 'spot' ? campur(p.spot, p.ink, l.size! > 90 ? 0.06 : l.size! > 60 ? 0.3 : 0.45) : p.ink;
  const cetak = () => tulis(x, t, l.font!, l.w!, h0, lh, l.align ?? 'center', !!l.tengah, l.spasi, kata);
  if (l.mis) { x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = p.spot; x.translate(-9, 8); cetak(); x.restore(); }
  if (l.bayang) bayang(x, 16, 2, 0.6);
  x.fillStyle = warna; cetak(); tanpaBayang(x);
}

export function lukis(x: Ctx, d: Doc, skala: number, o: Opsi) {
  const H = tinggi(d), p = PALET[d.pal];
  const alas = ambil(['a', d.tpl, d.pal, d.rasio, d.momen, skala.toFixed(4), d.tpl === 'tiket' ? d.f.asal + d.f.tujuan + d.f.dari + d.f.untuk : ''].join('|'), () => {
    const c = kanvas(W * skala, H * skala), a = c.getContext('2d')!; a.scale(skala, skala); TEMA[d.tpl].alas(a, d, p); return c;
  });
  x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(alas, 0, 0);
  const T = TEMA[d.tpl], jalan = o.putar && d.anim !== 'diam' ? o.putar.t : 0, gerak = o.putar ? gerakPada(d, o.putar.r, d.anim, o.putar.t) : o.gerak;
  const lembar = (n: string, f: (a: Ctx, d: Doc, p: typeof PALET[string]) => void) => x.drawImage(ambil([n, d.tpl, d.pal, d.rasio, d.momen, skala.toFixed(4)].join('|'), () => { const c = kanvas(W * skala, H * skala), a = c.getContext('2d')!; a.scale(skala, skala); f(a, d, p); return c; }), 0, 0);
  const hidup = (f: typeof T.hidup) => { if (!f) return; x.save(); x.setTransform(skala, 0, 0, skala, 0, 0); f(x, d, p, jalan); x.restore(); x.setTransform(1, 0, 0, 1, 0, 0); };
  hidup(T.hidup); if (T.tengah) lembar('c', T.tengah);
  let atas = !T.atas && !T.atasHidup;
  const lapisAtas = () => {
    atas = true; x.setTransform(1, 0, 0, 1, 0, 0); if (T.atas) lembar('b', T.atas); hidup(T.atasHidup);
  };
  for (const l of d.layers) {
    if (!atas && l.k !== 'f') lapisAtas();
    if (l.id === o.sembunyi) continue;
    const g = gerak?.get(l.id); if (g?.a === 0) continue;
    x.save(); x.setTransform(skala, 0, 0, skala, 0, 0);
    x.translate(l.x + (g?.dx ?? 0), l.y + (g?.dy ?? 0) - (g ? g.angkat * 6 : 0)); x.rotate(l.r + (g?.miring ?? 0));
    if (g?.a !== undefined) x.globalAlpha = g.a;
    const s = l.s * (g ? g.k * (1 + g.angkat * 0.05) : 1); x.scale(s, s);
    const a = g?.angkat ?? 0;
    if (l.k === 'f') gambarFoto(x, d, l, o, skala, a); else if (l.k === 's') gambarStiker(x, d, l, skala, a); else gambarTeks(x, d, l, o.putar && kataDari(o.putar.r, d.anim, o.putar.t, l.id));
    x.restore();
  }
  if (!atas) lapisAtas();
  // alamat laman, kecil di pojok kanan bawah
  x.save(); x.setTransform(skala, 0, 0, skala, 0, 0); x.font = fontCss('barlow', 20); x.textAlign = 'right'; x.textBaseline = 'alphabetic'; const alamat = PENERBIT.url.replace(/^https?:\/\//, ''), kr = T.kredit ?? 'gelap';
  if (kr === 'label') { const w = x.measureText(alamat).width; x.fillStyle = 'rgba(255,255,255,.88)'; x.beginPath(); x.roundRect(W - 34 - w, H - 38, w + 20, 28, 8); x.fill(); }
  x.globalAlpha = kr === 'label' ? 0.85 : 0.72; x.fillStyle = kr === 'terang' ? '#ffffff' : p.ink; if (kr === 'terang') bayang(x, 6, 1, 0.5);
  x.fillText(alamat, W - 24, H - 17); x.restore();
}

export const hurufDipakai = (d: Doc) => {
  const h = new Set(TEMA[d.tpl].font); h.add('barlow');
  for (const l of d.layers) { if (l.font) h.add(l.font); if (l.k === 's') { h.add('condensed'); if (['taqabbal', 'idmubarak', 'ramadhanmubarak'].includes(l.stiker!)) h.add('ruqaa'); } }
  return [...h];
};
export const siapkan = (d: Doc) => muatHuruf(hurufDipakai(d));

export async function jadiPNG(d: Doc, foto: Foto): Promise<Blob> {
  await siapkan(d);
  const c = kanvas(W * 1.5, tinggi(d) * 1.5); lukis(c.getContext('2d')!, d, 1.5, { foto });
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('PNG gagal dibuat'))), 'image/png'));
}
