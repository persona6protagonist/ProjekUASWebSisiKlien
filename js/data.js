/**
 * ==============================================================================
 * MINI MARKET SIMULATOR - DATA.JS (DATA PRODUK, PEMBELI BRAINROT & KASIR TEMAN)
 * ==============================================================================
 * File ini menyimpan seluruh data statis permainan agar mudah dibaca dan diubah
 * tanpa harus mengacak-acak logika program utama.
 * ==============================================================================
 */

/**
 * ------------------------------------------------------------------------------
 * 1. DAFTAR AVATAR KASIR
 * ------------------------------------------------------------------------------
 * Daftar pilihan avatar cepat untuk karakter kasir yang tersedia di halaman
 * Daftar Kasir Baru (folder: assets/cashiers/).
 * ------------------------------------------------------------------------------
 */
const CASHIER_PRESET_PHOTOS = [
  { id: 'teman1', label: 'Avatar 1', path: 'assets/cashiers/teman1.svg' },
  { id: 'teman2', label: 'Avatar 2', path: 'assets/cashiers/teman2.svg' },
  { id: 'teman3', label: 'Avatar 3', path: 'assets/cashiers/teman3.svg' },
  { id: 'teman4', label: 'Avatar 4', path: 'assets/cashiers/teman4.svg' }
];

/**
 * ------------------------------------------------------------------------------
 * 2. DAFTAR PEMBELI KARAKTER BRAINROT (AGAR ANAK-ANAK SUKA!)
 * ------------------------------------------------------------------------------
 * Setiap pembeli punya nama, gambar karakter Brainrot di folder assets/characters/,
 * kalimat sapaan lucu khas Brainrot, dan kalimat terima kasih saat selesai bayar.
 * ------------------------------------------------------------------------------
 */
const BRAINROT_CUSTOMERS = [
  {
    id: 'tralalero',
    name: 'Tralalero Tralala',
    tag: 'Hiu Sneakers Biru',
    image: 'assets/characters/tralalero.jpg',
    greeting: 'Tralalero Tralala! Sepatu biruku siap borong snack di kasir!',
    thanks: 'Mantap Tralala! Hitungannya secepat kilat, makasih kasir!'
  },
  {
    id: 'tungtung',
    name: 'Tung Tung Tung Sahur',
    tag: 'Kentongan Ceria',
    image: 'assets/characters/tungtung.jpg',
    greeting: 'Tung tung tung! Waktunya belanja susu dan roti buat sahur!',
    thanks: 'Tung tung mantap! Kembaliannya pas banget, terima kasih!'
  },
  {
    id: 'cappuccina',
    name: 'Ballerina Cappuccina',
    tag: 'Kopi Balet Imut',
    image: 'assets/characters/cappuccina.jpg',
    greeting: 'Mi mi mi~ Aku menari sambil beli keju dan biskuit ya kasir!',
    thanks: 'Bravo! Pelayanan kasir sangat anggun dan cepat, terima kasih!'
  },
  {
    id: 'lirili',
    name: 'Lirili Larila',
    tag: 'Gajah Kaktus Lucu',
    image: 'assets/characters/lirili.jpg',
    greeting: 'Lirili Larila~ Sandalku berbunyi, ini daftar pesananku ya!',
    thanks: 'Lirili hore! Belanjaanku lengkap dan rapi, makasih banyak!'
  },
  {
    id: 'patapim',
    name: 'Brr Brr Patapim',
    tag: 'Penjaga Hutan Unik',
    image: 'assets/characters/patapim.jpg',
    greeting: 'Brr brr patapim! Aku keluar dari hutan mau beli buah segar!',
    thanks: 'Patapim senang! Terima kasih sudah melayaniku dengan ceria!'
  }
];


/**
 * ------------------------------------------------------------------------------
 * 3. DAFTAR PRODUK SUPERMARKET
 * ------------------------------------------------------------------------------
 * Barang-barang yang tampil di rak supermarket beserta harga satuannya (Rupiah).
 * ------------------------------------------------------------------------------
 */
const MARKET_PRODUCTS = [
  { id: 'apple',     name: 'Apel Segar',      price: 3000, image: 'assets/products/apple.svg' },
  { id: 'orange',    name: 'Jeruk Manis',     price: 4000, image: 'assets/products/orange.svg' },
  { id: 'milk',      name: 'Susu UHT Murni',  price: 6000, image: 'assets/products/milk.svg' },
  { id: 'bread',     name: 'Roti Gandum',     price: 5000, image: 'assets/products/bread.svg' },
  { id: 'juice',     name: 'Jus Jeruk',       price: 5000, image: 'assets/products/juice.svg' },
  { id: 'cheese',    name: 'Keju Cheddar',    price: 8000, image: 'assets/products/cheese.svg' },
  { id: 'cookie',    name: 'Biskuit Cokelat', price: 3000, image: 'assets/products/cookie.svg' },
  { id: 'candy',     name: 'Permen Pelangi',  price: 2000, image: 'assets/products/candy.svg' }
];

/**
 * Fungsi bantuan mengubah angka menjadi format Rupiah (contoh: 12000 -> "Rp12.000")
 */
function formatRupiah(angka) {
  return 'Rp' + Number(angka || 0).toLocaleString('id-ID');
}

/**
 * Fungsi bantuan menyesuaikan path aset gambar jika dibuka dari dalam subfolder pages/
 * Contoh: "assets/characters/tralalero.png" -> "../assets/characters/tralalero.png"
 * Catatan: Jika berupa foto upload (data:image/...), langsung dikembalikan apa adanya.
 */
function resolveAssetPath(path) {
  if (!path) return '';
  if (path.startsWith('data:') || path.startsWith('http')) {
    return path;
  }
  const inPagesFolder = window.location.pathname.includes('/pages/') || window.location.pathname.includes('\\pages\\');
  return inPagesFolder ? `../${path}` : path;
}