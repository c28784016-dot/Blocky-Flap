/**
 * Web Audio API Synthesizer for Retro 8-Bit Sound Effects & Background Music (BGM).
 * Pure JavaScript, zero external audio files, ultra-low latency, and battery efficient.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;
  public musicEnabled: boolean = true;
  public sfxVolume: number = 1.0;
  public bgmVolume: number = 1.0;

  // BGM Synthesizer state
  private isBgmPlaying: boolean = false;
  private bgmTimeoutId: number | null = null;
  private currentStep: number = 0;
  private nextNoteTime: number = 0;
  private bgmMasterGain: GainNode | null = null;
  private activeBgmOscillators: OscillatorNode[] = [];

  constructor() {
    try {
      const storedSound = localStorage.getItem('blocky_flap_sound');
      if (storedSound !== null) {
        this.enabled = storedSound === 'true';
      }
    } catch {
      this.enabled = true;
    }

    try {
      const storedMusic = localStorage.getItem('blocky_flap_music');
      if (storedMusic !== null) {
        this.musicEnabled = storedMusic === 'true';
      } else {
        // Default music state matches sound state
        this.musicEnabled = this.enabled;
      }
    } catch {
      this.musicEnabled = true;
    }

    try {
      const storedSfxVol = localStorage.getItem('blocky_flap_sfx_volume');
      if (storedSfxVol !== null) {
        const v = parseFloat(storedSfxVol);
        if (!isNaN(v) && v >= 0 && v <= 1) this.sfxVolume = v;
      }
    } catch {
      this.sfxVolume = 1.0;
    }

    try {
      const storedBgmVol = localStorage.getItem('blocky_flap_bgm_volume');
      if (storedBgmVol !== null) {
        const v = parseFloat(storedBgmVol);
        if (!isNaN(v) && v >= 0 && v <= 1) this.bgmVolume = v;
      }
    } catch {
      this.bgmVolume = 1.0;
    }
  }

  public initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setEnabled(enable: boolean) {
    this.enabled = enable;
    if (enable && this.sfxVolume <= 0) {
      this.sfxVolume = 1.0;
      try {
        localStorage.setItem('blocky_flap_sfx_volume', '1');
      } catch {}
    }
    try {
      localStorage.setItem('blocky_flap_sound', enable ? 'true' : 'false');
    } catch {
      // ignore
    }
  }

  public setMusicEnabled(enable: boolean) {
    this.musicEnabled = enable;
    if (enable && this.bgmVolume <= 0) {
      this.bgmVolume = 1.0;
      try {
        localStorage.setItem('blocky_flap_bgm_volume', '1');
      } catch {}
    }
    try {
      localStorage.setItem('blocky_flap_music', enable ? 'true' : 'false');
    } catch {
      // ignore
    }

    if (!enable) {
      this.pauseBgm();
    } else {
      if (this.isBgmPlaying) {
        this.resumeBgm();
      }
    }
  }

  public setSfxVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, vol));
    this.sfxVolume = clamped;
    if (clamped === 0) {
      this.enabled = false;
    } else {
      this.enabled = true;
    }
    try {
      localStorage.setItem('blocky_flap_sfx_volume', clamped.toString());
      localStorage.setItem('blocky_flap_sound', this.enabled ? 'true' : 'false');
    } catch {}
  }

  public setBgmVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, vol));
    this.bgmVolume = clamped;
    if (clamped === 0) {
      this.musicEnabled = false;
      this.pauseBgm();
    } else {
      const wasDisabled = !this.musicEnabled;
      this.musicEnabled = true;
      if (wasDisabled && this.isBgmPlaying) {
        this.resumeBgm();
      }
    }
    try {
      localStorage.setItem('blocky_flap_bgm_volume', clamped.toString());
      localStorage.setItem('blocky_flap_music', this.musicEnabled ? 'true' : 'false');
    } catch {}
  }

  /**
   * =========================================================================
   * 8-BIT RETRO CHIPTUNE BACKGROUND MUSIC ENGINE (Pure Web Audio API)
   * =========================================================================
   * - Lead Melody: Vintage 12.5% / 25% pulse-style square wave with quick decay.
   * - Bass Line: Deep retro triangle wave providing energetic arcade groove.
   * - Arpeggio / Harmonic Counterpoint: Light square pulse chords.
   * - Smooth tempo: 132 BPM, 16-step measures, looped infinitely.
   */
  private static readonly BPM = 136;
  private static readonly SEC_PER_BEAT = 60 / SoundEngine.BPM; // ~0.441s
  private static readonly STEP_DURATION = SoundEngine.SEC_PER_BEAT / 2; // 8th note ~0.220s

  // Note frequency definitions (Hz)
  private static readonly FREQS: Record<string, number> = {
    C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.00, A2: 110.00, B2: 123.47,
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
    REST: 0,
  };

  // 32-step cheerful arcade melody loop inspired by classic falling block chiptunes
  private static readonly LEAD_PATTERN: string[] = [
    // Phrase 1 (8 steps)
    'E4', 'B3', 'C4', 'D4', 'C4', 'B3', 'A3', 'REST',
    // Phrase 2 (8 steps)
    'A3', 'C4', 'E4', 'D4', 'C4', 'B3', 'REST', 'C4',
    // Phrase 3 (8 steps)
    'D4', 'E4', 'C4', 'A3', 'A3', 'REST', 'D4', 'F4',
    // Phrase 4 (8 steps)
    'A4', 'G4', 'F4', 'E4', 'C4', 'E4', 'D4', 'REST',
  ];

  // 32-step rhythmic bouncy bassline (Triangle Wave)
  private static readonly BASS_PATTERN: string[] = [
    'E2', 'REST', 'E3', 'REST', 'E2', 'REST', 'E3', 'REST',
    'A2', 'REST', 'A3', 'REST', 'A2', 'REST', 'A3', 'REST',
    'D2', 'REST', 'D3', 'REST', 'D2', 'REST', 'D3', 'REST',
    'E2', 'REST', 'E3', 'REST', 'A2', 'REST', 'E2', 'REST',
  ];

  // 32-step arpeggio accent channel (Crisp high pulse)
  private static readonly ARP_PATTERN: string[] = [
    'B4', 'E5', 'B4', 'E5', 'C5', 'E5', 'C5', 'E5',
    'C5', 'A5', 'C5', 'A5', 'B4', 'G5', 'B4', 'G5',
    'F4', 'D5', 'F4', 'D5', 'E4', 'C5', 'E4', 'C5',
    'D4', 'B4', 'D4', 'B4', 'C4', 'A4', 'B4', 'E5',
  ];

  public startBgm() {
    this.isBgmPlaying = true;
    if (!this.musicEnabled) return;

    this.initContext();
    if (!this.ctx) return;

    if (this.bgmTimeoutId !== null) {
      window.clearTimeout(this.bgmTimeoutId);
      this.bgmTimeoutId = null;
    }

    this.currentStep = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.scheduleBgmLoop();
  }

  public pauseBgm() {
    if (this.bgmTimeoutId !== null) {
      window.clearTimeout(this.bgmTimeoutId);
      this.bgmTimeoutId = null;
    }

    // Stop currently sounding notes
    this.activeBgmOscillators.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // ignore
      }
    });
    this.activeBgmOscillators = [];
  }

  public resumeBgm() {
    if (!this.isBgmPlaying || !this.musicEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    if (this.bgmTimeoutId !== null) {
      window.clearTimeout(this.bgmTimeoutId);
      this.bgmTimeoutId = null;
    }

    this.nextNoteTime = Math.max(this.ctx.currentTime + 0.03, this.nextNoteTime);
    this.scheduleBgmLoop();
  }

  public stopBgm() {
    this.isBgmPlaying = false;
    this.pauseBgm();
    this.currentStep = 0;
  }

  private scheduleBgmLoop = () => {
    if (!this.isBgmPlaying || !this.musicEnabled || !this.ctx) return;

    const lookAheadTime = 0.15; // Schedule 150ms in advance
    const now = this.ctx.currentTime;

    while (this.nextNoteTime < now + lookAheadTime) {
      this.playBgmStep(this.currentStep, this.nextNoteTime);
      this.currentStep = (this.currentStep + 1) % SoundEngine.LEAD_PATTERN.length;
      this.nextNoteTime += SoundEngine.STEP_DURATION;
    }

    // Run scheduler check every 40ms
    this.bgmTimeoutId = window.setTimeout(this.scheduleBgmLoop, 40);
  };

  private playBgmStep(step: number, time: number) {
    if (!this.ctx || !this.musicEnabled) return;

    const leadNote = SoundEngine.LEAD_PATTERN[step];
    const bassNote = SoundEngine.BASS_PATTERN[step];
    const arpNote = SoundEngine.ARP_PATTERN[step];

    const leadFreq = SoundEngine.FREQS[leadNote] || 0;
    const bassFreq = SoundEngine.FREQS[bassNote] || 0;
    const arpFreq = SoundEngine.FREQS[arpNote] || 0;

    // 1. LEAD VOICE (Square wave - mellow chiptune pulse)
    if (leadFreq > 0) {
      try {
        const leadOsc = this.ctx.createOscillator();
        const leadGain = this.ctx.createGain();
        leadOsc.type = 'square';
        leadOsc.frequency.setValueAtTime(leadFreq, time);

        // Gentle volume so sound effects punch clearly over the music
        const dur = SoundEngine.STEP_DURATION * 0.85;
        leadGain.gain.setValueAtTime(0.045 * this.bgmVolume, time);
        leadGain.gain.exponentialRampToValueAtTime(0.001, time + dur);

        leadOsc.connect(leadGain);
        leadGain.connect(this.ctx.destination);

        leadOsc.start(time);
        leadOsc.stop(time + dur);

        this.trackBgmOscillator(leadOsc, time + dur);
      } catch {
        // ignore
      }
    }

    // 2. BASS VOICE (Triangle wave - warm, punchy 8-bit foundation)
    if (bassFreq > 0) {
      try {
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bassOsc.type = 'triangle';
        bassOsc.frequency.setValueAtTime(bassFreq, time);

        const dur = SoundEngine.STEP_DURATION * 0.90;
        bassGain.gain.setValueAtTime(0.09 * this.bgmVolume, time);
        bassGain.gain.exponentialRampToValueAtTime(0.002, time + dur);

        bassOsc.connect(bassGain);
        bassGain.connect(this.ctx.destination);

        bassOsc.start(time);
        bassOsc.stop(time + dur);

        this.trackBgmOscillator(bassOsc, time + dur);
      } catch {
        // ignore
      }
    }

    // 3. ARPEGGIO / ACCENT (Subtle high shimmer every alternating step)
    if (arpFreq > 0 && step % 2 === 1) {
      try {
        const arpOsc = this.ctx.createOscillator();
        const arpGain = this.ctx.createGain();
        arpOsc.type = 'square';
        arpOsc.frequency.setValueAtTime(arpFreq, time);

        const dur = SoundEngine.STEP_DURATION * 0.40;
        arpGain.gain.setValueAtTime(0.018 * this.bgmVolume, time);
        arpGain.gain.exponentialRampToValueAtTime(0.001, time + dur);

        arpOsc.connect(arpGain);
        arpGain.connect(this.ctx.destination);

        arpOsc.start(time);
        arpOsc.stop(time + dur);

        this.trackBgmOscillator(arpOsc, time + dur);
      } catch {
        // ignore
      }
    }
  }

  private trackBgmOscillator(osc: OscillatorNode, stopTime: number) {
    this.activeBgmOscillators.push(osc);
    if (!this.ctx) return;
    const cleanMs = Math.max(0, (stopTime - this.ctx.currentTime) * 1000) + 50;
    setTimeout(() => {
      this.activeBgmOscillators = this.activeBgmOscillators.filter((o) => o !== osc);
    }, cleanMs);
  }

  /**
   * (a) Jump: Retro 8-bit upward pitch sweep (flappy jump)
   */
  public playJump() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(460, now + 0.11);

      gain.gain.setValueAtTime(0.25 * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.125);
    } catch {
      // Audio might be waiting for user interaction
    }
  }

  public playFlap() {
    this.playJump();
  }

  /**
   * (b) Rotate: Crisp robotic 8-bit dual-tone chirp
   */
  public playRotate() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(880, now + 0.04);

      gain.gain.setValueAtTime(0.14 * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.095);
    } catch {
      // ignore
    }
  }

  /**
   * (c) Score (+1): Delightful 4-note ascending arcade arpeggio
   */
  public playScore() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      // C5 (523.25), E5 (659.25), G5 (783.99), C6 (1046.50)
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const noteTime = now + idx * 0.05;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, noteTime);

        gain.gain.setValueAtTime(0.2 * this.sfxVolume, noteTime);
        gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.13);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(noteTime);
        osc.stop(noteTime + 0.14);
      });
    } catch {
      // ignore
    }
  }

  /**
   * Combo sound: Escalating arcade fanfare with sparkling synth arpeggio based on multiplier
   */
  public playCombo(multiplier: number) {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const pitchFactor = Math.pow(1.09, Math.min(7, Math.max(1, multiplier) - 1));
      const baseNotes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      const noteCount = Math.min(5, 2 + multiplier);

      for (let idx = 0; idx < noteCount; idx++) {
        if (!this.ctx) return;
        const noteTime = now + idx * 0.04;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = multiplier >= 3 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(baseNotes[idx] * pitchFactor, noteTime);

        const vol = Math.min(0.28, 0.18 + multiplier * 0.02) * this.sfxVolume;
        gain.gain.setValueAtTime(vol, noteTime);
        gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.13);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(noteTime);
        osc.stop(noteTime + 0.14);
      }
    } catch {
      // ignore
    }
  }

  /**
   * (d) Game Over: Nostalgic sad descent tone (minor chord descent + low rumble)
   */
  public playGameOver() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;

      // Sad descending 8-bit notes: E4 (329.6), D4 (293.7), C4 (261.6), G#3 (207.7)
      const sadNotes = [329.63, 293.66, 261.63, 207.65];
      sadNotes.forEach((freq, i) => {
        if (!this.ctx) return;
        const t = now + i * 0.1;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0.18 * this.sfxVolume, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.13);
      });

      // Low dramatic crash rumble at the end
      const rumbleOsc = this.ctx.createOscillator();
      const rumbleGain = this.ctx.createGain();

      rumbleOsc.type = 'sawtooth';
      rumbleOsc.frequency.setValueAtTime(160, now + 0.4);
      rumbleOsc.frequency.exponentialRampToValueAtTime(40, now + 0.85);

      rumbleGain.gain.setValueAtTime(0.25 * this.sfxVolume, now + 0.4);
      rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

      rumbleOsc.connect(rumbleGain);
      rumbleGain.connect(this.ctx.destination);

      rumbleOsc.start(now + 0.4);
      rumbleOsc.stop(now + 0.86);
    } catch {
      // ignore
    }
  }

  /**
   * Pause & Resume sounds
   */
  public playPause() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(700, now);
      osc.frequency.setValueAtTime(350, now + 0.05);
      gain.gain.setValueAtTime(0.12 * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    } catch {
      // ignore
    }
  }

  public playResume() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(350, now);
      osc.frequency.setValueAtTime(700, now + 0.05);
      gain.gain.setValueAtTime(0.12 * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    } catch {
      // ignore
    }
  }

  /**
   * Fanfare chime when claiming a Daily Mission Badge reward!
   */
  public playMissionClaim() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      // Bright triumphant fanfare arpeggio: C5 -> G5 -> C6 -> E6
      const notes = [523.25, 783.99, 1046.5, 1318.51];
      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const noteTime = now + idx * 0.08;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, noteTime);

        gain.gain.setValueAtTime(0.22 * this.sfxVolume, noteTime);
        gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.25);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(noteTime);
        osc.stop(noteTime + 0.26);
      });
    } catch {
      // ignore
    }
  }

  /**
   * Fast Fall / Soft Drop audio: Quick diving thruster swoosh
   */
  public playFastFall() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);

      gain.gain.setValueAtTime(0.16 * this.sfxVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.135);
    } catch {
      // ignore
    }
  }

  /**
   * Speed Up alert chime when obstacle speed increases
   */
  public playSpeedUp() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [440, 659.25, 880];
      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const noteTime = now + idx * 0.05;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, noteTime);

        gain.gain.setValueAtTime(0.18 * this.sfxVolume, noteTime);
        gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.12);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(noteTime);
        osc.stop(noteTime + 0.13);
      });
    } catch {
      // ignore
    }
  }

  /**
   * Invincibility Shield power-up collected chime
   */
  public playShieldPickup() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      // Resonant celestial shimmer: E5, G#5, B5, E6
      const notes = [659.25, 830.61, 987.77, 1318.51];
      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const noteTime = now + idx * 0.045;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, noteTime);

        gain.gain.setValueAtTime(0.24 * this.sfxVolume, noteTime);
        gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.22);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(noteTime);
        osc.stop(noteTime + 0.23);
      });
    } catch {
      // ignore
    }
  }

  /**
   * Invincibility Shield deflection/break sound when safely absorbing an obstacle impact
   */
  public playShieldBreak() {
    if (!this.enabled) return;
    this.initContext();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;

      // 1. High crystalline energy burst
      const highOsc = this.ctx.createOscillator();
      const highGain = this.ctx.createGain();
      highOsc.type = 'triangle';
      highOsc.frequency.setValueAtTime(1400, now);
      highOsc.frequency.exponentialRampToValueAtTime(450, now + 0.18);

      highGain.gain.setValueAtTime(0.25 * this.sfxVolume, now);
      highGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

      highOsc.connect(highGain);
      highGain.connect(this.ctx.destination);
      highOsc.start(now);
      highOsc.stop(now + 0.2);

      // 2. Heavy deflection bass thump
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bassOsc.type = 'sawtooth';
      bassOsc.frequency.setValueAtTime(260, now);
      bassOsc.frequency.exponentialRampToValueAtTime(70, now + 0.28);

      bassGain.gain.setValueAtTime(0.3 * this.sfxVolume, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      bassOsc.connect(bassGain);
      bassGain.connect(this.ctx.destination);
      bassOsc.start(now);
      bassOsc.stop(now + 0.29);
    } catch {
      // ignore
    }
  }
}

export const sound = new SoundEngine();
