/**
 * Procedural Web Audio API sound & atmospheric winter music manager.
 * Supports master volume, mute toggle, ambient music, wind, footsteps,
 * mechanical flywheel interactions, redline alerts, collision, win, and fail SFX.
 */
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.volume = 0.6;
    this._musicStarted = false;
    this._footstepTimer = 0;
    this._alertTimer = 0;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return true;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }
    return this.muted;
  }

  startMusic() {
    if (this._musicStarted || !this._ensureContext()) return;
    this._musicStarted = true;

    // Gentle atmospheric winter pad (two detuned sine/triangle oscillators)
    const freqs = [110, 164.81, 220];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.value = 0.035;
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
    }
  }

  playFootstep(dt, isMoving, isRunning) {
    if (!isMoving) {
      this._footstepTimer = 0;
      return;
    }
    this._footstepTimer -= dt;
    if (this._footstepTimer <= 0) {
      this._footstepTimer = isRunning ? 0.22 : 0.36;
      this._playNoiseBurst(0.05, 900, 0.06);
    }
  }

  playWindGust() {
    this._playNoiseBurst(0.45, 420, 0.08);
  }

  playFlywheelTick() {
    this._playTone(240, 0.04, 'triangle', 0.05);
  }

  playRedlineAlert(dt, inRedline) {
    if (!inRedline) {
      this._alertTimer = 0;
      return;
    }
    this._alertTimer -= dt;
    if (this._alertTimer <= 0) {
      this._alertTimer = 0.45;
      this._playTone(880, 0.09, 'square', 0.07);
    }
  }

  playCollision() {
    this._playTone(130, 0.18, 'sawtooth', 0.14);
  }

  playCollect() {
    this._playTone(660, 0.08, 'sine', 0.1);
    setTimeout(() => this._playTone(880, 0.1, 'sine', 0.09), 60);
  }

  playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this._playTone(f, 0.22, 'triangle', 0.12), i * 110);
    });
  }

  playFailure() {
    [330, 261.63, 196].forEach((f, i) => {
      setTimeout(() => this._playTone(f, 0.24, 'sawtooth', 0.12), i * 130);
    });
  }

  _playTone(freq, duration, type = 'sine', gainVal = 0.1) {
    if (this.muted || !this._ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration);
  }

  _playNoiseBurst(duration, filterFreq, gainVal) {
    if (this.muted || !this._ensureContext()) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;

    const gain = this.ctx.createGain();
    gain.gain.value = gainVal;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();
  }
}
