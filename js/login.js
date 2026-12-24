/**
 * ==============================================================================
 * MINI MARKET SIMULATOR - LOGIN.JS (HALAMAN LOGIN & DAFTAR KASIR)
 * ==============================================================================
 * File ini mengatur fitur Login dan Pendaftaran Kasir Baru menggunakan
 * LocalStorage (StorageManager).
 *
 * FITUR UTAMA:
 * 1. Masuk (Login) dengan memilih kartu akun yang sudah ada atau ketik Username + PIN.
 * 2. Daftar Kasir Baru sambil memilih avatar kasir dari pilihan cepat.
 * ==============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  // Ambil elemen-elemen penting di halaman login.html
  const tabButtons = document.querySelectorAll('.auth-tab-btn');
  const panels = document.querySelectorAll('.auth-panel');
  const quickAccountsGrid = document.getElementById('quickAccountsGrid');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const authAlert = document.getElementById('authAlert');

  // Elemen pemilih avatar cepat pada form Daftar
  const photoPreview = document.getElementById('registerPhotoPreview');
  const presetPhotosRow = document.getElementById('presetPhotosRow');

  // Menyimpan path avatar yang sedang dipilih user untuk Daftar Baru
  let selectedPhoto = CASHIER_PRESET_PHOTOS[0].path;

  // ----------------------------------------------------------------------------
  // 1. FUNGSI MENAMPILKAN PESAN PERINGATAN / SUKSES
  // ----------------------------------------------------------------------------
  function showAlert(message, isError = true) {
    authAlert.textContent = message;
    authAlert.style.display = 'block';
    authAlert.style.background = isError ? '#FEE2E2' : '#DCFCE7';
    authAlert.style.color = isError ? '#991B1B' : '#166534';
    authAlert.style.border = isError ? '2px solid #FCA5A5' : '2px solid #86EFAC';
  }

  function hideAlert() {
    authAlert.style.display = 'none';
  }

  // ----------------------------------------------------------------------------
  // 2. LOGIKA PINDAH TAB (MASUK VS DAFTAR KASIR BARU)
  // ----------------------------------------------------------------------------
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      SoundFX.playClick();
      hideAlert();

      // Aktifkan tombol tab yang diklik
      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Tampilkan panel yang sesuai (panelLogin atau panelRegister)
      const targetId = btn.dataset.target;
      panels.forEach(p => p.classList.remove('active'));
      document.getElementById(targetId).classList.add('active');
    });
  });

  // ----------------------------------------------------------------------------
  // 3. TAMPILKAN DAFTAR AKUN KASIR YANG SUDAH TERSIMPAN DI LOCALSTORAGE
  // ----------------------------------------------------------------------------
  function renderQuickAccounts() {
    const users = StorageManager.getAllUsers();
    quickAccountsGrid.innerHTML = '';

    users.forEach(user => {
      const card = document.createElement('div');
      card.className = 'quick-account-card';
      card.innerHTML = `
        <img src="${resolveAssetPath(user.photo)}" alt="${user.name}">
        <strong>${user.name}</strong>
        <small>@${user.username} &bull; ${user.customersServed} pembeli</small>
      `;

      // Saat kartu diklik, isi otomatis kolom Username agar login lebih cepat
      card.addEventListener('click', () => {
        SoundFX.playClick();
        document.querySelectorAll('.quick-account-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        document.getElementById('loginUsername').value = user.username;
        document.getElementById('loginPin').focus();
      });

      quickAccountsGrid.appendChild(card);
    });
  }

  // ----------------------------------------------------------------------------
  // 4. TAMPILKAN PILIHAN AVATAR CEPAT UNTUK FORM DAFTAR
  // ----------------------------------------------------------------------------
  function renderPresetPhotos() {
    presetPhotosRow.innerHTML = '';
    CASHIER_PRESET_PHOTOS.forEach((preset, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-photo-btn' + (idx === 0 ? ' selected' : '');
      btn.title = preset.label;
      btn.innerHTML = `<img src="${resolveAssetPath(preset.path)}" alt="${preset.label}">`;

      btn.addEventListener('click', () => {
        SoundFX.playClick();
        selectedPhoto = preset.path;
        photoPreview.src = resolveAssetPath(selectedPhoto);
        document.querySelectorAll('.preset-photo-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });

      presetPhotosRow.appendChild(btn);
    });
  }

  // ----------------------------------------------------------------------------
  // 5. PROSES SUBMIT FORM LOGIN
  // ----------------------------------------------------------------------------
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const pin = document.getElementById('loginPin').value;

    const result = StorageManager.loginUser(username, pin);
    if (!result.ok) {
      SoundFX.playWrong();
      showAlert(result.message, true);
      return;
    }

    SoundFX.playSuccess();
    showAlert(result.message + ' Mengarahkan ke Kasir...', false);
    setTimeout(() => {
      window.location.href = 'game.html';
    }, 500);
  });

  // ----------------------------------------------------------------------------
  // 6. PROSES SUBMIT FORM DAFTAR KASIR BARU
  // ----------------------------------------------------------------------------
  registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value;
    const username = document.getElementById('regUsername').value;
    const pin = document.getElementById('regPin').value;

    const result = StorageManager.registerUser({
      name,
      username,
      pin,
      photo: selectedPhoto
    });

    if (!result.ok) {
      SoundFX.playWrong();
      showAlert(result.message, true);
      return;
    }

    SoundFX.playSuccess();
    showAlert('Pendaftaran berhasil! Selamat bertugas, Kasir!', false);
    setTimeout(() => {
      window.location.href = 'game.html';
    }, 500);
  });

  // Jalankan render awal saat halaman siap
  renderQuickAccounts();
  renderPresetPhotos();
});