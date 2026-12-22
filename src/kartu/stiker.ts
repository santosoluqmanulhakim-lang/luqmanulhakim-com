// Semua stiker digambar dalam kotak 200×200 dengan titik nol di tengah.
import { TAHUN } from './config';
import { acak, campur, type Ctx } from './gambar';
import type { Palet } from './model';

interface Stiker { nama: string; /** potongan stiker bertepi putih */ tepi?: boolean; /** tinta cap, dicetak menyatu */ cap?: boolean; w?: number; h?: number; momen?: string; g: (x: Ctx, p: Palet) => void }
const isi = (x: Ctx, c: string, f: () => void) => { x.fillStyle = c; x.beginPath(); f(); x.fill(); };
const poli = (x: Ctx, t: number[]) => { x.moveTo(t[0], t[1]); for (let k = 2; k < t.length; k += 2) x.lineTo(t[k], t[k + 1]); x.closePath(); };
export const bintang8 = (x: Ctx, R: number, r = R * 0.765, a0 = 0) => {
  for (let i = 0; i < 16; i++) { const q = i % 2 ? r : R, a = a0 + (i * Math.PI) / 8; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  x.closePath();
};
const kasar = (x: Ctx, w: number, h: number, seed: number, n = 260) => {
  const r = acak(seed); x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < n; i++) { x.globalAlpha = r() * 0.8; x.beginPath(); x.arc((r() - 0.5) * w, (r() - 0.5) * h, r() * 2.2, 0, 7); x.fill(); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
};
const melingkar = (x: Ctx, t: string, R: number, a0: number, jarak: number, dalam = false) => {
  x.save(); x.rotate(a0 - (jarak * (t.length - 1) * (dalam ? -1 : 1)) / 2);
  for (const c of t) { x.save(); if (dalam) { x.translate(0, R); } else x.translate(0, -R); x.fillText(c, 0, 0); x.restore(); x.rotate(dalam ? -jarak : jarak); }
  x.restore();
};
const arab = (t: string, size: number): Stiker['g'] => (x, p) => {
  x.font = `700 ${size}px "Aref Ruqaa"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillStyle = p.ink; x.fillText(t, 0, 0);
};

export const STIKER: Record<string, Stiker> = {
  ketupat: { nama: 'Ketupat', tepi: true, g(x, p) {
    const h1 = '#5f9a3c', h2 = '#a9cf5b';
    x.strokeStyle = h1; x.lineWidth = 7; x.lineCap = 'round';
    x.beginPath(); x.moveTo(0, -58); x.bezierCurveTo(-26, -96, 26, -96, 0, -58); x.stroke();
    for (const s of [-1, 1]) isi(x, s < 0 ? h1 : h2, () => { x.moveTo(0, 50); x.quadraticCurveTo(s * 30, 74, s * 38, 94); x.quadraticCurveTo(s * 8, 84, 0, 50); });
    x.save(); x.rotate(Math.PI / 4);
    for (let u = -2; u < 3; u++) for (let v = -2; v < 3; v++) {
      const g = (u + v) & 1; x.fillStyle = g ? h1 : h2; x.fillRect(u * 19 - 9.5, v * 19 - 9.5, 18.4, 18.4);
      x.fillStyle = 'rgba(255,255,255,.28)'; g ? x.fillRect(u * 19 - 9.5, v * 19 - 6, 18.4, 3) : x.fillRect(u * 19 - 6, v * 19 - 9.5, 3, 18.4);
    }
    x.restore();
  } },
  sabit: { nama: 'Bulan sabit', tepi: true, g(x, p) {
    isi(x, p.spot, () => { x.arc(-6, 0, 80, 0.62, 5.66); x.arc(26, 0, 58, 5.4, 0.88, true); });
    x.save(); x.translate(46, -4); isi(x, p.ink, () => bintang8(x, 24)); x.restore();
  } },
  lentera: { nama: 'Lentera', tepi: true, g(x, p) {
    x.strokeStyle = p.ink; x.lineWidth = 6; x.beginPath(); x.arc(0, -82, 11, 0, 7); x.stroke();
    isi(x, p.ink, () => poli(x, [-14, -72, 14, -72, 40, -42, -40, -42]));
    isi(x, campur(p.spot, '#fff3b0', 0.55), () => poli(x, [-40, -36, 40, -36, 52, 10, 34, 58, -34, 58, -52, 10]));
    isi(x, '#fff7d6', () => x.ellipse(0, 14, 15, 27, 0, 0, 7)); isi(x, p.spot, () => x.ellipse(0, 22, 8, 16, 0, 0, 7));
    x.beginPath(); for (const s of [-1, 1]) { x.moveTo(s * 17, -38); x.lineTo(s * 22, 10); x.lineTo(s * 14, 60); } x.moveTo(-52, 10); x.lineTo(52, 10); x.stroke();
    isi(x, p.ink, () => { x.rect(-44, -42, 88, 8); poli(x, [-38, 58, 38, 58, 48, 84, -48, 84]); });
  } },
  nastar: { nama: 'Toples nastar', tepi: true, g(x, p) {
    isi(x, 'rgba(214,236,240,.95)', () => x.roundRect(-62, -46, 124, 136, 20));
    const r = acak(4);
    for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) {
      const X = -42 + a * 28 + (b & 1 ? 6 : -4) + r() * 3, Y = 74 - b * 25;
      isi(x, '#d98d24', () => x.arc(X, Y, 15, 0, 7)); isi(x, '#f3b544', () => x.arc(X - 1, Y - 2, 12.5, 0, 7)); isi(x, '#6b3310', () => x.arc(X, Y - 4, 2.6, 0, 7));
    }
    isi(x, 'rgba(255,255,255,.55)', () => x.roundRect(-52, -34, 9, 96, 5));
    isi(x, p.spot, () => x.roundRect(-58, -82, 116, 38, 9)); isi(x, 'rgba(255,255,255,.35)', () => x.rect(-58, -60, 116, 5));
  } },
  kaleng: { nama: 'Kaleng rengginang', tepi: true, g(x, p) {
    const r = acak(7);
    for (const [a, b] of [[-34, -52], [6, -62], [40, -48]]) { isi(x, '#e9c98c', () => x.arc(a, b, 30, 0, 7)); for (let i = 0; i < 26; i++) { const t = r() * 7, q = r() * 26; isi(x, i % 3 ? '#fbeac4' : '#cf9f55', () => x.ellipse(a + Math.cos(t) * q, b + Math.sin(t) * q, 5, 3, t, 0, 7)); } }
    isi(x, p.ink, () => { x.ellipse(0, 72, 76, 20, 0, 0, 7); x.rect(-76, -38, 152, 110); }); isi(x, campur(p.ink, '#ffffff', 0.25), () => { x.ellipse(0, -38, 76, 12, 0, 0, Math.PI); });
    isi(x, p.paper, () => x.roundRect(-58, -8, 116, 66, 6)); x.fillStyle = p.spot; x.textAlign = 'center'; x.font = '700 27px "Barlow Condensed"'; x.fillText('Biskuit', 0, 20); x.fillStyle = p.ink; x.font = '700 19px "Barlow Condensed"'; x.fillText('(katanya)', 0, 44);
  } },
  kurma: { nama: 'Kurma', tepi: true, g(x, p) {
    isi(x, campur(p.alas, '#ffffff', 0.35), () => x.ellipse(0, 42, 90, 34, 0, 0, 7)); isi(x, '#ffffff', () => x.ellipse(0, 36, 74, 23, 0, 0, 7));
    for (const [a, b, r] of [[-30, 14, -0.5], [28, 16, 0.4], [-2, -14, 0.1]]) { isi(x, '#5a2a16', () => x.ellipse(a, b, 40, 23, r, 0, 7)); x.strokeStyle = '#9a5a35'; x.lineWidth = 3.5; x.lineCap = 'round'; for (const q of [-8, 1, 9]) { x.save(); x.translate(a, b); x.rotate(r); x.beginPath(); x.moveTo(-24, q); x.quadraticCurveTo(0, q - 6, 22, q); x.stroke(); x.restore(); } }
  } },
  amplop: { nama: 'Amplop THR', tepi: true, g(x, p) {
    isi(x, p.spot, () => x.roundRect(-54, -80, 108, 160, 7)); isi(x, campur(p.spot, '#000000', 0.16), () => poli(x, [-54, -76, 54, -76, 34, -40, -34, -40]));
    x.save(); x.translate(0, 24); isi(x, p.paper, () => bintang8(x, 36)); isi(x, p.ink, () => bintang8(x, 21, 16, 0.39)); x.restore();
  } },
  bintang: { nama: 'Bintang delapan', tepi: true, g(x, p) {
    isi(x, p.ink, () => bintang8(x, 84)); isi(x, p.spot, () => bintang8(x, 62)); isi(x, p.paper, () => bintang8(x, 38, 29, 0.39)); isi(x, p.ink, () => x.arc(0, 0, 13, 0, 7));
  } },
  prangko: { nama: 'Prangko', g(x, p) {
    x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 8; x.shadowOffsetY = 3; isi(x, '#ffffff', () => x.rect(-66, -84, 132, 168)); x.shadowColor = 'transparent';
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i <= 11; i++) for (const s of [-1, 1]) { x.beginPath(); x.arc(-66 + i * 12, s * 84, 3.7, 0, 7); x.fill(); } for (let i = 0; i <= 14; i++) for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 66, -84 + i * 12, 3.7, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over';
    x.fillStyle = p.alas; x.fillRect(-53, -71, 106, 142); isi(x, p.paper, () => { x.arc(-2, -18, 36, 0.62, 5.66); x.arc(13, -18, 26, 5.4, 0.88, true); });
    isi(x, p.ink, () => { x.moveTo(-53, 30); x.quadraticCurveTo(-10, 6, 53, 36); x.lineTo(53, 71); x.lineTo(-53, 71); }); x.fillStyle = p.paper; x.textAlign = 'center'; x.font = '700 24px "Barlow Condensed"'; x.fillText(`${TAHUN} H`, 0, 61);
  } },
  capmaaf: { nama: 'Cap maaf', cap: true, g(x, p) {
    x.strokeStyle = x.fillStyle = p.spot; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 88, 0, 7); x.stroke(); x.lineWidth = 2.5; x.beginPath(); x.arc(0, 0, 57, 0, 7); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 23px "Barlow Condensed"'; melingkar(x, 'MOHON MAAF', 73, 0, 0.215); melingkar(x, 'LAHIR BATIN', 73, 0, 0.205, true);
    x.fillStyle = p.spot; x.font = '700 40px "Barlow Condensed"'; x.fillText(String(TAHUN), 0, -4); x.font = '700 20px "Barlow Condensed"'; x.fillText('Hijriah', 0, 25); kasar(x, 200, 200, 3);
  } },
  lunas: { nama: 'Cap lunas', cap: true, w: 260, h: 110, g(x, p) {
    x.strokeStyle = x.fillStyle = p.spot; x.lineWidth = 7; x.beginPath(); x.roundRect(-118, -45, 236, 90, 10); x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 64px "Barlow Condensed"'; x.fillText('LUNAS', 0, 4); kasar(x, 260, 110, 5, 380);
  } },
  selotip: { nama: 'Selotip kertas', w: 260, h: 80, g(x, p) {
    x.globalAlpha = 0.86; const t = [-118, -27]; for (let i = 1; i <= 6; i++) t.push(-118 + (i & 1 ? 6 : 0), -27 + i * 9); t.push(118, 27); for (let i = 1; i <= 6; i++) t.push(118 - (i & 1 ? 6 : 0), 27 - i * 9);
    isi(x, p.spot, () => poli(x, t)); x.save(); x.clip(); x.fillStyle = 'rgba(255,255,255,.4)'; for (let i = -9; i < 10; i++) { x.save(); x.translate(i * 28, 0); x.rotate(0.5); x.fillRect(-6, -50, 12, 100); x.restore(); } x.restore(); x.globalAlpha = 1;
  } },
  klip: { nama: 'Klip kertas', w: 90, h: 200, g(x) {
    const j = (c: string, w: number) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(-10, -42); x.lineTo(-10, 48); x.arc(6, 48, 16, Math.PI, 0, true); x.lineTo(22, -58); x.arc(-3, -58, 25, 0, Math.PI, true); x.lineTo(-28, 58); x.arc(3, 58, 31, Math.PI, 0, true); x.lineTo(34, -34); x.stroke(); };
    x.translate(2, 3); j('rgba(0,0,0,.18)', 8); x.translate(-2, -3); j('#77808a', 8); x.translate(-1, -1); j('#d5dbe1', 3);
  } },
  taqabbal: { nama: 'Taqabbalallah', tepi: true, w: 460, h: 130, g: arab('تقبل الله منا ومنكم', 66) },
  idmubarak: { nama: 'Id mubarak', tepi: true, w: 330, h: 150, momen: 'lebaran', g: arab('عيد مبارك', 88) },
  ramadhanmubarak: { nama: 'Ramadhan mubarak', tepi: true, w: 400, h: 150, momen: 'ramadhan', g: arab('رمضان مبارك', 82) },
};
export const ukuranStiker = (id: string) => [STIKER[id]?.w ?? 200, STIKER[id]?.h ?? 200] as const;
