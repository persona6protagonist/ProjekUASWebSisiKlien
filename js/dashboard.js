/**
 * ==============================================================================
 * MINI MARKET SIMULATOR - DASHBOARD.JS (LEADERBOARD KASIR TERBAIK)
 * ==============================================================================
 * File ini bertugas membaca data seluruh kasir dari LocalStorage, mengurutkannya
 * berdasarkan siapa yang paling banyak melayani pelanggan, lalu menampilkannya
 * ke dalam Ringkasan Statistik, Podium Juara 1-3, dan Tabel Peringkat.
 * ==============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  const leaderboard = StorageManager.getLeaderboard();
  const currentUser = StorageManager.getCurrentUser();

  // 1. Update tombol "Main Sekarang" di topbar sesuai status login
  const btnPlay = document.getElementById('btnPlayFromDashboard');
  if (btnPlay) {
    btnPlay.href = currentUser ? 'game.html' : 'login.html';
  }

  // 2. Hitung angka ringkasan untuk 3 kartu statistik di atas
  const totalCashiers = leaderboard.length;
  const totalServedAll = leaderboard.reduce((sum, u) => sum + (u.customersServed || 0), 0);
  const topLeader = leaderboard[0] || null;

  document.getElementById('statTotalCashiers').textContent = totalCashiers;
  document.getElementById('statTotalServed').textContent = totalServedAll;
  document.getElementById('statTopLeaderName').textContent = topLeader
    ? `${topLeader.name} (${topLeader.customersServed}x)`
    : '-';

  // 3. Render Podium 3 Besar (Juara 1 di tengah, Juara 2 di kiri, Juara 3 di kanan)
  const podiumGrid = document.getElementById('podiumGrid');
  podiumGrid.innerHTML = '';

  // Urutan tampilan visual podium: [Juara 2, Juara 1, Juara 3] agar Juara 1 menonjol di tengah
  const podiumOrder = [
    { user: leaderboard[1], rank: 2, medal: '🥈 Juara 2', cssClass: 'rank-2' },
    { user: leaderboard[0], rank: 1, medal: '🥇 Juara 1', cssClass: 'rank-1' },
    { user: leaderboard[2], rank: 3, medal: '🥉 Juara 3', cssClass: 'rank-3' }
  ];

  podiumOrder.forEach(slot => {
    const card = document.createElement('div');
    if (slot.user) {
      card.className = `podium-card ${slot.cssClass}`;
      card.innerHTML = `
        <span class="podium-rank-badge">${slot.medal}</span>
        <img src="${resolveAssetPath(slot.user.photo)}" alt="${slot.user.name}" class="podium-avatar">
        <div class="podium-name">${slot.user.name}</div>
        <div class="podium-served">${slot.user.customersServed} Pelanggan</div>
        <div class="podium-coins">🪙 ${Number(slot.user.coins || 0).toLocaleString('id-ID')} Koin</div>
      `;
    } else {
      card.className = `podium-card ${slot.cssClass}`;
      card.innerHTML = `
        <span class="podium-rank-badge">${slot.medal}</span>
        <p style="color:#94A3B8; padding:28px 0; font-weight:700;">Belum ada kasir</p>
      `;
    }
    podiumGrid.appendChild(card);
  });

  // 4. Render Tabel Peringkat Lengkap seluruh kasir
  const tableBody = document.getElementById('leaderboardTableBody');
  tableBody.innerHTML = '';

  leaderboard.forEach((user, index) => {
    const rank = index + 1;
    const isCurrent = currentUser && currentUser.username === user.username;
    const rankIcon = rank === 1 ? '🥇 #1' : rank === 2 ? '🥈 #2' : rank === 3 ? '🥉 #3' : `#${rank}`;

    const tr = document.createElement('tr');
    if (isCurrent) {
      tr.style.backgroundColor = '#F0FDF4';
    }

    tr.innerHTML = `
      <td style="font-family:var(--font-title); font-size:1.05rem;">${rankIcon}</td>
      <td>
        <div class="lb-cashier-cell">
          <img src="${resolveAssetPath(user.photo)}" alt="${user.name}">
          <div>
            <strong>${user.name}</strong>
            ${isCurrent ? '<span class="badge-active-user">Sedang Login</span>' : ''}
            <div style="font-size:0.78rem; color:#64748B;">@${user.username}</div>
          </div>
        </div>
      </td>
      <td style="font-family:var(--font-title); color:var(--green-dark); font-size:1.1rem;">
        ${user.customersServed} Pelanggan
      </td>
      <td style="color:var(--orange-dark);">
        🪙 ${Number(user.coins || 0).toLocaleString('id-ID')}
      </td>
      <td style="color:#64748B; font-size:0.85rem;">${user.lastPlayed || '-'}</td>
    `;
    tableBody.appendChild(tr);
  });

  // 5. Tombol Reset Data ke Awal (opsional untuk presentasi/demo ulang)
  const btnReset = document.getElementById('btnResetDashboard');
  if (btnReset) {
    btnReset.addEventListener('click', () => {
      if (confirm('Yakin ingin mengembalikan data LocalStorage ke data contoh awal?')) {
        StorageManager.resetAllData();
        window.location.reload();
      }
    });
  }
});