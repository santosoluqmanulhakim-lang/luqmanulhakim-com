import type { Jenis } from './gerak';
import { ISI, MOMEN_AWAL, SUARA_AWAL, type Momen } from './config';

export const W = 1080;
export const tinggi = (d: Doc) => (d.rasio === '916' ? 1920 : 1350);

export interface Palet { nama: string; paper: string; ink: string; spot: string; alas: string; alas2: string }
export const PALET: Record<string, Palet> = {
  mangga: { nama: 'Mangga', paper: '#fffaf0', ink: '#17335f', spot: '#ff6a3d', alas: '#ffcb2e', alas2: '#2fb8a6' },
  laguna: { nama: 'Laguna', paper: '#ffffff', ink: '#0c3a56', spot: '#ff5f7e', alas: '#3fc6dc', alas2: '#ffd447' },
  permen: { nama: 'Es sirup', paper: '#fff8fb', ink: '#5a1a4f', spot: '#ff7a1f', alas: '#ff8fbd', alas2: '#7ed8f5' },
  daun: { nama: 'Daun muda', paper: '#fdfef4', ink: '#0f4b38', spot: '#ff6f52', alas: '#74d38a', alas2: '#ffdc4f' },
  malam: { nama: 'Senja biru', paper: '#fbf6ee', ink: '#0d1b2c', spot: '#eaa56c', alas: '#24405a', alas2: '#1e374f' },
  kabut: { nama: 'Kabut pagi', paper: '#f7f8f8', ink: '#1f2b30', spot: '#c4875a', alas: '#8ba1a8', alas2: '#7f969e' },
  botol: { nama: 'Botol dan kunyit', paper: '#f3eedb', ink: '#12402f', spot: '#e39a1d', alas: '#2c7a5d', alas2: '#25684f' },
  sirup: { nama: 'Sirup merah', paper: '#fff3ee', ink: '#5b0d22', spot: '#e8344a', alas: '#f3a7a6', alas2: '#ee9896' },
  sahur: { nama: 'Langit sahur', paper: '#eef1f8', ink: '#1a2558', spot: '#f0862f', alas: '#3c56a6', alas2: '#334b95' },
  ubi: { nama: 'Ubi ungu', paper: '#f5f0f8', ink: '#40205c', spot: '#ec6a5e', alas: '#a688c9', alas2: '#9a7bbf' },
  pandan: { nama: 'Pandan', paper: '#f4f7e6', ink: '#24421c', spot: '#ef6f8e', alas: '#a9c86a', alas2: '#9cbc5c' },
  cetak: { nama: 'Tinta cetak', paper: '#f2f1ed', ink: '#1d1d1f', spot: '#d5382a', alas: '#b9bbbd', alas2: '#adb0b2' },
};

export type Kunci = 'judul' | 'pesan' | 'dari' | 'untuk' | 'asal' | 'tujuan';
export type Isi = Record<Kunci, string>;
export type Olah = 'asli' | 'pudar' | 'tinta' | 'koran' | 'sinema' | 'cerah' | 'mono';
export type Huruf = 'gloock' | 'standard' | 'shrikhand' | 'beanie' | 'mono' | 'condensed' | 'barlow' | 'ruqaa' | 'jost' | 'jostTipis' | 'syne' | 'bagel';

export interface Layer {
  id: string;
  k: 't' | 'f' | 's';
  x: number; y: number; r: number; s: number;
  /** id induk: ikut bergerak bersama induknya */
  on?: string;
  // teks
  key?: Kunci; text?: string; w?: number; h?: number;
  font?: Huruf; size?: number; lh?: number; align?: 'left' | 'center' | 'right';
  tengah?: boolean; warna?: 'ink' | 'spot' | 'paper'; mis?: boolean; label?: boolean; awalan?: string; akhiran?: string; spasi?: number; kapital?: boolean; bayang?: boolean;
  // foto
  slot?: number; bingkai?: 'polos' | 'polaroid' | 'bulat' | 'penuh' | 'cetak' | 'bentuk';
  /** bentuk potongan untuk bingkai 'bentuk' */
  bentuk?: 'sudut' | 'lengkung' | 'kembang';
  /** gambar bawaan bergaya foto dan titik fokusnya, dipakai sebelum ada unggahan */
  adegan?: number; fokus?: Potong;
  // stiker
  stiker?: string;
}
export interface Potong { x: number; y: number; z: number }
export interface Doc {
  momen: Momen; tpl: string; pal: string; rasio: '45' | '916';
  olah: Olah; /** cara tulisan masuk di kartu bertautan */ anim: Jenis; /** kunci SUARA; kosong berarti tanpa suara */ suara: string; f: Isi; potong: Potong[]; layers: Layer[];
}

export const dokBaru = (momen: Momen = MOMEN_AWAL): Doc => ({
  momen, tpl: 'langit', pal: 'laguna', rasio: '45', olah: 'cerah', anim: 'urut', suara: SUARA_AWAL[momen], f: { ...ISI[momen] },
  potong: [0, 1, 2].map(() => ({ x: 0.5, y: 0.5, z: 1 })), layers: [],
});

let n = 0;
export const idBaru = () => '_' + Date.now().toString(36) + (n++).toString(36);
export const milikUser = (l: Layer) => l.id[0] === '_';
export const isiTeks = (d: Doc, l: Layer) => { const t = (l.awalan ?? '') + (l.key ? d.f[l.key] : l.text ?? '') + (l.akhiran ?? ''); return l.kapital ? t.toUpperCase() : t; };
export const jepit = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
