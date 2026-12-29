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

  // Export onto shared namespace
  NS.LEVEL_META = LEVEL_META;
  NS.createPuzzleRing = createPuzzleRing;
  NS.getPlatformRect = getPlatformRect;
  NS.makeFading = makeFading;
  NS.updateFading = updateFading;
  NS.Levels = NS.Levels || {};
  NS.Levels.LEVEL_META = LEVEL_META;
  NS.Levels.createPuzzleRing = createPuzzleRing;
  NS.Levels.getPlatformRect = getPlatformRect;
  NS.Levels.makeFading = makeFading;
  NS.Levels.updateFading = updateFading;
})(window);
