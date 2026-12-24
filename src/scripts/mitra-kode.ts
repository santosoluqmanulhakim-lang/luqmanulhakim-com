// Membawa kode mitra (?mitra=ABC-1234) dari halaman mana pun sampai ke formulir pesanan.
// File ini SAMA di lima proyek: luqmancom, luqmanulhakim-web, pesan-buku, tka-luqmancom, dan
// latihan-sd. Ubah semuanya bersamaan.
//
// - Kode disimpan di cookie. Di luqmanulhakim.com cookie berlaku untuk semua subdomain (pesan., tka., latihan.).
// - Di dalam iframe web sekolah cookie biasanya diblokir, jadi kode juga disimpan di sessionStorage.
// - Tautan ke situs penerbit yang lain ditempeli kode saat diklik, karena .net dan .com tidak berbagi cookie.
// - Bila pengunjung membuka tautan beberapa mitra, kode terakhir yang dipakai.
const UMUR_HARI = 90;
const POLA = /^[A-Z]{3}-[A-Z0-9]{4}$/;
const SITUS = /^((www|pesan|tka|latihan)\.)?luqmanulhakim\.(com|net)$/;

const rapikan = (s: string | null | undefined) => {
  const k = String(s || '').trim().toUpperCase();
  return POLA.test(k) ? k : '';
};

export function bacaKodeMitra(): string {
  const url = rapikan(new URLSearchParams(location.search).get('mitra'));
  if (url) return url;
  let kode = '';
  try { kode = rapikan(document.cookie.match(/(?:^|;\s*)mitra=([^;]*)/)?.[1]); } catch { /* cookie diblokir */ }
  if (!kode) try { kode = rapikan(sessionStorage.getItem('mitra')); } catch { /* penyimpanan diblokir */ }
  return kode;
}

function simpan(kode: string) {
  try { sessionStorage.setItem('mitra', kode); } catch { /* penyimpanan diblokir */ }
  const domain = location.hostname.match(/luqmanulhakim\.(com|net)$/);
  try {
    document.cookie = `mitra=${kode}; Max-Age=${UMUR_HARI * 86400}; Path=/; SameSite=Lax`
      + (domain ? `; Domain=${domain[0]}` : '') + (location.protocol === 'https:' ? '; Secure' : '');
  } catch { /* cookie diblokir: tautan di halaman ini tetap ditempeli kode */ }
}

function tempeli(ev: Event) {
  const a = (ev.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
  const kode = a && bacaKodeMitra();
  if (!a || !kode) return;
  let u: URL;
  try { u = new URL(a.href); } catch { return; }
  if (!SITUS.test(u.hostname) || u.hostname === location.hostname || u.searchParams.has('mitra')) return;
  u.searchParams.set('mitra', kode);
  a.href = u.toString();
}

const dariUrl = rapikan(new URLSearchParams(location.search).get('mitra'));
if (dariUrl) simpan(dariUrl);
['click', 'auxclick', 'contextmenu'].forEach((e) => document.addEventListener(e, tempeli, true));
