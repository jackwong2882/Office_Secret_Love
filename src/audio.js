// Web Audio API procedural sound effects & dynamic BGM (zero external assets)
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.bgmMode = 'idle'; // 'idle' | 'play' | 'love' | 'danger'
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) {
      this.stopBgm();
    } else if (this.bgmMode !== 'idle') {
      this.startBgm(this.bgmMode);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) this.playUiClick();
    return this.muted;
  }

  _tone(freq, dur, type = 'sine', vol = 0.12, delay = 0, slideTo = null) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.02, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playUiClick() {
    this._tone(580, 0.07, 'triangle', 0.11, 0, 760);
  }

  playComicPop(panelIndex) {
    const notes = [440, 523.25, 659.25, 783.99];
    const base = notes[panelIndex % notes.length];
    this._tone(base, 0.14, 'triangle', 0.13, 0, base * 1.12);
    this._tone(base * 1.5, 0.12, 'sine', 0.08, 0.05);
  }

  playHoldStart() {
    this._tone(392, 0.1, 'sine', 0.12, 0, 587);
    this._tone(587, 0.12, 'triangle', 0.1, 0.06, 784);
  }

  playHeartTick(comboLevel) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const f = scale[Math.min(comboLevel, scale.length - 1)] + (Math.random() * 14 - 7);
    this._tone(f, 0.09, 'sine', 0.07, 0, f * 1.05);
  }

  playComboUp(level) {
    const chords = [
      [523, 659, 784],
      [587, 740, 880],
      [659, 830, 988],
      [784, 988, 1175],
      [880, 1108, 1318, 1760],
    ];
    const notes = chords[Math.min(level - 1, chords.length - 1)];
    notes.forEach((n, idx) => {
      this._tone(n, 0.22, 'triangle', 0.11, idx * 0.055);
    });
  }

  playKiss() {
    this._tone(340, 0.08, 'sine', 0.14, 0, 880);
    this._tone(1046, 0.18, 'triangle', 0.12, 0.07, 1318);
    this._tone(1568, 0.22, 'sine', 0.09, 0.13);
  }

  playReleaseWork() {
    this._tone(520, 0.08, 'sine', 0.09, 0, 220);
    this._tone(900, 0.025, 'square', 0.035, 0.07);
    this._tone(1050, 0.025, 'square', 0.035, 0.12);
    this._tone(850, 0.025, 'square', 0.035, 0.17);
  }

  playPerfectDodge() {
    // Crisp arcade time-freeze chime + triumphant golden chord!
    this._tone(880, 0.12, 'triangle', 0.15, 0, 1174.66);
    this._tone(1174.66, 0.16, 'triangle', 0.14, 0.05, 1567.98);
    this._tone(1760, 0.26, 'sine', 0.12, 0.11);
  }

  playDistraction() {
    // Playful cartoon ring/lure sound
    this._tone(660, 0.08, 'square', 0.07, 0, 880);
    this._tone(880, 0.08, 'square', 0.07, 0.09, 660);
    this._tone(987.77, 0.16, 'triangle', 0.11, 0.18, 1318.5);
  }

  playBonusPickup() {
    // Sparkly coin/gem arpeggio
    this._tone(783.99, 0.08, 'triangle', 0.12, 0);
    this._tone(1046.5, 0.1, 'triangle', 0.13, 0.06);
    this._tone(1567.98, 0.18, 'sine', 0.12, 0.12);
  }

  playElevatorDing() {
    // Classic bright metallic elevator bell "DING-DONG!"
    this._tone(1046.5, 0.32, 'sine', 0.14, 0);
    this._tone(1318.5, 0.42, 'sine', 0.13, 0.16);
  }

  playCctvAlert() {
    this._tone(920, 0.07, 'sawtooth', 0.06, 0, 720);
    this._tone(920, 0.07, 'sawtooth', 0.06, 0.09, 720);
  }

  playWarning(urgent = false) {
    if (urgent) {
      this._tone(440, 0.09, 'sawtooth', 0.08, 0, 390);
      this._tone(587, 0.12, 'sawtooth', 0.09, 0.1, 520);
    } else {
      this._tone(210, 0.08, 'triangle', 0.13, 0, 140);
      this._tone(260, 0.08, 'triangle', 0.13, 0.12, 170);
      this._tone(520, 0.11, 'sine', 0.08, 0.24, 480);
    }
  }

  playSafeDodge() {
    this._tone(659.25, 0.1, 'triangle', 0.11, 0);
    this._tone(880, 0.18, 'triangle', 0.12, 0.08);
  }

  playCaught() {
    this._tone(420, 0.18, 'sawtooth', 0.11, 0, 310);
    this._tone(310, 0.22, 'sawtooth', 0.11, 0.16, 170);
    this._tone(170, 0.3, 'triangle', 0.13, 0.34, 110);
  }

  playLevelWin() {
    const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.48, 0.58];
    melody.forEach((n, i) => {
      this._tone(n, i === melody.length - 1 ? 0.45 : 0.14, 'triangle', 0.13, times[i]);
    });
  }

  playBlackout() {
    this._tone(340, 0.28, 'sine', 0.14, 0, 110);
    this._tone(659.25, 0.18, 'triangle', 0.11, 0.24);
    this._tone(880, 0.24, 'triangle', 0.11, 0.34);
  }

  playGoldenWindow() {
    this._tone(783.99, 0.11, 'sine', 0.1, 0);
    this._tone(1046.5, 0.14, 'triangle', 0.11, 0.08);
    this._tone(1318.5, 0.2, 'sine', 0.1, 0.16);
  }

  setBgmMode(mode) {
    if (this.bgmMode === mode && this.bgmTimer) return;
    this.bgmMode = mode;
    if (mode === 'idle' || this.muted) {
      this.stopBgm();
      return;
    }
    this.startBgm(mode);
  }

  startBgm(mode) {
    this.stopBgm();
    if (this.muted) return;
    const tempoMs = mode === 'danger' ? 185 : mode === 'love' ? 235 : 310;
    const playNotes = [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 440.0, 349.23];
    const loveNotes = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99];
    const dangerNotes = [220, 233.08, 220, 261.63, 220, 233.08, 293.66, 261.63];

    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const seq =
        this.bgmMode === 'danger'
          ? dangerNotes
          : this.bgmMode === 'love'
          ? loveNotes
          : playNotes;
      const n = seq[this.bgmStep % seq.length];
      this.bgmStep++;
      this._tone(
        n,
        this.bgmMode === 'danger' ? 0.08 : 0.16,
        this.bgmMode === 'danger' ? 'triangle' : 'sine',
        this.bgmMode === 'danger' ? 0.045 : 0.032
      );
    }, tempoMs);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const sound = new SoundEngine();
