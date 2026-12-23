import { ISI, KUTIPAN, SUARA, SUARA_AWAL, TAHUN, UMUR_HARI, type Momen } from './config';
import { muatFoto } from './gambar';
import { JENIS, rencana, type Jenis, type Rencana } from './gerak';
import { geserKotak, hurufDipakai, jadiPNG, kotak, lukis, lupakan, siapkan, tataLapis, type Foto, type Gerak } from './lukis';
import { dokBaru, idBaru, jepit, milikUser, PALET, tinggi, W, type Doc, type Huruf, type Kunci, type Layer, type Olah } from './model';
import { STIKER } from './stiker';
import { berbunyi, bunyikan, hentikan } from './suara';
import { buka, kemas, kutipanAcak, simpanKartu } from './tautan';
import { TEMA } from './tema';
import { HURUF } from './teks';

const $ = <E extends HTMLElement = HTMLElement>(s: string) => document.querySelector<E>(s)!;
const $$ = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
const SIMPAN = 'kartu-ucapan-5';
const tenang = matchMedia('(prefers-reduced-motion: reduce)');

const cv = $<HTMLCanvasElement>('#kanvas'), ctx = cv.getContext('2d')!, panggung = $('#panggung'), area = $('#area');
const pilihan = $('#pilihan'), alat = $('#alat'), ketik = $('#ketik'), berkas = $<HTMLInputElement>('#berkas');
let d: Doc = dokBaru(), foto: Foto = [null, null, null], pilih: string | null = null, k = 0.3, dpr = 1;
let mengetik: string | null = null, memotong: string | null = null, kasar: string | undefined, slotTuju = 0, olahDipilih = false, palDipilih = false;
/** Foto penuh tidak digeser bingkainya; yang bergerak isi fotonya. */
const isiSaja = (l: Layer) => memotong === l.id || l.bingkai === 'penuh';
const gerak = new Map<string, Gerak & { v: number; tuju: number; masuk?: number }>();
let pandu: { x?: number; y?: number } = {};
const lapis = (id: string | null) => d.layers.find((l) => l.id === id);

// ---------- riwayat ----------
let riwayat: string[] = [], ke = -1;
function catat() {
  const s = JSON.stringify(d); if (s === riwayat[ke]) return;
  riwayat = riwayat.slice(Math.max(0, ke - 60), ke + 1); riwayat.push(s); ke = riwayat.length - 1; tombolRiwayat();
  try { localStorage.setItem(SIMPAN, s); } catch { /* mode privat */ }
}
const tombolRiwayat = () => { $<HTMLButtonElement>('#urung').disabled = ke <= 0; $<HTMLButtonElement>('#ulang').disabled = ke >= riwayat.length - 1; };
function lompat(n: number) {
  if (ke + n < 0 || ke + n >= riwayat.length) return;
  ke += n; d = JSON.parse(riwayat[ke]); pilih = null; memotong = null; tombolRiwayat(); segarkan();
  try { localStorage.setItem(SIMPAN, riwayat[ke]); } catch { /* mode privat */ }
}

// ---------- gambar ulang: hanya saat ada yang berubah ----------
let contohGerak: { r: Rencana; mulai: number } | null = null;
/** Pratinjau animasi di kartu; berhenti begitu kartu disentuh. */
function cobaGerak() { selesaiKetik(); pilih = null; memotong = null; isiAlat(); contohGerak = d.anim === 'diam' ? null : { r: rencana(d, d.anim), mulai: 0 }; if (tenang.matches) contohGerak = null; kotor(); }
let antre = 0, waktu = 0;
export const kotor = () => { if (!antre) antre = requestAnimationFrame(bingkai); };
function bingkai(t: number) {
  antre = 0;
  if (contohGerak) {
    contohGerak.mulai ||= t; const u = (t - contohGerak.mulai) / 1000;
    if (u < contohGerak.r.usai + 4) { lukis(ctx, d, k * dpr, { foto, putar: { t: u, r: contohGerak.r } }); bingkaiPilihan(); kotor(); return; }
    contohGerak = null;
  }
  const dt = Math.min(32, t - waktu || 16) / 16; waktu = t; let hidup = false;
  for (const [id, g] of gerak) {
    if (g.masuk !== undefined) {
      if (t < g.masuk) { hidup = true; continue; }
      g.dy += (0 - g.dy) * 0.2 * dt; g.k += (1 - g.k) * 0.22 * dt; g.dx += (0 - g.dx) * 0.2 * dt;
      g.v += (-g.miring * 0.16 - g.v * 0.28) * dt; g.miring += g.v * dt;
      if (Math.abs(g.dy) < 0.4 && Math.abs(g.miring) < 0.002 && Math.abs(1 - g.k) < 0.003) gerak.delete(id); else hidup = true;
      continue;
    }
    g.angkat += (g.tuju - g.angkat) * 0.24 * dt; g.v += (-g.miring * 0.14 - g.v * 0.24) * dt; g.miring += g.v * dt;
    if (!g.tuju && g.angkat < 0.01 && Math.abs(g.miring) < 0.002 && Math.abs(g.v) < 0.002) gerak.delete(id); else if (!g.tuju || Math.abs(g.v) > 0.0004 || g.angkat < 0.99) hidup = true;
  }
  lukis(ctx, d, k * dpr, { foto, sembunyi: mengetik ?? undefined, gerak, kasar }); bingkaiPilihan();
  if (hidup) kotor();
}
function ukurKanvas() {
  const r = area.getBoundingClientRect(), H = tinggi(d); if (!r.width) return;
  k = Math.min((r.width - 28) / W, (r.height - 28) / H); dpr = Math.min(devicePixelRatio || 1, 2.5, 1 / k);
  cv.width = Math.round(W * k * dpr); cv.height = Math.round(H * k * dpr);
  panggung.style.width = cv.style.width = W * k + 'px'; panggung.style.height = cv.style.height = H * k + 'px'; kotor();
}
function bingkaiPilihan() {
  const l = lapis(pilih); pilihan.hidden = !l || !!mengetik;
  const gx = $('#pandu-x'), gy = $('#pandu-y'); gx.hidden = pandu.x === undefined; gy.hidden = pandu.y === undefined;
  if (pandu.x !== undefined) gx.style.left = pandu.x * k + 'px'; if (pandu.y !== undefined) gy.style.top = pandu.y * k + 'px';
  if (!l || mengetik) return;
  const [w, h] = kotak(d, l), g = gerak.get(l.id), s = l.s * k, dy = geserKotak(l);
  const r = l.r + (g?.miring ?? 0);
  pilihan.style.width = w * s + 16 + 'px'; pilihan.style.height = h * s + 16 + 'px';
  pilihan.style.transform = `translate(${(l.x - Math.sin(r) * dy * l.s) * k}px,${(l.y + Math.cos(r) * dy * l.s) * k}px) translate(-50%,-50%) rotate(${r}rad)`;
  pilihan.classList.toggle('potong', isiSaja(l));
}

// ---------- mengubah lapisan (anaknya ikut) ----------
function ubah(l: Layer, dx: number, dy: number, dr = 0, ds = 1) {
  if (l.bingkai === 'penuh') return;
  const cx = l.x, cy = l.y; l.x += dx; l.y += dy; l.r += dr; l.s *= ds;
  for (const a of d.layers) if (a.on === l.id) {
    const u = a.x - cx, v = a.y - cy, c = Math.cos(dr) * ds, s = Math.sin(dr) * ds;
    a.x = l.x + u * c - v * s; a.y = l.y + u * s + v * c; a.r += dr; a.s *= ds;
  }
}
const keluarga = (l: Layer) => [l, ...d.layers.filter((a) => a.on === l.id)];
const angkat = (l: Layer, tuju: number) => keluarga(l).forEach((a) => { const g = gerak.get(a.id); if (g && g.masuk === undefined) g.tuju = tuju; else gerak.set(a.id, { angkat: 0, miring: 0, dx: 0, dy: 0, k: 1, v: 0, tuju }); });

function kena(x: number, y: number) {
  for (let i = d.layers.length - 1; i >= 0; i--) {
    const l = d.layers[i], a = x - l.x, b = y - l.y, c = Math.cos(-l.r), s = Math.sin(-l.r), u = (a * c - b * s) / l.s, v = (a * s + b * c) / l.s - geserKotak(l), [w, h] = kotak(d, l), m = l.k === 's' ? 12 : 4;
    if (Math.abs(u) < w / 2 + m && Math.abs(v) < h / 2 + m) { if (l.bingkai === 'bulat' && Math.hypot(u, v) > w / 2) continue; return l; }
  }
}
function setPilih(id: string | null) { if (memotong && memotong !== id) memotong = null; pilih = id; isiAlat(); kotor(); }

// ---------- sentuhan ----------
const jari = new Map<number, { x: number; y: number }>();
let tarik: { l: Layer; ox: number; oy: number; sx: number; sy: number; jalan: boolean; lx: number } | null = null;
let cubit: { d: number; a: number } | null = null, ketuk = { t: 0, id: '' };
const titik = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; };
cv.addEventListener('pointerdown', (e) => {
  contohGerak = null; selesaiKetik(); const p = titik(e); jari.set(e.pointerId, p); cv.setPointerCapture(e.pointerId);
  if (jari.size === 2 && lapis(pilih)) { const [a, b] = [...jari.values()]; cubit = { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) }; if (tarik) tarik.jalan = true; return; }
  if (jari.size > 1) return;
  const l = kena(p.x, p.y);
  if (!l) { setPilih(null); return; }
  if (pilih !== l.id) setPilih(l.id);
  tarik = { l, ox: l.x - p.x, oy: l.y - p.y, sx: e.clientX, sy: e.clientY, jalan: false, lx: p.x };
});
cv.addEventListener('pointermove', (e) => {
  if (!jari.has(e.pointerId)) { if (e.pointerType === 'mouse') { const p = titik(e); cv.style.cursor = kena(p.x, p.y) ? 'grab' : 'default'; } return; }
  const p = titik(e), lama = jari.get(e.pointerId)!; jari.set(e.pointerId, p); const l = lapis(pilih);
  if (cubit && l && jari.size === 2) {
    const [a, b] = [...jari.values()], D = Math.hypot(a.x - b.x, a.y - b.y), A = Math.atan2(b.y - a.y, b.x - a.x);
    if (isiSaja(l)) { const q = d.potong[l.slot!]; q.z = jepit((q.z * D) / cubit.d, 1, 5); kasar = l.id; }
    else { let ds = D / cubit.d; ds = jepit(l.s * ds, 0.25, 4) / l.s; ubah(l, (p.x - lama.x) / 2, (p.y - lama.y) / 2, A - cubit.a, ds); }
    cubit = { d: D, a: A }; kotor(); return;
  }
  if (!tarik) return;
  if (!tarik.jalan) { if (Math.hypot(e.clientX - tarik.sx, e.clientY - tarik.sy) < 5) return; tarik.jalan = true; cv.style.cursor = 'grabbing'; if (!isiSaja(tarik.l)) angkat(tarik.l, 1); }
  const T = tarik.l;
  if (isiSaja(T)) {
    if (!foto[T.slot!]) return;
    const f = foto[T.slot!]!, q = d.potong[T.slot!], s = Math.max(T.w! / f.width, T.h! / f.height) * q.z * T.s, c = Math.cos(-T.r), sn = Math.sin(-T.r), a = p.x - lama.x, b = p.y - lama.y;
    const lx = f.width * s - T.w! * T.s, ly = f.height * s - T.h! * T.s;
    if (lx > 1) q.x = jepit(q.x - (a * c - b * sn) / lx, 0, 1); if (ly > 1) q.y = jepit(q.y - (a * sn + b * c) / ly, 0, 1); kasar = T.id; kotor(); return;
  }
  let x = p.x + tarik.ox, y = p.y + tarik.oy; const H = tinggi(d), dekat = 11 / Math.max(k, 0.25) * 0.4; pandu = {};
  const anak = new Set(keluarga(T).map((a) => a.id));
  for (const X of [W / 2, ...d.layers.filter((a) => !anak.has(a.id) && a.k !== 's').map((a) => a.x)]) if (Math.abs(x - X) < dekat) { x = X; pandu.x = X; break; }
  for (const Y of [H / 2, ...d.layers.filter((a) => !anak.has(a.id) && a.k !== 's').map((a) => a.y)]) if (Math.abs(y - Y) < dekat) { y = Y; pandu.y = Y; break; }
  ubah(T, jepit(x, -60, W + 60) - T.x, jepit(y, -60, H + 60) - T.y);
  if (!tenang.matches) for (const a of keluarga(T)) { const g = gerak.get(a.id); if (g && T.k !== 't') g.v = jepit(g.v + (p.x - tarik.lx) * 0.00035, -0.03, 0.03); }
  tarik.lx = p.x; kotor();
});
const lepas = (e: PointerEvent) => {
  if (!jari.delete(e.pointerId)) return; cv.style.cursor = 'grab';
  if (cubit) { cubit = null; if (tarik) { angkat(tarik.l, 0); tarik = null; } kasar = undefined; rapikanSudut(); catat(); kotor(); jari.clear(); return; }
  if (!tarik) return; const { l, jalan } = tarik; tarik = null; pandu = {}; kasar = undefined;
  if (jalan) { if (gerak.has(l.id)) angkat(l, 0); catat(); kotor(); return; }
  if (e.type === 'pointercancel') return;
  const t = performance.now(); if (ketuk.id === l.id && t - ketuk.t < 380) { ketuk.t = 0; bukaIsi(l); } else ketuk = { t, id: l.id };
};
cv.addEventListener('pointerup', lepas); cv.addEventListener('pointercancel', lepas);
cv.addEventListener('wheel', (e) => { const l = lapis(pilih); if (!l) return; e.preventDefault(); const f = Math.exp(-e.deltaY * 0.0012); if (isiSaja(l)) d.potong[l.slot!].z = jepit(d.potong[l.slot!].z * f, 1, 5); else ubah(l, 0, 0, 0, jepit(l.s * f, 0.25, 4) / l.s); kotor(); tunda(); }, { passive: false });
let tm = 0; const tunda = () => { clearTimeout(tm); tm = window.setTimeout(catat, 350); };
const rapikanSudut = () => { const l = lapis(pilih); if (!l) return; const q = Math.PI / 2, dekat = Math.round(l.r / q) * q; if (Math.abs(l.r - dekat) < 0.05) ubah(l, 0, 0, dekat - l.r); };
function bukaIsi(l: Layer) {
  if (l.k === 't') mulaiKetik(l);
  else if (l.k === 'f') { slotTuju = l.slot!; if (foto[l.slot!]) { memotong = l.id; isiAlat(); kabar('Geser foto di dalam bingkai. Cubit atau gulir untuk memperbesar.'); kotor(); } else berkas.click(); }
}

// satu gagang untuk memutar dan mengubah ukuran
const gagang = $('#gagang');
gagang.addEventListener('pointerdown', (e) => {
  const l = lapis(pilih); if (!l) return; e.preventDefault(); gagang.setPointerCapture(e.pointerId);
  const r = cv.getBoundingClientRect(), g = geserKotak(l) * l.s, cx = r.left + (l.x - Math.sin(l.r) * g) * k, cy = r.top + (l.y + Math.cos(l.r) * g) * k;
  const D0 = Math.hypot(e.clientX - cx, e.clientY - cy), A0 = Math.atan2(e.clientY - cy, e.clientX - cx), s0 = l.s, r0 = l.r;
  const jalan = (m: PointerEvent) => {
    const s = jepit((s0 * Math.hypot(m.clientX - cx, m.clientY - cy)) / D0, 0.25, 4); let a = r0 + Math.atan2(m.clientY - cy, m.clientX - cx) - A0;
    const q = Math.PI / 4, n = Math.round(a / q) * q; if (Math.abs(a - n) < 0.045) a = n; ubah(l, 0, 0, a - l.r, s / l.s); kotor();
  };
  const usai = () => { gagang.removeEventListener('pointermove', jalan); catat(); };
  gagang.addEventListener('pointermove', jalan); gagang.addEventListener('pointerup', usai, { once: true }); gagang.addEventListener('pointercancel', usai, { once: true });
});

// ---------- mengetik langsung di kartu ----------
let isiAwal = '';
function mulaiKetik(l: Layer) {
  mengetik = l.id; pilih = l.id; isiAlat(); isiAwal = l.key ? d.f[l.key] : l.text!; ketik.textContent = isiAwal; ketik.hidden = false; gayaKetik(l); kotor();
  ketik.focus(); const s = getSelection()!; s.selectAllChildren(ketik); if (!l.text?.startsWith('Tulis')) s.collapseToEnd();
}
function gayaKetik(l: Layer) {
  const p = PALET[d.pal], [, h] = kotak(d, { ...l, label: false }), t = tataLapis(d, l), H = HURUF[l.font!];
  Object.assign(ketik.style, {
    width: l.w + 'px', height: (l.h ?? h) + 'px', left: l.x * k + 'px', top: l.y * k + 'px', transform: `translate(-50%,-50%) rotate(${l.r}rad) scale(${l.s * k})`,
    font: `${H.berat} ${t.size}px/${l.lh ?? 1.2} ${H.css}`, letterSpacing: (l.spasi ?? 0) + 'em', textTransform: l.kapital ? 'uppercase' : 'none', textAlign: l.align ?? 'center', color: l.label || l.warna !== 'paper' ? p.ink : p.paper, alignContent: l.tengah ? 'center' : 'start',
  });
}
ketik.addEventListener('input', () => { const l = lapis(mengetik); if (!l) return; const v = ketik.innerText.replace(/\n$/, '').slice(0, 400); if (l.key) { d.f[l.key] = v; isiKolom(l.key); } else l.text = v; gayaKetik(l); kotor(); });
ketik.addEventListener('keydown', (e) => { const l = lapis(mengetik); e.stopPropagation(); if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey && l?.key && l.key !== 'pesan')) { e.preventDefault(); selesaiKetik(); cv.focus(); } });
ketik.addEventListener('paste', (e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData?.getData('text/plain') ?? ''); });
ketik.addEventListener('blur', () => selesaiKetik());
function selesaiKetik() {
  if (!mengetik) return; const l = lapis(mengetik); mengetik = null; ketik.hidden = true;
  if (l && !l.key && !l.text?.trim()) { d.layers = d.layers.filter((a) => a !== l); pilih = null; }
  isiAlat(); catat(); kotor();
}

// ---------- bilah alat untuk lapisan terpilih ----------
const IKON: Record<string, string> = {
  hapus: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', ganda: 'M8 8h12v12H8zM16 8V4H4v12h4', depan: 'M12 19V5M6 11l6-6 6 6', ubah: 'M4 20l4-1L19 8l-3-3L5 16z', huruf: 'M5 19L12 5l7 14M8 14h8', foto: 'M4 6h16v13H4zM4 16l5-5 4 4 3-3 4 4', potong: 'M7 3v14h14M3 7h14v14', beres: 'M5 12l5 5 9-10',
};
function isiAlat() {
  const l = lapis(pilih); alat.hidden = !l || !!mengetik; if (!l) return; const t: [string, string][] = [];
  if (memotong === l.id) t.push(['beres', 'Selesai mengatur']);
  else {
    if (l.k === 't') t.push(['ubah', 'Ubah tulisan'], ['huruf', 'Ganti huruf'], ['warna', 'Ganti warna']);
    if (l.k === 'f') { t.push(['foto', foto[l.slot!] ? 'Ganti foto' : 'Pasang foto']); if (foto[l.slot!] && l.bingkai !== 'penuh') t.push(['potong', 'Atur potongan']); }
    if (milikUser(l)) t.push(['ganda', 'Gandakan']); if (l.bingkai !== 'penuh') { if (l.k !== 't' || milikUser(l)) t.push(['depan', 'Bawa ke depan']); t.push(['hapus', 'Hapus']); }
  }
  alat.replaceChildren(...t.map(([a, n], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.a = a; b.title = n; b.setAttribute('aria-label', n);
    if (a === 'warna') { const s = document.createElement('span'); s.className = 'tinta'; s.style.background = `linear-gradient(135deg,${PALET[d.pal].ink} 50%,${PALET[d.pal].spot} 50%)`; b.append(s); }
    else { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), q = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); q.setAttribute('d', IKON[a]); s.append(q); b.append(s); }
    if (i === 0) b.append(n); return b;
  }));
}
alat.addEventListener('click', (e) => {
  const a = (e.target as Element).closest('button')?.dataset.a, l = lapis(pilih); if (!a || !l) return;
  if (a === 'hapus') return hapus();
  if (a === 'ubah') return mulaiKetik(l);
  if (a === 'foto') { slotTuju = l.slot!; berkas.click(); return; }
  if (a === 'potong') return bukaIsi(l);
  if (a === 'beres') { memotong = null; isiAlat(); kotor(); return; }
  if (a === 'huruf') { const h = (Object.keys(HURUF) as Huruf[]).filter((x) => x !== 'ruqaa') as Huruf[]; l.font = h[(h.indexOf(l.font!) + 1) % h.length]; kabar('Huruf: ' + HURUF[l.font].nama); siapkan(d).then(() => { lupakan(); kotor(); }); }
  if (a === 'warna') l.warna = l.warna === 'ink' ? 'spot' : l.warna === 'spot' && !l.label ? 'paper' : 'ink';
  if (a === 'ganda') { const b = { ...l, id: idBaru(), x: l.x + 46, y: l.y + 46 }; d.layers.push(b); pilih = b.id; }
  if (a === 'depan') { const f = keluarga(l); d.layers = [...d.layers.filter((x) => !f.includes(x)), ...f]; }
  isiAlat(); catat(); kotor();
});
function hapus() { const l = lapis(pilih); if (!l || l.bingkai === 'penuh') return; const f = keluarga(l); d.layers = d.layers.filter((a) => !f.includes(a)); setPilih(null); catat(); kabar('Dihapus. Tekan Urungkan untuk mengembalikan.'); }

// ---------- menyusun ----------
/** Ganti tema tanpa membuang stiker, tulisan tambahan, foto, atau isi kartu. */
function susun(animasi = true) {
  const punya = d.layers.filter(milikUser); d.layers = [...TEMA[d.tpl].layers(d), ...punya]; pilih = null; memotong = null; if (animasi) jatuh(d.layers); segarkan();
}
function jatuh(ls: Layer[]) {
  if (tenang.matches) return; const t = performance.now(); let n = 0;
  for (const l of ls) if (l.k === 's' || l.bingkai === 'polaroid') { const g = { angkat: 0, miring: (Math.random() - 0.5) * 0.5, dx: 0, dy: -110, k: 1.25, v: 0, tuju: 0, masuk: t + n++ * 55 }; gerak.set(l.id, g); d.layers.filter((a) => a.on === l.id).forEach((a) => gerak.set(a.id, { ...g })); }
}
let muat = 0;
async function segarkan() {
  contohGerak = null;
  ukurKanvas(); tandai(); (Object.keys(d.f) as Kunci[]).forEach(isiKolom); isiAlat(); const n = ++muat; await siapkan(d); if (n === muat) { lupakan(); kotor(); contohTema(); }
}
const tandai = () => {
  const set = (s: string, v: string) => $$(s).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  set('[data-tema]', d.tpl); set('[data-pal]', d.pal); set('[data-rasio]', d.rasio); set('[data-olah]', d.olah); set('[data-momen]', d.momen); set('[data-anim]', d.anim); set('[data-suara]', d.suara);
  const p = PALET[d.pal], st = document.documentElement.style; st.setProperty('--k-ink', p.ink); st.setProperty('--k-spot', p.spot); st.setProperty('--k-paper', p.paper);
  $$('[data-tiket]').forEach((e) => (e.hidden = d.tpl !== 'tiket'));
  $$('[data-saat]').forEach((e) => (e.hidden = !!e.dataset.saat && e.dataset.saat !== d.momen));
};
let ct = 0;
function contohTema() {
  clearTimeout(ct); ct = window.setTimeout(async () => {
    const giliran = ct;
    for (const c of $$('canvas[data-contoh]') as HTMLCanvasElement[]) {
      const t = c.dataset.contoh!, e: Doc = { ...d, tpl: t, rasio: '45', olah: olahDipilih ? d.olah : TEMA[t].olah, pal: palDipilih ? d.pal : TEMA[t].pal, layers: [] }; e.layers = TEMA[t].layers(e); await siapkan(e); await new Promise((ok) => setTimeout(ok, 30)); if (giliran !== ct) return; c.width = 216; c.height = 270; lukis(c.getContext('2d')!, e, 0.2, { foto });
    }
    contohStiker(); lupakan(); kotor();
  }, 220);
}
let palStiker = '';
function contohStiker() {
  if (palStiker === d.pal) return; palStiker = d.pal;
  for (const c of $$('canvas[data-stiker]') as HTMLCanvasElement[]) {
    const s = STIKER[c.dataset.stiker!], w = s.w ?? 200, h = s.h ?? 200, x = c.getContext('2d')!, q = Math.min(150 / w, 132 / h); c.width = 168; c.height = 144; x.translate(84, 72); x.scale(q, q); s.g(x, PALET[d.pal]);
  }
}
const kolom = (key: string) => $<HTMLInputElement>(`[data-isi="${key}"]`);
const isiKolom = (key: Kunci) => { const e = kolom(key); if (e && document.activeElement !== e) e.value = d.f[key]; };

function gantiMomen(m: Momen) {
  if (m === d.momen) return; const a = ISI[d.momen], b = ISI[m]; const kut = KUTIPAN[d.momen];
  for (const key of Object.keys(a) as Kunci[]) if (d.f[key] === a[key] || (key === 'pesan' && kut.includes(d.f.pesan))) d.f[key] = b[key];
  if (d.suara === SUARA_AWAL[d.momen] || (d.suara && SUARA[d.suara].momen !== m)) d.suara = SUARA_AWAL[m]; hentikan();
  d.momen = m; d.layers = d.layers.filter((l) => !(l.stiker && STIKER[l.stiker].momen && STIKER[l.stiker].momen !== m)); segarkan(); catat();
}
function tambahStiker(id: string) {
  const l: Layer = { id: idBaru(), k: 's', stiker: id, x: 540 + (Math.random() - 0.5) * 300, y: tinggi(d) / 2 + (Math.random() - 0.5) * 300, r: (Math.random() - 0.5) * 0.35, s: 1.25 };
  d.layers.push(l); jatuh([l]); setPilih(l.id); catat(); siapkan(d).then(() => kotor());
}
/** Tempat stiker acak yang tidak menutupi tulisan: [x, y sebagai pecahan tinggi]. */
const SUDUT: Record<string, [number, number][]> = {
  tiket: [[950, 0.3], [130, 0.3], [70, 0.965]], koran: [[640, 0.39], [105, 0.4], [635, 0.7]], polaroid: [[105, 0.56], [980, 0.55], [1000, 0.73]],
  riso: [[955, 0.075], [115, 0.085], [520, 0.945]], struk: [[105, 0.2], [975, 0.36], [105, 0.7], [975, 0.86]],
};
function acakDesain() {
  const satu = <X,>(a: X[], bukan?: X) => { const b = a.filter((v) => v !== bukan); return b[(Math.random() * b.length) | 0]; };
  d.tpl = satu(Object.keys(TEMA), d.tpl); d.pal = TEMA[d.tpl].gol && Math.random() < 0.6 ? TEMA[d.tpl].pal : satu(Object.keys(PALET), d.pal); golongan(TEMA[d.tpl].gol ?? 'lawas'); d.olah = TEMA[d.tpl].olah; olahDipilih = false;
  const m = d.f.pesan; if (m === ISI[d.momen].pesan || KUTIPAN[d.momen].includes(m)) d.f.pesan = kutipanAcak(d.momen);
  // stiker acak lama diganti, stiker yang dipasang sendiri dibiarkan
  d.layers = d.layers.filter((l) => !l.id.startsWith('_acak')); const H = tinggi(d);
  const sudut = [...(SUDUT[d.tpl] ?? [])].sort(() => Math.random() - 0.5), isi = ['ketupat', 'sabit', 'lentera', 'nastar', 'kaleng', 'kurma', 'bintang', 'prangko', 'capmaaf', 'lunas', 'amplop'].sort(() => Math.random() - 0.5);
  for (let i = 0; i < (TEMA[d.tpl].gol ? 0 : 2); i++) d.layers.push({ id: '_acak' + idBaru(), k: 's', stiker: isi[i], x: sudut[i][0], y: sudut[i][1] * H, r: (Math.random() - 0.5) * 0.6, s: 1 + Math.random() * 0.3 });
  susun(); catat();
}

// ---------- tombol ----------
const klik = (s: string, f: (v: string, e: HTMLElement) => void) => $$(s).forEach((b) => b.addEventListener('click', () => f(b.dataset.v ?? '', b)));
klik('[data-tema]', (v) => { if (v === d.tpl) return; if (TEMA[v].gol !== TEMA[d.tpl].gol) olahDipilih = false; d.tpl = v; if (!olahDipilih) d.olah = TEMA[v].olah; if (!palDipilih) d.pal = TEMA[v].pal; susun(); catat(); });
klik('[data-pal]', (v) => { d.pal = v; palDipilih = true; segarkan(); catat(); });
klik('[data-rasio]', (v) => { if (v === d.rasio) return; const lama = tinggi(d); d.rasio = v as Doc['rasio']; const q = tinggi(d) / lama; d.layers.filter(milikUser).forEach((l) => (l.y *= q)); susun(false); catat(); });
klik('[data-olah]', (v) => { d.olah = v as Olah; olahDipilih = true; segarkan(); catat(); });
klik('[data-anim]', (v) => { d.anim = v as Jenis; tandai(); catat(); cobaGerak(); });
$('#coba-gerak').addEventListener('click', () => { cobaGerak(); bunyikan(d.suara); });
// ketuk suara yang sama sekali lagi untuk menghentikannya
klik('[data-suara]', (v) => { const sama = v === d.suara && berbunyi(); d.suara = v; tandai(); catat(); hentikan(); if (v && !sama) bunyikan(v); });
klik('[data-momen]', (v) => gantiMomen(v as Momen));
klik('[data-tambah]', tambahStiker);
klik('[data-kutip]', (_, e) => { d.f.pesan = e.textContent!.trim(); isiKolom('pesan'); kotor(); catat(); });
const golongan = (v: string) => { $$('[data-gol]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v))); $$('[data-kel]').forEach((b) => (b.hidden = b.dataset.kel !== v)); };
klik('[data-gol]', (v) => { golongan(v); $('.temas').scrollTo(0, 0); });
klik('[data-tab]', (v) => { $$('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === v))); $$('[data-laci]').forEach((b) => (b.hidden = b.dataset.laci !== v)); });
$('#acak').addEventListener('click', acakDesain); $('#urung').addEventListener('click', () => lompat(-1)); $('#ulang').addEventListener('click', () => lompat(1));
$('#awal').addEventListener('click', () => { d = dokBaru(d.momen); foto = [null, null, null]; olahDipilih = palDipilih = false; golongan('modern'); susun(); catat(); kabar('Kartu kembali ke awal. Urungkan mengembalikan susunan, tetapi foto perlu dipasang lagi.'); });
$('#tambah-teks').addEventListener('click', () => {
  const l: Layer = { id: idBaru(), k: 't', text: 'Tulis di sini', x: 540, y: tinggi(d) * 0.4, r: -0.03, s: 1, w: 460, font: 'beanie', size: 70, lh: 1, align: 'center', tengah: true, warna: 'ink', label: true };
  d.layers.push(l); siapkan(d); mulaiKetik(l);
});
$$('[data-isi]').forEach((e) => { const i = e as HTMLInputElement; i.addEventListener('input', () => { d.f[i.dataset.isi as Kunci] = i.value; kotor(); }); i.addEventListener('change', catat); });
$$('[data-slot]').forEach((b) => b.addEventListener('click', () => { slotTuju = +b.dataset.slot!; berkas.click(); }));

async function pasang(f: File, slot: number) {
  if (!f.type.startsWith('image/') && !/\.(jpe?g|png|webp|heic)$/i.test(f.name)) return kabar('Berkas itu bukan foto. Pilih JPG, PNG, atau WebP.');
  try {
    foto[slot] = await muatFoto(f); d.potong[slot] = { x: 0.5, y: 0.5, z: 1 };
    const l = d.layers.find((a) => a.k === 'f' && a.slot === slot); if (!l && slot) kabar('Foto tersimpan untuk tema Tiga adegan dan Meja tamu.');
    contohSlot(); setPilih(l?.id ?? null); catat(); contohTema();
  } catch { kabar('Foto ini tidak terbaca browser. Coba simpan ulang sebagai JPG.'); }
}
const contohSlot = () => $$('[data-slot]').forEach((b) => { const f = foto[+b.dataset.slot!], c = b.querySelector('canvas')!; b.classList.toggle('ada', !!f); if (f) { c.width = c.height = 120; const s = Math.max(120 / f.width, 120 / f.height); c.getContext('2d')!.drawImage(f, (120 - f.width * s) / 2, (120 - f.height * s) / 2, f.width * s, f.height * s); } });
berkas.addEventListener('change', async () => { const fs = [...(berkas.files ?? [])].slice(0, 3); berkas.value = ''; for (let i = 0; i < fs.length; i++) await pasang(fs[i], (slotTuju + i) % 3); });
area.addEventListener('dragover', (e) => e.preventDefault());
area.addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer?.files[0]; if (!f) return; const r = cv.getBoundingClientRect(), l = d.layers.filter((a) => a.k === 'f').reverse().find((a) => Math.hypot(a.x - (e.clientX - r.left) / k, a.y - (e.clientY - r.top) / k) < a.w! / 2); pasang(f, l?.slot ?? 0); });
area.addEventListener('pointerdown', (e) => { if (e.target === area) { selesaiKetik(); setPilih(null); } });

addEventListener('keydown', (e) => {
  if (document.body.dataset.mode !== 'studio' || (e.target as Element).closest('input,textarea,dialog,[contenteditable]')) return; const ctrl = e.ctrlKey || e.metaKey, key = e.key.toLowerCase();
  if (ctrl && key === 'z') { e.preventDefault(); return lompat(e.shiftKey ? 1 : -1); } if (ctrl && key === 'y') { e.preventDefault(); return lompat(1); }
  if (document.activeElement === cv && e.key === 'Tab' && d.layers.length) { const i = d.layers.findIndex((l) => l.id === pilih) + (e.shiftKey ? -1 : 1); if (i >= 0 && i < d.layers.length) { e.preventDefault(); setPilih(d.layers[i].id); } return; }
  const l = lapis(pilih); if (!l) return; const n = e.shiftKey ? 30 : 6, g = ({ arrowleft: [-n, 0], arrowright: [n, 0], arrowup: [0, -n], arrowdown: [0, n] } as Record<string, number[]>)[key];
  if (g) ubah(l, g[0], g[1]); else if (key === '[' || key === ']') ubah(l, 0, 0, key === '[' ? -0.05 : 0.05); else if (key === '+' || key === '=' || key === '-') ubah(l, 0, 0, 0, key === '-' ? 0.94 : 1.06);
  else if (key === 'delete' || key === 'backspace') { e.preventDefault(); return hapus(); } else if (key === 'enter' && document.activeElement === cv) { e.preventDefault(); return bukaIsi(l); } else if (key === 'escape') return setPilih(null); else return;
  e.preventDefault(); kotor(); tunda();
});

let tk = 0;
export function kabar(t: string) { const e = $('#kabar'); e.textContent = t; e.classList.add('tampak'); clearTimeout(tk); tk = window.setTimeout(() => e.classList.remove('tampak'), 3200); }

// ---------- unduh dan bagikan ----------
const namaBerkas = (j = 'png') => `kartu-${d.momen}-${TAHUN}h.${j}`;
const simpanBerkas = (p: Blob, nama: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(p); a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
const dUnduh = $<HTMLDialogElement>('#unduhan'), tVideo = $<HTMLButtonElement>('#unduh-video'), batang = $<HTMLProgressElement>('#maju'), ketVideo = $('#ket-video');
let batalVideo: AbortController | null = null, videoJadi: { isi: string; berkas: File } | null = null;
const isiKini = () => JSON.stringify(d) + foto.map((f) => (f ? nomorFoto(f) : 0)).join();
const nomor = new WeakMap<object, number>(); let nf = 0; const nomorFoto = (f: object) => { if (!nomor.has(f)) nomor.set(f, ++nf); return nomor.get(f)!; };
/** Tiga keadaan: belum dibuat, sedang dibuat, sudah jadi. */
function tampilVideo(k: 'awal' | 'jalan' | 'jadi') {
  tVideo.hidden = k !== 'awal'; $('#jalan-video').hidden = k !== 'jalan'; $('#hasil-video').hidden = k !== 'jadi';
  if (k === 'jadi') $('#bagi-video').hidden = !(navigator.canShare?.({ files: [videoJadi!.berkas] }));
}
async function bukaUnduh() {
  hentikan(); selesaiKetik(); setPilih(null); if (videoJadi?.isi !== isiKini()) videoJadi = null; tampilVideo(videoJadi ? 'jadi' : 'awal'); dUnduh.showModal();
  if (videoJadi) return; tVideo.disabled = true; const bisa = await (await import('./video')).bisaVideo(d).catch(() => false); tVideo.disabled = !bisa;
  ketVideo.textContent = bisa ? `MP4 dengan gerakan${d.suara ? ' dan suara' : ', tanpa suara'}. Cocok untuk status WhatsApp.` : 'Browser ini belum bisa membuat video. Coba Chrome atau Safari versi terbaru.';
}
$('#unduh').addEventListener('click', bukaUnduh);
$('#unduh-png').addEventListener('click', async () => {
  const b = $<HTMLButtonElement>('#unduh-png'); b.disabled = true;
  try { simpanBerkas(await jadiPNG(d, foto), namaBerkas()); dUnduh.close(); kabar('PNG diunduh.'); }
  catch { kabar('PNG gagal dibuat. Tutup beberapa tab lain, lalu coba lagi.'); } finally { b.disabled = false; }
});
tVideo.addEventListener('click', async () => {
  const isi = isiKini(), a = (batalVideo = new AbortController()); batang.value = 0; tampilVideo('jalan');
  const jaga = await navigator.wakeLock?.request('screen').catch(() => null);
  try {
    const p = await (await import('./video')).jadiVideo(d, foto, (u) => { batang.value = u; $('#persen').textContent = Math.round(u * 100) + '%'; }, a.signal);
    videoJadi = { isi, berkas: new File([p], namaBerkas('mp4'), { type: 'video/mp4' }) }; ketVideo.textContent = `Video siap, ${(p.size / 1048576).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB.`; tampilVideo('jadi');
  } catch (e) { tampilVideo('awal'); if (!a.signal.aborted) { console.error(e); ketVideo.textContent = 'Video gagal dibuat. Tutup aplikasi lain, lalu coba lagi.'; } } finally { jaga?.release(); batalVideo = null; }
});
$('#batal-video').addEventListener('click', () => batalVideo?.abort()); dUnduh.addEventListener('close', () => batalVideo?.abort());
$('#simpan-video').addEventListener('click', () => { if (videoJadi) simpanBerkas(videoJadi.berkas, videoJadi.berkas.name); });
$('#bagi-video').addEventListener('click', () => { if (videoJadi) navigator.share({ files: [videoJadi.berkas] }).catch(() => {}); });
$('#tutup-unduh').addEventListener('click', () => dUnduh.close());
const dialog = $<HTMLDialogElement>('#kirim'), rahasia = $<HTMLTextAreaElement>('#rahasia'), ikutFoto = $<HTMLInputElement>('#ikut-foto'), bagiPNG = $('#bagi-png'), buat = $<HTMLButtonElement>('#buat'), hasil = $('#hasil'), kotakTautan = $<HTMLInputElement>('#tautan'); let berkasPNG: File | null = null, tautanJadi = { isi: '', url: '' };
const tautanPanjang = () => location.origin.replace('null', '') + (location.protocol === 'file:' ? location.href.split('#')[0] : '/kartu-ucapan/') + kemas(d, foto, rahasia.value, ikutFoto.checked);
const cap = () => JSON.stringify([d, rahasia.value, ikutFoto.checked, foto.map((f) => !!f)]);
const tampilTautan = (ada: boolean, ket = '') => { hasil.hidden = !ada; buat.hidden = ada; if (ket) $('#panjang').textContent = ket; };
const KET = `Kartu beserta fotonya disimpan ${UMUR_HARI} hari di server kami, lalu terhapus sendiri. Siapa pun yang memegang tautannya bisa membukanya.`;
const periksa = () => { const sama = tautanJadi.isi === cap(); tampilTautan(sama, sama ? '' : KET); };
$('#buka-kirim').addEventListener('click', async () => {
  hentikan(); selesaiKetik(); setPilih(null); $('#baris-foto').hidden = !d.layers.some((l) => l.k === 'f' && foto[l.slot!]); periksa(); dialog.showModal();
  berkasPNG = null; bagiPNG.hidden = true;
  if (navigator.canShare) { const f = new File([await jadiPNG(d, foto)], namaBerkas(), { type: 'image/png' }); if (navigator.canShare({ files: [f] })) { berkasPNG = f; bagiPNG.hidden = false; } }
});
rahasia.addEventListener('input', periksa); ikutFoto.addEventListener('change', periksa);
buat.addEventListener('click', async () => {
  const isi = cap(); buat.disabled = true; buat.textContent = 'Membuat tautan…'; let url = '', ket = KET;
  try { url = await simpanKartu(d, foto, rahasia.value, ikutFoto.checked); }
  catch { url = tautanPanjang(); ket = 'Tautan pendek sedang tidak tersedia, jadi ini tautan panjang dan fotonya dikecilkan. Coba lagi nanti, atau kirim gambarnya.'; }
  buat.disabled = false; buat.textContent = 'Buat tautan'; if (isi !== cap()) return periksa();
  tautanJadi = { isi, url }; kotakTautan.value = url.replace(/^https?:\/\//, ''); $<HTMLAnchorElement>('#lewat-wa').href = 'https://wa.me/?text=' + encodeURIComponent(`Ada kartu untuk ${d.f.untuk}, dari ${d.f.dari}:\n${url}`); tampilTautan(true, ket); $('#salin').focus();
});
bagiPNG.addEventListener('click', () => { if (berkasPNG) navigator.share({ files: [berkasPNG] }).catch(() => {}); });
$('#salin').addEventListener('click', async () => {
  const u = tautanJadi.url; try { await navigator.clipboard.writeText(u); } catch { const t = document.createElement('textarea'); t.value = u; dialog.append(t); t.select(); document.execCommand('copy'); t.remove(); }
  const b = $('#salin'); b.textContent = 'Tautan tersalin'; setTimeout(() => (b.textContent = 'Salin tautan'), 2200);
});
kotakTautan.addEventListener('focus', () => kotakTautan.select());
$('#coba').addEventListener('click', async () => {
  const q = (await buka(kemas(d, foto, rahasia.value, false)))!; if (ikutFoto.checked) { q.foto = foto; q.d.potong = JSON.parse(JSON.stringify(d.potong)); } dialog.close();
  (await import('./penerima')).putar(q, () => { document.body.dataset.mode = 'studio'; ukurKanvas(); });
});
$('#ke-unduh').addEventListener('click', () => { dialog.close(); bukaUnduh(); });
$('#tutup-kirim').addEventListener('click', () => dialog.close()); dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

// ---------- mulai ----------
export function mulai(balas?: { dari: string; untuk: string; momen: Momen } | null) {
  document.body.dataset.mode = 'studio';
  if (balas) { d = dokBaru(balas.momen); d.f.dari = balas.dari; d.f.untuk = balas.untuk; }
  else try { const s = JSON.parse(localStorage.getItem(SIMPAN) ?? ''); if (TEMA[s.tpl] && PALET[s.pal] && s.layers?.length && s.f && s.potong) { d = s; if (d.suara && !SUARA[d.suara]) d.suara = ''; if (!JENIS[d.anim]) d.anim = 'urut'; hurufDipakai(d); } } catch { d = dokBaru(); }
  golongan(TEMA[d.tpl].gol ?? 'lawas'); if (d.layers.length) segarkan(); else susun(); catat();
  new ResizeObserver(ukurKanvas).observe(area);
}
