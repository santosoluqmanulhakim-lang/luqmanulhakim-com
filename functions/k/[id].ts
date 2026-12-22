// GET /k/:id — halaman kartu yang sama, dengan judul pratinjau WhatsApp yang menyebut nama penerima.
interface Env { KARTU?: KVNamespace; ASSETS: Fetcher }

export const onRequestGet: PagesFunction<Env> = async ({ params, env, request }) => {
  const id = String(params.id ?? ''), halaman = await env.ASSETS.fetch(new URL('/kartu-ucapan/', request.url));
  let m: { j?: string; u?: string } | null = null;
  if (env.KARTU && /^[a-z0-9]{6,12}$/.test(id)) {
    const r = await env.KARTU.getWithMetadata<{ j?: string; u?: string }>(id, 'stream');
    m = r.value ? r.metadata ?? {} : null; await r.value?.cancel();
  }
  const judul = m ? `Kartu untuk ${m.u || 'Anda'}` : 'Kartu ucapan', ket = m?.j ? `Dari ${m.j}. Ketuk untuk membuka.` : 'Ketuk untuk membuka.';
  const pasang = (v: string): HTMLRewriterElementContentHandlers => ({ element: (e) => { e.setAttribute('content', v); } });
  const hasil = new HTMLRewriter()
    .on('title', { element: (e) => { e.setInnerContent(judul); } })
    .on('meta[property="og:title"]', pasang(judul)).on('meta[property="og:description"]', pasang(ket)).on('meta[name="description"]', pasang(ket))
    .on('meta[property="og:url"]', pasang(new URL(`/k/${id}`, request.url).toString()))
    .on('link[rel="canonical"]', { element: (e) => { e.remove(); } })
    .on('head', { element: (e) => { e.append('<meta name="robots" content="noindex">', { html: true }); } })
    .transform(halaman);
  const h = new Headers(hasil.headers); h.set('cache-control', 'no-cache'); h.set('x-robots-tag', 'noindex');
  return new Response(hasil.body, { status: m ? 200 : 404, headers: h });
};
