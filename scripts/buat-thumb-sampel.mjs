// Membuat thumbnail kecil untuk laman /sampel/.
// Jalankan dari folder situs:  node scripts/buat-thumb-sampel.mjs
// Hasil: public/samples/thumb/<nama-sama>.webp (lebar 360 px). Berkas yang sudah ada dan lebih baru dilewati.
import { readdir, mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.error('Paket "sharp" belum terpasang. Jalankan dulu:  npm i -D sharp');
  process.exit(1);
}

const SUMBER = join(process.cwd(), 'public', 'samples');
const TUJUAN = join(SUMBER, 'thumb');
const LEBAR = 360;

await mkdir(TUJUAN, { recursive: true });
const berkas = (await readdir(SUMBER)).filter((f) => f.endsWith('.webp'));

let dibuat = 0;
let dilewati = 0;
let hemat = 0;
for (const f of berkas) {
  const asal = join(SUMBER, f);
  const hasil = join(TUJUAN, f);
  const sAsal = await stat(asal);
  const sHasil = await stat(hasil).catch(() => null);
  if (sHasil && sHasil.mtimeMs >= sAsal.mtimeMs) {
    dilewati++;
    continue;
  }
  const info = await sharp(asal).resize({ width: LEBAR, withoutEnlargement: true }).webp({ quality: 72 }).toFile(hasil);
  hemat += sAsal.size - info.size;
  dibuat++;
}

console.log(`Thumbnail dibuat: ${dibuat}, dilewati: ${dilewati}, hemat ±${Math.round(hemat / 1024 / 1024)} MB.`);
