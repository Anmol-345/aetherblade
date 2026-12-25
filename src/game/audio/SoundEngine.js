// ============================================================
// AETHER BLADE — src/audio/SoundEngine.js
// Web Audio API cyberpunk music sequencer + layered SFX synthesizer
// Automatically falls back when window.Limaze is unavailable
// ============================================================

const AUDIO_STORAGE_KEY = 'aether_blade_audio';

export function saveAudioSettings() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.setItem(AUDIO_STORAGE_KEY, JSON.stringify(window.AUDIO_SETTINGS));
  } catch {
    // ignore storage errors
  }
}

export function initAudioSettings() {
  if (typeof window === 'undefined') return;
  let saved = {};
  try {
    const raw = window.localStorage?.getItem(AUDIO_STORAGE_KEY);
    if (raw) saved = JSON.parse(raw) || {};
  } catch {
    saved = {};
  }
  window.AUDIO_SETTINGS = {
    musicEnabled: true,
    sfxEnabled: true,
    musicVol: 0.32,
    sfxVol: 0.55,
    ...saved,
    ...(window.AUDIO_SETTINGS || {}),
  };
}

class SynthSoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;

    this.unlocked = false;
    this._externallySuspended = false;
    this.currentTrack = null;
    this.pendingTrack = null;
    this.seqTimer = null;
    this.nextNoteTime = 0;
    this.stepIndex = 0;
    this._unlockHooked = false;
    this._unlockFn = null;

    this._hookUnlock();
  }

  _hookUnlock() {
    if (this._unlockHooked || typeof window === 'undefined') return;
    this._unlockHooked = true;
    const unlock = () => {
      if (this._externallySuspended) {
        this.unlocked = true;
        return;
      }
      this._ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().then(() => {
          this.unlocked = true;
          if (!this._externallySuspended && this.pendingTrack && !this.seqTimer) {
            const t = this.pendingTrack;
            this.pendingTrack = null;
            this._startLoop(t);
          }
        }).catch(() => {});
      } else if (this.ctx) {
        this.unlocked = true;
        if (!this._externallySuspended && this.pendingTrack && !this.seqTimer) {
          const t = this.pendingTrack;
          this.pendingTrack = null;
          this._startLoop(t);
        }
      }
    };
    this._unlockFn = unlock;
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  destroy() {
    this.stopLocalMusic();
    if (typeof window !== 'undefined' && this._unlockFn) {
      window.removeEventListener('pointerdown', this._unlockFn);
      window.removeEventListener('keydown', this._unlockFn);
      this._unlockFn = null;
      this._unlockHooked = false;
    }
    if (this.ctx) {
      const ctx = this.ctx;
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.noiseBuffer = null;
      ctx.close().catch(() => {});
    }
  }

  _ensureContext() {
    if (this.ctx || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.syncVolumes();

    // Shared 1-second white noise buffer for snare/hi-hat/slash/explosion
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, sr, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sr; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
  }

  syncVolumes() {
    if (!this.ctx) return;
    initAudioSettings();
    const cfg = window.AUDIO_SETTINGS;
    const now = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime(cfg.musicEnabled ? cfg.musicVol : 0, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(cfg.sfxEnabled ? cfg.sfxVol : 0, now, 0.02);
  }

  setSuspended(paused) {
    this._externallySuspended = Boolean(paused);
    if (paused) {
      if (this.currentTrack) {
        this.pendingTrack = this.currentTrack;
      }
      this.stopLocalMusic();
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
      }
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
      return;
    }

    this._ensureContext();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(1, this.ctx.currentTime, 0.02);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        this.unlocked = true;
        if (this.pendingTrack && !this.seqTimer) {
          const t = this.pendingTrack;
          this.pendingTrack = null;
          this._startLoop(t);
        }
      }).catch(() => {});
    } else if (this.pendingTrack && !this.seqTimer && this.unlocked) {
      const t = this.pendingTrack;
      this.pendingTrack = null;
      this._startLoop(t);
    }
  }

  // ── Public API matching Limaze semantics ───────────────────
  music(track) {
    if (window.Limaze) {
      Limaze.music(track);
      return;
    }
    this._ensureContext();
    this.syncVolumes();
    if (this.currentTrack === track && (this.seqTimer || this.pendingTrack === track)) return;
    this.stopLocalMusic();
    this.currentTrack = track;

    if (this._externallySuspended || !this.ctx || this.ctx.state === 'suspended') {
      this.pendingTrack = track;
      return;
    }
    this.unlocked = true;
    this._startLoop(track);
  }

  stopMusic() {
    if (window.Limaze) {
      Limaze.stopMusic();
    }
    this.stopLocalMusic();
  }

  stopLocalMusic() {
    this.currentTrack = null;
    this.pendingTrack = null;
    if (this.seqTimer) {
      clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
  }

  sfx(name) {
    if (window.Limaze) {
      Limaze.sfx(name === 'kick' ? 'hit' : name);
      return;
    }
    initAudioSettings();
    if (!window.AUDIO_SETTINGS.sfxEnabled) return;
    this._ensureContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncVolumes();

    const t = this.ctx.currentTime;
    switch (name) {
      case 'select':    this._sfxSelect(t); break;
      case 'click':     this._sfxClick(t); break;
      case 'coin':      this._sfxCoin(t); break;
      case 'jump':      this._sfxJump(t); break;
      case 'hit':       this._sfxSlash(t); break;
      case 'kick':      this._sfxKick(t); break;
      case 'powerup':   this._sfxPowerup(t); break;
      case 'explosion': this._sfxExplosion(t); break;
      case 'hurt':      this._sfxHurt(t); break;
      case 'lose':      this._sfxLose(t); break;
      default:          this._sfxClick(t); break;
    }
  }

  // ── Low-level Synth Voices ─────────────────────────────────
  _tone(time, freqStart, freqEnd, dur, type, gainPeak, dest, filterFreq = 0) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), time);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), time + dur);
    }

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gainPeak, time + Math.min(0.012, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    if (filterFreq > 0) {
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(filterFreq, time);
      osc.connect(flt);
      flt.connect(g);
    } else {
      osc.connect(g);
    }

    g.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  _noise(time, dur, filterType, freqStart, freqEnd, gainPeak, dest) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const flt = this.ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freqStart, time);
    if (freqEnd && freqEnd !== freqStart) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), time + dur);
    }

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainPeak, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  // ── SFX Presets ────────────────────────────────────────────
  _sfxSelect(t) {
    this._tone(t, 620, 920, 0.06, 'triangle', 0.22, this.sfxGain);
  }

  _sfxClick(t) {
    this._tone(t, 480, 260, 0.045, 'square', 0.14, this.sfxGain, 1800);
    this._noise(t, 0.025, 'highpass', 2400, 1200, 0.08, this.sfxGain);
  }

  _sfxCoin(t) {
    this._tone(t, 784, 784, 0.07, 'triangle', 0.24, this.sfxGain);
    this._tone(t + 0.065, 1175, 1175, 0.14, 'triangle', 0.26, this.sfxGain);
  }

  _sfxJump(t) {
    this._tone(t, 190, 560, 0.14, 'triangle', 0.30, this.sfxGain);
    this._noise(t, 0.09, 'bandpass', 1100, 2400, 0.09, this.sfxGain);
  }

  _sfxSlash(t) {
    this._noise(t, 0.10, 'bandpass', 3400, 700, 0.34, this.sfxGain);
    this._tone(t, 260, 95, 0.09, 'sawtooth', 0.22, this.sfxGain, 1500);
  }

  _sfxKick(t) {
    this._tone(t, 165, 48, 0.13, 'sine', 0.42, this.sfxGain);
    this._noise(t, 0.07, 'lowpass', 950, 250, 0.26, this.sfxGain);
  }

  _sfxPowerup(t) {
    const notes = [330, 440, 659, 880];
    notes.forEach((f, i) => {
      this._tone(t + i * 0.045, f, f * 1.03, 0.13, 'triangle', 0.22, this.sfxGain);
    });
    this._noise(t, 0.20, 'highpass', 2200, 4800, 0.08, this.sfxGain);
  }

  _sfxExplosion(t) {
    this._tone(t, 125, 28, 0.30, 'sine', 0.45, this.sfxGain);
    this._noise(t, 0.32, 'lowpass', 1200, 140, 0.40, this.sfxGain);
  }

  _sfxHurt(t) {
    this._tone(t, 260, 72, 0.18, 'sawtooth', 0.32, this.sfxGain, 1100);
    this._noise(t, 0.12, 'bandpass', 900, 300, 0.22, this.sfxGain);
  }

  _sfxLose(t) {
    const notes = [392, 349, 293, 196];
    notes.forEach((f, i) => {
      this._tone(t + i * 0.14, f, f * 0.94, 0.22, 'sawtooth', 0.24, this.sfxGain, 1200);
    });
  }

  // ── Music Sequencer ────────────────────────────────────────
  _startLoop(track) {
    if (!this.ctx) return;
    this.stepIndex = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.05;

    const stepDur = track === 'upbeat'
      ? (60 / 142) / 4 // 16th note at 142 BPM (~0.1056s)
      : (60 / 104) / 4; // 16th note at 104 BPM (~0.1442s)

    const scheduleAhead = 0.15;
    this.seqTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      initAudioSettings();
      if (!window.AUDIO_SETTINGS.musicEnabled) {
        while (this.nextNoteTime < this.ctx.currentTime + scheduleAhead) {
          this.nextNoteTime += stepDur;
          this.stepIndex = (this.stepIndex + 1) % 64;
        }
        return;
      }
      while (this.nextNoteTime < this.ctx.currentTime + scheduleAhead) {
        if (track === 'upbeat') this._scheduleUpbeatStep(this.stepIndex, this.nextNoteTime);
        else this._scheduleMenuStep(this.stepIndex, this.nextNoteTime);
        this.nextNoteTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % 64;
      }
    }, 35);
  }

  _scheduleMenuStep(step, t) {
    // 64-step (4-bar) dark neon synthwave loop in D minor
    const bassRoots = [73.42, 73.42, 87.31, 98.00]; // D2, D2, F2, G2
    const bar = Math.floor(step / 16);
    const local = step % 16;
    const root = bassRoots[bar];

    // Driving 8th-note synthwave bass
    if (local % 2 === 0) {
      const oct = (local === 6 || local === 14) ? root * 2 : root;
      this._tone(t, oct, oct, 0.22, 'sawtooth', 0.22, this.musicGain, 520);
    }

    // Soft kick on 1 and 3
    if (local === 0 || local === 8) {
      this._tone(t, 105, 38, 0.15, 'sine', 0.34, this.musicGain);
    }

    // Crisp closed hat on offbeats
    if (local % 4 === 2) {
      this._noise(t, 0.04, 'highpass', 5500, 5500, 0.08, this.musicGain);
    }

    // Shimmering cyberpunk arpeggio
    const arpChords = [
      [293.66, 349.23, 440.00, 523.25], // Dm7
      [293.66, 349.23, 440.00, 587.33], // Dm
      [349.23, 440.00, 523.25, 659.25], // Fmaj7
      [392.00, 493.88, 587.33, 698.46], // G7
    ];
    if (local % 2 === 0) {
      const chord = arpChords[bar];
      const note = chord[(local / 2) % chord.length];
      this._tone(t, note, note, 0.19, 'triangle', 0.14, this.musicGain, 2200);
    }
  }

  _scheduleUpbeatStep(step, t) {
    // 64-step (4-bar) high-energy cyberpunk action loop in E minor
    const bar = Math.floor(step / 16);
    const local = step % 16;
    const bassRoots = [82.41, 82.41, 98.00, 110.00]; // E2, E2, G2, A2
    const root = bassRoots[bar];

    // Rolling 16th-note cyberpunk bass
    const bassAccent = local % 4 === 0 ? 0.28 : 0.17;
    const bassFreq = (local % 4 === 3) ? root * 1.5 : root;
    this._tone(t, bassFreq, bassFreq, 0.09, 'sawtooth', bassAccent, this.musicGain, 680);

    // Four-on-the-floor punchy kick + snare on 2 & 4 + 16th hats
    if (local % 4 === 0) {
      this._tone(t, 130, 40, 0.12, 'sine', 0.42, this.musicGain);
    }
    if (local === 4 || local === 12) {
      this._noise(t, 0.10, 'highpass', 1100, 700, 0.22, this.musicGain);
      this._tone(t, 200, 110, 0.07, 'triangle', 0.16, this.musicGain);
    }
    if (local % 2 === 1) {
      this._noise(t, 0.03, 'highpass', 6200, 6200, 0.07, this.musicGain);
    }

    // Energetic E-minor lead melody (A/B bar variation)
    const leadA = [
      329.63, 0, 392.00, 0, 440.00, 0, 493.88, 440.00,
      392.00, 0, 329.63, 0, 293.66, 329.63, 392.00, 0,
    ];
    const leadB = [
      493.88, 0, 587.33, 0, 659.25, 0, 587.33, 493.88,
      440.00, 0, 392.00, 440.00, 493.88, 0, 392.00, 0,
    ];
    const melody = (bar % 2 === 0) ? leadA : leadB;
    const freq = melody[local];
    if (freq > 0) {
      this._tone(t, freq, freq, 0.16, 'square', 0.13, this.musicGain, 2400);
    }
  }
}

export const SoundEngine = new SynthSoundEngine();
