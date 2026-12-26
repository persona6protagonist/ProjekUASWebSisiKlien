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

  // Scan barcode barang di conveyor belt
  scanItem(index) {
    const item = this.conveyorItems[index];
    if (!item) return;

    this.conveyorItems.splice(index, 1);

    const orderItem = this.customer.shoppingList.find(i => i.id === item.id);
    if (orderItem) {
      orderItem.scannedQty += 1;
    }

    SoundFX.playScannerBeep();
    this.currentTotal += item.price;
    this.updateScreenTotal(this.currentTotal);

    this.renderShoppingList();
    this.renderConveyorBelt();

    // Jika jumlah item > 1 dan baru saja selesai discan semua -> Kuis Perkalian
    if (orderItem && orderItem.qty > 1 && orderItem.scannedQty === orderItem.qty) {
      setTimeout(() => {
        const quiz = MathEngine.makeMultiplicationQuiz(orderItem);
        this.showMathDialog(quiz, (ok) => {
          if (ok) {
            SoundFX.playSuccess();
            this.showToast('Benar! Perkalianmu tepat sekali!', 'success');
          } else {
            SoundFX.playWrong();
            this.showToast('Belum tepat, yuk perhatikan lagi perkaliannya!', 'error');
          }
        });
      }, 280);
    }
  },

  updateScreenTotal(amount) {
    document.getElementById('screenCashierTotal').textContent = formatRupiah(amount);
  },

  // Klik tombol "Selesai & Bayar"
  checkoutOrder() {
    if (!this.customer) return;

    const stillNeeded = this.customer.shoppingList.some(i => i.scannedQty < i.qty);
    if (stillNeeded) {
      SoundFX.playWrong();
      this.showToast('Masih ada barang pesanan yang belum di-scan!', 'warning');
      return;
    }

    if (this.customer.divisionTask && !this.customer.divisionDone) {
      SoundFX.playWrong();
      this.showToast('Selesaikan dulu pembagian bingkisannya ya!', 'warning');
      this.openDivisionModal();
      return;
    }

    // Kuis Penjumlahan Total Belanja
    const addQuiz = MathEngine.makeAdditionQuiz(this.customer.shoppingList, this.customer.grandTotal);
    this.showMathDialog(addQuiz, (ok) => {
      if (ok) {
        SoundFX.playSuccess();
        this.showToast('Total belanja benar! Sekarang hitung kembalian ya.', 'success');
        setTimeout(() => this.openCashDrawerModal(), 500);
      } else {
        SoundFX.playWrong();
        this.showToast('Hitungan total belanja belum pas, coba lagi ya!', 'error');
      }
    });
  },

  // Modal Laci Uang Kasir (Menghitung Kembalian)
  openCashDrawerModal() {
    this.selectedChange = 0;
    SoundFX.playCashDrawer();

    document.getElementById('billAmountText').textContent = formatRupiah(this.customer.grandTotal);
    document.getElementById('paidAmountText').textContent = formatRupiah(this.customer.customerPayment);
    document.getElementById('changeGivenText').textContent = formatRupiah(0);
    document.getElementById('cashDrawerModal').classList.add('active');
  },

  validateCustomerChange() {
    const expected = this.customer.expectedChange;

    if (this.selectedChange === expected) {
      document.getElementById('cashDrawerModal').classList.remove('active');
      SoundFX.playSuccess();

      // Simpan penambahan 1 pelanggan dilayani + 500 koin ke LocalStorage!
      const rewardCoins = 500;
      const updatedUser = StorageManager.recordCustomerServed(rewardCoins);
      if (updatedUser) {
        this.syncHUD(updatedUser);
      }

      document.getElementById('customerMoodEmoji').textContent = '🤩';
      document.getElementById('customerBubbleText').textContent = `"${this.customer.thanks}"`;

      const box = document.getElementById('customerBox');
      box.classList.remove('anim-walk-in', 'anim-happy', 'anim-wobble');
      box.classList.add('anim-happy');

      this.showToast(`Transaksi Sukses! +1 Pelanggan & +${formatRupiah(rewardCoins)} Koin!`, 'success');

      // Otomatis panggil pembeli Brainrot berikutnya setelah 2 detik
      setTimeout(() => {
        this.serveNewCustomer();
      }, 2000);
    } else {
      SoundFX.playWrong();
      document.getElementById('customerMoodEmoji').textContent = '😅';
      document.getElementById('customerBubbleText').textContent = '"Hmm, uang kembaliannya kayaknya belum pas nih..."';

      const diff = this.selectedChange - expected;
      if (diff > 0) {
        this.showToast(`Kembalian kelebihan ${formatRupiah(diff)}! Klik Ulangi ya.`, 'error');
      } else {
        this.showToast(`Kembalian masih kurang ${formatRupiah(Math.abs(diff))}!`, 'error');
      }
    }
  },

  // Modal Mini-Game Pembagian Bingkisan
  openDivisionModal() {
    const task = this.customer.divisionTask;
    if (!task) return;

    document.getElementById('divTaskDesc').textContent =
      `Bagikan ${task.total} ${task.itemName} ke dalam ${task.bags} kantong secara sama rata!`;

    const pool = document.getElementById('divisionItemPool');
    const bagsArea = document.getElementById('divisionBagsArea');
    pool.innerHTML = '';
    bagsArea.innerHTML = '';

    for (let b = 0; b < task.bags; b++) {
      const bag = document.createElement('div');
      bag.className = 'div-bag-box';
      bag.dataset.bag = b;
      bag.innerHTML = `
        <div class="div-bag-header">Kantong #${b + 1} (<span class="bag-count-val">0</span>)</div>
        <div class="div-bag-items"></div>
      `;
      bagsArea.appendChild(bag);
    }

    let turn = 0;
    for (let i = 0; i < task.total; i++) {
      const candy = document.createElement('div');
      candy.className = 'div-item-candy';
      candy.innerHTML = `<img src="${resolveAssetPath(task.itemImg)}" alt="${task.itemName}">`;

      candy.addEventListener('click', () => {
        if (candy.parentElement !== pool) return;
        const targetBag = bagsArea.querySelector(`.div-bag-box[data-bag="${turn}"]`);
        const itemsBox = targetBag.querySelector('.div-bag-items');
        itemsBox.appendChild(candy);
        targetBag.querySelector('.bag-count-val').textContent = itemsBox.children.length;
        SoundFX.playClick();
        turn = (turn + 1) % task.bags;
      });

      pool.appendChild(candy);
    }

    document.getElementById('divisionModal').classList.add('active');
  },

  // Helper membuka modal kuis pilihan ganda
  showMathDialog(quiz, callback) {
    document.getElementById('mathQuizTitle').textContent = quiz.title;
    document.getElementById('mathQuizQuestion').textContent = quiz.question;
    document.getElementById('mathQuizFormula').textContent = quiz.formula;

    const optionsArea = document.getElementById('mathQuizOptions');
    optionsArea.innerHTML = '';

    quiz.options.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-yellow';
      btn.style.width = '100%';
      btn.style.marginBottom = '10px';
      btn.style.fontSize = '1.1rem';
      btn.textContent = formatRupiah(opt);

      btn.addEventListener('click', () => {
        document.getElementById('mathModal').classList.remove('active');
        callback(opt === quiz.correctAnswer);
      });

      optionsArea.appendChild(btn);
    });

    document.getElementById('mathModal').classList.add('active');
  },

  // Menampilkan notifikasi kecil di pojok kanan bawah
  showToast(message, type = 'info') {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const icon = type === 'success' ? '🌟' : type === 'error' ? '⚠️' : '💡';
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => toast.remove(), 2800);
  },

  updateSoundIcon() {
    const btn = document.getElementById('btnToggleSound');
    if (btn) {
      btn.textContent = StorageManager.isSoundEnabled() ? '🔊 Suara' : '🔇 Bisu';
    }
  },

  // Mengikat seluruh event tombol di halaman game.html
  bindEvents() {
    document.getElementById('btnCheckoutAction').addEventListener('click', () => this.checkoutOrder());

    document.getElementById('btnClearConveyor').addEventListener('click', () => {
      this.conveyorItems = [];
      this.renderConveyorBelt();
      SoundFX.playClick();
    });

    // Tombol pecahan uang kembalian
    document.querySelectorAll('.money-bill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = parseInt(btn.dataset.val, 10);
        this.selectedChange += val;
        document.getElementById('changeGivenText').textContent = formatRupiah(this.selectedChange);
        SoundFX.playClick();
      });
    });

    document.getElementById('btnResetMoneyChange').addEventListener('click', () => {
      this.selectedChange = 0;
      document.getElementById('changeGivenText').textContent = formatRupiah(0);
      SoundFX.playClick();
    });

    document.getElementById('btnSubmitChange').addEventListener('click', () => {
      this.validateCustomerChange();
    });

    // Tombol Reset & Cek Pembagian Bingkisan
    document.getElementById('btnResetDiv').addEventListener('click', () => this.openDivisionModal());
    document.getElementById('btnCheckDiv').addEventListener('click', () => {
      const pool = document.getElementById('divisionItemPool');
      if (pool.children.length > 0) {
        SoundFX.playWrong();
        this.showToast(`Masih ada ${pool.children.length} barang yang belum dibagi ke kantong!`, 'warning');
        return;
      }

      const task = this.customer.divisionTask;
      const bags = document.querySelectorAll('#divisionBagsArea .div-bag-box');
      const allEqual = Array.from(bags).every(b => b.querySelectorAll('.div-item-candy').length === task.perBag);

      if (allEqual) {
        SoundFX.playSuccess();
        this.customer.divisionDone = true;
        document.getElementById('divisionModal').classList.remove('active');
        this.renderShoppingList();
        this.showToast(`Hebat! ${task.total} : ${task.bags} = ${task.perBag} tiap kantong!`, 'success');
      } else {
        SoundFX.playWrong();
        this.showToast('Jumlah di tiap kantong belum sama rata, coba ulangi!', 'error');
      }
    });

    // Tombol Mute / Unmute Suara
    document.getElementById('btnToggleSound').addEventListener('click', () => {
      const enabled = StorageManager.toggleSound();
      this.updateSoundIcon();
      if (enabled) SoundFX.playClick();
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  CashierGame.init();
});