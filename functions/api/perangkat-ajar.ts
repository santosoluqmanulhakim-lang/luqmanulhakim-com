import { hashIp, json } from '../../lib/tes';

interface Env {
  DB: D1Database;
  IP_SALT?: string;
  PERANGKAT_SCRIPT_URL?: string;
  PERANGKAT_SHARED_SECRET?: string;
}

const BATAS_HARIAN = 8; // percobaan per IP per hari; mencegah menebak nomor invoice
const emailValid = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const teks = (v: unknown, max: number) => (typeof v === 'string' && v.trim().length <= max ? v.trim() : '');

type HasilScript = {
  result?: 'success' | 'error';
  code?: 'granted' | 'already' | 'not_found' | 'unpaid' | 'no_books' | 'partial' | 'bad_request';
  message?: string;
};

export const onRequestPost: PagesFunction<Env> = async (ctx) => {
  try {
    return await tangani(ctx);
  } catch (error) {
    // Selalu balas JSON supaya form bisa menampilkan penyebabnya.
    const pesan = error instanceof Error ? error.message : String(error);
    console.error('perangkat-ajar:', pesan);
    return json({ error: 'Terjadi kesalahan di server perangkat ajar.', kode: pesan.slice(0, 160) }, 500);
  }
};

const tangani: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.PERANGKAT_SCRIPT_URL || !env.PERANGKAT_SHARED_SECRET) {
    return json({ error: 'Layanan akses perangkat ajar belum dikonfigurasi.' }, 503);
  }
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return json({ error: 'Format permintaan tidak valid.' }, 415);
  }
  if (Number(request.headers.get('content-length') ?? 0) > 4096) {
    return json({ error: 'Ukuran permintaan terlalu besar.' }, 413);
  }

  let input: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
    input = parsed as Record<string, unknown>;
  } catch {
    return json({ error: 'Data formulir tidak valid.' }, 400);
  }

  // Honeypot: bot mengisi kolom tersembunyi. Balas seolah berhasil.
  if (input.website) return json({ message: 'Permintaan diterima. Silakan periksa email Anda.' });

  const invoice = teks(input.invoice, 40).toUpperCase();
  const email = teks(input.email, 254).toLowerCase();
  if (!invoice || !emailValid(email)) {
    return json({ error: 'Isi nomor invoice dan email pemesan dengan benar.' }, 400);
  }

  const ipHash = await hashIp(request, env.IP_SALT ?? 'perangkat-ajar');
  const hari = Math.floor(Date.now() / 86_400_000);
  const kuota = await env.DB.prepare(
    `INSERT INTO perangkat_ajar_rate_limits (ip_hash, window_start, jumlah)
     VALUES (?, ?, 1)
     ON CONFLICT (ip_hash, window_start) DO UPDATE SET jumlah = jumlah + 1
     WHERE jumlah < ?
     RETURNING jumlah`,
  ).bind(ipHash, hari, BATAS_HARIAN).first<{ jumlah: number }>();
  if (!kuota) {
    return json({ error: 'Batas percobaan hari ini tercapai. Silakan coba lagi besok atau hubungi admin.' }, 429);
  }
  await env.DB.prepare('DELETE FROM perangkat_ajar_rate_limits WHERE window_start < ?').bind(hari - 1).run();

  let hasil: HasilScript;
  try {
    const res = await fetch(env.PERANGKAT_SCRIPT_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ invoice, email, sharedSecret: env.PERANGKAT_SHARED_SECRET }),
    });
    hasil = (await res.json()) as HasilScript;
  } catch (error) {
    console.error('Gagal menghubungi Apps Script perangkat ajar:', error);
    return json({ error: 'Layanan sedang mengalami kendala. Silakan coba lagi beberapa saat.' }, 502);
  }

  switch (hasil.code) {
    case 'granted':
    case 'partial':
      return json({ message: hasil.message ?? 'Akses folder sudah dibagikan. Silakan periksa email Anda (termasuk folder spam).' });
    case 'already':
      return json({ message: hasil.message ?? 'Email ini sudah memiliki akses. Buka Google Drive, bagian "Dibagikan kepada saya".' });
    case 'unpaid':
      return json({ error: 'Belum ada pembayaran yang tercatat untuk invoice ini. Akses dibuka setelah DP atau pelunasan dikonfirmasi admin.' }, 409);
    case 'no_books':
      return json({ error: 'Invoice ini tidak memuat buku yang memiliki perangkat ajar. Hubungi admin bila ada kekeliruan.' }, 409);
    case 'not_found':
      // Pesan sama untuk invoice salah atau email tidak cocok, supaya tidak membocorkan invoice yang ada.
      return json({ error: 'Nomor invoice dan email tidak cocok dengan data pesanan. Periksa kembali, atau hubungi admin.' }, 404);
    default:
      console.error('Apps Script perangkat ajar:', hasil.message);
      return json({ error: 'Akses belum berhasil dibagikan. Silakan coba lagi atau hubungi admin.' }, 502);
  }
};
