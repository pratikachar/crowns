import { SettingsState } from './types';

export type MusicMode = 'campaign' | 'battle';

class AudioManager {
  private ctx: AudioContext | null = null;
  private campaignMusic: HTMLAudioElement | null = null;
  private battleMusic: HTMLAudioElement | null = null;
  private crusadeChoir: HTMLAudioElement | null = null;
  private jihadChant: HTMLAudioElement | null = null;
  private activeHolyWarCue: HTMLAudioElement | null = null;
  private bgmDuckMult = 1.0;
  private musicMode: MusicMode = 'campaign';
  private unlocked = false;
  private masterVolume = 0.8;
  private musicVolume = 0.45;
  private sfxVolume = 0.75;
  private muted = false;

  // Rate-limiting timestamps for dense battle SFX
  private lastSfxTime: Record<string, number> = {};

  // Procedural medieval ambient fallback scheduler (Dorian lute/flute/drum)
  private synthTimer: number | null = null;
  private synthStep = 0;
  private useSynthFallback = false;
  private musicPaused = false;

  public applySettings(settings: SettingsState): void {
    this.masterVolume = settings.masterVolume;
    this.musicVolume = settings.musicVolume;
    this.sfxVolume = settings.sfxVolume;
    this.muted = Boolean(settings.muted);
    this.updateMusicVolumes();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private get effectiveMusicGain(): number {
    if (this.muted) return 0;
    return Math.max(0, Math.min(1, this.masterVolume * this.musicVolume * this.bgmDuckMult));
  }

  private get sfxGain(): number {
    if (this.muted) return 0;
    return Math.max(0, Math.min(1, this.masterVolume * this.sfxVolume));
  }

  private get holyWarCueGain(): number {
    if (this.muted) return 0;
    // Respects both SFX and Music settings (uses the higher of SFX or Music scaled by Master)
    const level = Math.max(this.sfxVolume, this.musicVolume * 0.9);
    return Math.max(0, Math.min(1, this.masterVolume * level * 0.92));
  }

  private canPlaySfx(key: string, minGapMs: number): boolean {
    if (!this.ctx || this.sfxGain <= 0.01) return false;
    const now = performance.now();
    const prev = this.lastSfxTime[key] ?? 0;
    if (now - prev < minGapMs) return false;
    this.lastSfxTime[key] = now;
    return true;
  }

  private updateMusicVolumes(): void {
    const vol = this.effectiveMusicGain;
    if (this.campaignMusic) {
      this.campaignMusic.volume = this.musicMode === 'campaign' ? vol : 0;
    }
    if (this.battleMusic) {
      this.battleMusic.volume = this.musicMode === 'battle' ? vol : 0;
    }
    if (this.activeHolyWarCue) {
      this.activeHolyWarCue.volume = this.holyWarCueGain;
    }
  }

  private stopHolyWarCue(): void {
    if (this.activeHolyWarCue) {
      this.activeHolyWarCue.pause();
      try {
        this.activeHolyWarCue.currentTime = 0;
      } catch {
        // Ignore if metadata not loaded
      }
      this.activeHolyWarCue = null;
    }
    this.bgmDuckMult = 1.0;
    this.updateMusicVolumes();
  }

  public stopMusic(): void {
    this.musicMode = 'campaign';
    this.musicPaused = true;
    this.stopHolyWarCue();
    if (this.campaignMusic) {
      this.campaignMusic.pause();
      try {
        this.campaignMusic.currentTime = 0;
      } catch {
        // Ignore if media metadata is not yet loaded
      }
    }
    if (this.battleMusic) {
      this.battleMusic.pause();
      try {
        this.battleMusic.currentTime = 0;
      } catch {
        // Ignore if media metadata is not yet loaded
      }
    }
  }

  public setMusicMode(mode: MusicMode): void {
    const modeChanged = this.musicMode !== mode;
    this.musicMode = mode;
    this.musicPaused = false;
    if (!this.unlocked) return;

    const target = mode === 'battle' ? this.battleMusic : this.campaignMusic;
    const other = mode === 'battle' ? this.campaignMusic : this.battleMusic;

    if (modeChanged && other) {
      other.volume = 0;
      if (!other.paused) other.pause();
    }
    if (target) {
      target.volume = this.effectiveMusicGain;
      if (target.paused && this.effectiveMusicGain > 0.005) {
        target.play().catch(() => {
          this.enableSynthFallback();
        });
      }
    }
  }

  public unlock(): void {
    this.musicPaused = false;
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      const active = this.musicMode === 'battle' ? this.battleMusic : this.campaignMusic;
      if (active && active.paused && this.effectiveMusicGain > 0.005) {
        active.play().catch(() => {});
      }
      return;
    }
    this.unlocked = true;

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    } catch {
      this.ctx = null;
    }

    try {
      this.campaignMusic = new Audio('assets/audio/medieval_theme.mp3');
      this.campaignMusic.loop = true;
      this.campaignMusic.preload = 'auto';

      this.battleMusic = new Audio('assets/audio/medieval_battle.mp3');
      this.battleMusic.loop = true;
      this.battleMusic.preload = 'auto';

      this.crusadeChoir = new Audio('assets/audio/crusade_choir.mp3');
      this.crusadeChoir.preload = 'auto';

      this.jihadChant = new Audio('assets/audio/jihad_chant.mp3');
      this.jihadChant.preload = 'auto';

      this.updateMusicVolumes();
      const active = this.musicMode === 'battle' ? this.battleMusic : this.campaignMusic;
      active.play().catch(() => {
        this.enableSynthFallback();
      });
    } catch {
      this.campaignMusic = null;
      this.battleMusic = null;
      this.crusadeChoir = null;
      this.jihadChant = null;
      this.enableSynthFallback();
    }
  }

  private enableSynthFallback(): void {
    if (this.useSynthFallback || !this.ctx) return;
    this.useSynthFallback = true;
    // Gentle historical D-Dorian medieval lute/harp/frame-drum pattern fallback
    const campaignNotes = [293.66, 329.63, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66];
    const battleNotes = [293.66, 293.66, 349.23, 440.0, 493.88, 440.0, 349.23, 329.63];

    this.synthTimer = window.setInterval(() => {
      if (this.musicPaused || !this.ctx || this.ctx.state !== 'running') return;
      const vol = this.effectiveMusicGain;
      if (vol <= 0.01) return;

      const t = this.ctx.currentTime;
      const isBattle = this.musicMode === 'battle';
      const seq = isBattle ? battleNotes : campaignNotes;
      const freq = seq[this.synthStep % seq.length];

      // Plucked lute/harp voice
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08 * vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + (isBattle ? 0.34 : 0.6));
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.65);

      // Frame drum pulse on downbeats
      if (this.synthStep % (isBattle ? 2 : 4) === 0) {
        const drum = this.ctx.createOscillator();
        const dGain = this.ctx.createGain();
        drum.type = 'sine';
        drum.frequency.setValueAtTime(isBattle ? 115 : 95, t);
        drum.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        dGain.gain.setValueAtTime((isBattle ? 0.14 : 0.07) * vol, t);
        dGain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        drum.connect(dGain).connect(this.ctx.destination);
        drum.start(t);
        drum.stop(t + 0.18);
      }
      this.synthStep++;
    }, 440);
  }

  private createNoiseBuffer(durationSec: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * durationSec));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  public playClick(): void {
    if (!this.canPlaySfx('click', 30) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(260, t + 0.055);
    gain.gain.setValueAtTime(0.16 * this.sfxGain, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.065);
  }

  public playCardSlide(): void {
    if (!this.canPlaySfx('card', 50) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.sfxGain;

    // 1. Warm paper slide whoosh (descending sweep as card slides onto the map)
    const slideLen = Math.floor(this.ctx.sampleRate * 0.16);
    const slideBuf = this.ctx.createBuffer(1, slideLen, this.ctx.sampleRate);
    const slideData = slideBuf.getChannelData(0);
    for (let i = 0; i < slideLen; i++) {
      const u = i / slideLen;
      const env = Math.sin(u * Math.PI) * (0.78 + 0.22 * Math.sin(u * 26));
      slideData[i] = (Math.random() * 2 - 1) * env * 0.42;
    }
    const slideSrc = this.ctx.createBufferSource();
    slideSrc.buffer = slideBuf;
    const slideFilter = this.ctx.createBiquadFilter();
    slideFilter.type = 'bandpass';
    slideFilter.frequency.setValueAtTime(2550, t);
    slideFilter.frequency.exponentialRampToValueAtTime(1120, t + 0.15);
    slideFilter.Q.setValueAtTime(1.25, t);
    const slideGain = this.ctx.createGain();
    slideGain.gain.setValueAtTime(0.28 * g, t);
    slideGain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    slideSrc.connect(slideFilter).connect(slideGain).connect(this.ctx.destination);
    slideSrc.start(t);

    // 2. Subtle high-frequency parchment rustle (crisp vellum fiber flutter)
    const rustleLen = Math.floor(this.ctx.sampleRate * 0.11);
    const rustleBuf = this.ctx.createBuffer(1, rustleLen, this.ctx.sampleRate);
    const rustleData = rustleBuf.getChannelData(0);
    for (let i = 0; i < rustleLen; i++) {
      const u = i / rustleLen;
      const flutter = Math.pow(Math.sin(u * Math.PI), 0.7) * (0.55 + 0.45 * Math.cos(u * 42));
      rustleData[i] = (Math.random() * 2 - 1) * flutter * 0.26;
    }
    const rustleSrc = this.ctx.createBufferSource();
    rustleSrc.buffer = rustleBuf;
    const rustleFilter = this.ctx.createBiquadFilter();
    rustleFilter.type = 'bandpass';
    rustleFilter.frequency.setValueAtTime(3400, t + 0.015);
    rustleFilter.Q.setValueAtTime(1.9, t + 0.015);
    const rustleGain = this.ctx.createGain();
    rustleGain.gain.setValueAtTime(0.16 * g, t + 0.015);
    rustleGain.gain.exponentialRampToValueAtTime(0.001, t + 0.125);
    rustleSrc.connect(rustleFilter).connect(rustleGain).connect(this.ctx.destination);
    rustleSrc.start(t + 0.015);

    // 3. Soft vellum placement tap on the wooden table
    const tapT = t + 0.105;
    const tapOsc = this.ctx.createOscillator();
    const tapGain = this.ctx.createGain();
    tapOsc.type = 'triangle';
    tapOsc.frequency.setValueAtTime(210, tapT);
    tapOsc.frequency.exponentialRampToValueAtTime(95, tapT + 0.04);
    tapGain.gain.setValueAtTime(0.09 * g, tapT);
    tapGain.gain.exponentialRampToValueAtTime(0.001, tapT + 0.045);
    tapOsc.connect(tapGain).connect(this.ctx.destination);
    tapOsc.start(tapT);
    tapOsc.stop(tapT + 0.05);
  }

  public playCardDraw(cardIndex = 0): void {
    if (!this.canPlaySfx('card_draw', 35) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.sfxGain;
    const pitchBoost = 1 + Math.min(cardIndex, 6) * 0.045;

    // 1. Soft paper slide whoosh (ascending sweep as card glides from deck)
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.14);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const u = i / bufferSize;
      const env = Math.sin(u * Math.PI) * (0.8 + 0.2 * Math.sin(u * 22));
      data[i] = (Math.random() * 2 - 1) * env * 0.36;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200 * pitchBoost, t);
    filter.frequency.exponentialRampToValueAtTime(2650 * pitchBoost, t + 0.12);
    filter.Q.setValueAtTime(1.4, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22 * g, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t);

    // 2. Delicate parchment rustle during the 3D flip
    const rustleStart = t + 0.055;
    const rustleLen = Math.floor(this.ctx.sampleRate * 0.1);
    const rustleBuf = this.ctx.createBuffer(1, rustleLen, this.ctx.sampleRate);
    const rustleData = rustleBuf.getChannelData(0);
    for (let i = 0; i < rustleLen; i++) {
      const u = i / rustleLen;
      const env = Math.sin(u * Math.PI) * (0.55 + 0.45 * Math.sin(u * 38));
      rustleData[i] = (Math.random() * 2 - 1) * env * 0.22;
    }
    const rustleSrc = this.ctx.createBufferSource();
    rustleSrc.buffer = rustleBuf;
    const rustleBp = this.ctx.createBiquadFilter();
    rustleBp.type = 'bandpass';
    rustleBp.frequency.setValueAtTime(3250 * pitchBoost, rustleStart);
    rustleBp.Q.setValueAtTime(2.0, rustleStart);
    const rustleGain = this.ctx.createGain();
    rustleGain.gain.setValueAtTime(0.14 * g, rustleStart);
    rustleGain.gain.exponentialRampToValueAtTime(0.001, rustleStart + 0.1);
    rustleSrc.connect(rustleBp).connect(rustleGain).connect(this.ctx.destination);
    rustleSrc.start(rustleStart);

    // 3. Subtle crisp flip snap slightly after slide begins
    const snapTime = t + 0.095;
    const osc = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340 * pitchBoost, snapTime);
    osc.frequency.exponentialRampToValueAtTime(190 * pitchBoost, snapTime + 0.04);
    sGain.gain.setValueAtTime(0.075 * g, snapTime);
    sGain.gain.exponentialRampToValueAtTime(0.001, snapTime + 0.045);
    osc.connect(sGain).connect(this.ctx.destination);
    osc.start(snapTime);
    osc.stop(snapTime + 0.05);
  }

  public playCoins(): void {
    if (!this.canPlaySfx('coins', 80) || !this.ctx) return;
    const t = this.ctx.currentTime;
    [1318, 1760, 2093].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.045);
      gain.gain.setValueAtTime(0.12 * this.sfxGain, t + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.045 + 0.18);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t + idx * 0.045);
      osc.stop(t + idx * 0.045 + 0.19);
    });
  }

  public playHorn(): void {
    if (!this.canPlaySfx('horn', 250) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.linearRampToValueAtTime(220, t + 0.18);
    osc2.frequency.setValueAtTime(165.8, t);
    osc2.frequency.linearRampToValueAtTime(220.6, t + 0.18);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.18 * this.sfxGain, t + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc2.start(t);
    osc.stop(t + 0.68);
    osc2.stop(t + 0.68);
  }

  // Metallic steel sword clash (layered inharmonic partials + high-pass metallic noise)
  public playSwordClash(): void {
    if (!this.canPlaySfx('sword', 95) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.sfxGain;
    const base = 1450 + Math.random() * 650;

    // 1. Metallic ring partials
    [base, base * 1.47, base * 2.13].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.11);
      gain.gain.setValueAtTime((idx === 0 ? 0.085 : 0.045) * g, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.12 + idx * 0.03);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16 + idx * 0.03);
    });

    // 2. Crisp impact transient noise
    const buf = this.createNoiseBuffer(0.06);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2400, t);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.11 * g, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      src.connect(hp).connect(nGain).connect(this.ctx.destination);
      src.start(t);
    }
  }

  // Bowstring twang + feathered arrow release whoosh
  public playBowTwang(): void {
    if (!this.canPlaySfx('bow', 85) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.sfxGain;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const startF = 230 + Math.random() * 45;
    osc.frequency.setValueAtTime(startF, t);
    osc.frequency.exponentialRampToValueAtTime(115, t + 0.095);
    gain.gain.setValueAtTime(0.11 * g, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);

    const buf = this.createNoiseBuffer(0.09);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, t);
      bp.frequency.exponentialRampToValueAtTime(950, t + 0.085);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.09 * g, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      src.connect(bp).connect(nGain).connect(this.ctx.destination);
      src.start(t);
    }
  }

  // Legacy alias kept for compatibility
  public playArrow(): void {
    this.playBowTwang();
  }

  // Arrow impact thud
  public playArrowImpact(): void {
    if (!this.canPlaySfx('arrow_hit', 75) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.sfxGain;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190 + Math.random() * 50, t);
    osc.frequency.exponentialRampToValueAtTime(70, t + 0.055);
    gain.gain.setValueAtTime(0.09 * g, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.065);
  }

  // Black-powder volley crack for late-era Handgunners
  public playGunpowderShot(): void {
    if (!this.canPlaySfx('gunpowder', 110) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.sfxGain;
    const buf = this.createNoiseBuffer(0.22);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1800, t);
      lp.frequency.exponentialRampToValueAtTime(260, t + 0.2);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.24 * g, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
      src.connect(lp).connect(nGain).connect(this.ctx.destination);
      src.start(t);
    }
  }

  // Thundering cavalry charge hoofbeats + brief horn burst
  public playCavalryCharge(): void {
    if (!this.canPlaySfx('cav_charge', 650) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.sfxGain;

    // 4 rapid hoofbeat thumps
    [0, 0.09, 0.17, 0.26].forEach((off, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115 - i * 6, t + off);
      osc.frequency.exponentialRampToValueAtTime(44, t + off + 0.07);
      gain.gain.setValueAtTime(0.13 * g, t + off);
      gain.gain.exponentialRampToValueAtTime(0.001, t + off + 0.075);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t + off);
      osc.stop(t + off + 0.08);
    });

    // Short brass charge call
    const horn = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const hGain = this.ctx.createGain();
    horn.type = 'sawtooth';
    horn.frequency.setValueAtTime(293.66, t + 0.04);
    horn.frequency.setValueAtTime(440, t + 0.16);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(920, t);
    hGain.gain.setValueAtTime(0.001, t + 0.04);
    hGain.gain.linearRampToValueAtTime(0.11 * g, t + 0.09);
    hGain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    horn.connect(lp).connect(hGain).connect(this.ctx.destination);
    horn.start(t + 0.04);
    horn.stop(t + 0.45);
  }

  // Heavy siege boulder / ram impact against stone wall
  public playSiegeImpact(): void {
    if (!this.canPlaySfx('siege', 220) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.sfxGain;

    // Deep sub-bass thud
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(98, t);
    sub.frequency.exponentialRampToValueAtTime(30, t + 0.28);
    sGain.gain.setValueAtTime(0.32 * g, t);
    sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    sub.connect(sGain).connect(this.ctx.destination);
    sub.start(t);
    sub.stop(t + 0.32);

    // Stone crack debris noise
    const buf = this.createNoiseBuffer(0.26);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(650, t);
      bp.Q.setValueAtTime(1.1, t);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.22 * g, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      src.connect(bp).connect(nGain).connect(this.ctx.destination);
      src.start(t);
    }
  }

  // Dramatic castle wall collapse & crumbling masonry
  public playWallCrumble(): void {
    if (!this.canPlaySfx('wall_crumble', 350) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.sfxGain;

    // Rolling collapse rumble
    const buf = this.createNoiseBuffer(0.95);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(480, t);
      lp.frequency.exponentialRampToValueAtTime(120, t + 0.9);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.3 * g, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.92);
      src.connect(lp).connect(nGain).connect(this.ctx.destination);
      src.start(t);
    }

    // Secondary stone thuds
    [0, 0.16, 0.34, 0.55].forEach((off, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(86 - idx * 8, t + off);
      osc.frequency.exponentialRampToValueAtTime(28, t + off + 0.22);
      gain.gain.setValueAtTime((0.24 - idx * 0.04) * g, t + off);
      gain.gain.exponentialRampToValueAtTime(0.001, t + off + 0.24);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t + off);
      osc.stop(t + off + 0.26);
    });
  }

  // Descending rout horn when a unit breaks
  public playRoutHorn(): void {
    if (!this.canPlaySfx('rout', 450) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.sfxGain;
    [246.94, 196.0].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t + i * 0.18);
      osc.frequency.linearRampToValueAtTime(freq * 0.92, t + i * 0.18 + 0.26);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(580, t);
      gain.gain.setValueAtTime(0.001, t + i * 0.18);
      gain.gain.linearRampToValueAtTime(0.13 * g, t + i * 0.18 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.18 + 0.3);
      osc.connect(lp).connect(gain).connect(this.ctx.destination);
      osc.start(t + i * 0.18);
      osc.stop(t + i * 0.18 + 0.32);
    });
  }

  // Heroic ascending brass rally horn
  public playRallyHorn(): void {
    if (!this.canPlaySfx('rally', 400) || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.sfxGain;
    [220, 293.66, 440].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t + i * 0.11);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(950, t);
      gain.gain.setValueAtTime(0.001, t + i * 0.11);
      gain.gain.linearRampToValueAtTime(0.15 * g, t + i * 0.11 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.38);
      osc.connect(lp).connect(gain).connect(this.ctx.destination);
      osc.start(t + i * 0.11);
      osc.stop(t + i * 0.11 + 0.42);
    });
  }

  public playFanfare(victory: boolean): void {
    if (!this.ctx || this.sfxGain <= 0.01) return;
    const t = this.ctx.currentTime;
    const g = this.sfxGain;
    const notes = victory
      ? [293.66, 369.99, 440, 587.33]
      : [329.63, 293.66, 261.63, 220];
    notes.forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc2.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.15);
      osc2.frequency.setValueAtTime(freq * 0.5, t + i * 0.15);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(victory ? 1200 : 620, t);
      gain.gain.setValueAtTime(0.001, t + i * 0.15);
      gain.gain.linearRampToValueAtTime(0.14 * g, t + i * 0.15 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.15 + 0.48);
      osc.connect(lp);
      osc2.connect(lp);
      lp.connect(gain).connect(this.ctx.destination);
      osc.start(t + i * 0.15);
      osc2.start(t + i * 0.15);
      osc.stop(t + i * 0.15 + 0.5);
      osc2.stop(t + i * 0.15 + 0.5);
    });
  }

  public playHolyWarCue(kind: 'crusade' | 'jihad'): void {
    const vol = this.holyWarCueGain;
    if (vol <= 0.01) return;

    this.stopHolyWarCue();
    const track = kind === 'crusade' ? this.crusadeChoir : this.jihadChant;
    if (track) {
      this.activeHolyWarCue = track;
      this.bgmDuckMult = 0.35;
      this.updateMusicVolumes();
      track.volume = vol;
      try {
        track.currentTime = 0;
      } catch {
        // Ignore if metadata not loaded
      }
      const restore = () => {
        if (this.activeHolyWarCue === track) {
          this.activeHolyWarCue = null;
          this.bgmDuckMult = 1.0;
          this.updateMusicVolumes();
        }
      };
      track.onended = restore;
      track.play().catch(() => {
        restore();
        this.playHolyWarSynthFallback(kind, vol);
      });
      return;
    }

    this.playHolyWarSynthFallback(kind, vol);
  }

  private playHolyWarSynthFallback(kind: 'crusade' | 'jihad', vol: number): void {
    if (!this.ctx || vol <= 0.01) return;
    const t = this.ctx.currentTime;

    if (kind === 'crusade') {
      // Solemn Gregorian fifths choir swell + deep cathedral bell toll
      const chord = [146.83, 220.0, 293.66, 329.63]; // D3, A3, D4, E4
      chord.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(520 + idx * 140, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.055 * vol, t + 0.55);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
        osc.connect(lp).connect(gain).connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 2.65);
      });
      // Deep cathedral bell
      const bell = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(196, t + 0.12);
      bGain.gain.setValueAtTime(0.14 * vol, t + 0.12);
      bGain.gain.exponentialRampToValueAtTime(0.001, t + 2.3);
      bell.connect(bGain).connect(this.ctx.destination);
      bell.start(t + 0.12);
      bell.stop(t + 2.35);
    } else {
      // Resonant Hijaz modal chant drone + echoing frame drum pulses
      const chantNotes = [146.83, 155.56, 185.0, 220.0]; // D3, Eb3, F#3, A3
      chantNotes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const bp = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t + idx * 0.28);
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(680, t + idx * 0.28);
        bp.Q.setValueAtTime(2.2, t + idx * 0.28);
        gain.gain.setValueAtTime(0.001, t + idx * 0.28);
        gain.gain.linearRampToValueAtTime(0.08 * vol, t + idx * 0.28 + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.28 + 1.4);
        osc.connect(bp).connect(gain).connect(this.ctx.destination);
        osc.start(t + idx * 0.28);
        osc.stop(t + idx * 0.28 + 1.45);
      });
      // Frame drum cadence
      [0, 0.36, 0.72, 1.08, 1.44].forEach((off) => {
        if (!this.ctx) return;
        const drum = this.ctx.createOscillator();
        const dGain = this.ctx.createGain();
        drum.type = 'sine';
        drum.frequency.setValueAtTime(110, t + off);
        drum.frequency.exponentialRampToValueAtTime(42, t + off + 0.16);
        dGain.gain.setValueAtTime(0.14 * vol, t + off);
        dGain.gain.exponentialRampToValueAtTime(0.001, t + off + 0.2);
        drum.connect(dGain).connect(this.ctx.destination);
        drum.start(t + off);
        drum.stop(t + off + 0.22);
      });
    }
  }
}

export const audio = new AudioManager();
