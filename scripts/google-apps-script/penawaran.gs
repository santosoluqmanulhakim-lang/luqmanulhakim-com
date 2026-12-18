function doPost(e) {
  try {
    if (!e || !e.postData || typeof e.postData.contents !== 'string') {
      throw new Error('doPost harus dipanggil melalui POST ke URL Web App, bukan dijalankan langsung dari editor.');
    }
    const data = JSON.parse(e.postData.contents || '{}');
    const properties = PropertiesService.getScriptProperties();
    const expectedSecret = properties.getProperty('SHARED_SECRET');
    if (!expectedSecret || data.sharedSecret !== expectedSecret) {
      return output({ result: 'error', error: 'Permintaan tidak terotorisasi.' });
    }

    const school = requiredText(data.namaSekolah, 120);
    const address = requiredText(data.alamat, 500);
    const contact = requiredText(data.penanggungJawab, 120);
    const whatsapp = requiredText(data.whatsapp, 20);
    const email = requiredText(data.email, 254);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Alamat email tidak valid.');
    }
    const digitWhatsapp = whatsapp.replace(/\D/g, '');
    if (digitWhatsapp.length < 8 || digitWhatsapp.length > 15) {
      throw new Error('Nomor WhatsApp tidak valid.');
    }

    const now = new Date();
    const timezone = Session.getScriptTimeZone();
    const nomorSurat = Utilities.formatDate(now, timezone, 'ddMM')
      + '/SPB/Penerbit/'
      + digitWhatsapp.slice(-4)
      + '/'
      + Utilities.formatDate(now, timezone, 'yyyy');

    const templateId = properties.getProperty('TEMPLATE_DOC_ID');
    const internalEmail = properties.getProperty('INTERNAL_EMAIL');
    const sheetId = properties.getProperty('SHEET_ID');
    if (!templateId || !internalEmail || !sheetId) {
      throw new Error('TEMPLATE_DOC_ID, INTERNAL_EMAIL, dan SHEET_ID harus diatur di Script Properties.');
    }
    const catalogFileId = properties.getProperty('CATALOG_PDF_FILE_ID') || '1qF_uSJv7KpI9ljii2reDDVyo0xwxDw3G';
    const sheet = getSubmissionSheet(sheetId);

    const copy = DriveApp.getFileById(templateId).makeCopy('Penawaran - ' + school);
    try {
      const document = DocumentApp.openById(copy.getId());
      const replacements = {
        '{{NAMA_SEKOLAH}}': school,
        '{{ALAMAT}}': address,
        '{{PENANGGUNG_JAWAB}}': contact,
        '{{WHATSAPP}}': whatsapp,
        '{{EMAIL}}': email,
        '{{TANGGAL}}': Utilities.formatDate(now, timezone, 'dd MMMM yyyy'),
        '{{NO_SURAT}}': nomorSurat,
      };

      Object.keys(replacements).forEach(function (placeholder) {
        const replacement = replacements[placeholder]
          .replace(/\\/g, '\\\\')
          .replace(/\$/g, '\\$');
        const pattern = placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        document.getBody().replaceText(pattern, replacement);
        const header = document.getHeader();
        const footer = document.getFooter();
        if (header) header.replaceText(pattern, replacement);
        if (footer) footer.replaceText(pattern, replacement);
      });
      document.saveAndClose();

      const pdf = DriveApp.getFileById(copy.getId())
        .getAs(MimeType.PDF)
        .setName('Penawaran - ' + school + '.pdf');
      const catalogPdf = DriveApp.getFileById(catalogFileId)
        .getBlob()
        .setName('Katalog Penerbit Luqmanulhakim.pdf');
      const row = recordSubmission(sheet, [now, nomorSurat, school, address, contact, whatsapp, email, 'Menunggu pengiriman']);
      try {
        MailApp.sendEmail({
          to: email,
          bcc: internalEmail,
          subject: 'Surat Penawaran untuk ' + school,
          body: 'Assalamu’alaikum wa rohmatullohi wa barokaatuh ' + contact + ',\n\n' +
            'Terlampir surat pengantar penawaran dan katalog buku untuk ' + school + '.\n\n' +
            'Jazaakumullohu khoiron, baarokallohu fiikum.\n\n' +
            'Wassalamu’alaikum wa rohmatullohi wa barokaatuh,\n' +
            'Penerbit Luqmanulhakim',
          attachments: [pdf, catalogPdf],
        });
      } catch (emailError) {
        try {
          sheet.getRange(row, 8).setValue('Gagal mengirim');
        } catch (sheetError) {
          console.error('Gagal memperbarui status pengiriman di Sheet:', sheetError);
        }
        throw emailError;
      }

      try {
        sheet.getRange(row, 8).setValue('Terkirim');
      } catch (sheetError) {
        console.error('Email terkirim, tetapi status Sheet gagal diperbarui:', sheetError);
        return output({
          result: 'success',
          warning: 'Email berhasil dikirim, tetapi status pada Google Sheets belum dapat diperbarui.',
        });
      }
    } finally {
      copy.setTrashed(true);
    }

    return output({ result: 'success' });
  } catch (error) {
    console.error(error);
    return output({ result: 'error', error: error.message || 'Gagal menyiapkan PDF.' });
  }
}

function getSubmissionSheet(sheetId) {
  const spreadsheet = SpreadsheetApp.openById(sheetId);
  const sheetName = 'Pengajuan Penawaran';
  const headers = [
    'Waktu',
    'Nomor Surat',
    'Nama Sekolah',
    'Alamat',
    'Penanggung Jawab',
    'WhatsApp',
    'Email',
    'Status',
  ];
  const sheet = spreadsheet.getSheetByName(sheetName) || spreadsheet.insertSheet(sheetName);

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  } else {
    const existingHeaders = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    if (headers.some(function (header, index) { return existingHeaders[index] !== header; })) {
      throw new Error('Baris pertama tab "Pengajuan Penawaran" tidak sesuai dengan format kolom yang diperlukan.');
    }
  }
  return sheet;
}

function authorizeSpreadsheet() {
  const sheetId = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!sheetId) throw new Error('SHEET_ID harus diatur di Script Properties.');
  SpreadsheetApp.openById(sheetId).getSheets();
}

function recordSubmission(sheet, values) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const row = sheet.getLastRow() + 1;
    const safeValues = values.map(function (value) {
      if (typeof value !== 'string') return value;
      return /^[\s]*[=+\-@]/.test(value) ? "'" + value : value;
    });
    sheet.getRange(row, 1, 1, safeValues.length).setValues([safeValues]);
    return row;
  } finally {
    lock.releaseLock();
  }
}

function requiredText(value, maxLength) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) {
    throw new Error('Data permintaan tidak valid.');
  }
  return value.trim();
}

function output(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
