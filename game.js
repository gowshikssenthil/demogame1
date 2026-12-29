/* ==========================================================================
   Chronicle Capstan — Core Game Controller (ChronicleGame)
   Classic script (zero dependencies; works via file:// and HTTP servers).
   Exposed at:
     window.ChronicleCapstan.ChronicleGame
     window.ChronicleCapstan.game  (auto-created instance on DOMContentLoaded)
   ========================================================================== */

(function (global) {
  'use strict';

  var NS = (global.ChronicleCapstan = global.ChronicleCapstan || {});

  var STAGE_W = 1280;
  var STAGE_H = 720;
  var STORAGE_KEY = 'chronicle_capstan_save_v1';
  var FIXED_DT = 1 / 60;
  var MAX_FRAME_DT = 0.05;
  var MAX_STEPS_PER_FRAME = 5;

  var GRAVITY = 1520;
  var MAX_FALL_SPEED = 780;
  var PLAYER_MOVE_SPEED = 278;
  var PLAYER_JUMP_SPEED = 595;
  var COYOTE_TIME = 0.12;
  var JUMP_BUFFER_TIME = 0.12;
  var CRANK_RANGE = 88;
  var INVULN_DURATION = 1.4;

  /**
   * Formats elapsed seconds as MM:SS.
   * @param {number} sec
   * @returns {string}
   */
  function formatTime(sec) {
    var s = Math.max(0, Number(sec) || 0);
    var mins = Math.floor(s / 60);
    var rem = Math.floor(s % 60);
    return (mins < 10 ? '0' : '') + mins + ':' + (rem < 10 ? '0' : '') + rem;
  }

  /**
   * Formats a best time with tenths for crisp comparison on folio cards.
   * @param {number} sec
   * @returns {string}
   */
  function formatBest(sec) {
    if (typeof sec !== 'number' || !Number.isFinite(sec) || sec <= 0) return '—';
    return sec.toFixed(1) + 's';
  }

  /**
   * Axis-aligned rectangle overlap check.
   */
  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  /**
   * Safe localStorage reader (handles file:// private mode gracefully).
   */
  function safeStorageGet(key) {
    try {
      if (!global.localStorage) return null;
      return global.localStorage.getItem(key);
    } catch (_err) {
      return null;
    }
  }

  /**
   * Safe localStorage writer.
   */
  function safeStorageSet(key, value) {
    try {
      if (!global.localStorage) return false;
      global.localStorage.setItem(key, value);
      return true;
    } catch (_err) {
      return false;
    }
  }

  /**
   * Safe localStorage remover.
   */
  function safeStorageRemove(key) {
    try {
      if (!global.localStorage) return false;
      global.localStorage.removeItem(key);
      return true;
    } catch (_err) {
      return false;
    }
  }

  class ChronicleGame {
    /**
     * @param {Object} [options]
     * @param {HTMLCanvasElement} [options.canvas]
     * @param {string} [options.storageKey]
     */
    constructor(options) {
      var opts = options || {};
      this.storageKey = opts.storageKey || STORAGE_KEY;
      this.levelMeta = Array.isArray(NS.LEVEL_META) ? NS.LEVEL_META : [];
      this.totalLevels = this.levelMeta.length || 10;

      // DOM references
      this.canvas = opts.canvas || document.getElementById('game-canvas');
      this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
      this.elOverlay = document.getElementById('modal-overlay');
      this.elModalCard = this.elOverlay ? this.elOverlay.querySelector('.manuscript-modal') : null;
      this.elModalTitle = document.getElementById('modal-title');
      this.elModalSubtitle = document.getElementById('modal-subtitle');
      this.elViewLevels = document.getElementById('view-levels');
      this.elViewResult = document.getElementById('view-result');
      this.elLevelGrid = document.getElementById('level-grid');
      this.elProgressSummary = document.getElementById('progress-summary');
      this.elResultSeal = document.getElementById('result-seal');
      this.elResultHeading = document.getElementById('result-heading');
      this.elResultSubtitle = document.getElementById('result-subtitle');
      this.elStatTime = document.getElementById('stat-time');
      this.elStatSeals = document.getElementById('stat-seals');
      this.elStatBest = document.getElementById('stat-best');

      this.btnHudLevels = document.getElementById('btn-hud-levels');
      this.btnHudRestart = document.getElementById('btn-hud-restart');
      this.btnHudMute = document.getElementById('btn-hud-mute');
      this.btnModalMute = document.getElementById('btn-modal-mute');
      this.btnCloseModal = document.getElementById('btn-close-modal');
      this.btnPlay = document.getElementById('btn-play');
      this.btnNextLevel = document.getElementById('btn-next-level');
      this.btnRetry = document.getElementById('btn-retry');
      this.btnResultLevels = document.getElementById('btn-result-levels');

      // Persistent progress state
      this.progress = this.loadProgress();

      // Audio engine
      this.audio = NS.SoundEngine ? new NS.SoundEngine({ muted: this.progress.muted }) : null;

      // Pre-rendered illuminated parchment surface cache
      this.parchmentCache = NS.createParchmentCache
        ? NS.createParchmentCache(STAGE_W, STAGE_H)
        : null;

      // Runtime state
      this.mode = 'menu'; // 'menu' | 'playing' | 'win' | 'lose'
      this.selectedLevelIndex = Math.min(this.progress.unlockedUpTo, this.totalLevels - 1);
      this.currentLevelIndex = this.selectedLevelIndex;
      this.level = null;
      this.player = this._createDefaultPlayer(96, 464);

      this.time = 0; // Animation clock
      this.elapsed = 0; // Run clock
      this.inkBleed = 0; // 0..100 encroachment %
      this.maxQuillSeals = 3;
      this.quillSeals = 3;
      this.particles = [];
      this.floatingTexts = [];
      this.surgeClock = 0;
      this.activeSurge = 0;
      this.wasSurging = false;
      this.failReason = '';
      this.hitsTaken = 0;
      this._lastRingAlignedCount = 0;
      this._rafId = null;
      this._lastFrameMs = 0;
      this._accumulator = 0;
      this.fixedDt = FIXED_DT;
      this._running = false;
      this._stepTimer = 0;

      // Input state
      this.keys = {};
      this.pointerCrank = {
        active: false,
        capstanId: null,
        reverse: false
      };

      // Bound listeners (stored for clean teardown)
      this._onKeyDown = this._handleKeyDown.bind(this);
      this._onKeyUp = this._handleKeyUp.bind(this);
      this._onPointerDown = this._handlePointerDown.bind(this);
      this._onPointerUp = this._handlePointerUp.bind(this);
      this._onWindowBlur = this._handleWindowBlur.bind(this);
      this._onLoop = this.loop.bind(this);

      // Load initial folio preview behind the modal overlay
      this.loadLevel(this.selectedLevelIndex);
      this.bindEvents();
      this.syncMuteUI();
      this.renderHomeGrid();
      this.showOverlay('home', { canResume: false });
      this.startLoop();
    }

    /* ----------------------------------------------------------------------
       localStorage Persistence & Unlock Gating
       ---------------------------------------------------------------------- */

    loadProgress() {
      var fallback = {
        unlockedUpTo: 0,
        bestTimes: {},
        muted: false
      };

      var raw = safeStorageGet(this.storageKey);
      if (!raw) return fallback;

      try {
        var parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return fallback;

        var unlocked = Math.floor(Number(parsed.unlockedUpTo));
        if (!Number.isFinite(unlocked) || unlocked < 0) unlocked = 0;
        unlocked = Math.min(this.totalLevels - 1, unlocked);

        var bestTimes = {};
        if (parsed.bestTimes && typeof parsed.bestTimes === 'object') {
          var keys = Object.keys(parsed.bestTimes);
          for (var i = 0; i < keys.length; i++) {
            var k = keys[i];
            var v = Number(parsed.bestTimes[k]);
            if (Number.isFinite(v) && v > 0) {
              bestTimes[k] = v;
            }
          }
        }

        return {
          unlockedUpTo: unlocked,
          bestTimes: bestTimes,
          muted: Boolean(parsed.muted)
        };
      } catch (_err) {
        return fallback;
      }
    }

    saveProgress() {
      var payload = {
        unlockedUpTo: this.progress.unlockedUpTo,
        bestTimes: this.progress.bestTimes,
        muted: Boolean(this.progress.muted)
      };
      safeStorageSet(this.storageKey, JSON.stringify(payload));
    }

    /**
     * Resets all saved unlocks and best times back to Folio I only.
     */
    resetProgress() {
      this.progress = {
        unlockedUpTo: 0,
        bestTimes: {},
        muted: Boolean(this.progress.muted)
      };
      safeStorageRemove(this.storageKey);
      this.saveProgress();

      this.selectedLevelIndex = 0;
      this.currentLevelIndex = 0;
      this._buildCurrentLevel(0);
      this.renderLevelGrid();
      if (this.mode === 'menu') {
        this.showHomeModal(false);
      }
    }

    /**
     * Returns whether folio index (0..9) is unlocked for play.
     * @param {number} index
     * @returns {boolean}
     */
    isLevelUnlocked(index) {
      var idx = Math.floor(Number(index));
      if (!Number.isFinite(idx) || idx < 0 || idx >= this.totalLevels) return false;
      return idx <= this.progress.unlockedUpTo;
    }

    /**
     * Returns whether folio index has a recorded clear time.
     * @param {number} index
     * @returns {boolean}
     */
    isLevelCleared(index) {
      var val = this.progress.bestTimes[String(index)];
      return typeof val === 'number' && Number.isFinite(val) && val > 0;
    }

    /**
     * Records a victory clear, saves best time, and unlocks the next folio.
     * @param {number} index
     * @param {number} runSeconds
     */
    recordClear(index, runSeconds) {
      var key = String(index);
      var t = Math.max(0.1, Number(runSeconds) || 0.1);
      var prev = this.progress.bestTimes[key];
      if (typeof prev !== 'number' || t < prev) {
        this.progress.bestTimes[key] = Math.round(t * 100) / 100;
      }
      if (index + 1 < this.totalLevels && index + 1 > this.progress.unlockedUpTo) {
        this.progress.unlockedUpTo = index + 1;
      }
      this.saveProgress();
    }

    /* ----------------------------------------------------------------------
       Player & Level Construction
       ---------------------------------------------------------------------- */

    _createDefaultPlayer(x, y) {
      return {
        x: Number(x) || 96,
        y: Number(y) || 464,
        w: 28,
        h: 44,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: false,
        coyoteTimer: 0,
        jumpBuffer: 0,
        cranking: false,
        turning: false,
        invulnTimer: 0,
        ridingPlat: null
      };
    }

    /**
     * Initializes a folio's full runtime state (level geometry, player spawn,
     * clocks, surge cycle, ink bleed, and crank state).
     * @param {number} index - Folio index (0..9)
     * @returns {Object} The newly built level object
     */
    loadLevel(index) {
      var clamped = Math.max(0, Math.min(this.totalLevels - 1, Math.floor(Number(index) || 0)));
      this.currentLevelIndex = clamped;
      this.selectedLevelIndex = clamped;

      if (typeof NS.buildLevel === 'function') {
        this.level = NS.buildLevel(clamped);
      } else {
        this.level = {
          width: STAGE_W,
          height: STAGE_H,
          meta: this.levelMeta[clamped] || { folio: 'I', title: 'Folio I', inkBleedRate: 0.4 },
          spawn: { x: 96, y: 464 },
          platforms: [{ id: 'floor', x: 52, y: 520, w: 1176, h: 148, type: 'solid' }],
          canals: [],
          barges: [],
          moorings: [],
          capstans: [],
          rings: [],
          couplings: [],
          hazards: []
        };
      }

      var sp = this.level.spawn || { x: 96, y: 464 };
      this.player = this._createDefaultPlayer(sp.x, sp.y);
      this.elapsed = 0;
      this.inkBleed = 0;
      this.maxQuillSeals = typeof this.level.maxQuillSeals === 'number' ? this.level.maxQuillSeals : 3;
      this.quillSeals = this.maxQuillSeals;
      this.particles = [];
      this.floatingTexts = [];
      this.surgeClock = 0;
      this.activeSurge = 0;
      this.wasSurging = false;
      this.hitsTaken = 0;
      this.failReason = '';
      this._accumulator = 0;
      this._stepTimer = 0;
      this._lastRingAlignedCount = 0;
      this.pointerCrank.active = false;
      this.pointerCrank.capstanId = null;
      this.pointerCrank.reverse = false;
      return this.level;
    }

    _buildCurrentLevel(index) {
      return this.loadLevel(index);
    }

    startLevel(index) {
      var target = Math.floor(Number(index));
      if (!Number.isFinite(target)) target = this.selectedLevelIndex;
      if (!this.isLevelUnlocked(target)) {
        if (this.audio) this.audio.playUiClick();
        return false;
      }

      this.loadLevel(target);
      this.mode = 'playing';
      this.hideModal();
      this.renderHomeGrid();
      if (this.canvas && typeof this.canvas.focus === 'function') {
        this.canvas.focus();
      }
      if (this.audio) this.audio.playUnlatch();
      return true;
    }

    restartLevel() {
      this.loadLevel(this.currentLevelIndex);
      this.mode = 'playing';
      this.hideModal();
      if (this.canvas && typeof this.canvas.focus === 'function') {
        this.canvas.focus();
      }
      if (this.audio) this.audio.playUiClick();
    }

    /* ----------------------------------------------------------------------
       Input Binding (Keyboard + Mouse Click/Hold Capstan + HUD Buttons)
       ---------------------------------------------------------------------- */

    bindEvents() {
      global.addEventListener('keydown', this._onKeyDown, { passive: false });
      global.addEventListener('keyup', this._onKeyUp);
      global.addEventListener('blur', this._onWindowBlur);
      global.addEventListener('pointerup', this._onPointerUp);
      global.addEventListener('pointercancel', this._onPointerUp);

      if (this.canvas) {
        this.canvas.addEventListener('pointerdown', this._onPointerDown);
        this.canvas.addEventListener('contextmenu', function (e) {
          e.preventDefault();
        });
      }

      var self = this;

      if (this.btnHudLevels) {
        this.btnHudLevels.addEventListener('click', function () {
          self._unlockAudio();
          if (self.audio) self.audio.playUiClick();
          self.showHomeModal(self.mode === 'playing');
        });
      }

      if (this.btnHudRestart) {
        this.btnHudRestart.addEventListener('click', function () {
          self._unlockAudio();
          self.restartLevel();
        });
      }

      if (this.btnHudMute) {
        this.btnHudMute.addEventListener('click', function () {
          self._unlockAudio();
          self.toggleMute();
        });
      }

      if (this.btnModalMute) {
        this.btnModalMute.addEventListener('click', function () {
          self._unlockAudio();
          self.toggleMute();
        });
      }

      if (this.btnCloseModal) {
        this.btnCloseModal.addEventListener('click', function () {
          self._unlockAudio();
          if (self.audio) self.audio.playUiClick();
          self.mode = 'playing';
          self.hideModal();
          if (self.canvas && typeof self.canvas.focus === 'function') {
            self.canvas.focus();
          }
        });
      }

      if (this.btnPlay) {
        this.btnPlay.addEventListener('click', function () {
          self._unlockAudio();
          self.startLevel(self.selectedLevelIndex);
        });
      }

      if (this.btnNextLevel) {
        this.btnNextLevel.addEventListener('click', function () {
          self._unlockAudio();
          var nextIdx = self.currentLevelIndex + 1;
          if (nextIdx < self.totalLevels && self.isLevelUnlocked(nextIdx)) {
            self.startLevel(nextIdx);
          } else {
            self.showHomeModal(false);
          }
        });
      }

      if (this.btnRetry) {
        this.btnRetry.addEventListener('click', function () {
          self._unlockAudio();
          self.restartLevel();
        });
      }

      if (this.btnResultLevels) {
        this.btnResultLevels.addEventListener('click', function () {
          self._unlockAudio();
          if (self.audio) self.audio.playUiClick();
          self.showHomeModal(false);
        });
      }

      if (this.elLevelGrid) {
        this.elLevelGrid.addEventListener('click', function (ev) {
          var card = ev.target && ev.target.closest ? ev.target.closest('[data-level]') : null;
          if (!card) return;
          self._unlockAudio();
          var idx = parseInt(card.getAttribute('data-level'), 10);
          if (!Number.isFinite(idx) || !self.isLevelUnlocked(idx)) return;

          if (self.selectedLevelIndex === idx) {
            self.startLevel(idx);
          } else {
            self.selectedLevelIndex = idx;
            self._buildCurrentLevel(idx);
            self.renderLevelGrid();
            if (self.audio) self.audio.playUiClick();
          }
        });

        this.elLevelGrid.addEventListener('dblclick', function (ev) {
          var card = ev.target && ev.target.closest ? ev.target.closest('[data-level]') : null;
          if (!card) return;
          var idx = parseInt(card.getAttribute('data-level'), 10);
          if (self.isLevelUnlocked(idx)) {
            self.startLevel(idx);
          }
        });
      }
    }

    _unlockAudio() {
      if (this.audio) {
        this.audio.unlock();
      }
    }

    toggleMute() {
      if (this.audio) {
        this.progress.muted = this.audio.toggleMute();
      } else {
        this.progress.muted = !this.progress.muted;
      }
      this.saveProgress();
      this.syncMuteUI();
      if (this.audio && !this.progress.muted) {
        this.audio.playUiClick();
      }
    }

    syncMuteUI() {
      var muted = Boolean(this.progress.muted);
      if (this.btnHudMute) {
        this.btnHudMute.setAttribute('aria-pressed', String(muted));
        this.btnHudMute.textContent = muted ? 'Muted [M]' : 'Audio [M]';
      }
      if (this.btnModalMute) {
        this.btnModalMute.setAttribute('aria-pressed', String(muted));
        this.btnModalMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
      }
    }

    _handleWindowBlur() {
      this.keys = {};
      this.pointerCrank.active = false;
      this.pointerCrank.capstanId = null;
      this.pointerCrank.reverse = false;
    }

    _handleKeyDown(ev) {
      this._unlockAudio();
      var code = ev.code || '';
      var key = (ev.key || '').toLowerCase();

      var navKeys = {
        ArrowUp: true,
        ArrowDown: true,
        ArrowLeft: true,
        ArrowRight: true,
        Space: true
      };
      if (navKeys[code]) {
        ev.preventDefault();
      }

      var wasDown = Boolean(this.keys[code]);
      this.keys[code] = true;

      // Global Mute toggle (M)
      if (!wasDown && (code === 'KeyM' || key === 'm')) {
        this.toggleMute();
        return;
      }

      // Esc -> Home / Folio selection modal
      if (!wasDown && (code === 'Escape' || code === 'KeyP')) {
        ev.preventDefault();
        if (this.mode === 'playing') {
          if (this.audio) this.audio.playUiClick();
          this.showHomeModal(true);
        } else if (this.mode === 'menu' && this.btnCloseModal && !this.btnCloseModal.hidden) {
          this.mode = 'playing';
          this.hideModal();
        } else {
          this.showHomeModal(false);
        }
        return;
      }

      // R -> Instant restart of current folio
      if (!wasDown && (code === 'KeyR' || key === 'r')) {
        if (this.mode === 'playing' || this.mode === 'lose' || this.mode === 'win') {
          this.restartLevel();
        }
        return;
      }

      // Enter behavior per modal state
      if (!wasDown && (code === 'Enter' || key === 'enter')) {
        if (this.mode === 'lose') {
          ev.preventDefault();
          this.restartLevel();
          return;
        }
        if (this.mode === 'win') {
          ev.preventDefault();
          var nextIdx = this.currentLevelIndex + 1;
          if (nextIdx < this.totalLevels && this.isLevelUnlocked(nextIdx)) {
            this.startLevel(nextIdx);
          } else {
            this.showHomeModal(false);
          }
          return;
        }
        if (this.mode === 'menu') {
          // Only hijack Enter if focus isn't already on a specific button
          var activeTag = document.activeElement ? document.activeElement.tagName : '';
          if (activeTag !== 'BUTTON') {
            ev.preventDefault();
            this.startLevel(this.selectedLevelIndex);
            return;
          }
        }
      }

      // Jump buffer on W / ArrowUp / Space while playing
      if (
        this.mode === 'playing' &&
        !wasDown &&
        (code === 'Space' || code === 'KeyW' || code === 'ArrowUp')
      ) {
        this.player.jumpBuffer = JUMP_BUFFER_TIME;
      }
    }

    _handleKeyUp(ev) {
      var code = ev.code || '';
      delete this.keys[code];
    }

    _canvasCoords(ev) {
      if (!this.canvas) return { x: 0, y: 0 };
      var rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 0, y: 0 };
      return {
        x: ((ev.clientX - rect.left) / rect.width) * STAGE_W,
        y: ((ev.clientY - rect.top) / rect.height) * STAGE_H
      };
    }

    _handlePointerDown(ev) {
      this._unlockAudio();
      if (this.mode !== 'playing' || !this.level) return;

      var pt = this._canvasCoords(ev);
      var capstans = this.level.capstans || [];
      var hit = null;
      var bestDist = Infinity;

      for (var i = 0; i < capstans.length; i++) {
        var c = capstans[i];
        var hitR = (c.radius || 34) + 34;
        var d = Math.hypot(pt.x - c.x, pt.y - c.y);
        if (d <= hitR && d < bestDist) {
          hit = c;
          bestDist = d;
        }
      }

      if (hit) {
        ev.preventDefault();
        this.pointerCrank.active = true;
        this.pointerCrank.capstanId = hit.id;
        this.pointerCrank.reverse = ev.button === 2 || Boolean(ev.shiftKey);
      }
    }

    _handlePointerUp() {
      this.pointerCrank.active = false;
      this.pointerCrank.capstanId = null;
      this.pointerCrank.reverse = false;
    }

    /* ----------------------------------------------------------------------
       Modal & Folio Grid Rendering
       ---------------------------------------------------------------------- */

    _clearModalStateClasses() {
      if (this.elOverlay) {
        this.elOverlay.classList.remove('modal-win', 'modal-fail');
      }
      if (this.elModalCard) {
        this.elModalCard.classList.remove('modal-win', 'modal-fail');
      }
    }

    /**
     * Populates the 10 Folio selection cards with locked / unlocked / cleared /
     * current-target states and saved best times. Rebuilds card nodes if missing.
     */
    renderHomeGrid() {
      if (!this.elLevelGrid) return;

      // Ensure 10 card buttons exist even if the HTML container starts empty
      var cards = this.elLevelGrid.querySelectorAll('[data-level]');
      if (cards.length < this.totalLevels) {
        this.elLevelGrid.innerHTML = '';
        for (var ci = 0; ci < this.totalLevels; ci++) {
          var m = this.levelMeta[ci] || { folio: String(ci + 1), title: 'Folio ' + (ci + 1) };
          var btn = document.createElement('button');
          btn.className = 'level-card';
          btn.type = 'button';
          btn.setAttribute('role', 'listitem');
          btn.setAttribute('data-level', String(ci));
          btn.setAttribute('data-folio', m.folio);
          btn.innerHTML =
            '<span class="level-folio">' + m.folio + '</span>' +
            '<span class="level-title">' + m.title + '</span>' +
            '<span class="level-meta">—</span>';
          this.elLevelGrid.appendChild(btn);
        }
        cards = this.elLevelGrid.querySelectorAll('[data-level]');
      }

      var clearedCount = 0;
      for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        var idx = parseInt(card.getAttribute('data-level'), 10);
        if (!Number.isFinite(idx)) continue;

        var meta = this.levelMeta[idx] || { folio: String(idx + 1), title: 'Folio ' + (idx + 1) };
        var unlocked = this.isLevelUnlocked(idx);
        var cleared = this.isLevelCleared(idx);
        var isCurrent = idx === this.selectedLevelIndex;

        if (cleared) clearedCount++;

        card.classList.remove(
          'is-unlocked',
          'is-cleared',
          'is-current',
          'is-selected',
          'is-locked'
        );
        card.removeAttribute('aria-current');

        if (!unlocked) {
          card.disabled = true;
          card.classList.add('is-locked');
          card.setAttribute('aria-disabled', 'true');
        } else {
          card.disabled = false;
          card.classList.add('is-unlocked');
          card.setAttribute('aria-disabled', 'false');
          if (cleared) card.classList.add('is-cleared');
          if (isCurrent) {
            card.classList.add('is-current', 'is-selected');
            card.setAttribute('aria-current', 'step');
          }
        }

        var elFolio = card.querySelector('.level-folio');
        var elTitle = card.querySelector('.level-title');
        var elMeta = card.querySelector('.level-meta');
        if (elFolio) elFolio.textContent = meta.folio;
        if (elTitle) elTitle.textContent = meta.title;
        if (elMeta) {
          if (!unlocked) {
            elMeta.textContent = 'Locked';
          } else if (cleared) {
            elMeta.textContent = 'Best ' + formatBest(this.progress.bestTimes[String(idx)]);
          } else if (isCurrent) {
            elMeta.textContent = 'Target';
          } else {
            elMeta.textContent = 'Unlocked';
          }
        }
      }

      if (this.elProgressSummary) {
        this.elProgressSummary.textContent = clearedCount + ' / ' + this.totalLevels + ' Illuminated';
      }

      if (this.btnPlay) {
        var selMeta = this.levelMeta[this.selectedLevelIndex];
        this.btnPlay.textContent = selMeta ? 'Begin Folio ' + selMeta.folio : 'Begin Folio';
      }
    }

    renderLevelGrid() {
      return this.renderHomeGrid();
    }

    /**
     * Unified modal overlay controller for:
     * - 'home' / 'levels' / 'menu': 10-Folio selection screen
     * - 'win' / 'cleared': Folio Cleared emerald/gold screen (Next / Replay / Home)
     * - 'fail' / 'lose': Round Failed / Try Again crimson screen (Try Again [R] / Home)
     *
     * @param {'home'|'levels'|'menu'|'win'|'cleared'|'fail'|'lose'} view
     * @param {Object} [options]
     * @param {boolean} [options.canResume=false]
     * @param {string} [options.reason]
     */
    showOverlay(view, options) {
      var opts = options || {};
      var key = String(view || 'home').toLowerCase();

      this.pointerCrank.active = false;
      this.pointerCrank.capstanId = null;
      this.pointerCrank.reverse = false;
      this._clearModalStateClasses();

      if (key === 'home' || key === 'levels' || key === 'menu') {
        this.mode = 'menu';
        if (this.elOverlay) this.elOverlay.hidden = false;
        if (this.elViewLevels) this.elViewLevels.hidden = false;
        if (this.elViewResult) this.elViewResult.hidden = true;
        if (this.btnCloseModal) this.btnCloseModal.hidden = !opts.canResume;
        if (this.elModalTitle) this.elModalTitle.textContent = 'Chronicle Capstan';
        if (this.elModalSubtitle) {
          this.elModalSubtitle.textContent = 'An illuminated platformer of brass gears & gilded ink';
        }
        this.renderHomeGrid();
        return;
      }

      var won = key === 'win' || key === 'cleared';
      this.mode = won ? 'win' : 'lose';

      var stateClass = won ? 'modal-win' : 'modal-fail';
      if (this.elOverlay) {
        this.elOverlay.hidden = false;
        this.elOverlay.classList.add(stateClass);
      }
      if (this.elModalCard) {
        this.elModalCard.classList.add(stateClass);
      }
      if (this.elViewLevels) this.elViewLevels.hidden = true;
      if (this.elViewResult) {
        this.elViewResult.hidden = false;
        this.elViewResult.setAttribute('data-outcome', won ? 'win' : 'lose');
      }
      if (this.btnCloseModal) this.btnCloseModal.hidden = true;

      var meta = this.levelMeta[this.currentLevelIndex] || {
        folio: String(this.currentLevelIndex + 1),
        title: 'Folio'
      };

      var barges = (this.level && this.level.barges) || [];
      var dockedCount = 0;
      for (var i = 0; i < barges.length; i++) {
        if (barges[i].docked) dockedCount++;
      }

      if (this.elResultSeal) {
        this.elResultSeal.textContent = won ? '✦' : '✖';
      }
      if (this.elResultHeading) {
        this.elResultHeading.textContent = won ? 'Folio Cleared' : 'Round Failed';
      }
      if (this.elResultSubtitle) {
        this.elResultSubtitle.textContent = won
          ? 'Folio ' + meta.folio + ' — ' + meta.title + ' rests sealed in emerald and gold.'
          : opts.reason || this.failReason || 'Ink overwhelmed the folio. Press R or Enter to try again.';
      }
      if (this.elStatTime) {
        this.elStatTime.textContent = formatTime(this.elapsed);
      }
      if (this.elStatSeals) {
        this.elStatSeals.textContent = dockedCount + ' / ' + barges.length;
      }
      if (this.elStatBest) {
        this.elStatBest.textContent = formatBest(
          this.progress.bestTimes[String(this.currentLevelIndex)]
        );
      }

      var hasNext = won && this.currentLevelIndex + 1 < this.totalLevels;
      if (this.btnNextLevel) {
        this.btnNextLevel.hidden = !hasNext;
        this.btnNextLevel.textContent = hasNext
          ? 'Next: Folio ' + (this.levelMeta[this.currentLevelIndex + 1].folio || this.currentLevelIndex + 2)
          : 'Next Folio';
      }
      if (this.btnRetry) {
        this.btnRetry.hidden = false;
        this.btnRetry.innerHTML = won
          ? 'Replay'
          : 'Try Again <kbd>R</kbd>';
      }
      if (this.btnResultLevels) {
        this.btnResultLevels.hidden = false;
        this.btnResultLevels.textContent = 'Home';
      }

      this.renderHomeGrid();
    }

    showHomeModal(canResume) {
      return this.showOverlay('home', { canResume: canResume });
    }

    showResultModal(outcome) {
      return this.showOverlay(outcome === 'win' ? 'win' : 'fail');
    }

    hideModal() {
      this._clearModalStateClasses();
      if (this.elOverlay) this.elOverlay.hidden = true;
    }

    /* ----------------------------------------------------------------------
       60 Hz Fixed-Timestep Accumulator Loop & Simulation Update
       ---------------------------------------------------------------------- */

    startLoop() {
      if (this._running) return;
      this._running = true;
      this._accumulator = 0;
      this._lastFrameMs = global.performance && global.performance.now
        ? global.performance.now()
        : Date.now();
      this._rafId = global.requestAnimationFrame(this._onLoop);
    }

    stopLoop() {
      this._running = false;
      if (this._rafId !== null) {
        global.cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
    }

    /**
     * 60 Hz fixed-timestep accumulator loop.
     * Steps update(FIXED_DT) deterministically regardless of monitor refresh rate.
     * @param {number} nowMs
     */
    loop(nowMs) {
      if (!this._running) return;

      var now = typeof nowMs === 'number'
        ? nowMs
        : global.performance && global.performance.now
          ? global.performance.now()
          : Date.now();
      var rawDt = (now - this._lastFrameMs) / 1000;
      this._lastFrameMs = now;

      // Clamp frame delta to prevent spiral-of-death after tab switches
      var clampedDt = Math.max(0, Math.min(MAX_FRAME_DT, Number.isFinite(rawDt) ? rawDt : FIXED_DT));
      this._accumulator += clampedDt;

      var steps = 0;
      while (this._accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
        this.time += FIXED_DT;
        this.update(FIXED_DT);
        this._accumulator -= FIXED_DT;
        steps++;
      }

      if (steps >= MAX_STEPS_PER_FRAME) {
        this._accumulator = 0;
      }

      this.render();
      this._rafId = global.requestAnimationFrame(this._onLoop);
    }

    update(dt) {
      if (!this.level) return;

      // Update particles and floating texts even behind victory/failure overlays
      this._updateEffects(dt);

      // Keep fading ledges and hazards gently animated on menu background
      var plats = this.level.platforms || [];
      for (var pi = 0; pi < plats.length; pi++) {
        if (plats[pi] && typeof plats[pi].update === 'function') {
          plats[pi].update(dt, false);
        }
      }

      var rings = this.level.rings || [];
      for (var ri = 0; ri < rings.length; ri++) {
        if (rings[ri] && typeof rings[ri].update === 'function') {
          rings[ri].update(dt);
        }
      }

      this.updateHazards(dt, false);

      if (this.mode !== 'playing') return;

      this.elapsed += dt;
      this._updateSurge(dt);
      this._updateCapstansAndBarges(dt);
      this.updatePlayer(dt);
      this.updateHazards(0, true);
      this.updateInkBleed(dt);
      this.checkWinLose();
    }

    /**
     * Spawns stylized manuscript particles (gold sparks, foam droplets, ink splatters).
     */
    spawnParticles(x, y, count, color, speed, spreadY) {
      var n = Math.max(1, Math.min(28, count || 6));
      var spd = speed || 120;
      for (var i = 0; i < n; i++) {
        var ang = Math.random() * Math.PI * 2;
        var mag = (0.35 + Math.random() * 0.85) * spd;
        this.particles.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * mag,
          vy: Math.sin(ang) * mag - (spreadY || 60),
          life: 0.35 + Math.random() * 0.45,
          maxLife: 0.8,
          r: 2 + Math.random() * 3.2,
          color: color || '#f8e49c',
          gravity: 340
        });
      }
      if (this.particles.length > 180) {
        this.particles.splice(0, this.particles.length - 180);
      }
    }

    /**
     * Spawns a floating illuminated status callout above an event location.
     */
    spawnFloatText(x, y, text, color) {
      this.floatingTexts.push({
        x: x,
        y: y,
        text: String(text || ''),
        color: color || '#bd3321',
        vy: -42,
        life: 1.25,
        maxLife: 1.25
      });
      if (this.floatingTexts.length > 24) {
        this.floatingTexts.shift();
      }
    }

    _updateEffects(dt) {
      var i;
      for (i = this.particles.length - 1; i >= 0; i--) {
        var pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.vy += (pt.gravity || 280) * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }

      for (i = this.floatingTexts.length - 1; i >= 0; i--) {
        var ft = this.floatingTexts[i];
        ft.life -= dt;
        if (ft.life <= 0) {
          this.floatingTexts.splice(i, 1);
          continue;
        }
        ft.y += ft.vy * dt;
        ft.vy *= 0.96;
      }
    }

    /**
     * Updates the dormant ink grace period and marginalia border encroachment.
     */
    updateInkBleed(dt) {
      if (!this.level) return;
      var meta = this.level.meta || {};
      var grace =
        typeof this.level.inkGrace === 'number'
          ? this.level.inkGrace
          : typeof this.level.dormantInkGrace === 'number'
            ? this.level.dormantInkGrace
            : typeof meta.inkGrace === 'number'
              ? meta.inkGrace
              : 0;

      if (this.elapsed > grace) {
        var bleedRate = typeof meta.inkBleedRate === 'number' ? meta.inkBleedRate : 0.65;
        this.inkBleed = Math.min(100, this.inkBleed + bleedRate * dt * 2.1);

        // Occasional drifting border ink droplet cue when bleed passes 45%
        if (this.inkBleed > 45 && Math.random() < dt * 2.2) {
          var side = Math.random() < 0.5 ? 6 : STAGE_W - 6;
          this.spawnParticles(side, 80 + Math.random() * (STAGE_H - 160), 1, '#1a110a', 45, 10);
        }
      }
    }

    /**
     * Evaluates win (all barges docked) and loss (0 Quill Seals or 100% ink bleed) triggers.
     */
    checkWinLose() {
      if (this.mode !== 'playing' || !this.level) return;

      var barges = this.level.barges || [];
      var allDocked = barges.length > 0;
      for (var bi = 0; bi < barges.length; bi++) {
        if (!barges[bi].docked) {
          allDocked = false;
          break;
        }
      }

      if (allDocked) {
        this.recordClear(this.currentLevelIndex, this.elapsed);
        this.spawnParticles(STAGE_W * 0.5, STAGE_H * 0.42, 24, '#f8e49c', 220, 120);
        this.spawnFloatText(STAGE_W * 0.5, STAGE_H * 0.36, 'FOLIO ILLUMINATED!', '#1d6b46');
        if (this.audio) this.audio.playVictory();
        this.showOverlay('win');
        return;
      }

      if (this.quillSeals <= 0) {
        this.failReason = 'All Quill Seals shattered beneath the ink.';
        if (this.audio) this.audio.playDefeat();
        this.showOverlay('fail', { reason: this.failReason });
        return;
      }

      if (this.inkBleed >= 100) {
        this.failReason = 'Marginalia ink consumed the folio margins before the barges docked.';
        if (this.audio) this.audio.playDefeat();
        this.showOverlay('fail', { reason: this.failReason });
      }
    }

    _updateSurge(dt) {
      var meta = this.level.meta || {};
      var interval = Number(meta.surgeInterval) || 0;
      var factor =
        typeof this.level.surgeFactor === 'number'
          ? this.level.surgeFactor
          : typeof meta.surgeFactor === 'number'
            ? meta.surgeFactor
            : 0.45;

      if (interval <= 0) {
        this.activeSurge = 0;
        return;
      }

      this.surgeClock += dt;
      var cyclePos = this.surgeClock % interval;
      var surging = cyclePos > interval * 0.72;
      var surgeVal = surging
        ? Math.sin(((cyclePos - interval * 0.72) / (interval * 0.28)) * Math.PI) * factor
        : 0;

      this.activeSurge = surgeVal;
      var canals = this.level.canals || [];
      for (var i = 0; i < canals.length; i++) {
        canals[i].surge = surgeVal;
      }

      if (surging && !this.wasSurging && this.audio) {
        this.audio.playCurrentSurge(Math.min(1, 0.55 + factor * 0.5));
      }
      this.wasSurging = surging;
    }

    _findNearestCapstan(maxDist) {
      var capstans = (this.level && this.level.capstans) || [];
      var pcx = this.player.x + this.player.w * 0.5;
      var pcy = this.player.y + this.player.h * 0.5;
      var best = null;
      var bestD = maxDist;
      for (var i = 0; i < capstans.length; i++) {
        var c = capstans[i];
        var d = Math.hypot(pcx - c.x, pcy - c.y);
        if (d <= bestD) {
          best = c;
          bestD = d;
        }
      }
      return best;
    }

    _updateCapstansAndBarges(dt) {
      var capstans = this.level.capstans || [];
      var barges = this.level.barges || [];
      var moorings = this.level.moorings || [];
      var i;

      var keyCrankFwd = Boolean(this.keys.KeyE || this.keys.KeyJ || this.keys.Enter);
      var keyCrankRev = Boolean(this.keys.KeyQ);
      var nearCap = this._findNearestCapstan(CRANK_RANGE);
      var playerCranking = false;

      // Reset per-frame turning state
      for (i = 0; i < capstans.length; i++) {
        capstans[i].turning = false;
        capstans[i].unwinding = false;
        capstans[i].nearPlayer = Boolean(nearCap && nearCap.id === capstans[i].id);
        capstans[i].showPrompt = capstans[i].nearPlayer && !capstans[i].sealed;
      }

      // Apply crank input from keyboard (near capstan) or mouse click/hold (directly on capstan)
      var bargeNetPush = {};
      for (i = 0; i < barges.length; i++) {
        bargeNetPush[barges[i].id] = 0;
      }

      for (i = 0; i < capstans.length; i++) {
        var c = capstans[i];
        var barge = null;
        for (var bi = 0; bi < barges.length; bi++) {
          if (barges[bi].id === c.bargeId) {
            barge = barges[bi];
            break;
          }
        }
        if (!barge || barge.docked) {
          c.sealed = true;
          c.sealLocked = true;
          c.locked = true;
          c.progress = 1;
          c.showPrompt = false;
          c.tension = 0.7;
          continue;
        }

        var kbActive = nearCap && nearCap.id === c.id && (keyCrankFwd || keyCrankRev);
        var ptrActive = this.pointerCrank.active && this.pointerCrank.capstanId === c.id;
        var fwd = (nearCap && nearCap.id === c.id && keyCrankFwd) || (ptrActive && !this.pointerCrank.reverse);
        var rev = (nearCap && nearCap.id === c.id && keyCrankRev) || (ptrActive && this.pointerCrank.reverse);

        if (fwd && !rev) {
          c.turning = true;
          c.angle += dt * 4.4;
          c.tension = Math.min(1, 0.72 + this.activeSurge * 0.3);
          bargeNetPush[barge.id] += (c.haulRate || 0.24) * 1.15;
          if (kbActive) playerCranking = true;
          if (this.audio) {
            var tooth = Math.floor((c.angle / (Math.PI * 2)) * 12);
            this.audio.playRatchet(tooth, 12);
          }
        } else if (rev) {
          c.unwinding = true;
          c.angle -= dt * 3.8;
          c.tension = 0.85;
          bargeNetPush[barge.id] -= (c.haulRate || 0.24) * 0.85;
          if (kbActive) playerCranking = true;
        }
      }

      this.player.cranking = playerCranking;
      this.player.turning = playerCranking;

      // Move barges under combined crank pull vs river current + surge
      for (i = 0; i < barges.length; i++) {
        var b = barges[i];
        if (b.docked) {
          b.vx = 0;
          b.progress = 1;
          continue;
        }

        var span = b.targetX - b.startX;
        var dir = span >= 0 ? 1 : -1;
        var distTotal = Math.max(1, Math.abs(span));

        // Find matching canal current
        var currentPull = 0;
        var canals = this.level.canals || [];
        for (var ci = 0; ci < canals.length; ci++) {
          if (canals[ci].id === b.canalId) {
            var baseCur = (Number(canals[ci].current) || 0) * (1 + (canals[ci].surge || 0));
            currentPull = baseCur * 0.00145;
            break;
          }
        }

        var netRate = bargeNetPush[b.id] - currentPull;
        var prevX = b.x;
        var nextProgress = Math.max(0, Math.min(1, (b.progress || 0) + netRate * dt));
        b.x = b.startX + span * nextProgress;
        b.dx = b.x - prevX;
        b.dy = 0;
        b.progress = nextProgress;
        b.vx = b.dx / dt;

        // Reflect unwind visibly on linked capstans when current pushes barge back
        for (var k = 0; k < capstans.length; k++) {
          var cap = capstans[k];
          if (cap.bargeId !== b.id) continue;
          cap.progress = nextProgress;
          if (netRate < -0.008 && nextProgress > 0.001) {
            cap.unwinding = true;
            cap.angle -= Math.abs(netRate) * dt * 11;
            cap.tension = Math.min(1, 0.45 + this.activeSurge * 0.55);
          } else if (!cap.turning) {
            cap.tension = 0.25 + nextProgress * 0.25;
          }
        }

        // Check docking threshold
        if (nextProgress >= 0.992) {
          b.x = b.targetX;
          b.dx = 0;
          b.vx = 0;
          b.progress = 1;
          b.docked = true;
          for (var m = 0; m < moorings.length; m++) {
            if (moorings[m].bargeId === b.id) moorings[m].docked = true;
          }
          for (var lk = 0; lk < capstans.length; lk++) {
            if (capstans[lk].bargeId === b.id) {
              capstans[lk].sealed = true;
              capstans[lk].sealLocked = true;
              capstans[lk].locked = true;
            }
          }
          this.spawnParticles(b.x + (b.w || 150) * 0.5, b.y + 8, 16, '#f8e49c', 160, 110);
          this.spawnFloatText(b.x + (b.w || 150) * 0.5, b.y - 36, b.id + ' DOCKED!', '#1d6b46');
          if (this.audio) {
            this.audio.playSealLock();
            this.audio.playBargeDock();
          }
        }
      }

      // Sync coupled puzzle rings deterministically (including differential R2 & unwind!)
      if (typeof this.level.syncCouplings === 'function') {
        this.level.syncCouplings();
      } else if (typeof NS.syncCouplings === 'function') {
        NS.syncCouplings(this.level);
      }

      // Play ring alignment chime whenever a ring locks/aligns
      var rings = this.level.rings || [];
      var alignedCount = 0;
      for (i = 0; i < rings.length; i++) {
        if (rings[i].aligned) alignedCount++;
      }
      if (alignedCount > this._lastRingAlignedCount && this.audio) {
        this.audio.playRingAlign(alignedCount - 1, alignedCount === rings.length);
        this.spawnFloatText(STAGE_W * 0.5, 118, 'Ring Aligned (' + alignedCount + '/' + rings.length + ')', '#b08020');
      }
      this._lastRingAlignedCount = alignedCount;
    }

    /**
     * Applies carried displacement from moving barges or rotating puzzle-ring
     * rim platforms so the scribe rides them cleanly without slipping.
     */
    applyCarrierMotion() {
      var p = this.player;
      var carrier = p.ridingPlat;
      if (!p.grounded || !carrier) return;
      if (typeof carrier.dx === 'number' && Number.isFinite(carrier.dx)) {
        p.x += carrier.dx;
      }
      if (typeof carrier.dy === 'number' && Number.isFinite(carrier.dy)) {
        p.y += carrier.dy;
      }
      p.x = Math.max(46, Math.min(STAGE_W - 46 - p.w, p.x));
    }

    /**
     * Collects all currently solid one-way & masonry rectangles:
     * - Standalone gilded masonry platforms
     * - Active / warning fading marginalia ink ledges (excludes ghost state)
     * - Rotating puzzle-ring rim platforms (via getPlatformRect projection)
     * - Rideable moving river barge decks
     * @returns {Array<Object>}
     */
    collectSolidRects() {
      var rects = [];
      if (!this.level) return rects;

      var plats = this.level.platforms || [];
      var i;
      for (i = 0; i < plats.length; i++) {
        var pl = plats[i];
        if (!pl) continue;
        var norm = NS.getPlatformRect ? NS.getPlatformRect(pl) : pl;
        if (norm && norm.solid !== false && norm.active !== false && norm.state !== 'ghost') {
          rects.push(norm);
        }
      }

      var rings = this.level.rings || [];
      for (i = 0; i < rings.length; i++) {
        var rg = rings[i];
        if (!rg) continue;
        var rRects = typeof rg.getPlatformRects === 'function' ? rg.getPlatformRects() : [];
        for (var j = 0; j < rRects.length; j++) {
          var rr = rRects[j];
          if (rr && rr.solid !== false && rr.active !== false && rr.state !== 'ghost') {
            rects.push(rr);
          }
        }
      }

      var barges = this.level.barges || [];
      for (i = 0; i < barges.length; i++) {
        var b = barges[i];
        if (!b) continue;
        var bw = Number(b.w !== undefined ? b.w : b.width) || 154;
        var bh = Number(b.h !== undefined ? b.h : b.height) || 48;
        rects.push({
          x: b.x + 12,
          y: b.y + 8,
          w: bw - 24,
          h: 18,
          solid: true,
          active: true,
          state: 'solid',
          type: 'barge',
          platform: b
        });
      }

      return rects;
    }

    /**
     * Updates player movement, coyote time, jump buffering, carrier motion,
     * one-way platform riding, and canal fall recovery (-1 Quill Seal).
     */
    updatePlayer(dt) {
      var p = this.player;
      var moveLeft = Boolean(this.keys.KeyA || this.keys.ArrowLeft);
      var moveRight = Boolean(this.keys.KeyD || this.keys.ArrowRight);
      var moveDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

      if (p.cranking) {
        p.vx *= 0.65;
      } else {
        p.vx = moveDir * PLAYER_MOVE_SPEED;
        if (moveDir !== 0) p.facing = moveDir;
      }

      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.coyoteTimer > 0) p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      if (p.jumpBuffer > 0) p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);

      // Carry rider delta if standing on a moving barge or rotating rim platform
      this.applyCarrierMotion();

      // Jump execution with coyote time & jump buffer
      if (p.jumpBuffer > 0 && p.coyoteTimer > 0) {
        p.vy = -PLAYER_JUMP_SPEED;
        p.grounded = false;
        p.ridingPlat = null;
        p.coyoteTimer = 0;
        p.jumpBuffer = 0;
        this.spawnParticles(p.x + p.w * 0.5, p.y + p.h, 6, '#e6d2a4', 75, 25);
        if (this.audio) this.audio.playJump();
      }

      // Gravity
      p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);

      // Horizontal move & stage clamp
      p.x += p.vx * dt;
      p.x = Math.max(46, Math.min(STAGE_W - 46 - p.w, p.x));

      // Vertical move & one-way/solid platform collision
      var prevBottom = p.y + p.h;
      var wasGrounded = p.grounded;
      p.y += p.vy * dt;
      p.grounded = false;
      p.ridingPlat = null;

      var rects = this.collectSolidRects();
      if (p.vy >= 0) {
        var newBottom = p.y + p.h;
        for (var i = 0; i < rects.length; i++) {
          var r = rects[i];
          var withinX = p.x + p.w - 4 > r.x && p.x + 4 < r.x + r.w;
          if (withinX && prevBottom <= r.y + 12 && newBottom >= r.y) {
            p.y = r.y - p.h;
            if (!wasGrounded && p.vy > 140) {
              this.spawnParticles(p.x + p.w * 0.5, p.y + p.h, 5, '#d4bc88', 65, 20);
              if (this.audio) this.audio.playLand(Math.min(1, p.vy / MAX_FALL_SPEED));
            }
            p.vy = 0;
            p.grounded = true;
            p.coyoteTimer = COYOTE_TIME;
            p.ridingPlat = r.platform || null;
            break;
          }
        }
      }

      // Subtle step sound cadence
      if (p.grounded && Math.abs(p.vx) > 40) {
        this._stepTimer += dt;
        if (this._stepTimer >= 0.34) {
          this._stepTimer = 0;
          if (this.audio) this.audio.playStep();
        }
      } else {
        this._stepTimer = 0.24;
      }

      // Canal fall check (dip into deep lapis basin OR drop below stage)
      var fellInCanal = false;
      var canals = this.level.canals || [];
      for (var ci = 0; ci < canals.length; ci++) {
        var cn = canals[ci];
        if (
          p.x + p.w * 0.5 > cn.x &&
          p.x + p.w * 0.5 < cn.x + cn.w &&
          p.y + p.h > cn.y + cn.h * 0.42 &&
          p.y < cn.y + cn.h
        ) {
          fellInCanal = true;
          break;
        }
      }

      if (fellInCanal || p.y > STAGE_H + 20) {
        this.spawnParticles(p.x + p.w * 0.5, Math.min(STAGE_H - 16, p.y + p.h * 0.5), 14, '#d9e6f6', 150, 120);
        var sp = this.level.spawn || { x: 96, y: 464 };
        p.x = sp.x;
        p.y = sp.y;
        p.vx = 0;
        p.vy = 0;
        p.grounded = false;
        p.ridingPlat = null;
        this.damagePlayer(1, 'Swept into the lapis canal!', 0, 0, true);
      }
    }

    _updatePlayer(dt) {
      return this.updatePlayer(dt);
    }

    /**
     * Updates patrolling ink serpents & pulsing wisps and checks knockback hits.
     * @param {number} dt
     * @param {boolean} [checkHits=false]
     */
    updateHazards(dt, checkHits) {
      var hazards = this.level.hazards || [];
      for (var i = 0; i < hazards.length; i++) {
        var h = hazards[i];
        if (dt > 0) {
          if (h.type === 'wisp' || h.type === 'orb' || h.type === 'blot') {
            var bx = typeof h.baseX === 'number' ? h.baseX : h.x;
            var by = typeof h.baseY === 'number' ? h.baseY : h.y;
            var spd = Number(h.speed) || 1.6;
            var ph = Number(h.phase) || 0;
            h.x = bx + Math.sin(this.time * spd + ph) * (Number(h.ampX) || 0);
            h.y = by + Math.cos(this.time * spd + ph) * (Number(h.ampY) || 0);
          } else {
            var minX = typeof h.minX === 'number' ? h.minX : 120;
            var maxX = typeof h.maxX === 'number' ? h.maxX : STAGE_W - 120;
            var vx = Number(h.vx) || 64;
            h.x += vx * dt;
            if (h.x <= minX) {
              h.x = minX;
              h.vx = Math.abs(vx);
            } else if (h.x + (h.w || 64) >= maxX) {
              h.x = maxX - (h.w || 64);
              h.vx = -Math.abs(vx);
            }
            h.dir = h.vx < 0 ? -1 : 1;
          }
        }
      }

      if (!checkHits) return;
      var p = this.player;
      if (p.invulnTimer > 0) return;

      for (var hi = 0; hi < hazards.length; hi++) {
        var hz = hazards[hi];
        var hit = false;
        if (hz.type === 'wisp' || hz.type === 'orb' || hz.type === 'blot') {
          var r = (hz.r || 17) * 0.85;
          hit = rectsOverlap(p.x + 4, p.y + 4, p.w - 8, p.h - 6, hz.x - r, hz.y - r, r * 2, r * 2);
        } else {
          hit = rectsOverlap(
            p.x + 4,
            p.y + 4,
            p.w - 8,
            p.h - 6,
            hz.x + 6,
            hz.y + 4,
            (hz.w || 64) - 12,
            (hz.h || 24) - 6
          );
        }
        if (hit) {
          var knockDir = p.x + p.w * 0.5 < (hz.x || 0) ? -1 : 1;
          this.damagePlayer(
            1,
            hz.type === 'wisp' ? 'Struck by an ink wisp!' : 'Bitten by a margin serpent!',
            knockDir * 220,
            -310,
            false
          );
          break;
        }
      }
    }

    _updateHazards(dt) {
      return this.updateHazards(dt, false);
    }

    /**
     * Inflicts Quill Seal damage with invulnerability blink, knockback, ink burst,
     * floating status label, and audio sizzle.
     */
    damagePlayer(sealsLost, reason, knockX, knockY, ignoreInvuln) {
      var p = this.player;
      if (!ignoreInvuln && p.invulnTimer > 0) return false;

      var loss = Math.max(1, Number(sealsLost) || 1);
      this.hitsTaken += loss;
      this.quillSeals = Math.max(0, this.quillSeals - loss);
      p.invulnTimer = INVULN_DURATION;
      this.inkBleed = Math.min(100, this.inkBleed + 12);

      if (knockX) p.vx = knockX;
      if (knockY) p.vy = knockY;
      p.grounded = false;
      p.ridingPlat = null;

      this.spawnParticles(p.x + p.w * 0.5, p.y + p.h * 0.4, 14, '#1a110a', 175, 95);
      this.spawnFloatText(p.x + p.w * 0.5, p.y - 12, '-' + loss + ' Quill Seal', '#bd3321');
      if (reason) this.failReason = reason;
      if (this.audio) this.audio.playInkDamage();
      return true;
    }

    _applyInkPenalty(amount) {
      return this.damagePlayer(1, '', 0, 0, false);
    }

    /* ----------------------------------------------------------------------
       Canvas Rendering & Top Illuminated HUD Bar
       ---------------------------------------------------------------------- */

    render() {
      var ctx = this.ctx;
      if (!ctx || !this.level) return;

      // 1. Pre-rendered illuminated parchment surface
      if (this.parchmentCache) {
        ctx.drawImage(this.parchmentCache, 0, 0, STAGE_W, STAGE_H);
      } else {
        ctx.fillStyle = '#f6ebd0';
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }

      // 2. Animated lapis canals
      var canals = this.level.canals || [];
      for (var ci = 0; ci < canals.length; ci++) {
        if (NS.drawCanal) NS.drawCanal(ctx, canals[ci], this.time);
      }

      // 3. Pulsing mooring target pier posts
      var moorings = this.level.moorings || [];
      for (var mi = 0; mi < moorings.length; mi++) {
        if (NS.drawMooringTarget) NS.drawMooringTarget(ctx, moorings[mi], this.time);
      }

      // 4. Dashed animated gear couplings
      var couplings = this.level.couplings || [];
      for (var cpi = 0; cpi < couplings.length; cpi++) {
        var cp = couplings[cpi];
        if (NS.drawGearCoupling) {
          NS.drawGearCoupling(ctx, cp.from, cp.to, this.time, {
            active: cp.active,
            direction: cp.direction,
            tension: cp.tension,
            label: cp.label
          });
        }
      }

      // 5. Overhead concentric astrolabe puzzle rings + carried rim platforms
      var rings = this.level.rings || [];
      for (var ri = 0; ri < rings.length; ri++) {
        if (NS.drawPuzzleRing) NS.drawPuzzleRing(ctx, rings[ri], this.time);
      }

      // 6. Solid gilded masonry & fading marginalia ink platforms
      var platforms = this.level.platforms || [];
      for (var pi = 0; pi < platforms.length; pi++) {
        if (NS.drawPlatform) NS.drawPlatform(ctx, platforms[pi], this.time);
      }

      // 7. Gilded heavy river barges
      var barges = this.level.barges || [];
      for (var bi = 0; bi < barges.length; bi++) {
        if (NS.drawBarge) NS.drawBarge(ctx, barges[bi], this.time);
      }

      // 8. Capstans with catenary chains & wax seals
      var capstans = this.level.capstans || [];
      for (var ki = 0; ki < capstans.length; ki++) {
        if (NS.drawCapstan) NS.drawCapstan(ctx, capstans[ki], this.time);
      }

      // 9. Ink hazards (patrolling serpents & pulsing wisps)
      var hazards = this.level.hazards || [];
      for (var hi = 0; hi < hazards.length; hi++) {
        if (NS.drawInkHazard) NS.drawInkHazard(ctx, hazards[hi], this.time);
      }

      // 10. Animated hooded scribe protagonist
      if (NS.drawPlayer) NS.drawPlayer(ctx, this.player, this.time);

      // 11. Particles & floating status callouts
      this._renderEffects(ctx);

      // 12. Creeping marginalia border ink encroachment
      if (NS.drawMarginaliaEncroachment && this.inkBleed > 0) {
        NS.drawMarginaliaEncroachment(ctx, this.inkBleed, STAGE_W, STAGE_H, this.time);
      }

      // 13. Top illuminated HUD bar
      if (this.mode === 'playing') {
        this.renderHud(ctx);
      }
    }

    _renderEffects(ctx) {
      var i;
      for (i = 0; i < this.particles.length; i++) {
        var pt = this.particles[i];
        var alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * (0.4 + alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.font = 'bold 14px "Palatino Linotype", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (i = 0; i < this.floatingTexts.length; i++) {
        var ft = this.floatingTexts[i];
        var fAlpha = Math.max(0, Math.min(1, ft.life / (ft.maxLife * 0.65)));
        ctx.globalAlpha = fAlpha;
        ctx.strokeStyle = 'rgba(252, 245, 227, 0.92)';
        ctx.lineWidth = 4;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.restore();
    }

    /**
     * Draws the illuminated top HUD bar leaving room on the right for the
     * always-visible HTML Home, Restart [R], and Audio [M] buttons.
     */
    renderHud(ctx) {
      var meta = this.level.meta || { folio: 'I', title: 'Folio I', currentStrength: 16 };
      var barges = this.level.barges || [];
      var rings = this.level.rings || [];
      var docked = 0;
      var aligned = 0;
      var i;
      for (i = 0; i < barges.length; i++) if (barges[i].docked) docked++;
      for (i = 0; i < rings.length; i++) if (rings[i].aligned) aligned++;

      var grace =
        typeof this.level.inkGrace === 'number'
          ? this.level.inkGrace
          : typeof this.level.dormantInkGrace === 'number'
            ? this.level.dormantInkGrace
            : 0;
      var graceLeft = Math.max(0, grace - this.elapsed);
      var currentMag = Math.round((meta.currentStrength || 16) * (1 + this.activeSurge));
      var surging = this.activeSurge > 0.15;

      ctx.save();

      // Main HUD parchment strip (stops cleanly before top-right buttons)
      var bx = 38;
      var by = 14;
      var bw = 928;
      var bh = 40;
      ctx.fillStyle = 'rgba(252, 245, 227, 0.92)';
      ctx.strokeStyle = '#755110';
      ctx.lineWidth = 1.8;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);

      // Gold top highlight rule
      ctx.fillStyle = '#d4a333';
      ctx.fillRect(bx + 1, by + 1, bw - 2, 2.5);

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      // Folio Title
      ctx.font = 'bold 14.5px "Palatino Linotype", Georgia, serif';
      ctx.fillStyle = '#1f4485';
      ctx.fillText('Folio ' + meta.folio + ' · ' + meta.title, bx + 14, by + 21);

      // Divider
      function drawSep(sx) {
        ctx.strokeStyle = 'rgba(90, 65, 41, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, by + 8);
        ctx.lineTo(sx, by + bh - 8);
        ctx.stroke();
      }

      // Quill Seals pips
      drawSep(bx + 258);
      ctx.font = 'bold 11px "Palatino Linotype", Georgia, serif';
      ctx.fillStyle = '#5a4129';
      ctx.fillText('SEALS', bx + 272, by + 14);
      for (var s = 0; s < this.maxQuillSeals; s++) {
        var active = s < this.quillSeals;
        ctx.beginPath();
        ctx.arc(bx + 280 + s * 18, by + 28, 6, 0, Math.PI * 2);
        ctx.fillStyle = active ? '#bd3321' : 'rgba(90, 65, 41, 0.2)';
        ctx.fill();
        ctx.strokeStyle = active ? '#f8e49c' : 'rgba(90, 65, 41, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // River Current readout
      drawSep(bx + 344);
      ctx.font = 'bold 11px "Palatino Linotype", Georgia, serif';
      ctx.fillStyle = '#5a4129';
      ctx.fillText('CURRENT', bx + 358, by + 14);
      ctx.font = 'bold 12px ui-monospace, Menlo, Consolas, monospace';
      ctx.fillStyle = surging ? '#bd3321' : '#1f4485';
      ctx.fillText(currentMag + (surging ? ' ▲ SURGE' : ' kn'), bx + 358, by + 28);

      // Barges & Rings readout
      drawSep(bx + 472);
      ctx.font = 'bold 11px "Palatino Linotype", Georgia, serif';
      ctx.fillStyle = '#5a4129';
      ctx.fillText('BARGES & RINGS', bx + 486, by + 14);
      ctx.font = 'bold 12px ui-monospace, Menlo, Consolas, monospace';
      ctx.fillStyle = docked === barges.length ? '#1d6b46' : '#2b1c11';
      ctx.fillText(
        '⚓ ' + docked + '/' + barges.length + (rings.length > 0 ? '  ◉ ' + aligned + '/' + rings.length : '  (No Rings)'),
        bx + 486,
        by + 28
      );

      // Ink Bleed bar / Grace timer
      drawSep(bx + 662);
      ctx.font = 'bold 11px "Palatino Linotype", Georgia, serif';
      ctx.fillStyle = '#5a4129';
      ctx.fillText(graceLeft > 0 ? 'GRACE PERIOD' : 'INK BLEED', bx + 676, by + 14);

      var barX = bx + 676;
      var barY = by + 24;
      var barW = 148;
      var barH = 8;
      ctx.fillStyle = 'rgba(43, 28, 17, 0.16)';
      ctx.fillRect(barX, barY, barW, barH);
      if (graceLeft > 0) {
        var gPct = Math.max(0, Math.min(1, graceLeft / Math.max(1, grace)));
        ctx.fillStyle = '#1d6b46';
        ctx.fillRect(barX, barY, barW * gPct, barH);
        ctx.font = 'bold 11px ui-monospace, Menlo, Consolas, monospace';
        ctx.fillStyle = '#1d6b46';
        ctx.fillText(Math.ceil(graceLeft) + 's', barX + barW + 8, by + 28);
      } else {
        var pct = Math.max(0, Math.min(1, this.inkBleed / 100));
        ctx.fillStyle = pct > 0.65 ? '#bd3321' : pct > 0.35 ? '#d4a333' : '#5a4129';
        ctx.fillRect(barX, barY, barW * pct, barH);
        ctx.font = 'bold 11px ui-monospace, Menlo, Consolas, monospace';
        ctx.fillStyle = pct > 0.65 ? '#bd3321' : '#2b1c11';
        ctx.fillText(Math.round(this.inkBleed) + '%', barX + barW + 8, by + 28);
      }
      ctx.strokeStyle = '#755110';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, barH);

      // Elapsed time badge
      ctx.font = 'bold 12px ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#2b1c11';
      ctx.fillText(formatTime(this.elapsed), bx + bw - 12, by + 16);

      ctx.restore();
    }

    _renderHudRibbon(ctx) {
      return this.renderHud(ctx);
    }

    /**
     * Cleanly unbinds all event listeners and halts the animation loop.
     */
    destroy() {
      this.stopLoop();
      global.removeEventListener('keydown', this._onKeyDown);
      global.removeEventListener('keyup', this._onKeyUp);
      global.removeEventListener('blur', this._onWindowBlur);
      global.removeEventListener('pointerup', this._onPointerUp);
      global.removeEventListener('pointercancel', this._onPointerUp);
      if (this.canvas) {
        this.canvas.removeEventListener('pointerdown', this._onPointerDown);
      }
    }
  }

  NS.ChronicleGame = ChronicleGame;

  function boot() {
    if (!NS.game && document.getElementById('game-canvas')) {
      NS.game = new ChronicleGame();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
