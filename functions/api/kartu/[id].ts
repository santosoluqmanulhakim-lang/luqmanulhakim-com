// GET /api/kartu/:id — isi kartu apa adanya; browser penerima yang membongkarnya.
interface Env { KARTU?: KVNamespace }

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const id = String(params.id ?? '');
  const isi = env.KARTU && /^[a-z0-9]{6,12}$/.test(id) ? await env.KARTU.get(id, 'stream') : null;
  if (!isi) return new Response('Kartu tidak ditemukan', { status: 404, headers: { 'cache-control': 'no-store' } });
  return new Response(isi, { headers: { 'content-type': 'application/octet-stream', 'x-content-type-options': 'nosniff', 'cache-control': 'private, max-age=3600', 'x-robots-tag': 'noindex' } });
};
