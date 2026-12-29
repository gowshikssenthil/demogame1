/* ==========================================================================
   Chronicle Capstan — Illuminated-Manuscript Palette, Parchment Cache & Helpers
   Classic script (works via file:// and HTTP servers).
   Exposed at: window.ChronicleCapstan.{ PALETTE, createParchmentCache, drawGearTeeth, Sprites }
   ========================================================================== */

(function (global) {
  'use strict';

  var NS = (global.ChronicleCapstan = global.ChronicleCapstan || {});

  /**
   * Core illuminated-manuscript color palette.
   * Flat color strings so any entry can be assigned straight to fillStyle/strokeStyle.
   */
  var PALETTE = {
    // Aged vellum / parchment
    vellumHighlight: '#fcf5e3',
    vellumLight: '#f6ebd0',
    vellum: '#eedcb2',
    vellumMid: '#e1c995',
    vellumDark: '#c9aa6e',
    vellumEdge: '#a8874e',

    // Iron-gall ink
    inkDeep: '#1a110a',
    ink: '#2b1c11',
    inkSoft: '#5a4129',
    inkMuted: 'rgba(43, 28, 17, 0.45)',
    inkFaint: 'rgba(43, 28, 17, 0.16)',
    inkRule: 'rgba(112, 78, 42, 0.22)',

    // Vermilion / rubric red
    vermilionLight: '#e0533c',
    vermilion: '#bd3321',
    vermilionDeep: '#7f1b12',
    vermilionTint: 'rgba(189, 51, 33, 0.18)',

    // Burnished gold leaf
    goldHighlight: '#f8e49c',
    gold: '#d4a333',
    goldAntique: '#b08020',
    goldDeep: '#755110',
    goldGlow: 'rgba(248, 228, 156, 0.38)',

    // Lapis lazuli ultramarine
    lapisFoam: '#d9e6f6',
    lapisLight: '#3d6fb8',
    lapis: '#1f4485',
    lapisDeep: '#122952',

    // Emerald / verdigris
    emeraldLight: '#369969',
    emerald: '#1d6b46',
    emeraldDeep: '#0f3d28',
    emeraldGlow: 'rgba(54, 153, 105, 0.3)',

    // Supporting materials
    brassLight: '#ecd07a',
    brass: '#be9132',
    brassDark: '#6b4b14',
    woodLight: '#9c6e44',
    wood: '#6f4826',
    woodDark: '#422813'
  };

  /**
   * Fast deterministic PRNG so cached paper grain and vines are stable.
   * @param {number} seed
   * @returns {function(): number}
   */
  function createRng(seed) {
    var s = seed >>> 0;
    return function () {
      s += 0x6d2b79f5;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Draws a single ornamental vine curl with inked leaves and gold berry buds.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x - Anchor x
   * @param {number} y - Anchor y
   * @param {number} dirX - Horizontal mirror (1 or -1)
   * @param {number} dirY - Vertical mirror (1 or -1)
   * @param {number} length - Span along primary axis
   * @param {boolean} vertical - True to grow vertically along side margins
   */
  function drawMarginaliaVine(ctx, x, y, dirX, dirY, length, vertical) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dirX, dirY);
    if (vertical) {
      ctx.rotate(Math.PI / 2);
    }

    var waves = Math.max(2, Math.round(length / 78));
    var step = length / waves;

    // Main sepia ink stem tapering out into the margin
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (var i = 0; i < waves; i++) {
      var x0 = i * step;
      var x1 = x0 + step * 0.5;
      var x2 = x0 + step;
      var amp = (i % 2 === 0 ? 1 : -1) * (6.5 - (i / waves) * 2.2);
      ctx.quadraticCurveTo(x1, amp, x2, 0);
    }
    var stemGrad = ctx.createLinearGradient(0, 0, length, 0);
    stemGrad.addColorStop(0, 'rgba(43, 28, 17, 0.72)');
    stemGrad.addColorStop(0.65, 'rgba(90, 65, 41, 0.42)');
    stemGrad.addColorStop(1, 'rgba(90, 65, 41, 0.08)');
    ctx.strokeStyle = stemGrad;
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Alternating leaves, small spirals, and gold-leaf buds along the stem
    for (var j = 0; j < waves; j++) {
      var fade = Math.max(0.18, 1 - (j / (waves + 0.5)) * 0.8);
      var lx = (j + 0.5) * step;
      var side = j % 2 === 0 ? 1 : -1;
      var ly = side * 3.5;

      // Fine curling tendril
      ctx.save();
      ctx.translate(lx, ly);
      ctx.scale(1, side);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(10, 8, 18, 2, 13, -4);
      ctx.strokeStyle = 'rgba(72, 50, 30, ' + (fade * 0.58).toFixed(3) + ')';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Botanical leaf (soft emerald wash with ink outline)
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.quadraticCurveTo(4, -9.5, 13, -2);
      ctx.quadraticCurveTo(4, 3.5, -4, 0);
      ctx.fillStyle =
        j % 3 === 0
          ? 'rgba(29, 107, 70, ' + (fade * 0.52).toFixed(3) + ')'
          : 'rgba(124, 96, 48, ' + (fade * 0.34).toFixed(3) + ')';
      ctx.fill();
      ctx.strokeStyle = 'rgba(43, 28, 17, ' + (fade * 0.65).toFixed(3) + ')';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Occasional gilded berry dot
      if (j % 2 === 0) {
        ctx.beginPath();
        ctx.arc(14.5, -4.5, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(212, 163, 51, ' + (fade * 0.85).toFixed(3) + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(117, 81, 16, ' + (fade * 0.65).toFixed(3) + ')';
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Draws an illuminated corner medallion (quatrefoil rosette in gold, lapis, vermilion & ink).
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} cx
   * @param {number} cy
   * @param {number} radius
   * @param {number} cornerIndex - 0..3 for alternating jewel accents
   */
  function drawCornerMedallion(ctx, cx, cy, radius, cornerIndex) {
    ctx.save();
    ctx.translate(cx, cy);

    // Outer scalloped parchment backing
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.18, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.vellumLight;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Vermilion outer rubricated ring
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.0, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.vermilion;
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldDeep;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Burnished gold-leaf rosette petals (4 cardinal + 4 diagonal)
    ctx.fillStyle = PALETTE.gold;
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 0.9;
    for (var i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      var petalLen = i % 2 === 0 ? radius * 0.88 : radius * 0.62;
      var petalW = i % 2 === 0 ? radius * 0.28 : radius * 0.22;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(petalW, -petalLen * 0.52, 0, -petalLen);
      ctx.quadraticCurveTo(-petalW, -petalLen * 0.52, 0, 0);
      ctx.fillStyle = i % 2 === 0 ? PALETTE.goldHighlight : PALETTE.gold;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Jewel center (alternating lapis lazuli & emerald)
    var jewelMain = cornerIndex % 2 === 0 ? PALETTE.lapis : PALETTE.emerald;
    var jewelHi = cornerIndex % 2 === 0 ? PALETTE.lapisLight : PALETTE.emeraldLight;
    var jewelR = radius * 0.4;
    var grad = ctx.createRadialGradient(-jewelR * 0.28, -jewelR * 0.28, 1, 0, 0, jewelR);
    grad.addColorStop(0, jewelHi);
    grad.addColorStop(1, jewelMain);

    ctx.beginPath();
    ctx.arc(0, 0, jewelR, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldHighlight;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Tiny gold star pinpoint
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.5, radius * 0.12), 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.goldHighlight;
    ctx.fill();

    ctx.restore();
  }

  /**
   * Pre-renders an illuminated parchment folio surface to an offscreen canvas.
   * Includes:
   * - Aged vellum wash, spine crease & vignette
   * - Paper grain (mottling, stippled flecks & organic fibers)
   * - Subtle calligraphy ruling lines
   * - Double rubricated vermilion & ink borders with gold-leaf inlay
   * - Four ornate corner medallions
   * - Symmetrical marginalia vines
   *
   * @param {number} [width=1280]
   * @param {number} [height=720]
   * @returns {HTMLCanvasElement}
   */
  function createParchmentCache(width, height) {
    var w = Math.max(320, Math.floor(Number(width) || 1280));
    var h = Math.max(180, Math.floor(Number(height) || 720));

    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    var rng = createRng(1384271 + w * 17 + h * 31);

    /* 1. Base vellum radial wash */
    var bgGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.44,
      Math.min(w, h) * 0.08,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.66
    );
    bgGrad.addColorStop(0, PALETTE.vellumHighlight);
    bgGrad.addColorStop(0.52, PALETTE.vellumLight);
    bgGrad.addColorStop(0.84, PALETTE.vellum);
    bgGrad.addColorStop(1, PALETTE.vellumDark);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    /* 2. Soft organic parchment aging mottling clouds */
    for (var c = 0; c < 18; c++) {
      var mx = rng() * w;
      var my = rng() * h;
      var mr = 65 + rng() * 190;
      var warm = c % 2 === 0;
      var mGrad = ctx.createRadialGradient(mx, my, mr * 0.05, mx, my, mr);
      mGrad.addColorStop(
        0,
        warm ? 'rgba(255, 250, 232, 0.14)' : 'rgba(168, 132, 74, 0.07)'
      );
      mGrad.addColorStop(1, 'rgba(168, 132, 74, 0)');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 3. Paper grain: fine stipple flecks & cotton/vellum fibers */
    var speckCount = Math.min(2800, Math.floor((w * h) / 360));
    for (var s = 0; s < speckCount; s++) {
      var sx = rng() * w;
      var sy = rng() * h;
      var sr = 0.45 + rng() * 1.15;
      var darkSpeck = rng() > 0.34;
      var alpha = darkSpeck ? 0.025 + rng() * 0.05 : 0.04 + rng() * 0.06;
      ctx.fillStyle = darkSpeck
        ? 'rgba(92, 62, 30, ' + alpha.toFixed(3) + ')'
        : 'rgba(255, 250, 234, ' + alpha.toFixed(3) + ')';
      ctx.fillRect(sx, sy, sr, sr);
    }

    ctx.lineCap = 'round';
    var fiberCount = Math.min(420, Math.floor((w * h) / 2400));
    for (var f = 0; f < fiberCount; f++) {
      var fx = rng() * w;
      var fy = rng() * h;
      var flen = 5 + rng() * 14;
      var ang = (rng() - 0.5) * 0.8 + (rng() > 0.5 ? 0 : Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(ang) * flen, fy + Math.sin(ang) * flen);
      ctx.strokeStyle =
        rng() > 0.4
          ? 'rgba(128, 92, 48, ' + (0.028 + rng() * 0.032).toFixed(3) + ')'
          : 'rgba(255, 252, 240, ' + (0.06 + rng() * 0.05).toFixed(3) + ')';
      ctx.lineWidth = 0.65;
      ctx.stroke();
    }

    /* 4. Subtle central folio crease / gutter shadow */
    var creaseGrad = ctx.createLinearGradient(w * 0.5 - 22, 0, w * 0.5 + 22, 0);
    creaseGrad.addColorStop(0, 'rgba(98, 68, 32, 0)');
    creaseGrad.addColorStop(0.46, 'rgba(98, 68, 32, 0.055)');
    creaseGrad.addColorStop(0.5, 'rgba(255, 250, 236, 0.14)');
    creaseGrad.addColorStop(0.55, 'rgba(98, 68, 32, 0.045)');
    creaseGrad.addColorStop(1, 'rgba(98, 68, 32, 0)');
    ctx.fillStyle = creaseGrad;
    ctx.fillRect(w * 0.5 - 22, 0, 44, h);

    /* 5. Calligraphy ruling lines inside the folio body */
    var outerPad = Math.round(Math.min(w, h) * 0.032);
    var innerPad = outerPad + 12;
    var ruleTop = innerPad + 28;
    var ruleBottom = h - innerPad - 22;
    var ruleLeft = innerPad + 22;
    var ruleRight = w - innerPad - 22;
    var lineSpacing = 28;

    ctx.save();
    ctx.strokeStyle = PALETTE.inkRule;
    ctx.lineWidth = 0.75;
    for (var ry = ruleTop; ry <= ruleBottom; ry += lineSpacing) {
      ctx.beginPath();
      ctx.moveTo(ruleLeft, ry + 0.5);
      ctx.lineTo(ruleRight, ry + 0.5);
      ctx.stroke();
    }

    // Double vertical scriptorium bounding rules
    ctx.strokeStyle = 'rgba(189, 51, 33, 0.14)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(ruleLeft + 0.5, innerPad + 6);
    ctx.lineTo(ruleLeft + 0.5, h - innerPad - 6);
    ctx.moveTo(ruleRight + 0.5, innerPad + 6);
    ctx.lineTo(ruleRight + 0.5, h - innerPad - 6);
    ctx.stroke();

    // Faint prick marks along vertical guide margins
    ctx.fillStyle = 'rgba(90, 65, 41, 0.25)';
    for (var py = ruleTop; py <= ruleBottom; py += lineSpacing * 2) {
      ctx.fillRect(ruleLeft - 8, py - 0.5, 2, 1.5);
      ctx.fillRect(ruleRight + 6, py - 0.5, 2, 1.5);
    }
    ctx.restore();

    /* 6. Edge aging vignette (warm burnt umber) */
    var vig = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      Math.min(w, h) * 0.36,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.74
    );
    vig.addColorStop(0, 'rgba(72, 46, 20, 0)');
    vig.addColorStop(1, 'rgba(72, 46, 20, 0.24)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    /* 7. Double rubricated borders with gold-leaf inlay & iron-gall rules */
    ctx.save();
    // Subtle gold inlay band between the two rubricated lines
    ctx.strokeStyle = 'rgba(212, 163, 51, 0.48)';
    ctx.lineWidth = 6;
    ctx.strokeRect(outerPad + 6, outerPad + 6, w - (outerPad + 6) * 2, h - (outerPad + 6) * 2);

    // Outer vermilion rubricated border
    ctx.strokeStyle = PALETTE.vermilion;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(outerPad + 0.5, outerPad + 0.5, w - outerPad * 2 - 1, h - outerPad * 2 - 1);

    // Outer fine iron-gall outline
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(outerPad - 3.5, outerPad - 3.5, w - (outerPad - 3.5) * 2, h - (outerPad - 3.5) * 2);

    // Inner vermilion rubricated border
    ctx.strokeStyle = PALETTE.vermilionDeep;
    ctx.lineWidth = 1.9;
    ctx.strokeRect(innerPad + 0.5, innerPad + 0.5, w - innerPad * 2 - 1, h - innerPad * 2 - 1);

    // Inner iron-gall hairline
    ctx.strokeStyle = PALETTE.inkSoft;
    ctx.lineWidth = 0.85;
    ctx.strokeRect(innerPad + 3.5, innerPad + 3.5, w - (innerPad + 3.5) * 2, h - (innerPad + 3.5) * 2);
    ctx.restore();

    /* 8. Marginalia vines blooming from all four corners along the borders */
    var medX = outerPad + 6;
    var medY = outerPad + 6;
    var hSpan = Math.min(280, w * 0.24);
    var vSpan = Math.min(180, h * 0.26);

    // Top margin vines
    drawMarginaliaVine(ctx, medX + 20, outerPad - 6, 1, -1, hSpan, false);
    drawMarginaliaVine(ctx, w - medX - 20, outerPad - 6, -1, -1, hSpan, false);
    // Bottom margin vines
    drawMarginaliaVine(ctx, medX + 20, h - outerPad + 6, 1, 1, hSpan, false);
    drawMarginaliaVine(ctx, w - medX - 20, h - outerPad + 6, -1, 1, hSpan, false);
    // Side margin vines
    drawMarginaliaVine(ctx, outerPad - 6, medY + 20, -1, 1, vSpan, true);
    drawMarginaliaVine(ctx, w - outerPad + 6, medY + 20, 1, 1, vSpan, true);
    drawMarginaliaVine(ctx, outerPad - 6, h - medY - 20, -1, -1, vSpan, true);
    drawMarginaliaVine(ctx, w - outerPad + 6, h - medY - 20, 1, -1, vSpan, true);

    // Tiny subtle inner corner flourishes inside the ruled frame
    drawMarginaliaVine(ctx, innerPad + 22, innerPad + 14, 1, 1, Math.min(140, w * 0.12), false);
    drawMarginaliaVine(ctx, w - innerPad - 22, innerPad + 14, -1, 1, Math.min(140, w * 0.12), false);

    /* 9. Four ornate corner medallions */
    var medRadius = Math.max(14, Math.min(22, Math.round(Math.min(w, h) * 0.028)));
    drawCornerMedallion(ctx, medX, medY, medRadius, 0);
    drawCornerMedallion(ctx, w - medX, medY, medRadius, 1);
    drawCornerMedallion(ctx, w - medX, h - medY, medRadius, 2);
    drawCornerMedallion(ctx, medX, h - medY, medRadius, 3);

    return canvas;
  }

  /**
   * Reusable helper to trace and draw interlocking mechanical gear teeth.
   *
   * Supports positional arguments:
   *   drawGearTeeth(ctx, x, y, outerRadius, innerRadius, teeth, rotation, options)
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x - Center X
   * @param {number} y - Center Y
   * @param {number} outerRadius - Tip radius of gear teeth
   * @param {number} innerRadius - Root radius of gear rim
   * @param {number} [teeth=12] - Number of teeth
   * @param {number} [rotation=0] - Rotation angle in radians
   * @param {Object} [options] - Styling and structural options
   * @param {string} [options.fill=PALETTE.brass] - Gear body fill color
   * @param {string} [options.stroke=PALETTE.ink] - Ink outline color
   * @param {string} [options.highlight=PALETTE.goldHighlight] - Rim bevel highlight
   * @param {number} [options.lineWidth=1.8] - Outline stroke width
   * @param {number} [options.toothTipRatio=0.38] - Angular width of tooth tip vs pitch
   * @param {number} [options.toothBaseRatio=0.58] - Angular width of tooth base vs pitch
   * @param {number} [options.boreRadius] - Optional inner center hole radius
   * @param {number} [options.spokeCount=0] - Optional cutout spokes inside the gear rim
   * @param {boolean} [options.rivets=false] - Optional decorative rivets around the rim
   * @param {boolean} [options.pathOnly=false] - Only trace the outer tooth path without fill/stroke
   */
  function drawGearTeeth(ctx, x, y, outerRadius, innerRadius, teeth, rotation, options) {
    if (!ctx) return;

    var count = Math.max(4, Math.floor(Number(teeth) || 12));
    var rOuter = Math.max(6, Number(outerRadius) || 40);
    var rInner = Math.max(2, Math.min(rOuter - 1, Number(innerRadius) || rOuter * 0.78));
    var angle = Number(rotation) || 0;
    var opts = options || {};

    var step = (Math.PI * 2) / count;
    var baseHalf = step * ((typeof opts.toothBaseRatio === 'number' ? opts.toothBaseRatio : 0.58) * 0.5);
    var tipHalf = step * ((typeof opts.toothTipRatio === 'number' ? opts.toothTipRatio : 0.38) * 0.5);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Outer gear tooth profile path
    ctx.beginPath();
    for (var i = 0; i < count; i++) {
      var a = i * step;
      var a0 = a - baseHalf;
      var a1 = a - tipHalf;
      var a2 = a + tipHalf;
      var a3 = a + baseHalf;

      if (i === 0) {
        ctx.moveTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
      } else {
        ctx.lineTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
      }
      ctx.lineTo(Math.cos(a1) * rOuter, Math.sin(a1) * rOuter);
      ctx.lineTo(Math.cos(a2) * rOuter, Math.sin(a2) * rOuter);
      ctx.lineTo(Math.cos(a3) * rInner, Math.sin(a3) * rInner);
    }
    ctx.closePath();

    if (opts.pathOnly) {
      ctx.restore();
      return;
    }

    // Optional fill
    var fill = opts.fill !== undefined ? opts.fill : PALETTE.brass;
    var stroke = opts.stroke !== undefined ? opts.stroke : PALETTE.ink;
    var lineWidth = typeof opts.lineWidth === 'number' ? opts.lineWidth : 1.8;

    // Carve optional spokes & bore with even-odd rule
    var boreR =
      typeof opts.boreRadius === 'number'
        ? Math.max(0, Math.min(rInner * 0.72, opts.boreRadius))
        : 0;
    var spokeCount = Math.max(0, Math.floor(Number(opts.spokeCount) || 0));

    if (spokeCount >= 3 && rInner > 16) {
      var rimInnerR = rInner * 0.76;
      var hubOuterR = Math.max(boreR + 4, rInner * 0.34);
      if (rimInnerR > hubOuterR + 4) {
        var spokeStep = (Math.PI * 2) / spokeCount;
        var gapHalf = spokeStep * 0.32;
        for (var sp = 0; sp < spokeCount; sp++) {
          var sa = sp * spokeStep;
          ctx.moveTo(
            Math.cos(sa - gapHalf) * rimInnerR,
            Math.sin(sa - gapHalf) * rimInnerR
          );
          ctx.arc(0, 0, rimInnerR, sa - gapHalf, sa + gapHalf, false);
          ctx.lineTo(
            Math.cos(sa + gapHalf) * hubOuterR,
            Math.sin(sa + gapHalf) * hubOuterR
          );
          ctx.arc(0, 0, hubOuterR, sa + gapHalf, sa - gapHalf, true);
          ctx.closePath();
        }
      }
    }

    if (boreR > 0) {
      ctx.moveTo(boreR, 0);
      ctx.arc(0, 0, boreR, 0, Math.PI * 2, true);
      ctx.closePath();
    }

    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill('evenodd');
    }

    if (stroke && lineWidth > 0) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    // Subtle inner bevel ring
    if (opts.highlight !== null && rInner > 10) {
      ctx.beginPath();
      ctx.arc(0, 0, rInner * 0.88, 0, Math.PI * 2);
      ctx.strokeStyle = opts.highlight || PALETTE.goldHighlight;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = Math.max(1, lineWidth * 0.6);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Optional decorative brass rivets around rim
    if (opts.rivets && rInner > 16) {
      var rivetCount = Math.min(count, Math.max(4, Math.floor(count / 2)));
      var rivetR = rInner * 0.87;
      var rivetSize = Math.max(1.4, Math.min(3.2, rInner * 0.06));
      for (var rv = 0; rv < rivetCount; rv++) {
        var ra = (rv * Math.PI * 2) / rivetCount;
        ctx.beginPath();
        ctx.arc(Math.cos(ra) * rivetR, Math.sin(ra) * rivetR, rivetSize, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.goldHighlight;
        ctx.fill();
        ctx.strokeStyle = PALETTE.brassDark;
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // Export onto shared namespace
  NS.PALETTE = PALETTE;
  NS.createParchmentCache = createParchmentCache;
  NS.drawGearTeeth = drawGearTeeth;
  NS.Sprites = NS.Sprites || {};
  NS.Sprites.PALETTE = PALETTE;
  NS.Sprites.createParchmentCache = createParchmentCache;
  NS.Sprites.drawGearTeeth = drawGearTeeth;
})(window);
