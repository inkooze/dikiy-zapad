// Pure Web Audio API Frontier Sound Engine (zero external MP3 dependencies!)

class FrontierSoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private musicVol = 0.22;
  private sfxVol = 0.6;
  private muted = false;
  private unlocked = false;

  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.gain.value = this.muted ? 0 : this.musicVol;
      this.sfxGain.gain.value = this.muted ? 0 : this.sfxVol;
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.unlocked = true;
      this.startCountryMusic();
    } catch {
      // Audio unavailable
    }
  }

  setSettings(musicVol: number, sfxVol: number, muted: boolean) {
    this.musicVol = musicVol;
    this.sfxVol = sfxVol;
    this.muted = muted;
    if (this.musicGain) this.musicGain.gain.value = muted ? 0 : musicVol * 0.4;
    if (this.sfxGain) this.sfxGain.gain.value = muted ? 0 : sfxVol;
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType = 'triangle',
    vol = 0.18,
    delay = 0,
    slideTo?: number,
    targetGain?: GainNode | null
  ) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + Math.min(0.02, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(targetGain ?? this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private noise(dur: number, vol = 0.1, delay = 0, freq = 900) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const sr = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * dur));
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    const now = this.ctx.currentTime + delay;
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  private startCountryMusic() {
    if (this.musicTimer !== null) return;
    // Cozy warm G-major country fingerpicking pattern (G - C - D - G)
    const chords = [
      [196, 247, 294, 392, 294, 247, 330, 294],
      [262, 330, 392, 523, 392, 330, 440, 392],
      [294, 370, 440, 587, 440, 370, 494, 440],
      [196, 247, 294, 392, 494, 392, 294, 247],
    ];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.musicVol <= 0.01) return;
      if (this.ctx.state !== 'running') return;
      const bar = Math.floor(this.stepIdx / 8) % chords.length;
      const note = chords[bar][this.stepIdx % 8];
      const isBass = this.stepIdx % 4 === 0;
      this.tone(
        isBass ? note * 0.5 : note,
        isBass ? 0.55 : 0.34,
        isBass ? 'sine' : 'triangle',
        isBass ? 0.14 : 0.09,
        0,
        undefined,
        this.musicGain
      );
      if (this.stepIdx % 8 === 2 || this.stepIdx % 8 === 6) {
        this.tone(note * 1.5, 0.22, 'triangle', 0.045, 0.02, undefined, this.musicGain);
      }
      this.stepIdx++;
    }, 340);
  }

  play(name: string) {
    if (!this.unlocked) this.unlock();
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'click':
        this.tone(620, 0.06, 'sine', 0.1, 0, 520);
        break;
      case 'chop':
        this.noise(0.09, 0.22, 0, 620);
        this.tone(180, 0.08, 'triangle', 0.18, 0, 90);
        break;
      case 'rock':
        this.tone(980, 0.06, 'square', 0.08, 0, 540);
        this.noise(0.07, 0.18, 0.01, 1800);
        break;
      case 'plow':
        this.noise(0.16, 0.14, 0, 420);
        break;
      case 'plant':
        this.tone(360, 0.08, 'sine', 0.14, 0, 520);
        this.tone(480, 0.09, 'sine', 0.12, 0.06, 660);
        break;
      case 'harvest':
        this.tone(440, 0.09, 'triangle', 0.16, 0, 660);
        this.tone(554, 0.11, 'triangle', 0.15, 0.06, 780);
        this.tone(659, 0.14, 'triangle', 0.14, 0.12);
        break;
      case 'coin':
        this.tone(988, 0.07, 'sine', 0.14, 0);
        this.tone(1319, 0.18, 'sine', 0.14, 0.06);
        break;
      case 'xp':
        this.tone(740, 0.08, 'triangle', 0.11, 0);
        this.tone(1046, 0.12, 'triangle', 0.11, 0.05);
        break;
      case 'hammer':
        this.noise(0.06, 0.2, 0, 1200);
        this.tone(280, 0.09, 'square', 0.1, 0, 110);
        break;
      case 'buildComplete':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.16, i * 0.08));
        break;
      case 'levelUp':
        [392, 494, 587, 784, 988, 1175].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.15, i * 0.07));
        break;
      case 'chicken':
        this.tone(760, 0.08, 'sawtooth', 0.05, 0, 960);
        this.tone(860, 0.08, 'sawtooth', 0.05, 0.09, 640);
        break;
      case 'sheep':
        this.tone(360, 0.22, 'sawtooth', 0.06, 0, 320);
        break;
      case 'pig':
        this.tone(220, 0.12, 'sawtooth', 0.08, 0, 340);
        this.noise(0.08, 0.08, 0.02, 400);
        break;
      case 'goat':
        this.tone(420, 0.18, 'triangle', 0.1, 0, 350);
        break;
      case 'cow':
        this.tone(155, 0.35, 'sawtooth', 0.08, 0, 130);
        break;
      case 'horse':
        this.tone(520, 0.12, 'sawtooth', 0.06, 0, 820);
        this.tone(780, 0.18, 'sawtooth', 0.05, 0.1, 390);
        break;
      case 'wolf':
        this.tone(240, 0.22, 'sawtooth', 0.07, 0, 520);
        this.tone(520, 0.26, 'sine', 0.07, 0.18, 280);
        break;
      case 'bear':
        this.tone(95, 0.28, 'sawtooth', 0.12, 0, 62);
        this.noise(0.22, 0.12, 0, 260);
        break;
      case 'snake':
        this.noise(0.22, 0.14, 0, 4200);
        break;
      case 'gunshot':
        this.noise(0.14, 0.28, 0, 900);
        this.tone(190, 0.12, 'sawtooth', 0.18, 0, 45);
        break;
      case 'targetHit':
        this.tone(1100, 0.09, 'sine', 0.16, 0, 1500);
        this.tone(1480, 0.12, 'triangle', 0.12, 0.05);
        break;
      case 'splash':
        this.noise(0.18, 0.14, 0, 1400);
        this.tone(320, 0.12, 'sine', 0.09, 0, 160);
        break;
      case 'fishCatch':
        [523, 659, 784].forEach((f, i) => this.tone(f, 0.15, 'sine', 0.14, i * 0.06));
        break;
      case 'cardFlip':
        this.noise(0.05, 0.12, 0, 2600);
        break;
      case 'pokerWin':
        [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.15, i * 0.07));
        break;
      case 'trainWhistle':
        this.tone(370, 0.45, 'triangle', 0.13, 0);
        this.tone(440, 0.45, 'triangle', 0.11, 0);
        this.tone(370, 0.55, 'triangle', 0.12, 0.52);
        this.tone(440, 0.55, 'triangle', 0.1, 0.52);
        break;
    }
  }
}

export const soundEngine = new FrontierSoundEngine();
