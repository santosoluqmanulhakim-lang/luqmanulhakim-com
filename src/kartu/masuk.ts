// Penerima tautan tidak perlu mengunduh kode editor, dan sebaliknya.
import { ambilKartu, buka } from './tautan';

async function jalan() {
  const id = location.pathname.match(/^\/k\/([a-z0-9]{6,12})\/?$/)?.[1], k = id ? await ambilKartu(id).catch(() => null) : await buka(location.hash);
  const kembali = () => { if (id || location.hash) history.replaceState(null, '', location.protocol === 'file:' ? location.pathname : '/kartu-ucapan/'); };
  if (!k) { kembali(); const e = await import('./editor'); e.mulai(); if (id) e.kabar('Kartu ini sudah tidak tersimpan. Minta pengirim membuat tautan baru.'); return; }
  (await import('./penerima')).putar(k, async (balas) => { kembali(); (await import('./editor')).mulai(balas); });
}
jalan();
addEventListener('hashchange', () => { if (location.hash.startsWith('#k=')) location.reload(); });
