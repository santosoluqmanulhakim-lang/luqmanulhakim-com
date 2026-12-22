// Lima tema. Tiap tema: susunan lapisan yang bisa digeser + satu fungsi alas yang digambar sekali lalu disimpan.
import { KORAN, KREDIT, STRUK, TAHUN, TIKET } from './config';
import { hilal, kabur } from './adegan';
import { acak, campur, kanvas, type Ctx } from './gambar';
import { tinggi, W, type Doc, type Huruf, type Layer, type Olah, type Palet } from './model';
import { bintang8 } from './stiker';
import { fontCss, tata, tulis } from './teks';

interface Tema { modern?: boolean; pal: string; olah: Olah; font: Huruf[]; layers: (d: Doc) => Layer[]; alas: (x: Ctx, d: Doc, p: Palet) => void; /** digambar di atas foto, di bawah tulisan */ atas?: (x: Ctx, d: Doc, p: Palet) => void }
type T = Partial<Layer>;
const L = (id: string, k: Layer['k'], x: number, y: number, o: T = {}): Layer => ({ id, k, x, y, r: 0, s: 1, ...o });

// ---------- bahan ----------
let butir: HTMLCanvasElement;
function serat(x: Ctx, w: number, h: number, a = 0.06) {
  if (!butir) {
    butir = kanvas(256, 256); const c = butir.getContext('2d')!, im = c.createImageData(256, 256), r = acak(11);
    for (let i = 0; i < im.data.length; i += 4) { const v = r() > 0.5 ? 255 : 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = r() * 255; }
    c.putImageData(im, 0, 0);
  }
  x.save(); x.globalAlpha = a; x.fillStyle = x.createPattern(butir, 'repeat')!; x.fillRect(0, 0, w, h); x.restore();
}
/** shadowBlur dihitung dalam piksel layar, jadi harus ikut skala kanvas. */
export function bayang(x: Ctx, blur: number, y: number, a = 0.3) {
  const m = x.getTransform(), k = Math.hypot(m.a, m.b);
  x.shadowColor = `rgba(8,14,20,${a})`; x.shadowBlur = blur * k; x.shadowOffsetY = y * k; x.shadowOffsetX = 0;
}
export const tanpaBayang = (x: Ctx) => { x.shadowColor = 'transparent'; };
const teks = (x: Ctx, t: string, f: Huruf, px: number, X: number, Y: number, c: string, al: CanvasTextAlign = 'left', a = 1) => {
  x.save(); x.globalAlpha = a; x.font = fontCss(f, px); x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillStyle = c; x.fillText(t, X, Y); x.restore();
};
/** Gradasi gelap supaya tulisan terbaca di atas foto apa pun. */
function tirai(x: Ctx, a: number, b: number, al: number) { const g = x.createLinearGradient(0, a, 0, b); g.addColorStop(0, 'rgba(5,6,8,0)'); g.addColorStop(0.5, `rgba(5,6,8,${al * 0.42})`); g.addColorStop(1, `rgba(5,6,8,${al})`); x.fillStyle = g; x.fillRect(0, a, W, b - a); }
const garis = (x: Ctx, a: number, b: number, c: number, d: number, w: number, warna: string, putus?: number[]) => {
  x.save(); x.strokeStyle = warna; x.lineWidth = w; if (putus) x.setLineDash(putus); x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); x.restore();
};
/** Menempatkan titik lokal pada kertas yang miring. */
const miring = (cx: number, cy: number, r: number) => {
  const c = Math.cos(r), s = Math.sin(r);
  return (id: string, k: Layer['k'], x: number, y: number, o: T = {}) => L(id, k, cx + x * c - y * s, cy + x * s + y * c, { r, ...o });
};
const KODE: Record<string, string> = { JAKARTA: 'JKT', BANDUNG: 'BDG', SEMARANG: 'SMG', SURABAYA: 'SBY', YOGYAKARTA: 'YOG', JOGJA: 'YOG', SOLO: 'SLO', MEDAN: 'MDN', PADANG: 'PDG', PALEMBANG: 'PLG', MAKASSAR: 'MKS', MALANG: 'MLG', BOGOR: 'BGR', BEKASI: 'BKS', DEPOK: 'DPK', TANGERANG: 'TNG', SYAWAL: 'SWL' };
const kode = (kota: string) => {
  const h = kota.toUpperCase().replace(/[^A-Z]/g, '');
  if (KODE[h]) return KODE[h];
  const k = (h[0] ?? 'X') + h.slice(1).replace(/[AIUEO]/g, '');
  return (k.length >= 3 ? k : h + 'XXX').slice(0, 3);
};

// ---------- tiket ----------
const tk = (d: Doc) => { const S = d.rasio === '916', h = S ? 1640 : 1230; return { cx: 540, cy: tinggi(d) / 2, r: -0.045, w: 850, h, foto: S ? 640 : 396, sobek: S ? 380 : 218 }; };
// ---------- struk ----------
const st = (d: Doc) => { const S = d.rasio === '916'; return { cx: 540, cy: S ? 900 : 640, r: 0.035, w: 640, h: S ? 1640 : 1330, foto: S ? 470 : 250 }; };

export const TEMA: Record<string, Tema> = {
  // ---------- modern ----------
  sinema: {
    modern: true, pal: 'malam', olah: 'sinema', font: ['jost', 'jostTipis', 'barlow'],
    layers(d) {
      const H = tinggi(d), S = d.rasio === '916', b = S ? 210 : 112;
      return [
        L('f0', 'f', 540, H / 2, { slot: 0, w: W, h: H, bingkai: 'penuh', adegan: 0, fokus: { x: 0.62, y: S ? 0.5 : 0.62, z: 1 } }),
        L('dari', 't', 540, H * 0.5 - (S ? 186 : 124), { key: 'dari', akhiran: ' mempersembahkan', w: 860, h: 44, font: 'jost', size: 31, align: 'center', tengah: true, warna: 'paper', bayang: true }),
        L('judul', 't', 540, H * 0.5, { key: 'judul', w: 960, h: S ? 270 : 180, font: 'jost', size: S ? 104 : 88, lh: 1.16, align: 'center', tengah: true, warna: 'paper', spasi: 0.16, kapital: true, bayang: true }),
        L('pesan', 't', 540, H - b - (S ? 150 : 108), { key: 'pesan', w: 850, h: S ? 220 : 160, font: 'barlow', size: S ? 42 : 36, lh: 1.3, align: 'center', tengah: true, warna: 'paper', bayang: true }),
        L('untuk', 't', 540, H - b / 2, { key: 'untuk', awalan: 'untuk ', w: 860, h: 44, font: 'jost', size: 30, align: 'center', tengah: true, warna: 'paper' }),
      ];
    },
    alas(x, d) { x.fillStyle = '#050608'; x.fillRect(0, 0, W, tinggi(d)); },
    atas(x, d, p) {
      const H = tinggi(d), b = d.rasio === '916' ? 210 : 112; tirai(x, H * 0.42, H, 0.72); x.fillStyle = 'rgba(5,8,14,.12)'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#050608'; x.fillRect(0, 0, W, b); x.fillRect(0, H - b, W, b);
      teks(x, `${d.momen === 'lebaran' ? 'Syawal' : 'Ramadhan'} ${TAHUN} H`, 'jost', 30, 540, b / 2 + 10, p.paper, 'center', 0.85);
    },
  },

  triptik: {
    modern: true, pal: 'malam', olah: 'sinema', font: ['barlow', 'jost'],
    layers(d) {
      const H = tinggi(d), g = 14, h = (H - g * 2) / 3, y = (i: number) => h / 2 + i * (h + g), S = d.rasio === '916', k = S ? 46 : 40;
      const f = (i: number, a: number, fy: number, z: number) => L('f' + i, 'f', 540, y(i), { slot: i, w: W, h, bingkai: 'penuh', adegan: a, fokus: { x: i ? 0.3 : 0.7, y: fy, z } });
      const t = (id: string, i: number, o: T) => L(id, 't', 540, y(i) + h / 2 - (S ? 100 : 76), { w: 920, h: S ? 160 : 118, font: 'barlow', size: k, lh: 1.25, align: 'center', tengah: true, warna: 'paper', bayang: true, ...o });
      return [f(0, 0, 0.42, 1), f(1, 1, 0.83, 1.25), f(2, 2, 0.5, 1.1), t('judul', 0, { key: 'judul', akhiran: '.' }), t('pesan', 1, { key: 'pesan' }), t('dari', 2, { key: 'dari', awalan: 'Salam hangat, ', akhiran: '.' })];
    },
    alas(x, d) { x.fillStyle = '#050608'; x.fillRect(0, 0, W, tinggi(d)); },
    atas(x, d) { const H = tinggi(d), h = (H - 28) / 3; for (let i = 0; i < 3; i++) { x.save(); x.beginPath(); x.rect(0, i * (h + 14), W, h); x.clip(); tirai(x, i * (h + 14) + h * 0.35, i * (h + 14) + h, 0.7); x.restore(); } },
  },

  poster: {
    modern: true, pal: 'kabut', olah: 'sinema', font: ['syne', 'jost', 'condensed'],
    layers(d) {
      const H = tinggi(d), S = d.rasio === '916';
      return [
        L('f0', 'f', 540, H / 2, { slot: 0, w: W, h: H, bingkai: 'penuh', adegan: 2, fokus: { x: 0.52, y: 0.42, z: 1 } }),
        L('pesan', 't', 540, S ? 270 : 150, { key: 'pesan', w: 780, h: S ? 220 : 160, font: 'jost', size: S ? 40 : 34, lh: 1.34, align: 'center', tengah: true, warna: 'paper', bayang: true }),
        L('judul', 't', 540, H - (S ? 640 : 418), { key: 'judul', w: 980, h: S ? 340 : 250, font: 'syne', size: S ? 150 : 122, lh: 0.98, align: 'center', tengah: true, warna: 'paper' }),
        L('dari', 't', 540, H - (S ? 424 : 252), { key: 'dari', awalan: 'Sebuah kiriman ', w: 900, h: 42, font: 'jost', size: 31, align: 'center', tengah: true, warna: 'paper' }),
        L('untuk', 't', 540, S ? 130 : 48, { key: 'untuk', awalan: 'Untuk ', w: 900, h: 40, font: 'jost', size: 29, align: 'center', tengah: true, warna: 'paper', bayang: true }),
      ];
    },
    alas(x, d) { x.fillStyle = '#050608'; x.fillRect(0, 0, W, tinggi(d)); },
    atas(x, d, p) {
      const H = tinggi(d), S = d.rasio === '916', K = KREDIT[d.momen], y0 = H - (S ? 350 : 196); tirai(x, H * 0.4, H * 0.82, 0.94); x.fillStyle = 'rgba(5,6,8,.94)'; x.fillRect(0, H * 0.82, W, H); x.save(); x.translate(0, H * 0.3); x.scale(1, -1); tirai(x, 0, H * 0.3, 0.6); x.restore();
      // blok kredit khas poster: huruf sangat sempit
      const baris = [K.peran.slice(0, 3), K.peran.slice(3)]; x.save(); x.fillStyle = p.paper; x.globalAlpha = 0.82; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
      baris.forEach((b, i) => {
        const bagian = b.flatMap(([a, n]) => [[a + ' ', 24], [n.toUpperCase() + '     ', 41]] as [string, number][]), kx = 0.74, lebar = bagian.map(([t, s]) => { x.font = fontCss('condensed', s); return x.measureText(t).width * kx; }), total = lebar.reduce((a, c) => a + c, 0) - 28, z = Math.min(1, 960 / total);
        let X = 540 - (total * z) / 2; bagian.forEach(([t, s], j) => { x.save(); x.translate(X, y0 + i * 48); x.scale(kx * z, z); x.font = fontCss('condensed', s); x.fillText(t, 0, 0); x.restore(); X += lebar[j] * z; });
      });
      x.restore(); teks(x, K.tanggal, 'jost', 36, 540, y0 + 112, p.paper, 'center'); teks(x, K.atas, 'jost', 27, 540, y0 + 154, p.paper, 'center', 0.75);
    },
  },

  galeri: {
    modern: true, pal: 'kabut', olah: 'cerah', font: ['jost', 'jostTipis'],
    layers(d) {
      const H = tinggi(d), S = d.rasio === '916', h = S ? 1080 : 800, y = (S ? 130 : 64) + h / 2, b = y + h / 2;
      return [
        L('f0', 'f', 650, y, { slot: 0, w: 740, h, bingkai: 'cetak', adegan: 1, fokus: { x: 0.45, y: 0.62, z: 1 } }),
        L('judul', 't', 540, b + (S ? 160 : 106), { key: 'judul', w: 960, h: S ? 190 : 112, font: 'jostTipis', size: S ? 118 : 98, lh: 1, align: 'left', tengah: true, warna: 'ink', spasi: -0.02 }),
        L('pesan', 't', 360, H - (S ? 230 : 134), { key: 'pesan', w: 600, h: S ? 260 : 176, font: 'jost', size: S ? 38 : 31, lh: 1.36, align: 'left', warna: 'ink' }),
        L('dari', 't', 880, H - (S ? 336 : 200), { key: 'dari', w: 280, h: 44, font: 'jost', size: 31, align: 'left', warna: 'spot' }),
        L('untuk', 't', 880, H - (S ? 286 : 154), { key: 'untuk', awalan: 'untuk ', w: 280, h: 44, font: 'jost', size: 31, align: 'left', warna: 'ink' }),
      ];
    },
    alas(x, d, p) {
      const H = tinggi(d), S = d.rasio === '916', t = campur(p.paper, '#ffffff', 0.35), g = x.createLinearGradient(W, 0, 0, H); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, t); g.addColorStop(1, campur(t, p.alas, 0.24)); x.fillStyle = g; x.fillRect(0, 0, W, H);
      teks(x, d.momen === 'lebaran' ? 'Syawal' : 'Ramadhan', 'jost', 31, 60, S ? 156 : 90, p.ink); teks(x, `${TAHUN} H`, 'jost', 31, 60, S ? 196 : 130, p.ink, 'left', 0.7);
    },
  },

  cahaya: {
    modern: true, pal: 'malam', olah: 'sinema', font: ['syne', 'jost'],
    layers(d) {
      const H = tinggi(d), S = d.rasio === '916';
      return [
        L('judul', 't', 540, H - (S ? 650 : 440), { key: 'judul', w: 960, h: S ? 360 : 250, font: 'syne', size: S ? 158 : 126, lh: 0.98, align: 'left', tengah: true, warna: 'paper' }),
        L('pesan', 't', 400, H - (S ? 330 : 200), { key: 'pesan', w: 680, h: S ? 230 : 160, font: 'jost', size: S ? 42 : 34, lh: 1.36, align: 'left', warna: 'paper' }),
        L('dari', 't', 300, H - (S ? 130 : 66), { key: 'dari', w: 480, h: 44, font: 'jost', size: 32, align: 'left', tengah: true, warna: 'paper' }),
        L('untuk', 't', 780, H - (S ? 130 : 66), { key: 'untuk', awalan: 'untuk ', w: 480, h: 44, font: 'jost', size: 32, align: 'right', tengah: true, warna: 'paper' }),
      ];
    },
    alas(x, d, p) {
      const H = tinggi(d), S = d.rasio === '916', cy = S ? 640 : 415, R = S ? 370 : 292, gelap = campur(p.ink, '#000000', 0.42);
      x.fillStyle = gelap; x.fillRect(0, 0, W, H);
      const pendar = (a: number, b: number, r: number, c: string, al: number) => { x.save(); x.globalAlpha = al; const g = x.createRadialGradient(a, b, 0, a, b, r), [q, w, e] = [c, campur(c, gelap, 0.55), gelap]; g.addColorStop(0, q); g.addColorStop(0.4, w); g.addColorStop(1, e); x.globalCompositeOperation = 'lighten'; x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore(); };
      pendar(200, cy + 560, S ? 1300 : 1080, campur(p.spot, p.ink, 0.25), 0.95); pendar(1080, 40, 900, p.alas, 0.6);
      const r = acak(12); x.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { x.globalAlpha = r() ** 2 * 0.7; x.beginPath(); x.arc(r() * W, r() * cy * 1.5, 0.8 + r() * 1.5, 0, 7); x.fill(); } x.globalAlpha = 1;
      // hilal dengan cakram remang, lalu pendarnya
      const g = x.createRadialGradient(540 + R * 0.4, cy - R * 0.4, R * 0.1, 540, cy, R); g.addColorStop(0, gelap); g.addColorStop(1, campur(gelap, p.alas, 0.42)); x.fillStyle = g; x.beginPath(); x.arc(540, cy, R, 0, 7); x.fill();
      const c = kanvas(W / 2, H / 2), y = c.getContext('2d')!; y.scale(0.5, 0.5); hilal(y, 540, cy, R, 2.25, 0.13, campur(p.paper, p.spot, 0.12));
      x.globalCompositeOperation = 'screen'; for (const [b, a] of [[60, 0.95], [22, 0.75], [7, 0.6]]) { x.globalAlpha = a; x.drawImage(kabur(c, b), 0, 0, W, H); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; hilal(x, 540, cy, R, 2.25, 0.105, campur('#ffffff', p.spot, 0.08));
      serat(x, W, H, 0.055);
    },
  },

  // ---------- cetak lawas ----------
  tiket: {
    pal: 'botol', olah: 'tinta', font: ['condensed', 'barlow', 'mono'],
    layers(d) {
      const t = tk(d), P = miring(t.cx, t.cy, t.r), a = -t.h / 2, y1 = a + 120 + t.foto;
      return [
        P('f0', 'f', 0, a + 110 + t.foto / 2, { slot: 0, w: t.w, h: t.foto, bingkai: 'polos' }),
        P('asal', 't', -225, y1 + 196, { key: 'asal', w: 330, h: 40, font: 'barlow', size: 31, align: 'left', warna: 'ink' }),
        P('tujuan', 't', 225, y1 + 196, { key: 'tujuan', w: 330, h: 40, font: 'barlow', size: 31, align: 'right', warna: 'ink' }),
        P('untuk', 't', -185, y1 + 292, { key: 'untuk', w: 410, h: 48, font: 'condensed', size: 42, align: 'left', warna: 'ink' }),
        P('dari', 't', 205, y1 + 292, { key: 'dari', w: 370, h: 48, font: 'condensed', size: 42, align: 'left', warna: 'ink' }),
        P('judul', 't', -75, t.h / 2 - t.sobek + 62, { key: 'judul', w: 630, h: 72, font: 'condensed', size: 70, lh: 1, align: 'left', warna: 'spot' }),
        P('pesan', 't', -75, t.h / 2 - (t.sobek - 100) / 2 - 12, { key: 'pesan', w: 630, h: t.sobek - 122, font: 'barlow', size: d.rasio === '916' ? 36 : 27, lh: 1.32, align: 'left', warna: 'ink' }),
      ];
    },
    alas(x, d, p) {
      const H = tinggi(d), t = tk(d), i = TIKET[d.momen];
      x.fillStyle = p.alas; x.fillRect(0, 0, W, H);
      // marka jalan
      x.save(); x.translate(540, H / 2); x.rotate(0.42); x.fillStyle = p.alas2; x.fillRect(-330, -1600, 660, 3200);
      x.fillStyle = p.paper; x.fillRect(-300, -1600, 13, 3200); x.fillRect(287, -1600, 13, 3200); x.fillStyle = p.spot;
      for (let k = -12; k < 12; k++) x.fillRect(-10, k * 150, 20, 84); x.restore(); serat(x, W, H, 0.07);

      x.save(); x.translate(t.cx, t.cy); x.rotate(t.r);
      const w = t.w / 2, h = t.h / 2, ys = h - t.sobek, q = 26, a = -h, y1 = a + 120 + t.foto;
      const bentuk = () => { x.beginPath(); x.moveTo(-w + 26, -h); x.lineTo(w - 26, -h); x.arcTo(w, -h, w, -h + 26, 26); x.lineTo(w, ys - q); x.arc(w, ys, q, -Math.PI / 2, Math.PI / 2, true); x.lineTo(w, h - 26); x.arcTo(w, h, w - 26, h, 26); x.lineTo(-w + 26, h); x.arcTo(-w, h, -w, h - 26, 26); x.lineTo(-w, ys + q); x.arc(-w, ys, q, Math.PI / 2, -Math.PI / 2, true); x.lineTo(-w, -h + 26); x.arcTo(-w, -h, -w + 26, -h, 26); x.closePath(); };
      bayang(x, 60, 30, 0.38); bentuk(); x.fillStyle = p.paper; x.fill(); tanpaBayang(x);
      x.save(); bentuk(); x.clip(); x.fillStyle = p.ink; x.fillRect(-w, a, t.w, 111); x.restore();
      x.fillStyle = p.spot; x.beginPath(); x.save(); x.translate(-w + 68, a + 56); x.beginPath(); bintang8(x, 26); x.fill(); x.restore();
      teks(x, i.jenis, 'condensed', 58, -w + 112, a + 76, p.paper); teks(x, i.nomor, 'mono', 32, w - 44, a + 67, p.paper, 'right');
      // rute
      const yk = y1 + 158, L1 = -w + 36, R1 = w - 36;
      teks(x, kode(d.f.asal), 'condensed', 164, L1, yk, p.ink); teks(x, kode(d.f.tujuan), 'condensed', 164, R1, yk, p.ink, 'right');
      garis(x, -108, yk - 56, 92, yk - 56, 7, p.spot, [2, 17]); x.fillStyle = p.spot; x.beginPath(); x.moveTo(84, yk - 84); x.lineTo(130, yk - 56); x.lineTo(84, yk - 28); x.fill(); x.beginPath(); x.arc(-124, yk - 56, 13, 0, 7); x.fill();
      teks(x, 'Penumpang', 'barlow', 24, L1, y1 + 260, p.ink, 'left', 0.68); teks(x, 'Pengirim', 'barlow', 24, 20, y1 + 260, p.ink, 'left', 0.68);
      const yb = y1 + (d.rasio === '916' ? 366 : 354);
      i.baris.forEach((b, k) => { const X = [L1, -100, 160][k]; teks(x, b[0], 'barlow', 24, X, yb, p.ink, 'left', 0.68); teks(x, b[1], 'condensed', 35, X, yb + 38, p.ink); });
      garis(x, -w + 44, ys, w - 44, ys, 4, campur(p.paper, p.ink, 0.4), [4, 13]);
      // barcode berubah mengikuti nama
      let sd = 7; for (const c of d.f.dari + d.f.untuk) sd = (sd * 31 + c.charCodeAt(0)) >>> 0;
      const r = acak(sd); let Y = ys + 40; const akhir = h - 40; x.fillStyle = p.ink;
      while (Y < akhir) { const b = [3, 3, 6, 9][(r() * 4) | 0]; x.fillRect(w - 134, Y, 94, Math.min(b, akhir - Y)); Y += b + [3, 5, 8][(r() * 3) | 0]; }
      x.restore();
    },
  },

  koran: {
    pal: 'cetak', olah: 'koran', font: ['gloock', 'standard'],
    layers(d) {
      const S = d.rasio === '916', hf = S ? 960 : 540, y0 = S ? 580 : 470;
      return [
        L('judul', 't', 540, S ? 440 : 367, { key: 'judul', w: 960, h: S ? 250 : 170, font: 'gloock', size: S ? 128 : 108, lh: 1, align: 'center', tengah: true, warna: 'ink' }),
        L('f0', 'f', 370, y0 + hf / 2, { slot: 0, w: 620, h: hf, bingkai: 'polos' }),
        L('pesan', 't', 370, y0 + hf + (S ? 190 : 146), { key: 'pesan', w: 620, h: S ? 210 : 176, font: 'standard', size: S ? 42 : 36, lh: 1.22, align: 'left', warna: 'ink' }),
        L('dari', 't', 215, tinggi(d) - 54, { key: 'dari', awalan: 'Laporan: ', w: 310, h: 36, font: 'gloock', size: 27, align: 'left', warna: 'spot' }),
        L('untuk', 't', 530, tinggi(d) - 54, { key: 'untuk', awalan: 'Untuk: ', w: 300, h: 36, font: 'gloock', size: 27, align: 'right', warna: 'ink' }),
      ];
    },
    alas(x, d, p) {
      const H = tinggi(d), i = KORAN[d.momen], S = d.rasio === '916', hf = S ? 960 : 540, y0 = S ? 580 : 470, c = p.ink;
      x.fillStyle = campur(p.paper, p.ink, 0.05); x.fillRect(0, 0, W, H); serat(x, W, H, 0.13);
      const m = S ? 40 : 0;
      teks(x, i.nama, 'gloock', tata(i.nama.replace(/ /g, '\u00a0'), 'gloock', 134, 960, undefined, 1).size, 540, 154 + m, c, 'center');
      garis(x, 60, 196 + m, 1020, 196 + m, 5, c); garis(x, 60, 246 + m, 1020, 246 + m, 2, c);
      teks(x, i.edisi, 'standard', 28, 60, 231 + m, c); teks(x, `No. ${TAHUN}`, 'standard', 28, 540, 231 + m, c, 'center'); teks(x, i.harga, 'standard', 28, 1020, 231 + m, c, 'right');
      garis(x, 706, y0, 706, H - 92, 2, c); garis(x, 60, H - 84, 1020, H - 84, 2, c);
      teks(x, `Halaman 1`, 'standard', 24, 1020, H - 45, c, 'right', 0.8);
      teks(x, d.momen === 'lebaran' ? 'Suasana pagi ini, jauh lebih ramai dari biasanya.' : 'Suasana menjelang magrib, jalan mulai lengang.', 'standard', 24, 60, y0 + hf + 32, c, 'left', 0.8);
      let Y = y0; const sisa = (H - 100 - y0) / 3;
      i.berita.forEach(([j, b], k) => {
        const tj = tata(j, 'gloock', S ? 50 : 41, 290, undefined, 1.04), tb = tata(b, 'standard', S ? 34 : 28, 290, sisa - tj.tinggi - 40, 1.2);
        x.save(); x.fillStyle = c; x.translate(875, Y + tj.tinggi / 2); tulis(x, tj, 'gloock', 290, tj.tinggi, 1.04, 'left', false); x.translate(0, tj.tinggi / 2 + 12 + tb.tinggi / 2); tulis(x, tb, 'standard', 290, tb.tinggi, 1.2, 'left', false); x.restore();
        Y += sisa; if (k < 2) garis(x, 730, Y - 16, 1020, Y - 16, 2, c);
      });
      // bekas lipatan
      const g = x.createLinearGradient(0, H / 2 - 70, 0, H / 2 + 70); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.49, 'rgba(0,0,0,.1)'); g.addColorStop(0.51, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, H / 2 - 70, W, 140);
    },
  },

  polaroid: {
    pal: 'sirup', olah: 'pudar', font: ['beanie'],
    layers(d) {
      const S = d.rasio === '916', o = S ? 150 : 0, k = S ? 1.12 : 1;
      return [
        L('f1', 'f', 245, 330 + o * 0.7, { slot: 1, w: 380, h: 380, bingkai: 'polaroid', r: -0.19, s: k }),
        L('f2', 'f', 850, 300 + o * 0.7, { slot: 2, w: 380, h: 380, bingkai: 'polaroid', r: 0.16, s: k }),
        L('f0', 'f', 540, 575 + o * 1.7, { slot: 0, w: 540, h: 540, bingkai: 'polaroid', r: -0.035, s: k }),
        L('judul', 't', 552, 575 + o * 1.7 + 312 * k, { key: 'judul', on: 'f0', w: 520, h: 84, font: 'beanie', size: 84, lh: 1, align: 'center', tengah: true, warna: 'ink', r: -0.035, s: k }),
        L('pesan', 't', 520, tinggi(d) - (S ? 330 : 238), { key: 'pesan', w: 760, h: S ? 230 : 166, font: 'beanie', size: S ? 62 : 54, lh: 0.98, align: 'left', tengah: true, warna: 'ink', r: 0.022 }),
        L('dari', 't', 700, tinggi(d) - (S ? 160 : 110), { key: 'dari', awalan: 'dari ', w: 400, h: 54, font: 'beanie', size: 54, lh: 1, align: 'right', tengah: true, warna: 'spot', r: 0.022 }),
      ];
    },
    alas(x, d, p) {
      const H = tinggi(d), S = d.rasio === '916', q = 90;
      x.fillStyle = campur(p.paper, '#ffffff', 0.5); x.fillRect(0, 0, W, H);
      x.save(); x.translate(540, H / 2); x.rotate(-0.12); x.fillStyle = p.alas; x.globalAlpha = 0.62;
      for (let k = -14; k < 14; k++) { x.fillRect(k * q * 2, -1400, q, 2800); x.fillRect(-1400, k * q * 2, 2800, q); }
      x.globalAlpha = 0.16; x.fillStyle = '#ffffff'; for (let k = -280; k < 280; k++) x.fillRect(-1400, k * 5, 2800, 1.6); x.restore(); serat(x, W, H, 0.05);
      // kertas pesan bergaris
      const h = S ? 390 : 290; x.save(); x.translate(520, H - (S ? 290 : 196)); x.rotate(0.022); bayang(x, 30, 12, 0.28);
      x.fillStyle = '#fffef8'; x.beginPath(); x.moveTo(-430, -h / 2); const r = acak(3); for (let k = 0; k <= 43; k++) x.lineTo(-430 + k * 20, -h / 2 + r() * 11); x.lineTo(430, h / 2); x.lineTo(-430, h / 2); x.fill(); tanpaBayang(x);
      for (let y = -h / 2 + 62; y < h / 2 - 8; y += S ? 60 : 53) garis(x, -430, y, 430, y, 2, campur('#fffef8', p.alas, 0.4)); x.restore();
    },
  },

  riso: {
    pal: 'botol', olah: 'tinta', font: ['shrikhand', 'barlow', 'condensed'],
    layers(d) {
      const S = d.rasio === '916';
      return [
        L('f0', 'f', 610, S ? 690 : 480, { slot: 0, w: S ? 760 : 700, h: S ? 760 : 700, bingkai: 'bulat' }),
        L('judul', 't', 540, S ? 1270 : 920, { key: 'judul', w: 960, h: S ? 330 : 250, font: 'shrikhand', size: S ? 170 : 146, lh: 0.92, align: 'left', tengah: true, warna: 'ink', mis: true }),
        L('pesan', 't', 380, S ? 1580 : 1148, { key: 'pesan', w: 640, h: S ? 230 : 150, font: 'barlow', size: S ? 42 : 34, lh: 1.3, align: 'left', warna: 'ink' }),
        L('dari', 't', 860, S ? 1500 : 1096, { key: 'dari', w: 240, h: 46, font: 'condensed', size: 36, align: 'left', warna: 'ink' }),
        L('untuk', 't', 860, S ? 1596 : 1190, { key: 'untuk', w: 240, h: 46, font: 'condensed', size: 36, align: 'left', warna: 'ink' }),
      ];
    },
    alas(x, d, p) {
      const H = tinggi(d), S = d.rasio === '916', cy = S ? 690 : 480, R = S ? 420 : 388;
      x.fillStyle = p.paper; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'multiply';
      // raster memudar dari atas
      // raster berhenti di tepi kedua bulatan supaya wajah tetap bersih
      x.save(); for (const [a, b, q] of [[S ? 455 : 440, cy + 24, R], [610, cy, S ? 380 : 350]]) { x.beginPath(); x.rect(0, 0, W, H); x.arc(a, b, q + 10, 0, 7); x.clip('evenodd'); }
      x.fillStyle = campur(p.alas, p.paper, 0.35); const j = 27; for (let r = 0; r * j * 0.5 < cy + 260; r++) { const rad = 11.5 * (1 - (r * j * 0.5) / (cy + 260)); x.beginPath(); for (let c = 0; c < 42; c++) { const X = c * j + (r & 1 ? j / 2 : 0); x.moveTo(X + rad, r * j * 0.5); x.arc(X, r * j * 0.5, rad, 0, 7); } x.fill(); } x.restore();
      x.fillStyle = p.spot; x.beginPath(); x.arc(S ? 455 : 440, cy + 24, R, 0, 7); x.fill();
      for (const [a, b, r] of [[950, cy - 390, 40], [1000, cy + 330, 24]]) { x.save(); x.translate(a, b); x.fillStyle = p.spot; x.beginPath(); bintang8(x, r); x.fill(); x.translate(5, -4); x.strokeStyle = p.ink; x.lineWidth = 4; x.beginPath(); bintang8(x, r); x.stroke(); x.restore(); }
      x.globalCompositeOperation = 'source-over';
      const y = S ? 1450 : 1056; teks(x, 'Dari', 'barlow', 26, 740, y + 6, p.ink, 'left', 0.75); teks(x, 'Untuk', 'barlow', 26, 740, y + 102, p.ink, 'left', 0.75);
      teks(x, `${d.momen === 'lebaran' ? 'Syawal' : 'Ramadhan'} ${TAHUN} H`, 'condensed', 40, 60, H - 34, p.ink);
      for (let k = 0; k < 2; k++) { x.fillStyle = [p.ink, p.spot][k]; x.beginPath(); x.arc(980 + k * 34, H - 46, 13, 0, 7); x.fill(); }
      serat(x, W, H, 0.1);
    },
  },

  struk: {
    pal: 'pandan', olah: 'koran', font: ['mono'],
    layers(d) {
      const t = st(d), P = miring(t.cx, t.cy, t.r), a = -t.h / 2, y = a + 250 + t.foto;
      return [
        P('judul', 't', 0, a + 96, { key: 'judul', w: 560, h: 100, font: 'mono', size: 50, lh: 1.06, align: 'center', tengah: true, warna: 'ink' }),
        P('f0', 'f', 0, a + 166 + t.foto / 2, { slot: 0, w: 560, h: t.foto, bingkai: 'polos' }),
        P('dari', 't', 80, y - 28, { key: 'dari', w: 400, h: 32, font: 'mono', size: 25, align: 'right', warna: 'ink' }),
        P('untuk', 't', 80, y + 8, { key: 'untuk', w: 400, h: 32, font: 'mono', size: 25, align: 'right', warna: 'ink' }),
        P('pesan', 't', 0, y + (d.rasio === '916' ? 604 : 546), { key: 'pesan', w: 560, h: d.rasio === '916' ? 220 : 150, font: 'mono', size: d.rasio === '916' ? 29 : 25, lh: 1.32, align: 'center', tengah: true, warna: 'ink' }),
      ];
    },
    alas(x, d, p) {
      const H = tinggi(d), t = st(d), i = STRUK[d.momen], q = 180;
      // tegel lantai rumah lama
      x.fillStyle = p.alas; x.fillRect(0, 0, W, H);
      for (let r = 0; r * q < H; r++) for (let c = 0; c < 6; c++) {
        x.save(); x.translate(c * q + 90, r * q + 90);
        x.fillStyle = (r + c) & 1 ? p.alas2 : p.alas; x.fillRect(-90, -90, 180, 180);
        x.fillStyle = campur(p.alas, p.paper, 0.6); x.beginPath(); bintang8(x, 58); x.fill(); x.fillStyle = (r + c) & 1 ? p.spot : p.ink; x.beginPath(); bintang8(x, 37, 28, 0.39); x.fill();
        x.fillStyle = campur(p.alas, p.ink, 0.45); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { x.beginPath(); x.moveTo(a * 90, b * 90); x.lineTo(a * 90, b * 48); x.lineTo(a * 48, b * 90); x.fill(); }
        x.strokeStyle = 'rgba(0,0,0,.2)'; x.lineWidth = 3; x.strokeRect(-90, -90, 180, 180); x.restore();
      }
      serat(x, W, H, 0.08);
      x.save(); x.translate(t.cx, t.cy); x.rotate(t.r); const w = t.w / 2, h = t.h / 2, a = -h, c = p.ink;
      bayang(x, 50, 24, 0.42); x.fillStyle = '#fdfdfb'; x.beginPath(); x.moveTo(-w, -h - 60); x.lineTo(w, -h - 60); x.lineTo(w, h); for (let k = 0; k < 32; k++) x.lineTo(w - (k + 0.5) * 20, h + (k & 1 ? 0 : 13)); x.lineTo(-w, h); x.fill(); tanpaBayang(x);
      const g = x.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,.09)'); g.addColorStop(0.12, 'rgba(0,0,0,0)'); g.addColorStop(0.86, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); x.fillStyle = g; x.fillRect(-w, -h - 60, t.w, t.h + 60);
      const y = a + 250 + t.foto, G = [9, 9], X = 280;
      teks(x, 'Kasir', 'mono', 25, -X, y - 19, c); teks(x, 'Pelanggan', 'mono', 25, -X, y + 17, c); garis(x, -X, y + 40, X, y + 40, 3, c, G);
      i.barang.forEach((b, k) => { const Y = y + 82 + k * 42; teks(x, b[0].padStart(2) + ' ' + b[1], 'mono', 26, -X, Y, c); teks(x, b[2], 'mono', 26, X, Y, c, 'right'); });
      const z = y + 82 + 5 * 42; garis(x, -X, z - 14, X, z - 14, 3, c, G);
      teks(x, i.total[0], 'mono', 34, -X, z + 36, c); x.save(); x.font = fontCss('mono', 34); const lw = x.measureText(i.total[1]).width; x.fillStyle = c; x.fillRect(X - lw - 20, z + 1, lw + 20, 48); x.restore(); teks(x, i.total[1], 'mono', 34, X - 10, z + 37, '#fdfdfb', 'right');
      teks(x, i.bayar[0], 'mono', 26, -X, z + 88, c); teks(x, i.bayar[1], 'mono', 26, X, z + 88, c, 'right'); garis(x, -X, z + 112, X, z + 112, 3, c, G);
      const f = d.rasio === '916' ? h - 190 : h - 218 + 66;
      garis(x, -X, f - 8, X, f - 8, 3, c, G);
      ['Kesalahan yang sudah dimaafkan', 'tidak dapat diungkit kembali.'].forEach((s, k) => teks(x, s, 'mono', 24, 0, f + 34 + k * 31, c, 'center'));
      if (d.rasio === '916') { const r = acak(5); let q = -200; x.fillStyle = c; while (q < 200) { const b = [3, 5, 8][(r() * 3) | 0]; x.fillRect(q, f + 92, b, 64); q += b + 4 + r() * 6; } }
      x.restore();
    },
  },
};
