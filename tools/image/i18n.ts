import type { Lang } from '@/lib/context';

export interface ImageDict {
  tabs: {
    compress: string;
    base64: string;
    exif: string;
  };
  compress: {
    dropLabel: string;
    dropHint: string;
    format: string;
    formats: {
      webp: string;
      jpeg: string;
      png: string;
    };
    quality: string;
    maxW: string;
    maxWAria: string;
    maxH: string;
    maxHAria: string;
    bgTransparent: string;
    bgTransparentAria: string;
    reprocess: string;
    colFile: string;
    colOrig: string;
    colResult: string;
    processing: string;
    notSmallerNote: string;
    tooLargeErr: string;
    unsupportedFmtErr: (fmt: string) => string;
    notAnImageErr: string;
    nonImageSkipped: (n: number) => string;
    fileExceedsMax: (max: string) => string;
    totalSummary: (orig: string, after: string, pct: number) => string;
    downloadZip: string;
    clear: string;
    footnote: string;
  };
  base64: {
    imgToB64: string;
    dropLabel: string;
    tooLargeErr: string;
    fileSummary: (name: string, orig: string, b64Len: string) => string;
    dataUriPrefix: string;
    copy: string;
    copied: string;
    b64ToImg: string;
    b64Placeholder: string;
    detected: (type: string, mime: string, size: string, hadPrefix: boolean) => string;
    svgWarn: string;
    download: string;
  };
  exif: {
    dropLabel: string;
    supportedOnly: string;
    gpsFound: (lat: number, lon: number, alt?: number) => string;
    noExif: string;
    colTag: string;
    colValue: string;
    preserveOrientation: string;
    stripAndDownload: string;
    removedMsg: (removed: string[], orig: string, clean: string) => string;
    noMetadataFound: string;
    footnote: string;
  };
}

export const imageDict: Record<Lang, ImageDict> = {
  id: {
    tabs: {
      compress: 'Kompres & ubah ukuran',
      base64: 'Base64',
      exif: 'Metadata (EXIF)',
    },
    compress: {
      dropLabel: 'Pilih gambar',
      dropHint: '(klik, seret, atau tempel dengan Ctrl/Cmd+V)',
      format: 'Format',
      formats: {
        webp: 'WebP',
        jpeg: 'JPEG',
        png: 'PNG (tanpa kehilangan)',
      },
      quality: 'Kualitas',
      maxW: 'Lebar maks',
      maxWAria: 'Lebar maksimum (px, 0 = bebas)',
      maxH: 'Tinggi maks',
      maxHAria: 'Tinggi maksimum (px, 0 = bebas)',
      bgTransparent: 'Latar transparan',
      bgTransparentAria: 'Warna latar untuk area transparan',
      reprocess: 'Terapkan ulang',
      colFile: 'Berkas',
      colOrig: 'Asli',
      colResult: 'Hasil',
      processing: 'memproses…',
      notSmallerNote: 'Hasil tidak lebih kecil dari aslinya; mungkin lebih baik memakai berkas asli.',
      tooLargeErr: 'Gambar terlalu besar (> 100 megapiksel).',
      unsupportedFmtErr: (fmt) => `Browser ini tidak bisa menghasilkan ${fmt.toUpperCase()}. Pilih format lain.`,
      notAnImageErr: 'Berkas tidak bisa dibaca sebagai gambar.',
      nonImageSkipped: (n) => `${n} berkas dilewati`,
      fileExceedsMax: (max) => `Berkas > ${max}.`,
      totalSummary: (orig, after, pct) => `Total ${orig} → ${after} (${pct}%)`,
      downloadZip: 'Unduh semua (ZIP)',
      clear: 'Kosongkan',
      footnote: 'Semua diproses di browser Anda; gambar tidak diunggah. Mengubah ukuran/format memakai canvas, sehingga metadata (EXIF, termasuk lokasi GPS) otomatis hilang dan rotasi EXIF diterapkan ke piksel. JPEG dan WebP bersifat lossy; PNG tanpa kehilangan tetapi sering lebih besar untuk foto.',
    },
    base64: {
      imgToB64: 'Gambar → Base64',
      dropLabel: 'Pilih gambar',
      tooLargeErr: 'Berkas > 10 MB; Base64 membengkak ±33% dan akan berat.',
      fileSummary: (name, orig, b64Len) => `${name || 'gambar tempel'} · ${orig} → ${b64Len} teks`,
      dataUriPrefix: 'Sertakan awalan data URI',
      copy: 'Salin',
      copied: 'Disalin',
      b64ToImg: 'Base64 / data URI → Gambar',
      b64Placeholder: 'data:image/png;base64,iVBORw0...',
      detected: (type, mime, size, hadPrefix) => `Terdeteksi: ${type || 'bukan gambar/PDF yang dikenal'} · ${mime} · ${size}${hadPrefix ? '' : ' · tanpa awalan data URI'}`,
      svgWarn: 'SVG tidak ditampilkan karena bisa memuat skrip. Unduh dan periksa dulu.',
      download: 'Unduh',
    },
    exif: {
      dropLabel: 'Pilih foto JPEG/PNG',
      supportedOnly: 'Hanya JPEG dan PNG yang didukung untuk penghapusan metadata tanpa kompres ulang. Untuk format lain, pakai tab Kompres (hasil canvas tidak membawa metadata).',
      gpsFound: (lat, lon, alt) => `Foto ini memuat lokasi GPS: ${lat}, ${lon}${alt !== undefined ? ` (ketinggian ${alt} m)` : ''}. Siapa pun yang menerima berkas ini bisa melihatnya.`,
      noExif: 'Tidak ada EXIF pada berkas ini.',
      colTag: 'Tag',
      colValue: 'Nilai',
      preserveOrientation: 'Pertahankan orientasi (agar foto tidak terputar)',
      stripAndDownload: 'Hapus metadata & unduh',
      removedMsg: (removed, orig, clean) => `Dibuang: ${removed.join(', ')}. ${orig} → ${clean}. Piksel tidak diubah (tanpa kompres ulang).`,
      noMetadataFound: 'Tidak ada metadata yang ditemukan; berkas disimpan apa adanya.',
      footnote: 'Penghapusan dilakukan dengan membuang segmen metadata dari berkas, tanpa mengompres ulang, jadi kualitas piksel tetap identik. Yang dibuang: EXIF, XMP, IPTC, komentar (JPEG); teks, EXIF, dan waktu ubah (PNG). Profil warna ICC dipertahankan.',
    },
  },
  en: {
    tabs: {
      compress: 'Compress & resize',
      base64: 'Base64',
      exif: 'Metadata (EXIF)',
    },
    compress: {
      dropLabel: 'Choose images',
      dropHint: '(click, drag & drop, or paste with Ctrl/Cmd+V)',
      format: 'Format',
      formats: {
        webp: 'WebP',
        jpeg: 'JPEG',
        png: 'PNG (lossless)',
      },
      quality: 'Quality',
      maxW: 'Max width',
      maxWAria: 'Maximum width (px, 0 = unlimited)',
      maxH: 'Max height',
      maxHAria: 'Maximum height (px, 0 = unlimited)',
      bgTransparent: 'Transparent background',
      bgTransparentAria: 'Background color for transparent areas',
      reprocess: 'Reprocess',
      colFile: 'File',
      colOrig: 'Original',
      colResult: 'Result',
      processing: 'processing…',
      notSmallerNote: 'Result is not smaller than original; keeping the original file might be preferable.',
      tooLargeErr: 'Image too large (> 100 megapixels).',
      unsupportedFmtErr: (fmt) => `This browser cannot generate ${fmt.toUpperCase()}. Please select another format.`,
      notAnImageErr: 'File could not be parsed as an image.',
      nonImageSkipped: (n) => `${n} non-image file${n === 1 ? '' : 's'} skipped`,
      fileExceedsMax: (max) => `File > ${max}.`,
      totalSummary: (orig, after, pct) => `Total ${orig} → ${after} (${pct}%)`,
      downloadZip: 'Download all (ZIP)',
      clear: 'Clear all',
      footnote: 'Processed entirely in your browser; images are never uploaded. Resizing and converting use canvas, which automatically strips EXIF metadata (including GPS coordinates) and applies orientation. JPEG and WebP are lossy; PNG is lossless but often larger for photos.',
    },
    base64: {
      imgToB64: 'Image → Base64',
      dropLabel: 'Choose image',
      tooLargeErr: 'File > 10 MB; Base64 expands by ±33% and may cause browser slowdown.',
      fileSummary: (name, orig, b64Len) => `${name || 'pasted image'} · ${orig} → ${b64Len} text`,
      dataUriPrefix: 'Include data URI scheme prefix',
      copy: 'Copy',
      copied: 'Copied',
      b64ToImg: 'Base64 / data URI → Image',
      b64Placeholder: 'data:image/png;base64,iVBORw0...',
      detected: (type, mime, size, hadPrefix) => `Detected: ${type || 'unknown image/PDF'} · ${mime} · ${size}${hadPrefix ? '' : ' · without data URI prefix'}`,
      svgWarn: 'SVG preview is hidden because SVGs may execute embedded scripts. Download and verify first.',
      download: 'Download',
    },
    exif: {
      dropLabel: 'Choose JPEG/PNG photo',
      supportedOnly: 'Only JPEG and PNG are supported for lossless metadata removal without re-encoding. For other formats, use Compress tab.',
      gpsFound: (lat, lon, alt) => `This photo contains GPS coordinates: ${lat}, ${lon}${alt !== undefined ? ` (altitude ${alt} m)` : ''}. Anyone with this file can view this location.`,
      noExif: 'No EXIF metadata found in this file.',
      colTag: 'Tag',
      colValue: 'Value',
      preserveOrientation: 'Preserve orientation (prevents unintentional rotation)',
      stripAndDownload: 'Strip metadata & download',
      removedMsg: (removed, orig, clean) => `Stripped: ${removed.join(', ')}. ${orig} → ${clean}. Pixels untouched (no re-compression).`,
      noMetadataFound: 'No metadata found; file saved intact.',
      footnote: 'Metadata is removed by stripping binary segments directly from the file without re-compressing, keeping pixel quality identical. Removed: EXIF, XMP, IPTC, comments (JPEG); text chunks, EXIF, timestamps (PNG). ICC color profiles are preserved.',
    },
  },
};
