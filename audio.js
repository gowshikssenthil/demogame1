/* ==========================================================================
   Chronicle Capstan — Web Audio API SoundEngine (zero dependencies, classic script)
   Exposed at: window.ChronicleCapstan.SoundEngine
   ========================================================================== */

(function (global) {
  'use strict';

  var NS = (global.ChronicleCapstan = global.ChronicleCapstan || {});

  /**
   * Minimal, autoplay-safe Web Audio API synthesizer for Chronicle Capstan.
   * All AudioContext creation and resumption happen lazily on user interaction.
   */
  class SoundEngine {
    /**
     * @param {Object} [options]
     * @param {boolean} [options.muted=false] Initial mute state
     * @param {number} [options.masterVolume=0.6] Master output gain (0..1)
     */
    constructor(options) {
      var opts = options || {};
      this.ctx = null;
      this.masterGain = null;
      this.muted = Boolean(opts.muted);
      this.masterVolume =
        typeof opts.masterVolume === 'number'
          ? Math.max(0, Math.min(1, opts.masterVolume))
          : 0.6;
      this._unlocked = false;
      this._noiseBuffer = null;
      this._lastCrankTime = 0;
      this._lastSurgeTime = 0;
      this._lastDamageTime = 0;
    }

    /**
     * Whether the current environment supports the Web Audio API.
     * @returns {boolean}
     */
    isSupported() {
      return Boolean(global.AudioContext || global.webkitAudioContext);
    }

    /**
     * Lazily creates the AudioContext and master gain node, and resumes if suspended.
     * Safe to call inside click/keydown handlers or before playing any sound.
     * @returns {AudioContext|null}
     */
    ensureContext() {
      if (!this.isSupported()) {
        return null;
      }

      if (!this.ctx) {
        try {
          var AudioCtx = global.AudioContext || global.webkitAudioContext;
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;
          this.masterGain.connect(this.ctx.destination);
        } catch (_err) {
          this.ctx = null;
          this.masterGain = null;
          return null;
        }
      }

      if (this.ctx.state === 'suspended') {
        try {
          var resumePromise = this.ctx.resume();
          if (resumePromise && typeof resumePromise.then === 'function') {
            resumePromise.then(
              () => {
                this._unlocked = this.ctx && this.ctx.state === 'running';
              },
              () => {
                /* Blocked by autoplay policy until a user gesture occurs */
              }
            );
          }
        } catch (_err) {
          /* Ignore synchronous resume errors */
        }
      } else if (this.ctx.state === 'running') {
        this._unlocked = true;
      }

      return this.ctx;
    }

    /**
     * Explicit alias for unlocking audio on the first pointer/keyboard gesture.
     * @returns {AudioContext|null}
     */
    unlock() {
      return this.ensureContext();
    }

    /**
     * Returns current mute state.
     * @returns {boolean}
     */
    isMuted() {
      return this.muted;
    }

    /**
     * Sets the mute state and smoothly updates the master gain.
     * @param {boolean} muted
     * @returns {boolean} The updated mute state
     */
    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.ctx && this.masterGain) {
        var now = this.ctx.currentTime;
        var target = this.muted ? 0 : this.masterVolume;
        try {
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setTargetAtTime(target, now, 0.015);
        } catch (_err) {
          this.masterGain.gain.value = target;
        }
      }
      return this.muted;
    }

    /**
     * Toggles mute on/off.
     * @returns {boolean} The new mute state
     */
    toggleMute() {
      return this.setMuted(!this.muted);
    }

    /**
     * Adjusts master output volume (0..1).
     * @param {number} value
     */
    setVolume(value) {
      var clamped = Math.max(0, Math.min(1, Number(value)));
      if (!Number.isFinite(clamped)) return;
      this.masterVolume = clamped;
      if (this.ctx && this.masterGain && !this.muted) {
        try {
          this.masterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.015);
        } catch (_err) {
          this.masterGain.gain.value = clamped;
        }
      }
    }

    /**
     * Flexible tone envelope helper using an oscillator + exponential gain ramp.
     *
     * @param {number} freq - Starting frequency in Hz
     * @param {number} [duration=0.12] - Total envelope duration in seconds
     * @param {OscillatorType} [type='sine'] - Oscillator waveform ('sine', 'triangle', 'square', 'sawtooth')
     * @param {number} [gainPeak=0.18] - Peak amplitude before master gain (0..1)
     * @param {number|null} [endFreq=null] - Optional ending frequency for pitch glide
     * @param {Object} [options] - Optional timing/filter overrides
     * @param {number} [options.delay=0] - Start offset in seconds from now
     * @param {number} [options.attack=0.012] - Attack time in seconds
     * @param {number} [options.filterFreq] - Optional lowpass cutoff in Hz
     */
    playTone(freq, duration, type, gainPeak, endFreq, options) {
      if (this.muted) return;

      var ctx = this.ensureContext();
      if (!ctx || !this.masterGain) return;

      var startFreq = Math.max(20, Number(freq) || 440);
      var dur = Math.max(0.015, Number(duration) || 0.12);
      var wave = type || 'sine';
      var peak = Math.max(0.0002, Math.min(1, Number(gainPeak) || 0.18));
      var opts = options || {};
      var delay = Math.max(0, Number(opts.delay) || 0);
      var attack = Math.min(dur * 0.45, Math.max(0.003, Number(opts.attack) || 0.012));
      var floor = 0.0001;

      var startTime = ctx.currentTime + delay;
      var peakTime = startTime + attack;
      var endTime = startTime + dur;

      try {
        var osc = ctx.createOscillator();
        var env = ctx.createGain();
        var output = env;

        osc.type = wave;
        osc.frequency.setValueAtTime(startFreq, startTime);

        if (typeof endFreq === 'number' && Number.isFinite(endFreq) && endFreq > 0) {
          var targetFreq = Math.max(20, endFreq);
          if (Math.abs(targetFreq - startFreq) > 0.01) {
            osc.frequency.exponentialRampToValueAtTime(targetFreq, endTime);
          }
        }

        // Anti-click exponential attack & release envelope
        env.gain.setValueAtTime(floor, startTime);
        env.gain.linearRampToValueAtTime(peak, peakTime);
        env.gain.exponentialRampToValueAtTime(floor, endTime);

        if (typeof opts.filterFreq === 'number' && opts.filterFreq > 40) {
          var filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(opts.filterFreq, startTime);
          osc.connect(filter);
          filter.connect(env);
        } else {
          osc.connect(env);
        }

        output.connect(this.masterGain);

        osc.onended = function () {
          try {
            osc.disconnect();
            env.disconnect();
          } catch (_err) {
            /* Node already disconnected */
          }
        };

        osc.start(startTime);
        osc.stop(endTime + 0.02);
      } catch (_err) {
        /* Fail silently on transient audio scheduling errors */
      }
    }

    /**
     * Lazily generates a reusable 1.5s white noise buffer for filtered SFX.
     * @param {AudioContext} ctx
     * @returns {AudioBuffer|null}
     */
    _getNoiseBuffer(ctx) {
      if (this._noiseBuffer && this._noiseBuffer.sampleRate === ctx.sampleRate) {
        return this._noiseBuffer;
      }
      try {
        var length = Math.floor(ctx.sampleRate * 1.5);
        var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        var data = buffer.getChannelData(0);
        for (var i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this._noiseBuffer = buffer;
        return buffer;
      } catch (_err) {
        return null;
      }
    }

    /**
     * Plays a shaped, filtered noise burst (useful for sizzles, clacks, and current surges).
     *
     * @param {number} [duration=0.18]
     * @param {number} [gainPeak=0.12]
     * @param {Object} [options]
     * @param {number} [options.delay=0]
     * @param {number} [options.attack=0.01]
     * @param {BiquadFilterType} [options.filterType='bandpass']
     * @param {number} [options.startFreq=900]
     * @param {number} [options.endFreq=400]
     * @param {number} [options.q=1.2]
     */
    playNoise(duration, gainPeak, options) {
      if (this.muted) return;
      var ctx = this.ensureContext();
      if (!ctx || !this.masterGain) return;

      var buffer = this._getNoiseBuffer(ctx);
      if (!buffer) return;

      var opts = options || {};
      var dur = Math.max(0.02, Math.min(1.4, Number(duration) || 0.18));
      var peak = Math.max(0.0002, Math.min(1, Number(gainPeak) || 0.12));
      var delay = Math.max(0, Number(opts.delay) || 0);
      var attack = Math.min(dur * 0.45, Math.max(0.003, Number(opts.attack) || 0.01));
      var startFreq = Math.max(40, Number(opts.startFreq) || 900);
      var endFreq = Math.max(40, Number(opts.endFreq) || startFreq);
      var q = Math.max(0.2, Number(opts.q) || 1.2);

      var startTime = ctx.currentTime + delay;
      var endTime = startTime + dur;
      var floor = 0.0001;

      try {
        var src = ctx.createBufferSource();
        src.buffer = buffer;

        var filter = ctx.createBiquadFilter();
        filter.type = opts.filterType || 'bandpass';
        filter.Q.setValueAtTime(q, startTime);
        filter.frequency.setValueAtTime(startFreq, startTime);
        if (Math.abs(endFreq - startFreq) > 1) {
          filter.frequency.exponentialRampToValueAtTime(endFreq, endTime);
        }

        var env = ctx.createGain();
        env.gain.setValueAtTime(floor, startTime);
        env.gain.linearRampToValueAtTime(peak, startTime + attack);
        env.gain.exponentialRampToValueAtTime(floor, endTime);

        src.connect(filter);
        filter.connect(env);
        env.connect(this.masterGain);

        src.onended = function () {
          try {
            src.disconnect();
            filter.disconnect();
            env.disconnect();
          } catch (_err) {
            /* Node already disconnected */
          }
        };

        var maxOffset = Math.max(0, buffer.duration - dur - 0.02);
        src.start(startTime, Math.random() * maxOffset, dur + 0.02);
      } catch (_err) {
        /* Fail silently on transient audio errors */
      }
    }

    /* ----------------------------------------------------------------------
       Dedicated Procedural SFX for Chronicle Capstan
       ---------------------------------------------------------------------- */

    /**
     * Pitch-stepped ratchet tooth click as the capstan drum winds up.
     * @param {number} [step=0] Current notch index (or normalized progress if maxSteps omitted)
     * @param {number} [maxSteps=8] Total teeth/notches per turn or tension span
     */
    playRatchet(step, maxSteps) {
      var now = global.performance && global.performance.now ? global.performance.now() : Date.now();
      if (now - this._lastCrankTime < 65) return;
      this._lastCrankTime = now;

      var s = Number(step);
      var m = Number(maxSteps);
      var ratio;
      if (Number.isFinite(m) && m > 0) {
        ratio = Math.max(0, Math.min(1, ((Number.isFinite(s) ? s : 0) % (m + 1)) / m));
      } else {
        ratio = Number.isFinite(s) ? Math.max(0, Math.min(1, s > 1 ? (s % 8) / 7 : s)) : 0;
      }

      // Quantize pitch steps so clicks climb distinctly like gear teeth under tension
      var semitone = Math.round(ratio * 10);
      var base = 185 * Math.pow(2, semitone / 12);

      // Primary wooden/brass tooth snap
      this.playTone(base, 0.048, 'sawtooth', 0.095, base * 0.62, {
        attack: 0.003,
        filterFreq: 760 + semitone * 90
      });
      // High metallic pawl ping
      this.playTone(base * 2.75, 0.028, 'triangle', 0.05, base * 1.9, {
        delay: 0.008,
        attack: 0.003
      });
      // Tiny mechanical grit click
      this.playNoise(0.022, 0.05, {
        filterType: 'highpass',
        startFreq: 1800 + semitone * 140,
        endFreq: 900,
        q: 1.4,
        attack: 0.003
      });
    }

    /** Alias kept for compatibility with crank progress callbacks. */
    playCrankTick(progress) {
      this.playRatchet(progress);
    }

    /**
     * Crimson wax-seal lock triad chime (stamp thud + resonant triad).
     */
    playSealLock() {
      // Soft wax-stamp press
      this.playTone(132, 0.11, 'triangle', 0.14, 62, {
        attack: 0.005,
        filterFreq: 380
      });
      // Crimson triad: D4 - F#4 - A4 + warm octave shimmer
      var triad = [293.66, 369.99, 440.0];
      for (var i = 0; i < triad.length; i++) {
        this.playTone(triad[i], 0.36 + i * 0.06, 'triangle', 0.13, triad[i] * 1.002, {
          delay: 0.03 + i * 0.055,
          attack: 0.012,
          filterFreq: 2200
        });
      }
      this.playTone(587.33, 0.44, 'sine', 0.08, 587.33, {
        delay: 0.17,
        attack: 0.018
      });
    }

    /** Alias for playSealLock. */
    playSeal() {
      this.playSealLock();
    }

    /**
     * Brass puzzle ring alignment chime with crystalline astrolabe overtone.
     * @param {number} [index=0] Ring index (0..n) for ascending musical steps
     * @param {boolean} [isFinal=false] Extra harmonic bloom when all rings align
     */
    playRingAlign(index, isFinal) {
      var scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      var idx = Math.abs(Math.floor(Number(index) || 0)) % scale.length;
      var f = scale[idx];

      // Brass ring fundamental + slight astrolabe shimmer
      this.playTone(f, 0.34, 'triangle', 0.15, f * 1.003, { attack: 0.009 });
      this.playTone(f * 2.0, 0.28, 'sine', 0.075, f * 2.0, { delay: 0.015, attack: 0.012 });
      this.playTone(f * 2.98, 0.18, 'sine', 0.04, f * 2.96, { delay: 0.022, attack: 0.01 });

      if (isFinal) {
        this.playTone(f * 1.25, 0.48, 'triangle', 0.11, f * 1.25, { delay: 0.08, attack: 0.015 });
        this.playTone(f * 1.5, 0.56, 'sine', 0.12, f * 1.5, { delay: 0.14, attack: 0.02 });
      }
    }

    /**
     * Mechanical unlatch clack when a seal bolt, gate, or lock releases.
     */
    playUnlatch() {
      // Sharp iron/wood bolt release
      this.playNoise(0.055, 0.11, {
        filterType: 'bandpass',
        startFreq: 1450,
        endFreq: 520,
        q: 2.2,
        attack: 0.004
      });
      this.playTone(310, 0.065, 'square', 0.085, 118, {
        attack: 0.003,
        filterFreq: 860
      });
      // Secondary wooden clack settling open
      this.playTone(195, 0.08, 'triangle', 0.11, 88, {
        delay: 0.055,
        attack: 0.004,
        filterFreq: 620
      });
      this.playTone(620, 0.04, 'triangle', 0.055, 420, {
        delay: 0.065,
        attack: 0.003
      });
    }

    /**
     * Crisp parchment-scribe jump cue.
     */
    playJump() {
      this.playTone(215, 0.15, 'triangle', 0.17, 485, { attack: 0.007 });
      this.playTone(330, 0.1, 'sine', 0.085, 640, { delay: 0.018, attack: 0.009 });
      this.playNoise(0.075, 0.045, {
        filterType: 'bandpass',
        startFreq: 600,
        endFreq: 1800,
        q: 1.5,
        attack: 0.008
      });
    }

    /**
     * Velocity-scaled landing thump on stone/vellum ledges.
     * @param {number} [intensity=0.65] Normalized impact strength (0..1)
     */
    playLand(intensity) {
      var amt = Math.max(0.25, Math.min(1, Number(intensity) || 0.65));
      this.playTone(130, 0.09, 'triangle', 0.14 * amt, 52, {
        attack: 0.004,
        filterFreq: 420
      });
      this.playNoise(0.055, 0.07 * amt, {
        filterType: 'lowpass',
        startFreq: 750,
        endFreq: 260,
        q: 0.9,
        attack: 0.004
      });
    }

    playStep() {
      var pitch = 145 + Math.random() * 28;
      this.playTone(pitch, 0.045, 'triangle', 0.055, pitch * 0.68, {
        attack: 0.004,
        filterFreq: 520
      });
    }

    /**
     * Resonant brass barge docking bell (authentic bell partials, double toll).
     */
    playBargeDock() {
      var strikes = [0, 0.34];
      var base = 261.63; // C4 bronze harbor bell
      for (var s = 0; s < strikes.length; s++) {
        var d = strikes[s];
        var gainScale = s === 0 ? 1.0 : 0.72;
        var dur = s === 0 ? 0.95 : 1.15;
        // Hum, prime, minor-third tierce, fifth, octave nominal
        this.playTone(base * 0.5, dur, 'sine', 0.11 * gainScale, base * 0.5, { delay: d, attack: 0.008 });
        this.playTone(base, dur * 0.9, 'triangle', 0.15 * gainScale, base * 0.996, { delay: d, attack: 0.006, filterFreq: 1900 });
        this.playTone(base * 1.2, dur * 0.72, 'sine', 0.065 * gainScale, base * 1.195, { delay: d + 0.006, attack: 0.006 });
        this.playTone(base * 1.5, dur * 0.6, 'sine', 0.055 * gainScale, base * 1.495, { delay: d + 0.004, attack: 0.006 });
        this.playTone(base * 2.0, dur * 0.5, 'sine', 0.075 * gainScale, base * 1.992, { delay: d + 0.002, attack: 0.005 });
      }
      // Gentle hull timber bump on first strike
      this.playTone(96, 0.12, 'triangle', 0.14, 48, { attack: 0.004, filterFreq: 280 });
    }

    /**
     * Acidic ink damage sizzle with hiss, blotch drop, and crackle.
     */
    playInkDamage() {
      var now = global.performance && global.performance.now ? global.performance.now() : Date.now();
      if (now - this._lastDamageTime < 120) return;
      this._lastDamageTime = now;

      // Wet blotch impact
      this.playTone(170, 0.14, 'sawtooth', 0.11, 64, {
        attack: 0.005,
        filterFreq: 520
      });
      // Corrosive ink hiss
      this.playNoise(0.28, 0.15, {
        filterType: 'bandpass',
        startFreq: 3200,
        endFreq: 950,
        q: 1.8,
        attack: 0.008
      });
      // Secondary sharp sizzle tail
      this.playNoise(0.18, 0.09, {
        delay: 0.07,
        filterType: 'highpass',
        startFreq: 2600,
        endFreq: 4200,
        q: 1.0,
        attack: 0.01
      });
    }

    /** Alias for playInkDamage. */
    playInkSizzle() {
      this.playInkDamage();
    }

    /**
     * River current surge cue — rushing lapis water wave rising and cresting.
     * @param {number} [intensity=0.8] Normalized surge strength (0..1)
     */
    playCurrentSurge(intensity) {
      var now = global.performance && global.performance.now ? global.performance.now() : Date.now();
      if (now - this._lastSurgeTime < 220) return;
      this._lastSurgeTime = now;

      var amt = Math.max(0.3, Math.min(1, Number(intensity) || 0.8));
      // Swelling water wash
      this.playNoise(0.55, 0.16 * amt, {
        filterType: 'bandpass',
        startFreq: 280,
        endFreq: 980,
        q: 0.9,
        attack: 0.14
      });
      this.playNoise(0.45, 0.09 * amt, {
        delay: 0.14,
        filterType: 'lowpass',
        startFreq: 1200,
        endFreq: 320,
        q: 0.8,
        attack: 0.06
      });
      // Deep river undertow pulse
      this.playTone(92, 0.42, 'sine', 0.1 * amt, 66, {
        attack: 0.09,
        filterFreq: 240
      });
    }

    playUiClick() {
      this.playTone(520, 0.045, 'triangle', 0.09, 360, { attack: 0.004 });
    }

    /**
     * Victory fanfare chord (warm arpeggiated major/Lydian illumination chord).
     */
    playVictory() {
      var chord = [392.0, 493.88, 587.33, 739.99, 783.99];
      for (var i = 0; i < chord.length; i++) {
        this.playTone(chord[i], 0.5 + i * 0.08, 'triangle', 0.13, chord[i], {
          delay: i * 0.08,
          attack: 0.016,
          filterFreq: 2500
        });
      }
      // Gilded top bell shimmer
      this.playTone(1174.66, 0.72, 'sine', 0.085, 1174.66, {
        delay: 0.34,
        attack: 0.025
      });
      this.playTone(1567.98, 0.65, 'sine', 0.055, 1567.98, {
        delay: 0.42,
        attack: 0.03
      });
    }

    /** Alias for playVictory. */
    playWin() {
      this.playVictory();
    }

    /**
     * Defeat cadence chord (somber descending minor horn & muffled toll).
     */
    playDefeat() {
      var notes = [293.66, 261.63, 220.0];
      for (var i = 0; i < notes.length; i++) {
        this.playTone(notes[i], 0.36 + i * 0.12, 'sawtooth', 0.095, notes[i] * 0.96, {
          delay: i * 0.14,
          attack: 0.018,
          filterFreq: 680 - i * 90
        });
      }
      // Deep somber minor chord bed
      this.playTone(110.0, 0.78, 'triangle', 0.16, 98.0, {
        delay: 0.28,
        attack: 0.03,
        filterFreq: 420
      });
      this.playTone(130.81, 0.72, 'triangle', 0.11, 123.47, {
        delay: 0.3,
        attack: 0.03,
        filterFreq: 460
      });
    }

    /** Alias for playDefeat. */
    playFail() {
      this.playDefeat();
    }

    /**
     * Releases the AudioContext if explicitly tearing down the engine.
     */
    dispose() {
      if (this.ctx) {
        try {
          if (typeof this.ctx.close === 'function') {
            this.ctx.close();
          }
        } catch (_err) {
          /* Ignore close errors */
        }
      }
      this.ctx = null;
      this.masterGain = null;
      this._noiseBuffer = null;
      this._unlocked = false;
    }
  }

  NS.SoundEngine = SoundEngine;
})(window);
