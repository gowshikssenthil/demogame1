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
      this._lastCrankTime = 0;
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

    /* ----------------------------------------------------------------------
       Convenience Manuscript / Platformer SFX built on playTone
       ---------------------------------------------------------------------- */

    playJump() {
      this.playTone(230, 0.14, 'triangle', 0.18, 490, { attack: 0.008 });
      this.playTone(340, 0.09, 'sine', 0.08, 620, { delay: 0.02, attack: 0.01 });
    }

    playLand(intensity) {
      var amt = Math.max(0.25, Math.min(1, Number(intensity) || 0.6));
      this.playTone(125, 0.085, 'triangle', 0.12 * amt, 58, {
        attack: 0.004,
        filterFreq: 420
      });
    }

    playStep() {
      var pitch = 145 + Math.random() * 28;
      this.playTone(pitch, 0.045, 'triangle', 0.055, pitch * 0.68, {
        attack: 0.004,
        filterFreq: 520
      });
    }

    playCrankTick(progress) {
      var now = performance && performance.now ? performance.now() : Date.now();
      if (now - this._lastCrankTime < 85) return;
      this._lastCrankTime = now;
      var p = Math.max(0, Math.min(1, Number(progress) || 0));
      var base = 175 + p * 120;
      this.playTone(base, 0.06, 'sawtooth', 0.08, base * 0.72, {
        attack: 0.004,
        filterFreq: 680
      });
      this.playTone(base * 2.1, 0.035, 'triangle', 0.045, base * 1.6, {
        delay: 0.015,
        attack: 0.003
      });
    }

    playRingAlign(index) {
      var notes = [523.25, 659.25, 783.99, 1046.5];
      var f = notes[(Math.abs(Number(index) || 0)) % notes.length];
      this.playTone(f, 0.28, 'triangle', 0.16, f * 1.005, { attack: 0.01 });
      this.playTone(f * 2, 0.22, 'sine', 0.07, f * 2, { delay: 0.02, attack: 0.015 });
    }

    playSeal() {
      this.playTone(392.0, 0.18, 'triangle', 0.15, 392.0, { attack: 0.01 });
      this.playTone(587.33, 0.34, 'sine', 0.16, 587.33, { delay: 0.07, attack: 0.014 });
    }

    playUiClick() {
      this.playTone(520, 0.045, 'triangle', 0.09, 360, { attack: 0.004 });
    }

    playWin() {
      var chord = [392.0, 493.88, 587.33, 783.99];
      for (var i = 0; i < chord.length; i++) {
        this.playTone(chord[i], 0.42 + i * 0.08, 'triangle', 0.14, chord[i], {
          delay: i * 0.085,
          attack: 0.016,
          filterFreq: 2400
        });
      }
      this.playTone(1174.66, 0.6, 'sine', 0.09, 1174.66, {
        delay: 0.36,
        attack: 0.025
      });
    }

    playFail() {
      this.playTone(220.0, 0.28, 'sawtooth', 0.12, 164.81, {
        attack: 0.012,
        filterFreq: 720
      });
      this.playTone(146.83, 0.52, 'triangle', 0.16, 110.0, {
        delay: 0.16,
        attack: 0.02,
        filterFreq: 540
      });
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
      this._unlocked = false;
    }
  }

  NS.SoundEngine = SoundEngine;
})(window);
