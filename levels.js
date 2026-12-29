/* ==========================================================================
   Chronicle Capstan — Level Metadata, Puzzle Rings & Fading Ink Ledges
   Classic script (zero dependencies; works via file:// and HTTP servers).
   Exposed at:
     window.ChronicleCapstan.LEVEL_META
     window.ChronicleCapstan.createPuzzleRing
     window.ChronicleCapstan.getPlatformRect
     window.ChronicleCapstan.makeFading
     window.ChronicleCapstan.updateFading
     window.ChronicleCapstan.Levels
   ========================================================================== */

(function (global) {
  'use strict';

  var NS = (global.ChronicleCapstan = global.ChronicleCapstan || {});

  var TWO_PI = Math.PI * 2;
  var HALF_PI = Math.PI * 0.5;

  /**
   * Metadata for the 10 progressive illuminated-manuscript folios (Folio I – X).
   * Single-screen 1280×720 progression from basic hauling to multi-ring finales.
   */
  var LEVEL_META = [
    {
      index: 0,
      id: 1,
      folio: 'I',
      title: "Apprentice's Wharf",
      subtitle: 'Single-capstan tutorial with a 24s dormant ink grace period.',
      difficulty: 1,
      parTime: 24,
      inkGrace: 24,
      dormantInkGrace: 24,
      currentStrength: 16,
      surgeInterval: 0,
      surgeStrength: 0,
      inkBleedRate: 0.38,
      capstanCount: 1,
      bargeCount: 1,
      ringCount: 0,
      hasFadingLedges: false,
      hazardCount: 0,
      mechanics: ['capstan', 'haul', 'tutorial']
    },
    {
      index: 1,
      id: 2,
      folio: 'II',
      title: 'Twin Moorings',
      subtitle: 'Haul both barges home across your first fading ink ledge.',
      difficulty: 2,
      parTime: 34,
      inkGrace: 10,
      currentStrength: 24,
      surgeInterval: 9.0,
      surgeStrength: 14,
      inkBleedRate: 0.5,
      capstanCount: 2,
      bargeCount: 2,
      ringCount: 0,
      hasFadingLedges: true,
      hazardCount: 0,
      mechanics: ['dual-capstan', 'dual-barge', 'fading-ledges']
    },
    {
      index: 2,
      id: 3,
      folio: 'III',
      title: 'Dual Gear Train',
      subtitle: 'Couple two capstans to synchronize twin brass puzzle rings.',
      difficulty: 3,
      parTime: 40,
      inkGrace: 6,
      currentStrength: 30,
      surgeInterval: 8.0,
      surgeStrength: 18,
      inkBleedRate: 0.62,
      capstanCount: 2,
      bargeCount: 2,
      ringCount: 2,
      hasFadingLedges: true,
      hazardCount: 1,
      mechanics: ['dual-capstan', 'puzzle-ring', 'gear-train', 'fading-ledges']
    },
    {
      index: 3,
      id: 4,
      folio: 'IV',
      title: 'Serpents in Margin',
      subtitle: 'Evade patrolling ink serpents while keeping both seals taut.',
      difficulty: 4,
      parTime: 46,
      inkGrace: 4,
      currentStrength: 34,
      surgeInterval: 7.0,
      surgeStrength: 22,
      inkBleedRate: 0.72,
      capstanCount: 2,
      bargeCount: 2,
      ringCount: 2,
      hasFadingLedges: true,
      hazardCount: 3,
      mechanics: ['serpent', 'wisp', 'puzzle-ring', 'fading-ledges']
    },
    {
      index: 4,
      id: 5,
      folio: 'V',
      title: 'Astrolabe Triad',
      subtitle: 'Align 3 coupled rings across staggered fading ink ledges.',
      difficulty: 5,
      parTime: 56,
      inkGrace: 3,
      currentStrength: 38,
      surgeInterval: 6.8,
      surgeStrength: 26,
      inkBleedRate: 0.8,
      capstanCount: 3,
      bargeCount: 3,
      ringCount: 3,
      hasFadingLedges: true,
      hazardCount: 2,
      mechanics: ['triple-ring', 'fading-ledges', 'dual-barge', 'serpent']
    },
    {
      index: 5,
      id: 6,
      folio: 'VI',
      title: 'Rising Tide',
      subtitle: 'Hold the winches against pulsing ink wisps and 0.68 river surges.',
      difficulty: 6,
      parTime: 52,
      inkGrace: 3,
      currentStrength: 42,
      surgeFactor: 0.68,
      surgeInterval: 5.8,
      surgeStrength: 29,
      inkBleedRate: 0.88,
      capstanCount: 2,
      bargeCount: 2,
      ringCount: 2,
      hasFadingLedges: true,
      hazardCount: 3,
      mechanics: ['wisp', 'surge', 'dual-capstan', 'fading-ledges']
    },
    {
      index: 6,
      id: 7,
      folio: 'VII',
      title: 'Triple Aqueduct',
      subtitle: 'Coordinate 3 capstans and 3 gilded barges across the great basin.',
      difficulty: 7,
      parTime: 62,
      inkGrace: 2.5,
      currentStrength: 45,
      surgeFactor: 0.56,
      surgeInterval: 5.4,
      surgeStrength: 26,
      inkBleedRate: 0.96,
      capstanCount: 3,
      bargeCount: 3,
      ringCount: 3,
      hasFadingLedges: true,
      hazardCount: 3,
      mechanics: ['triple-aqueduct', 'triple-barge', 'triple-ring']
    },
    {
      index: 7,
      id: 8,
      folio: 'VIII',
      title: 'Phantom Script',
      subtitle: 'Ascend a 3-step fading ink staircase to reach the upper mooring.',
      difficulty: 8,
      parTime: 66,
      inkGrace: 2.5,
      currentStrength: 48,
      surgeFactor: 0.64,
      surgeInterval: 5.2,
      surgeStrength: 31,
      inkBleedRate: 1.05,
      capstanCount: 2,
      bargeCount: 2,
      ringCount: 2,
      hasFadingLedges: true,
      hazardCount: 3,
      mechanics: ['fading-staircase', 'dual-barge', 'puzzle-ring', 'wisp']
    },
    {
      index: 8,
      id: 9,
      folio: 'IX',
      title: 'Gale of Iron Gall',
      subtitle: 'Endure dual serpents, ink wisps, and fierce 0.78 current surges.',
      difficulty: 9,
      parTime: 74,
      inkGrace: 2,
      currentStrength: 52,
      surgeFactor: 0.78,
      surgeInterval: 4.5,
      surgeStrength: 41,
      inkBleedRate: 1.18,
      capstanCount: 3,
      bargeCount: 3,
      ringCount: 3,
      hasFadingLedges: true,
      hazardCount: 4,
      mechanics: ['dual-serpent', 'wisp', 'surge', 'triple-ring']
    },
    {
      index: 9,
      id: 10,
      folio: 'X',
      title: 'Grand Chronicle',
      subtitle: 'Align the full astrolabe and dock all three barges to end the tale.',
      difficulty: 10,
      parTime: 86,
      inkGrace: 2,
      currentStrength: 56,
      surgeFactor: 0.82,
      surgeInterval: 4.2,
      surgeStrength: 46,
      inkBleedRate: 1.28,
      capstanCount: 3,
      bargeCount: 3,
      ringCount: 3,
      hasFadingLedges: true,
      hazardCount: 5,
      mechanics: ['grand-finale', 'triple-barge', 'triple-ring', 'fading-ledges', 'surge', 'serpent', 'wisp']
    }
  ];

  /**
   * Normalizes an angle difference into [-PI, PI].
   * @param {number} a
   * @param {number} b
   * @returns {number}
   */
  function shortestAngleDiff(a, b) {
    var diff = ((a - b) % TWO_PI + TWO_PI) % TWO_PI;
    if (diff > Math.PI) diff -= TWO_PI;
    return diff;
  }

  /**
   * Projects a rotating rim platform (attached to a puzzle ring) OR a standard
   * platform into a normalized world-space axis-aligned bounding box (AABB).
   *
   * Supported call shapes:
   *   getPlatformRect(ring, platform)       -> projects rim platform around ring
   *   getPlatformRect(ring, platformIndex)  -> projects ring.platforms[index]
   *   getPlatformRect(platform)             -> normalizes a standalone platform
   *
   * @param {Object} ringOrPlatform
   * @param {Object|number} [platformOrIndex]
   * @returns {{ x:number, y:number, w:number, h:number, width:number, height:number, cx:number, cy:number, angle:number, solid:boolean, active:boolean, state:string, type:string, fading:boolean, countdown:number, platform:Object }|null}
   */
  function getPlatformRect(ringOrPlatform, platformOrIndex) {
    if (!ringOrPlatform) return null;

    // Two-arg mode: project a carried rim platform around a puzzle ring
    if (platformOrIndex !== undefined && platformOrIndex !== null) {
      var ring = ringOrPlatform;
      var plat =
        typeof platformOrIndex === 'number'
          ? (ring.platforms || ring.rimPlatforms || [])[platformOrIndex]
          : platformOrIndex;
      if (!plat) return null;

      var rx = Number(ring.x) || 0;
      var ry = Number(ring.y) || 0;
      var ringRadius = Number(ring.radius !== undefined ? ring.radius : ring.r) || 58;
      var ringAngle =
        typeof ring.angle === 'number'
          ? ring.angle
          : typeof ring.rotation === 'number'
            ? ring.rotation
            : 0;

      var localAngle = Number(plat.angle) || 0;
      // Offset by -PI/2 so localAngle = 0 sits cleanly at the top 12 o'clock socket
      var worldAngle = localAngle + ringAngle - HALF_PI;
      var orbitRadius =
        typeof plat.orbitRadius === 'number'
          ? plat.orbitRadius
          : ringRadius + (typeof plat.radiusOffset === 'number' ? plat.radiusOffset : 10);

      var pw = Math.max(8, Number(plat.w !== undefined ? plat.w : plat.width) || 68);
      var ph = Math.max(8, Number(plat.h !== undefined ? plat.h : plat.height) || 16);
      var cx = rx + Math.cos(worldAngle) * orbitRadius;
      var cy = ry + Math.sin(worldAngle) * orbitRadius;
      var px = cx - pw * 0.5;
      var py = cy - ph * 0.5;

      var state = plat.state || 'solid';
      var isSolid = plat.fading ? state !== 'ghost' : plat.solid !== false && plat.active !== false;

      return {
        x: px,
        y: py,
        w: pw,
        h: ph,
        width: pw,
        height: ph,
        cx: cx,
        cy: cy,
        angle: worldAngle,
        solid: isSolid,
        active: isSolid,
        state: state,
        type: plat.type || 'solid',
        fading: Boolean(plat.fading),
        countdown: typeof plat.countdown === 'number' ? plat.countdown : 1,
        respawnProgress: typeof plat.respawnProgress === 'number' ? plat.respawnProgress : 0,
        platform: plat
      };
    }

    // One-arg mode: normalize a standalone or fading platform
    var p = ringOrPlatform;
    var x = Number(p.x) || 0;
    var y = Number(p.y) || 0;
    var w = Math.max(8, Number(p.w !== undefined ? p.w : p.width) || 120);
    var h = Math.max(8, Number(p.h !== undefined ? p.h : p.height) || 24);
    var st = p.state || (p.solid === false || p.active === false ? 'ghost' : p.warning ? 'warning' : 'solid');
    var solid = p.fading ? st !== 'ghost' : p.solid !== false && p.active !== false;

    return {
      x: x,
      y: y,
      w: w,
      h: h,
      width: w,
      height: h,
      cx: x + w * 0.5,
      cy: y + h * 0.5,
      angle: 0,
      solid: solid,
      active: solid,
      state: st,
      type: p.type || 'solid',
      fading: Boolean(p.fading),
      countdown: typeof p.countdown === 'number' ? p.countdown : 1,
      respawnProgress: typeof p.respawnProgress === 'number' ? p.respawnProgress : 0,
      platform: p
    };
  }

  /**
   * Advances or evaluates a fading marginalia ink ledge's solid / warning / ghost cycle.
   *
   * Cycle order:
   *   [0, solidDuration)                              -> 'solid'   (solid: true)
   *   [solidDuration, solidDuration+warningDuration)  -> 'warning' (solid: true, countdown 1 -> 0)
   *   [solid+warning, cycleDuration)                  -> 'ghost'   (solid: false, respawnProgress 0 -> 1)
   *
   * @param {Object} plat - Fading platform created by makeFading()
   * @param {number} [dtOrTime=0] - Delta seconds (or absolute time when isAbsolute is true)
   * @param {boolean} [isAbsolute=false] - Treat second argument as absolute clock time
   * @returns {Object} The updated platform
   */
  function updateFading(plat, dtOrTime, isAbsolute) {
    if (!plat) return plat;

    var solidDur = Math.max(0.1, Number(plat.solidDuration) || 2.6);
    var warnDur = Math.max(0.05, Number(plat.warningDuration) || 1.2);
    var fadedDur = Math.max(0.1, Number(plat.fadedDuration !== undefined ? plat.fadedDuration : plat.ghostDuration) || 1.8);
    var cycle = solidDur + warnDur + fadedDur;
    plat.cycleDuration = cycle;

    var phase = Number(plat.phase) || 0;
    if (isAbsolute) {
      plat.timer = Number(dtOrTime) || 0;
    } else {
      plat.timer = (Number(plat.timer) || 0) + (Number(dtOrTime) || 0);
    }

    var t = (((plat.timer + phase) % cycle) + cycle) % cycle;
    var activeDur = solidDur + warnDur;

    if (t < solidDur) {
      plat.state = 'solid';
      plat.solid = true;
      plat.active = true;
      plat.warning = false;
      plat.countdown = 1;
      plat.progress = 1 - t / activeDur;
      plat.respawnProgress = 0;
    } else if (t < activeDur) {
      var warnElapsed = t - solidDur;
      plat.state = 'warning';
      plat.solid = true;
      plat.active = true;
      plat.warning = true;
      plat.countdown = Math.max(0, Math.min(1, 1 - warnElapsed / warnDur));
      plat.progress = Math.max(0, Math.min(1, 1 - t / activeDur));
      plat.respawnProgress = 0;
    } else {
      var fadedElapsed = t - activeDur;
      plat.state = 'ghost';
      plat.solid = false;
      plat.active = false;
      plat.warning = false;
      plat.countdown = 0;
      plat.progress = 0;
      plat.respawnProgress = Math.max(0, Math.min(1, fadedElapsed / fadedDur));
    }

    return plat;
  }

  /**
   * Factory for a configurable cycling fading marginalia ink ledge.
   * Compatible with drawPlatform(ctx, plat, time) and getPlatformRect(plat).
   *
   * Supports either:
   *   makeFading({ x, y, w, h, solidDuration, warningDuration, fadedDuration, phase, ... })
   *   makeFading(x, y, w, h, { solidDuration, warningDuration, fadedDuration, phase, ... })
   *
   * @param {Object|number} configOrX
   * @param {number} [y]
   * @param {number} [w]
   * @param {number} [h]
   * @param {Object} [opts]
   * @returns {Object}
   */
  function makeFading(configOrX, y, w, h, opts) {
    var cfg;
    if (typeof configOrX === 'object' && configOrX !== null) {
      cfg = configOrX;
    } else {
      cfg = Object.assign({}, opts || {}, {
        x: configOrX,
        y: y,
        w: w,
        h: h
      });
    }

    var solidDuration = Math.max(0.1, Number(cfg.solidDuration !== undefined ? cfg.solidDuration : cfg.solidTime) || 2.6);
    var warningDuration = Math.max(0.05, Number(cfg.warningDuration !== undefined ? cfg.warningDuration : cfg.warnTime) || 1.2);
    var fadedDuration = Math.max(
      0.1,
      Number(
        cfg.fadedDuration !== undefined
          ? cfg.fadedDuration
          : cfg.ghostDuration !== undefined
            ? cfg.ghostDuration
            : cfg.fadedTime
      ) || 1.8
    );

    var width = Math.max(8, Number(cfg.w !== undefined ? cfg.w : cfg.width) || 110);
    var height = Math.max(8, Number(cfg.h !== undefined ? cfg.h : cfg.height) || 20);

    var plat = {
      id: cfg.id || null,
      x: Number(cfg.x) || 0,
      y: Number(cfg.y) || 0,
      w: width,
      h: height,
      width: width,
      height: height,
      type: cfg.type || 'marginalia',
      fading: true,
      solidDuration: solidDuration,
      warningDuration: warningDuration,
      fadedDuration: fadedDuration,
      ghostDuration: fadedDuration,
      cycleDuration: solidDuration + warningDuration + fadedDuration,
      phase: Number(cfg.phase !== undefined ? cfg.phase : cfg.offset) || 0,
      timer: 0,
      state: 'solid',
      solid: true,
      active: true,
      warning: false,
      countdown: 1,
      progress: 1,
      respawnProgress: 0,
      /**
       * Advance or set the ledge cycle.
       * @param {number} [dtOrTime=0]
       * @param {boolean} [isAbsolute=false]
       */
      update: function (dtOrTime, isAbsolute) {
        return updateFading(this, dtOrTime, isAbsolute);
      }
    };

    // Initialize derived state fields immediately
    updateFading(plat, 0, false);
    return plat;
  }

  /**
   * Creates an interactive concentric astrolabe puzzle ring with rotating rim platforms
   * and built-in bounding-box projection via getPlatformRect().
   *
   * Compatible with drawPuzzleRing(ctx, ring, time) in js/sprites.js.
   *
   * @param {Object} [config]
   * @param {string|number} [config.id]
   * @param {number} [config.x=640]
   * @param {number} [config.y=190]
   * @param {number} [config.radius=60]
   * @param {number} [config.angle=0] - Starting rotation in radians (0 = keystone at 12 o'clock)
   * @param {number} [config.targetAngle=0] - Target alignment angle in radians
   * @param {number} [config.alignTolerance=0.14] - Allowed alignment error in radians
   * @param {number} [config.speed=1.35] - Driven rotation speed multiplier
   * @param {number} [config.autoSpeed=0] - Optional ambient angular drift (rad/s)
   * @param {string|number|null} [config.coupledCapstan=null]
   * @param {boolean} [config.autoLock=true] - Snap/lock when keystone hits top socket
   * @param {string} [config.label='']
   * @param {Array<Object>} [config.platforms=[]] - Rim platform definitions ({ angle, w, h, radiusOffset, fading?, ... })
   * @returns {Object}
   */
  function createPuzzleRing(config) {
    var cfg = config || {};
    var radius = Math.max(28, Number(cfg.radius !== undefined ? cfg.radius : cfg.r) || 60);
    var startAngle =
      typeof cfg.angle === 'number'
        ? cfg.angle
        : typeof cfg.rotation === 'number'
          ? cfg.rotation
          : 0;

    var rawPlatforms = Array.isArray(cfg.platforms)
      ? cfg.platforms
      : Array.isArray(cfg.rimPlatforms)
        ? cfg.rimPlatforms
        : [];

    var platforms = rawPlatforms.map(function (p, idx) {
      var pw = Math.max(8, Number(p.w !== undefined ? p.w : p.width) || 68);
      var ph = Math.max(8, Number(p.h !== undefined ? p.h : p.height) || 16);
      var plat = p.fading
        ? makeFading(Object.assign({}, p, { w: pw, h: ph }))
        : {
            id: p.id !== undefined ? p.id : idx,
            w: pw,
            h: ph,
            width: pw,
            height: ph,
            type: p.type || 'solid',
            fading: false,
            solid: true,
            active: true,
            state: 'solid'
          };
      plat.angle = Number(p.angle) || (idx * TWO_PI) / Math.max(1, rawPlatforms.length);
      plat.radiusOffset = typeof p.radiusOffset === 'number' ? p.radiusOffset : 10;
      plat.orbitRadius =
        typeof p.orbitRadius === 'number' ? p.orbitRadius : radius + plat.radiusOffset;
      return plat;
    });

    var ring = {
      id: cfg.id !== undefined ? cfg.id : null,
      x: Number(cfg.x) || 640,
      y: Number(cfg.y) || 190,
      radius: radius,
      r: radius,
      angle: startAngle,
      rotation: startAngle,
      prevAngle: startAngle,
      targetAngle: Number(cfg.targetAngle) || 0,
      alignTolerance: Math.max(0.03, Number(cfg.alignTolerance) || 0.14),
      speed: typeof cfg.speed === 'number' ? cfg.speed : 1.35,
      autoSpeed: Number(cfg.autoSpeed) || 0,
      coupledCapstan: cfg.coupledCapstan !== undefined ? cfg.coupledCapstan : null,
      autoLock: cfg.autoLock !== undefined ? Boolean(cfg.autoLock) : true,
      aligned: Boolean(cfg.aligned),
      locked: Boolean(cfg.locked),
      solved: Boolean(cfg.solved),
      label: cfg.label || '',
      platforms: platforms,
      rimPlatforms: platforms,

      /**
       * Checks whether the keystone seal currently lines up with the target socket.
       * @returns {boolean}
       */
      isAligned: function () {
        return Math.abs(shortestAngleDiff(this.angle, this.targetAngle)) <= this.alignTolerance;
      },

      /**
       * Projects a single carried rim platform (by object or index) into world-space AABB.
       * @param {Object|number} platformOrIndex
       * @returns {Object|null}
       */
      getPlatformRect: function (platformOrIndex) {
        return getPlatformRect(this, platformOrIndex);
      },

      /**
       * Returns projected world-space AABBs for all carried rim platforms.
       * @returns {Array<Object>}
       */
      getPlatformRects: function () {
        var rects = [];
        for (var i = 0; i < this.platforms.length; i++) {
          var rect = getPlatformRect(this, this.platforms[i]);
          if (rect) rects.push(rect);
        }
        return rects;
      },

      /**
       * Writes live projected coordinates onto every rim platform so drawPuzzleRing()
       * and collision queries share exact positions.
       * @returns {Array<Object>}
       */
      syncPlatforms: function () {
        var rects = [];
        for (var i = 0; i < this.platforms.length; i++) {
          var plat = this.platforms[i];
          var prevX = typeof plat.x === 'number' ? plat.x : null;
          var prevY = typeof plat.y === 'number' ? plat.y : null;
          var rect = getPlatformRect(this, plat);
          if (rect) {
            plat.dx = prevX !== null ? rect.x - prevX : 0;
            plat.dy = prevY !== null ? rect.y - prevY : 0;
            plat.x = rect.x;
            plat.y = rect.y;
            plat.w = rect.w;
            plat.h = rect.h;
            plat.width = rect.w;
            plat.height = rect.h;
            rects.push(rect);
          }
        }
        return rects;
      },

      /**
       * Sets the ring angle deterministically (used by coupled capstan/barge sync).
       * Unlike rotate(), does not permanently lock when autoLock is false, allowing
       * the ring to unwind visibly when river current pushes an unsealed capstan back.
       * @param {number} rad - Target world angle in radians
       * @param {boolean} [lockWhenAligned] - Override autoLock behavior
       * @returns {boolean} True if this update just transitioned into aligned state
       */
      setAngle: function (rad, lockWhenAligned) {
        var nextAngle = Number(rad) || 0;
        this.prevAngle = this.angle;
        this.angle = nextAngle;
        this.rotation = nextAngle;
        this.deltaAngle = nextAngle - this.prevAngle;

        var wasAligned = this.aligned;
        this.aligned = this.isAligned();
        var shouldLock =
          lockWhenAligned !== undefined ? Boolean(lockWhenAligned) : this.autoLock;

        if (this.aligned && shouldLock) {
          this.locked = true;
          this.solved = true;
        } else if (!shouldLock) {
          this.locked = Boolean(this.aligned && this.forceLocked);
          this.solved = this.aligned;
        }

        this.syncPlatforms();
        return this.aligned && !wasAligned;
      },

      /**
       * Rotates the ring by delta radians (respecting lock state unless forced).
       * @param {number} deltaRad
       * @param {boolean} [force=false]
       * @returns {boolean} True if this rotation just aligned/locked the ring
       */
      rotate: function (deltaRad, force) {
        if (this.locked && !force) return false;
        this.prevAngle = this.angle;
        this.angle += Number(deltaRad) || 0;
        this.rotation = this.angle;

        var wasAligned = this.aligned;
        this.aligned = this.isAligned();
        var justAligned = this.aligned && !wasAligned;

        if (this.aligned && this.autoLock && !force) {
          this.angle = this.targetAngle;
          this.rotation = this.targetAngle;
          this.locked = true;
          this.solved = true;
        }

        this.syncPlatforms();
        return justAligned;
      },

      /**
       * Updates optional ambient rotation and any fading rim platforms.
       * @param {number} dt - Delta seconds
       */
      update: function (dt) {
        var delta = Number(dt) || 0;
        if (!this.locked && this.autoSpeed !== 0) {
          this.rotate(this.autoSpeed * delta, false);
        }
        for (var i = 0; i < this.platforms.length; i++) {
          if (this.platforms[i] && typeof this.platforms[i].update === 'function') {
            this.platforms[i].update(delta, false);
          }
        }
        this.syncPlatforms();
      }
    };

    // Perform initial projection so rim platforms have valid x/y/w/h right away
    ring.aligned = ring.isAligned();
    ring.syncPlatforms();

    return ring;
  }

  /**
   * Computes normalized haul progress [0..1] for a barge moving from startX toward targetX.
   * @param {Object} barge
   * @returns {number}
   */
  function getBargeProgress(barge) {
    if (!barge) return 0;
    var startX = typeof barge.startX === 'number' ? barge.startX : barge.x;
    var targetX = typeof barge.targetX === 'number' ? barge.targetX : startX;
    var span = targetX - startX;
    if (Math.abs(span) < 0.001) return barge.docked ? 1 : 0;
    var raw = (barge.x - startX) / span;
    var clamped = Math.max(0, Math.min(1, raw));
    barge.progress = clamped;
    return clamped;
  }

  /**
   * Recomputes every coupled puzzle ring's exact rotational angle from live
   * barge/capstan progress (deterministic momentum summing, including unwind
   * whenever river current pushes an unsealed capstan back).
   *
   * Also refreshes level.couplings visual states (active, direction, tension)
   * for drawGearCoupling().
   *
   * @param {Object} level
   * @returns {Object} The updated level
   */
  function syncCouplings(level) {
    if (!level) return level;

    var bargesById = {};
    var capstansById = {};
    var ringsById = {};
    var i;

    var barges = Array.isArray(level.barges) ? level.barges : [];
    for (i = 0; i < barges.length; i++) {
      var b = barges[i];
      getBargeProgress(b);
      if (b.id !== undefined && b.id !== null) bargesById[b.id] = b;
    }

    var capstans = Array.isArray(level.capstans) ? level.capstans : [];
    for (i = 0; i < capstans.length; i++) {
      var c = capstans[i];
      if (c.id !== undefined && c.id !== null) capstansById[c.id] = c;
    }

    var rings = Array.isArray(level.rings) ? level.rings : [];
    for (i = 0; i < rings.length; i++) {
      var r = rings[i];
      if (r.id !== undefined && r.id !== null) ringsById[r.id] = r;
    }

    // First pass: direct rings driven by one or more barges/capstans
    for (i = 0; i < rings.length; i++) {
      var ring = rings[i];
      if (ring.differential) continue;
      if (!Array.isArray(ring.sources) || ring.sources.length === 0) continue;

      var weightedSum = 0;
      var totalWeight = 0;
      for (var s = 0; s < ring.sources.length; s++) {
        var src = ring.sources[s];
        var w = typeof src.weight === 'number' ? src.weight : 1;
        var p = 0;
        if (src.bargeId !== undefined && bargesById[src.bargeId]) {
          p = bargesById[src.bargeId].progress || 0;
        } else if (src.capstanId !== undefined && capstansById[src.capstanId]) {
          p = Math.max(0, Math.min(1, Number(capstansById[src.capstanId].progress) || 0));
        }
        weightedSum += p * w;
        totalWeight += w;
      }

      var norm = totalWeight > 0 ? weightedSum / totalWeight : 0;
      var startOff = typeof ring.startOffset === 'number' ? ring.startOffset : Math.PI;
      var targetAng = Number(ring.targetAngle) || 0;
      // At norm=0 ring sits at targetAngle + startOffset; at norm=1 ring snaps to targetAngle (0 = zenith)
      var nextAngle = targetAng + (1 - norm) * startOff;
      var allDocked = norm >= 0.995;

      ring.momentumProgress = norm;
      ring.setAngle(nextAngle, allDocked);
      if (allDocked) {
        ring.aligned = true;
        ring.locked = true;
        ring.solved = true;
      } else {
        ring.locked = false;
        ring.solved = false;
      }
    }

    // Second pass: differential rings (e.g. R2 summing momentum across R1/R3 or all three barges)
    for (i = 0; i < rings.length; i++) {
      var dRing = rings[i];
      if (!dRing.differential || !Array.isArray(dRing.sources) || dRing.sources.length === 0) {
        continue;
      }

      var dWeighted = 0;
      var dTotal = 0;
      var dDelta = 0;
      for (var ds = 0; ds < dRing.sources.length; ds++) {
        var dSrc = dRing.sources[ds];
        var dw = typeof dSrc.weight === 'number' ? dSrc.weight : 1;
        var dp = 0;
        if (dSrc.ringId !== undefined && ringsById[dSrc.ringId]) {
          dp = ringsById[dSrc.ringId].momentumProgress || 0;
          dDelta += (ringsById[dSrc.ringId].deltaAngle || 0) * dw;
        } else if (dSrc.bargeId !== undefined && bargesById[dSrc.bargeId]) {
          dp = bargesById[dSrc.bargeId].progress || 0;
        } else if (dSrc.capstanId !== undefined && capstansById[dSrc.capstanId]) {
          dp = Math.max(0, Math.min(1, Number(capstansById[dSrc.capstanId].progress) || 0));
        }
        dWeighted += dp * dw;
        dTotal += dw;
      }

      var dNorm = dTotal > 0 ? dWeighted / dTotal : 0;
      var dStartOff = typeof dRing.startOffset === 'number' ? dRing.startOffset : Math.PI * 1.5;
      var dTargetAng = Number(dRing.targetAngle) || 0;
      var dAngle = dTargetAng + (1 - dNorm) * dStartOff;
      var dDocked = dNorm >= 0.995;

      dRing.momentumProgress = dNorm;
      dRing.summedDelta = dDelta;
      dRing.setAngle(dAngle, dDocked);
      if (dDocked) {
        dRing.aligned = true;
        dRing.locked = true;
        dRing.solved = true;
      } else {
        dRing.locked = false;
        dRing.solved = false;
      }
    }

    // Update visual coupling descriptors for drawGearCoupling()
    var couplings = Array.isArray(level.couplings) ? level.couplings : [];
    for (i = 0; i < couplings.length; i++) {
      var cp = couplings[i];
      var srcRing = cp.fromRingId !== undefined ? ringsById[cp.fromRingId] : null;
      var dstRing = cp.toRingId !== undefined ? ringsById[cp.toRingId] : null;
      var srcBarge = cp.bargeId !== undefined ? bargesById[cp.bargeId] : null;
      var srcCap = cp.capstanId !== undefined ? capstansById[cp.capstanId] : null;

      var unwinding = false;
      var energizing = false;
      if (srcCap && (srcCap.turning || srcCap.cranking)) energizing = true;
      if (srcCap && srcCap.unwinding) unwinding = true;
      if (srcBarge && srcBarge.vx !== undefined) {
        var haulDir = (srcBarge.targetX - srcBarge.startX) >= 0 ? 1 : -1;
        if (srcBarge.vx * haulDir < -1.5) unwinding = true;
        else if (srcBarge.vx * haulDir > 1.5) energizing = true;
      }
      if (srcRing && Math.abs(srcRing.deltaAngle || 0) > 0.0005) {
        if ((srcRing.momentumProgress || 0) < 0.99 && (srcRing.deltaAngle * (srcRing.startOffset > 0 ? 1 : -1)) > 0) {
          unwinding = true;
        } else {
          energizing = true;
        }
      }

      cp.active = energizing || unwinding || Boolean((dstRing && dstRing.aligned) || (srcBarge && srcBarge.docked));
      cp.direction = unwinding ? -1 : 1;
      cp.tension = unwinding ? 0.92 : energizing ? 0.65 : 0.18;
    }

    return level;
  }

  /**
   * Resolves a level metadata entry from an index, id, or meta object.
   * @param {number|Object} [metaOrIndex=0]
   * @returns {Object}
   */
  function resolveMeta(metaOrIndex) {
    if (typeof metaOrIndex === 'object' && metaOrIndex !== null) {
      return metaOrIndex;
    }
    var idx = Math.max(0, Math.min(LEVEL_META.length - 1, Math.floor(Number(metaOrIndex) || 0)));
    return LEVEL_META[idx];
  }

  /**
   * Builds a standard single-screen (1280×720) two-capstan folio level.
   * Supports 1–2 barges, 0–2 overhead coupled brass puzzle rings with carried
   * rim platforms, optional fading marginalia ink ledges, and ink hazards.
   *
   * Coupled rings rotate deterministically from linked capstan/barge progress:
   * turning pulls rings into zenith alignment (0 rad); current pushing back an
   * unsealed capstan unwinds the coupled ring(s) visibly.
   *
   * @param {number|Object} [metaOrIndex=0]
   * @param {Object} [options]
   * @returns {Object} Complete level definition ready for game.js & sprites.js
   */
  function buildStandardTwoCapstan(metaOrIndex, options) {
    var meta = resolveMeta(metaOrIndex);
    var opts = options || {};
    var idx = typeof meta.index === 'number' ? meta.index : 0;
    var twoBarges = Boolean(opts.twoBarges || meta.bargeCount >= 2);
    var ringCount =
      typeof opts.ringCount === 'number' ? opts.ringCount : Math.min(2, meta.ringCount || 0);

    var canals = [
      {
        id: 'canal-main',
        x: 240,
        y: 556,
        w: 800,
        h: 112,
        current: meta.currentStrength || 26,
        flow: 1,
        dir: 1,
        surgeInterval: meta.surgeInterval || 0,
        surgeStrength: meta.surgeStrength || 0,
        surge: 0
      }
    ];

    var barges = [
      {
        id: 'B1',
        x: 780,
        y: 526,
        w: 174,
        h: 52,
        startX: 780,
        targetX: 292,
        haulDir: -1,
        vx: 0,
        progress: 0,
        docked: false,
        bowSide: 'left',
        capstanIds: twoBarges ? ['C1'] : ['C1', 'C2'],
        canalId: 'canal-main'
      }
    ];

    var moorings = [
      {
        id: 'M1',
        bargeId: 'B1',
        x: 288,
        y: 520,
        w: 72,
        tolerance: 34,
        docked: false
      }
    ];

    if (twoBarges) {
      // Secondary elevated upper aqueduct lane for dual-barge folios
      canals.push({
        id: 'canal-upper',
        x: 420,
        y: 356,
        w: 440,
        h: 64,
        current: Math.round((meta.currentStrength || 36) * 0.85),
        flow: -1,
        dir: -1,
        surgeInterval: meta.surgeInterval || 0,
        surgeStrength: Math.round((meta.surgeStrength || 20) * 0.85),
        surge: 0
      });
      barges.push({
        id: 'B2',
        x: 462,
        y: 326,
        w: 146,
        h: 44,
        startX: 462,
        targetX: 684,
        haulDir: 1,
        vx: 0,
        progress: 0,
        docked: false,
        bowSide: 'right',
        capstanIds: ['C2'],
        canalId: 'canal-upper'
      });
      moorings.push({
        id: 'M2',
        bargeId: 'B2',
        x: 822,
        y: 344,
        w: 66,
        tolerance: 34,
        docked: false
      });
    }

    var capstans = [
      {
        id: 'C1',
        x: 152,
        y: 466,
        baseY: 520,
        radius: 34,
        angle: 0,
        progress: 0,
        turning: false,
        unwinding: false,
        locked: false,
        sealed: false,
        sealLocked: false,
        tension: 0.25,
        bargeId: 'B1',
        barge: barges[0],
        haulRate: 0.24,
        promptText: 'Crank B1'
      },
      {
        id: 'C2',
        x: 1128,
        y: 466,
        baseY: 520,
        radius: 34,
        angle: 0,
        progress: 0,
        turning: false,
        unwinding: false,
        locked: false,
        sealed: false,
        sealLocked: false,
        tension: 0.25,
        bargeId: twoBarges ? 'B2' : 'B1',
        barge: twoBarges ? barges[1] : barges[0],
        haulRate: 0.22,
        promptText: twoBarges ? 'Crank B2' : 'Assist Winch'
      }
    ];

    // Base solid masonry quays + stepped upper access ledges
    var platforms = [
      { id: 'quay-left', x: 52, y: 520, w: 192, h: 148, type: 'solid' },
      { id: 'quay-right', x: 1036, y: 520, w: 192, h: 148, type: 'solid' },
      { id: 'step-left', x: 184, y: 424, w: 148, h: 24, type: 'solid' },
      { id: 'step-right', x: 948, y: 424, w: 148, h: 24, type: 'solid' }
    ];

    // Middle bridge platforms (swap to cycling fading marginalia ledges on Folios III+)
    if (meta.hasFadingLedges) {
      var solidDur = Math.max(1.8, 3.0 - idx * 0.12);
      var warnDur = Math.max(0.85, 1.3 - idx * 0.04);
      var fadedDur = Math.min(2.2, 1.5 + idx * 0.08);
      platforms.push(
        makeFading({
          id: 'fade-mid-l',
          x: 378,
          y: 432,
          w: 132,
          h: 22,
          solidDuration: solidDur,
          warningDuration: warnDur,
          fadedDuration: fadedDur,
          phase: 0
        }),
        makeFading({
          id: 'fade-mid-c',
          x: 574,
          y: 386,
          w: 132,
          h: 22,
          solidDuration: solidDur,
          warningDuration: warnDur,
          fadedDuration: fadedDur,
          phase: 1.6
        }),
        makeFading({
          id: 'fade-mid-r',
          x: 770,
          y: 432,
          w: 132,
          h: 22,
          solidDuration: solidDur,
          warningDuration: warnDur,
          fadedDuration: fadedDur,
          phase: 3.1
        })
      );
    } else {
      platforms.push(
        { id: 'mid-l', x: 384, y: 438, w: 146, h: 24, type: 'solid' },
        { id: 'mid-c', x: 568, y: 394, w: 144, h: 24, type: 'solid' },
        { id: 'mid-r', x: 750, y: 438, w: 146, h: 24, type: 'solid' }
      );
    }

    // Coupled overhead astrolabe puzzle rings
    var rings = [];
    var couplings = [];

    if (ringCount === 1) {
      var r1 = createPuzzleRing({
        id: 'R1',
        x: 640,
        y: 196,
        radius: 62,
        angle: -Math.PI,
        targetAngle: 0,
        alignTolerance: 0.14,
        autoLock: false,
        label: 'Ring I · B1',
        platforms: [
          { id: 'r1-p1', angle: 0, w: 74, h: 16, radiusOffset: 14 },
          { id: 'r1-p2', angle: Math.PI, w: 74, h: 16, radiusOffset: 14 }
        ]
      });
      r1.startOffset = -Math.PI;
      r1.sources = [{ bargeId: 'B1', capstanId: 'C1', weight: 1 }];
      rings.push(r1);

      couplings.push(
        {
          id: 'cp-c1-r1',
          from: { x: capstans[0].x, y: capstans[0].y },
          to: { x: r1.x - r1.radius, y: r1.y + 8 },
          capstanId: 'C1',
          bargeId: 'B1',
          toRingId: 'R1',
          label: 'C1 → R1'
        },
        {
          id: 'cp-c2-r1',
          from: { x: capstans[1].x, y: capstans[1].y },
          to: { x: r1.x + r1.radius, y: r1.y + 8 },
          capstanId: 'C2',
          bargeId: twoBarges ? 'B2' : 'B1',
          toRingId: 'R1',
          label: 'C2 → R1'
        }
      );
    } else if (ringCount >= 2) {
      var ra = createPuzzleRing({
        id: 'R1',
        x: 430,
        y: 192,
        radius: 56,
        angle: -Math.PI,
        targetAngle: 0,
        alignTolerance: 0.14,
        autoLock: false,
        label: 'Ring I · C1',
        platforms: [
          { id: 'r1-p1', angle: 0, w: 68, h: 16, radiusOffset: 14 }
        ]
      });
      ra.startOffset = -Math.PI;
      ra.sources = [{ bargeId: 'B1', capstanId: 'C1', weight: 1 }];

      var rb = createPuzzleRing({
        id: 'R2',
        x: 850,
        y: 192,
        radius: 56,
        angle: Math.PI,
        targetAngle: 0,
        alignTolerance: 0.14,
        autoLock: false,
        differential: !twoBarges,
        label: twoBarges ? 'Ring II · C2' : 'Ring II · Σ',
        platforms: [
          { id: 'r2-p1', angle: 0, w: 68, h: 16, radiusOffset: 14 }
        ]
      });
      rb.startOffset = Math.PI;
      rb.sources = twoBarges
        ? [{ bargeId: 'B2', capstanId: 'C2', weight: 1 }]
        : [
            { ringId: 'R1', weight: 0.5 },
            { capstanId: 'C2', weight: 0.5 }
          ];

      rings.push(ra, rb);

      couplings.push(
        {
          id: 'cp-c1-r1',
          from: { x: capstans[0].x, y: capstans[0].y },
          to: { x: ra.x - ra.radius, y: ra.y + 8 },
          capstanId: 'C1',
          bargeId: 'B1',
          toRingId: 'R1',
          label: 'C1 → R1'
        },
        {
          id: 'cp-c2-r2',
          from: { x: capstans[1].x, y: capstans[1].y },
          to: { x: rb.x + rb.radius, y: rb.y + 8 },
          capstanId: 'C2',
          bargeId: twoBarges ? 'B2' : 'B1',
          toRingId: 'R2',
          label: 'C2 → R2'
        },
        {
          id: 'cp-r1-r2',
          from: { x: ra.x + ra.radius, y: ra.y },
          to: { x: rb.x - rb.radius, y: rb.y },
          fromRingId: 'R1',
          toRingId: 'R2',
          label: '1:1'
        }
      );
    }

    // Progressive patrolling ink serpents & pulsing ink wisps
    var hazards = [];
    var hCount = typeof opts.hazardCount === 'number' ? opts.hazardCount : meta.hazardCount || 0;
    if (hCount >= 1) {
      hazards.push({
        id: 'H1',
        type: 'serpent',
        x: 610,
        y: 368,
        w: 64,
        h: 24,
        minX: 548,
        maxX: 716,
        vx: 58 + idx * 5,
        dir: 1,
        phase: 0
      });
    }
    if (hCount >= 2) {
      hazards.push({
        id: 'H2',
        type: 'wisp',
        x: 342,
        y: 320,
        r: 17,
        baseX: 342,
        baseY: 320,
        ampX: 0,
        ampY: 54,
        speed: 1.5,
        phase: 1.1
      });
    }
    if (hCount >= 3) {
      hazards.push({
        id: 'H3',
        type: 'wisp',
        x: 938,
        y: 320,
        r: 17,
        baseX: 938,
        baseY: 320,
        ampX: 0,
        ampY: 54,
        speed: 1.65,
        phase: 2.7
      });
    }

    var level = {
      width: 1280,
      height: 720,
      meta: meta,
      layout: 'standard-two-capstan',
      spawn: { x: 98, y: 468 },
      platforms: platforms,
      canals: canals,
      barges: barges,
      moorings: moorings,
      capstans: capstans,
      rings: rings,
      couplings: couplings,
      hazards: hazards,
      syncCouplings: function () {
        return syncCouplings(this);
      },
      getAllPlatformRects: function () {
        var list = [];
        for (var p = 0; p < this.platforms.length; p++) {
          list.push(getPlatformRect(this.platforms[p]));
        }
        for (var rg = 0; rg < this.rings.length; rg++) {
          var ringRects = this.rings[rg].getPlatformRects();
          for (var rr = 0; rr < ringRects.length; rr++) {
            list.push(ringRects[rr]);
          }
        }
        return list;
      }
    };

    syncCouplings(level);
    return level;
  }

  /**
   * Builds a grand three-tier aqueduct finale folio (1280×720) with:
   * - Three coupled capstans (C1, C2, C3) and three gilded barges (B1, B2, B3)
   * - Three top astrolabe puzzle rings (R1, R2, R3) with carried rim platforms
   *   where central differential ring R2 deterministically sums rotational
   *   momentum across R1, B2, and R3 (all three barges!) so every ring aligns
   *   at 12 o'clock exactly when all barges dock, and unwinds visibly whenever
   *   current pushes any unsealed capstan back.
   *
   * @param {number|Object} [metaOrIndex=9]
   * @param {Object} [options]
   * @returns {Object} Complete level definition ready for game.js & sprites.js
   */
  function buildTripleAqueduct(metaOrIndex, options) {
    var meta = resolveMeta(metaOrIndex !== undefined ? metaOrIndex : 9);
    var opts = options || {};
    var idx = typeof meta.index === 'number' ? meta.index : 9;
    var baseCurrent = meta.currentStrength || 52;

    /* Three aqueduct river channels */
    var canals = [
      {
        id: 'canal-west',
        x: 164,
        y: 572,
        w: 444,
        h: 98,
        current: baseCurrent,
        flow: 1,
        dir: 1,
        surgeInterval: meta.surgeInterval || 4.8,
        surgeStrength: meta.surgeStrength || 36,
        surge: 0
      },
      {
        id: 'canal-center',
        x: 416,
        y: 368,
        w: 448,
        h: 66,
        current: Math.round(baseCurrent * 0.92),
        flow: 1,
        dir: 1,
        surgeInterval: (meta.surgeInterval || 4.8) * 1.12,
        surgeStrength: Math.round((meta.surgeStrength || 36) * 0.9),
        surge: 0
      },
      {
        id: 'canal-east',
        x: 672,
        y: 572,
        w: 444,
        h: 98,
        current: baseCurrent,
        flow: -1,
        dir: -1,
        surgeInterval: (meta.surgeInterval || 4.8) * 0.95,
        surgeStrength: meta.surgeStrength || 36,
        surge: 0
      }
    ];

    /* Three gilded cargo barges */
    var barges = [
      {
        id: 'B1',
        x: 412,
        y: 542,
        w: 154,
        h: 48,
        startX: 412,
        targetX: 204,
        haulDir: -1,
        vx: 0,
        progress: 0,
        docked: false,
        bowSide: 'left',
        capstanIds: ['C1'],
        canalId: 'canal-west'
      },
      {
        id: 'B2',
        x: 668,
        y: 338,
        w: 148,
        h: 44,
        startX: 668,
        targetX: 454,
        haulDir: -1,
        vx: 0,
        progress: 0,
        docked: false,
        bowSide: 'left',
        capstanIds: ['C2'],
        canalId: 'canal-center'
      },
      {
        id: 'B3',
        x: 716,
        y: 542,
        w: 154,
        h: 48,
        startX: 716,
        targetX: 924,
        haulDir: 1,
        vx: 0,
        progress: 0,
        docked: false,
        bowSide: 'right',
        capstanIds: ['C3'],
        canalId: 'canal-east'
      }
    ];

    /* Three mooring target pier posts */
    var moorings = [
      { id: 'M1', bargeId: 'B1', x: 192, y: 534, w: 66, tolerance: 32, docked: false },
      { id: 'M2', bargeId: 'B2', x: 444, y: 344, w: 64, tolerance: 32, docked: false },
      { id: 'M3', bargeId: 'B3', x: 1088, y: 534, w: 66, tolerance: 32, docked: false }
    ];

    /* Three crimson-sealed capstans (Left Quay, Central Upper Deck, Right Quay) */
    var capstans = [
      {
        id: 'C1',
        x: 104,
        y: 480,
        baseY: 534,
        radius: 32,
        angle: 0,
        progress: 0,
        turning: false,
        unwinding: false,
        locked: false,
        sealed: false,
        sealLocked: false,
        tension: 0.25,
        bargeId: 'B1',
        barge: barges[0],
        haulRate: 0.25,
        promptText: 'Crank I'
      },
      {
        id: 'C2',
        x: 364,
        y: 290,
        baseY: 344,
        radius: 30,
        angle: 0,
        progress: 0,
        turning: false,
        unwinding: false,
        locked: false,
        sealed: false,
        sealLocked: false,
        tension: 0.25,
        bargeId: 'B2',
        barge: barges[1],
        haulRate: 0.25,
        promptText: 'Crank II'
      },
      {
        id: 'C3',
        x: 1176,
        y: 480,
        baseY: 534,
        radius: 32,
        angle: 0,
        progress: 0,
        turning: false,
        unwinding: false,
        locked: false,
        sealed: false,
        sealLocked: false,
        tension: 0.25,
        bargeId: 'B3',
        barge: barges[2],
        haulRate: 0.25,
        promptText: 'Crank III'
      }
    ];

    /* Solid quays + fading marginalia aqueduct bridges */
    var solidDur = Math.max(1.7, 2.5 - (idx - 8) * 0.2);
    var warnDur = Math.max(0.8, 1.1 - (idx - 8) * 0.08);
    var fadedDur = 1.65;

    var platforms = [
      // Ground quays & central pier dividing lower west/east canals
      { id: 'quay-west', x: 40, y: 534, w: 128, h: 136, type: 'solid' },
      { id: 'pier-center', x: 604, y: 534, w: 72, h: 136, type: 'solid' },
      { id: 'quay-east', x: 1112, y: 534, w: 128, h: 136, type: 'solid' },

      // Central upper aqueduct capstan deck
      { id: 'deck-c2', x: 306, y: 344, w: 124, h: 24, type: 'solid' },
      { id: 'deck-east-step', x: 858, y: 344, w: 116, h: 24, type: 'solid' },

      // Stepped solid flanks
      { id: 'step-west', x: 162, y: 426, w: 112, h: 22, type: 'solid' },
      { id: 'step-east', x: 1006, y: 426, w: 112, h: 22, type: 'solid' },

      // Cycling fading marginalia ink bridges connecting the tiers
      makeFading({
        id: 'fade-west-bridge',
        x: 342,
        y: 454,
        w: 114,
        h: 20,
        solidDuration: solidDur,
        warningDuration: warnDur,
        fadedDuration: fadedDur,
        phase: 0
      }),
      makeFading({
        id: 'fade-center-low',
        x: 583,
        y: 468,
        w: 114,
        h: 20,
        solidDuration: solidDur,
        warningDuration: warnDur,
        fadedDuration: fadedDur,
        phase: 1.4
      }),
      makeFading({
        id: 'fade-east-bridge',
        x: 824,
        y: 454,
        w: 114,
        h: 20,
        solidDuration: solidDur,
        warningDuration: warnDur,
        fadedDuration: fadedDur,
        phase: 2.8
      })
    ];

    /* Three concentric overhead astrolabe puzzle rings:
       R1 <- B1/C1
       R2 <- differential sum across R1, B2/C2, and R3 (all three barges!)
       R3 <- B3/C3 */
    var r1 = createPuzzleRing({
      id: 'R1',
      x: 330,
      y: 170,
      radius: 54,
      angle: -Math.PI,
      targetAngle: 0,
      alignTolerance: 0.14,
      autoLock: false,
      label: 'R1 · B1',
      platforms: [
        { id: 'r1-p1', angle: 0, w: 66, h: 16, radiusOffset: 13 }
      ]
    });
    r1.startOffset = -Math.PI;
    r1.sources = [{ bargeId: 'B1', capstanId: 'C1', weight: 1 }];

    var r3 = createPuzzleRing({
      id: 'R3',
      x: 950,
      y: 170,
      radius: 54,
      angle: Math.PI,
      targetAngle: 0,
      alignTolerance: 0.14,
      autoLock: false,
      label: 'R3 · B3',
      platforms: [
        { id: 'r3-p1', angle: 0, w: 66, h: 16, radiusOffset: 13 }
      ]
    });
    r3.startOffset = Math.PI;
    r3.sources = [{ bargeId: 'B3', capstanId: 'C3', weight: 1 }];

    var r2 = createPuzzleRing({
      id: 'R2',
      x: 640,
      y: 158,
      radius: 66,
      angle: Math.PI * 1.5,
      targetAngle: 0,
      alignTolerance: 0.14,
      autoLock: false,
      differential: true,
      label: 'R2 · Σ(R1·B2·R3)',
      platforms: [
        { id: 'r2-p1', angle: 0, w: 72, h: 16, radiusOffset: 14 },
        { id: 'r2-p2', angle: Math.PI, w: 72, h: 16, radiusOffset: 14 }
      ]
    });
    r2.startOffset = Math.PI * 1.5;
    r2.sources = [
      { ringId: 'R1', weight: 0.34 },
      { bargeId: 'B2', capstanId: 'C2', weight: 0.32 },
      { ringId: 'R3', weight: 0.34 }
    ];

    var rings = [r1, r2, r3];

    /* Dashed animated momentum couplings linking capstans, outer rings, and differential R2 */
    var couplings = [
      {
        id: 'cp-c1-r1',
        from: { x: capstans[0].x, y: capstans[0].y },
        to: { x: r1.x - r1.radius, y: r1.y + 8 },
        capstanId: 'C1',
        bargeId: 'B1',
        toRingId: 'R1',
        label: 'C1 → R1'
      },
      {
        id: 'cp-c3-r3',
        from: { x: capstans[2].x, y: capstans[2].y },
        to: { x: r3.x + r3.radius, y: r3.y + 8 },
        capstanId: 'C3',
        bargeId: 'B3',
        toRingId: 'R3',
        label: 'C3 → R3'
      },
      {
        id: 'cp-r1-r2',
        from: { x: r1.x + r1.radius, y: r1.y },
        to: { x: r2.x - r2.radius, y: r2.y },
        fromRingId: 'R1',
        toRingId: 'R2',
        label: 'Σ 34%'
      },
      {
        id: 'cp-c2-r2',
        from: { x: capstans[1].x, y: capstans[1].y },
        to: { x: r2.x - 16, y: r2.y + r2.radius },
        capstanId: 'C2',
        bargeId: 'B2',
        toRingId: 'R2',
        label: 'Σ 32%'
      },
      {
        id: 'cp-r3-r2',
        from: { x: r3.x - r3.radius, y: r3.y },
        to: { x: r2.x + r2.radius, y: r2.y },
        fromRingId: 'R3',
        toRingId: 'R2',
        label: 'Σ 34%'
      }
    ];

    /* Patrolling ink serpents & pulsing wisps */
    var hazards = [
      {
        id: 'H1',
        type: 'serpent',
        x: 520,
        y: 344,
        w: 64,
        h: 24,
        minX: 468,
        maxX: 790,
        vx: 68,
        dir: 1,
        phase: 0
      },
      {
        id: 'H2',
        type: 'wisp',
        x: 240,
        y: 332,
        r: 17,
        baseX: 240,
        baseY: 332,
        ampX: 0,
        ampY: 56,
        speed: 1.7,
        phase: 0.8
      },
      {
        id: 'H3',
        type: 'wisp',
        x: 1040,
        y: 332,
        r: 17,
        baseX: 1040,
        baseY: 332,
        ampX: 0,
        ampY: 56,
        speed: 1.85,
        phase: 2.3
      }
    ];

    var hCount = typeof opts.hazardCount === 'number' ? opts.hazardCount : meta.hazardCount || 3;
    if (hCount >= 4) {
      hazards.push({
        id: 'H4',
        type: 'wisp',
        x: 640,
        y: 268,
        r: 16,
        baseX: 640,
        baseY: 268,
        ampX: 82,
        ampY: 0,
        speed: 1.45,
        phase: 1.9
      });
    }

    var level = {
      width: 1280,
      height: 720,
      meta: meta,
      layout: 'triple-aqueduct',
      spawn: { x: 76, y: 482 },
      platforms: platforms,
      canals: canals,
      barges: barges,
      moorings: moorings,
      capstans: capstans,
      rings: rings,
      couplings: couplings,
      hazards: hazards,
      syncCouplings: function () {
        return syncCouplings(this);
      },
      getAllPlatformRects: function () {
        var list = [];
        for (var p = 0; p < this.platforms.length; p++) {
          list.push(getPlatformRect(this.platforms[p]));
        }
        for (var rg = 0; rg < this.rings.length; rg++) {
          var ringRects = this.rings[rg].getPlatformRects();
          for (var rr = 0; rr < ringRects.length; rr++) {
            list.push(ringRects[rr]);
          }
        }
        return list;
      }
    };

    syncCouplings(level);
    return level;
  }

  /**
   * Builds any folio level (0..9) explicitly defining Folios I through V
   * and routing Folios VI–X to the matching multi-capstan / triple-aqueduct builders.
   *
   *   0 — Folio I:   Apprentice's Wharf (single-capstan tutorial, 24s dormant ink grace)
   *   1 — Folio II:  Twin Moorings (dual barges + first fading ink ledge)
   *   2 — Folio III: Dual Gear Train (coupled 2-ring brass train)
   *   3 — Folio IV:  Serpents in Margin (patrolling ink serpents + margin wisp)
   *   4 — Folio V:   Astrolabe Triad (3 coupled rings + staggered fading ledges)
   *
   * @param {number} index - 0..9
   * @param {Object} [options]
   * @returns {Object}
   */
  function buildLevel(index, options) {
    var meta = resolveMeta(index);
    var opts = options || {};
    var level;

    switch (meta.index) {
      case 0: {
        /* Folio I — Apprentice's Wharf: single-capstan tutorial with 24s dormant ink grace */
        var f1Canal = {
          id: 'canal-main',
          x: 268,
          y: 552,
          w: 840,
          h: 118,
          current: 16,
          flow: 1,
          dir: 1,
          surgeInterval: 0,
          surgeStrength: 0,
          surge: 0
        };
        var f1Barge = {
          id: 'B1',
          x: 848,
          y: 522,
          w: 176,
          h: 52,
          startX: 848,
          targetX: 318,
          haulDir: -1,
          vx: 0,
          progress: 0,
          docked: false,
          bowSide: 'left',
          capstanIds: ['C1'],
          canalId: 'canal-main'
        };
        var f1Capstan = {
          id: 'C1',
          x: 168,
          y: 462,
          baseY: 516,
          radius: 36,
          angle: 0,
          progress: 0,
          turning: false,
          unwinding: false,
          locked: false,
          sealed: false,
          sealLocked: false,
          tension: 0.2,
          bargeId: 'B1',
          barge: f1Barge,
          haulRate: 0.28,
          promptText: 'Hold E / Click'
        };

        level = {
          width: 1280,
          height: 720,
          meta: meta,
          layout: 'apprentice-wharf',
          inkGrace: 24,
          dormantInkGrace: 24,
          spawn: { x: 96, y: 464 },
          platforms: [
            { id: 'wharf-west', x: 52, y: 516, w: 224, h: 154, type: 'solid' },
            { id: 'wharf-east', x: 1100, y: 516, w: 128, h: 154, type: 'solid' },
            { id: 'step-low', x: 356, y: 440, w: 156, h: 24, type: 'solid' },
            { id: 'step-mid', x: 582, y: 392, w: 168, h: 24, type: 'solid' },
            { id: 'step-high', x: 822, y: 440, w: 162, h: 24, type: 'solid' }
          ],
          canals: [f1Canal],
          barges: [f1Barge],
          moorings: [
            {
              id: 'M1',
              bargeId: 'B1',
              x: 312,
              y: 516,
              w: 76,
              tolerance: 36,
              docked: false
            }
          ],
          capstans: [f1Capstan],
          rings: [],
          couplings: [],
          hazards: [],
          syncCouplings: function () {
            return syncCouplings(this);
          },
          getAllPlatformRects: function () {
            var list = [];
            for (var p = 0; p < this.platforms.length; p++) {
              list.push(getPlatformRect(this.platforms[p]));
            }
            return list;
          }
        };
        syncCouplings(level);
        return level;
      }

      case 1: {
        /* Folio II — Twin Moorings + first fading marginalia ink ledge */
        level = buildStandardTwoCapstan(
          Object.assign({}, meta, { hasFadingLedges: false }),
          Object.assign({}, opts, { twoBarges: true, ringCount: 0, hazardCount: 0 })
        );
        level.inkGrace = 10;
        level.dormantInkGrace = 10;
        // Replace only the central bridge span with the player's first fading ink ledge
        for (var p2 = 0; p2 < level.platforms.length; p2++) {
          if (level.platforms[p2].id === 'mid-c') {
            level.platforms[p2] = makeFading({
              id: 'fade-first',
              x: 568,
              y: 392,
              w: 144,
              h: 22,
              solidDuration: 3.4,
              warningDuration: 1.4,
              fadedDuration: 1.4,
              phase: 0
            });
            break;
          }
        }
        return level;
      }

      case 2: {
        /* Folio III — Dual Gear Train (coupled 2-ring brass train) */
        level = buildStandardTwoCapstan(
          meta,
          Object.assign({}, opts, { twoBarges: true, ringCount: 2, hazardCount: 1 })
        );
        level.inkGrace = 6;
        level.dormantInkGrace = 6;
        return level;
      }

      case 3: {
        /* Folio IV — Serpents in Margin (patrolling ink serpents + margin wisp) */
        level = buildStandardTwoCapstan(
          meta,
          Object.assign({}, opts, { twoBarges: true, ringCount: 2, hazardCount: 2 })
        );
        level.inkGrace = 4;
        level.dormantInkGrace = 4;
        // Add a second patrolling ink serpent along the right aqueduct flank
        level.hazards.push({
          id: 'H-margin-serpent',
          type: 'serpent',
          x: 964,
          y: 400,
          w: 62,
          h: 24,
          minX: 952,
          maxX: 1084,
          vx: -62,
          dir: -1,
          phase: 1.5
        });
        // Add a slightly faster central serpent patrol
        if (level.hazards[0]) {
          level.hazards[0].vx = 72;
        }
        return level;
      }

      case 4: {
        /* Folio V — Astrolabe Triad (3 coupled rings + staggered fading ledges) */
        level = buildTripleAqueduct(
          meta,
          Object.assign({}, opts, { hazardCount: 2 })
        );
        level.inkGrace = 3;
        level.dormantInkGrace = 3;
        // Ensure clearly staggered fading marginalia ledge cycles across the triad
        var staggerPhases = [0, 1.8, 3.6];
        var staggerIdx = 0;
        for (var p5 = 0; p5 < level.platforms.length; p5++) {
          var fp = level.platforms[p5];
          if (fp && fp.fading) {
            fp.solidDuration = 2.7;
            fp.warningDuration = 1.2;
            fp.fadedDuration = 1.6;
            fp.phase = staggerPhases[staggerIdx % staggerPhases.length];
            updateFading(fp, 0, false);
            staggerIdx++;
          }
        }
        // Add an extra staggered upper fading stepping ledge linking R1 <-> R2 <-> R3
        var extraLedge = makeFading({
          id: 'fade-upper-east',
          x: 716,
          y: 268,
          w: 112,
          h: 20,
          solidDuration: 2.7,
          warningDuration: 1.2,
          fadedDuration: 1.6,
          phase: 2.7
        });
        level.platforms.push(extraLedge);
        syncCouplings(level);
        return level;
      }

      case 5: {
        /* Folio VI — Rising Tide: ink wisps + 0.68 current surges */
        level = buildStandardTwoCapstan(
          meta,
          Object.assign({}, opts, { twoBarges: true, ringCount: 2, hazardCount: 3 })
        );
        level.inkGrace = 3;
        level.dormantInkGrace = 3;
        level.surgeFactor = 0.68;
        for (var c6 = 0; c6 < level.canals.length; c6++) {
          level.canals[c6].surgeFactor = 0.68;
          level.canals[c6].surgeStrength = Math.round(level.canals[c6].current * 0.68);
          level.canals[c6].surgeInterval = 5.8;
        }
        // Replace first serpent with an extra roaming ink wisp so wisps headline the tide
        level.hazards.push({
          id: 'H-tide-wisp-mid',
          type: 'wisp',
          x: 640,
          y: 298,
          r: 18,
          baseX: 640,
          baseY: 298,
          ampX: 98,
          ampY: 22,
          speed: 1.55,
          phase: 0.6
        });
        syncCouplings(level);
        return level;
      }

      case 6: {
        /* Folio VII — Triple Aqueduct: 3 capstans and 3 gilded barges */
        level = buildTripleAqueduct(
          meta,
          Object.assign({}, opts, { hazardCount: 3 })
        );
        level.inkGrace = 2.5;
        level.dormantInkGrace = 2.5;
        level.surgeFactor = 0.56;
        for (var c7 = 0; c7 < level.canals.length; c7++) {
          level.canals[c7].surgeFactor = 0.56;
          level.canals[c7].surgeStrength = Math.round(level.canals[c7].current * 0.56);
        }
        syncCouplings(level);
        return level;
      }

      case 7: {
        /* Folio VIII — Phantom Script: 3-step fading marginalia staircase */
        level = buildStandardTwoCapstan(
          meta,
          Object.assign({}, opts, { twoBarges: true, ringCount: 2, hazardCount: 3 })
        );
        level.inkGrace = 2.5;
        level.dormantInkGrace = 2.5;
        level.surgeFactor = 0.64;
        for (var c8 = 0; c8 < level.canals.length; c8++) {
          level.canals[c8].surgeFactor = 0.64;
          level.canals[c8].surgeStrength = Math.round(level.canals[c8].current * 0.64);
        }
        // Replace middle bridge platforms with a crisp ascending 3-step fading ink staircase
        level.platforms = level.platforms.filter(function (p) {
          return !p.fading;
        });
        level.platforms.push(
          makeFading({
            id: 'stair-step-1',
            x: 342,
            y: 462,
            w: 118,
            h: 20,
            solidDuration: 2.35,
            warningDuration: 1.05,
            fadedDuration: 1.5,
            phase: 0
          }),
          makeFading({
            id: 'stair-step-2',
            x: 498,
            y: 398,
            w: 118,
            h: 20,
            solidDuration: 2.35,
            warningDuration: 1.05,
            fadedDuration: 1.5,
            phase: 1.25
          }),
          makeFading({
            id: 'stair-step-3',
            x: 654,
            y: 334,
            w: 118,
            h: 20,
            solidDuration: 2.35,
            warningDuration: 1.05,
            fadedDuration: 1.5,
            phase: 2.5
          }),
          makeFading({
            id: 'stair-return',
            x: 812,
            y: 410,
            w: 112,
            h: 20,
            solidDuration: 2.4,
            warningDuration: 1.05,
            fadedDuration: 1.5,
            phase: 3.3
          })
        );
        syncCouplings(level);
        return level;
      }

      case 8: {
        /* Folio IX — Gale of Iron Gall: dual serpents, dual wisps & 0.78 surges */
        level = buildTripleAqueduct(
          meta,
          Object.assign({}, opts, { hazardCount: 4 })
        );
        level.inkGrace = 2;
        level.dormantInkGrace = 2;
        level.surgeFactor = 0.78;
        for (var c9 = 0; c9 < level.canals.length; c9++) {
          level.canals[c9].surgeFactor = 0.78;
          level.canals[c9].surgeStrength = Math.round(level.canals[c9].current * 0.78);
          level.canals[c9].surgeInterval = 4.5;
        }
        // Explicitly compose dual serpents + dual pulsing wisps
        level.hazards = [
          {
            id: 'H-serpent-west',
            type: 'serpent',
            x: 344,
            y: 430,
            w: 64,
            h: 24,
            minX: 300,
            maxX: 520,
            vx: 84,
            dir: 1,
            phase: 0
          },
          {
            id: 'H-serpent-east',
            type: 'serpent',
            x: 840,
            y: 430,
            w: 64,
            h: 24,
            minX: 740,
            maxX: 980,
            vx: -86,
            dir: -1,
            phase: 1.4
          },
          {
            id: 'H-wisp-west',
            type: 'wisp',
            x: 238,
            y: 318,
            r: 17,
            baseX: 238,
            baseY: 318,
            ampX: 0,
            ampY: 64,
            speed: 1.9,
            phase: 0.7
          },
          {
            id: 'H-wisp-east',
            type: 'wisp',
            x: 1042,
            y: 318,
            r: 17,
            baseX: 1042,
            baseY: 318,
            ampX: 0,
            ampY: 64,
            speed: 2.05,
            phase: 2.4
          }
        ];
        syncCouplings(level);
        return level;
      }

      case 9: {
        /* Folio X — Grand Chronicle: 3-barge finale with full astrolabe triad */
        level = buildTripleAqueduct(
          meta,
          Object.assign({}, opts, { hazardCount: 4 })
        );
        level.inkGrace = 2;
        level.dormantInkGrace = 2;
        level.surgeFactor = 0.82;
        level.isFinale = true;
        for (var c10 = 0; c10 < level.canals.length; c10++) {
          level.canals[c10].surgeFactor = 0.82;
          level.canals[c10].surgeStrength = Math.round(level.canals[c10].current * 0.82);
          level.canals[c10].surgeInterval = 4.2;
        }
        // Tighter staggered fading ledges + high central finale stepping stone
        var finalePhases = [0, 1.35, 2.7];
        var fi = 0;
        for (var p10 = 0; p10 < level.platforms.length; p10++) {
          var fpl = level.platforms[p10];
          if (fpl && fpl.fading) {
            fpl.solidDuration = 2.05;
            fpl.warningDuration = 0.95;
            fpl.fadedDuration = 1.55;
            fpl.phase = finalePhases[fi % finalePhases.length];
            updateFading(fpl, 0, false);
            fi++;
          }
        }
        level.platforms.push(
          makeFading({
            id: 'finale-crown-step',
            x: 586,
            y: 256,
            w: 108,
            h: 20,
            solidDuration: 2.1,
            warningDuration: 0.95,
            fadedDuration: 1.5,
            phase: 2.0
          })
        );
        // Finale hazard roster: dual serpents + triple wisps
        level.hazards = [
          {
            id: 'HX-serpent-center',
            type: 'serpent',
            x: 540,
            y: 344,
            w: 66,
            h: 24,
            minX: 468,
            maxX: 800,
            vx: 92,
            dir: 1,
            phase: 0
          },
          {
            id: 'HX-serpent-low',
            type: 'serpent',
            x: 780,
            y: 510,
            w: 62,
            h: 24,
            minX: 608,
            maxX: 1052,
            vx: -88,
            dir: -1,
            phase: 1.6
          },
          {
            id: 'HX-wisp-west',
            type: 'wisp',
            x: 240,
            y: 320,
            r: 17,
            baseX: 240,
            baseY: 320,
            ampX: 0,
            ampY: 66,
            speed: 2.1,
            phase: 0.5
          },
          {
            id: 'HX-wisp-east',
            type: 'wisp',
            x: 1040,
            y: 320,
            r: 17,
            baseX: 1040,
            baseY: 320,
            ampX: 0,
            ampY: 66,
            speed: 2.15,
            phase: 2.1
          },
          {
            id: 'HX-wisp-crown',
            type: 'wisp',
            x: 640,
            y: 236,
            r: 16,
            baseX: 640,
            baseY: 236,
            ampX: 106,
            ampY: 0,
            speed: 1.75,
            phase: 3.1
          }
        ];
        syncCouplings(level);
        return level;
      }

      default:
        if (meta.index >= 8) {
          return buildTripleAqueduct(meta, opts);
        }
        return buildStandardTwoCapstan(meta, opts);
    }
  }

  // Export onto shared namespace
  NS.LEVEL_META = LEVEL_META;
  NS.createPuzzleRing = createPuzzleRing;
  NS.getPlatformRect = getPlatformRect;
  NS.makeFading = makeFading;
  NS.updateFading = updateFading;
  NS.syncCouplings = syncCouplings;
  NS.buildStandardTwoCapstan = buildStandardTwoCapstan;
  NS.buildTripleAqueduct = buildTripleAqueduct;
  NS.buildLevel = buildLevel;
  NS.Levels = NS.Levels || {};
  NS.Levels.LEVEL_META = LEVEL_META;
  NS.Levels.createPuzzleRing = createPuzzleRing;
  NS.Levels.getPlatformRect = getPlatformRect;
  NS.Levels.makeFading = makeFading;
  NS.Levels.updateFading = updateFading;
  NS.Levels.syncCouplings = syncCouplings;
  NS.Levels.buildStandardTwoCapstan = buildStandardTwoCapstan;
  NS.Levels.buildTripleAqueduct = buildTripleAqueduct;
  NS.Levels.buildLevel = buildLevel;
})(window);

      title: 'The First Mooring',
      subtitle: 'Step onto the quay and crank the gilded barge home.',
      difficulty: 1,
      parTime: 22,
      currentStrength: 18,
      surgeInterval: 0,
      surgeStrength: 0,
      inkBleedRate: 0.45,
      capstanCount: 1,
      bargeCount: 1,
      ringCount: 0,
      hasFadingLedges: false,
      hazardCount: 0,
      mechanics: ['capstan', 'haul']
    },
    {
      index: 1,
      id: 2,
      folio: 'II',
      title: 'Against the Lapis Tide',
      subtitle: 'Hold the pawl steady as the river current pushes back.',
      difficulty: 2,
      parTime: 28,
      currentStrength: 28,
      surgeInterval: 8.5,
      surgeStrength: 16,
      inkBleedRate: 0.55,
      capstanCount: 1,
      bargeCount: 1,
      ringCount: 0,
      hasFadingLedges: false,
      hazardCount: 1,
      mechanics: ['capstan', 'current', 'surge']
    },
    {
      index: 2,
      id: 3,
      folio: 'III',
      title: 'Marginalia Crossing',
      subtitle: 'Cross fading ink ledges before their warning bar empties.',
      difficulty: 3,
      parTime: 32,
      currentStrength: 30,
      surgeInterval: 7.5,
      surgeStrength: 18,
      inkBleedRate: 0.65,
      capstanCount: 1,
      bargeCount: 1,
      ringCount: 0,
      hasFadingLedges: true,
      hazardCount: 1,
      mechanics: ['fading-ledges', 'current']
    },
    {
      index: 3,
      id: 4,
      folio: 'IV',
      title: 'The Brass Astrolabe',
      subtitle: 'Turn the capstan to align the keystone seal at the zenith.',
      difficulty: 4,
      parTime: 38,
      currentStrength: 32,
      surgeInterval: 7.5,
      surgeStrength: 20,
      inkBleedRate: 0.72,
      capstanCount: 1,
      bargeCount: 1,
      ringCount: 1,
      hasFadingLedges: false,
      hazardCount: 1,
      mechanics: ['puzzle-ring', 'capstan']
    },
    {
      index: 4,
      id: 5,
      folio: 'V',
      title: 'Serpent of the Margin',
      subtitle: 'Evade patrolling ink serpents while holding the quay.',
      difficulty: 5,
      parTime: 42,
      currentStrength: 36,
      surgeInterval: 6.5,
      surgeStrength: 24,
      inkBleedRate: 0.8,
      capstanCount: 1,
      bargeCount: 1,
      ringCount: 1,
      hasFadingLedges: true,
      hazardCount: 2,
      mechanics: ['puzzle-ring', 'fading-ledges', 'serpent']
    },
    {
      index: 5,
      id: 6,
      folio: 'VI',
      title: 'Twin Winches',
      subtitle: 'Balance two coupled capstans against surging river swells.',
      difficulty: 6,
      parTime: 48,
      currentStrength: 42,
      surgeInterval: 6.0,
      surgeStrength: 28,
      inkBleedRate: 0.88,
      capstanCount: 2,
      bargeCount: 1,
      ringCount: 1,
      hasFadingLedges: true,
      hazardCount: 2,
      mechanics: ['dual-capstan', 'surge', 'fading-ledges']
    },
    {
      index: 6,
      id: 7,
      folio: 'VII',
      title: 'The Orbiting Steps',
      subtitle: 'Ride the carried rim platforms around twin brass rings.',
      difficulty: 7,
      parTime: 54,
      currentStrength: 44,
      surgeInterval: 5.8,
      surgeStrength: 30,
      inkBleedRate: 0.96,
      capstanCount: 2,
      bargeCount: 1,
      ringCount: 2,
      hasFadingLedges: true,
      hazardCount: 2,
      mechanics: ['puzzle-ring', 'rim-platforms', 'wisp']
    },
    {
      index: 7,
      id: 8,
      folio: 'VIII',
      title: 'Double Berth',
      subtitle: 'Dock two gilded cargo barges before the margins darken.',
      difficulty: 8,
      parTime: 62,
      currentStrength: 46,
      surgeInterval: 5.4,
      surgeStrength: 34,
      inkBleedRate: 1.05,
      capstanCount: 2,
      bargeCount: 2,
      ringCount: 2,
      hasFadingLedges: true,
      hazardCount: 3,
      mechanics: ['dual-barge', 'dual-capstan', 'puzzle-ring']
    },
    {
      index: 8,
      id: 9,
      folio: 'IX',
      title: 'The Ink Squall',
      subtitle: 'Time fading bridges through serpents, wisps, and fierce tides.',
      difficulty: 9,
      parTime: 70,
      currentStrength: 52,
      surgeInterval: 4.8,
      surgeStrength: 40,
      inkBleedRate: 1.18,
      capstanCount: 2,
      bargeCount: 2,
      ringCount: 3,
      hasFadingLedges: true,
      hazardCount: 3,
      mechanics: ['triple-ring', 'surge', 'serpent', 'wisp']
    },
    {
      index: 9,
      id: 10,
      folio: 'X',
      title: 'The Grand Chronicle',
      subtitle: 'Align all three astrolabe seals and illuminate the final folio.',
      difficulty: 10,
      parTime: 82,
      currentStrength: 56,
      surgeInterval: 4.4,
      surgeStrength: 44,
      inkBleedRate: 1.28,
      capstanCount: 2,
      bargeCount: 2,
      ringCount: 3,
      hasFadingLedges: true,
      hazardCount: 4,
      mechanics: ['triple-ring', 'dual-barge', 'fading-ledges', 'surge', 'serpent', 'wisp']
    }
  ];

  /**
   * Normalizes an angle difference into [-PI, PI].
   * @param {number} a
   * @param {number} b
   * @returns {number}
   */
  function shortestAngleDiff(a, b) {
    var diff = ((a - b) % TWO_PI + TWO_PI) % TWO_PI;
    if (diff > Math.PI) diff -= TWO_PI;
    return diff;
  }

  /**
   * Projects a rotating rim platform (attached to a puzzle ring) OR a standard
   * platform into a normalized world-space axis-aligned bounding box (AABB).
   *
   * Supported call shapes:
   *   getPlatformRect(ring, platform)       -> projects rim platform around ring
   *   getPlatformRect(ring, platformIndex)  -> projects ring.platforms[index]
   *   getPlatformRect(platform)             -> normalizes a standalone platform
   *
   * @param {Object} ringOrPlatform
   * @param {Object|number} [platformOrIndex]
   * @returns {{ x:number, y:number, w:number, h:number, width:number, height:number, cx:number, cy:number, angle:number, solid:boolean, active:boolean, state:string, type:string, fading:boolean, countdown:number, platform:Object }|null}
   */
  function getPlatformRect(ringOrPlatform, platformOrIndex) {
    if (!ringOrPlatform) return null;

    // Two-arg mode: project a carried rim platform around a puzzle ring
    if (platformOrIndex !== undefined && platformOrIndex !== null) {
      var ring = ringOrPlatform;
      var plat =
        typeof platformOrIndex === 'number'
          ? (ring.platforms || ring.rimPlatforms || [])[platformOrIndex]
          : platformOrIndex;
      if (!plat) return null;

      var rx = Number(ring.x) || 0;
      var ry = Number(ring.y) || 0;
      var ringRadius = Number(ring.radius !== undefined ? ring.radius : ring.r) || 58;
      var ringAngle =
        typeof ring.angle === 'number'
          ? ring.angle
          : typeof ring.rotation === 'number'
            ? ring.rotation
            : 0;

      var localAngle = Number(plat.angle) || 0;
      // Offset by -PI/2 so localAngle = 0 sits cleanly at the top 12 o'clock socket
      var worldAngle = localAngle + ringAngle - HALF_PI;
      var orbitRadius =
        typeof plat.orbitRadius === 'number'
          ? plat.orbitRadius
          : ringRadius + (typeof plat.radiusOffset === 'number' ? plat.radiusOffset : 10);

      var pw = Math.max(8, Number(plat.w !== undefined ? plat.w : plat.width) || 68);
      var ph = Math.max(8, Number(plat.h !== undefined ? plat.h : plat.height) || 16);
      var cx = rx + Math.cos(worldAngle) * orbitRadius;
      var cy = ry + Math.sin(worldAngle) * orbitRadius;
      var px = cx - pw * 0.5;
      var py = cy - ph * 0.5;

      var state = plat.state || 'solid';
      var isSolid = plat.fading ? state !== 'ghost' : plat.solid !== false && plat.active !== false;

      return {
        x: px,
        y: py,
        w: pw,
        h: ph,
        width: pw,
        height: ph,
        cx: cx,
        cy: cy,
        angle: worldAngle,
        solid: isSolid,
        active: isSolid,
        state: state,
        type: plat.type || 'solid',
        fading: Boolean(plat.fading),
        countdown: typeof plat.countdown === 'number' ? plat.countdown : 1,
        respawnProgress: typeof plat.respawnProgress === 'number' ? plat.respawnProgress : 0,
        platform: plat
      };
    }

    // One-arg mode: normalize a standalone or fading platform
    var p = ringOrPlatform;
    var x = Number(p.x) || 0;
    var y = Number(p.y) || 0;
    var w = Math.max(8, Number(p.w !== undefined ? p.w : p.width) || 120);
    var h = Math.max(8, Number(p.h !== undefined ? p.h : p.height) || 24);
    var st = p.state || (p.solid === false || p.active === false ? 'ghost' : p.warning ? 'warning' : 'solid');
    var solid = p.fading ? st !== 'ghost' : p.solid !== false && p.active !== false;

    return {
      x: x,
      y: y,
      w: w,
      h: h,
      width: w,
      height: h,
      cx: x + w * 0.5,
      cy: y + h * 0.5,
      angle: 0,
      solid: solid,
      active: solid,
      state: st,
      type: p.type || 'solid',
      fading: Boolean(p.fading),
      countdown: typeof p.countdown === 'number' ? p.countdown : 1,
      respawnProgress: typeof p.respawnProgress === 'number' ? p.respawnProgress : 0,
      platform: p
    };
  }

  /**
   * Advances or evaluates a fading marginalia ink ledge's solid / warning / ghost cycle.
   *
   * Cycle order:
   *   [0, solidDuration)                              -> 'solid'   (solid: true)
   *   [solidDuration, solidDuration+warningDuration)  -> 'warning' (solid: true, countdown 1 -> 0)
   *   [solid+warning, cycleDuration)                  -> 'ghost'   (solid: false, respawnProgress 0 -> 1)
   *
   * @param {Object} plat - Fading platform created by makeFading()
   * @param {number} [dtOrTime=0] - Delta seconds (or absolute time when isAbsolute is true)
   * @param {boolean} [isAbsolute=false] - Treat second argument as absolute clock time
   * @returns {Object} The updated platform
   */
  function updateFading(plat, dtOrTime, isAbsolute) {
    if (!plat) return plat;

    var solidDur = Math.max(0.1, Number(plat.solidDuration) || 2.6);
    var warnDur = Math.max(0.05, Number(plat.warningDuration) || 1.2);
    var fadedDur = Math.max(0.1, Number(plat.fadedDuration !== undefined ? plat.fadedDuration : plat.ghostDuration) || 1.8);
    var cycle = solidDur + warnDur + fadedDur;
    plat.cycleDuration = cycle;

    var phase = Number(plat.phase) || 0;
    if (isAbsolute) {
      plat.timer = Number(dtOrTime) || 0;
    } else {
      plat.timer = (Number(plat.timer) || 0) + (Number(dtOrTime) || 0);
    }

    var t = (((plat.timer + phase) % cycle) + cycle) % cycle;
    var activeDur = solidDur + warnDur;

    if (t < solidDur) {
      plat.state = 'solid';
      plat.solid = true;
      plat.active = true;
      plat.warning = false;
      plat.countdown = 1;
      plat.progress = 1 - t / activeDur;
      plat.respawnProgress = 0;
    } else if (t < activeDur) {
      var warnElapsed = t - solidDur;
      plat.state = 'warning';
      plat.solid = true;
      plat.active = true;
      plat.warning = true;
      plat.countdown = Math.max(0, Math.min(1, 1 - warnElapsed / warnDur));
      plat.progress = Math.max(0, Math.min(1, 1 - t / activeDur));
      plat.respawnProgress = 0;
    } else {
      var fadedElapsed = t - activeDur;
      plat.state = 'ghost';
      plat.solid = false;
      plat.active = false;
      plat.warning = false;
      plat.countdown = 0;
      plat.progress = 0;
      plat.respawnProgress = Math.max(0, Math.min(1, fadedElapsed / fadedDur));
    }

    return plat;
  }

  /**
   * Factory for a configurable cycling fading marginalia ink ledge.
   * Compatible with drawPlatform(ctx, plat, time) and getPlatformRect(plat).
   *
   * Supports either:
   *   makeFading({ x, y, w, h, solidDuration, warningDuration, fadedDuration, phase, ... })
   *   makeFading(x, y, w, h, { solidDuration, warningDuration, fadedDuration, phase, ... })
   *
   * @param {Object|number} configOrX
   * @param {number} [y]
   * @param {number} [w]
   * @param {number} [h]
   * @param {Object} [opts]
   * @returns {Object}
   */
  function makeFading(configOrX, y, w, h, opts) {
    var cfg;
    if (typeof configOrX === 'object' && configOrX !== null) {
      cfg = configOrX;
    } else {
      cfg = Object.assign({}, opts || {}, {
        x: configOrX,
        y: y,
        w: w,
        h: h
      });
    }

    var solidDuration = Math.max(0.1, Number(cfg.solidDuration !== undefined ? cfg.solidDuration : cfg.solidTime) || 2.6);
    var warningDuration = Math.max(0.05, Number(cfg.warningDuration !== undefined ? cfg.warningDuration : cfg.warnTime) || 1.2);
    var fadedDuration = Math.max(
      0.1,
      Number(
        cfg.fadedDuration !== undefined
          ? cfg.fadedDuration
          : cfg.ghostDuration !== undefined
            ? cfg.ghostDuration
            : cfg.fadedTime
      ) || 1.8
    );

    var width = Math.max(8, Number(cfg.w !== undefined ? cfg.w : cfg.width) || 110);
    var height = Math.max(8, Number(cfg.h !== undefined ? cfg.h : cfg.height) || 20);

    var plat = {
      id: cfg.id || null,
      x: Number(cfg.x) || 0,
      y: Number(cfg.y) || 0,
      w: width,
      h: height,
      width: width,
      height: height,
      type: cfg.type || 'marginalia',
      fading: true,
      solidDuration: solidDuration,
      warningDuration: warningDuration,
      fadedDuration: fadedDuration,
      ghostDuration: fadedDuration,
      cycleDuration: solidDuration + warningDuration + fadedDuration,
      phase: Number(cfg.phase !== undefined ? cfg.phase : cfg.offset) || 0,
      timer: 0,
      state: 'solid',
      solid: true,
      active: true,
      warning: false,
      countdown: 1,
      progress: 1,
      respawnProgress: 0,
      /**
       * Advance or set the ledge cycle.
       * @param {number} [dtOrTime=0]
       * @param {boolean} [isAbsolute=false]
       */
      update: function (dtOrTime, isAbsolute) {
        return updateFading(this, dtOrTime, isAbsolute);
      }
    };

    // Initialize derived state fields immediately
    updateFading(plat, 0, false);
    return plat;
  }

  /**
   * Creates an interactive concentric astrolabe puzzle ring with rotating rim platforms
   * and built-in bounding-box projection via getPlatformRect().
   *
   * Compatible with drawPuzzleRing(ctx, ring, time) in js/sprites.js.
   *
   * @param {Object} [config]
   * @param {string|number} [config.id]
   * @param {number} [config.x=640]
   * @param {number} [config.y=190]
   * @param {number} [config.radius=60]
   * @param {number} [config.angle=0] - Starting rotation in radians (0 = keystone at 12 o'clock)
   * @param {number} [config.targetAngle=0] - Target alignment angle in radians
   * @param {number} [config.alignTolerance=0.14] - Allowed alignment error in radians
   * @param {number} [config.speed=1.35] - Driven rotation speed multiplier
   * @param {number} [config.autoSpeed=0] - Optional ambient angular drift (rad/s)
   * @param {string|number|null} [config.coupledCapstan=null]
   * @param {boolean} [config.autoLock=true] - Snap/lock when keystone hits top socket
   * @param {string} [config.label='']
   * @param {Array<Object>} [config.platforms=[]] - Rim platform definitions ({ angle, w, h, radiusOffset, fading?, ... })
   * @returns {Object}
   */
  function createPuzzleRing(config) {
    var cfg = config || {};
    var radius = Math.max(28, Number(cfg.radius !== undefined ? cfg.radius : cfg.r) || 60);
    var startAngle =
      typeof cfg.angle === 'number'
        ? cfg.angle
        : typeof cfg.rotation === 'number'
          ? cfg.rotation
          : 0;

    var rawPlatforms = Array.isArray(cfg.platforms)
      ? cfg.platforms
      : Array.isArray(cfg.rimPlatforms)
        ? cfg.rimPlatforms
        : [];

    var platforms = rawPlatforms.map(function (p, idx) {
      var pw = Math.max(8, Number(p.w !== undefined ? p.w : p.width) || 68);
      var ph = Math.max(8, Number(p.h !== undefined ? p.h : p.height) || 16);
      var plat = p.fading
        ? makeFading(Object.assign({}, p, { w: pw, h: ph }))
        : {
            id: p.id !== undefined ? p.id : idx,
            w: pw,
            h: ph,
            width: pw,
            height: ph,
            type: p.type || 'solid',
            fading: false,
            solid: true,
            active: true,
            state: 'solid'
          };
      plat.angle = Number(p.angle) || (idx * TWO_PI) / Math.max(1, rawPlatforms.length);
      plat.radiusOffset = typeof p.radiusOffset === 'number' ? p.radiusOffset : 10;
      plat.orbitRadius =
        typeof p.orbitRadius === 'number' ? p.orbitRadius : radius + plat.radiusOffset;
      return plat;
    });

    var ring = {
      id: cfg.id !== undefined ? cfg.id : null,
      x: Number(cfg.x) || 640,
      y: Number(cfg.y) || 190,
      radius: radius,
      r: radius,
      angle: startAngle,
      rotation: startAngle,
      prevAngle: startAngle,
      targetAngle: Number(cfg.targetAngle) || 0,
      alignTolerance: Math.max(0.03, Number(cfg.alignTolerance) || 0.14),
      speed: typeof cfg.speed === 'number' ? cfg.speed : 1.35,
      autoSpeed: Number(cfg.autoSpeed) || 0,
      coupledCapstan: cfg.coupledCapstan !== undefined ? cfg.coupledCapstan : null,
      autoLock: cfg.autoLock !== undefined ? Boolean(cfg.autoLock) : true,
      aligned: Boolean(cfg.aligned),
      locked: Boolean(cfg.locked),
      solved: Boolean(cfg.solved),
      label: cfg.label || '',
      platforms: platforms,
      rimPlatforms: platforms,

      /**
       * Checks whether the keystone seal currently lines up with the target socket.
       * @returns {boolean}
       */
      isAligned: function () {
        return Math.abs(shortestAngleDiff(this.angle, this.targetAngle)) <= this.alignTolerance;
      },

      /**
       * Projects a single carried rim platform (by object or index) into world-space AABB.
       * @param {Object|number} platformOrIndex
       * @returns {Object|null}
       */
      getPlatformRect: function (platformOrIndex) {
        return getPlatformRect(this, platformOrIndex);
      },

      /**
       * Returns projected world-space AABBs for all carried rim platforms.
       * @returns {Array<Object>}
       */
      getPlatformRects: function () {
        var rects = [];
        for (var i = 0; i < this.platforms.length; i++) {
          var rect = getPlatformRect(this, this.platforms[i]);
          if (rect) rects.push(rect);
        }
        return rects;
      },

      /**
       * Writes live projected coordinates onto every rim platform so drawPuzzleRing()
       * and collision queries share exact positions.
       * @returns {Array<Object>}
       */
      syncPlatforms: function () {
        var rects = [];
        for (var i = 0; i < this.platforms.length; i++) {
          var plat = this.platforms[i];
          var prevX = typeof plat.x === 'number' ? plat.x : null;
          var prevY = typeof plat.y === 'number' ? plat.y : null;
          var rect = getPlatformRect(this, plat);
          if (rect) {
            plat.dx = prevX !== null ? rect.x - prevX : 0;
            plat.dy = prevY !== null ? rect.y - prevY : 0;
            plat.x = rect.x;
            plat.y = rect.y;
            plat.w = rect.w;
            plat.h = rect.h;
            plat.width = rect.w;
            plat.height = rect.h;
            rects.push(rect);
          }
        }
        return rects;
      },

      /**
       * Sets the ring angle deterministically (used by coupled capstan/barge sync).
       * Unlike rotate(), does not permanently lock when autoLock is false, allowing
       * the ring to unwind visibly when river current pushes an unsealed capstan back.
       * @param {number} rad - Target world angle in radians
       * @param {boolean} [lockWhenAligned] - Override autoLock behavior
       * @returns {boolean} True if this update just transitioned into aligned state
       */
      setAngle: function (rad, lockWhenAligned) {
        var nextAngle = Number(rad) || 0;
        this.prevAngle = this.angle;
        this.angle = nextAngle;
        this.rotation = nextAngle;
        this.deltaAngle = nextAngle - this.prevAngle;

        var wasAligned = this.aligned;
        this.aligned = this.isAligned();
        var shouldLock =
          lockWhenAligned !== undefined ? Boolean(lockWhenAligned) : this.autoLock;

        if (this.aligned && shouldLock) {
          this.locked = true;
          this.solved = true;
        } else if (!shouldLock) {
          this.locked = Boolean(this.aligned && this.forceLocked);
          this.solved = this.aligned;
        }

        this.syncPlatforms();
        return this.aligned && !wasAligned;
      },

      /**
       * Rotates the ring by delta radians (respecting lock state unless forced).
       * @param {number} deltaRad
       * @param {boolean} [force=false]
       * @returns {boolean} True if this rotation just aligned/locked the ring
       */
      rotate: function (deltaRad, force) {
        if (this.locked && !force) return false;
        this.prevAngle = this.angle;
        this.angle += Number(deltaRad) || 0;
        this.rotation = this.angle;

        var wasAligned = this.aligned;
        this.aligned = this.isAligned();
        var justAligned = this.aligned && !wasAligned;

        if (this.aligned && this.autoLock && !force) {
          this.angle = this.targetAngle;
          this.rotation = this.targetAngle;
          this.locked = true;
          this.solved = true;
        }

        this.syncPlatforms();
        return justAligned;
      },

      /**
       * Updates optional ambient rotation and any fading rim platforms.
       * @param {number} dt - Delta seconds
       */
      update: function (dt) {
        var delta = Number(dt) || 0;
        if (!this.locked && this.autoSpeed !== 0) {
          this.rotate(this.autoSpeed * delta, false);
        }
        for (var i = 0; i < this.platforms.length; i++) {
          if (this.platforms[i] && typeof this.platforms[i].update === 'function') {
            this.platforms[i].update(delta, false);
          }
        }
        this.syncPlatforms();
      }
    };

    // Perform initial projection so rim platforms have valid x/y/w/h right away
    ring.aligned = ring.isAligned();
    ring.syncPlatforms();

    return ring;
  }

  /**
   * Computes normalized haul progress [0..1] for a barge moving from startX toward targetX.
   * @param {Object} barge
   * @returns {number}
   */
  function getBargeProgress(barge) {
    if (!barge) return 0;
    var startX = typeof barge.startX === 'number' ? barge.startX : barge.x;
    var targetX = typeof barge.targetX === 'number' ? barge.targetX : startX;
    var span = targetX - startX;
    if (Math.abs(span) < 0.001) return barge.docked ? 1 : 0;
    var raw = (barge.x - startX) / span;
    var clamped = Math.max(0, Math.min(1, raw));
    barge.progress = clamped;
    return clamped;
  }

  /**
   * Recomputes every coupled puzzle ring's exact rotational angle from live
   * barge/capstan progress (deterministic momentum summing, including unwind
   * whenever river current pushes an unsealed capstan back).
   *
   * Also refreshes level.couplings visual states (active, direction, tension)
   * for drawGearCoupling().
   *
   * @param {Object} level
   * @returns {Object} The updated level
   */
  function syncCouplings(level) {
    if (!level) return level;

    var bargesById = {};
    var capstansById = {};
    var ringsById = {};
    var i;

    var barges = Array.isArray(level.barges) ? level.barges : [];
    for (i = 0; i < barges.length; i++) {
      var b = barges[i];
      getBargeProgress(b);
      if (b.id !== undefined && b.id !== null) bargesById[b.id] = b;
    }

    var capstans = Array.isArray(level.capstans) ? level.capstans : [];
    for (i = 0; i < capstans.length; i++) {
      var c = capstans[i];
      if (c.id !== undefined && c.id !== null) capstansById[c.id] = c;
    }

    var rings = Array.isArray(level.rings) ? level.rings : [];
    for (i = 0; i < rings.length; i++) {
      var r = rings[i];
      if (r.id !== undefined && r.id !== null) ringsById[r.id] = r;
    }

    // First pass: direct rings driven by one or more barges/capstans
    for (i = 0; i < rings.length; i++) {
      var ring = rings[i];
      if (ring.differential) continue;
      if (!Array.isArray(ring.sources) || ring.sources.length === 0) continue;

      var weightedSum = 0;
      var totalWeight = 0;
      for (var s = 0; s < ring.sources.length; s++) {
        var src = ring.sources[s];
        var w = typeof src.weight === 'number' ? src.weight : 1;
        var p = 0;
        if (src.bargeId !== undefined && bargesById[src.bargeId]) {
          p = bargesById[src.bargeId].progress || 0;
        } else if (src.capstanId !== undefined && capstansById[src.capstanId]) {
          p = Math.max(0, Math.min(1, Number(capstansById[src.capstanId].progress) || 0));
        }
        weightedSum += p * w;
        totalWeight += w;
      }

      var norm = totalWeight > 0 ? weightedSum / totalWeight : 0;
      var startOff = typeof ring.startOffset === 'number' ? ring.startOffset : Math.PI;
      var targetAng = Number(ring.targetAngle) || 0;
      // At norm=0 ring sits at targetAngle + startOffset; at norm=1 ring snaps to targetAngle (0 = zenith)
      var nextAngle = targetAng + (1 - norm) * startOff;
      var allDocked = norm >= 0.995;

      ring.momentumProgress = norm;
      ring.setAngle(nextAngle, allDocked);
      if (allDocked) {
        ring.aligned = true;
        ring.locked = true;
        ring.solved = true;
      } else {
        ring.locked = false;
        ring.solved = false;
      }
    }

    // Second pass: differential rings (e.g. R2 summing momentum across R1/R3 or all three barges)
    for (i = 0; i < rings.length; i++) {
      var dRing = rings[i];
      if (!dRing.differential || !Array.isArray(dRing.sources) || dRing.sources.length === 0) {
        continue;
      }

      var dWeighted = 0;
      var dTotal = 0;
      var dDelta = 0;
      for (var ds = 0; ds < dRing.sources.length; ds++) {
        var dSrc = dRing.sources[ds];
        var dw = typeof dSrc.weight === 'number' ? dSrc.weight : 1;
        var dp = 0;
        if (dSrc.ringId !== undefined && ringsById[dSrc.ringId]) {
          dp = ringsById[dSrc.ringId].momentumProgress || 0;
          dDelta += (ringsById[dSrc.ringId].deltaAngle || 0) * dw;
        } else if (dSrc.bargeId !== undefined && bargesById[dSrc.bargeId]) {
          dp = bargesById[dSrc.bargeId].progress || 0;
        } else if (dSrc.capstanId !== undefined && capstansById[dSrc.capstanId]) {
          dp = Math.max(0, Math.min(1, Number(capstansById[dSrc.capstanId].progress) || 0));
        }
        dWeighted += dp * dw;
        dTotal += dw;
      }

      var dNorm = dTotal > 0 ? dWeighted / dTotal : 0;
      var dStartOff = typeof dRing.startOffset === 'number' ? dRing.startOffset : Math.PI * 1.5;
      var dTargetAng = Number(dRing.targetAngle) || 0;
      var dAngle = dTargetAng + (1 - dNorm) * dStartOff;
      var dDocked = dNorm >= 0.995;

      dRing.momentumProgress = dNorm;
      dRing.summedDelta = dDelta;
      dRing.setAngle(dAngle, dDocked);
      if (dDocked) {
        dRing.aligned = true;
        dRing.locked = true;
        dRing.solved = true;
      } else {
        dRing.locked = false;
        dRing.solved = false;
      }
    }

    // Update visual coupling descriptors for drawGearCoupling()
    var couplings = Array.isArray(level.couplings) ? level.couplings : [];
    for (i = 0; i < couplings.length; i++) {
      var cp = couplings[i];
      var srcRing = cp.fromRingId !== undefined ? ringsById[cp.fromRingId] : null;
      var dstRing = cp.toRingId !== undefined ? ringsById[cp.toRingId] : null;
      var srcBarge = cp.bargeId !== undefined ? bargesById[cp.bargeId] : null;
      var srcCap = cp.capstanId !== undefined ? capstansById[cp.capstanId] : null;

      var unwinding = false;
      var energizing = false;
      if (srcCap && (srcCap.turning || srcCap.cranking)) energizing = true;
      if (srcCap && srcCap.unwinding) unwinding = true;
      if (srcBarge && srcBarge.vx !== undefined) {
        var haulDir = (srcBarge.targetX - srcBarge.startX) >= 0 ? 1 : -1;
        if (srcBarge.vx * haulDir < -1.5) unwinding = true;
        else if (srcBarge.vx * haulDir > 1.5) energizing = true;
      }
      if (srcRing && Math.abs(srcRing.deltaAngle || 0) > 0.0005) {
        if ((srcRing.momentumProgress || 0) < 0.99 && (srcRing.deltaAngle * (srcRing.startOffset > 0 ? 1 : -1)) > 0) {
          unwinding = true;
        } else {
          energizing = true;
        }
      }

      cp.active = energizing || unwinding || Boolean((dstRing && dstRing.aligned) || (srcBarge && srcBarge.docked));
      cp.direction = unwinding ? -1 : 1;
      cp.tension = unwinding ? 0.92 : energizing ? 0.65 : 0.18;
    }

    return level;
  }

  /**
   * Resolves a level metadata entry from an index, id, or meta object.
   * @param {number|Object} [metaOrIndex=0]
   * @returns {Object}
   */
  function resolveMeta(metaOrIndex) {
    if (typeof metaOrIndex === 'object' && metaOrIndex !== null) {
      return metaOrIndex;
    }
    var idx = Math.max(0, Math.min(LEVEL_META.length - 1, Math.floor(Number(metaOrIndex) || 0)));
    return LEVEL_META[idx];
  }

  /**
   * Builds a standard single-screen (1280×720) two-capstan folio level.
   * Supports 1–2 barges, 0–2 overhead coupled brass puzzle rings with carried
   * rim platforms, optional fading marginalia ink ledges, and ink hazards.
   *
   * Coupled rings rotate deterministically from linked capstan/barge progress:
   * turning pulls rings into zenith alignment (0 rad); current pushing back an
   * unsealed capstan unwinds the coupled ring(s) visibly.
   *
   * @param {number|Object} [metaOrIndex=0]
   * @param {Object} [options]
   * @returns {Object} Complete level definition ready for game.js & sprites.js
   */
  function buildStandardTwoCapstan(metaOrIndex, options) {
    var meta = resolveMeta(metaOrIndex);
    var opts = options || {};
    var idx = typeof meta.index === 'number' ? meta.index : 0;
    var twoBarges = Boolean(opts.twoBarges || meta.bargeCount >= 2);
    var ringCount =
      typeof opts.ringCount === 'number' ? opts.ringCount : Math.min(2, meta.ringCount || 0);

    var canals = [
      {
        id: 'canal-main',
        x: 240,
        y: 556,
        w: 800,
        h: 112,
        current: meta.currentStrength || 26,
        flow: 1,
        dir: 1,
        surgeInterval: meta.surgeInterval || 0,
        surgeStrength: meta.surgeStrength || 0,
        surge: 0
      }
    ];

    var barges = [
      {
        id: 'B1',
        x: 780,
        y: 526,
        w: 174,
        h: 52,
        startX: 780,
        targetX: 292,
        haulDir: -1,
        vx: 0,
        progress: 0,
        docked: false,
        bowSide: 'left',
        capstanIds: twoBarges ? ['C1'] : ['C1', 'C2'],
        canalId: 'canal-main'
      }
    ];

    var moorings = [
      {
        id: 'M1',
        bargeId: 'B1',
        x: 288,
        y: 520,
        w: 72,
        tolerance: 34,
        docked: false
      }
    ];

    if (twoBarges) {
      // Secondary elevated upper aqueduct lane for dual-barge folios
      canals.push({
        id: 'canal-upper',
        x: 420,
        y: 356,
        w: 440,
        h: 64,
        current: Math.round((meta.currentStrength || 36) * 0.85),
        flow: -1,
        dir: -1,
        surgeInterval: meta.surgeInterval || 0,
        surgeStrength: Math.round((meta.surgeStrength || 20) * 0.85),
        surge: 0
      });
      barges.push({
        id: 'B2',
        x: 462,
        y: 326,
        w: 146,
        h: 44,
        startX: 462,
        targetX: 684,
        haulDir: 1,
        vx: 0,
        progress: 0,
        docked: false,
        bowSide: 'right',
        capstanIds: ['C2'],
        canalId: 'canal-upper'
      });
      moorings.push({
        id: 'M2',
        bargeId: 'B2',
        x: 822,
        y: 344,
        w: 66,
        tolerance: 34,
        docked: false
      });
    }

    var capstans = [
      {
        id: 'C1',
        x: 152,
        y: 466,
        baseY: 520,
        radius: 34,
        angle: 0,
        progress: 0,
        turning: false,
        unwinding: false,
        locked: false,
        sealed: false,
        sealLocked: false,
        tension: 0.25,
        bargeId: 'B1',
        barge: barges[0],
        haulRate: 0.24,
        promptText: 'Crank B1'
      },
      {
        id: 'C2',
        x: 1128,
        y: 466,
        baseY: 520,
        radius: 34,
        angle: 0,
        progress: 0,
        turning: false,
        unwinding: false,
        locked: false,
        sealed: false,
        sealLocked: false,
        tension: 0.25,
        bargeId: twoBarges ? 'B2' : 'B1',
        barge: twoBarges ? barges[1] : barges[0],
        haulRate: 0.22,
        promptText: twoBarges ? 'Crank B2' : 'Assist Winch'
      }
    ];

    // Base solid masonry quays + stepped upper access ledges
    var platforms = [
      { id: 'quay-left', x: 52, y: 520, w: 192, h: 148, type: 'solid' },
      { id: 'quay-right', x: 1036, y: 520, w: 192, h: 148, type: 'solid' },
      { id: 'step-left', x: 184, y: 424, w: 148, h: 24, type: 'solid' },
      { id: 'step-right', x: 948, y: 424, w: 148, h: 24, type: 'solid' }
    ];

    // Middle bridge platforms (swap to cycling fading marginalia ledges on Folios III+)
    if (meta.hasFadingLedges) {
      var solidDur = Math.max(1.8, 3.0 - idx * 0.12);
      var warnDur = Math.max(0.85, 1.3 - idx * 0.04);
      var fadedDur = Math.min(2.2, 1.5 + idx * 0.08);
      platforms.push(
        makeFading({
          id: 'fade-mid-l',
          x: 378,
          y: 432,
          w: 132,
          h: 22,
          solidDuration: solidDur,
          warningDuration: warnDur,
          fadedDuration: fadedDur,
          phase: 0
        }),
        makeFading({
          id: 'fade-mid-c',
          x: 574,
          y: 386,
          w: 132,
          h: 22,
          solidDuration: solidDur,
          warningDuration: warnDur,
          fadedDuration: fadedDur,
          phase: 1.6
        }),
        makeFading({
          id: 'fade-mid-r',
          x: 770,
          y: 432,
          w: 132,
          h: 22,
          solidDuration: solidDur,
          warningDuration: warnDur,
          fadedDuration: fadedDur,
          phase: 3.1
        })
      );
    } else {
      platforms.push(
        { id: 'mid-l', x: 384, y: 438, w: 146, h: 24, type: 'solid' },
        { id: 'mid-c', x: 568, y: 394, w: 144, h: 24, type: 'solid' },
        { id: 'mid-r', x: 750, y: 438, w: 146, h: 24, type: 'solid' }
      );
    }

    // Coupled overhead astrolabe puzzle rings
    var rings = [];
    var couplings = [];

    if (ringCount === 1) {
      var r1 = createPuzzleRing({
        id: 'R1',
        x: 640,
        y: 196,
        radius: 62,
        angle: -Math.PI,
        targetAngle: 0,
        alignTolerance: 0.14,
        autoLock: false,
        label: 'Ring I · B1',
        platforms: [
          { id: 'r1-p1', angle: 0, w: 74, h: 16, radiusOffset: 14 },
          { id: 'r1-p2', angle: Math.PI, w: 74, h: 16, radiusOffset: 14 }
        ]
      });
      r1.startOffset = -Math.PI;
      r1.sources = [{ bargeId: 'B1', capstanId: 'C1', weight: 1 }];
      rings.push(r1);

      couplings.push(
        {
          id: 'cp-c1-r1',
          from: { x: capstans[0].x, y: capstans[0].y },
          to: { x: r1.x - r1.radius, y: r1.y + 8 },
          capstanId: 'C1',
          bargeId: 'B1',
          toRingId: 'R1',
          label: 'C1 → R1'
        },
        {
          id: 'cp-c2-r1',
          from: { x: capstans[1].x, y: capstans[1].y },
          to: { x: r1.x + r1.radius, y: r1.y + 8 },
          capstanId: 'C2',
          bargeId: twoBarges ? 'B2' : 'B1',
          toRingId: 'R1',
          label: 'C2 → R1'
        }
      );
    } else if (ringCount >= 2) {
      var ra = createPuzzleRing({
        id: 'R1',
        x: 430,
        y: 192,
        radius: 56,
        angle: -Math.PI,
        targetAngle: 0,
        alignTolerance: 0.14,
        autoLock: false,
        label: 'Ring I · C1',
        platforms: [
          { id: 'r1-p1', angle: 0, w: 68, h: 16, radiusOffset: 14 }
        ]
      });
      ra.startOffset = -Math.PI;
      ra.sources = [{ bargeId: 'B1', capstanId: 'C1', weight: 1 }];

      var rb = createPuzzleRing({
        id: 'R2',
        x: 850,
        y: 192,
        radius: 56,
        angle: Math.PI,
        targetAngle: 0,
        alignTolerance: 0.14,
        autoLock: false,
        differential: !twoBarges,
        label: twoBarges ? 'Ring II · C2' : 'Ring II · Σ',
        platforms: [
          { id: 'r2-p1', angle: 0, w: 68, h: 16, radiusOffset: 14 }
        ]
      });
      rb.startOffset = Math.PI;
      rb.sources = twoBarges
        ? [{ bargeId: 'B2', capstanId: 'C2', weight: 1 }]
        : [
            { ringId: 'R1', weight: 0.5 },
            { capstanId: 'C2', weight: 0.5 }
          ];

      rings.push(ra, rb);

      couplings.push(
        {
          id: 'cp-c1-r1',
          from: { x: capstans[0].x, y: capstans[0].y },
          to: { x: ra.x - ra.radius, y: ra.y + 8 },
          capstanId: 'C1',
          bargeId: 'B1',
          toRingId: 'R1',
          label: 'C1 → R1'
        },
        {
          id: 'cp-c2-r2',
          from: { x: capstans[1].x, y: capstans[1].y },
          to: { x: rb.x + rb.radius, y: rb.y + 8 },
          capstanId: 'C2',
          bargeId: twoBarges ? 'B2' : 'B1',
          toRingId: 'R2',
          label: 'C2 → R2'
        },
        {
          id: 'cp-r1-r2',
          from: { x: ra.x + ra.radius, y: ra.y },
          to: { x: rb.x - rb.radius, y: rb.y },
          fromRingId: 'R1',
          toRingId: 'R2',
          label: '1:1'
        }
      );
    }

    // Progressive patrolling ink serpents & pulsing ink wisps
    var hazards = [];
    var hCount = typeof opts.hazardCount === 'number' ? opts.hazardCount : meta.hazardCount || 0;
    if (hCount >= 1) {
      hazards.push({
        id: 'H1',
        type: 'serpent',
        x: 610,
        y: 368,
        w: 64,
        h: 24,
        minX: 548,
        maxX: 716,
        vx: 58 + idx * 5,
        dir: 1,
        phase: 0
      });
    }
    if (hCount >= 2) {
      hazards.push({
        id: 'H2',
        type: 'wisp',
        x: 342,
        y: 320,
        r: 17,
        baseX: 342,
        baseY: 320,
        ampX: 0,
        ampY: 54,
        speed: 1.5,
        phase: 1.1
      });
    }
    if (hCount >= 3) {
      hazards.push({
        id: 'H3',
        type: 'wisp',
        x: 938,
        y: 320,
        r: 17,
        baseX: 938,
        baseY: 320,
        ampX: 0,
        ampY: 54,
        speed: 1.65,
        phase: 2.7
      });
    }

    var level = {
      width: 1280,
      height: 720,
      meta: meta,
      layout: 'standard-two-capstan',
      spawn: { x: 98, y: 468 },
      platforms: platforms,
      canals: canals,
      barges: barges,
      moorings: moorings,
      capstans: capstans,
      rings: rings,
      couplings: couplings,
      hazards: hazards,
      syncCouplings: function () {
        return syncCouplings(this);
      },
      getAllPlatformRects: function () {
        var list = [];
        for (var p = 0; p < this.platforms.length; p++) {
          list.push(getPlatformRect(this.platforms[p]));
        }
        for (var rg = 0; rg < this.rings.length; rg++) {
          var ringRects = this.rings[rg].getPlatformRects();
          for (var rr = 0; rr < ringRects.length; rr++) {
            list.push(ringRects[rr]);
          }
        }
        return list;
      }
    };

    syncCouplings(level);
    return level;
  }

  /**
   * Builds a grand three-tier aqueduct finale folio (1280×720) with:
   * - Three coupled capstans (C1, C2, C3) and three gilded barges (B1, B2, B3)
   * - Three top astrolabe puzzle rings (R1, R2, R3) with carried rim platforms
   *   where central differential ring R2 deterministically sums rotational
   *   momentum across R1, B2, and R3 (all three barges!) so every ring aligns
   *   at 12 o'clock exactly when all barges dock, and unwinds visibly whenever
   *   current pushes any unsealed capstan back.
   *
   * @param {number|Object} [metaOrIndex=9]
   * @param {Object} [options]
   * @returns {Object} Complete level definition ready for game.js & sprites.js
   */
  function buildTripleAqueduct(metaOrIndex, options) {
    var meta = resolveMeta(metaOrIndex !== undefined ? metaOrIndex : 9);
    var opts = options || {};
    var idx = typeof meta.index === 'number' ? meta.index : 9;
    var baseCurrent = meta.currentStrength || 52;

    /* Three aqueduct river channels */
    var canals = [
      {
        id: 'canal-west',
        x: 164,
        y: 572,
        w: 444,
        h: 98,
        current: baseCurrent,
        flow: 1,
        dir: 1,
        surgeInterval: meta.surgeInterval || 4.8,
        surgeStrength: meta.surgeStrength || 36,
        surge: 0
      },
      {
        id: 'canal-center',
        x: 416,
        y: 368,
        w: 448,
        h: 66,
        current: Math.round(baseCurrent * 0.92),
        flow: 1,
        dir: 1,
        surgeInterval: (meta.surgeInterval || 4.8) * 1.12,
        surgeStrength: Math.round((meta.surgeStrength || 36) * 0.9),
        surge: 0
      },
      {
        id: 'canal-east',
        x: 672,
        y: 572,
        w: 444,
        h: 98,
        current: baseCurrent,
        flow: -1,
        dir: -1,
        surgeInterval: (meta.surgeInterval || 4.8) * 0.95,
        surgeStrength: meta.surgeStrength || 36,
        surge: 0
      }
    ];

    /* Three gilded cargo barges */
    var barges = [
      {
        id: 'B1',
        x: 412,
        y: 542,
        w: 154,
        h: 48,
        startX: 412,
        targetX: 204,
        haulDir: -1,
        vx: 0,
        progress: 0,
        docked: false,
        bowSide: 'left',
        capstanIds: ['C1'],
        canalId: 'canal-west'
      },
      {
        id: 'B2',
        x: 668,
        y: 338,
        w: 148,
        h: 44,
        startX: 668,
        targetX: 454,
        haulDir: -1,
        vx: 0,
        progress: 0,
        docked: false,
        bowSide: 'left',
        capstanIds: ['C2'],
        canalId: 'canal-center'
      },
      {
        id: 'B3',
        x: 716,
        y: 542,
        w: 154,
        h: 48,
        startX: 716,
        targetX: 924,
        haulDir: 1,
        vx: 0,
        progress: 0,
        docked: false,
        bowSide: 'right',
        capstanIds: ['C3'],
        canalId: 'canal-east'
      }
    ];

    /* Three mooring target pier posts */
    var moorings = [
      { id: 'M1', bargeId: 'B1', x: 192, y: 534, w: 66, tolerance: 32, docked: false },
      { id: 'M2', bargeId: 'B2', x: 444, y: 344, w: 64, tolerance: 32, docked: false },
      { id: 'M3', bargeId: 'B3', x: 1088, y: 534, w: 66, tolerance: 32, docked: false }
    ];

    /* Three crimson-sealed capstans (Left Quay, Central Upper Deck, Right Quay) */
    var capstans = [
      {
        id: 'C1',
        x: 104,
        y: 480,
        baseY: 534,
        radius: 32,
        angle: 0,
        progress: 0,
        turning: false,
        unwinding: false,
        locked: false,
        sealed: false,
        sealLocked: false,
        tension: 0.25,
        bargeId: 'B1',
        barge: barges[0],
        haulRate: 0.25,
        promptText: 'Crank I'
      },
      {
        id: 'C2',
        x: 364,
        y: 290,
        baseY: 344,
        radius: 30,
        angle: 0,
        progress: 0,
        turning: false,
        unwinding: false,
        locked: false,
        sealed: false,
        sealLocked: false,
        tension: 0.25,
        bargeId: 'B2',
        barge: barges[1],
        haulRate: 0.25,
        promptText: 'Crank II'
      },
      {
        id: 'C3',
        x: 1176,
        y: 480,
        baseY: 534,
        radius: 32,
        angle: 0,
        progress: 0,
        turning: false,
        unwinding: false,
        locked: false,
        sealed: false,
        sealLocked: false,
        tension: 0.25,
        bargeId: 'B3',
        barge: barges[2],
        haulRate: 0.25,
        promptText: 'Crank III'
      }
    ];

    /* Solid quays + fading marginalia aqueduct bridges */
    var solidDur = Math.max(1.7, 2.5 - (idx - 8) * 0.2);
    var warnDur = Math.max(0.8, 1.1 - (idx - 8) * 0.08);
    var fadedDur = 1.65;

    var platforms = [
      // Ground quays & central pier dividing lower west/east canals
      { id: 'quay-west', x: 40, y: 534, w: 128, h: 136, type: 'solid' },
      { id: 'pier-center', x: 604, y: 534, w: 72, h: 136, type: 'solid' },
      { id: 'quay-east', x: 1112, y: 534, w: 128, h: 136, type: 'solid' },

      // Central upper aqueduct capstan deck
      { id: 'deck-c2', x: 306, y: 344, w: 124, h: 24, type: 'solid' },
      { id: 'deck-east-step', x: 858, y: 344, w: 116, h: 24, type: 'solid' },

      // Stepped solid flanks
      { id: 'step-west', x: 162, y: 426, w: 112, h: 22, type: 'solid' },
      { id: 'step-east', x: 1006, y: 426, w: 112, h: 22, type: 'solid' },

      // Cycling fading marginalia ink bridges connecting the tiers
      makeFading({
        id: 'fade-west-bridge',
        x: 342,
        y: 454,
        w: 114,
        h: 20,
        solidDuration: solidDur,
        warningDuration: warnDur,
        fadedDuration: fadedDur,
        phase: 0
      }),
      makeFading({
        id: 'fade-center-low',
        x: 583,
        y: 468,
        w: 114,
        h: 20,
        solidDuration: solidDur,
        warningDuration: warnDur,
        fadedDuration: fadedDur,
        phase: 1.4
      }),
      makeFading({
        id: 'fade-east-bridge',
        x: 824,
        y: 454,
        w: 114,
        h: 20,
        solidDuration: solidDur,
        warningDuration: warnDur,
        fadedDuration: fadedDur,
        phase: 2.8
      })
    ];

    /* Three concentric overhead astrolabe puzzle rings:
       R1 <- B1/C1
       R2 <- differential sum across R1, B2/C2, and R3 (all three barges!)
       R3 <- B3/C3 */
    var r1 = createPuzzleRing({
      id: 'R1',
      x: 330,
      y: 170,
      radius: 54,
      angle: -Math.PI,
      targetAngle: 0,
      alignTolerance: 0.14,
      autoLock: false,
      label: 'R1 · B1',
      platforms: [
        { id: 'r1-p1', angle: 0, w: 66, h: 16, radiusOffset: 13 }
      ]
    });
    r1.startOffset = -Math.PI;
    r1.sources = [{ bargeId: 'B1', capstanId: 'C1', weight: 1 }];

    var r3 = createPuzzleRing({
      id: 'R3',
      x: 950,
      y: 170,
      radius: 54,
      angle: Math.PI,
      targetAngle: 0,
      alignTolerance: 0.14,
      autoLock: false,
      label: 'R3 · B3',
      platforms: [
        { id: 'r3-p1', angle: 0, w: 66, h: 16, radiusOffset: 13 }
      ]
    });
    r3.startOffset = Math.PI;
    r3.sources = [{ bargeId: 'B3', capstanId: 'C3', weight: 1 }];

    var r2 = createPuzzleRing({
      id: 'R2',
      x: 640,
      y: 158,
      radius: 66,
      angle: Math.PI * 1.5,
      targetAngle: 0,
      alignTolerance: 0.14,
      autoLock: false,
      differential: true,
      label: 'R2 · Σ(R1·B2·R3)',
      platforms: [
        { id: 'r2-p1', angle: 0, w: 72, h: 16, radiusOffset: 14 },
        { id: 'r2-p2', angle: Math.PI, w: 72, h: 16, radiusOffset: 14 }
      ]
    });
    r2.startOffset = Math.PI * 1.5;
    r2.sources = [
      { ringId: 'R1', weight: 0.34 },
      { bargeId: 'B2', capstanId: 'C2', weight: 0.32 },
      { ringId: 'R3', weight: 0.34 }
    ];

    var rings = [r1, r2, r3];

    /* Dashed animated momentum couplings linking capstans, outer rings, and differential R2 */
    var couplings = [
      {
        id: 'cp-c1-r1',
        from: { x: capstans[0].x, y: capstans[0].y },
        to: { x: r1.x - r1.radius, y: r1.y + 8 },
        capstanId: 'C1',
        bargeId: 'B1',
        toRingId: 'R1',
        label: 'C1 → R1'
      },
      {
        id: 'cp-c3-r3',
        from: { x: capstans[2].x, y: capstans[2].y },
        to: { x: r3.x + r3.radius, y: r3.y + 8 },
        capstanId: 'C3',
        bargeId: 'B3',
        toRingId: 'R3',
        label: 'C3 → R3'
      },
      {
        id: 'cp-r1-r2',
        from: { x: r1.x + r1.radius, y: r1.y },
        to: { x: r2.x - r2.radius, y: r2.y },
        fromRingId: 'R1',
        toRingId: 'R2',
        label: 'Σ 34%'
      },
      {
        id: 'cp-c2-r2',
        from: { x: capstans[1].x, y: capstans[1].y },
        to: { x: r2.x - 16, y: r2.y + r2.radius },
        capstanId: 'C2',
        bargeId: 'B2',
        toRingId: 'R2',
        label: 'Σ 32%'
      },
      {
        id: 'cp-r3-r2',
        from: { x: r3.x - r3.radius, y: r3.y },
        to: { x: r2.x + r2.radius, y: r2.y },
        fromRingId: 'R3',
        toRingId: 'R2',
        label: 'Σ 34%'
      }
    ];

    /* Patrolling ink serpents & pulsing wisps */
    var hazards = [
      {
        id: 'H1',
        type: 'serpent',
        x: 520,
        y: 344,
        w: 64,
        h: 24,
        minX: 468,
        maxX: 790,
        vx: 68,
        dir: 1,
        phase: 0
      },
      {
        id: 'H2',
        type: 'wisp',
        x: 240,
        y: 332,
        r: 17,
        baseX: 240,
        baseY: 332,
        ampX: 0,
        ampY: 56,
        speed: 1.7,
        phase: 0.8
      },
      {
        id: 'H3',
        type: 'wisp',
        x: 1040,
        y: 332,
        r: 17,
        baseX: 1040,
        baseY: 332,
        ampX: 0,
        ampY: 56,
        speed: 1.85,
        phase: 2.3
      }
    ];

    var hCount = typeof opts.hazardCount === 'number' ? opts.hazardCount : meta.hazardCount || 3;
    if (hCount >= 4) {
      hazards.push({
        id: 'H4',
        type: 'wisp',
        x: 640,
        y: 268,
        r: 16,
        baseX: 640,
        baseY: 268,
        ampX: 82,
        ampY: 0,
        speed: 1.45,
        phase: 1.9
      });
    }

    var level = {
      width: 1280,
      height: 720,
      meta: meta,
      layout: 'triple-aqueduct',
      spawn: { x: 76, y: 482 },
      platforms: platforms,
      canals: canals,
      barges: barges,
      moorings: moorings,
      capstans: capstans,
      rings: rings,
      couplings: couplings,
      hazards: hazards,
      syncCouplings: function () {
        return syncCouplings(this);
      },
      getAllPlatformRects: function () {
        var list = [];
        for (var p = 0; p < this.platforms.length; p++) {
          list.push(getPlatformRect(this.platforms[p]));
        }
        for (var rg = 0; rg < this.rings.length; rg++) {
          var ringRects = this.rings[rg].getPlatformRects();
          for (var rr = 0; rr < ringRects.length; rr++) {
            list.push(ringRects[rr]);
          }
        }
        return list;
      }
    };

    syncCouplings(level);
    return level;
  }

  /**
   * Builds any folio level (0..9) using the matching architecture builder.
   * Folios I–VIII -> buildStandardTwoCapstan()
   * Folios IX–X   -> buildTripleAqueduct()
   *
   * @param {number} index - 0..9
   * @param {Object} [options]
   * @returns {Object}
   */
  function buildLevel(index, options) {
    var meta = resolveMeta(index);
    if (meta.index >= 8) {
      return buildTripleAqueduct(meta, options);
    }
    return buildStandardTwoCapstan(meta, options);
  }

  // Export onto shared namespace
  NS.LEVEL_META = LEVEL_META;
  NS.createPuzzleRing = createPuzzleRing;
  NS.getPlatformRect = getPlatformRect;
  NS.makeFading = makeFading;
  NS.updateFading = updateFading;
  NS.syncCouplings = syncCouplings;
  NS.buildStandardTwoCapstan = buildStandardTwoCapstan;
  NS.buildTripleAqueduct = buildTripleAqueduct;
  NS.buildLevel = buildLevel;
  NS.Levels = NS.Levels || {};
  NS.Levels.LEVEL_META = LEVEL_META;
  NS.Levels.createPuzzleRing = createPuzzleRing;
  NS.Levels.getPlatformRect = getPlatformRect;
  NS.Levels.makeFading = makeFading;
  NS.Levels.updateFading = updateFading;
  NS.Levels.syncCouplings = syncCouplings;
  NS.Levels.buildStandardTwoCapstan = buildStandardTwoCapstan;
  NS.Levels.buildTripleAqueduct = buildTripleAqueduct;
  NS.Levels.buildLevel = buildLevel;
})(window);
