// POST /api/kartu — menyimpan kartu ucapan sementara di KV dan mengembalikan ID pendek.
// Isi: 4 bita panjang kepala, kepala JSON {k, j, u, f: [[slot, bita]]}, lalu foto JPEG berurutan.
interface Env { KARTU?: KVNamespace }

const UMUR_HARI = 60; // samakan dengan UMUR_HARI di src/kartu/config.ts
const MAKS = 2_500_000;
const BATAS_PER_JAM = 40; // per IP; satu IP operator seluler bisa dipakai banyak orang
const HURUF = 'abcdefghjkmnpqrstuvwxyz23456789'; // tanpa i, l, o, 0, 1 supaya tidak tertukar saat diketik

const json = (o: unknown, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });
const idBaru = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => HURUF[b % HURUF.length]).join('');

export const onRequestPost: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  if (!env.KARTU) return json({ error: 'Penyimpanan belum dipasang' }, 503);
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'Asal tidak dikenal' }, 403);
  if (Number(request.headers.get('content-length') ?? 0) > MAKS) return json({ error: 'Terlalu besar' }, 413);

  // Pembatas ringan di cache pusat data terdekat: tidak memakan jatah tulis KV.
  const kunci = new Request(`https://batas.kartu/${encodeURIComponent(request.headers.get('cf-connecting-ip') ?? 'lokal')}/${Math.floor(Date.now() / 3_600_000)}`);
  const cache = (caches as unknown as { default: Cache }).default, n = Number((await (await cache.match(kunci))?.text()) ?? 0);
  if (n >= BATAS_PER_JAM) return json({ error: 'Terlalu sering' }, 429);
  waitUntil(cache.put(kunci, new Response(String(n + 1), { headers: { 'cache-control': 'max-age=3600' } })));

  const isi = await request.arrayBuffer();
  if (isi.byteLength < 8 || isi.byteLength > MAKS) return json({ error: 'Ukuran tidak sah' }, 413);
  let j = '', u = '';
  try {
    const p = new DataView(isi).getUint32(0);
    if (p > 60_000 || 4 + p > isi.byteLength) throw 0;
    const o = JSON.parse(new TextDecoder().decode(new Uint8Array(isi, 4, p)));
    if (typeof o.k !== 'string' || !/^#k=[\w-]+$/.test(o.k) || !Array.isArray(o.f) || o.f.length > 3) throw 0;
    let i = 4 + p;
    for (const [slot, b] of o.f) {
      if (![0, 1, 2].includes(slot) || !Number.isInteger(b) || b < 100) throw 0;
      const t = new Uint8Array(isi, i, 3);
      if (t[0] !== 0xff || t[1] !== 0xd8 || t[2] !== 0xff) throw 0; // hanya JPEG
      i += b;
    }
    if (i !== isi.byteLength) throw 0;
    j = String(o.j ?? '').slice(0, 60); u = String(o.u ?? '').slice(0, 60);
  } catch { return json({ error: 'Isi tidak sah' }, 400); }

  const id = idBaru();
  try { await env.KARTU.put(id, isi, { expirationTtl: UMUR_HARI * 86_400, metadata: { j, u } }); }
  catch { return json({ error: 'Penyimpanan penuh atau jatah harian habis' }, 503); }
  return json({ id });
};
