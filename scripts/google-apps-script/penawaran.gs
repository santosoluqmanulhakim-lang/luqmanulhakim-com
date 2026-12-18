function doPost(e) {
  try {
    const data = JSON.parse((e.postData && e.postData.contents) || '{}');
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
    if (!templateId || !internalEmail) {
      throw new Error('TEMPLATE_DOC_ID dan INTERNAL_EMAIL harus diatur di Script Properties.');
    }
    const catalogFileId = properties.getProperty('CATALOG_PDF_FILE_ID') || '1qF_uSJv7KpI9ljii2reDDVyo0xwxDw3G';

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
      MailApp.sendEmail({
        to: email,
        bcc: internalEmail,
        subject: 'Surat Penawaran untuk ' + school,
        body: 'Assalamu’alaikum ' + contact + ',\n\nTerlampir surat pengantar penawaran dan katalog buku untuk ' + school + '.\n\nSalam,\nPenerbit Luqmanulhakim',
        attachments: [pdf, catalogPdf],
      });
    } finally {
      copy.setTrashed(true);
    }

    return output({ result: 'success' });
  } catch (error) {
    console.error(error);
    return output({ result: 'error', error: error.message || 'Gagal menyiapkan PDF.' });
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
