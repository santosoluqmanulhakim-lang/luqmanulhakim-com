/**
 * Akses Perangkat Ajar — Penerbit Luqmanulhakim
 *
 * Dipanggil oleh luqmanulhakim.com/api/perangkat-ajar (Cloudflare Pages Function).
 * Alur: cocokkan nomor invoice + email pemesan di sheet Pesanan → pastikan sudah ada pembayaran (DP/lunas) →
 * baca buku di Pesanan_Item → bagikan folder Drive per mapel-kelas ke email pemesan.
 *
 * Pasang:
 * 1. Tempel berkas ini di proyek Apps Script terpisah (atau proyek pesanan).
 * 2. Isi CFG di bawah: ID spreadsheet, nama kolom, dan ID folder Drive.
 * 3. Project Settings → Script properties → tambahkan SHARED_SECRET (string acak panjang),
 *    nilai yang sama dipasang sebagai secret PERANGKAT_SHARED_SECRET di Cloudflare.
 * 4. Jalankan ujiCocokkan() sekali untuk izin dan uji.
 * 5. Deploy → New deployment → Web app: Execute as "Me", Who has access "Anyone".
 *    URL /exec dipasang sebagai PERANGKAT_SCRIPT_URL di Cloudflare.
 *
 * Opsional: panggil beriAksesInvoice(noInvoice) dari alur konfirmasi pembayaran,
 * supaya akses langsung terkirim saat DP atau pelunasan dicatat.
 */

const CFG = {
  SPREADSHEET_ID: '1WL202CkDVtQjELpNywf1ttbxeosjORtwAtkxvhcHPNQ',
  SHEET_PESANAN: 'Pesanan',
  SHEET_ITEM: 'Pesanan_Item',
  SHEET_LOG: 'Akses_Perangkat', // dibuat otomatis bila belum ada
  // Pemesan lama yang tidak tercatat di Pesanan/Pembayaran/Pesanan_Item.
  // Kolom: Invoice | Email | Nama Sekolah | Buku | Status. Buat dengan menjalankan buatSheetManual().
  // Buku: pisahkan dengan koma, contoh "Matematika Kelas 1, IPAS Kelas 5" atau "mtk-1, ipas-5".
  SHEET_MANUAL: 'Akses_Manual',

  // Nama kolom (judul baris pertama). Huruf besar/kecil dan spasi tidak berpengaruh.
  KOLOM_PESANAN: { invoice: 'Invoice', email: 'Email', sekolah: 'Nama Sekolah' },
  KOLOM_ITEM: { invoice: 'Invoice', kurikulum: 'Kurikulum', mapel: 'Mapel', kelas: 'Kelas', buku: 'Judul' },
  // Hanya item dengan kurikulum ini yang punya perangkat ajar (kosongkan untuk semua).
  KURIKULUM_PERANGKAT: /merdeka|kumer/i,

  // Akses dibuka bila invoice sudah punya pembayaran (DP atau lunas): total Nominal di sheet Pembayaran > 0.
  // Isi CEK_BAYAR: false untuk melewati cek pembayaran.
  CEK_BAYAR: true,
  SHEET_BAYAR: 'Pembayaran',
  KOLOM_BAYAR: { invoice: 'Invoice', nominal: 'Nominal (Rp)' },

  // Folder perangkat ajar per mapel-kelas, tahun ajaran berjalan.
  // Buat folder baru tiap tahun ajaran supaya daftar akses tidak menumpuk (batas Drive: 600 email per berkas/folder).
  // Folder induk: exclusive 2027-2028 (TP 2027/2028).
  FOLDER: {
    'bi-1': '1AYLUl7H5hkq7Tfn05PKeAzRx1wHcIkeQ',
    'bi-2': '1FUxq22QTvm7YMT4eH3ukAJMPNIzB1kYw',
    'bi-3': '14aALGSFYqFpbmAtH4FVOk16mCF7Jg0es',
    'bi-4': '10HT36Z1G5hcuUqeqn-Q-mzeOqW6NLwKn',
    'bi-5': '1b9q5TBYuaL7EAQshj7et6ycOyzIYmb6c',
    'bi-6': '1JWTz61v8zzrpuYv4Nc-QUgWV9io2ZCYy',
    'mtk-1': '1c2bUZaIgA3DMv-pNSZL3J5N2p3OUCz62',
    'mtk-2': '1ZcTJPa0kZy0mZyGbZMUZZlOLZSEkz3J2',
    'mtk-3': '1qnUf0DMPc28JyM89bdeaoEFGZGB6vsCL',
    'mtk-4': '1TNRfS5tctmBSwAGkMNB-UKuzSEnd3Q70',
    'mtk-5': '1egeUCV419iwZeLqXO6Td7DgmZwGAwXxo',
    'mtk-6': '1LfemZBi3arXYQzeNi1K5EalKfGBOJfoM',
    'ipas-3': '1m6D3_2tbIslfKk1LPE_OA_zh-Lw7BBur',
    'ipas-4': '1c4Xjkxbfha-IrhYScohClzOFnvXmkQLr',
    'ipas-5': '1I0ZWHvPm3mnXI3JFfKRQ9Ay3taoxUNsC',
    'ipas-6': '16g-FtyNHQQk03UOT0kchbCRE81_-GCEw',
  },

  NAMA_MAPEL: { bi: 'Bahasa Indonesia', mtk: 'Matematika', ipas: 'IPAS' },
  WA_ADMIN: '+62 877-7001-0006',
  KIRIM_EMAIL: true, // kirim email berisi tautan folder setelah akses dibagikan
};

/* ---------- Web app ---------- */

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const secret = PropertiesService.getScriptProperties().getProperty('SHARED_SECRET');
    if (!secret || body.sharedSecret !== secret) return balas_({ result: 'error', code: 'bad_request', message: 'unauthorized' });
    const invoice = String(body.invoice || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    if (!invoice || !email) return balas_({ result: 'error', code: 'bad_request', message: 'data kurang' });
    return balas_(prosesAkses_(invoice, email, 'web'));
  } catch (err) {
    console.error(err);
    return balas_({ result: 'error', message: String(err) });
  }
}

function balas_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Dipanggil dari alur pembayaran: beri akses ke email yang tercatat di invoice. */
function beriAksesInvoice(noInvoice) {
  const pesanan = cariPesanan_(noInvoice);
  if (!pesanan) return { result: 'error', code: 'not_found' };
  return prosesAkses_(noInvoice, pesanan.email, 'bayar');
}

/* ---------- Inti ---------- */

function prosesAkses_(invoice, email, sumber) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const pesanan = cariPesanan_(invoice);
    if (pesanan && pesanan.email === email) {
      const dibayar = totalBayar_(pesanan.invoice);
      if (CFG.CEK_BAYAR && !(dibayar > 0)) {
        catat_(invoice, email, sumber, 'belum ada pembayaran', '');
        return { result: 'success', code: 'unpaid' };
      }
      return bagikan_(invoice, email, sumber, pesanan, bukuDiInvoice_(pesanan.invoice));
    }

    // Pemesan lama: dicatat admin di sheet Akses_Manual (tanpa cek pembayaran).
    const manual = cariManual_(invoice);
    if (manual && manual.email === email) {
      const hasil = bagikan_(invoice, email, sumber + '-manual', manual, manual.kunci);
      tandaiManual_(manual.baris, hasil);
      return hasil;
    }

    catat_(invoice, email, sumber, 'tidak cocok', '');
    return { result: 'success', code: 'not_found' };
  } finally {
    lock.releaseLock();
  }
}

/** Membagikan folder untuk daftar kunci buku (mis. ['mtk-1','ipas-5']) ke satu email. */
function bagikan_(invoice, email, sumber, pemesan, kunci) {
  const folderIds = kunci.map(function (k) { return { kunci: k, id: CFG.FOLDER[k] }; })
    .filter(function (f) { return f.id; });
  if (!folderIds.length) {
    catat_(invoice, email, sumber, 'tidak ada folder untuk: ' + kunci.join(','), '');
    return { result: 'success', code: 'no_books' };
  }

  const baru = [], sudah = [], gagal = [];
  folderIds.forEach(function (f) {
    try {
      const folder = DriveApp.getFolderById(f.id);
      const pemilik = folder.getOwner();
      const punya = (pemilik ? [pemilik] : []).concat(folder.getViewers(), folder.getEditors())
        .some(function (u) { return String(u.getEmail()).toLowerCase() === email; });
      if (punya) { sudah.push(f); return; }
      folder.addViewer(email);
      baru.push(f);
    } catch (err) {
      console.error('addViewer ' + f.kunci + ': ' + err);
      gagal.push(f);
    }
  });

  const label = function (arr) { return arr.map(function (f) { return labelKunci_(f.kunci); }).join(', '); };
  catat_(invoice, email, sumber, 'baru: ' + label(baru) + ' | sudah: ' + label(sudah) + ' | gagal: ' + label(gagal), kunci.join(','));

  if (baru.length && CFG.KIRIM_EMAIL) kirimEmail_(email, pemesan, baru.concat(sudah));

  if (gagal.length && !baru.length && !sudah.length) {
    return { result: 'error', message: 'Gagal membagikan folder ' + label(gagal) + '. Kemungkinan email belum terhubung ke akun Google.' };
  }
  if (gagal.length) {
    return { result: 'success', code: 'partial', message: 'Sebagian folder sudah dibagikan (' + label(baru.concat(sudah)) + '). Folder ' + label(gagal) + ' belum berhasil; silakan hubungi admin di ' + CFG.WA_ADMIN + '.' };
  }
  if (!baru.length) {
    return { result: 'success', code: 'already', message: 'Email ini sudah memiliki akses ke folder ' + label(sudah) + '. Buka Google Drive, bagian "Dibagikan kepada saya".' };
  }
  return { result: 'success', code: 'granted', message: 'Akses folder ' + label(baru.concat(sudah)) + ' sudah dibagikan ke ' + email + '. Silakan periksa email (termasuk folder spam) atau Google Drive, bagian "Dibagikan kepada saya".' };
}

/* ---------- Pemesan lama (sheet Akses_Manual) ---------- */

/** Jalankan sekali dari editor untuk membuat sheet Akses_Manual beserta judul kolomnya. */
function buatSheetManual() {
  const ss = SpreadsheetApp.openById(CFG.SPREADSHEET_ID);
  if (ss.getSheetByName(CFG.SHEET_MANUAL)) return console.log('Sheet ' + CFG.SHEET_MANUAL + ' sudah ada.');
  const sh = ss.insertSheet(CFG.SHEET_MANUAL);
  sh.appendRow(['Invoice', 'Email', 'Nama Sekolah', 'Buku', 'Status']);
  sh.setFrozenRows(1);
  sh.getRange('A2').setNote('Contoh baris: INV-LAMA-001 | sekolah@gmail.com | SDIT Contoh | Matematika Kelas 1, IPAS Kelas 5');
  console.log('Sheet ' + CFG.SHEET_MANUAL + ' dibuat.');
}

/**
 * Jalankan dari editor untuk langsung membagikan folder ke semua baris Akses_Manual
 * yang kolom Status-nya masih kosong. Pemesan tidak perlu mengisi form.
 */
function beriAksesManualSemua() {
  const sh = SpreadsheetApp.openById(CFG.SPREADSHEET_ID).getSheetByName(CFG.SHEET_MANUAL);
  if (!sh) throw new Error('Sheet ' + CFG.SHEET_MANUAL + ' belum ada. Jalankan buatSheetManual() dulu.');
  const data = sh.getDataRange().getValues();
  const k = indeksManual_(data[0]);
  let n = 0;
  for (let i = 1; i < data.length; i++) {
    const r = data[i];
    if (!String(r[k.invoice]).trim() || String(r[k.status]).trim()) continue;
    const m = barisManual_(r, k, i + 1);
    if (!m.email) { tandaiManual_(m.baris, { message: 'Email kosong' }); continue; }
    const hasil = bagikan_(m.invoice, m.email, 'admin-manual', m, m.kunci);
    tandaiManual_(m.baris, hasil);
    n++;
  }
  console.log('Diproses: ' + n + ' baris.');
}

function indeksManual_(header) {
  const norm = function (s) { return String(s).toLowerCase().replace(/\s+/g, ' ').trim(); };
  const h = header.map(norm);
  const k = { invoice: h.indexOf('invoice'), email: h.indexOf('email'), sekolah: h.indexOf('nama sekolah'), buku: h.indexOf('buku'), status: h.indexOf('status') };
  if (k.invoice < 0 || k.email < 0 || k.buku < 0 || k.status < 0) throw new Error('Sheet ' + CFG.SHEET_MANUAL + ' harus punya kolom Invoice, Email, Buku, Status');
  return k;
}

function barisManual_(r, k, baris) {
  const kunci = {};
  String(r[k.buku] || '').split(/[,;\n]+/).forEach(function (bagian) {
    const t = bagian.trim().toLowerCase();
    if (!t) return;
    const langsung = t.match(/^(bi|mtk|ipas)\s*-\s*([1-6])$/);
    const key = langsung ? langsung[1] + '-' + langsung[2] : kunciBuku_(t);
    if (key) kunci[key] = true;
  });
  return {
    baris: baris,
    invoice: String(r[k.invoice]).trim(),
    email: String(r[k.email] || '').trim().toLowerCase(),
    sekolah: k.sekolah >= 0 ? String(r[k.sekolah] || '').trim() : '',
    kunci: Object.keys(kunci),
  };
}

function cariManual_(invoice) {
  const sh = SpreadsheetApp.openById(CFG.SPREADSHEET_ID).getSheetByName(CFG.SHEET_MANUAL);
  if (!sh || sh.getLastRow() < 2) return null;
  const data = sh.getDataRange().getValues();
  const k = indeksManual_(data[0]);
  const cari = normInvoice_(invoice);
  for (let i = 1; i < data.length; i++) {
    if (normInvoice_(data[i][k.invoice]) === cari) return barisManual_(data[i], k, i + 1);
  }
  return null;
}

function tandaiManual_(baris, hasil) {
  const sh = SpreadsheetApp.openById(CFG.SPREADSHEET_ID).getSheetByName(CFG.SHEET_MANUAL);
  const k = indeksManual_(sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]);
  const teks = { granted: 'Diberikan', already: 'Sudah punya akses', partial: 'Sebagian', no_books: 'Buku tidak dikenali' }[hasil.code] || ('Gagal: ' + (hasil.message || ''));
  sh.getRange(baris, k.status + 1).setValue(teks + ' · ' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm'));
}

function cariPesanan_(invoice) {
  const sh = SpreadsheetApp.openById(CFG.SPREADSHEET_ID).getSheetByName(CFG.SHEET_PESANAN);
  const data = sh.getDataRange().getValues();
  const k = indeksKolom_(data[0], CFG.KOLOM_PESANAN);
  const cari = normInvoice_(invoice);
  for (let i = 1; i < data.length; i++) {
    if (normInvoice_(data[i][k.invoice]) === cari) {
      return {
        invoice: String(data[i][k.invoice]).trim(),
        email: String(data[i][k.email] || '').trim().toLowerCase(),
        sekolah: k.sekolah >= 0 ? String(data[i][k.sekolah] || '').trim() : '',
      };
    }
  }
  return null;
}

/** Jumlah Nominal pembayaran (DP + pelunasan) untuk invoice ini. */
function totalBayar_(invoice) {
  if (!CFG.CEK_BAYAR) return 0;
  const sh = SpreadsheetApp.openById(CFG.SPREADSHEET_ID).getSheetByName(CFG.SHEET_BAYAR);
  const data = sh.getDataRange().getValues();
  const k = indeksKolom_(data[0], CFG.KOLOM_BAYAR);
  const cari = normInvoice_(invoice);
  let total = 0;
  for (let i = 1; i < data.length; i++) {
    if (normInvoice_(data[i][k.invoice]) !== cari) continue;
    const v = data[i][k.nominal];
    total += typeof v === 'number' ? v : Number(String(v).replace(/[^\d]/g, '')) || 0;
  }
  return total;
}

function bukuDiInvoice_(invoice) {
  const sh = SpreadsheetApp.openById(CFG.SPREADSHEET_ID).getSheetByName(CFG.SHEET_ITEM);
  const data = sh.getDataRange().getValues();
  const k = indeksKolom_(data[0], CFG.KOLOM_ITEM);
  const cari = normInvoice_(invoice);
  const hasil = {};
  for (let i = 1; i < data.length; i++) {
    if (normInvoice_(data[i][k.invoice]) !== cari) continue;
    if (CFG.KURIKULUM_PERANGKAT && !CFG.KURIKULUM_PERANGKAT.test(String(data[i][k.kurikulum] || ''))) continue;
    // Utamakan kolom Mapel + Kelas; bila belum cocok, tebak dari Judul.
    const key = kunciBuku_(data[i][k.mapel] + ' kelas ' + data[i][k.kelas]) || kunciBuku_(data[i][k.buku]);
    if (key) hasil[key] = true;
  }
  return Object.keys(hasil);
}

/** "Anak Islam Belajar Matematika Kelas 3" → "mtk-3"; "IPAS Kelas 5 Buku A" → "ipas-5". */
function kunciBuku_(judul) {
  const t = String(judul || '').toLowerCase();
  let mapel = '';
  if (/ipas/.test(t)) mapel = 'ipas';
  else if (/matematika|\bmtk\b/.test(t)) mapel = 'mtk';
  else if (/bahasa\s*indonesia|b\.?\s*indonesia|\bbind\b|\bbi\b/.test(t)) mapel = 'bi';
  if (!mapel) return '';
  const romawi = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6 };
  let m = t.match(/kelas\s*([1-6])\b/) || t.match(/\b(?:kls|k)\s*\.?\s*([1-6])\b/);
  let kelas = m ? Number(m[1]) : 0;
  if (!kelas) {
    const r = t.match(/kelas\s*(vi|v|iv|iii|ii|i)\b/);
    if (r) kelas = romawi[r[1]];
  }
  return kelas ? mapel + '-' + kelas : '';
}

function labelKunci_(k) {
  const p = k.split('-');
  return CFG.NAMA_MAPEL[p[0]] + ' Kelas ' + p[1];
}

function indeksKolom_(header, peta) {
  const norm = function (s) { return String(s).toLowerCase().replace(/\s+/g, ' ').trim(); };
  const h = header.map(norm);
  const out = {};
  Object.keys(peta).forEach(function (key) {
    out[key] = h.indexOf(norm(peta[key]));
    if (out[key] < 0 && key !== 'sekolah') throw new Error('Kolom "' + peta[key] + '" tidak ditemukan');
  });
  return out;
}

function normInvoice_(v) {
  return String(v || '').toUpperCase().replace(/\s+/g, '');
}

function kirimEmail_(email, pesanan, folders) {
  const daftar = folders.map(function (f) {
    return '<li><a href="https://drive.google.com/drive/folders/' + f.id + '">' + labelKunci_(f.kunci) + '</a></li>';
  }).join('');
  MailApp.sendEmail({
    to: email,
    subject: 'Akses Perangkat Ajar — Invoice ' + pesanan.invoice,
    htmlBody:
      '<p>Assalamu\'alaikum warahmatullahi wabarakatuh,</p>' +
      '<p>Jazakumullahu khairan atas pembelian buku Anak Islam Belajar' + (pesanan.sekolah ? ' untuk ' + pesanan.sekolah : '') + '. ' +
      'Folder perangkat ajar (prota, prosem, ATP, dan RPP) sudah dibagikan ke email ini:</p>' +
      '<ul>' + daftar + '</ul>' +
      '<p>Buka tautan dengan akun Google yang memakai email ini. Folder juga tampil di Google Drive, bagian "Dibagikan kepada saya".</p>' +
      '<p>Bila ada kendala, hubungi admin di WhatsApp ' + CFG.WA_ADMIN + '.</p>' +
      '<p>Wassalamu\'alaikum warahmatullahi wabarakatuh,<br>Penerbit Luqmanulhakim</p>',
    name: 'Penerbit Luqmanulhakim',
  });
}

function catat_(invoice, email, sumber, hasil, buku) {
  const ss = SpreadsheetApp.openById(CFG.SPREADSHEET_ID);
  let sh = ss.getSheetByName(CFG.SHEET_LOG);
  if (!sh) {
    sh = ss.insertSheet(CFG.SHEET_LOG);
    sh.appendRow(['Waktu', 'No Invoice', 'Email', 'Sumber', 'Buku', 'Hasil']);
    sh.setFrozenRows(1);
  }
  sh.appendRow([new Date(), invoice, email, sumber, buku, hasil]);
}

/* ---------- Uji ---------- */

/** Ganti nomor invoice di bawah dengan invoice nyata, lalu Run. Tidak membagikan folder. */
function ujiCocokkan() {
  const p = cariPesanan_('ISI_NOMOR_INVOICE');
  console.log(JSON.stringify(p));
  if (p) {
    console.log('Total bayar:', totalBayar_(p.invoice));
    console.log('Buku → folder:', bukuDiInvoice_(p.invoice));
  }
  ['Matematika kelas 3', 'IPAS kelas 5', 'Bahasa Indonesia kelas VI', 'B. Indonesia kelas Kelas 2']
    .forEach(function (j) { console.log(j, '→', kunciBuku_(j)); });
}
