// Adegan bawaan bergaya foto untuk tema modern, dibuat di browser (tanpa berkas gambar).
import { acak, kanvas, type Ctx } from './gambar';
import { PALET } from './model';
import { STIKER } from './stiker';

/** Kabur dengan memperkecil lalu memperbesar; jalan di semua browser. */
export function kabur(c: HTMLCanvasElement, r: number) {
  let a = c; const w = c.width, h = c.height;
  for (let k = 1; k < r; k *= 2) { const b = kanvas(Math.max(2, a.width / 2), Math.max(2, a.height / 2)), x = b.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, b.width, b.height); a = b; }
  while (a.width < w) { const b = kanvas(Math.min(w, a.width * 2), Math.min(h, a.height * 2)), x = b.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, b.width, b.height); a = b; }
  return a;
}
const lembar = (w: number, h: number, f: (x: Ctx) => void) => { const c = kanvas(w, h); f(c.getContext('2d')!); return c; };
/** Awan derau: beberapa lapis acak yang dihaluskan. */
function derau(w: number, h: number, sx: number, sy: number, seed: number, rgb: string, pudar = true) {
  const r = acak(seed), hasil = kanvas(w, h), y = hasil.getContext('2d')!; y.imageSmoothingQuality = 'high';
  for (let o = 0; o < 5; o++) {
    const a = Math.ceil((w / sx) * 2 ** o), b = Math.ceil((h / sy) * 2 ** o), c = kanvas(a, b), x = c.getContext('2d')!, im = x.createImageData(a, b), [R, G, B] = rgb.split(',').map(Number);
    for (let i = 0; i < a * b; i++) { im.data[i * 4] = R; im.data[i * 4 + 1] = G; im.data[i * 4 + 2] = B; im.data[i * 4 + 3] = Math.max(0, r() * 2 - 0.9) * 255; }
    x.putImageData(im, 0, 0); y.globalAlpha = 0.55 / 1.7 ** o; y.drawImage(c, 0, 0, w, h);
  }
  if (pudar) { y.globalAlpha = 1; y.globalCompositeOperation = 'destination-in'; const g = y.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.45, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.fillRect(0, 0, w, h); }
  return hasil;
}
const lin = (x: Ctx, a: number, b: number, s: [number, string][]) => { const g = x.createLinearGradient(0, a, 0, b); s.forEach(([t, c]) => g.addColorStop(t, c)); return g; };
const sinar = (x: Ctx, a: number, b: number, r: number, rgb: string, al: number) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(${rgb},${al})`); g.addColorStop(0.3, `rgba(${rgb},${al * 0.36})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); };

/** Hilal tipis: cakram terang dikurangi cakram gelap. */
export function hilal(x: Ctx, a: number, b: number, R: number, arah: number, tebal: number, warna = '#fff6e2') {
  const s = Math.ceil(R * 2.4), c = lembar(s, s, (y) => { y.translate(s / 2, s / 2); y.fillStyle = warna; y.beginPath(); y.arc(0, 0, R, 0, 7); y.fill(); y.globalCompositeOperation = 'destination-out'; y.beginPath(); y.arc(-Math.cos(arah) * R * tebal, -Math.sin(arah) * R * tebal, R * 1.005, 0, 7); y.fill(); });
  x.drawImage(c, a - s / 2, b - s / 2);
}

const W = 1200, H = 1600;
function lembah() {
  return lembar(W, H, (x) => {
    x.fillStyle = lin(x, 0, 1000, [[0, '#122238'], [0.35, '#2d4a68'], [0.6, '#7d7f92'], [0.8, '#d79c78'], [1, '#f7cc9b']]); x.fillRect(0, 0, W, H);
    const r = acak(21); for (let i = 0; i < 130; i++) { const v = r() ** 2 * 520; x.fillStyle = `rgba(255,255,255,${(1 - v / 560) * r() * 0.8})`; x.beginPath(); x.arc(r() * W, v, 0.7 + r() * 1.1, 0, 7); x.fill(); }
    x.globalAlpha = 0.42; x.drawImage(derau(W, 520, 700, 90, 5, '255,196,160'), 0, 430, W, 460); x.globalAlpha = 0.3; x.drawImage(derau(W, 400, 900, 70, 8, '30,48,74'), 0, 330, W, 420); x.globalAlpha = 1;
    sinar(x, 330, 960, 760, '255,206,150', 0.75); sinar(x, 790, 572, 190, '255,240,214', 0.15);
    x.globalAlpha = 0.03; x.fillStyle = '#fff'; x.beginPath(); x.arc(800, 560, 50, 0, 7); x.fill(); x.globalAlpha = 1; hilal(x, 800, 560, 51, 2.2, 0.15);
    // punggung bukit berlapis kabut
    const lapis: [number, number, string, string][] = [[850, 120, '#a08a94', '#dcae93'], [915, 135, '#7b7486', '#c09a8c'], [985, 120, '#545a70', '#99858a'], [1075, 110, '#343f55', '#6d6a78'], [1190, 90, '#1b2738', '#354256']];
    lapis.forEach(([y0, amp, atas, bawah], k) => {
      const q = acak(40 + k * 7), F = Array.from({ length: 8 }, (_, i) => [q() * 7, (0.0016 + k * 0.0004) * 1.95 ** i, amp * 0.5 ** i * (0.7 + q() * 0.6)]);
      const T = (X: number) => y0 - F.reduce((s, [p, f, a]) => s + (1 - Math.abs(Math.sin(X * f + p)) * 1.5) * a, 0) * 0.62;
      x.fillStyle = lin(x, y0 - amp, y0 + 170, [[0, atas], [1, bawah]]); x.beginPath(); x.moveTo(0, H); for (let X = 0; X <= W; X += 2) x.lineTo(X, T(X) - (k > 2 ? Math.abs(Math.sin(X * 0.61) * Math.sin(X * 0.237 + k)) * (k === 3 ? 7 : 17) : 0)); x.lineTo(W, H); x.fill();
      if (k < 4) { x.globalAlpha = 0.5 - k * 0.07; x.drawImage(derau(W, 200, 520, 90, 60 + k, k < 2 ? '244,204,176' : '176,164,172'), 0, y0 - 10, W, 170); x.globalAlpha = 1; }
      if (k === 3) { // lampu kampung di lembah
        const s = acak(77); x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 74; i++) { const u = (s() + s() + s()) / 3, X = 180 + u * 900, Y = T(X) + 46 + s() * 74, z = 0.6 + s() * 1.5; sinar(x, X, Y, 15 * z, '255,170,84', 0.55); x.fillStyle = 'rgba(255,232,186,.95)'; x.beginPath(); x.arc(X, Y, 1.6 * z, 0, 7); x.fill(); }
        x.globalCompositeOperation = 'source-over';
      }
    });
    x.fillStyle = lin(x, 1180, H, [[0, 'rgba(12,20,32,0)'], [1, 'rgba(8,13,22,.92)']]); x.fillRect(0, 1180, W, H - 1180);
  });
}
function jendela() {
  // cahaya sore lewat kisi jendela, jatuh di dinding plester
  const cahaya = lembar(W, H, (x) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.save(); x.transform(1, 0.2, -0.24, 1, 300, 60); x.fillStyle = '#fff';
    x.beginPath(); x.moveTo(120, 1180); x.lineTo(120, 480); x.bezierCurveTo(120, 270, 300, 200, 430, 110); x.bezierCurveTo(560, 200, 740, 270, 740, 480); x.lineTo(740, 1180); x.fill(); x.fillStyle = '#000';
    x.fillRect(417, 60, 26, 1200); for (const y of [470, 710, 950]) x.fillRect(80, y, 720, 24);
    x.lineWidth = 9; x.strokeStyle = '#000'; for (let a = 0; a < 4; a++) for (let b = 0; b < 2; b++) { const X = 197 + a * 156, Y = 350 + b * 0; if (b) continue; x.save(); x.translate(X, Y); for (const t of [0, Math.PI / 4]) { x.rotate(t); x.strokeRect(-36, -36, 72, 72); } x.restore(); }
    x.restore();
  });
  const daun = lembar(W, H, (x) => {
    x.strokeStyle = x.fillStyle = '#000'; x.lineCap = 'round';
    for (const [ox, oy, t, L] of [[1230, 520, 2.75, 760], [1250, 700, 3.25, 700], [1220, 380, 2.4, 620]] as const) for (let i = 4; i < 44; i++) { const u = i / 44, X = ox + Math.cos(t + u * 0.5) * L * u, Y = oy + Math.sin(t + u * 0.5) * L * u; for (const s of [-1, 1]) { x.save(); x.translate(X, Y); x.rotate(t + u * 0.5 + s * (1.05 - u * 0.4)); x.beginPath(); x.ellipse(100 * (1.1 - u), 0, 105 * (1.12 - u), 7, 0, 0, 7); x.fill(); x.restore(); } }
  });
  return lembar(W, H, (x) => {
    x.fillStyle = '#8f7a6b'; x.fillRect(0, 0, W, H); sinar(x, 640, 700, 1100, '214,178,146', 0.55);
    x.globalAlpha = 0.16; x.drawImage(derau(W, H, 420, 420, 3, '60,42,34', false), 0, 0); x.drawImage(derau(W, H, 60, 60, 4, '255,240,220', false), 0, 0); x.globalAlpha = 1;
    const c = kabur(cahaya, 9), y = c.getContext('2d')!; y.globalAlpha = 0.86; y.drawImage(kabur(daun, 13), 0, 0); y.globalAlpha = 1; y.globalCompositeOperation = 'multiply'; y.fillStyle = '#ffcf94'; y.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'screen'; x.globalAlpha = 0.72; x.drawImage(c, 0, 0); x.globalAlpha = 0.28; x.drawImage(kabur(c, 70), 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    // meja dan mangkuk
    x.fillStyle = lin(x, 1270, H, [[0, '#5b4335'], [0.05, '#77594a'], [1, '#33241d']]); x.fillRect(0, 1270, W, H - 1270); x.fillStyle = 'rgba(255,214,166,.4)'; x.fillRect(0, 1268, W, 4);
    x.drawImage(kabur(lembar(W, H, (z) => { z.fillStyle = 'rgba(20,10,6,.75)'; z.beginPath(); z.ellipse(500, 1372, 290, 36, 0, 0, 7); z.fill(); }), 16), 0, 0);
    const g = x.createLinearGradient(230, 0, 580, 0); g.addColorStop(0, '#54483f'); g.addColorStop(0.55, '#b9a592'); g.addColorStop(0.85, '#f5e2c8'); g.addColorStop(1, '#c9af94'); x.fillStyle = g;
    x.beginPath(); x.moveTo(225, 1190); x.bezierCurveTo(235, 1310, 310, 1366, 350, 1370); x.lineTo(460, 1370); x.bezierCurveTo(500, 1366, 575, 1310, 585, 1190); x.fill();
    x.fillStyle = '#3f3028'; x.beginPath(); x.ellipse(405, 1190, 180, 30, 0, 0, 7); x.fill(); const r = acak(6);
    for (let i = 0; i < 17; i++) { const a = 275 + (i % 9) * 32 + r() * 12, b = 1186 - (i > 8 ? 30 : 6) - r() * 8, t = r() * 1.4 - 0.7; if (i > 8 && (i === 9 || i === 16)) continue; x.save(); x.translate(a, b); x.rotate(t); const k = x.createRadialGradient(9, -8, 1, 0, 0, 30); k.addColorStop(0, '#c07a4a'); k.addColorStop(0.35, '#6a3017'); k.addColorStop(1, '#2a0f08'); x.fillStyle = k; x.beginPath(); x.ellipse(0, 0, 29, 16, 0, 0, 7); x.fill(); x.restore(); }
    x.strokeStyle = '#ead6bb'; x.lineWidth = 4; x.beginPath(); x.ellipse(405, 1192, 180, 30, 0, 0, Math.PI); x.stroke();
  });
}
function lampu() {
  // jalan pulang malam hari, lensa terbuka lebar
  return lembar(W, H, (x) => {
    x.fillStyle = lin(x, 0, H, [[0, '#0a1220'], [0.45, '#1c2c40'], [0.6, '#3a3440'], [1, '#0a0c13']]); x.fillRect(0, 0, W, H); sinar(x, 640, 800, 700, '255,150,80', 0.35);
    x.globalCompositeOperation = 'lighter'; const r = acak(31), warna = ['255,170,90', '255,196,128', '255,120,70', '120,190,220', '255,220,170', '230,70,60'];
    const cakram = (a: number, b: number, R: number, c: string, al: number) => { const g = x.createRadialGradient(a, b, 0, a, b, R); g.addColorStop(0, `rgba(${c},${al * 0.72})`); g.addColorStop(0.84, `rgba(${c},${al * 0.82})`); g.addColorStop(0.94, `rgba(${c},${al * 1.3})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.beginPath(); x.arc(a, b, R, 0, 7); x.fill(); };
    // satu deret lampu jalan mendekat dari kiri, deret seberang lebih pendek dan jauh
    for (let i = 0; i < 13; i++) { const z = 1 / (0.13 + i * 0.1); cakram(800 - 104 * z, 806 - 50 * z, 7 + 8 * z, warna[i % 2], 0.2 + 0.035 * z); }
    for (let i = 0; i < 6; i++) { const z = 1 / (0.42 + i * 0.16); cakram(830 + 128 * z, 800 - 74 * z, 7 + 13 * z, warna[(i + 1) % 2], 0.3); }
    // lampu mobil jauh dan pantulannya di aspal basah
    for (const [a, b, R, c] of [[640, 905, 17, 4], [690, 907, 17, 4], [905, 880, 10, 5], [935, 881, 10, 5], [505, 960, 30, 4], [592, 962, 30, 4]] as const) { cakram(a, b, R, warna[c], 0.5); x.save(); x.translate(a, b + R * 7); x.scale(0.7, 6); sinar(x, 0, 0, R * 1.3, warna[c], 0.2); x.restore(); }
    for (let i = 0; i < 95; i++) { const u = r(); cakram(r() * W, 700 + (r() + r() - 1) * 190, 7 + u * u * 38, warna[(r() * 5) | 0], 0.12 + r() * 0.3); }
    for (let i = 0; i < 15; i++) cakram(r() * W, r() * H, 60 + r() * 90, warna[(r() * 4) | 0], 0.05);
    x.globalCompositeOperation = 'source-over'; x.fillStyle = lin(x, 1050, H, [[0, 'rgba(5,8,14,0)'], [1, 'rgba(5,8,14,.75)']]); x.fillRect(0, 1050, W, 550);
  });
}
/** Gumpalan awan putih: banyak bulatan lembut, bagian bawahnya sedikit biru. */
export function awan(x: Ctx, a: number, b: number, s: number, seed: number, bayang = '172,212,236') {
  const r = acak(seed), n = 30, t = Array.from({ length: n }, () => { const u = r() * 2 - 1; return [a + u * 190 * s, b - (1 - u * u) * r() * 105 * s, (38 + r() * 46) * s * (1.1 - Math.abs(u) * 0.55)]; });
  const g = (X: number, Y: number, R: number, c: string, al: number) => { const q = x.createRadialGradient(X, Y, R * 0.35, X, Y, R); q.addColorStop(0, `rgba(${c},${al})`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); };
  for (const [X, Y, R] of t) g(X, Y + 15 * s, R * 1.12, bayang, 0.75); for (const [X, Y, R] of t) g(X, Y - 4 * s, R, '255,255,255', 0.97);
}
function siang() {
  return lembar(W, H, (x) => {
    x.fillStyle = lin(x, 0, 1000, [[0, '#1f9be8'], [0.55, '#74cbf6'], [1, '#d8f3fb']]); x.fillRect(0, 0, W, H); sinar(x, 950, 200, 620, '255,247,200', 0.95); x.fillStyle = '#fffbe2'; x.beginPath(); x.arc(950, 200, 62, 0, 7); x.fill();
    awan(x, 300, 420, 1.35, 3); awan(x, 860, 620, 1.1, 8); awan(x, 90, 730, 0.9, 12); awan(x, 560, 800, 0.75, 15);
    const bukit = (y: number, amp: number, f: number, p: number, a: string, b: string) => { x.fillStyle = lin(x, y - amp, y + 420, [[0, a], [1, b]]); x.beginPath(); x.moveTo(0, H); for (let X = 0; X <= W; X += 6) x.lineTo(X, y + Math.sin(X * f + p) * amp + Math.sin(X * f * 2.3 + p) * amp * 0.25); x.lineTo(W, H); x.fill(); };
    const pohon = (a: number, b: number, s: number) => { x.fillStyle = '#7a5433'; x.fillRect(a - 4 * s, b - 24 * s, 8 * s, 30 * s); const g = x.createRadialGradient(a + 12 * s, b - 66 * s, 4, a, b - 50 * s, 46 * s); g.addColorStop(0, '#a5e05a'); g.addColorStop(1, '#2f9d4e'); x.fillStyle = g; x.beginPath(); x.arc(a, b - 52 * s, 36 * s, 0, 7); x.arc(a - 24 * s, b - 36 * s, 25 * s, 0, 7); x.arc(a + 24 * s, b - 36 * s, 25 * s, 0, 7); x.fill(); };
    const rumah = (a: number, b: number, s: number, c: string) => { x.fillStyle = '#fffaf0'; x.fillRect(a, b - 52 * s, 86 * s, 54 * s); x.fillStyle = 'rgba(40,80,120,.12)'; x.fillRect(a, b - 52 * s, 34 * s, 54 * s); x.fillStyle = c; x.beginPath(); x.moveTo(a - 13 * s, b - 50 * s); x.lineTo(a + 16 * s, b - 92 * s); x.lineTo(a + 70 * s, b - 92 * s); x.lineTo(a + 99 * s, b - 50 * s); x.fill(); x.fillStyle = '#4aa3c7'; x.fillRect(a + 44 * s, b - 38 * s, 15 * s, 17 * s); x.fillRect(a + 65 * s, b - 38 * s, 13 * s, 17 * s); x.fillStyle = '#a4683a'; x.fillRect(a + 11 * s, b - 32 * s, 16 * s, 34 * s); };
    bukit(930, 46, 0.0042, 0.6, '#9bdc9a', '#5fbf78'); 
    // masjid di bukit
    x.save(); x.translate(640, 898); x.fillStyle = '#fffdf6'; x.fillRect(-92, -86, 184, 100); x.fillRect(118, -196, 24, 210); x.fillRect(110, -146, 40, 9); x.fillStyle = 'rgba(40,90,130,.13)'; x.fillRect(-92, -86, 40, 100); x.fillRect(118, -196, 9, 210);
    x.fillStyle = '#f6b92c'; x.beginPath(); x.moveTo(-60, -86); x.bezierCurveTo(-92, -136, -30, -160, 0, -194); x.bezierCurveTo(30, -160, 92, -136, 60, -86); x.fill(); x.beginPath(); x.moveTo(112, -196); x.quadraticCurveTo(114, -222, 130, -240); x.quadraticCurveTo(146, -222, 148, -196); x.fill();
    x.fillStyle = '#3b9fb5'; for (const q of [-58, 0, 58]) { x.beginPath(); x.moveTo(q - 15, 14); x.lineTo(q - 15, -30); x.quadraticCurveTo(q - 13, -48, q, -57); x.quadraticCurveTo(q + 13, -48, q + 15, -30); x.lineTo(q + 15, 14); x.fill(); } x.restore();
    bukit(1010, 50, 0.0036, 2.6, '#7fd37b', '#3faa5f'); for (const [a, b, s] of [[70, 1000, 1.1], [150, 1010, 0.85], [470, 1062, 1], [1040, 960, 1.2], [1130, 975, 0.95]] as const) pohon(a, b, s);
    rumah(250, 1052, 1, '#f0643f'); rumah(790, 1010, 0.92, '#ff8f3a'); rumah(910, 1000, 0.8, '#e0503f');
    bukit(1170, 42, 0.0045, 4.2, '#b6e45f', '#4fb84f'); x.strokeStyle = '#fff3cf'; x.lineWidth = 40; x.lineCap = 'round'; x.beginPath(); x.moveTo(420, 1660); x.bezierCurveTo(640, 1480, 330, 1330, 600, 1196); x.stroke(); pohon(180, 1262, 1.9); pohon(1010, 1240, 1.7);
    const r = acak(4); for (let i = 0; i < 90; i++) { const b = 1260 + r() * 340; x.fillStyle = ['#ffffff', '#ffd93b', '#ff7fa0'][i % 3]; x.beginPath(); x.arc(r() * W, b, 3 + ((b - 1200) / 400) * 6, 0, 7); x.fill(); }
  });
}
function hidangan() {
  // meja dilihat dari atas pada siang terik: warna penuh, bayangan tegas
  return lembar(W, H, (x) => {
    x.fillStyle = '#ffc93f'; x.fillRect(0, 0, W, H); x.fillStyle = '#ffd768'; for (let i = -2; i < 12; i += 2) x.fillRect(i * 120, 0, 120, H); x.fillStyle = 'rgba(255,255,255,.2)'; for (let i = 0; i < 14; i += 2) x.fillRect(0, i * 120, W, 120);
    const teduh = (f: (y: Ctx) => void, dx: number, dy: number, bl: number, al: number) => { const c = lembar(W, H, (y) => { f(y); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#9a4a12'; y.fillRect(0, 0, W, H); }); x.globalAlpha = al; x.drawImage(kabur(c, bl), dx, dy); x.globalAlpha = 1; };
    const lingkar = (a: number, b: number, R: number) => (y: Ctx) => { y.beginPath(); y.arc(a, b, R, 0, 7); y.fill(); };
    const piring = (a: number, b: number, R: number, tepi: string, isi = '#ffffff') => { teduh(lingkar(a, b, R), 34, 42, 8, 0.42); x.fillStyle = tepi; x.beginPath(); x.arc(a, b, R, 0, 7); x.fill(); const g = x.createLinearGradient(a - R, b - R, a + R, b + R); g.addColorStop(0, '#e9f0f2'); g.addColorStop(0.5, isi); g.addColorStop(1, '#ffffff'); x.fillStyle = g; x.beginPath(); x.arc(a, b, R * 0.93, 0, 7); x.fill(); x.strokeStyle = 'rgba(80,110,130,.16)'; x.lineWidth = 5; x.beginPath(); x.arc(a, b, R * 0.7, 0, 7); x.stroke(); };
    const ketupat = (a: number, b: number, s: number, r: number) => { const f = (y: Ctx) => { y.save(); y.translate(a, b); y.rotate(r); y.scale(s, s); STIKER.ketupat.g(y, PALET.mangga); y.restore(); }; teduh(f, 20, 26, 6, 0.4); f(x); };
    const bola = (a: number, b: number, R: number, c1: string, c2: string, c3: string) => { x.fillStyle = 'rgba(120,60,10,.28)'; x.beginPath(); x.arc(a + 9, b + 11, R, 0, 7); x.fill(); const g = x.createRadialGradient(a - R * 0.35, b - R * 0.4, R * 0.1, a, b, R); g.addColorStop(0, c1); g.addColorStop(0.55, c2); g.addColorStop(1, c3); x.fillStyle = g; x.beginPath(); x.arc(a, b, R, 0, 7); x.fill(); };
    piring(560, 830, 350, '#17a398'); ketupat(450, 800, 2.05, -0.35); ketupat(690, 890, 2.05, 0.3);
    piring(1010, 420, 205, '#ff5f7e'); for (let i = 0; i < 14; i++) { const q = i < 9 ? 104 : i < 13 ? 48 : 0, t = i * (i < 9 ? 0.698 : 1.57); bola(1010 + Math.cos(t) * q, 420 + Math.sin(t) * q, 34, '#ffe08a', '#f5ae35', '#c9761a'); x.fillStyle = '#6b3310'; x.beginPath(); x.arc(1008 + Math.cos(t) * q, 417 + Math.sin(t) * q, 5, 0, 7); x.fill(); }
    piring(200, 370, 190, '#2f86d6'); const r = acak(6); for (let i = 0; i < 11; i++) { const q = i < 8 ? 78 : 26, t = i * (i < 8 ? 0.785 : 2.1); x.save(); x.translate(200 + Math.cos(t) * q, 370 + Math.sin(t) * q); x.rotate(t + 1.2 + r()); x.fillStyle = 'rgba(100,40,10,.3)'; x.beginPath(); x.ellipse(6, 9, 38, 21, 0, 0, 7); x.fill(); const g = x.createRadialGradient(-9, -9, 2, 0, 0, 38); g.addColorStop(0, '#d08a58'); g.addColorStop(0.35, '#8a4420'); g.addColorStop(1, '#4a1c0c'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 38, 21, 0, 0, 7); x.fill(); x.restore(); }
    // es sirup dalam gelas
    for (const [a, b, R] of [[985, 1255, 150], [210, 1290, 130]]) { teduh(lingkar(a, b, R), 46, 56, 10, 0.45); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(a, b, R, 0, 7); x.fill(); const g = x.createRadialGradient(a - 40, b - 40, 10, a, b, R * 0.88); g.addColorStop(0, '#ff8f9d'); g.addColorStop(1, '#ec2747'); x.fillStyle = g; x.beginPath(); x.arc(a, b, R * 0.88, 0, 7); x.fill(); for (const [u, v, t] of [[-34, -26, 0.3], [40, -8, 0.9], [-4, 46, 0.1]]) { x.save(); x.translate(a + u, b + v); x.rotate(t); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.roundRect(-27, -27, 54, 54, 10); x.fill(); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.roundRect(-20, -20, 22, 13, 5); x.fill(); x.restore(); } x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 8; x.beginPath(); x.arc(a, b, R * 0.96, 3.4, 4.7); x.stroke(); }
    // daun dan bintang kertas
    const daun = (a: number, b: number, s: number, r: number) => { const f = (y: Ctx) => { y.save(); y.translate(a, b); y.rotate(r); y.scale(s, s); y.fillStyle = '#3aa655'; for (let i = 0; i < 9; i++) for (const q of [-1, 1]) { y.save(); y.translate(i * 34, 0); y.rotate(q * (0.95 - i * 0.05)); y.beginPath(); y.ellipse(52 - i * 3, 0, 56 - i * 3, 13, 0, 0, 7); y.fill(); y.restore(); } y.fillStyle = '#7ccf62'; y.fillRect(0, -3, 320, 6); y.restore(); }; teduh(f, 22, 28, 6, 0.35); f(x); };
    daun(-30, 1010, 1, -0.5); daun(1230, 900, 0.95, 3.5); daun(520, 1660, 1.05, -1.3); daun(560, -40, 1, 1.35);
  });
}
export const adegan = (i: number) => [lembah, jendela, lampu, siang, hidangan][i]();
