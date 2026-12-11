// Daftar kata bahasa Indonesia untuk passphrase (huruf a–z saja, 3–8 huruf, mudah diketik dan dieja).
// Entropi per kata = log2(jumlah kata); selalu dihitung dari panjang daftar yang sebenarnya.
export const WORDS: string[] = `
air akar alat alam aman angin angka anjing apel arah arus atas awan ayam ayah
babi badan bagus bahan baju bakso balik bangku bantal bapak barat baru batang batu bawang bayar bebek belajar belakang beli benar benang bentuk berani berat besar besi biasa bibir bidang biru bisa bocah bola bonus buah buat bukit bulan bumbu bunga bunyi burung busa buku
cabai cahaya cakap candi cantik cara cepat cerah cerita cincin cium coba coklat cuaca cuci cukup curam
dada dadu dahan dahi dalam damai dapur darat daun dekat delapan dengar depan desa dingin dinding doa dompet dunia durian duduk dulu
ekor emas empat enak encer enam entah
gading gajah galak gambar gandum garam garis gelas gelap gemuk gerak gigi gigit gula gunung gurih guru
hadiah halus hangat harga hari harum hati hebat hemat hidup hijau hitam hujan hutan
ibu ikan ikat indah ingat isi itik
jahe jalan jambu jamur janji jari jarum jauh jawab jeruk jujur jumlah juara
kabar kaca kain kaki kalung kamar kambing kanan kapal kapur karet kartu kasur kata kawan kayu kebun kecil kelapa kemeja kepala kerja kertas kilat kiri kopi kota kuat kucing kuda kuning kunci kursi
laba labu lagu lahan laju laki lama lampu langit lantai lapar laut layar lebah lebar lemari lembut libur licin lidah lima listrik luas luar
macan madu maju makan malam mandi mangga manis mantap mata matahari meja merah merdu mimpi minggu minum mobil mudah mulai murah musim
nada nama nasi nenek nyata nyaman nyala
obat ombak orang otak
padi pagi pahit pagar paman panas pandai panjang pantai papan parit pasar pasir pedas pelan pelangi pena pensil perak perahu permen pesan petani pintar pintu pisang pohon pulau pulang pusat putih
rajin rambut ramai rantai rapi rasa ratu rembulan rendah restoran riang ringan roda rotan roti rumah rumput
sabun sabar sahabat sakit salju sama sambal sampan sapi sarung sawah sayap sayur sebelas sehat sejuk selamat semut senang sendok senja sepatu serigala sibuk siang singa sirsak sore suara sudut sumur sungai surat susu syukur
tabah tahun takut talas tanah tangan tangga tarik tebal tebu tegas teh telur teman tengah tenang tepat terang tiga timur tinggi tipis tomat tongkat topi tulis tunggu tupai
udang udara ular ulat umur untuk usaha utara
wajah wangi warna warung waktu walau wayang
yakin yatim
zaman zebra
`.trim().split(/\s+/);
