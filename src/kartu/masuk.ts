// Penerima tautan tidak perlu mengunduh kode editor, dan sebaliknya.
import { buka } from './tautan';

async function jalan() {
  const k = await buka(location.hash);
  if (!k) return (await import('./editor')).mulai();
  (await import('./penerima')).putar(k, async (balas) => { history.replaceState(null, '', location.pathname); (await import('./editor')).mulai(balas); });
}
jalan();
addEventListener('hashchange', () => { if (location.hash.startsWith('#k=')) location.reload(); });
