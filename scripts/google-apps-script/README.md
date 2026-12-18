# Otomatisasi PDF penawaran

Google Docs template dipakai sebagai surat pengantar: Apps Script menyalinnya, mengganti placeholder, lalu mengekspornya sebagai PDF. PDF surat pengantar dan katalog buku dikirim bersama sebagai dua lampiran, dengan alamat internal sebagai BCC.

## Siapkan template Google Docs

Masukkan placeholder berikut di dokumen. Ejaan placeholder harus persis:

- `{{NAMA_SEKOLAH}}`
- `{{ALAMAT}}`
- `{{PENANGGUNG_JAWAB}}`
- `{{WHATSAPP}}`
- `{{EMAIL}}`
- `{{TANGGAL}}`
- `{{NO_SURAT}}`

Letakkan setiap placeholder utuh dalam satu paragraf atau satu bagian teks; jangan memisahkan karakter placeholder dengan format teks yang berbeda.

Nomor surat diisi otomatis dengan format `ddMM/SPB/Penerbit/4-digit-terakhir-WhatsApp/yyyy`, contohnya `1812/SPB/Penerbit/7890/2026`.

## Deploy Apps Script

1. Buat project di [script.google.com](https://script.google.com) dan salin isi `penawaran.gs`.
2. Di **Project Settings → Script Properties**, tambahkan:
   - `TEMPLATE_DOC_ID`: ID dokumen Google Docs template.
   - `INTERNAL_EMAIL`: `luqmaanulhakiim@gmail.com`.
   - `SHARED_SECRET`: rahasia acak yang sama dengan secret Cloudflare.
   - `SHEET_ID`: ID spreadsheet untuk mencatat pengajuan.
   - `CATALOG_PDF_FILE_ID` (opsional): ID PDF katalog di Google Drive. Jika tidak diatur, skrip memakai katalog yang saat ini digunakan situs.
3. Pilih fungsi `authorizeSpreadsheet` dari dropdown editor Apps Script, klik **Run**, lalu berikan izin Google Sheets yang diminta. Fungsi ini hanya membuka spreadsheet untuk otorisasi; tidak mengirim email.
4. Pilih **Deploy → Manage deployments → Edit** (atau **New deployment**), pilih versi terbaru, set **Execute as: Me** dan **Who has access: Anyone**, lalu deploy dan berikan izin Google Drive serta pengiriman email jika diminta.
5. Simpan URL Web App hasil deploy sebagai secret Pages `PENAWARAN_SCRIPT_URL`.

Akun Google yang men-deploy Apps Script harus memiliki akses ke PDF katalog di Drive. ID katalog bawaan: `1qF_uSJv7KpI9ljii2reDDVyo0xwxDw3G`.
Pengajuan dicatat pada tab `Pengajuan Penawaran` di spreadsheet tersebut. Jika tab belum ada, skrip membuatnya beserta baris header.
Jangan jalankan `doPost` dengan tombol **Run** di editor; fungsi ini membutuhkan event POST dari URL Web App. Uji dengan mengirim formulir dari situs.

## Konfigurasi Cloudflare Pages

Jalankan dari terminal di folder repo. Jika belum terhubung ke Cloudflare, login dulu dengan `npx wrangler login`. Tambahkan secrets ke project Pages `luqmanulhakim-com`:

```powershell
npx wrangler pages secret put PENAWARAN_SCRIPT_URL --project-name luqmanulhakim-com
npx wrangler pages secret put PENAWARAN_SHARED_SECRET --project-name luqmanulhakim-com
```

Masukkan URL Web App saat diminta untuk secret pertama. Untuk secret kedua, gunakan nilai yang sama dengan Script Property `SHARED_SECRET`. Gunakan juga secret `IP_SALT` yang sudah dipakai project ini untuk hashing alamat IP. Jika memakai Preview, tambahkan secrets yang sama ke environment Preview melalui pengaturan Pages.

## Uji lokal

`npm run preview` hanya menyajikan halaman statis dan tidak menjalankan Pages Functions. Untuk mencoba formulir, isi `.dev.vars` (file ini diabaikan Git) dengan URL Web App dan secret yang sama seperti di atas:

```text
PENAWARAN_SCRIPT_URL=https://script.google.com/macros/s/ID_DEPLOYMENT/exec
PENAWARAN_SHARED_SECRET=secret-yang-sama-dengan-apps-script
```

Lalu jalankan migrasi D1 lokal dan server Pages:

```powershell
npm run db:migrate:local
npm run cf:dev
```

Form lokal akan benar-benar mengirim email melalui Apps Script; gunakan alamat email uji yang Anda miliki.

Setelah deploy perubahan, terapkan migrasi D1 untuk tabel batas permintaan:

```powershell
npm run db:migrate
```

Form membatasi maksimal lima permintaan per alamat IP per hari. Apps Script memakai kuota pengiriman email akun Google yang menjalankannya.
