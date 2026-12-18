import { hashIp, json } from '../../lib/tes';

interface Env {
  DB: D1Database;
  IP_SALT?: string;
  PENAWARAN_SCRIPT_URL?: string;
  PENAWARAN_SHARED_SECRET?: string;
}

interface Penawaran {
  namaSekolah: string;
  alamat: string;
  penanggungJawab: string;
  whatsapp: string;
  email: string;
  website?: string;
}

const emailValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const teks = (value: unknown, max: number) =>
  typeof value === 'string' && value.trim().length <= max ? value.trim() : '';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.PENAWARAN_SCRIPT_URL || !env.PENAWARAN_SHARED_SECRET) {
    return json({ error: 'Layanan penawaran belum dikonfigurasi.' }, 503);
  }
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return json({ error: 'Format permintaan tidak valid.' }, 415);
  }
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > 16_384) return json({ error: 'Ukuran permintaan terlalu besar.' }, 413);

  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    return json({ error: 'Data formulir tidak valid.' }, 400);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return json({ error: 'Data formulir tidak valid.' }, 400);
  }
  const input = parsed as Partial<Penawaran>;

  if (input.website) return json({ message: 'Penawaran berhasil dikirim ke email Anda.' });

  const data = {
    namaSekolah: teks(input.namaSekolah, 120),
    alamat: teks(input.alamat, 500),
    penanggungJawab: teks(input.penanggungJawab, 120),
    whatsapp: teks(input.whatsapp, 20),
    email: teks(input.email, 254).toLowerCase(),
  };
  const digitWhatsapp = data.whatsapp.replace(/\D/g, '');
  if (
    !data.namaSekolah ||
    !data.alamat ||
    !data.penanggungJawab ||
    digitWhatsapp.length < 8 ||
    digitWhatsapp.length > 15 ||
    !emailValid(data.email)
  ) {
    return json({ error: 'Periksa kembali nama sekolah, alamat, penanggung jawab, WhatsApp, dan email.' }, 400);
  }

  const ipHash = await hashIp(request, env.IP_SALT ?? 'penawaran');
  const window = Math.floor(Date.now() / 86_400_000);
  const allowance = await env.DB.prepare(
    `INSERT INTO penawaran_rate_limits (ip_hash, window_start, jumlah)
     VALUES (?, ?, 1)
     ON CONFLICT (ip_hash, window_start) DO UPDATE SET jumlah = jumlah + 1
     WHERE jumlah < 5
     RETURNING jumlah`,
  ).bind(ipHash, window).first<{ jumlah: number }>();
  if (!allowance) return json({ error: 'Batas permintaan penawaran hari ini tercapai. Silakan coba lagi besok.' }, 429);

  const kembalikanKuota = async () => {
    try {
      await env.DB.prepare(
        'UPDATE penawaran_rate_limits SET jumlah = jumlah - 1 WHERE ip_hash = ? AND window_start = ? AND jumlah > 0',
      ).bind(ipHash, window).run();
    } catch (error) {
      console.error('Gagal mengembalikan kuota penawaran:', error);
    }
  };

  await env.DB.prepare('DELETE FROM penawaran_rate_limits WHERE window_start < ?').bind(window - 1).run();

  let warning: string | undefined;
  try {
    const response = await fetch(env.PENAWARAN_SCRIPT_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...data, sharedSecret: env.PENAWARAN_SHARED_SECRET }),
    });
    const result = await response.json() as { result?: string; error?: string; warning?: string };
    if (result.result === 'error') await kembalikanKuota();
    if (!response.ok || result.result !== 'success') {
      console.error('Apps Script penawaran gagal:', result.error ?? response.status);
      return json({ error: 'PDF belum berhasil dikirim. Silakan coba lagi beberapa saat.' }, 502);
    }
    warning = result.warning;
  } catch (error) {
    console.error('Gagal menghubungi Apps Script penawaran:', error);
    return json({ error: 'Layanan penawaran sedang mengalami kendala. Silakan coba lagi.' }, 502);
  }

  return json({
    message: warning ?? 'Penawaran berhasil dikirim ke email Anda. Silakan periksa kotak masuk atau spam.',
  });
};
