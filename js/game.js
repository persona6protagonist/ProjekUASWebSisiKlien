/**
 * ==============================================================================
 * MINI MARKET SIMULATOR - GAME.JS (LOGIKA PERMAINAN KASIR)
 * ==============================================================================
 * File ini mengatur seluruh alur bermain kasir di halaman pages/game.html:
 * 1. Mengecek apakah kasir sudah Login (jika belum, diarahkan ke login.html).
 * 2. Memunculkan pembeli karakter Brainrot dengan pesanan acak.
 * 3. Memindahkan barang dari rak ke conveyor belt & memindai barcode (BEEP!).
 * 4. Menampilkan tantangan berhitung (Perkalian, Penjumlahan, Kembalian, Pembagian).
 * 5. Menyimpan jumlah pelanggan yang berhasil dilayani ke LocalStorage agar tampil
 *    di Dashboard Leaderboard.
 * ==============================================================================
 */

/* ------------------------------------------------------------------------------
   BAGIAN 1: PEMBUAT PEMBELI BRAINROT & PESANAN ACAK
   ------------------------------------------------------------------------------ */
const CustomerEngine = {
  createNewCustomer() {
    // Pilih 1 karakter Brainrot secara acak dari daftar di data.js
    const profile = BRAINROT_CUSTOMERS[Math.floor(Math.random() * BRAINROT_CUSTOMERS.length)];

    // Pilih 1 sampai 2 jenis barang dari rak supermarket
    const varieties = Math.random() > 0.35 ? 2 : 1;
    const shuffledProducts = [...MARKET_PRODUCTS].sort(() => 0.5 - Math.random());
    const picked = shuffledProducts.slice(0, varieties);

    let grandTotal = 0;
    const shoppingList = picked.map(prod => {
      // Jumlah barang antara 1 sampai 3 pcs (jika >1 akan memicu soal perkalian)
      const qty = Math.random() > 0.45 ? Math.floor(Math.random() * 2) + 2 : 1;
      const subtotal = prod.price * qty;
      grandTotal += subtotal;

      return {
        id: prod.id,
        name: prod.name,
        price: prod.price,
        image: prod.image,
        qty: qty,
        scannedQty: 0,
        subtotal: subtotal
      };
    });

    // Peluang 30% pembeli membawa bonus mini-game pembagian bingkisan
    let divisionTask = null;
    if (Math.random() < 0.3) {
      const options = [
        { total: 6, bags: 2, perBag: 3, itemName: 'Permen Pelangi', itemImg: 'assets/products/candy.svg' },
        { total: 8, bags: 2, perBag: 4, itemName: 'Biskuit Cokelat', itemImg: 'assets/products/cookie.svg' },
        { total: 9, bags: 3, perBag: 3, itemName: 'Permen Pelangi', itemImg: 'assets/products/candy.svg' }
      ];
      divisionTask = options[Math.floor(Math.random() * options.length)];
    }

    // Tentukan uang yang dibayar pembeli agar kasir menghitung kembalian
    const payment = this.determinePayment(grandTotal);

    return {
      name: profile.name,
      tag: profile.tag,
      avatar: profile.image,
      greeting: profile.greeting,
      thanks: profile.thanks,
      shoppingList,
      grandTotal,
      customerPayment: payment,
      expectedChange: payment - grandTotal,
      divisionTask,
      divisionDone: false
    };
  },

  determinePayment(total) {
    const bills = [5000, 10000, 20000, 50000, 100000];
    for (const bill of bills) {
      if (bill >= total) {
        // Jika uang pas, coba naikkan ke pecahan berikutnya agar ada latihan kembalian
        if (bill === total && bill < 50000) {
          const next = bills[bills.indexOf(bill) + 1];
          return next || bill;
        }
        return bill;
      }
    }
    return Math.ceil(total / 10000) * 10000;
  }
};

/* ------------------------------------------------------------------------------
   BAGIAN 2: PEMBUAT SOAL MATEMATIKA (TAMBAH, KALI, KURANG, BAGI)
   ------------------------------------------------------------------------------ */
const MathEngine = {
  makeMultiplicationQuiz(item) {
    const answer = item.qty * item.price;
    return {
      title: '🧮 Tantangan Perkalian',
      question: `Pembeli memesan ${item.qty} buah ${item.name} seharga ${formatRupiah(item.price)} per buah. Berapa total harganya?`,
      formula: `${item.qty} × ${formatRupiah(item.price)}`,
      correctAnswer: answer,
      options: this.makeChoices(answer, item.price, item.price * 2)
    };
  },

  makeAdditionQuiz(shoppingList, total) {
    const formula = shoppingList.map(i => `${i.name} (${formatRupiah(i.subtotal)})`).join(' + ');
    return {
      title: '🧮 Tantangan Penjumlahan Total',
      question: 'Berapakah total belanja seluruh barang ini?',
      formula: formula,
      correctAnswer: total,
      options: this.makeChoices(total, 1000, 2000)
    };
  },

  makeChoices(correct, step1, step2) {
    const choices = new Set([correct]);
    if (correct - step1 > 0) choices.add(correct - step1);
    choices.add(correct + step1);
    if (correct - step2 > 0) choices.add(correct - step2);
    choices.add(correct + step2);
    return Array.from(choices).slice(0, 3).sort(() => 0.5 - Math.random());
  }
};

/* ------------------------------------------------------------------------------
   BAGIAN 3: KONTROLER PERMAINAN KASIR
   ------------------------------------------------------------------------------ */
const CashierGame = {
  customer: null,
  conveyorItems: [],
  currentTotal: 0,
  selectedChange: 0,

  init() {
    // 1. WAJIB LOGIN: Cek apakah sudah ada kasir yang login di LocalStorage
    const user = StorageManager.getCurrentUser();
    if (!user) {
      window.location.href = 'login.html';
      return;
    }

    // 2. Tampilkan profil kasir (foto muka teman, nama, koin, jumlah pelanggan)
    this.syncHUD(user);
    this.updateSoundIcon();
    this.renderShelf();
    this.bindEvents();

    // 3. Panggil pembeli Brainrot pertama!
    this.serveNewCustomer();
  },

  // Menyinkronkan data kasir di bagian atas layar (HUD)
  syncHUD(user) {
    document.getElementById('hudCashierAvatar').src = resolveAssetPath(user.photo);
    document.getElementById('hudCashierName').textContent = user.name;
    document.getElementById('hudCoinCount').textContent = Number(user.coins || 0).toLocaleString('id-ID');
    document.getElementById('hudServedCount').textContent = user.customersServed || 0;
  },

  // Mengisi rak barang di bagian bawah layar
  renderShelf() {
    const grid = document.getElementById('productsShelfGrid');
    grid.innerHTML = '';

    MARKET_PRODUCTS.forEach(prod => {
      const card = document.createElement('div');
      card.className = 'product-item-card';
      card.title = `Klik untuk menaruh ${prod.name} ke meja kasir`;
      card.innerHTML = `
        <img src="${resolveAssetPath(prod.image)}" alt="${prod.name}">
        <span class="product-item-name">${prod.name}</span>
        <span class="product-item-price">${formatRupiah(prod.price)}</span>
      `;
      card.addEventListener('click', () => this.pickProductToConveyor(prod.id));
      grid.appendChild(card);
    });
  },

  // Memanggil pembeli Brainrot baru
  serveNewCustomer() {
    this.conveyorItems = [];
    this.currentTotal = 0;
    this.selectedChange = 0;
    this.customer = CustomerEngine.createNewCustomer();

    document.getElementById('customerAvatarImg').src = resolveAssetPath(this.customer.avatar);
    document.getElementById('customerNameText').textContent = this.customer.name;
    document.getElementById('customerTagText').textContent = this.customer.tag;
    document.getElementById('customerBubbleText').textContent = `"${this.customer.greeting}"`;
    document.getElementById('customerMoodEmoji').textContent = '😊';

    // Animasi pembeli masuk
    const box = document.getElementById('customerBox');
    box.classList.remove('anim-walk-in', 'anim-happy', 'anim-wobble');
    void box.offsetWidth; // Trik agar animasi CSS bisa diulang
    box.classList.add('anim-walk-in');

    this.renderShoppingList();
    this.renderConveyorBelt();
    this.updateScreenTotal(0);
    SoundFX.playClick();
  },

  // Menampilkan daftar barang yang diminta pembeli
  renderShoppingList() {
    const container = document.getElementById('customerOrderItems');
    container.innerHTML = '';

    this.customer.shoppingList.forEach(item => {
      const isDone = item.scannedQty >= item.qty;
      const row = document.createElement('div');
      row.className = `order-row ${isDone ? 'done' : ''}`;
      row.innerHTML = `
        <div style="display:flex; align-items:center; gap:8px;">
          <img src="${resolveAssetPath(item.image)}" alt="${item.name}" class="order-thumb">
          <strong>${item.name}</strong>
        </div>
        <span>${item.scannedQty}/${item.qty} pcs (${formatRupiah(item.price)})</span>
      `;
      container.appendChild(row);
    });

    // Jika ada tantangan pembagian bingkisan
    if (this.customer.divisionTask) {
      const t = this.customer.divisionTask;
      const isDone = this.customer.divisionDone;
      const divRow = document.createElement('div');
      divRow.className = `order-row ${isDone ? 'done' : ''}`;
      divRow.style.background = isDone ? '' : '#FFFBEB';
      divRow.style.borderColor = isDone ? '' : '#F59E0B';
      divRow.innerHTML = `
        <div>🎁 <strong>Bingkisan:</strong> Bagi ${t.total} ${t.itemName} ke ${t.bags} kantong</div>
        <div>
          ${isDone
            ? '<span style="color:#15803D; font-weight:700;">Selesai ✔</span>'
            : '<button class="btn btn-yellow btn-sm" id="btnOpenDivisionModal">Mulai Bagi</button>'
          }
        </div>
      `;
      container.appendChild(divRow);

      const btnDiv = document.getElementById('btnOpenDivisionModal');
      if (btnDiv) {
        btnDiv.addEventListener('click', () => this.openDivisionModal());
      }
    }
  },

  // Menaruh barang dari rak ke conveyor belt
  pickProductToConveyor(productId) {
    if (!this.customer) return;

    const ordered = this.customer.shoppingList.find(i => i.id === productId);
    if (!ordered) {
      SoundFX.playWrong();
      this.showToast('Barang ini tidak ada di daftar belanja pembeli!', 'warning');
      return;
    }

    const pendingCount = this.conveyorItems.filter(i => i.id === productId).length;
    if (ordered.scannedQty + pendingCount >= ordered.qty) {
      SoundFX.playWrong();
      this.showToast(`Jumlah ${ordered.name} sudah cukup! Klik barang di kasir untuk scan.`, 'warning');
      return;
    }

    this.conveyorItems.push({
      id: ordered.id,
      name: ordered.name,
      price: ordered.price,
      image: ordered.image
    });

    SoundFX.playClick();
    this.renderConveyorBelt();
  },

  // Menampilkan barang yang ada di atas conveyor belt
  renderConveyorBelt() {
    const belt = document.getElementById('conveyorDropzone');
    belt.innerHTML = '';

    if (this.conveyorItems.length === 0) {
      belt.innerHTML = '<div class="conveyor-empty-msg">Klik barang di rak bawah untuk menaruhnya di meja kasir</div>';
      return;
    }

    this.conveyorItems.forEach((item, index) => {
      const chip = document.createElement('div');
      chip.className = 'conveyor-item-chip';
      chip.title = 'Klik untuk scan barcode!';
      chip.innerHTML = `
        <img src="${resolveAssetPath(item.image)}" alt="${item.name}">
        <span>${item.name}</span>
        <small>${formatRupiah(item.price)}</small>
      `;
      chip.addEventListener('click', () => this.scanItem(index));
      belt.appendChild(chip);
    });
  },

  // Menampilkan total belanja di layar mesin kasir
  updateScreenTotal(amount) {
    document.getElementById('screenCashierTotal').textContent = formatRupiah(amount);
  },

  // Mengubah ikon tombol suara sesuai status mute / unmute
  updateSoundIcon() {
    const btn = document.getElementById('btnToggleSound');
    if (btn) {
      btn.textContent = StorageManager.isSoundEnabled() ? '🔊 Suara' : '🔇 Bisu';
    }
  },

  // ------------------------------------------------------------------
  // SEMENTARA (stub): akan diganti dengan kode asli di Hari 5-6
  // ------------------------------------------------------------------
  scanItem(index) {
    console.log('scanItem belum dibuat (Hari 5)', index);
  },

  openDivisionModal() {
    console.log('openDivisionModal belum dibuat (Hari 6)');
  },

  showToast(message) {
    alert(message); // diganti toast sungguhan di Hari 6
  },

  bindEvents() {
    // diisi di Hari 6
  }
};

document.addEventListener('DOMContentLoaded', () => {
  CashierGame.init();
});