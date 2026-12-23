// Membuat MP4 di perangkat pengguna: tiap bingkai digambar pelukis yang sama, lalu disandikan WebCodecs.
// Tidak bergantung pada laju layar, jadi hasilnya tetap mulus di HP yang lambat.
import { SUARA } from './config';
import { kanvas } from './gambar';
import { rencana } from './gerak';
import { lukis, siapkan, type Foto } from './lukis';
import { tinggi, W, type Doc } from './model';
import { ArrayBufferTarget, Muxer } from './pustaka/mp4-muxer.js';

const FPS = 30;
const SANDI = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f'];
async function setelan(width: number, height: number): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === 'undefined') return null;
  for (const codec of SANDI) {
    const c: VideoEncoderConfig = { codec, width, height, bitrate: 5_000_000, framerate: FPS, latencyMode: 'quality', avc: { format: 'avc' } };
    if (await VideoEncoder.isConfigSupported(c).then((r) => r.supported, () => false)) return c;
  }
  return null;
}
export const bisaVideo = async (d: Doc) => !!(await setelan(W, tinggi(d)));

/** Suara sudah disandikan AAC sejak awal; berkas ADTS dipecah menjadi paket, tanpa menyandikan ulang. */
function pecahAdts(u: Uint8Array) {
  const LAJU = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000], paket: Uint8Array[] = []; let laju = 44100, kanal = 1, aturan = new Uint8Array(2);
  for (let i = 0; i + 7 < u.length && u[i] === 0xff && (u[i + 1] & 0xf0) === 0xf0; ) {
    const n = ((u[i + 3] & 3) << 11) | (u[i + 4] << 3) | (u[i + 5] >> 5), kepala = u[i + 1] & 1 ? 7 : 9; if (n <= kepala) break;
    if (!paket.length) { const jenis = (u[i + 2] >> 6) + 1, f = (u[i + 2] >> 2) & 15; kanal = ((u[i + 2] & 1) << 2) | (u[i + 3] >> 6); laju = LAJU[f]; aturan = new Uint8Array([(jenis << 3) | (f >> 1), ((f & 1) << 7) | (kanal << 3)]); }
    paket.push(u.slice(i + kepala, i + n)); i += n;
  }
  return { paket, laju, kanal, aturan };
}

export async function jadiVideo(d: Doc, foto: Foto, maju: (u: number) => void, batal: AbortSignal): Promise<Blob> {
  const H = tinggi(d), c = await setelan(W, H); if (!c) throw new Error('tidak didukung');
  await siapkan(d);
  const s = SUARA[d.suara], suara = s ? await fetch(s.berkas.replace(/\.mp3$/, '.aac'), { signal: batal }).then(async (r) => (r.ok ? pecahAdts(new Uint8Array(await r.arrayBuffer())) : null)) : null;
  const r = rencana(d, d.anim), lama = suara?.paket.length ? (suara.paket.length * 1024) / suara.laju : Math.max(7, r.usai + 3), N = Math.ceil(lama * FPS);
  const target = new ArrayBufferTarget(), mux = new Muxer({ target, fastStart: 'in-memory', firstTimestampBehavior: 'offset', video: { codec: 'avc', width: W, height: H, frameRate: FPS }, ...(suara?.paket.length ? { audio: { codec: 'aac' as const, sampleRate: suara.laju, numberOfChannels: suara.kanal } } : {}) });
  let galat: Error | null = null; const enc = new VideoEncoder({ output: (p, m) => mux.addVideoChunk(p, m), error: (e) => { galat = e; } }); enc.configure(c);
  const k = kanvas(W, H), x = k.getContext('2d', { alpha: false })!;
  try {
    for (let i = 0; i < N; i++) {
      if (galat) throw galat; batal.throwIfAborted();
      // bingkai pertama berisi kartu lengkap, karena itulah yang dipakai WhatsApp sebagai gambar sampul
      lukis(x, d, 1, i ? { foto, putar: { t: i / FPS, r } } : { foto });
      const f = new VideoFrame(k, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(f, { keyFrame: i % (FPS * 2) === 0 }); f.close();
      while (enc.encodeQueueSize > 3 && !galat) await new Promise((ok) => setTimeout(ok, 4));
      if (i % 5 === 0) { maju(i / N); await new Promise((ok) => setTimeout(ok, 0)); }
    }
    await enc.flush(); if (galat) throw galat;
  } finally { if (enc.state !== 'closed') enc.close(); }
  suara?.paket.forEach((p, i) => { const satu = (1024 * 1e6) / suara.laju; mux.addAudioChunkRaw(p, 'key', Math.round(i * satu), Math.round(satu), i ? undefined : { decoderConfig: { codec: 'mp4a.40.2', sampleRate: suara.laju, numberOfChannels: suara.kanal, description: suara.aturan } }); });
  mux.finalize(); maju(1);
  return new Blob([target.buffer], { type: 'video/mp4' });
}
