import type { Lang } from '@/lib/context';

export interface QrDict {
  tabs: {
    make: string;
    read: string;
  };
  make: {
    type: string;
    types: {
      text: string;
      wifi: string;
      vcard: string;
      email: string;
    };
    content: string;
    contentAria: string;
    ssid: string;
    password: string;
    security: string;
    securityOpen: string;
    hiddenNet: string;
    firstName: string;
    lastName: string;
    phone: string;
    emailField: string;
    org: string;
    website: string;
    to: string;
    subject: string;
    emailBody: string;
    emailBodyAria: string;
    ecc: string;
    margin: string;
    marginAria: string;
    pngSize: string;
    pngSizeAria: string;
    fgColor: string;
    bgColor: string;
    emptyPrompt: string;
    info: (ver: number, size: number, ecc: string, boosted: boolean, mode: string) => string;
    copyPayload: string;
    copiedPayload: string;
    copyFailed: string;
    footnote: string;
  };
  read: {
    notSupportedTitle: string;
    notSupportedBody: string;
    chooseImage: string;
    chooseImageAria: string;
    scanCamera: string;
    stopCamera: string;
    camPreviewAria: string;
    noQrFound: string;
    readError: string;
    camDenied: string;
    camUnavailable: string;
    qrAria: (n: number) => string;
    linkWarn: string;
    copy: string;
    openLink: string;
    footnote: string;
  };
}

export const qrDict: Record<Lang, QrDict> = {
  id: {
    tabs: {
      make: 'Buat QR',
      read: 'Baca QR',
    },
    make: {
      type: 'Jenis',
      types: {
        text: 'Teks / URL',
        wifi: 'WiFi',
        vcard: 'Kontak (vCard)',
        email: 'Email',
      },
      content: 'Isi',
      contentAria: 'Isi QR',
      ssid: 'SSID',
      password: 'Password',
      security: 'Keamanan',
      securityOpen: 'Terbuka',
      hiddenNet: 'Jaringan tersembunyi',
      firstName: 'Nama depan',
      lastName: 'Nama belakang',
      phone: 'Telepon',
      emailField: 'Email',
      org: 'Organisasi',
      website: 'Situs web',
      to: 'Kepada',
      subject: 'Subjek',
      emailBody: 'Isi',
      emailBodyAria: 'Isi email',
      ecc: 'Koreksi error',
      margin: 'Margin',
      marginAria: 'Margin (modul)',
      pngSize: 'Ukuran PNG',
      pngSizeAria: 'Ukuran PNG (px)',
      fgColor: 'Warna kode',
      bgColor: 'Warna latar',
      emptyPrompt: 'Isi data untuk membuat QR.',
      info: (ver, size, ecc, boosted, mode) =>
        `Versi ${ver} (${size}×${size} modul), koreksi error ${ecc}${boosted ? ' (dinaikkan otomatis karena masih muat)' : ''}, mode ${
          mode === 'byte' ? 'byte (UTF-8)' : mode === 'numeric' ? 'numerik' : 'alfanumerik'
        }.`,
      copyPayload: 'Salin isi',
      copiedPayload: 'Isi disalin',
      copyFailed: 'Gagal menyalin',
      footnote: 'Dibuat sepenuhnya di browser Anda. Isi QR (termasuk password WiFi) tidak dikirim ke mana pun. Jangan tempel data rahasia di QR yang akan dipublikasikan.',
    },
    read: {
      notSupportedTitle: 'Pembacaan QR belum didukung browser ini.',
      notSupportedBody: 'Fitur ini memakai BarcodeDetector bawaan browser (Chrome/Edge di Android, Windows, macOS; Safari 17+ sebagian). Firefox dan Chromium di Linux belum menyediakannya. Pembuatan QR tetap berfungsi di semua browser.',
      chooseImage: 'Pilih gambar',
      chooseImageAria: 'Pilih gambar berisi QR',
      scanCamera: 'Pindai dengan kamera',
      stopCamera: 'Hentikan kamera',
      camPreviewAria: 'Pratinjau kamera',
      noQrFound: 'Tidak ada QR yang terdeteksi di gambar ini.',
      readError: 'Gambar tidak bisa dibaca. Pastikan berkas adalah gambar (PNG/JPEG/WebP).',
      camDenied: 'Izin kamera ditolak. Aktifkan izin kamera untuk situs ini di pengaturan browser.',
      camUnavailable: 'Kamera tidak tersedia.',
      qrAria: (n) => `Isi QR ${n}`,
      linkWarn: 'QR ini berisi tautan. Periksa alamatnya sebelum membuka; QR bisa dipakai untuk phishing.',
      copy: 'Salin',
      openLink: 'Buka tautan',
      footnote: 'Gambar dan video kamera diproses di perangkat Anda dan tidak diunggah.',
    },
  },
  en: {
    tabs: {
      make: 'Generate QR',
      read: 'Scan QR',
    },
    make: {
      type: 'Type',
      types: {
        text: 'Text / URL',
        wifi: 'WiFi',
        vcard: 'Contact (vCard)',
        email: 'Email',
      },
      content: 'Content',
      contentAria: 'QR Content',
      ssid: 'SSID',
      password: 'Password',
      security: 'Security',
      securityOpen: 'Open (No password)',
      hiddenNet: 'Hidden network',
      firstName: 'First name',
      lastName: 'Last name',
      phone: 'Phone',
      emailField: 'Email',
      org: 'Organization',
      website: 'Website',
      to: 'To',
      subject: 'Subject',
      emailBody: 'Body',
      emailBodyAria: 'Email body',
      ecc: 'Error correction',
      margin: 'Margin',
      marginAria: 'Margin (modules)',
      pngSize: 'PNG size',
      pngSizeAria: 'PNG size (px)',
      fgColor: 'Code color',
      bgColor: 'Background color',
      emptyPrompt: 'Enter data to generate QR code.',
      info: (ver, size, ecc, boosted, mode) =>
        `Version ${ver} (${size}×${size} modules), error correction ${ecc}${boosted ? ' (boosted automatically)' : ''}, mode ${
          mode === 'byte' ? 'byte (UTF-8)' : mode === 'numeric' ? 'numeric' : 'alphanumeric'
        }.`,
      copyPayload: 'Copy payload',
      copiedPayload: 'Payload copied',
      copyFailed: 'Failed to copy',
      footnote: 'Generated entirely in your browser. QR content (including WiFi credentials) is never sent to any server. Avoid placing secrets in public codes.',
    },
    read: {
      notSupportedTitle: 'QR reading is not supported by this browser.',
      notSupportedBody: 'This feature uses the native BarcodeDetector API (Chrome/Edge on Android, Windows, macOS; partial Safari 17+). Firefox and Linux Chromium do not support it yet. QR generation works in all browsers.',
      chooseImage: 'Choose image',
      chooseImageAria: 'Choose image file containing QR',
      scanCamera: 'Scan with camera',
      stopCamera: 'Stop camera',
      camPreviewAria: 'Camera preview',
      noQrFound: 'No QR code detected in this image.',
      readError: 'Unable to decode image. Please ensure the file is an image (PNG/JPEG/WebP).',
      camDenied: 'Camera permission denied. Please allow camera access in browser settings.',
      camUnavailable: 'Camera is unavailable.',
      qrAria: (n) => `QR content ${n}`,
      linkWarn: 'This QR contains a link. Inspect the URL before opening; QR codes can be used for phishing.',
      copy: 'Copy',
      openLink: 'Open link',
      footnote: 'Images and camera video are processed locally on your device and never uploaded.',
    },
  },
};
