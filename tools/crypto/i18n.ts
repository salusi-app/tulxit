import { useApp, type Lang } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';

export type CryptoDict = {
  notice: string;
  tabSym: string;
  tabAsym: string;
  tabKdf: string;
  file: string;
  fileLabel: string;
  detach: string;
  download: string;
  result: string;
  byte: string;
  byteUnit: string;
  bytes: string;
  bytesUnit: string;
  outputFmtAria: string;
  inputGeneral: string;
  inputLabel: string;
  clear: string;
  clearBtn: string;
  random: string;
  randomBtn: string;
  processing: string;
  computing: string;
  generating: string;
  algorithm: string;
  uppercase: string;
  computeAll: string;
  weak: string;
  weakBadge: string;
  failed: string;
  failPrefix: string;
  fmts: Record<string, string>;
  fmtText: string;
  hashNotice: string;
  hashGenerate: string;
  hashVerify: string;
  hashExpected: string;
  hashExpectedPlaceholder: string;
  hashExpectedFmt: string;
  hashComputed: string;
  hashMatch: string;
  hashMismatch: string;
  hashVerifyNotice: string;
  hashForHmac: string;
  keyFormat: string;
  secretKey: string;
  hmacKeyPlaceholder: string;
  messageGeneral: string;
  messageInput: string;
  hmacNotice: string;
  hmacGenerate: string;
  hmacVerify: string;
  hmacExpected: string;
  hmacExpectedPlaceholder: string;
  hmacExpectedFmt: string;
  hmacComputed: string;
  hmacMatch: string;
  hmacMismatch: string;
  hmacVerifyNotice: string;
  hmacWeakSuffix: string;
  hmacWarnSuffix: (alg: string) => string;
  keySource: string;
  rawKey: string;
  passphrasePbkdf2: string;
  opensslFormat: string;
  aesKeySize: string;
  keyWithHint: (h: string) => string;
  ivNonce: (len: number, enc: boolean) => string;
  saltOpenSsl: string;
  saltHex: string;
  pbkdf2Iter: string;
  pbkdf2Hash: string;
  opensslKdf: string;
  opensslKdfPbkdf2: string;
  opensslKdfMd5: string;
  advancedParams: string;
  padding: string;
  pkcs7: string;
  zeroPadding: string;
  noPadding: string;
  aad: string;
  prefixIvLabel: (enc: boolean) => string;
  plaintextInput: string;
  ciphertextInput: string;
  plaintext: string;
  ciphertext: string;
  plainLabel: string;
  cipherLabel: string;
  encrypt: string;
  encryptBtn: string;
  decrypt: string;
  decryptBtn: string;
  javaOpenSslCompat: string;
  keyKind: string;
  modulusSize: string;
  curve: string;
  curveLabel: string;
  hash: string;
  hashLabel: string;
  modulus4096: string;
  generateKeyPair: string;
  generateKeyPairBtn: string;
  privKeyWarning: string;
  privKeyNotice: string;
  pubKeyPem: string;
  privKeyPem: string;
  pubKeyJwk: string;
  privKeyJwk: string;
  oaepHash: string;
  oaepHashLabel: string;
  oaepPubKey: string;
  oaepPrivKey: string;
  oaepKeyLabel: (pub: boolean) => string;
  rsaNotice: string;
  saltLenByte: string;
  saltLenLabel: string;
  sigFormat: string;
  sigFormatLabel: string;
  sigKeyLabel: (priv: boolean) => string;
  sigValid: string;
  sigInvalid: string;
  message: string;
  messageLabel: string;
  signature: string;
  sigLabel: string;
  signatureInput: string;
  sigInputLabel: string;
  signAction: string;
  signBtn: string;
  verifyAction: string;
  verifyBtn: string;
  yourPrivKey: string;
  peerPubKey: string;
  calcSharedSecret: string;
  sharedSecretHex: string;
  ecdhNotice: string;
  tabKeygen: string;
  tabSign: string;
  tabOaepEnc: string;
  tabOaepDec: string;
  tabSignPriv: string;
  tabVerifyPub: string;
  matchPw: string;
  noMatchPw: string;
  bcryptCostRounds: (cost: number) => string;
  bcryptRounds: (cost: number) => string;
  bcryptTooLong: string;
  createHash: string;
  createHashBtn: string;
  bcryptHash: string;
  bcryptHashLabel: string;
  verification: string;
  verificationHead: string;
  hashToCheck: string;
  verifyPw: string;
  verifyPwBtn: string;
  bcryptNotice: string;
  memoryKiB: string;
  memKib: string;
  iterationsT: string;
  iterT: string;
  parallelismP: string;
  parP: string;
  hashLenBytes: string;
  createArgon2Hash: string;
  createArgon2Btn: string;
  argon2HashLabel: string;
  argon2Notice: string;
  scryptN: string;
  nPowerTwo: string;
  outputLenBytes: string;
  outLenBytes: string;
  calcScrypt: string;
  computeScryptBtn: string;
  scryptResultHex: string;
  scryptNotice: string;
  kindType: string;
  typeLabel: string;
  swap: string;
  swapBtn: string;
  swapTitle: string;
  pasteHere: string;
  pasteHerePlaceholder: string;
  rot13Warn: string;
  encNotice: string;
  encodingNotice: string;
  jwtToken: string;
  jwtTokenLabel: string;
  jwtNoneWarn: string;
  claims: string;
  claimHead: string;
  timeUtc: string;
  timeUtcHead: string;
  status: string;
  statusHead: string;
  jwtDecodeNotice: string;
  secretFormat: string;
  pubKeyForAlg: (alg: string) => string;
  jwtValid: (alg: string) => string;
  jwtInvalid: string;
  jwtVerifyNotice: string;
  jwtSecretShortWarn: string;
  createToken: string;
  createTokenBtn: string;
  tabJwtDecode: string;
  tabJwtVerify: string;
  tabJwtGenerate: string;
};

export const dict: Record<Lang, CryptoDict> = {
  id: {
    notice: '🔒 Semua dihitung di browser Anda. Kunci, password, dan teks tidak dikirim ke server dan tidak disimpan ke riwayat atau penyimpanan lokal.',
    tabSym: 'Enkripsi simetris',
    tabAsym: 'Asimetris',
    tabKdf: 'Password / KDF',
    file: 'File',
    fileLabel: 'File',
    detach: 'Lepas',
    download: 'Unduh',
    result: 'Hasil',
    byte: 'byte',
    byteUnit: 'byte',
    bytes: 'byte',
    bytesUnit: 'byte',
    outputFmtAria: 'Format keluaran',
    inputGeneral: 'Input (teks atau file)',
    inputLabel: 'Input (teks atau file)',
    clear: 'Bersihkan',
    clearBtn: 'Bersihkan',
    random: 'Acak',
    randomBtn: 'Acak',
    processing: 'Memproses…',
    computing: 'Menghitung…',
    generating: 'Membuat…',
    algorithm: 'Algoritma',
    uppercase: 'Huruf besar',
    computeAll: 'Hitung semua algoritma',
    weak: 'lemah',
    weakBadge: 'lemah',
    failed: 'gagal: ',
    failPrefix: 'gagal: ',
    fmts: { utf8: 'Teks', hex: 'Hex', base64: 'Base64', base64url: 'Base64URL' },
    fmtText: 'Teks',
    hashNotice: 'SHA-3 dan BLAKE2b ditulis tanpa library dan memakai BigInt, jadi file di atas beberapa MB terasa lambat. BLAKE3 memuat modul WASM saat pertama dipilih.',
    hashGenerate: 'Buat Hash',
    hashVerify: 'Verifikasi',
    hashExpected: 'Hash yang diharapkan',
    hashExpectedPlaceholder: 'tempel hash (boleh berawalan sha256=)',
    hashExpectedFmt: 'Format hash',
    hashComputed: 'Hash terhitung (hex)',
    hashMatch: 'Hash VALID: cocok dengan input dan algoritma.',
    hashMismatch: 'Hash TIDAK cocok: input, algoritma, atau format berbeda.',
    hashVerifyNotice: 'Hash bersifat satu arah (tidak bisa didekripsi). Verifikasi menghitung ulang hash dari input lalu membandingkannya dalam waktu tetap.',
    hashForHmac: 'Hash untuk HMAC',
    keyFormat: 'Format kunci',
    secretKey: 'Kunci rahasia',
    hmacKeyPlaceholder: 'kunci HMAC',
    messageGeneral: 'Pesan (teks atau file)',
    messageInput: 'Pesan (teks atau file)',
    hmacNotice: 'CRC32 tidak ditawarkan untuk HMAC karena bukan hash kriptografi. Kunci tidak disimpan ke mana pun.',
    hmacGenerate: 'Buat HMAC',
    hmacVerify: 'Verifikasi',
    hmacExpected: 'HMAC yang diharapkan',
    hmacExpectedPlaceholder: 'tempel HMAC (boleh berawalan sha256=)',
    hmacExpectedFmt: 'Format HMAC',
    hmacComputed: 'HMAC hasil hitung (hex)',
    hmacMatch: 'HMAC VALID: cocok dengan pesan dan kunci.',
    hmacMismatch: 'HMAC TIDAK cocok: pesan, kunci, algoritma hash, atau format berbeda.',
    hmacVerifyNotice: 'HMAC itu satu arah (tidak bisa didekripsi). Verifikasi menghitung ulang HMAC dari pesan + kunci lalu membandingkannya dengan waktu tetap.',
    hmacWeakSuffix: 'masih umum dipakai, tetapi pilih SHA-256+ untuk sistem baru.',
    hmacWarnSuffix: (alg: string) => ` (HMAC-${alg} masih umum dipakai, tetapi pilih SHA-256+ untuk sistem baru.)`,
    keySource: 'Sumber kunci',
    rawKey: 'Kunci mentah',
    passphrasePbkdf2: 'Passphrase (PBKDF2)',
    opensslFormat: 'Format OpenSSL (Salted__)',
    aesKeySize: 'Ukuran kunci AES',
    keyWithHint: (h: string) => `Kunci (${h})`,
    ivNonce: (len: number, enc: boolean) => `IV / nonce (${len} byte${enc ? ', kosong = acak' : ''})`,
    saltOpenSsl: 'Salt 8 byte hex (kosong = acak saat enkripsi)',
    saltHex: 'Salt (hex)',
    pbkdf2Iter: 'Iterasi PBKDF2',
    pbkdf2Hash: 'Hash PBKDF2',
    opensslKdf: 'Penurunan kunci OpenSSL',
    opensslKdfPbkdf2: '-pbkdf2 (SHA-256, disarankan)',
    opensslKdfMd5: 'Bawaan lama (MD5, lemah)',
    advancedParams: 'Parameter lanjutan: padding, AAD, posisi IV',
    padding: 'Padding',
    pkcs7: 'PKCS#7 (= PKCS5Padding di Java)',
    zeroPadding: 'Zero padding',
    noPadding: 'Tanpa padding',
    aad: 'AAD (data tambahan terautentikasi, teks)',
    prefixIvLabel: (enc: boolean) => `IV di depan data (${enc ? 'IV || ciphertext' : 'baca IV dari depan input'})`,
    plaintextInput: 'Plaintext (teks atau file)',
    ciphertextInput: 'Ciphertext (Base64/Hex atau file)',
    plaintext: 'Plaintext',
    ciphertext: 'Ciphertext',
    plainLabel: 'Plaintext',
    cipherLabel: 'Ciphertext',
    encrypt: 'Enkripsi',
    encryptBtn: 'Enkripsi',
    decrypt: 'Dekripsi',
    decryptBtn: 'Dekripsi',
    javaOpenSslCompat: 'Kompatibilitas Java dan OpenSSL',
    keyKind: 'Jenis kunci',
    modulusSize: 'Ukuran modulus',
    curve: 'Kurva',
    curveLabel: 'Kurva',
    hash: 'Hash',
    hashLabel: 'Hash',
    modulus4096: '4096 bit (lambat)',
    generateKeyPair: 'Buat key pair',
    generateKeyPairBtn: 'Buat key pair',
    privKeyWarning: 'Kunci privat hanya ada di halaman ini. Salin dan simpan sendiri; menutup halaman menghilangkannya. Jangan membagikannya.',
    privKeyNotice: 'Kunci privat hanya ada di halaman ini. Salin dan simpan sendiri; menutup halaman menghilangkannya. Jangan membagikannya.',
    pubKeyPem: 'Kunci publik (PEM, SPKI)',
    privKeyPem: 'Kunci privat (PEM, PKCS#8)',
    pubKeyJwk: 'Kunci publik (JWK)',
    privKeyJwk: 'Kunci privat (JWK)',
    oaepHash: 'Hash OAEP (harus sama saat enkripsi dan dekripsi)',
    oaepHashLabel: 'Hash OAEP (harus sama saat enkripsi dan dekripsi)',
    oaepPubKey: 'Kunci publik (PEM SPKI atau JWK)',
    oaepPrivKey: 'Kunci privat (PEM PKCS#8 atau JWK)',
    oaepKeyLabel: (pub: boolean) => pub ? 'Kunci publik (PEM SPKI atau JWK)' : 'Kunci privat (PEM PKCS#8 atau JWK)',
    rsaNotice: 'RSA hanya cocok untuk data pendek (mis. kunci simetris). Untuk data besar, enkripsi datanya dengan AES-GCM lalu enkripsi kunci AES-nya dengan RSA.',
    saltLenByte: 'Panjang salt (byte)',
    saltLenLabel: 'Panjang salt (byte)',
    sigFormat: 'Format tanda tangan',
    sigFormatLabel: 'Format tanda tangan',
    sigKeyLabel: (priv: boolean) => priv ? 'Kunci privat (PEM PKCS#8 atau JWK)' : 'Kunci publik (PEM SPKI atau JWK)',
    sigValid: 'Tanda tangan VALID.',
    sigInvalid: 'Tanda tangan TIDAK valid: pesan, kunci, atau parameter (hash, kurva, salt, format) tidak cocok.',
    message: 'Pesan',
    messageLabel: 'Pesan (teks atau file)',
    signature: 'Tanda tangan',
    sigLabel: 'Tanda tangan',
    signatureInput: 'Tanda tangan (Base64/Hex)',
    sigInputLabel: 'Tanda tangan (Base64/Hex)',
    signAction: 'Tanda tangani',
    signBtn: 'Tanda tangani',
    verifyAction: 'Verifikasi',
    verifyBtn: 'Verifikasi',
    yourPrivKey: 'Kunci privat Anda (PEM PKCS#8 atau JWK)',
    peerPubKey: 'Kunci publik lawan (PEM SPKI atau JWK)',
    calcSharedSecret: 'Hitung shared secret',
    sharedSecretHex: 'Shared secret (hex)',
    ecdhNotice: 'Shared secret mentah sebaiknya diproses dengan KDF (mis. HKDF) sebelum dipakai sebagai kunci AES. Buat key pair ECDH di tab “Buat key pair”.',
    tabKeygen: 'Buat key pair',
    tabSign: 'Tanda tangan',
    tabOaepEnc: 'Enkripsi (kunci publik)',
    tabOaepDec: 'Dekripsi (kunci privat)',
    tabSignPriv: 'Tanda tangan (kunci privat)',
    tabVerifyPub: 'Verifikasi (kunci publik)',
    matchPw: 'Cocok: password sesuai dengan hash.',
    noMatchPw: 'Tidak cocok.',
    bcryptCostRounds: (cost: number) => `Cost (2^${cost} putaran)`,
    bcryptRounds: (cost: number) => `Cost (2^${cost} putaran)`,
    bcryptTooLong: 'Password lebih dari 72 byte akan dipotong oleh bcrypt (keterbatasan desain bcrypt).',
    createHash: 'Buat hash',
    createHashBtn: 'Buat hash',
    bcryptHash: 'Hash bcrypt',
    bcryptHashLabel: 'Hash bcrypt',
    verification: 'Verifikasi',
    verificationHead: 'Verifikasi',
    hashToCheck: 'Hash untuk diperiksa (kosong = pakai hash di atas)',
    verifyPw: 'Verifikasi password',
    verifyPwBtn: 'Verifikasi password',
    bcryptNotice: 'Cost 10–12 umum untuk login; naikkan sampai satu hash memakan sekitar 250 ms di perangkat server Anda. Hitungan di browser lebih lambat dari server.',
    memoryKiB: 'Memori (KiB)',
    memKib: 'Memori (KiB)',
    iterationsT: 'Iterasi (t)',
    iterT: 'Iterasi (t)',
    parallelismP: 'Paralelisme (p)',
    parP: 'Paralelisme (p)',
    hashLenBytes: 'Panjang hash (byte)',
    createArgon2Hash: 'Buat hash Argon2id',
    createArgon2Btn: 'Buat hash Argon2id',
    argon2HashLabel: 'Hash Argon2id (format PHC, salt acak 16 byte)',
    argon2Notice: 'Bawaan: 19 MiB, t=2, p=1 (rekomendasi minimum OWASP). Modul WASM dimuat saat pertama dipakai.',
    scryptN: 'N (pangkat dua)',
    nPowerTwo: 'N (pangkat dua)',
    outputLenBytes: 'Panjang keluaran (byte)',
    outLenBytes: 'Panjang keluaran (byte)',
    calcScrypt: 'Hitung scrypt',
    computeScryptBtn: 'Hitung scrypt',
    scryptResultHex: 'Hasil (hex)',
    scryptNotice: 'Implementasi JavaScript murni, lebih lambat dari versi native. N=16384, r=8 butuh sekitar 16 MB memori. Batas N di browser: 131072.',
    kindType: 'Jenis',
    typeLabel: 'Jenis',
    swap: 'Tukar',
    swapBtn: 'Tukar',
    swapTitle: 'Pindahkan hasil ke input dan balik arah',
    pasteHere: 'Tempel teks di sini',
    pasteHerePlaceholder: 'Tempel teks di sini',
    rot13Warn: 'ROT13, Morse, dan encoding lain di sini bukan enkripsi; siapa pun bisa membaliknya.',
    encNotice: 'Teks diproses sebagai UTF-8. Untuk file ke Base64, pakai tool Gambar & Base64 (fase 4).',
    encodingNotice: 'Teks diproses sebagai UTF-8. Untuk file ke Base64, pakai tool Gambar & Base64 (fase 4).',
    jwtToken: 'Token JWT',
    jwtTokenLabel: 'Token JWT',
    jwtNoneWarn: 'Token memakai alg: "none" (tanpa tanda tangan). Sangat berbahaya jika diterima oleh server!',
    claims: 'Klaim',
    claimHead: 'Klaim',
    timeUtc: 'Waktu (UTC)',
    timeUtcHead: 'Waktu (UTC)',
    status: 'Status',
    statusHead: 'Status',
    jwtDecodeNotice: 'Decode hanya membaca isi token; ini bukan bukti token asli. Gunakan tab Verify untuk memeriksa tanda tangan.',
    secretFormat: 'Format secret',
    pubKeyForAlg: (alg: string) => `Kunci publik${alg ? ` untuk ${alg}` : ''} (PEM SPKI atau JWK)`,
    jwtValid: (alg: string) => `Tanda tangan VALID (${alg}).`,
    jwtInvalid: 'Tanda tangan TIDAK valid: secret/kunci salah atau token diubah.',
    jwtVerifyNotice: 'Verifikasi hanya memeriksa tanda tangan. Pemeriksaan exp, nbf, iss, dan aud tetap tugas aplikasi Anda.',
    jwtSecretShortWarn: 'Secret kurang dari 32 karakter (256 bit). Direkomendasikan memakai kunci yang lebih panjang.',
    createToken: 'Buat token',
    createTokenBtn: 'Buat token',
    tabJwtDecode: 'Decode',
    tabJwtVerify: 'Verifikasi',
    tabJwtGenerate: 'Buat token',
  },
  en: {
    notice: '🔒 All calculations are performed in your browser. Keys, passwords, and text are never sent to a server and never stored in history or local storage.',
    tabSym: 'Symmetric encryption',
    tabAsym: 'Asymmetric',
    tabKdf: 'Password / KDF',
    file: 'File',
    fileLabel: 'File',
    detach: 'Remove',
    download: 'Download',
    result: 'Result',
    byte: 'byte',
    byteUnit: 'byte',
    bytes: 'bytes',
    bytesUnit: 'bytes',
    outputFmtAria: 'Output format',
    inputGeneral: 'Input (text or file)',
    inputLabel: 'Input (text or file)',
    clear: 'Clear',
    clearBtn: 'Clear',
    random: 'Random',
    randomBtn: 'Random',
    processing: 'Processing…',
    computing: 'Computing…',
    generating: 'Generating…',
    algorithm: 'Algorithm',
    uppercase: 'Uppercase',
    computeAll: 'Compute all algorithms',
    weak: 'weak',
    weakBadge: 'weak',
    failed: 'failed: ',
    failPrefix: 'failed: ',
    fmts: { utf8: 'Text', hex: 'Hex', base64: 'Base64', base64url: 'Base64URL' },
    fmtText: 'Text',
    hashNotice: 'SHA-3 and BLAKE2b are implemented without external libraries using BigInt, so files over several MBs may feel slow. BLAKE3 loads a WASM module when first selected.',
    hashGenerate: 'Generate Hash',
    hashVerify: 'Verify',
    hashExpected: 'Expected hash',
    hashExpectedPlaceholder: 'paste hash (a sha256= prefix is fine)',
    hashExpectedFmt: 'Hash format',
    hashComputed: 'Computed hash (hex)',
    hashMatch: 'Hash VALID: matches the input and algorithm.',
    hashMismatch: 'Hash does NOT match: input, algorithm, or format differs.',
    hashVerifyNotice: 'Hashes are one-way (cannot be decrypted). Verify recomputes the hash from the input and compares it in constant time.',
    hashForHmac: 'Hash for HMAC',
    keyFormat: 'Key format',
    secretKey: 'Secret key',
    hmacKeyPlaceholder: 'HMAC key',
    messageGeneral: 'Message (text or file)',
    messageInput: 'Message (text or file)',
    hmacNotice: 'CRC32 is not offered for HMAC because it is not a cryptographic hash. Keys are never saved anywhere.',
    hmacGenerate: 'Generate HMAC',
    hmacVerify: 'Verify',
    hmacExpected: 'Expected HMAC',
    hmacExpectedPlaceholder: 'paste HMAC (a sha256= prefix is fine)',
    hmacExpectedFmt: 'HMAC format',
    hmacComputed: 'Computed HMAC (hex)',
    hmacMatch: 'HMAC VALID: matches the message and key.',
    hmacMismatch: 'HMAC does NOT match: message, key, hash algorithm, or format differs.',
    hmacVerifyNotice: 'HMAC is one-way (it cannot be decrypted). Verify recomputes the HMAC from message + key and compares it in constant time.',
    hmacWeakSuffix: 'is still common, but choose SHA-256+ for new systems.',
    hmacWarnSuffix: (alg: string) => ` (HMAC-${alg} is still common, but choose SHA-256+ for new systems.)`,
    keySource: 'Key source',
    rawKey: 'Raw key',
    passphrasePbkdf2: 'Passphrase (PBKDF2)',
    opensslFormat: 'OpenSSL format (Salted__)',
    aesKeySize: 'AES key size',
    keyWithHint: (h: string) => `Key (${h})`,
    ivNonce: (len: number, enc: boolean) => `IV / nonce (${len} bytes${enc ? ', empty = random' : ''})`,
    saltOpenSsl: 'Salt 8-byte hex (empty = random on encrypt)',
    saltHex: 'Salt (hex)',
    pbkdf2Iter: 'PBKDF2 iterations',
    pbkdf2Hash: 'PBKDF2 hash',
    opensslKdf: 'OpenSSL key derivation',
    opensslKdfPbkdf2: '-pbkdf2 (SHA-256, recommended)',
    opensslKdfMd5: 'Legacy default (MD5, weak)',
    advancedParams: 'Advanced parameters: padding, AAD, IV position',
    padding: 'Padding',
    pkcs7: 'PKCS#7 (= PKCS5Padding in Java)',
    zeroPadding: 'Zero padding',
    noPadding: 'No padding',
    aad: 'AAD (additional authenticated data, text)',
    prefixIvLabel: (enc: boolean) => `IV prepended to data (${enc ? 'IV || ciphertext' : 'read IV from input prefix'})`,
    plaintextInput: 'Plaintext (text or file)',
    ciphertextInput: 'Ciphertext (Base64/Hex or file)',
    plaintext: 'Plaintext',
    ciphertext: 'Ciphertext',
    plainLabel: 'Plaintext',
    cipherLabel: 'Ciphertext',
    encrypt: 'Encrypt',
    encryptBtn: 'Encrypt',
    decrypt: 'Decrypt',
    decryptBtn: 'Decrypt',
    javaOpenSslCompat: 'Java and OpenSSL compatibility',
    keyKind: 'Key type',
    modulusSize: 'Modulus size',
    curve: 'Curve',
    curveLabel: 'Curve',
    hash: 'Hash',
    hashLabel: 'Hash',
    modulus4096: '4096 bit (slow)',
    generateKeyPair: 'Generate key pair',
    generateKeyPairBtn: 'Generate key pair',
    privKeyWarning: 'The private key only exists on this page. Copy and save it yourself; closing the page will lose it. Never share it.',
    privKeyNotice: 'The private key only exists on this page. Copy and save it yourself; closing the page will lose it. Never share it.',
    pubKeyPem: 'Public key (PEM, SPKI)',
    privKeyPem: 'Private key (PEM, PKCS#8)',
    pubKeyJwk: 'Public key (JWK)',
    privKeyJwk: 'Private key (JWK)',
    oaepHash: 'OAEP hash (must match for encryption and decryption)',
    oaepHashLabel: 'OAEP hash (must match for encryption and decryption)',
    oaepPubKey: 'Public key (PEM SPKI or JWK)',
    oaepPrivKey: 'Private key (PEM PKCS#8 or JWK)',
    oaepKeyLabel: (pub: boolean) => pub ? 'Public key (PEM SPKI or JWK)' : 'Private key (PEM PKCS#8 or JWK)',
    rsaNotice: 'RSA is only suitable for short data (e.g. symmetric keys). For large data, encrypt data with AES-GCM and encrypt the AES key with RSA.',
    saltLenByte: 'Salt length (bytes)',
    saltLenLabel: 'Salt length (bytes)',
    sigFormat: 'Signature format',
    sigFormatLabel: 'Signature format',
    sigKeyLabel: (priv: boolean) => priv ? 'Private key (PEM PKCS#8 or JWK)' : 'Public key (PEM SPKI or JWK)',
    sigValid: 'Signature is VALID.',
    sigInvalid: 'Signature is INVALID: message, key, or parameters (hash, curve, salt, format) do not match.',
    message: 'Message',
    messageLabel: 'Message (text or file)',
    signature: 'Signature',
    sigLabel: 'Signature',
    signatureInput: 'Signature (Base64/Hex)',
    sigInputLabel: 'Signature (Base64/Hex)',
    signAction: 'Sign',
    signBtn: 'Sign',
    verifyAction: 'Verify',
    verifyBtn: 'Verify',
    yourPrivKey: 'Your private key (PEM PKCS#8 or JWK)',
    peerPubKey: 'Peer public key (PEM SPKI or JWK)',
    calcSharedSecret: 'Compute shared secret',
    sharedSecretHex: 'Shared secret (hex)',
    ecdhNotice: 'Raw shared secret should be processed with a KDF (e.g. HKDF) before use as an AES key. Generate ECDH key pairs in the “Generate key pair” tab.',
    tabKeygen: 'Generate key pair',
    tabSign: 'Sign / Verify',
    tabOaepEnc: 'Encrypt (public key)',
    tabOaepDec: 'Decrypt (private key)',
    tabSignPriv: 'Sign (private key)',
    tabVerifyPub: 'Verify (public key)',
    matchPw: 'Match: password matches the hash.',
    noMatchPw: 'Does not match.',
    bcryptCostRounds: (cost: number) => `Cost (2^${cost} rounds)`,
    bcryptRounds: (cost: number) => `Cost (2^${cost} rounds)`,
    bcryptTooLong: 'Passwords longer than 72 bytes will be truncated by bcrypt (bcrypt design limitation).',
    createHash: 'Generate hash',
    createHashBtn: 'Generate hash',
    bcryptHash: 'bcrypt hash',
    bcryptHashLabel: 'bcrypt hash',
    verification: 'Verification',
    verificationHead: 'Verification',
    hashToCheck: 'Hash to verify (empty = use hash above)',
    verifyPw: 'Verify password',
    verifyPwBtn: 'Verify password',
    bcryptNotice: 'Cost 10–12 is common for login; increase until one hash takes ~250 ms on your server. Browser calculations are slower than servers.',
    memoryKiB: 'Memory (KiB)',
    memKib: 'Memory (KiB)',
    iterationsT: 'Iterations (t)',
    iterT: 'Iterations (t)',
    parallelismP: 'Parallelism (p)',
    parP: 'Parallelism (p)',
    hashLenBytes: 'Hash length (bytes)',
    createArgon2Hash: 'Generate Argon2id hash',
    createArgon2Btn: 'Generate Argon2id hash',
    argon2HashLabel: 'Argon2id hash (PHC format, random 16-byte salt)',
    argon2Notice: 'Default: 19 MiB, t=2, p=1 (OWASP minimum recommendation). WASM module loaded on first use.',
    scryptN: 'N (power of 2)',
    nPowerTwo: 'N (power of 2)',
    outputLenBytes: 'Output length (bytes)',
    outLenBytes: 'Output length (bytes)',
    calcScrypt: 'Compute scrypt',
    computeScryptBtn: 'Compute scrypt',
    scryptResultHex: 'Result (hex)',
    scryptNotice: 'Pure JavaScript implementation, slower than native. N=16384, r=8 requires ~16 MB memory. Browser N limit: 131072.',
    kindType: 'Type',
    typeLabel: 'Type',
    swap: 'Swap',
    swapBtn: 'Swap',
    swapTitle: 'Move result to input and reverse direction',
    pasteHere: 'Paste text here',
    pasteHerePlaceholder: 'Paste text here',
    rot13Warn: 'ROT13, Morse, and other encodings here are not encryption; anyone can reverse them.',
    encNotice: 'Text is processed as UTF-8. For files to Base64, use the Images & Base64 tool.',
    encodingNotice: 'Text is processed as UTF-8. For files to Base64, use the Images & Base64 tool.',
    jwtToken: 'JWT Token',
    jwtTokenLabel: 'JWT Token',
    jwtNoneWarn: 'Token uses alg: "none" (unsigned). Extremely dangerous if accepted by a server!',
    claims: 'Claims',
    claimHead: 'Claims',
    timeUtc: 'Time (UTC)',
    timeUtcHead: 'Time (UTC)',
    status: 'Status',
    statusHead: 'Status',
    jwtDecodeNotice: 'Decode only reads the token payload; this is not proof of authenticity. Use the Verify tab to check the signature.',
    secretFormat: 'Secret format',
    pubKeyForAlg: (alg: string) => `Public key${alg ? ` for ${alg}` : ''} (PEM SPKI or JWK)`,
    jwtValid: (alg: string) => `Signature is VALID (${alg}).`,
    jwtInvalid: 'Signature is INVALID: secret/key is incorrect or token was altered.',
    jwtVerifyNotice: 'Verify only checks the signature. Verifying exp, nbf, iss, and aud remains your application responsibility.',
    jwtSecretShortWarn: 'Secret is shorter than 32 characters (256 bits). A longer key is strongly recommended.',
    createToken: 'Generate token',
    createTokenBtn: 'Generate token',
    tabJwtDecode: 'Decode',
    tabJwtVerify: 'Verify',
    tabJwtGenerate: 'Generate token',
  },
};

export function useCryptoLang(): { lang: Lang; c: CryptoDict; t: CryptoDict } {
  const { lang } = useApp();
  const hydrated = useHydrated();
  const l: Lang = hydrated ? lang : 'en';
  return { lang: l, c: dict[l], t: dict[l] };
}

export const useCryptoI18n = useCryptoLang;
