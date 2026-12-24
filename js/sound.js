/**
 * ==============================================================================
 * MINI MARKET SIMULATOR - SOUND.JS (EFEK SUARA WEB AUDIO API)
 * ==============================================================================
 * File ini menghasilkan efek suara interaktif (klik, beep scanner, koin, menang)
 * langsung menggunakan API audio bawaan browser (Web Audio API).
 * Keunggulan: 100% berjalan offline tanpa perlu file MP3 eksternal!
 * ==============================================================================
 */

const SoundFX = {
  ctx: null,

  // Inisialisasi AudioContext saat tombol pertama kali ditekan
  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },

  // Cek apakah suara aktif di LocalStorage
  canPlay() {
    return typeof StorageManager === 'undefined' ? true : StorageManager.isSoundEnabled();
  },

  // Helper membuat satu nada singkat
  playTone(freq, duration, type = 'sine', volume = 0.12, delay = 0) {
    if (!this.canPlay()) return;
    this.init();
    if (!this.ctx) return;

    const startTime = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.005, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration);
  },

  // Suara klik tombol ceria
  playClick() {
    this.playTone(520, 0.06, 'sine', 0.1);
  },

  // Suara "BEEP!" pemindai barcode di mesin kasir
  playScannerBeep() {
    this.playTone(1760, 0.11, 'square', 0.1);
  },

  // Suara laci uang kasir terbuka ("Ka-ching!")
  playCashDrawer() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      this.playTone(freq, 0.18, 'triangle', 0.13, idx * 0.07);
    });
  },

  // Suara jingle gembira saat jawaban matematika atau kembalian benar
  playSuccess() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      this.playTone(freq, 0.2, 'sine', 0.13, idx * 0.08);
    });
  },

  // Suara lembut saat jawaban kurang tepat (ramah anak)
  playWrong() {
    this.playTone(300, 0.15, 'triangle', 0.12, 0);
    this.playTone(230, 0.2, 'triangle', 0.12, 0.12);
  }
};
