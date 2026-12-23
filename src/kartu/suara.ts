// Pemutar suara kartu. Hanya satu suara yang berbunyi pada satu waktu, diputar sekali tanpa diulang.
import { SUARA } from './config';

let kini: HTMLAudioElement | null = null, id = '';
const ambil = (s: string) => { if (id !== s || !kini) { kini?.pause(); id = s; kini = new Audio(SUARA[s].berkas); kini.preload = 'auto'; } return kini; };
export const siapkanSuara = (s: string) => { if (SUARA[s]) ambil(s).load(); };
/** Panggil langsung dari ketukan pengguna; browser menolak suara yang berbunyi sendiri. */
export const bunyikan = (s: string) => { if (!SUARA[s]) return Promise.resolve(false); const a = ambil(s); a.muted = false; a.currentTime = 0; return a.play().then(() => true, () => false); };
export const hentikan = () => kini?.pause();
export const senyapkan = (ya: boolean) => { if (kini) kini.muted = ya; };
export const berbunyi = () => !!kini && !kini.paused;
let tertunda = false;
document.addEventListener('visibilitychange', () => { if (document.hidden) { tertunda = berbunyi(); hentikan(); } else if (tertunda) { tertunda = false; kini?.play().catch(() => {}); } });
