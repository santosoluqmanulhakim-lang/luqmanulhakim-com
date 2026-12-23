import type { Ctx } from './gambar';
import type { Kata } from './gerak';
import type { Huruf } from './model';

export const HURUF: Record<Huruf, { css: string; berat: number; nama: string }> = {
  gloock: { css: '"Gloock", serif', berat: 400, nama: 'Judul koran' },
  standard: { css: '"Old Standard TT", serif', berat: 400, nama: 'Isi koran' },
  shrikhand: { css: '"Shrikhand", serif', berat: 400, nama: 'Poster' },
  beanie: { css: '"Reenie Beanie", cursive', berat: 400, nama: 'Tulisan tangan' },
  mono: { css: '"B612 Mono", monospace', berat: 400, nama: 'Mesin kasir' },
  condensed: { css: '"Barlow Condensed", sans-serif', berat: 700, nama: 'Rambu' },
  barlow: { css: '"Barlow", sans-serif', berat: 500, nama: 'Polos' },
  jost: { css: '"Jost", sans-serif', berat: 500, nama: 'Modern' },
  jostTipis: { css: '"Jost", sans-serif', berat: 300, nama: 'Modern tipis' },
  syne: { css: '"Syne", sans-serif', berat: 800, nama: 'Modern tebal' },
  bagel: { css: '"Bagel Fat One", sans-serif', berat: 400, nama: 'Ceria' },
  ruqaa: { css: '"Aref Ruqaa", serif', berat: 700, nama: 'Arab' },
};
export const fontCss = (h: Huruf, px: number) => `${HURUF[h].berat} ${px}px ${HURUF[h].css}`;

const dimuat = new Map<string, Promise<unknown>>();
export function muatHuruf(daftar: Huruf[]) {
  return Promise.all(daftar.map((h) => {
    if (!dimuat.has(h)) dimuat.set(h, document.fonts.load(fontCss(h, 40), h === 'ruqaa' ? 'تقبل' : 'Aa').catch(() => {}));
    return dimuat.get(h);
  }));
}

export interface Tata { size: number; baris: string[]; tinggi: number }
const ukur = document.createElement('canvas').getContext('2d')!;
/** Bungkus teks; bila melebihi kotaknya, ukurannya turun sampai muat. */
export function tata(teks: string, font: Huruf, size: number, w: number, h: number | undefined, lh: number, spasi = 0): Tata {
  const lebarTeks = (t: string, px: number) => ukur.measureText(t).width + spasi * px * Math.max(0, t.length - 1);
  for (let px = size; ; px *= 0.95) {
    ukur.font = fontCss(font, px);
    const baris: string[] = [];
    let lebar = 0;
    for (const par of teks.split('\n')) {
      let b = '';
      for (const kata of par.split(/[ \t]+/)) {
        const coba = b ? b + ' ' + kata : kata;
        if (b && lebarTeks(coba, px) > w) { baris.push(b); b = kata; } else b = coba;
        lebar = Math.max(lebar, lebarTeks(kata, px));
      }
      baris.push(b);
    }
    const t = baris.length * px * lh;
    if ((lebar <= w && (!h || t <= h)) || px < 13) return { size: px, baris, tinggi: t };
  }
}
export function tulis(x: Ctx, t: Tata, font: Huruf, w: number, h: number, lh: number, align: CanvasTextAlign, tengah: boolean, spasi = 0, kata?: (i: number) => Kata) {
  x.font = fontCss(font, t.size); x.textAlign = align; x.textBaseline = 'alphabetic';
  const m = x.measureText('Hg'), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent, L = t.size * lh;
  const X = align === 'left' ? -w / 2 : align === 'right' ? w / 2 : 0;
  const Y = tengah ? -t.tinggi / 2 : -h / 2;
  let ke = 0;
  t.baris.forEach((b, i) => {
    const y = Y + i * L + (L - a - d) / 2 + a;
    if (kata) { // saat bergerak, tiap kata digambar sendiri di tempat akhirnya
      const s = spasi * t.size, lebar = (q: string) => x.measureText(q).width + s * q.length, n = lebar(b) - s, p0 = align === 'left' ? X : align === 'right' ? X - n : X - n / 2; let j = 0; x.textAlign = 'left';
      for (const w of b.split(' ')) {
        const q = w ? kata(ke++) : null;
        if (q && q.a > 0) {
          const lw = lebar(w) - s; x.save(); x.globalAlpha *= q.a; x.translate(p0 + lebar(b.slice(0, j)) + lw / 2, y - t.size * 0.32 + q.dy); x.scale(q.k, q.k);
          if (!spasi) x.fillText(w, -lw / 2, t.size * 0.32); else for (let c = 0; c < w.length; c++) x.fillText(w[c], -lw / 2 + lebar(w.slice(0, c)), t.size * 0.32);
          x.restore();
        }
        j += w.length + 1;
      }
      x.textAlign = align; return;
    }
    if (!spasi) return x.fillText(b, X, y);
    // ctx.letterSpacing belum ada di semua Safari, jadi jarak huruf dihitung sendiri
    const s = spasi * t.size, n = x.measureText(b).width + s * (b.length - 1); let p = align === 'left' ? X : align === 'right' ? X - n : X - n / 2; x.textAlign = 'left';
    for (let j = 0; j < b.length; j++) x.fillText(b[j], p + x.measureText(b.slice(0, j)).width + s * j, y);
    x.textAlign = align;
  });
}
