// Pengolahan foto per piksel. Sengaja tidak memakai ctx.filter: Safari belum bisa diandalkan untuk itu.
import type { Olah, Palet, Potong } from './model';

export type Ctx = CanvasRenderingContext2D;
export const kanvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
};
export const rgb = (h: string) => h[0] === 'r' ? (h.match(/\d+/g)!.map(Number) as [number, number, number]) : [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
export const campur = (a: string, b: string, t: number) => {
  const A = rgb(a), B = rgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
};
export function acak(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

/** Potong `src` agar memenuhi w×h sesuai titik fokus dan perbesaran. */
export function isiPenuh(ctx: Ctx, src: HTMLCanvasElement, w: number, h: number, p: Potong) {
  const s = Math.max(w / src.width, h / src.height) * p.z;
  const sw = w / s, sh = h / s;
  ctx.drawImage(src, (src.width - sw) * p.x, (src.height - sh) * p.y, sw, sh, 0, 0, w, h);
}

const lum3 = (c: number[]) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
/** Pewarnaan film: pendar di bagian terang, kurva, warna bayangan dan cahaya dari palet, vinyet, butiran. */
function warnaFilm(c: HTMLCanvasElement, ctx: Ctx, olah: Olah, pal: Palet, res: number) {
  const mono0 = olah === 'mono', w = c.width, h = c.height, kecil = kanvas(Math.max(2, w / 24), Math.max(2, h / 24)), k = kecil.getContext('2d')!;
  k.imageSmoothingQuality = 'high'; k.drawImage(c, 0, 0, kecil.width, kecil.height); k.globalCompositeOperation = 'multiply'; k.drawImage(kecil, 0, 0);
  ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = olah === 'sinema' ? 0.3 : mono0 ? 0.18 : 0.07; ctx.drawImage(kecil, 0, 0, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  const img = ctx.getImageData(0, 0, w, h), d = img.data, ink = rgb(pal.ink), spot = rgb(pal.spot), li = lum3(ink), ls = lum3(spot), sin = olah === 'sinema', mono = olah === 'mono';
  const kr = new Float32Array(256), gelap = new Float32Array(256), terang = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const t = i / 255, s = t * t * (3 - 2 * t);
    kr[i] = sin ? 8 + (Math.pow(t, 0.86) * 0.55 + s * 0.45) * 245 : mono ? 5 + (t * 0.2 + s * 0.8) * 247 : 2 + (Math.pow(t, 0.84) * 0.72 + s * 0.28) * 253;
    gelap[i] = (1 - t) ** 1.6 * (sin ? 0.8 : 0); terang[i] = t ** 1.5 * (sin ? 0.26 : 0);
  }
  const r = acak(17), G = Float32Array.from({ length: 4096 }, () => (r() + r() - 1) * (mono ? 11 : sin ? 6 : 0)), jenuh = mono ? 0 : sin ? 0.95 : 1.14, vin = sin ? 0.27 : mono ? 0.24 : 0;
  let q = 1; const butir = Math.max(1, Math.round(res * 1.3));
  for (let y = 0, i = 0; y < h; y++) {
    const v = (y / h - 0.5) ** 2; q = (Math.floor(y / butir) * 1597 + 7) & 4095;
    for (let x = 0; x < w; x++, i += 4) {
      const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11, L = l | 0, a = 1 - vin * 1.7 * ((x / w - 0.5) ** 2 + v), g = G[(q + ((x / butir) | 0) * 31 + (((x / butir) | 0) ** 2 & 1023)) & 4095];
      for (let z = 0; z < 3; z++) {
        const m = l + (d[i + z] - l) * jenuh, t = mono ? 0 : (ink[z] - li) * gelap[L] + (spot[z] - ls) * terang[L];
        d[i + z] = (kr[m < 0 ? 0 : m > 255 ? 255 : m | 0] + t) * a + g;
      }
    }
  }
  ctx.putImageData(img, 0, 0); return c;
}

/** `kali`: hasil akan dicetak dengan mode multiply, jadi dasarnya putih, bukan warna kertas. */
export function olahFoto(src: HTMLCanvasElement, w: number, h: number, res: number, p: Potong, olah: Olah, pal: Palet, kali = false) {
  const c = kanvas(w * res, h * res), ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  isiPenuh(ctx, src, c.width, c.height, p);
  if (olah === 'asli') return c;
  if (olah === 'sinema' || olah === 'cerah' || olah === 'mono') return warnaFilm(c, ctx, olah, pal, res);
  const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data, N = c.width * c.height, CW = c.width;

  if (olah === 'pudar') {
    for (let i = 0; i < d.length; i += 4) {
      const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
      d[i] = 16 + (d[i] * 0.8 + l * 0.2) * 0.98;
      d[i + 1] = 13 + (d[i + 1] * 0.8 + l * 0.2) * 0.95;
      d[i + 2] = 18 + (d[i + 2] * 0.8 + l * 0.2) * 0.84;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  // Terang-gelap dengan level otomatis, supaya foto redup tetap terbaca setelah dicetak dua warna.
  const L = new Float32Array(N), hist = new Uint32Array(256);
  for (let i = 0; i < N; i++) {
    const v = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    L[i] = v; hist[v | 0]++;
  }
  let lo = 0, hi = 255, a = 0;
  for (a = 0; lo < 255 && (a += hist[lo]) < N * 0.02; ) lo++;
  for (a = 0; hi > 0 && (a += hist[hi]) < N * 0.02; ) hi--;
  const rentang = Math.max(40, hi - lo);
  for (let i = 0; i < N; i++) L[i] = Math.min(1, Math.max(0, (L[i] - lo) / rentang));

  const kertas = kali ? [255, 255, 255] : rgb(pal.paper), ink = rgb(pal.ink), spot = rgb(pal.spot);
  const raster = (sudut: number, jarak: number) => {
    const f = (2 * Math.PI) / (jarak * res), cs = Math.cos(sudut) * f, sn = Math.sin(sudut) * f, k = Math.max(2.2, jarak * res * 0.45);
    return (x: number, y: number, tutup: number) => {
      const t = 0.5 + 0.25 * (Math.cos(x * cs + y * sn) + Math.cos(y * cs - x * sn));
      const v = (tutup + t - 1) * k + 0.5 * tutup;
      return v < 0 ? 0 : v > 1 ? 1 : v;
    };
  };
  const dua = olah === 'tinta';
  const A = raster(0.785, dua ? 6 : 6.6), B = raster(1.309, 6);
  const geser = Math.round(4 * res);
  for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < CW; x++, i++) {
    const l = L[i];
    const ai = dua ? A(x, y, Math.min(1, Math.max(0, (0.6 - l) / 0.5))) : A(x, y, Math.pow(1 - l, 1.15));
    let as = 0;
    if (dua) {
      const l2 = L[x >= geser ? i - geser : i];
      as = B(x, y, Math.min(1, Math.max(0, (0.93 - l2) / 0.6)));
    }
    for (let q = 0; q < 3; q++) {
      const s = dua ? 1 - as * (1 - spot[q] / 255) : 1;
      d[i * 4 + q] = kertas[q] * s * (1 - ai * (1 - ink[q] / 255));
    }
    d[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Foto unggahan dikecilkan sekali di awal, supaya memori HP aman. */
export async function muatFoto(file: Blob, maks = 2000) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    const k = Math.min(1, maks / Math.max(im.naturalWidth, im.naturalHeight));
    const c = kanvas(im.naturalWidth * k, im.naturalHeight * k), x = c.getContext('2d')!;
    x.imageSmoothingQuality = 'high';
    x.drawImage(im, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

/** Gambar bawaan sebelum ada foto: jalan pulang, meja hidangan, jendela malam. */
export function ilustrasi(i: number, p: Palet) {
  const c = kanvas(1000, 1000), x = c.getContext('2d')!;
  const isi = (warna: string, f: () => void) => { x.fillStyle = warna; x.beginPath(); f(); x.fill(); };
  const poli = (...t: number[]) => { x.moveTo(t[0], t[1]); for (let k = 2; k < t.length; k += 2) x.lineTo(t[k], t[k + 1]); x.closePath(); };
  const terang = campur(p.paper, '#ffffff', 0.4);
  if (i === 0) {
    const g = x.createLinearGradient(0, 0, 0, 620);
    g.addColorStop(0, campur(p.spot, p.ink, 0.35)); g.addColorStop(0.6, campur(p.spot, p.paper, 0.35)); g.addColorStop(1, p.paper);
    x.fillStyle = g; x.fillRect(0, 0, 1000, 1000);
    isi(terang, () => x.arc(640, 400, 118, 0, 7));
    isi(campur(p.spot, p.ink, 0.45), () => { x.moveTo(0, 560); x.bezierCurveTo(140, 420, 230, 330, 300, 330); x.bezierCurveTo(380, 330, 470, 520, 620, 540); x.bezierCurveTo(760, 420, 860, 440, 1000, 540); x.lineTo(1000, 800); x.lineTo(0, 800); });
    isi(campur(p.ink, p.spot, 0.22), () => { x.moveTo(0, 640); x.bezierCurveTo(260, 540, 420, 650, 560, 620); x.bezierCurveTo(740, 580, 860, 600, 1000, 650); x.lineTo(1000, 1000); x.lineTo(0, 1000); });
    isi(campur(p.ink, '#000000', 0.25), () => { x.moveTo(120, 1000); x.bezierCurveTo(330, 860, 620, 780, 540, 700); x.bezierCurveTo(500, 660, 500, 650, 548, 628); x.lineTo(566, 628); x.bezierCurveTo(540, 655, 560, 670, 640, 710); x.bezierCurveTo(800, 800, 800, 880, 760, 1000); });
    x.strokeStyle = terang; x.lineWidth = 11; x.setLineDash([46, 34]);
    x.beginPath(); x.moveTo(450, 1000); x.bezierCurveTo(600, 860, 700, 790, 588, 702); x.stroke(); x.setLineDash([]);
    // rumah di ujung jalan
    isi(p.ink, () => poli(596, 600, 676, 540, 756, 600, 740, 600, 740, 652, 612, 652, 612, 600));
    isi(terang, () => { x.rect(634, 610, 24, 24); x.rect(690, 610, 24, 24); });
    for (const [a, b, s] of [[90, 690, 1.5], [170, 660, 1.1], [900, 690, 1.6], [838, 660, 1]] as const)
      isi(campur(p.ink, '#000000', 0.12), () => { x.ellipse(a, b - 70 * s, 34 * s, 78 * s, 0, 0, 7); x.rect(a - 5 * s, b, 10 * s, 60 * s); });
  } else if (i === 1) {
    x.fillStyle = campur(p.spot, p.paper, 0.5); x.fillRect(0, 0, 1000, 1000);
    x.fillStyle = campur(p.spot, p.paper, 0.3);
    for (let k = 0; k < 10; k += 2) { x.fillRect(k * 100, 0, 100, 1000); }
    for (let k = 0; k < 10; k += 2) { x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(0, k * 100, 1000, 100); }
    isi('rgba(0,0,0,.22)', () => x.ellipse(520, 545, 380, 372, 0, 0, 7));
    isi(terang, () => x.arc(500, 510, 370, 0, 7));
    x.strokeStyle = p.ink; x.lineWidth = 9; x.beginPath(); x.arc(500, 510, 325, 0, 7); x.stroke();
    const ket = (a: number, b: number, s: number, r: number) => {
      x.save(); x.translate(a, b); x.rotate(r); x.scale(s, s);
      for (let u = -2; u < 3; u++) for (let v = -2; v < 3; v++) { x.fillStyle = (u + v) & 1 ? campur(p.ink, p.spot, 0.35) : p.ink; x.fillRect(u * 44 - 22, v * 44 - 22, 41, 41); }
      x.restore();
    };
    ket(400, 440, 1.05, 0.6); ket(610, 570, 1.05, 0.95);
    isi(campur(p.spot, p.ink, 0.25), () => { x.arc(640, 370, 62, 0, 7); }); isi(campur(p.spot, p.paper, 0.4), () => x.arc(632, 360, 30, 0, 7));
    isi(campur(p.spot, p.ink, 0.25), () => { x.arc(370, 650, 62, 0, 7); }); isi(campur(p.spot, p.paper, 0.4), () => x.arc(362, 640, 30, 0, 7));
  } else {
    x.fillStyle = campur(p.ink, p.spot, 0.18); x.fillRect(0, 0, 1000, 1000);
    isi(campur(p.ink, '#000000', 0.35), () => x.rect(200, 110, 600, 700));
    isi(terang, () => { x.arc(560, 380, 130, 0.6, 5.2); x.arc(610, 350, 112, 4.95, 0.72, true); });
    const r = acak(9);
    for (let k = 0; k < 26; k++) isi(terang, () => x.arc(230 + r() * 540, 140 + r() * 480, 2 + r() * 5, 0, 7));
    isi(campur(p.ink, p.spot, 0.1), () => { x.moveTo(200, 700); x.bezierCurveTo(380, 610, 520, 720, 800, 640); x.lineTo(800, 810); x.lineTo(200, 810); });
    x.strokeStyle = campur(p.paper, p.spot, 0.25); x.lineWidth = 26; x.strokeRect(200, 110, 600, 700); x.lineWidth = 14;
    x.beginPath(); x.moveTo(500, 110); x.lineTo(500, 810); x.moveTo(200, 460); x.lineTo(800, 460); x.stroke();
    isi(campur(p.paper, p.spot, 0.45), () => x.rect(140, 810, 720, 46));
    isi(p.spot, () => { x.rect(300, 700, 90, 110); }); isi(terang, () => x.ellipse(345, 660, 16, 34, 0, 0, 7));
  }
  return c;
}
