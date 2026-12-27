/**
 * Web Audio API Synthesizer for Retro 8-Bit Sound Effects & Background Music (BGM).
 * Pure JavaScript, zero external audio files, ultra-low latency, and battery efficient.
 */

export type BgmTrackId = 'off' | 'arcade_pulse' | 'neon_drift' | 'cyber_rush';

export interface BgmTrackOption {
  id: BgmTrackId;
  label: string;
  desc: string;
}

export const BGM_TRACK_OPTIONS: BgmTrackOption[] = [
  { id: 'off', label: 'Off', desc: 'Mute music' },
  { id: 'arcade_pulse', label: 'Arcade Pulse', desc: 'Classic 8-bit chiptune' },
  { id: 'neon_drift', label: 'Neon Drift', desc: 'Smooth 80s synthwave' },
  { id: 'cyber_rush', label: 'Cyber Rush', desc: 'Fast cyber bass' },
];

type PlayableBgmTrackId = Exclude<BgmTrackId, 'off'>;

interface BgmTrackConfig {
  bpm: number;
  leadType: OscillatorType;
  bassType: OscillatorType;
  arpType: OscillatorType;
  lead: string[];
  bass: string[];
  arp: string[];
}

const BGM_TRACK_STORAGE_KEY = 'blocky_flap_music_track';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;
  public musicEnabled: boolean = true;
  public musicTrack: BgmTrackId = 'arcade_pulse';
  private lastActiveTrack: PlayableBgmTrackId = 'arcade_pulse';
  public sfxVolume: number = 1.0;
  public bgmVolume: number = 1.0;

  // BGM Synthesizer state
  private isBgmPlaying: boolean = false;
  private bgmTimeoutId: number | null = null;
  private currentStep: number = 0;
  private nextNoteTime: number = 0;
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
      const storedTrack = localStorage.getItem(BGM_TRACK_STORAGE_KEY);
      if (
        storedTrack === 'off' ||
        storedTrack === 'arcade_pulse' ||
        storedTrack === 'neon_drift' ||
        storedTrack === 'cyber_rush'
      ) {
        this.musicTrack = storedTrack;
        if (storedTrack !== 'off') {
          this.lastActiveTrack = storedTrack;
        }
      }
    } catch {
      this.musicTrack = 'arcade_pulse';
    }

    try {
      const storedMusic = localStorage.getItem('blocky_flap_music');
      if (this.musicTrack === 'off') {
        this.musicEnabled = false;
      } else if (storedMusic !== null) {
        this.musicEnabled = storedMusic === 'true';
        if (!this.musicEnabled) {
          this.musicTrack = 'off';
        }
      } else {
        // Default music state matches sound state
        this.musicEnabled = this.enabled;
        if (!this.musicEnabled) {
          this.musicTrack = 'off';
        }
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

  public setMusicTrack(trackId: BgmTrackId) {
    if (trackId === 'off') {
      this.musicTrack = 'off';
      this.musicEnabled = false;
      try {
        localStorage.setItem(BGM_TRACK_STORAGE_KEY, 'off');
        localStorage.setItem('blocky_flap_music', 'false');
      } catch {
        // ignore
      }
      this.pauseBgm();
      return;
    }

    this.lastActiveTrack = trackId;
    this.musicTrack = trackId;
    this.musicEnabled = true;
    if (this.bgmVolume <= 0) {
      this.bgmVolume = 1.0;
      try {
        localStorage.setItem('blocky_flap_bgm_volume', '1');
      } catch {}
    }

    try {
      localStorage.setItem(BGM_TRACK_STORAGE_KEY, trackId);
      localStorage.setItem('blocky_flap_music', 'true');
    } catch {
      // ignore
    }

    this.currentStep = 0;
    if (this.isBgmPlaying) {
      this.pauseBgm();
      this.resumeBgm();
    } else {
      this.playTrackPreview(trackId);
    }
  }

  public setMusicEnabled(enable: boolean) {
    this.musicEnabled = enable;
    if (!enable) {
      this.musicTrack = 'off';
    } else {
      this.musicTrack = this.lastActiveTrack;
      if (this.bgmVolume <= 0) {
        this.bgmVolume = 1.0;
        try {
          localStorage.setItem('blocky_flap_bgm_volume', '1');
        } catch {}
      }
    }
    try {
      localStorage.setItem(BGM_TRACK_STORAGE_KEY, this.musicTrack);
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
      this.musicTrack = 'off';
      this.pauseBgm();
    } else {
      const wasDisabled = !this.musicEnabled;
      this.musicEnabled = true;
      this.musicTrack = this.lastActiveTrack;
      if (wasDisabled && this.isBgmPlaying) {
        this.resumeBgm();
      }
    }
    try {
      localStorage.setItem('blocky_flap_bgm_volume', clamped.toString());
      localStorage.setItem('blocky_flap_music', this.musicEnabled ? 'true' : 'false');
      localStorage.setItem(BGM_TRACK_STORAGE_KEY, this.musicTrack);
    } catch {}
  }

  /**
   * =========================================================================
   * MULTI-TRACK 8-BIT / SYNTHWAVE BACKGROUND MUSIC ENGINE (Pure Web Audio API)
   * =========================================================================
   */
  private getActiveTrackConfig(): BgmTrackConfig {
    const id: PlayableBgmTrackId =
      this.musicTrack === 'off' ? this.lastActiveTrack : this.musicTrack;
    return SoundEngine.TRACKS[id] || SoundEngine.TRACKS.arcade_pulse;
  }

  private getStepDuration(bpm: number): number {
    return 60 / bpm / 2; // 8th note duration
  }

  // Note frequency definitions (Hz)
  private static readonly FREQS: Record<string, number> = {
    C2: 65.41, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, 'F#2': 92.50, G2: 98.00, Ab2: 103.83, A2: 110.00, Bb2: 116.54, B2: 123.47,
    C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, 'F#3': 185.00, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, 'F#4': 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, 'F#5': 739.99, G5: 783.99, Ab5: 830.61, A5: 880.00, Bb5: 932.33, B5: 987.77,
    REST: 0,
  };

  private static readonly TRACKS: Record<PlayableBgmTrackId, BgmTrackConfig> = {
    arcade_pulse: {
      bpm: 136,
      leadType: 'square',
      bassType: 'triangle',
      arpType: 'square',
      lead: [
        'E4', 'B3', 'C4', 'D4', 'C4', 'B3', 'A3', 'REST',
        'A3', 'C4', 'E4', 'D4', 'C4', 'B3', 'REST', 'C4',
        'D4', 'E4', 'C4', 'A3', 'A3', 'REST', 'D4', 'F4',
        'A4', 'G4', 'F4', 'E4', 'C4', 'E4', 'D4', 'REST',
      ],
      bass: [
        'E2', 'REST', 'E3', 'REST', 'E2', 'REST', 'E3', 'REST',
        'A2', 'REST', 'A3', 'REST', 'A2', 'REST', 'A3', 'REST',
        'D2', 'REST', 'D3', 'REST', 'D2', 'REST', 'D3', 'REST',
        'E2', 'REST', 'E3', 'REST', 'A2', 'REST', 'E2', 'REST',
      ],
      arp: [
        'B4', 'E5', 'B4', 'E5', 'C5', 'E5', 'C5', 'E5',
        'C5', 'A5', 'C5', 'A5', 'B4', 'G5', 'B4', 'G5',
        'F4', 'D5', 'F4', 'D5', 'E4', 'C5', 'E4', 'C5',
        'D4', 'B4', 'D4', 'B4', 'C4', 'A4', 'B4', 'E5',
      ],
    },
    neon_drift: {
      bpm: 118,
      leadType: 'triangle',
      bassType: 'sawtooth',
      arpType: 'sine',
      lead: [
        'C4', 'REST', 'Eb4', 'G4', 'Bb4', 'REST', 'G4', 'Eb4',
        'Ab3', 'REST', 'C4', 'Eb4', 'G4', 'REST', 'Eb4', 'REST',
        'Bb3', 'REST', 'D4', 'F4', 'Ab4', 'REST', 'F4', 'D4',
        'G4', 'F4', 'Eb4', 'D4', 'C4', 'REST', 'G3', 'REST',
      ],
      bass: [
        'C2', 'C3', 'C2', 'C3', 'C2', 'C3', 'C2', 'C3',
        'Ab2', 'Ab3', 'Ab2', 'Ab3', 'Ab2', 'Ab3', 'Ab2', 'Ab3',
        'Bb2', 'Bb3', 'Bb2', 'Bb3', 'Bb2', 'Bb3', 'Bb2', 'Bb3',
        'G2', 'G3', 'G2', 'G3', 'G2', 'G3', 'G2', 'REST',
      ],
      arp: [
        'G4', 'C5', 'Eb5', 'C5', 'G4', 'C5', 'Eb5', 'C5',
        'Eb4', 'Ab4', 'C5', 'Ab4', 'Eb4', 'Ab4', 'C5', 'Ab4',
        'F4', 'Bb4', 'D5', 'Bb4', 'F4', 'Bb4', 'D5', 'Bb4',
        'D4', 'G4', 'B4', 'G4', 'C4', 'Eb4', 'G4', 'C5',
      ],
    },
    cyber_rush: {
      bpm: 150,
      leadType: 'square',
      bassType: 'triangle',
      arpType: 'square',
      lead: [
        'E4', 'E4', 'G4', 'A4', 'B4', 'REST', 'A4', 'G4',
        'F#4', 'REST', 'D4', 'F#4', 'A4', 'G4', 'F#4', 'E4',
        'C4', 'E4', 'G4', 'B4', 'A4', 'REST', 'G4', 'E4',
        'F#4', 'G4', 'A4', 'B4', 'E5', 'REST', 'B4', 'REST',
      ],
      bass: [
        'E2', 'E2', 'E3', 'E2', 'E2', 'E3', 'E2', 'E3',
        'D2', 'D2', 'D3', 'D2', 'D2', 'D3', 'D2', 'D3',
        'C2', 'C2', 'C3', 'C2', 'C2', 'C3', 'C2', 'C3',
        'B2', 'B2', 'B3', 'B2', 'E2', 'G2', 'B2', 'E3',
      ],
      arp: [
        'B4', 'E5', 'G5', 'E5', 'B4', 'E5', 'G5', 'E5',
        'A4', 'D5', 'F#5', 'D5', 'A4', 'D5', 'F#5', 'D5',
        'G4', 'C5', 'E5', 'C5', 'G4', 'C5', 'E5', 'C5',
        'F#4', 'B4', 'D5', 'B4', 'G4', 'B4', 'E5', 'B4',
      ],
    },
  };

  private playTrackPreview(trackId: PlayableBgmTrackId) {
    if (!this.musicEnabled) return;
    this.initContext();
    if (!this.ctx) return;

    const cfg = SoundEngine.TRACKS[trackId];
    if (!cfg) return;
    const stepDur = this.getStepDuration(cfg.bpm);
    const now = this.ctx.currentTime + 0.02;

    for (let i = 0; i < 4; i++) {
      this.playBgmStepWithConfig(cfg, i, now + i * stepDur, stepDur);
    }
  }

  public startBgm() {
    this.isBgmPlaying = true;
    if (!this.musicEnabled || this.musicTrack === 'off') return;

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
    if (!this.isBgmPlaying || !this.musicEnabled || this.musicTrack === 'off') return;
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
    if (!this.isBgmPlaying || !this.musicEnabled || this.musicTrack === 'off' || !this.ctx) return;

    const cfg = this.getActiveTrackConfig();
    const stepDur = this.getStepDuration(cfg.bpm);
    const lookAheadTime = 0.15; // Schedule 150ms in advance
    const now = this.ctx.currentTime;

    while (this.nextNoteTime < now + lookAheadTime) {
      this.playBgmStepWithConfig(cfg, this.currentStep, this.nextNoteTime, stepDur);
      this.currentStep = (this.currentStep + 1) % cfg.lead.length;
      this.nextNoteTime += stepDur;
    }

    // Run scheduler check every 40ms
    this.bgmTimeoutId = window.setTimeout(this.scheduleBgmLoop, 40);
  };

  private playBgmStepWithConfig(
    cfg: BgmTrackConfig,
    step: number,
    time: number,
    stepDur: number
  ) {
    if (!this.ctx || !this.musicEnabled) return;

    const leadNote = cfg.lead[step];
    const bassNote = cfg.bass[step];
    const arpNote = cfg.arp[step];

    const leadFreq = SoundEngine.FREQS[leadNote] || 0;
    const bassFreq = SoundEngine.FREQS[bassNote] || 0;
    const arpFreq = SoundEngine.FREQS[arpNote] || 0;

    // 1. LEAD VOICE
    if (leadFreq > 0) {
      try {
        const leadOsc = this.ctx.createOscillator();
        const leadGain = this.ctx.createGain();
        leadOsc.type = cfg.leadType;
        leadOsc.frequency.setValueAtTime(leadFreq, time);

        const dur = stepDur * 0.85;
        const baseGain = cfg.leadType === 'triangle' ? 0.08 : 0.045;
        leadGain.gain.setValueAtTime(baseGain * this.bgmVolume, time);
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

    // 2. BASS VOICE
    if (bassFreq > 0) {
      try {
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bassOsc.type = cfg.bassType;
        bassOsc.frequency.setValueAtTime(bassFreq, time);

        const dur = stepDur * 0.9;
        const baseGain = cfg.bassType === 'sawtooth' ? 0.055 : 0.09;
        bassGain.gain.setValueAtTime(baseGain * this.bgmVolume, time);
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

    // 3. ARPEGGIO / ACCENT
    if (arpFreq > 0 && step % 2 === 1) {
      try {
        const arpOsc = this.ctx.createOscillator();
        const arpGain = this.ctx.createGain();
        arpOsc.type = cfg.arpType;
        arpOsc.frequency.setValueAtTime(arpFreq, time);

        const dur = stepDur * 0.4;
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
