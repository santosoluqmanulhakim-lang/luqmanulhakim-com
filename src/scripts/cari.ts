// Pencarian situs: tanpa pustaka, berjalan di peramban atas /cari.json.

export interface ButirCari {
  j: string; // judul
  r: string; // ringkasan
  u: string; // alamat
  k: string; // jenis
  s?: string; // kata kunci tambahan
  t?: string; // isi lengkap
}

interface Siap {
  b: ButirCari;
  judul: string[];
  kunci: string[];
  ringkas: string[];
  isi: string[];
}

const MAKS = 12;
const ABAIKAN = new Set(['untuk', 'dan', 'di', 'yang', 'dengan', 'dari', 'ke', 'pada', 'atau', 'the']);
const SAMA: Record<string, string> = { solat: 'salat', mtk: 'matematika', bindo: 'indonesia' };

// Menyamakan ejaan: Ramadhan/Ramadan, shalat/sholat/salat, hadits/hadis.
function samakan(kata: string): string {
  const k = kata
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’‘`]/g, '')
    .replace(/dh/g, 'd')
    .replace(/sh/g, 's')
    .replace(/ts/g, 's');
  return SAMA[k] ?? k;
}

const POLA_KATA = /[\p{L}\p{N}\p{M}'’‘`]+/gu;
const pecah = (teks = ''): string[] => (teks.match(POLA_KATA) ?? []).map(samakan).filter(Boolean);

// 1 = kata sama, 0,8 = awalan, 0,4 = di tengah kata (puasa -> berpuasa), 0 = tidak cocok
function cocok(kata: string, cari: string): number {
  if (kata === cari) return 1;
  if (/^\d+$/.test(cari)) return new RegExp(`^${cari}[a-z]$`).test(kata) ? 0.8 : 0;
  if (cari.length < 2) return 0;
  if (kata.startsWith(cari)) return 0.8;
  return cari.length >= 4 && kata.includes(cari) ? 0.4 : 0;
}

const terbaik = (daftar: string[], cari: string) => {
  let m = 0;
  for (const kata of daftar) {
    m = Math.max(m, cocok(kata, cari));
    if (m === 1) break;
  }
  return m;
};

function satuSalahKetik(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const sisaA = a.slice(i);
  const sisaB = b.slice(i);
  return (
    sisaA.slice(1) === sisaB.slice(1) ||
    sisaA.slice(1) === sisaB ||
    sisaA === sisaB.slice(1) ||
    (sisaA[0] === sisaB[1] && sisaA[1] === sisaB[0] && sisaA.slice(2) === sisaB.slice(2))
  );
}

let data: Promise<Siap[]> | undefined;
function muat(): Promise<Siap[]> {
  data ??= fetch('/cari.json')
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<ButirCari[]>;
    })
    .then((semua) =>
      semua.map((b) => ({ b, judul: pecah(b.j), kunci: pecah(`${b.k} ${b.s ?? ''}`), ringkas: pecah(b.r), isi: pecah(b.t) })),
    )
    .catch((e) => {
      data = undefined; // boleh dicoba lagi
      throw e;
    });
  return data;
}

function nilai(semua: Siap[], kata: string[]) {
  return semua
    .map((s, urut) => {
      let skor = 0;
      let kena = 0;
      for (const c of kata) {
        const n = Math.max(
          terbaik(s.judul, c) * 10,
          terbaik(s.kunci, c) * 6,
          terbaik(s.ringkas, c) * 4,
          terbaik(s.isi, c) * 2,
        );
        if (n > 0) kena++;
        skor += n;
      }
      return { b: s.b, skor, kena, urut };
    })
    .filter((h) => h.kena > 0)
    .sort((a, b) => b.kena - a.kena || b.skor - a.skor || a.urut - b.urut);
}

function telusuri(semua: Siap[], ketikan: string) {
  const mentah = pecah(ketikan);
  let kata = mentah.filter((k) => !ABAIKAN.has(k));
  if (!kata.length) kata = mentah;

  // Kata yang tidak ada di mana pun: coba betulkan satu salah ketik.
  kata = kata.map((c) => {
    if (c.length < 5 || semua.some((s) => [s.judul, s.kunci, s.ringkas, s.isi].some((d) => terbaik(d, c) > 0))) return c;
    for (const bagian of ['judul', 'kunci', 'ringkas', 'isi'] as const) {
      for (const s of semua) {
        const mirip = s[bagian].find((k) => satuSalahKetik(k, c));
        if (mirip) return mirip;
      }
    }
    return c;
  });

  const hasil = nilai(semua, kata);
  const lengkap = hasil.filter((h) => h.kena === kata.length);
  // Tidak ada yang memuat semua kata: tampilkan yang memuat paling banyak.
  return { kata, hasil: lengkap.length ? lengkap : hasil.filter((h) => h.kena === hasil[0].kena && h.kena * 2 >= kata.length) };
}

function tandai(wadah: HTMLElement, teks: string, kata: string[]) {
  let akhir = 0;
  for (const m of teks.matchAll(POLA_KATA)) {
    const k = samakan(m[0]);
    if (!kata.some((c) => cocok(k, c) > 0)) continue;
    wadah.append(teks.slice(akhir, m.index));
    const mark = document.createElement('mark');
    mark.textContent = m[0];
    wadah.append(mark);
    akhir = m.index + m[0].length;
  }
  wadah.append(teks.slice(akhir));
}

// Bila kata hanya ada di isi, tampilkan potongan kalimat di sekitarnya.
function cuplikan(b: ButirCari, kata: string[]): string {
  const ada = (teks: string, c: string) => pecah(teks).some((k) => cocok(k, c) > 0);
  const hanyaIsi = kata.filter((c) => !ada(`${b.j} ${b.r}`, c));
  if (!b.t || !hanyaIsi.length) return b.r;
  for (const m of b.t.matchAll(POLA_KATA)) {
    if (!hanyaIsi.some((c) => cocok(samakan(m[0]), c) > 0)) continue;
    const awal = m.index < 50 ? 0 : b.t.indexOf(' ', m.index - 50) + 1;
    const ujung = b.t.indexOf(' ', m.index + 90);
    return `${awal ? '… ' : ''}${b.t.slice(awal, ujung < 0 ? undefined : ujung)}${ujung < 0 ? '' : ' …'}`;
  }
  return b.r;
}

function kartu(b: ButirCari, kata: string[]): HTMLLIElement {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = b.u;
  if (b.u.startsWith('http')) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  const jenis = document.createElement('span');
  jenis.className = 'cari-jenis';
  jenis.textContent = b.k;
  const judul = document.createElement('strong');
  tandai(judul, b.j, kata);
  const ringkas = document.createElement('p');
  tandai(ringkas, cuplikan(b, kata), kata);
  a.append(jenis, judul, ringkas);
  li.append(a);
  return li;
}

export function pasang(dialog: HTMLDialogElement) {
  const input = dialog.querySelector<HTMLInputElement>('input')!;
  const daftar = dialog.querySelector<HTMLElement>('[data-hasil]')!;
  const status = dialog.querySelector<HTMLElement>('[data-status]')!;
  const awal = dialog.querySelector<HTMLElement>('[data-awal]')!;
  const kosong = dialog.querySelector<HTMLElement>('[data-kosong]')!;
  let giliran = 0;

  async function cari() {
    const ini = ++giliran;
    const q = input.value.trim();
    awal.hidden = q !== '';
    if (!q) {
      daftar.replaceChildren();
      status.textContent = '';
      kosong.hidden = true;
      return;
    }
    try {
      const semua = await muat();
      if (ini !== giliran) return;
      const { kata, hasil } = pecah(q).length ? telusuri(semua, q) : { kata: [], hasil: [] };
      daftar.replaceChildren(...hasil.slice(0, MAKS).map((h) => kartu(h.b, kata)));
      daftar.parentElement!.scrollTop = 0;
      kosong.hidden = hasil.length > 0;
      status.textContent = !hasil.length
        ? 'Tidak ditemukan.'
        : hasil.length > MAKS
          ? `${MAKS} teratas dari ${hasil.length} hasil`
          : `${hasil.length} hasil`;
    } catch {
      if (ini !== giliran) return;
      daftar.replaceChildren();
      kosong.hidden = true;
      status.textContent = 'Pencarian gagal dimuat. Periksa sambungan internet, lalu ketik lagi.';
    }
  }

  input.addEventListener('input', cari);
  dialog.querySelector('form')!.addEventListener('submit', async (e) => {
    e.preventDefault();
    await cari();
    daftar.querySelector('a')?.click();
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const semua = [input, ...dialog.querySelectorAll<HTMLElement>('ul:not([hidden]) a')].filter((x) => x.offsetParent !== null);
    const i = semua.indexOf(document.activeElement as HTMLInputElement);
    e.preventDefault();
    semua[Math.min(semua.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  });
  // Tautan ke laman yang sama (mis. /#kontak dari beranda) tidak memuat ulang, jadi tutup sendiri.
  dialog.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) dialog.close();
  });

  muat().catch(() => {});
  if (input.value) cari();
}
