import type { Momen } from './config';
import { rencana } from './gerak';
import { lukis, siapkan } from './lukis';
import { bunyikan, hentikan, senyapkan, siapkanSuara } from './suara';
import { PALET, tinggi, W } from './model';
import { bintang8 } from './stiker';
import { TEMA } from './tema';
import type { Kiriman } from './tautan';

const $ = <E extends HTMLElement>(s: string) => document.querySelector<E>(s)!;
const tenang = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const main = (el: Element, k: Keyframe[], o: KeyframeAnimationOptions) => el.animate(k, { fill: 'forwards', easing: 'cubic-bezier(.3,.9,.3,1)', ...o, duration: tenang() ? 1 : o.duration, delay: tenang() ? 0 : o.delay }).finished;
let batal = new AbortController();

export async function putar(k: Kiriman, keluar: (balas: { dari: string; untuk: string; momen: Momen } | null) => void) {
  batal.abort(); batal = new AbortController(); const sinyal = { signal: batal.signal };
  const { d, foto } = k, p = PALET[d.pal], ruang = $('#penerima'), kartu = $<HTMLCanvasElement>('#kartu-terima'), amplop = $('#amplop'), aksi = $('#aksi-terima');
  document.body.dataset.mode = 'terima';
  for (const [n, v] of Object.entries({ paper: p.paper, ink: p.ink, spot: p.spot, alas: p.alas, alas2: p.alas2 })) ruang.style.setProperty('--k-' + n, v);
  const modern = TEMA[d.tpl].gol === 'sinema'; ruang.classList.toggle('modern', modern);
  $('#nama-terima').textContent = $('#nama-layar').textContent = d.f.untuk || 'Anda'; $('#layar').getAnimations().forEach((a) => a.cancel()); $('#buka-amplop').textContent = modern ? 'Buka kartu' : 'Buka amplop';
  for (const e of [kartu, ...amplop.querySelectorAll('*'), aksi, amplop]) e.getAnimations().forEach((a) => a.cancel());
  $('#kaca').hidden = true; aksi.hidden = true; $('#putar-ulang').hidden = true; amplop.classList.remove('terbuka'); $<HTMLButtonElement>('#buka-amplop').disabled = false;

  const tombolSuara = $('#senyap'); let senyap = false; tombolSuara.hidden = !d.suara; siapkanSuara(d.suara); $('#ket-suara').hidden = !d.suara;
  const tandaSuara = () => { tombolSuara.setAttribute('aria-pressed', String(senyap)); tombolSuara.title = senyap ? 'Nyalakan suara' : 'Matikan suara'; tombolSuara.setAttribute('aria-label', tombolSuara.title); };
  tandaSuara(); tombolSuara.addEventListener('click', () => { senyap = !senyap; senyapkan(senyap); tandaSuara(); }, sinyal); sinyal.signal.addEventListener('abort', hentikan);

  const ukur = () => { const a = Math.min(innerWidth - 32, 460), t = innerHeight - 128, H = tinggi(d); return Math.min(a, (t * W) / H); };
  const lebar = ukur(), H = (lebar * tinggi(d)) / W, dpr = Math.min(devicePixelRatio || 1, 2.5);
  kartu.style.width = lebar + 'px'; kartu.style.height = H + 'px'; kartu.width = lebar * dpr; kartu.height = H * dpr;
  await siapkan(d); if (sinyal.signal.aborted) return; if (tenang()) d.anim = 'diam';
  const x = kartu.getContext('2d')!, sk = (lebar * dpr) / W, r = rencana(d, d.anim), gambar = (t: number) => lukis(x, d, sk, { foto, putar: { t, r } });
  gambar(0); let jalan = 0;
  /** Tulisan masuk pada laju penuh; setelah itu hiasan cukup 30 gambar per detik supaya hemat baterai. */
  const mainkan = () => {
    cancelAnimationFrame(jalan); if (d.anim === 'diam') return; let t = 0, lama = 0, sisa = 0;
    const f = (w: number) => {
      if (sinyal.signal.aborted) return; jalan = requestAnimationFrame(f); const dt = lama ? Math.min(60, w - lama) / 1000 : 0; lama = w;
      if (!$('#kaca').hidden) return; t += dt; sisa += dt; if (t > r.usai && sisa < 0.03) return; sisa = 0; gambar(t);
    };
    jalan = requestAnimationFrame(f);
  };
  $('#putar-ulang').addEventListener('click', () => { mainkan(); bunyikan(d.suara); senyapkan(senyap); }, sinyal);
  kartu.setAttribute('aria-label', `Kartu dari ${d.f.dari}: ${d.f.judul}. ${d.f.pesan}`);
  const A = amplop.getBoundingClientRect(), s0 = Math.min((A.width * 0.88) / lebar, (A.height * 0.9) / H);
  kartu.style.transform = `translate(-50%,-50%) scale(${s0})`;

  if (modern) kartu.style.transform = 'translate(-50%,-50%)'; kartu.style.clipPath = modern ? 'inset(50% 0)' : ''; kartu.style.zIndex = '';
  const selesai = () => { mainkan(); $('#putar-ulang').hidden = d.anim === 'diam' && !d.suara; aksi.hidden = false; $('#lihat-pesan').hidden = !k.rahasia; main(aksi, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); (k.rahasia ? $('#lihat-pesan') : $('#balas')).focus({ preventScroll: true }); };
  $('#buka-amplop').addEventListener('click', async () => {
    $<HTMLButtonElement>('#buka-amplop').disabled = true; $('#ket-suara').hidden = true; bunyikan(d.suara); senyapkan(senyap);
    if (modern) {
      await main($('#layar'), [{ opacity: 1 }, { opacity: 0 }], { duration: 450 });
      await main(kartu, [{ clipPath: 'inset(50% 0)', transform: 'translate(-50%,-50%) scale(1.05)' }, { clipPath: 'inset(36% 0)', transform: 'translate(-50%,-50%) scale(1.04)', offset: 0.4 }, { clipPath: 'inset(0)', transform: 'translate(-50%,-50%) scale(1)' }], { duration: 1900, easing: 'cubic-bezier(.6,0,.15,1)' });
      return selesai();
    }
    await main($('#tutup'), [{ transform: 'rotateX(0)' }, { transform: 'rotateX(180deg)' }], { duration: 520, easing: 'cubic-bezier(.5,0,.3,1)' });
    amplop.classList.add('terbuka');
    const naik = -A.height * 0.62;
    await main(kartu, [{ transform: `translate(-50%,-50%) scale(${s0})` }, { transform: `translate(-50%,calc(-50% + ${naik}px)) scale(${s0}) rotate(-2deg)` }], { duration: 560 });
    kartu.style.zIndex = '6';
    for (const e of amplop.querySelectorAll('.kulit')) main(e, [{ translate: '0 0' }, { translate: '0 110vh' }], { duration: 700, easing: 'cubic-bezier(.5,0,.8,.5)' });
    taburan(p.spot, p.paper);
    await main(kartu, [{ transform: `translate(-50%,calc(-50% + ${naik}px)) scale(${s0}) rotate(-2deg)` }, { transform: 'translate(-50%,-50%) scale(1) rotate(0)' }], { duration: 760, delay: 90 });
    selesai();
  }, sinyal);
  $('#lihat-pesan').addEventListener('click', () => kaca(k.rahasia, sinyal), sinyal);
  $('#balas').addEventListener('click', () => { batal.abort(); keluar({ dari: d.f.untuk, untuk: d.f.dari, momen: d.momen }); }, sinyal);
  $('#keluar').addEventListener('click', () => { batal.abort(); keluar(null); }, sinyal);
}

/** Pesan di balik kaca berembun: diusap dengan jari. */
function kaca(pesan: string, sinyal: { signal: AbortSignal }) {
  const wadah = $('#kaca'), c = $<HTMLCanvasElement>('#embun'), isi = $('#isi-rahasia');
  isi.textContent = pesan; wadah.hidden = false; c.hidden = false; c.style.opacity = '1';
  const R = c.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 2); c.width = R.width * q; c.height = R.height * q;
  const x = c.getContext('2d')!; x.scale(q, q);
  x.fillStyle = '#c3d3d6'; x.fillRect(0, 0, R.width, R.height);
  for (let i = 0; i < 26; i++) { const a = Math.random() * R.width, b = Math.random() * R.height, r = 60 + Math.random() * 120, g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(${i & 1 ? '255,255,255' : '142,166,172'},.3)`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }
  for (let i = 0; i < 420; i++) { const a = Math.random() * R.width, b = Math.random() * R.height, r = Math.random() ** 3 * 4 + 0.7; x.fillStyle = 'rgba(92,120,128,.42)'; x.beginPath(); x.arc(a, b + 0.8, r, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.arc(a - r * 0.2, b - r * 0.2, r * 0.6, 0, 7); x.fill(); }
  x.globalCompositeOperation = 'destination-out'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 58;
  // sel kasar cukup untuk menghitung luas usapan tanpa membaca piksel
  const NX = 12, NY = 8, sel = new Set<number>(); let lama: [number, number] | null = null, usai = false;
  const bersih = () => { if (usai) return; usai = true; c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: tenang() ? 1 : 500, fill: 'forwards' }).finished.then(() => { c.hidden = true; c.getAnimations().forEach((a) => a.cancel()); }); $('#usap').hidden = true; };
  $('#usap').hidden = false;
  const usap = (e: PointerEvent) => {
    if (!lama) return; const a = e.clientX - R.left, b = e.clientY - R.top; x.beginPath(); x.moveTo(...lama); x.lineTo(a, b + 0.01); x.stroke();
    const n = Math.ceil(Math.hypot(a - lama[0], b - lama[1]) / 14) || 1;
    for (let i = 0; i <= n; i++) for (const [u, v] of [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]]) { const X = lama[0] + ((a - lama[0]) * i) / n + u, Y = lama[1] + ((b - lama[1]) * i) / n + v; if (X >= 0 && Y >= 0 && X < R.width && Y < R.height) sel.add(((X / R.width) * NX | 0) + ((Y / R.height) * NY | 0) * NX); }
    lama = [a, b]; if (sel.size > NX * NY * 0.62) bersih();
  };
  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); lama = [e.clientX - R.left, e.clientY - R.top]; usap(e); };
  c.onpointermove = usap; c.onpointerup = c.onpointercancel = () => { lama = null; };
  $('#buka-langsung').onclick = bersih; const tutup = () => { wadah.hidden = true; $('#lihat-pesan').focus(); };
  $('#tutup-kaca').onclick = tutup; $('#tutup-kaca').focus({ preventScroll: true });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !wadah.hidden) tutup(); }, sinyal);
}

function taburan(a: string, b: string) {
  if (tenang()) return;
  const c = $<HTMLCanvasElement>('#taburan'), x = c.getContext('2d')!; c.width = innerWidth; c.height = innerHeight;
  const n = Array.from({ length: 46 }, (_, i) => { const t = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 5 + Math.random() * 9; return { x: innerWidth / 2, y: innerHeight * 0.42, a: Math.cos(t) * v, b: Math.sin(t) * v, r: 4 + Math.random() * 8, p: Math.random() * 6, w: [a, b, '#fff'][i % 3] }; });
  const t0 = performance.now();
  requestAnimationFrame(function f(t) {
    const u = (t - t0) / 3000; x.clearRect(0, 0, c.width, c.height); if (u >= 1) return;
    for (const q of n) { q.a *= 0.985; q.b = q.b * 0.985 + 0.11; q.x += q.a; q.y += q.b; q.p += 0.03; x.save(); x.translate(q.x, q.y); x.scale(Math.cos(q.p * 2), 1); x.globalAlpha = Math.min(1, (1 - u) * 2); x.fillStyle = q.w; x.beginPath(); bintang8(x, q.r, q.r * 0.7, q.p); x.fill(); x.restore(); }
    requestAnimationFrame(f);
  });
}
