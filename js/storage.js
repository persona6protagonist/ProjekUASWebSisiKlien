/**
 * ==============================================================================
 * MINI MARKET SIMULATOR - STORAGE.JS (PENGELOLA LOCALSTORAGE)
 * ==============================================================================
 * File ini bertugas menyimpan seluruh data aplikasi ke dalam LocalStorage browser
 * (tanpa perlu database server / backend).
 *
 * DATA YANG DISIMPAN DI LOCALSTORAGE:
 * 1. Daftar akun kasir (nama, username, PIN, foto wajah teman, jumlah pelanggan, koin).
 * 2. Siapa kasir yang sedang login saat ini (currentUser).
 * 3. Pengaturan suara (nyala/mati).
 *
 * PENJELASAN SINGKAT UNTUK PRESENTASI:
 * - localStorage.getItem(key) : Membaca teks JSON dari memori browser.
 * - localStorage.setItem(key, value) : Menyimpan teks JSON ke memori browser.
 * - JSON.stringify(obj) : Mengubah objek/array JavaScript menjadi teks JSON.
 * - JSON.parse(str) : Mengubah teks JSON kembali menjadi objek/array JavaScript.
 * ==============================================================================
 */

// Kunci penyimpanan utama di LocalStorage browser
const STORAGE_KEY = 'mini_market_sim_v3';

// Data awal contoh (otomatis dibuat jika website baru pertama kali dibuka)
// Catatan: Ini memudahkan demo Dashboard Leaderboard agar langsung terlihat isinya.
const DEFAULT_APP_STATE = {
  currentUser: null, // Belum ada yang login saat baru buka web
  soundEnabled: true,
  users: [
    {
      username: 'eli',
      name: 'Eli Kasir',
      pin: '1234',
      photo: 'assets/cashiers/teman1.svg',
      customersServed: 14, // Peringkat 1 awal
      coins: 8000,
      lastPlayed: 'Hari ini'
    },
    {
      username: 'sls',
      name: 'Sls Kasir',
      pin: '1234',
      photo: 'assets/cashiers/teman2.svg',
      customersServed: 10, // Peringkat 2 awal
      coins: 6000,
      lastPlayed: 'Hari ini'
    },
    {
      username: 'asmara',
      name: 'Asmara Kasir',
      pin: '1234',
      photo: 'assets/cashiers/teman3.svg',
      customersServed: 6, // Peringkat 3 awal
      coins: 4000,
      lastPlayed: 'Kemarin'
    },
    {
      username: 'wiranatha',
      name: 'Wiranatha Raka',
      pin: '1234',
      photo: 'assets/cashiers/teman4.svg',
      customersServed: 1, // Peringkat 4 awal
      coins: 1500,
      lastPlayed: 'Baru saja'
    }
  ]
};

const StorageManager = {
  /**
   * 1. Membaca seluruh state aplikasi dari LocalStorage.
   * Jika belum ada data tersimpan, otomatis simpan & kembalikan DEFAULT_APP_STATE.
   */
  getState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Pastikan properti users berbentuk array agar tidak error
        if (Array.isArray(parsed.users)) {
          return {
            currentUser: parsed.currentUser || null,
            soundEnabled: parsed.soundEnabled !== false,
            users: parsed.users
          };
        }
      }
    } catch (err) {
      console.warn('Gagal membaca LocalStorage, memakai data awal:', err);
    }

    // Simpan salinan data awal ke LocalStorage
    const freshCopy = JSON.parse(JSON.stringify(DEFAULT_APP_STATE));
    this.saveState(freshCopy);
    return freshCopy;
  },

  /**
   * 2. Menyimpan objek state ke LocalStorage dalam bentuk teks JSON.
   */
  saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Gagal menyimpan ke LocalStorage (kemungkinan ukuran foto terlalu besar):', err);
      alert('Penyimpanan penuh! Gunakan ukuran foto yang lebih kecil.');
    }
  },

  /**
   * 3. Mendaftarkan akun kasir baru (Sign Up).
   * @returns {{ ok: boolean, message: string, user?: Object }}
   */
  registerUser({ name, username, pin, photo }) {
    const state = this.getState();
    const cleanUsername = username.trim().toLowerCase().replace(/\s+/g, '');

    if (!name.trim() || !cleanUsername || !pin.trim()) {
      return { ok: false, message: 'Nama, username, dan PIN wajib diisi!' };
    }

    // Cek apakah username sudah dipakai teman lain
    const exists = state.users.some(u => u.username === cleanUsername);
    if (exists) {
      return { ok: false, message: `Username "${cleanUsername}" sudah dipakai, pilih yang lain ya!` };
    }

    const newUser = {
      username: cleanUsername,
      name: name.trim(),
      pin: pin.trim(),
      photo: photo || 'assets/cashiers/teman1.svg',
      customersServed: 0, // Mulai dari 0 pelanggan
      coins: 1000,        // Modal koin awal
      lastPlayed: 'Baru saja'
    };

    state.users.push(newUser);
    state.currentUser = cleanUsername; // Langsung login setelah daftar
    this.saveState(state);

    return { ok: true, message: 'Akun kasir berhasil dibuat!', user: newUser };
  },

  /**
   * 4. Proses Login Kasir menggunakan Username dan PIN.
   * @returns {{ ok: boolean, message: string, user?: Object }}
   */
  loginUser(username, pin) {
    const state = this.getState();
    const cleanUsername = username.trim().toLowerCase();
    const user = state.users.find(u => u.username === cleanUsername);

    if (!user) {
      return { ok: false, message: 'Username tidak ditemukan. Daftar kasir baru dulu ya!' };
    }

    if (user.pin !== pin.trim()) {
      return { ok: false, message: 'PIN salah! Coba periksa kembali PIN kamu.' };
    }

    state.currentUser = user.username;
    this.saveState(state);
    return { ok: true, message: `Selamat datang kembali, ${user.name}!`, user };
  },

  /**
   * 5. Keluar dari akun kasir (Logout).
   */
  logoutUser() {
    const state = this.getState();
    state.currentUser = null;
    this.saveState(state);
  },

  /**
   * 6. Mengambil data lengkap user yang sedang login saat ini.
   * Mengembalikan null jika belum login.
   */
  getCurrentUser() {
    const state = this.getState();
    if (!state.currentUser) return null;
    return state.users.find(u => u.username === state.currentUser) || null;
  },

  /**
   * 7. Mengambil semua daftar user (untuk pilihan cepat di halaman Login).
   */
  getAllUsers() {
    return this.getState().users;
  },

  /**
   * 8. Memperbarui foto wajah kasir yang sedang login.
   */
  updateCurrentUserPhoto(newPhoto) {
    const state = this.getState();
    const user = state.users.find(u => u.username === state.currentUser);
    if (!user) return;
    user.photo = newPhoto;
    this.saveState(state);
  },  
  /**
   * 9. Mencatat keberhasilan melayani 1 pelanggan & menambah koin hadiah.
   * Dipanggil setiap kali transaksi pembayaran & kembalian sukses!
   */
  recordCustomerServed(rewardCoins = 500) {
    const state = this.getState();
    const user = state.users.find(u => u.username === state.currentUser);
    if (!user) return null;

    user.customersServed = (user.customersServed || 0) + 1;
    user.coins = (user.coins || 0) + rewardCoins;
    user.lastPlayed = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';

    this.saveState(state);
    return user;
  },

  /**
   * 10. Mengambil data Dashboard Leaderboard yang sudah diurutkan.
   * Diurutkan dari pelanggan terbanyak (customersServed DESC).
   */
  getLeaderboard() {
    const state = this.getState();
    // Salin array lalu urutkan (sort) dari nilai terbesar ke terkecil
    return [...state.users].sort((a, b) => {
      if (b.customersServed !== a.customersServed) {
        return b.customersServed - a.customersServed;
      }
      return (b.coins || 0) - (a.coins || 0);
    });
  },

  /**
   * 11. Cek & ubah pengaturan suara (Mute / Unmute).
   */
  isSoundEnabled() {
    return this.getState().soundEnabled !== false;
  },

  toggleSound() {
    const state = this.getState();
    state.soundEnabled = !this.isSoundEnabled();
    this.saveState(state);
    return state.soundEnabled;
  },
 /**
* 12. Reset ulang seluruh data LocalStorage ke kondisi awal.
*/
  resetAllData() {
    const freshCopy = JSON.parse(JSON.stringify(DEFAULT_APP_STATE));
    this.saveState(freshCopy);
    return freshCopy;
  }
};