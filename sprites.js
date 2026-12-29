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

  /**
   * Traces a rounded rectangle path cleanly across all browsers.
   */
  function roundedRectPath(ctx, x, y, w, h, r) {
    var radius = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  /**
   * Renders a platform ledge:
   * - Solid gilded masonry platform (default)
   * - Cycling fading marginalia ink ledge (solid ink, warning flicker + countdown bar,
   *   and dashed intangible ghost state)
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {Object} plat - { x, y, w, h, type?, fading?, state?, countdown?, progress?, solid?, active? }
   * @param {number} [time=0] - Elapsed time in seconds for subtle flicker/pulse animations
   */
  function drawPlatform(ctx, plat, time) {
    if (!ctx || !plat) return;

    var x = Number(plat.x) || 0;
    var y = Number(plat.y) || 0;
    var w = Math.max(8, Number(plat.w !== undefined ? plat.w : plat.width) || 120);
    var h = Math.max(8, Number(plat.h !== undefined ? plat.h : plat.height) || 24);
    var t = Number(time) || 0;

    var isMarginalia =
      Boolean(plat.fading) ||
      plat.type === 'ink' ||
      plat.type === 'marginalia' ||
      plat.type === 'fading';

    ctx.save();

    if (isMarginalia) {
      // Determine ledge phase: 'solid' | 'warning' | 'ghost'
      var state = plat.state;
      if (!state) {
        if (plat.solid === false || plat.active === false) {
          state = 'ghost';
        } else if (plat.warning) {
          state = 'warning';
        } else {
          state = 'solid';
        }
      }

      if (state === 'ghost') {
        // Dashed intangible ghost outline
        ctx.save();
        var respawn =
          typeof plat.respawnProgress === 'number'
            ? Math.max(0, Math.min(1, plat.respawnProgress))
            : null;
        var ghostPulse = 0.36 + 0.1 * Math.sin(t * 4.2 + x * 0.03);
        ctx.globalAlpha = ghostPulse;

        roundedRectPath(ctx, x, y, w, h, 4);
        ctx.fillStyle = 'rgba(43, 28, 17, 0.06)';
        ctx.fill();

        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -t * 14;
        ctx.strokeStyle = PALETTE.inkSoft;
        ctx.lineWidth = 1.75;
        ctx.stroke();
        ctx.setLineDash([]);

        // Faint quill wisps at corners so ghost ledges stay readable
        ctx.beginPath();
        ctx.moveTo(x - 4, y + h * 0.5);
        ctx.quadraticCurveTo(x - 10, y + h * 0.15, x - 3, y - 3);
        ctx.moveTo(x + w + 4, y + h * 0.5);
        ctx.quadraticCurveTo(x + w + 10, y + h * 0.15, x + w + 3, y - 3);
        ctx.strokeStyle = 'rgba(90, 65, 41, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Subtle refill bar if timer progress is supplied
        if (respawn !== null && respawn > 0) {
          ctx.globalAlpha = 0.55;
          var barPad = 5;
          var barW = Math.max(0, (w - barPad * 2) * respawn);
          ctx.fillStyle = PALETTE.inkMuted;
          ctx.fillRect(x + barPad, y + h - 5, barW, 2.5);
        }
        ctx.restore();
        ctx.restore();
        return;
      }

      var isWarning = state === 'warning';
      var flicker = isWarning ? 0.68 + 0.32 * Math.sin(t * 28 + x * 0.05) : 1;
      var countdown =
        typeof plat.countdown === 'number'
          ? Math.max(0, Math.min(1, plat.countdown))
          : typeof plat.progress === 'number'
            ? Math.max(0, Math.min(1, plat.progress))
            : isWarning
              ? 0.5
              : 1;

      ctx.globalAlpha = flicker;

      // Soft ink smear shadow
      ctx.fillStyle = 'rgba(26, 17, 10, 0.16)';
      roundedRectPath(ctx, x + 2, y + 4, w, h, 4);
      ctx.fill();

      // Solid iron-gall ink ledge body
      var inkGrad = ctx.createLinearGradient(x, y, x, y + h);
      if (isWarning) {
        inkGrad.addColorStop(0, '#4e261f');
        inkGrad.addColorStop(0.55, PALETTE.ink);
        inkGrad.addColorStop(1, PALETTE.vermilionDeep);
      } else {
        inkGrad.addColorStop(0, '#443020');
        inkGrad.addColorStop(0.45, PALETTE.ink);
        inkGrad.addColorStop(1, PALETTE.inkDeep);
      }
      roundedRectPath(ctx, x, y, w, h, 4);
      ctx.fillStyle = inkGrad;
      ctx.fill();

      // Crisp border (shifts vermilion during warning flicker)
      ctx.strokeStyle = isWarning ? PALETTE.vermilionLight : PALETTE.goldAntique;
      ctx.lineWidth = isWarning ? 2 : 1.4;
      ctx.stroke();

      // Dotted gilded top calligraphy line
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 3.5);
      ctx.lineTo(x + w - 6, y + 3.5);
      ctx.strokeStyle = isWarning ? PALETTE.vermilionLight : PALETTE.goldHighlight;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();

      // Tiny marginalia vine tendrils curling off both sides
      ctx.beginPath();
      ctx.moveTo(x, y + 6);
      ctx.quadraticCurveTo(x - 10, y + 1, x - 14, y + 10);
      ctx.moveTo(x + w, y + 6);
      ctx.quadraticCurveTo(x + w + 10, y + 1, x + w + 14, y + 10);
      ctx.strokeStyle = isWarning ? PALETTE.vermilion : PALETTE.ink;
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Countdown bar inset during warning flicker
      if (isWarning) {
        ctx.globalAlpha = 1;
        var pad = 6;
        var trackW = Math.max(4, w - pad * 2);
        var trackH = Math.max(4, Math.min(6, h * 0.28));
        var trackY = y + Math.max(7, (h - trackH) * 0.54);

        ctx.fillStyle = 'rgba(26, 17, 10, 0.78)';
        ctx.fillRect(x + pad, trackY, trackW, trackH);

        var fillGrad = ctx.createLinearGradient(x + pad, trackY, x + pad + trackW, trackY);
        fillGrad.addColorStop(0, PALETTE.vermilionLight);
        fillGrad.addColorStop(1, PALETTE.goldHighlight);
        ctx.fillStyle = fillGrad;
        ctx.fillRect(x + pad, trackY, trackW * countdown, trackH);

        ctx.strokeStyle = 'rgba(248, 228, 156, 0.55)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(x + pad, trackY, trackW, trackH);
      }

      ctx.restore();
      return;
    }

    /* Solid Gilded Masonry Platform */
    // Warm drop shadow on vellum
    ctx.fillStyle = 'rgba(43, 28, 17, 0.18)';
    roundedRectPath(ctx, x + 3, y + 5, w, h, 3);
    ctx.fill();

    // Masonry stone-vellum body
    var stoneGrad = ctx.createLinearGradient(x, y, x, y + h);
    stoneGrad.addColorStop(0, '#e8d7ae');
    stoneGrad.addColorStop(0.28, '#d4bc88');
    stoneGrad.addColorStop(1, '#ae8f59');
    roundedRectPath(ctx, x, y, w, h, 3);
    ctx.fillStyle = stoneGrad;
    ctx.fill();

    // Clip interior masonry joints and hatching
    ctx.save();
    roundedRectPath(ctx, x, y, w, h, 3);
    ctx.clip();

    // Subtle ashlar stone brick lines
    var rowH = Math.max(12, Math.min(20, Math.round(h / Math.max(1, Math.round(h / 16)))));
    ctx.strokeStyle = 'rgba(66, 42, 20, 0.34)';
    ctx.lineWidth = 1;
    for (var ry = y + rowH; ry < y + h - 2; ry += rowH) {
      ctx.beginPath();
      ctx.moveTo(x, ry + 0.5);
      ctx.lineTo(x + w, ry + 0.5);
      ctx.stroke();
    }

    var blockW = 42;
    var rowIdx = 0;
    for (var by = y; by < y + h; by += rowH) {
      var offset = (rowIdx % 2) * (blockW * 0.5);
      for (var bx = x + offset + 18; bx < x + w - 8; bx += blockW) {
        ctx.beginPath();
        ctx.moveTo(bx + 0.5, by);
        ctx.lineTo(bx + 0.5, Math.min(y + h, by + rowH));
        ctx.stroke();
      }
      rowIdx++;
    }

    // Fine nib cross-hatching along lower underside shadow
    ctx.strokeStyle = 'rgba(43, 28, 17, 0.14)';
    ctx.lineWidth = 0.85;
    var hatchTop = Math.max(y + 8, y + h - 10);
    for (var hx = x - 8; hx < x + w + 8; hx += 7) {
      ctx.beginPath();
      ctx.moveTo(hx, y + h);
      ctx.lineTo(hx + 7, hatchTop);
      ctx.stroke();
    }

    // Burnished gold-leaf cornice strip across the top walking surface
    var capH = Math.min(8, Math.max(5, h * 0.28));
    var capGrad = ctx.createLinearGradient(x, y, x, y + capH);
    capGrad.addColorStop(0, PALETTE.goldHighlight);
    capGrad.addColorStop(0.5, PALETTE.gold);
    capGrad.addColorStop(1, PALETTE.goldAntique);
    ctx.fillStyle = capGrad;
    ctx.fillRect(x, y, w, capH);

    // Rubricated vermilion hairline under the gold cap on taller ledges
    if (h >= 22) {
      ctx.fillStyle = 'rgba(189, 51, 33, 0.62)';
      ctx.fillRect(x, y + capH, w, 2);
    }

    ctx.restore();

    // Outer iron-gall ink border
    roundedRectPath(ctx, x, y, w, h, 3);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Corner gilded rivets
    if (w >= 48 && h >= 18) {
      var insetX = 8;
      var rivetY = y + Math.min(h - 6, 13);
      var spots = [x + insetX, x + w - insetX];
      for (var ri = 0; ri < spots.length; ri++) {
        ctx.beginPath();
        ctx.arc(spots[ri], rivetY, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.goldHighlight;
        ctx.fill();
        ctx.strokeStyle = PALETTE.inkDeep;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /**
   * Renders an animated lapis lazuli river canal with undulating wave crests,
   * gilded foam glints, and marching directional current chevrons.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {Object} canal - { x, y, w, h, current?, flow?, dir?, surge? }
   * @param {number} [time=0] - Elapsed time in seconds
   */
  function drawCanal(ctx, canal, time) {
    if (!ctx || !canal) return;

    var x = Number(canal.x) || 0;
    var y = Number(canal.y) || 0;
    var w = Math.max(40, Number(canal.w !== undefined ? canal.w : canal.width) || 520);
    var h = Math.max(28, Number(canal.h !== undefined ? canal.h : canal.height) || 96);
    var t = Number(time) || 0;

    var rawCurrent =
      typeof canal.current === 'number'
        ? canal.current
        : typeof canal.flow === 'number'
          ? canal.flow
          : typeof canal.dir === 'number'
            ? canal.dir
            : 1;
    var dir = rawCurrent < 0 ? -1 : 1;
    var surge =
      typeof canal.surge === 'number' ? Math.max(0, Math.min(1.5, canal.surge)) : 0;
    var flowSpeed = (Math.abs(rawCurrent) > 1.5 ? Math.min(3.5, Math.abs(rawCurrent) / 38) : Math.max(0.4, Math.abs(rawCurrent))) * (1 + surge * 0.65);

    ctx.save();

    // Recessed stone canal basin walls
    ctx.fillStyle = 'rgba(26, 17, 10, 0.24)';
    ctx.fillRect(x - 6, y - 4, w + 12, h + 10);

    // Clip animated lapis water inside canal bounds
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // Deep lapis lazuli body gradient
    var waterGrad = ctx.createLinearGradient(x, y, x, y + h);
    waterGrad.addColorStop(0, PALETTE.lapisLight);
    waterGrad.addColorStop(0.28, PALETTE.lapis);
    waterGrad.addColorStop(0.82, PALETTE.lapisDeep);
    waterGrad.addColorStop(1, '#0b1933');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(x, y, w, h);

    // Animated submerged ribbon currents
    var ribbonCount = Math.max(2, Math.floor(h / 26));
    for (var rb = 0; rb < ribbonCount; rb++) {
      var ry = y + 20 + rb * ((h - 32) / Math.max(1, ribbonCount - 1));
      var phase = t * 2.2 * flowSpeed * dir + rb * 1.9;
      ctx.beginPath();
      for (var wx = 0; wx <= w; wx += 18) {
        var wy = ry + Math.sin(wx * 0.032 - phase) * 3.2;
        if (wx === 0) ctx.moveTo(x + wx, wy);
        else ctx.lineTo(x + wx, wy);
      }
      ctx.strokeStyle =
        rb % 2 === 0
          ? 'rgba(217, 230, 246, 0.2)'
          : 'rgba(248, 228, 156, 0.14)';
      ctx.lineWidth = rb % 2 === 0 ? 2 : 1.25;
      ctx.stroke();
    }

    // Directional current chevrons marching across the canal
    var spacing = 92;
    var travel = (t * 48 * flowSpeed) % spacing;
    var chevY = y + h * 0.56;
    var chevSize = Math.max(8, Math.min(13, h * 0.15));
    var chevCount = Math.ceil(w / spacing) + 2;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (var ci = -1; ci < chevCount; ci++) {
      var cx =
        dir > 0
          ? x + ci * spacing + travel
          : x + w - ci * spacing - travel;
      var bob = Math.sin(t * 3.4 + ci * 0.9) * 2.2;

      // Double layered chevron (subtle ink shadow + luminous ivory/gold stroke)
      ctx.save();
      ctx.translate(cx, chevY + bob);
      ctx.scale(dir, 1);

      for (var pair = 0; pair < 2; pair++) {
        var ox = pair * (chevSize * 0.72) - chevSize * 0.35;
        ctx.beginPath();
        ctx.moveTo(ox - chevSize * 0.48, -chevSize * 0.62);
        ctx.lineTo(ox + chevSize * 0.45, 0);
        ctx.lineTo(ox - chevSize * 0.48, chevSize * 0.62);

        ctx.strokeStyle = 'rgba(11, 25, 51, 0.45)';
        ctx.lineWidth = 4.6;
        ctx.stroke();

        ctx.strokeStyle =
          pair === 1 || surge > 0.2
            ? PALETTE.goldHighlight
            : PALETTE.lapisFoam;
        ctx.lineWidth = 2.4;
        ctx.globalAlpha = pair === 1 ? 0.92 : 0.68;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    // Two undulating top wave-crest ribbons with ivory foam and gold flecks
    for (var wl = 0; wl < 2; wl++) {
      var waveBaseY = y + (wl === 0 ? 7 : 14);
      var waveAmp = wl === 0 ? 3.8 : 2.6;
      var waveFreq = wl === 0 ? 0.055 : 0.042;
      var wavePhase = t * (wl === 0 ? 3.0 : 2.1) * flowSpeed * dir + wl * 1.4;

      ctx.beginPath();
      ctx.moveTo(x - 4, y);
      for (var sx = -4; sx <= w + 4; sx += 12) {
        var sy = waveBaseY + Math.sin(sx * waveFreq - wavePhase) * waveAmp;
        ctx.lineTo(x + sx, sy);
      }
      ctx.lineTo(x + w + 4, y);
      ctx.closePath();
      ctx.fillStyle =
        wl === 0 ? 'rgba(217, 230, 246, 0.32)' : 'rgba(61, 111, 184, 0.45)';
      ctx.fill();

      ctx.beginPath();
      for (var fx = 0; fx <= w; fx += 10) {
        var fy = waveBaseY + Math.sin(fx * waveFreq - wavePhase) * waveAmp;
        if (fx === 0) ctx.moveTo(x + fx, fy);
        else ctx.lineTo(x + fx, fy);
      }
      ctx.strokeStyle = wl === 0 ? PALETTE.lapisFoam : PALETTE.goldHighlight;
      ctx.globalAlpha = wl === 0 ? 0.85 : 0.45;
      ctx.lineWidth = wl === 0 ? 2 : 1.1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Subtle specular gold-leaf wave flecks
    for (var gf = 0; gf < 10; gf++) {
      var gx = x + (((gf * 137 + t * 28 * flowSpeed * dir) % w) + w) % w;
      var gy = y + 14 + ((gf * 29) % Math.max(12, Math.floor(h - 28)));
      var glint = 0.25 + 0.5 * Math.pow(0.5 + 0.5 * Math.sin(t * 4.5 + gf * 1.7), 2);
      ctx.fillStyle = 'rgba(248, 228, 156, ' + glint.toFixed(3) + ')';
      ctx.fillRect(gx, gy, 5, 1.8);
    }

    ctx.restore();

    // Framed gilded & inked canal quay borders
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x, y, w, h);

    // Side quay coping caps (left & right)
    var capW = 6;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x - capW, y - 3, capW, h + 6);
    ctx.fillRect(x + w, y - 3, capW, h + 6);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x - capW, y - 3, capW, h + 6);
    ctx.strokeRect(x + w, y - 3, capW, h + 6);

    ctx.restore();
  }

  /**
   * Renders a pulsing mooring pier post (target berth for the gilded Heavy Barge).
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {Object} target - { x, y, w?, tolerance?, docked?, active?, label? }
   * @param {number} [time=0] - Elapsed time in seconds
   */
  function drawMooringTarget(ctx, target, time) {
    if (!ctx || !target) return;

    var x = Number(target.x) || 0;
    var y = Number(target.y) || 0;
    var docked = Boolean(target.docked || target.complete || target.reached);
    var span = Math.max(
      28,
      Number(target.w !== undefined ? target.w : target.tolerance) || 68
    );
    var t = Number(time) || 0;

    var pulse = 0.5 + 0.5 * Math.sin(t * (docked ? 2.4 : 4.2));
    var ringMain = docked ? PALETTE.emeraldLight : PALETTE.vermilionLight;
    var ringAccent = docked ? PALETTE.goldHighlight : PALETTE.gold;
    var postH = 44;
    var postW = 14;
    var topY = y - postH;

    ctx.save();

    /* 1. Soft horizontal mooring zone ribbon on pier deck / waterline */
    var zoneGrad = ctx.createLinearGradient(x - span * 0.5, y - 6, x + span * 0.5, y - 6);
    zoneGrad.addColorStop(0, 'rgba(248, 228, 156, 0)');
    zoneGrad.addColorStop(
      0.5,
      docked ? 'rgba(54, 153, 105, 0.34)' : 'rgba(224, 83, 60, 0.22)'
    );
    zoneGrad.addColorStop(1, 'rgba(248, 228, 156, 0)');
    ctx.fillStyle = zoneGrad;
    ctx.fillRect(x - span * 0.5, y - 10, span, 12);

    // Bracket ticks showing docking span
    ctx.strokeStyle = docked ? PALETTE.emerald : PALETTE.vermilion;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.55 + pulse * 0.35;
    ctx.beginPath();
    ctx.moveTo(x - span * 0.5, y - 6);
    ctx.lineTo(x - span * 0.5, y + 2);
    ctx.lineTo(x - span * 0.5 + 8, y + 2);
    ctx.moveTo(x + span * 0.5, y - 6);
    ctx.lineTo(x + span * 0.5, y + 2);
    ctx.lineTo(x + span * 0.5 - 8, y + 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    /* 2. Pulsing concentric beacon halos behind the bollard cap */
    for (var hIdx = 0; hIdx < 2; hIdx++) {
      var phase = ((t * (docked ? 0.55 : 0.9) + hIdx * 0.5) % 1);
      var r = 10 + phase * (docked ? 26 : 30);
      ctx.beginPath();
      ctx.arc(x, topY + 6, r, 0, Math.PI * 2);
      ctx.strokeStyle = hIdx === 0 ? ringMain : ringAccent;
      ctx.globalAlpha = (1 - phase) * (docked ? 0.72 : 0.8);
      ctx.lineWidth = 2.4 * (1 - phase * 0.5);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    /* 3. Ground shadow beneath mooring post */
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 1, 14, 4.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(26, 17, 10, 0.28)';
    ctx.fill();

    /* 4. Timber & brass mooring bollard post */
    // Horizontal cross-cleat bar
    roundedRectPath(ctx, x - 14, topY + 13, 28, 6, 2.5);
    ctx.fillStyle = PALETTE.brass;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Main oak post shaft
    var shaftGrad = ctx.createLinearGradient(x - postW * 0.5, topY, x + postW * 0.5, topY);
    shaftGrad.addColorStop(0, PALETTE.woodLight);
    shaftGrad.addColorStop(0.5, PALETTE.wood);
    shaftGrad.addColorStop(1, PALETTE.woodDark);
    roundedRectPath(ctx, x - postW * 0.5, topY + 4, postW, postH - 2, 3);
    ctx.fillStyle = shaftGrad;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Coiled mooring rope wraps near base
    for (var rw = 0; rw < 3; rw++) {
      var wy = y - 8 - rw * 4.5;
      ctx.beginPath();
      ctx.moveTo(x - postW * 0.5 - 1.5, wy);
      ctx.quadraticCurveTo(x, wy + 2.5, x + postW * 0.5 + 1.5, wy - 0.5);
      ctx.strokeStyle = docked ? PALETTE.goldHighlight : '#e6d2a4';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(43, 28, 17, 0.5)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Gilded brass collar & cap finial
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x - postW * 0.5 - 2, topY + 5, postW + 4, 5);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.3;
    ctx.strokeRect(x - postW * 0.5 - 2, topY + 5, postW + 4, 5);

    var orbGrad = ctx.createRadialGradient(x - 2, topY + 1, 1, x, topY + 3, 9);
    if (docked) {
      orbGrad.addColorStop(0, PALETTE.goldHighlight);
      orbGrad.addColorStop(0.55, PALETTE.emeraldLight);
      orbGrad.addColorStop(1, PALETTE.emeraldDeep);
    } else {
      orbGrad.addColorStop(0, PALETTE.goldHighlight);
      orbGrad.addColorStop(0.55, PALETTE.vermilionLight);
      orbGrad.addColorStop(1, PALETTE.vermilionDeep);
    }
    ctx.beginPath();
    ctx.arc(x, topY + 3, 7.5 + pulse * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = orbGrad;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    /* 5. Bobbing gilded indicator chevron above the mooring post */
    var bobY = topY - 14 - pulse * 5;
    ctx.beginPath();
    ctx.moveTo(x - 7, bobY - 7);
    ctx.lineTo(x + 7, bobY - 7);
    ctx.lineTo(x, bobY + 2);
    ctx.closePath();
    ctx.fillStyle = docked ? PALETTE.emeraldLight : PALETTE.goldHighlight;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1.35;
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Renders a gilded Heavy River Barge with animated wake foam, rolled cargo scrolls,
   * a bow chain ring, and a compact progress badge above deck.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {Object} barge - { x, y, w?, h?, progress?, vx?, dir?, docked?, label?, cargo? }
   * @param {number} [time=0] - Elapsed time in seconds
   */
  function drawBarge(ctx, barge, time) {
    if (!ctx || !barge) return;

    var x = Number(barge.x) || 0;
    var y = Number(barge.y) || 0;
    var w = Math.max(96, Number(barge.w !== undefined ? barge.w : barge.width) || 176);
    var h = Math.max(34, Number(barge.h !== undefined ? barge.h : barge.height) || 52);
    var t = Number(time) || 0;
    var vx = Number(barge.vx) || 0;
    var dir = barge.dir < 0 || vx < -2 ? -1 : 1;
    var docked = Boolean(barge.docked || barge.complete || barge.reached);
    var progress =
      typeof barge.progress === 'number'
        ? Math.max(0, Math.min(1, barge.progress))
        : docked
          ? 1
          : null;

    var bob = Math.sin(t * 2.6 + x * 0.02) * (docked ? 1.1 : 2.5);
    var tilt = Math.sin(t * 1.9) * (docked ? 0.006 : 0.018) + Math.max(-0.04, Math.min(0.04, vx * 0.0004));
    var cx = x + w * 0.5;
    var waterlineY = y + h * 0.72 + bob;

    ctx.save();

    /* 1. Animated Wake Foam along waterline (trails behind haul direction) */
    var wakeSide = -dir;
    var wakeStrength = docked ? 0.35 : 0.65 + Math.min(0.55, Math.abs(vx) * 0.012);
    var wakeStartX = wakeSide > 0 ? x + w - 10 : x + 10;

    ctx.save();
    for (var wf = 0; wf < 3; wf++) {
      var phase = ((t * (1.2 + wf * 0.2) + wf * 0.33) % 1);
      var trailDist = 14 + phase * (38 + wf * 18) * wakeStrength;
      var wx = wakeStartX + wakeSide * trailDist;
      var wy = waterlineY + 3 + Math.sin(t * 4.5 + wf * 1.7) * 2.2;
      var r = (7 + wf * 3) * (1 - phase * 0.45);
      ctx.beginPath();
      ctx.ellipse(wx, wy, r * 1.45, r * 0.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.lapisFoam;
      ctx.globalAlpha = (1 - phase) * 0.58 * Math.min(1, wakeStrength);
      ctx.fill();
    }

    // Crisp hull-edge foam ribbon
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.moveTo(x - 10, waterlineY + 2);
    for (var fx = -10; fx <= w + 10; fx += 14) {
      var fy = waterlineY + 2 + Math.sin(t * 5.2 + fx * 0.08) * 2.2;
      ctx.lineTo(x + fx, fy);
    }
    ctx.strokeStyle = PALETTE.lapisFoam;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.strokeStyle = PALETTE.goldHighlight;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();

    /* 2. Barge Body (rotated gently around waterline center) */
    ctx.save();
    ctx.translate(cx, y + h * 0.5 + bob);
    ctx.rotate(tilt);

    var hw = w * 0.5;
    var hh = h * 0.5;

    // Cargo deck base shadow
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(-hw + 14, -hh + 6, w - 28, h * 0.42);

    // Rolled parchment cargo scrolls strapped with crimson ribbons
    var scrollBaseY = -hh + 8;
    var scrolls = [
      { ox: -hw * 0.28, oy: scrollBaseY - 12, len: 38, r: 7 },
      { ox: -hw * 0.22, oy: scrollBaseY - 22, len: 34, r: 6.5 },
      { ox: -hw * 0.04, oy: scrollBaseY - 11, len: 32, r: 6.5 }
    ];
    for (var sc = 0; sc < scrolls.length; sc++) {
      var s = scrolls[sc];
      // Cylinder parchment body
      roundedRectPath(ctx, s.ox, s.oy, s.len, s.r * 2, s.r * 0.65);
      var scGrad = ctx.createLinearGradient(s.ox, s.oy, s.ox, s.oy + s.r * 2);
      scGrad.addColorStop(0, PALETTE.vellumHighlight);
      scGrad.addColorStop(0.55, PALETTE.vellum);
      scGrad.addColorStop(1, PALETTE.vellumDark);
      ctx.fillStyle = scGrad;
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // End spiral roll cap
      ctx.beginPath();
      ctx.ellipse(s.ox + 2, s.oy + s.r, 3.2, s.r * 0.85, 0, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.vellumMid;
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Crimson wax tie ribbon
      ctx.fillStyle = PALETTE.vermilion;
      ctx.fillRect(s.ox + s.len * 0.5 - 2.5, s.oy - 0.5, 5, s.r * 2 + 1);
      ctx.strokeStyle = PALETTE.vermilionDeep;
      ctx.lineWidth = 0.7;
      ctx.strokeRect(s.ox + s.len * 0.5 - 2.5, s.oy - 0.5, 5, s.r * 2 + 1);
    }

    // Gilded cargo chest sitting toward stern
    var chestX = hw * 0.2;
    var chestY = scrollBaseY - 18;
    var chestW = Math.min(34, w * 0.2);
    var chestH = 22;
    roundedRectPath(ctx, chestX, chestY, chestW, chestH, 4);
    var chestGrad = ctx.createLinearGradient(chestX, chestY, chestX, chestY + chestH);
    chestGrad.addColorStop(0, PALETTE.woodLight);
    chestGrad.addColorStop(1, PALETTE.woodDark);
    ctx.fillStyle = chestGrad;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Brass chest straps & clasp
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(chestX + 5, chestY + 1, 3.5, chestH - 2);
    ctx.fillRect(chestX + chestW - 8.5, chestY + 1, 3.5, chestH - 2);
    ctx.fillRect(chestX + chestW * 0.5 - 3, chestY + 7, 6, 6);

    // Ornate curved river-barge oak hull
    ctx.beginPath();
    ctx.moveTo(-hw - 8, -hh + 2); // Curved bow tip (left)
    ctx.quadraticCurveTo(-hw - 1, -hh + 12, -hw + 8, hh * 0.25);
    ctx.quadraticCurveTo(-hw + 20, hh + 2, -hw + 46, hh + 2);
    ctx.lineTo(hw - 42, hh + 2);
    ctx.quadraticCurveTo(hw - 16, hh + 2, hw - 6, hh * 0.18);
    ctx.quadraticCurveTo(hw + 4, -hh + 10, hw + 10, -hh - 2); // Raised sternpost (right)
    ctx.lineTo(hw - 10, -hh + 8);
    ctx.lineTo(-hw + 12, -hh + 10);
    ctx.closePath();

    var hullGrad = ctx.createLinearGradient(0, -hh, 0, hh);
    hullGrad.addColorStop(0, PALETTE.woodLight);
    hullGrad.addColorStop(0.42, PALETTE.wood);
    hullGrad.addColorStop(1, PALETTE.woodDark);
    ctx.fillStyle = hullGrad;
    ctx.fill();

    // Clip planking & gilded scrollwork band inside hull
    ctx.save();
    ctx.clip();

    // Horizontal timber plank seams
    ctx.strokeStyle = 'rgba(26, 17, 10, 0.36)';
    ctx.lineWidth = 1;
    for (var pl = 0; pl < 3; pl++) {
      var py = -hh + 18 + pl * 11;
      ctx.beginPath();
      ctx.moveTo(-hw - 8, py);
      ctx.quadraticCurveTo(0, py + 4, hw + 10, py);
      ctx.stroke();
    }

    // Burnished gold-leaf gunwale band & filigree scrollwork
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(-hw - 10, -hh + 6, w + 20, 7);
    ctx.fillStyle = PALETTE.goldHighlight;
    ctx.fillRect(-hw - 10, -hh + 6, w + 20, 2.2);

    ctx.strokeStyle = PALETTE.goldHighlight;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (var sx = -hw + 22; sx < hw - 22; sx += 26) {
      ctx.moveTo(sx, 2);
      ctx.quadraticCurveTo(sx + 6.5, -5, sx + 13, 2);
      ctx.quadraticCurveTo(sx + 19.5, 9, sx + 26, 2);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();

    // Crisp iron-gall hull outline
    ctx.beginPath();
    ctx.moveTo(-hw - 8, -hh + 2);
    ctx.quadraticCurveTo(-hw - 1, -hh + 12, -hw + 8, hh * 0.25);
    ctx.quadraticCurveTo(-hw + 20, hh + 2, -hw + 46, hh + 2);
    ctx.lineTo(hw - 42, hh + 2);
    ctx.quadraticCurveTo(hw - 16, hh + 2, hw - 6, hh * 0.18);
    ctx.quadraticCurveTo(hw + 4, -hh + 10, hw + 10, -hh - 2);
    ctx.lineTo(hw - 10, -hh + 8);
    ctx.lineTo(-hw + 12, -hh + 10);
    ctx.closePath();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Gilded prow & sternpost finials
    ctx.fillStyle = PALETTE.goldHighlight;
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-hw - 7, -hh + 1, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hw + 9, -hh - 3, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bow chain ring (mounted clearly at the bow edge)
    var ringSide = barge.bowSide === 'right' ? 1 : -1;
    var ringX = ringSide * (hw + 3);
    var ringY = -hh + 14;
    ctx.save();
    ctx.translate(ringX, ringY);
    // Brass mounting plate
    ctx.beginPath();
    ctx.arc(-ringSide * 4, 0, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.gold;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // Hanging iron-and-gold chain ring
    ctx.beginPath();
    ctx.arc(ringSide * 4, 3, 6.2, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 3.8;
    ctx.stroke();
    ctx.strokeStyle = docked ? PALETTE.emeraldLight : PALETTE.goldHighlight;
    ctx.lineWidth = 1.9;
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    /* 3. Compact Progress Label Badge above deck */
    if (progress !== null || barge.label) {
      var labelText = barge.label
        ? String(barge.label)
        : docked
          ? 'DOCKED'
          : Math.round(progress * 100) + '%';
      var badgeW = Math.max(60, labelText.length * 7.8 + 20);
      var badgeH = progress !== null ? 24 : 20;
      var badgeX = cx - badgeW * 0.5;
      var badgeY = y - 34 + bob * 0.5;

      roundedRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 4);
      ctx.fillStyle = docked ? PALETTE.emeraldDeep : PALETTE.vellumHighlight;
      ctx.fill();
      ctx.strokeStyle = docked ? PALETTE.gold : PALETTE.ink;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = 'bold 11px "Palatino Linotype", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = docked ? PALETTE.goldHighlight : PALETTE.ink;
      ctx.fillText(labelText, cx, badgeY + (progress !== null ? 9.5 : badgeH * 0.5));

      // Micro progress bar inside badge
      if (progress !== null) {
        var barPad = 7;
        var bw = badgeW - barPad * 2;
        var by = badgeY + badgeH - 6.5;
        ctx.fillStyle = docked ? 'rgba(255,255,255,0.22)' : 'rgba(43, 28, 17, 0.2)';
        ctx.fillRect(badgeX + barPad, by, bw, 3);
        ctx.fillStyle = docked ? PALETTE.goldHighlight : PALETTE.vermilion;
        ctx.fillRect(badgeX + barPad, by, bw * progress, 3);
      }
    }

    ctx.restore();
  }

  /**
   * Draws dashed animated momentum lines connecting coupled mechanical components
   * (e.g., capstan <-> puzzle ring, ring <-> barge bow chain ring).
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {Object} from - { x, y }
   * @param {Object} to - { x, y }
   * @param {number} [time=0] - Elapsed time in seconds
   * @param {Object} [options] - { active?, tension?, direction?, color?, label?, showGears? }
   */
  function drawGearCoupling(ctx, from, to, time, options) {
    if (!ctx || !from || !to) return;

    var x1 = Number(from.x) || 0;
    var y1 = Number(from.y) || 0;
    var x2 = Number(to.x) || 0;
    var y2 = Number(to.y) || 0;
    var dx = x2 - x1;
    var dy = y2 - y1;
    var dist = Math.hypot(dx, dy);
    if (dist < 4) return;

    var t = Number(time) || 0;
    var opts = options || {};
    var active = opts.active !== undefined ? Boolean(opts.active) : true;
    var tension = typeof opts.tension === 'number' ? Math.max(0, Math.min(1, opts.tension)) : 0;
    var dir = opts.direction < 0 ? -1 : 1;
    var speed = active ? 28 + tension * 52 : 6;
    var color =
      opts.color ||
      (tension > 0.72
        ? PALETTE.vermilionLight
        : active
          ? PALETTE.gold
          : PALETTE.inkMuted);
    var accent =
      tension > 0.72
        ? PALETTE.goldHighlight
        : active
          ? PALETTE.emeraldLight
          : PALETTE.inkSoft;

    ctx.save();

    // Soft parchment-ink guide track underneath
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = 'rgba(26, 17, 10, 0.28)';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Animated dashed momentum line
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.setLineDash([10, 7]);
    ctx.lineDashOffset = -t * speed * dir;
    ctx.strokeStyle = color;
    ctx.lineWidth = active ? 2.6 : 1.7;
    ctx.stroke();
    ctx.setLineDash([]);

    // Travelling directional momentum chevrons along the linkage
    if (dist >= 44 && active) {
      var angle = Math.atan2(dy, dx) + (dir < 0 ? Math.PI : 0);
      var chevCount = Math.max(1, Math.min(5, Math.floor(dist / 92)));
      for (var i = 0; i < chevCount; i++) {
        var u = ((i / chevCount) + ((t * (0.28 + tension * 0.25)) % 1)) % 1;
        var pos = dir > 0 ? u : 1 - u;
        var px = x1 + dx * pos;
        var py = y1 + dy * pos;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(-5, -4.5);
        ctx.lineTo(4.5, 0);
        ctx.lineTo(-5, 4.5);
        ctx.strokeStyle = PALETTE.inkDeep;
        ctx.lineWidth = 3.2;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.65;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Small gear socket anchors at both endpoints
    if (opts.showGears !== false && dist > 26) {
      var spin = t * (active ? 1.4 : 0.15) * dir;
      drawGearTeeth(ctx, x1, y1, 8.5, 6.2, 8, spin, {
        fill: active ? PALETTE.brass : PALETTE.vellumDark,
        stroke: PALETTE.inkDeep,
        lineWidth: 1.1,
        boreRadius: 2.3,
        highlight: null
      });
      drawGearTeeth(ctx, x2, y2, 8.5, 6.2, 8, -spin + 0.39, {
        fill: active ? PALETTE.brass : PALETTE.vellumDark,
        stroke: PALETTE.inkDeep,
        lineWidth: 1.1,
        boreRadius: 2.3,
        highlight: null
      });
    }

    // Optional compact ratio/status pill at midpoint
    if (opts.label) {
      var mx = (x1 + x2) * 0.5;
      var my = (y1 + y2) * 0.5;
      var text = String(opts.label);
      var bw = Math.max(36, text.length * 7 + 14);
      roundedRectPath(ctx, mx - bw * 0.5, my - 9, bw, 18, 9);
      ctx.fillStyle = PALETTE.vellumHighlight;
      ctx.fill();
      ctx.strokeStyle = active ? PALETTE.goldDeep : PALETTE.inkMuted;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.font = 'bold 10px ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText(text, mx, my + 0.5);
    }

    ctx.restore();
  }

  /**
   * Renders a concentric astrolabe puzzle ring with:
   * - Engraved concentric brass rings & radial tick graduations
   * - Rotating crimson/emerald keystone seal (angle = 0 points straight up)
   * - Fixed Top Alignment Socket at 12 o'clock (-PI / 2)
   * - Carried rim platforms (drawn with drawPlatform)
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {Object} ring - { x, y, radius?, r?, angle?, rotation?, aligned?, locked?, solved?, label?, platforms?, rimPlatforms? }
   * @param {number} [time=0] - Elapsed time in seconds
   */
  function drawPuzzleRing(ctx, ring, time) {
    if (!ctx || !ring) return;

    var x = Number(ring.x) || 0;
    var y = Number(ring.y) || 0;
    var r = Math.max(28, Number(ring.radius !== undefined ? ring.radius : ring.r) || 58);
    var angle =
      typeof ring.angle === 'number'
        ? ring.angle
        : typeof ring.rotation === 'number'
          ? ring.rotation
          : 0;
    var aligned = Boolean(ring.aligned || ring.locked || ring.solved);
    var t = Number(time) || 0;
    var pulse = 0.5 + 0.5 * Math.sin(t * (aligned ? 3.2 : 4.4));

    ctx.save();

    /* 1. Soft alignment halo glow behind ring */
    if (aligned) {
      var halo = ctx.createRadialGradient(x, y, r * 0.45, x, y, r * 1.48);
      halo.addColorStop(0, 'rgba(54, 153, 105, 0.24)');
      halo.addColorStop(0.6, 'rgba(248, 228, 156, 0.16)');
      halo.addColorStop(1, 'rgba(248, 228, 156, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.48, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 2. Soft parchment backing disc */
    ctx.beginPath();
    ctx.arc(x, y, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(252, 245, 227, 0.52)';
    ctx.fill();

    /* 3. Rotating gear-tooth collar + concentric brass rings */
    drawGearTeeth(ctx, x, y, r + 7, r - 1, Math.max(12, Math.round(r * 0.34)), angle, {
      fill: aligned ? PALETTE.gold : PALETTE.brass,
      stroke: PALETTE.inkDeep,
      lineWidth: 1.4,
      boreRadius: r - 9,
      highlight: PALETTE.goldHighlight
    });

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Outer brass bezel ring
    ctx.beginPath();
    ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
    ctx.strokeStyle = aligned ? PALETTE.goldHighlight : PALETTE.brassLight;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Inner astrolabe ring
    var innerR = r * 0.64;
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = aligned ? PALETTE.emeraldLight : PALETTE.gold;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Radial astrolabe tick graduations
    var ticks = 12;
    ctx.strokeStyle = PALETTE.ink;
    for (var ti = 0; ti < ticks; ti++) {
      var ta = (ti * Math.PI * 2) / ticks;
      var major = ti % 3 === 0;
      var r0 = major ? r * 0.72 : r * 0.8;
      var r1 = r - 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ta) * r0, Math.sin(ta) * r0);
      ctx.lineTo(Math.cos(ta) * r1, Math.sin(ta) * r1);
      ctx.lineWidth = major ? 2 : 1;
      ctx.stroke();
    }

    // Internal compass cross-arms rotating with the ring
    ctx.strokeStyle = aligned ? PALETTE.emerald : PALETTE.brassDark;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-innerR + 2, 0);
    ctx.lineTo(innerR - 2, 0);
    ctx.moveTo(0, -innerR + 2);
    ctx.lineTo(0, innerR - 2);
    ctx.stroke();

    // Subtle inlaid pointer needle aiming at the rotating keystone (-PI/2)
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(0, -r + 10);
    ctx.lineTo(5, 0);
    ctx.closePath();
    ctx.fillStyle = aligned ? PALETTE.emeraldLight : PALETTE.vermilion;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Center pivot boss
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(6, r * 0.14), 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.gold;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2.5, r * 0.055), 0, Math.PI * 2);
    ctx.fillStyle = aligned ? PALETTE.emeraldLight : PALETTE.goldHighlight;
    ctx.fill();

    // Rotating Keystone Seal riding on the rim (angle=0 puts it at 12 o'clock)
    var sealY = -r + 2;
    ctx.save();
    ctx.translate(0, sealY);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = aligned ? PALETTE.emeraldLight : PALETTE.vermilion;
    ctx.strokeStyle = PALETTE.goldHighlight;
    ctx.lineWidth = 1.8;
    ctx.fillRect(-6.5, -6.5, 13, 13);
    ctx.strokeRect(-6.5, -6.5, 13, 13);
    ctx.restore();

    ctx.restore();

    /* 4. Fixed Top Alignment Socket at 12 o'clock (-PI / 2) */
    var socketY = y - r - 11;
    ctx.save();
    ctx.translate(x, socketY);

    // Gilded socket cradle bracket
    ctx.beginPath();
    ctx.moveTo(-12, -8);
    ctx.lineTo(12, -8);
    ctx.lineTo(8, 8);
    ctx.lineTo(0, 14);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fillStyle = aligned ? PALETTE.emerald : PALETTE.vellumHighlight;
    ctx.fill();
    ctx.strokeStyle = aligned ? PALETTE.goldHighlight : PALETTE.inkDeep;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Jewel indicator inside socket
    ctx.beginPath();
    ctx.arc(0, 0, 4.4 + (aligned ? 0.8 : pulse * 0.6), 0, Math.PI * 2);
    ctx.fillStyle = aligned ? PALETTE.goldHighlight : PALETTE.vermilionLight;
    ctx.fill();
    ctx.strokeStyle = aligned ? PALETTE.emeraldDeep : PALETTE.vermilionDeep;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();

    /* 5. Carried Rim Platforms (riding around the astrolabe perimeter) */
    var rimPlatforms = ring.platforms || ring.rimPlatforms;
    if (Array.isArray(rimPlatforms) && rimPlatforms.length > 0) {
      for (var pi = 0; pi < rimPlatforms.length; pi++) {
        var rp = rimPlatforms[pi];
        if (!rp) continue;
        if (typeof rp.x === 'number' && typeof rp.y === 'number') {
          drawPlatform(ctx, rp, t);
        } else {
          var pAngle = (Number(rp.angle) || 0) + angle - Math.PI / 2;
          var pDist = r + (Number(rp.radiusOffset) || 10);
          var pw = Number(rp.w !== undefined ? rp.w : rp.width) || 64;
          var ph = Number(rp.h !== undefined ? rp.h : rp.height) || 16;
          drawPlatform(
            ctx,
            {
              x: x + Math.cos(pAngle) * pDist - pw * 0.5,
              y: y + Math.sin(pAngle) * pDist - ph * 0.5,
              w: pw,
              h: ph,
              type: rp.type,
              fading: rp.fading,
              state: rp.state,
              countdown: rp.countdown
            },
            t
          );
        }
      }
    }

    /* Optional tiny ring label below center */
    if (ring.label) {
      ctx.font = 'bold 11px "Palatino Linotype", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = aligned ? PALETTE.emeraldDeep : PALETTE.inkSoft;
      ctx.fillText(String(ring.label), x, y + r + 10);
    }

    ctx.restore();
  }

  /**
   * Helper: draws a single scalloped crimson wax seal stamp at (0, 0).
   */
  function drawWaxSealStamp(ctx, radius, highlighted) {
    var lobes = 10;
    ctx.beginPath();
    for (var i = 0; i <= lobes * 2; i++) {
      var a = (i * Math.PI) / lobes;
      var rr = i % 2 === 0 ? radius : radius * 0.84;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();

    var grad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.28, 1, 0, 0, radius);
    if (highlighted) {
      grad.addColorStop(0, '#ff8e6b');
      grad.addColorStop(0.55, PALETTE.vermilionLight);
      grad.addColorStop(1, PALETTE.vermilionDeep);
    } else {
      grad.addColorStop(0, PALETTE.vermilionLight);
      grad.addColorStop(0.6, PALETTE.vermilion);
      grad.addColorStop(1, PALETTE.vermilionDeep);
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = highlighted ? PALETTE.goldHighlight : PALETTE.inkDeep;
    ctx.lineWidth = highlighted ? 1.5 : 1.1;
    ctx.stroke();

    // Inner pressed stamp ring + tiny gold fleur dot
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2);
    ctx.strokeStyle = highlighted ? PALETTE.goldHighlight : 'rgba(248, 228, 156, 0.72)';
    ctx.lineWidth = 0.95;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.2, radius * 0.2), 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.goldHighlight;
    ctx.fill();
  }

  /**
   * Draws a sagging catenary anchor chain composed of interlocking links
   * from point (x1, y1) on the capstan drum to (x2, y2) on its barge.
   */
  function drawCatenaryChain(ctx, x1, y1, x2, y2, tension, locked) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var dist = Math.hypot(dx, dy);
    if (dist < 10) return;

    var taut = Math.max(0, Math.min(1, Number(tension) || 0));
    // More sag when slack, pulls nearly straight under heavy haul tension
    var sag = Math.min(82, dist * 0.22) * (1 - taut * 0.82);
    var cpx = (x1 + x2) * 0.5;
    var cpy = (y1 + y2) * 0.5 + sag;

    function pointAt(u) {
      var inv = 1 - u;
      return {
        x: inv * inv * x1 + 2 * inv * u * cpx + u * u * x2,
        y: inv * inv * y1 + 2 * inv * u * cpy + u * u * y2
      };
    }

    ctx.save();

    // Soft cast shadow under chain
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 4);
    ctx.quadraticCurveTo(cpx, cpy + 6, x2, y2 + 4);
    ctx.strokeStyle = 'rgba(26, 17, 10, 0.16)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Inner core line so chain reads continuously at small viewport scales
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cpx, cpy, x2, y2);
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Interlocking oval chain links along the catenary curve
    var linkSpacing = 11.5;
    var steps = Math.max(4, Math.floor(dist / linkSpacing));
    for (var i = 0; i <= steps; i++) {
      var u = i / steps;
      var p = pointAt(u);
      var pNext = pointAt(Math.min(1, u + 0.02));
      var ang = Math.atan2(pNext.y - p.y, pNext.x - p.x);

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);

      if (i % 2 === 0) {
        // Broadside oval chain link
        ctx.beginPath();
        ctx.ellipse(0, 0, 6.2, 3.2, 0, 0, Math.PI * 2);
        ctx.strokeStyle = PALETTE.inkDeep;
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.strokeStyle = locked ? PALETTE.goldHighlight : '#c7b084';
        ctx.lineWidth = 1.65;
        ctx.stroke();
      } else {
        // Edge-on alternating chain link
        ctx.beginPath();
        ctx.moveTo(-5.2, 0);
        ctx.lineTo(5.2, 0);
        ctx.strokeStyle = PALETTE.inkDeep;
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.strokeStyle = locked ? PALETTE.gold : PALETTE.brassLight;
        ctx.lineWidth = 1.7;
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Renders an illuminated-manuscript capstan winch drum with:
   * - Catenary anchor chain linking drum to its barge
   * - Wooden splayed pedestal legs & cross-brace
   * - 12-tooth brass ratchet gear (via drawGearTeeth)
   * - Aged parchment drum face
   * - 4 cardinal crimson wax seals at 90-degree intervals
   * - Dipping top brass pawl
   * - Golden seal-locked aura
   * - Contextual [E / Hold Click] crank prompt
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {Object} capstan - { x, y, radius?, r?, angle?, rotation?, turning?, cranking?, locked?, sealed?, sealLocked?, nearPlayer?, showPrompt?, prompt?, promptText?, barge?, chainTo?, anchor?, tension?, baseY? }
   * @param {number} [time=0] - Elapsed time in seconds
   * @param {Object} [options] - Optional overrides ({ barge, chainTo, anchor, showPrompt, promptText })
   */
  function drawCapstan(ctx, capstan, time, options) {
    if (!ctx || !capstan) return;

    var opts = options || {};
    var x = Number(capstan.x) || 0;
    var y = Number(capstan.y) || 0;
    var r = Math.max(22, Number(capstan.radius !== undefined ? capstan.radius : capstan.r) || 34);
    var angle =
      typeof capstan.angle === 'number'
        ? capstan.angle
        : typeof capstan.rotation === 'number'
          ? capstan.rotation
          : 0;
    var turning = Boolean(capstan.turning || capstan.cranking || capstan.active);
    var locked = Boolean(capstan.locked || capstan.sealLocked || capstan.sealed);
    var showPrompt = Boolean(
      opts.showPrompt !== undefined
        ? opts.showPrompt
        : capstan.showPrompt || capstan.nearPlayer || capstan.prompt
    );
    var tension =
      typeof capstan.tension === 'number'
        ? capstan.tension
        : turning
          ? 0.85
          : locked
            ? 0.72
            : 0.25;
    var t = Number(time) || 0;
    var pulse = 0.5 + 0.5 * Math.sin(t * (locked ? 3.8 : 4.2));

    var legBottomY =
      typeof capstan.baseY === 'number' ? capstan.baseY : y + r + 24;

    ctx.save();

    /* 1. Catenary Anchor Chain linking capstan drum to its barge */
    var target = opts.chainTo || opts.barge || opts.anchor || capstan.chainTo || capstan.barge || capstan.anchor;
    if (target && typeof target.x === 'number' && typeof target.y === 'number') {
      var tx = target.x;
      var ty = target.y;
      // If a full barge rect is supplied, anchor cleanly to its bow chain ring
      if (target.w !== undefined || target.width !== undefined) {
        var bw = Number(target.w !== undefined ? target.w : target.width) || 176;
        var bh = Number(target.h !== undefined ? target.h : target.height) || 52;
        var bargeCenterX = target.x + bw * 0.5;
        var attachLeft = x <= bargeCenterX;
        tx = attachLeft ? target.x - 4 : target.x + bw + 4;
        ty = target.y + bh * 0.28 + Math.sin(t * 2.6 + target.x * 0.02) * (target.docked ? 1.1 : 2.5);
      }
      var dirToTarget = tx >= x ? 1 : -1;
      var chainStartX = x + dirToTarget * (r * 0.62);
      var chainStartY = y + r * 0.22;
      drawCatenaryChain(ctx, chainStartX, chainStartY, tx, ty, tension, locked);
    }

    /* 2. Golden Seal-Locked Aura behind drum */
    if (locked) {
      var auraR = r * (1.88 + pulse * 0.16);
      var aura = ctx.createRadialGradient(x, y, r * 0.55, x, y, auraR);
      aura.addColorStop(0, 'rgba(248, 228, 156, 0.52)');
      aura.addColorStop(0.5, 'rgba(212, 163, 51, 0.26)');
      aura.addColorStop(1, 'rgba(212, 163, 51, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(x, y, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Rotating crisp gilded halo ring
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 0.55);
      ctx.beginPath();
      ctx.arc(0, 0, r + 15, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.goldHighlight;
      ctx.globalAlpha = 0.65 + pulse * 0.25;
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    /* 3. Wooden Splayed Pedestal Legs & Ground Shadow */
    var footSpread = r * 0.92;
    ctx.beginPath();
    ctx.ellipse(x, legBottomY + 2, footSpread + 12, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(26, 17, 10, 0.24)';
    ctx.fill();

    // Left & right splayed oak A-frame legs
    var legs = [-1, 1];
    for (var li = 0; li < legs.length; li++) {
      var side = legs[li];
      ctx.beginPath();
      ctx.moveTo(x + side * (r * 0.28), y + r * 0.15);
      ctx.lineTo(x + side * (r * 0.54), y + r * 0.15);
      ctx.lineTo(x + side * (footSpread + 6), legBottomY);
      ctx.lineTo(x + side * (footSpread - 7), legBottomY);
      ctx.closePath();

      var legGrad = ctx.createLinearGradient(x, y, x, legBottomY);
      legGrad.addColorStop(0, PALETTE.woodLight);
      legGrad.addColorStop(0.6, PALETTE.wood);
      legGrad.addColorStop(1, PALETTE.woodDark);
      ctx.fillStyle = legGrad;
      ctx.fill();
      ctx.strokeStyle = PALETTE.inkDeep;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Brass foot shoe plate
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(
        side < 0 ? x - footSpread - 7 : x + footSpread - 7,
        legBottomY - 5,
        14,
        5
      );
      ctx.strokeStyle = PALETTE.inkDeep;
      ctx.lineWidth = 1.1;
      ctx.strokeRect(
        side < 0 ? x - footSpread - 7 : x + footSpread - 7,
        legBottomY - 5,
        14,
        5
      );
    }

    // Horizontal cross-brace beam binding both legs
    var braceY = y + r * 0.72 + (legBottomY - (y + r * 0.72)) * 0.36;
    roundedRectPath(ctx, x - footSpread * 0.86, braceY - 4.5, footSpread * 1.72, 9, 2.5);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Brass rivets on cross-brace
    ctx.fillStyle = PALETTE.goldHighlight;
    ctx.beginPath();
    ctx.arc(x - footSpread * 0.62, braceY, 2.1, 0, Math.PI * 2);
    ctx.arc(x + footSpread * 0.62, braceY, 2.1, 0, Math.PI * 2);
    ctx.fill();

    /* 4. 12-Tooth Brass Ratchet Gear */
    var gearOuter = r + 8;
    var gearInner = r - 1;
    drawGearTeeth(ctx, x, y, gearOuter, gearInner, 12, angle, {
      fill: locked ? PALETTE.gold : PALETTE.brass,
      stroke: PALETTE.inkDeep,
      highlight: PALETTE.goldHighlight,
      lineWidth: 2,
      toothTipRatio: 0.34,
      toothBaseRatio: 0.62,
      rivets: true
    });

    /* 5. Aged Parchment Drum Face */
    var faceR = r * 0.78;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    var faceGrad = ctx.createRadialGradient(-faceR * 0.25, -faceR * 0.25, 2, 0, 0, faceR);
    faceGrad.addColorStop(0, PALETTE.vellumHighlight);
    faceGrad.addColorStop(0.7, PALETTE.vellum);
    faceGrad.addColorStop(1, PALETTE.vellumDark);
    ctx.beginPath();
    ctx.arc(0, 0, faceR, 0, Math.PI * 2);
    ctx.fillStyle = faceGrad;
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Inner lathe / compass ruling rings on parchment face
    ctx.strokeStyle = PALETTE.inkRule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, faceR * 0.56, 0, Math.PI * 2);
    ctx.stroke();

    // Crosshair ink rules linking opposite cardinal seals
    ctx.strokeStyle = 'rgba(43, 28, 17, 0.32)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -faceR + 4);
    ctx.lineTo(0, faceR - 4);
    ctx.moveTo(-faceR + 4, 0);
    ctx.lineTo(faceR - 4, 0);
    ctx.stroke();

    /* 6. Four Cardinal Crimson Wax Seals at 90-Degree Intervals */
    var sealOrbit = faceR * 0.66;
    var sealR = Math.max(5.2, Math.min(8.2, faceR * 0.25));
    for (var si = 0; si < 4; si++) {
      var sa = si * (Math.PI / 2) - Math.PI / 2;
      var sx = Math.cos(sa) * sealOrbit;
      var sy = Math.sin(sa) * sealOrbit;

      // Determine whether this seal currently aligns with the top 12 o'clock pawl
      var worldAngle = ((sa + angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      var distFromTop = Math.min(
        Math.abs(worldAngle - Math.PI * 1.5),
        Math.PI * 2 - Math.abs(worldAngle - Math.PI * 1.5)
      );
      var isTopSeal = distFromTop < 0.28;

      ctx.save();
      ctx.translate(sx, sy);
      drawWaxSealStamp(ctx, sealR, locked && isTopSeal);
      ctx.restore();
    }

    // Wooden handle crank spokes / central iron spindle boss
    var hubR = Math.max(7, faceR * 0.26);
    ctx.beginPath();
    ctx.arc(0, 0, hubR, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, hubR * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = locked ? PALETTE.goldHighlight : PALETTE.brassLight;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();

    /* 7. Dipping Top Brass Pawl (clicks into the 12-tooth ratchet) */
    var pawlPivotX = x + r * 0.55;
    var pawlPivotY = y - gearOuter - 10;
    // Ratchet tooth sawtooth phase creates a crisp dipping/clicking animation
    var toothPhase = ((angle * 12) / (Math.PI * 2)) % 1;
    if (toothPhase < 0) toothPhase += 1;
    var dip = locked
      ? 0.24
      : turning
        ? 0.04 + (toothPhase < 0.72 ? toothPhase * 0.24 : (1 - toothPhase) * 0.65)
        : 0.2;

    ctx.save();
    ctx.translate(pawlPivotX, pawlPivotY);
    // Support bracket pin
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Articulated brass pawl finger dipping straight onto top tooth
    ctx.rotate(dip);
    ctx.beginPath();
    ctx.moveTo(4, -3);
    ctx.lineTo(-pawlPivotX + x - 3, 2);
    ctx.lineTo(-pawlPivotX + x + 1, 9);
    ctx.lineTo(3, 3.5);
    ctx.closePath();
    var pawlGrad = ctx.createLinearGradient(0, -4, 0, 10);
    pawlGrad.addColorStop(0, PALETTE.goldHighlight);
    pawlGrad.addColorStop(0.55, PALETTE.brass);
    pawlGrad.addColorStop(1, PALETTE.brassDark);
    ctx.fillStyle = pawlGrad;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Pivot brass cap rivet
    ctx.beginPath();
    ctx.arc(0, 0, 2.7, 0, Math.PI * 2);
    ctx.fillStyle = locked ? PALETTE.goldHighlight : PALETTE.brassLight;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();

    /* 8. Contextual [E / Hold Click] Crank Prompt */
    if (showPrompt) {
      var promptText = String(opts.promptText || capstan.promptText || 'Crank');
      var keyText = 'E / Hold Click';
      var bobY = y - gearOuter - 38 - pulse * 3.5;

      ctx.save();
      ctx.font = 'bold 10.5px ui-monospace, Menlo, Consolas, monospace';
      var kw = ctx.measureText(keyText).width + 12;
      ctx.font = 'bold 11px "Palatino Linotype", Georgia, serif';
      var lw = ctx.measureText(promptText).width;
      var totalW = kw + lw + 18;
      var ph = 24;
      var px = x - totalW * 0.5;
      var py = bobY - ph * 0.5;

      // Soft drop shadow
      ctx.fillStyle = 'rgba(26, 17, 10, 0.28)';
      roundedRectPath(ctx, px + 2, py + 3, totalW, ph, 5);
      ctx.fill();

      // Parchment prompt ribbon
      roundedRectPath(ctx, px, py, totalW, ph, 5);
      ctx.fillStyle = PALETTE.vellumHighlight;
      ctx.fill();
      ctx.strokeStyle = locked ? PALETTE.gold : PALETTE.vermilion;
      ctx.lineWidth = 1.7;
      ctx.stroke();

      // Pointer notch aimed at capstan
      ctx.beginPath();
      ctx.moveTo(x - 5, py + ph);
      ctx.lineTo(x + 5, py + ph);
      ctx.lineTo(x, py + ph + 5.5);
      ctx.closePath();
      ctx.fillStyle = PALETTE.vellumHighlight;
      ctx.fill();
      ctx.strokeStyle = locked ? PALETTE.gold : PALETTE.vermilion;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Inner embossed keycap badge: [E / Hold Click]
      roundedRectPath(ctx, px + 5, py + 4, kw, ph - 8, 3);
      ctx.fillStyle = PALETTE.vellum;
      ctx.fill();
      ctx.strokeStyle = PALETTE.goldDeep;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.font = 'bold 10px ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.inkDeep;
      ctx.fillText(keyText, px + 5 + kw * 0.5, py + ph * 0.5 + 0.5);

      // Action verb label
      ctx.font = 'bold 11px "Palatino Linotype", Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = locked ? PALETTE.goldDeep : PALETTE.vermilionDeep;
      ctx.fillText(promptText, px + kw + 11, py + ph * 0.5 + 0.5);

      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Renders an ink hazard entity:
   * - Patrolling ink serpent with undulating spine, calligraphy droplets, and glowing amber eyes
   * - Pulsing ink wisp (when hazard.type is 'wisp', 'orb', or 'blot')
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {Object} hazard - { x, y, w?, h?, r?, radius?, type?, vx?, dir?, phase? }
   * @param {number} [time=0] - Elapsed time in seconds
   */
  function drawInkHazard(ctx, hazard, time) {
    if (!ctx || !hazard) return;

    var t = Number(time) || 0;
    var type = hazard.type || 'serpent';
    var x = Number(hazard.x) || 0;
    var y = Number(hazard.y) || 0;
    var phase = Number(hazard.phase) || 0;
    var dir =
      typeof hazard.dir === 'number'
        ? hazard.dir < 0 ? -1 : 1
        : typeof hazard.vx === 'number' && hazard.vx < -1
          ? -1
          : 1;

    ctx.save();

    if (type === 'wisp' || type === 'orb' || type === 'blot') {
      var r = Math.max(
        10,
        Number(
          hazard.r !== undefined
            ? hazard.r
            : hazard.radius !== undefined
              ? hazard.radius
              : hazard.w !== undefined
                ? hazard.w * 0.5
                : 18
        ) || 18
      );
      var cx = hazard.w !== undefined && hazard.r === undefined && hazard.radius === undefined
        ? x + (Number(hazard.w) || r * 2) * 0.5
        : x;
      var cy = hazard.h !== undefined && hazard.r === undefined && hazard.radius === undefined
        ? y + (Number(hazard.h) || r * 2) * 0.5
        : y;
      var pulse = 0.5 + 0.5 * Math.sin(t * 5.2 + phase);

      // Soft outer amber/vermilion danger telegraph halo
      var haloR = r * (1.75 + pulse * 0.25);
      var halo = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, haloR);
      halo.addColorStop(0, 'rgba(245, 168, 52, 0.36)');
      halo.addColorStop(0.55, 'rgba(189, 51, 33, 0.2)');
      halo.addColorStop(1, 'rgba(43, 28, 17, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Pulsing dashed warning perimeter ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.9 + phase);
      ctx.beginPath();
      ctx.arc(0, 0, r * (1.28 + pulse * 0.1), 0, Math.PI * 2);
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(224, 83, 60, ' + (0.45 + pulse * 0.3).toFixed(3) + ')';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Curling ink tendril lobes orbiting the wisp
      var lobes = 6;
      for (var li = 0; li < lobes; li++) {
        var la = (li * Math.PI * 2) / lobes + t * 1.4 + phase;
        var dist = r * (0.78 + 0.22 * Math.sin(t * 4 + li * 1.7));
        var lx = cx + Math.cos(la) * dist;
        var ly = cy + Math.sin(la) * dist;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(la - 0.3) * r * 0.4, cy + Math.sin(la - 0.3) * r * 0.4);
        ctx.quadraticCurveTo(
          cx + Math.cos(la + 0.4) * (dist + 6),
          cy + Math.sin(la + 0.4) * (dist + 6),
          lx,
          ly
        );
        ctx.strokeStyle = PALETTE.inkDeep;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Main pulsing iron-gall ink blot core
      ctx.beginPath();
      var pts = 14;
      for (var pi = 0; pi <= pts; pi++) {
        var a = (pi * Math.PI * 2) / pts;
        var wobble = 1 + 0.14 * Math.sin(a * 4 + t * 6.5 + phase) + 0.08 * pulse;
        var px = cx + Math.cos(a) * r * wobble;
        var py = cy + Math.sin(a) * r * wobble;
        if (pi === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      var coreGrad = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, 1, cx, cy, r * 1.2);
      coreGrad.addColorStop(0, '#4e3528');
      coreGrad.addColorStop(0.65, PALETTE.ink);
      coreGrad.addColorStop(1, PALETTE.inkDeep);
      ctx.fillStyle = coreGrad;
      ctx.fill();
      ctx.strokeStyle = '#ffbf47';
      ctx.globalAlpha = 0.48;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Glowing amber eyes inside wisp core
      var eyeSep = Math.max(4, r * 0.28);
      var eyeY = cy - r * 0.08;
      for (var ei = -1; ei <= 1; ei += 2) {
        var ex = cx + ei * eyeSep + dir * r * 0.08;
        ctx.beginPath();
        ctx.arc(ex, eyeY, Math.max(2.6, r * 0.2), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 191, 64, 0.32)';
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, Math.max(1.8, r * 0.13), Math.max(2.4, r * 0.16), 0, 0, Math.PI * 2);
        ctx.fillStyle = '#ffcb47';
        ctx.fill();
        ctx.fillStyle = PALETTE.inkDeep;
        ctx.fillRect(ex - 0.6, eyeY - r * 0.09, 1.2, r * 0.18);
      }

      ctx.restore();
      return;
    }

    /* Default: Patrolling Ink Serpent */
    var sw = Math.max(38, Number(hazard.w !== undefined ? hazard.w : hazard.width) || 68);
    var sh = Math.max(18, Number(hazard.h !== undefined ? hazard.h : hazard.height) || 26);
    var scx = x + sw * 0.5;
    var scy = y + sh * 0.62;

    ctx.translate(scx, scy);
    ctx.scale(dir, 1);

    var segCount = 8;
    var segPoints = [];
    for (var si = 0; si < segCount; si++) {
      var u = si / (segCount - 1); // 0 = tail, 1 = head
      var sx = -sw * 0.46 + u * sw * 0.86;
      var sy = Math.sin(t * 7.5 - si * 0.85 + phase) * (sh * 0.26) * (1 - u * 0.25);
      var sr = (sh * 0.18) + Math.sin(u * Math.PI * 0.85) * (sh * 0.28);
      segPoints.push({ x: sx, y: sy, r: Math.max(3.2, sr) });
    }

    // Soft ink shadow pool below serpent
    ctx.beginPath();
    ctx.ellipse(0, sh * 0.34, sw * 0.45, 4.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(26, 17, 10, 0.22)';
    ctx.fill();

    // Curling quill-tail flourish behind segment 0
    var tail = segPoints[0];
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.quadraticCurveTo(tail.x - 10, tail.y - 8, tail.x - 15, tail.y + 3);
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Tapered overlapping iron-gall serpent segments
    for (var bi = 0; bi < segPoints.length; bi++) {
      var pt = segPoints[bi];
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fillStyle = bi % 2 === 0 ? PALETTE.inkDeep : PALETTE.ink;
      ctx.fill();

      // Faint amber/vermilion spine calligraphy mark for hazard clarity
      if (bi > 0 && bi < segPoints.length - 1) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y - pt.r * 0.42, Math.max(1.4, pt.r * 0.24), 0, Math.PI * 2);
        ctx.fillStyle = bi % 2 === 0 ? 'rgba(255, 191, 64, 0.58)' : 'rgba(224, 83, 60, 0.5)';
        ctx.fill();
      }
    }

    // Dripping trailing ink bead
    var dropIdx = 2;
    var dropPt = segPoints[dropIdx];
    var dropPhase = (t * 2.2 + phase) % 1;
    ctx.beginPath();
    ctx.arc(dropPt.x, dropPt.y + dropPt.r + dropPhase * 7, Math.max(1.2, 2.5 * (1 - dropPhase)), 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.globalAlpha = 1 - dropPhase;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Horned Serpent Head facing +X
    var head = segPoints[segPoints.length - 1];
    ctx.save();
    ctx.translate(head.x + 2, head.y);

    // Flicking forked vermilion tongue
    if (Math.sin(t * 9 + phase) > 0.25) {
      ctx.beginPath();
      ctx.moveTo(head.r * 0.7, 1);
      ctx.lineTo(head.r * 0.7 + 9, 1);
      ctx.lineTo(head.r * 0.7 + 13, -2.5);
      ctx.moveTo(head.r * 0.7 + 9, 1);
      ctx.lineTo(head.r * 0.7 + 13, 4.5);
      ctx.strokeStyle = PALETTE.vermilionLight;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Head silhouette with swept manuscript crest horns
    ctx.beginPath();
    ctx.moveTo(-head.r * 0.7, -head.r * 0.55);
    ctx.lineTo(-head.r * 1.15, -head.r * 1.15); // Rear crest horn
    ctx.lineTo(0, -head.r * 0.72);
    ctx.quadraticCurveTo(head.r * 1.15, -head.r * 0.55, head.r * 1.1, 0.5);
    ctx.quadraticCurveTo(head.r * 0.85, head.r * 0.8, -head.r * 0.5, head.r * 0.72);
    ctx.closePath();
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.fill();
    ctx.strokeStyle = '#ffbf47';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Glowing amber serpent eye with halo & vertical slit
    var eyeX = head.r * 0.34;
    var eyeYPos = -head.r * 0.16;
    var glow = ctx.createRadialGradient(eyeX, eyeYPos, 0.5, eyeX, eyeYPos, 8.5);
    glow.addColorStop(0, 'rgba(255, 224, 102, 0.95)');
    glow.addColorStop(0.45, 'rgba(245, 158, 25, 0.45)');
    glow.addColorStop(1, 'rgba(245, 158, 25, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(eyeX, eyeYPos, 8.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(eyeX, eyeYPos, 3.2, 2.6, -0.15, 0, Math.PI * 2);
    ctx.fillStyle = '#ffcb47';
    ctx.fill();
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.fillRect(eyeX - 0.55, eyeYPos - 2.2, 1.1, 4.4);

    ctx.restore();
    ctx.restore();
  }

  /**
   * Renders the animated hooded scribe protagonist:
   * - Walk cycle (alternating boots, torso bob, billowing cloak hem)
   * - Cranking arm pose (leaning forward turning circular handle arc)
   * - Feather calligraphy quill tucked into belt / hand
   * - Invulnerability blink & protective shimmer
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {Object} player - { x, y, w?, h?, vx?, vy?, facing?, dir?, grounded?, onGround?, cranking?, turning?, invuln?, invulnTimer?, invulnerable? }
   * @param {number} [time=0] - Elapsed time in seconds
   */
  function drawPlayer(ctx, player, time) {
    if (!ctx || !player) return;

    var x = Number(player.x) || 0;
    var y = Number(player.y) || 0;
    var w = Math.max(18, Number(player.w !== undefined ? player.w : player.width) || 28);
    var h = Math.max(28, Number(player.h !== undefined ? player.h : player.height) || 44);
    var vx = Number(player.vx) || 0;
    var vy = Number(player.vy) || 0;
    var facing =
      typeof player.facing === 'number'
        ? player.facing < 0 ? -1 : 1
        : typeof player.dir === 'number'
          ? player.dir < 0 ? -1 : 1
          : vx < -1
            ? -1
            : 1;
    var grounded =
      player.grounded !== undefined
        ? Boolean(player.grounded)
        : player.onGround !== undefined
          ? Boolean(player.onGround)
          : Math.abs(vy) < 12;
    var cranking = Boolean(player.cranking || player.turning);
    var invulnTime =
      typeof player.invulnTimer === 'number'
        ? player.invulnTimer
        : typeof player.invuln === 'number'
          ? player.invuln
          : 0;
    var invuln = Boolean(player.invulnerable || player.invuln === true || invulnTime > 0);
    var t = Number(time) || 0;

    var speed = Math.abs(vx);
    var walking = grounded && speed > 10 && !cranking;
    var walkCycle = walking ? t * (9 + Math.min(6, speed * 0.02)) : 0;
    var bob = walking ? Math.abs(Math.sin(walkCycle)) * 2.6 : cranking ? Math.sin(t * 9) * 1.4 : Math.sin(t * 2.8) * 0.8;
    var lean = cranking ? 0.16 : walking ? Math.min(0.11, speed * 0.0005) : !grounded ? 0.07 : 0;

    var footX = x + w * 0.5;
    var footY = y + h;

    ctx.save();

    // Invulnerability blink & soft gold shimmer
    if (invuln) {
      var blinkPhase = Math.floor(t * 16) % 2;
      ctx.globalAlpha = blinkPhase === 0 ? 0.36 : 0.92;
    }

    // Grounded contact shadow ellipse
    if (grounded) {
      ctx.beginPath();
      ctx.ellipse(footX, footY + 1, w * 0.48, 3.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(26, 17, 10, 0.25)';
      ctx.fill();
    }

    ctx.translate(footX, footY - bob);
    ctx.scale(facing, 1);

    /* 1. Animated Boots / Walk Cycle */
    var stride = walking ? Math.sin(walkCycle) * 7 : !grounded ? (vy < 0 ? 4.5 : -3.5) : 0;
    var liftL = walking ? Math.max(0, -Math.cos(walkCycle)) * 3.5 : !grounded ? 3 : 0;
    var liftR = walking ? Math.max(0, Math.cos(walkCycle)) * 3.5 : !grounded ? 1.5 : 0;

    // Back boot
    roundedRectPath(ctx, -6 - stride, -7 - liftL, 9, 6.5, 2.5);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Front boot
    roundedRectPath(ctx, -2 + stride, -7 - liftR, 9.5, 6.5, 2.5);
    ctx.fillStyle = PALETTE.wood;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.save();
    ctx.rotate(lean);

    /* 2. Flowing Feather Calligraphy Quill tucked at the back belt */
    ctx.save();
    var quillSway = Math.sin(t * 4.2 + (walking ? walkCycle : 0)) * 0.1 + (walking ? -0.18 : 0);
    ctx.translate(-7, -18);
    ctx.rotate(-0.62 + quillSway);
    // Quill vane (ivory feather)
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-5, -10, -2, -20);
    ctx.quadraticCurveTo(4, -12, 2, -2);
    ctx.closePath();
    ctx.fillStyle = PALETTE.vellumHighlight;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.05;
    ctx.stroke();
    // Gold rachis spine + dark ink nib tip
    ctx.beginPath();
    ctx.moveTo(0.5, 4);
    ctx.lineTo(-1.2, -18);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(1.5, 6.5);
    ctx.lineTo(-0.5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    /* 3. Lapis Lazuli Hooded Cloak Body */
    var hemSway = walking ? Math.sin(walkCycle) * 3.2 : !grounded ? -4.5 : Math.sin(t * 2.5) * 1.1;
    ctx.beginPath();
    ctx.moveTo(-6, -32);
    ctx.quadraticCurveTo(-13 + hemSway * 0.4, -19, -13 + hemSway, -6);
    ctx.quadraticCurveTo(0, -3.5, 11 - hemSway * 0.25, -7);
    ctx.quadraticCurveTo(11, -20, 7, -31);
    ctx.closePath();

    var cloakGrad = ctx.createLinearGradient(-12, -32, 12, -5);
    cloakGrad.addColorStop(0, PALETTE.lapisLight);
    cloakGrad.addColorStop(0.45, PALETTE.lapis);
    cloakGrad.addColorStop(1, PALETTE.lapisDeep);
    ctx.fillStyle = cloakGrad;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Burnished gold-leaf hem trim along bottom of cloak
    ctx.beginPath();
    ctx.moveTo(-12 + hemSway, -8);
    ctx.quadraticCurveTo(0, -5.5, 10 - hemSway * 0.25, -9);
    ctx.strokeStyle = PALETTE.goldHighlight;
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // Leather belt & brass clasp
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(-10, -18.5, 19, 3.6);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(0.5, -19, 4.5, 4.6);
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(0.5, -19, 4.5, 4.6);

    /* 4. Hooded Head & Face Shadow */
    ctx.beginPath();
    ctx.moveTo(-11, -27);
    ctx.quadraticCurveTo(-12, -41, 0, -43);
    ctx.quadraticCurveTo(10, -42, 11, -31);
    ctx.quadraticCurveTo(7, -25, 1, -25);
    ctx.quadraticCurveTo(-6, -25, -11, -27);
    ctx.closePath();
    ctx.fillStyle = cloakGrad;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDeep;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Deep hood opening shadow & warm eye glint
    ctx.beginPath();
    ctx.ellipse(4.2, -33.2, 5.2, 6.2, 0.12, 0, Math.PI * 2);
    ctx.fillStyle = '#18100a';
    ctx.fill();

    // Subtle warm parchment face edge + bright determined eye dot
    ctx.beginPath();
    ctx.ellipse(5.5, -33.2, 3.1, 4.2, 0.1, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.fillStyle = '#e7cca0';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(6.5, -34.0, 1.35, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(6.9, -34.3, 0.48, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.vellumHighlight;
    ctx.fill();

    // Gold trim framing front edge of hood
    ctx.beginPath();
    ctx.moveTo(0.5, -42.5);
    ctx.quadraticCurveTo(9, -40.5, 10.5, -31);
    ctx.strokeStyle = PALETTE.goldHighlight;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    /* 5. Arm Pose: Cranking circular arc OR natural walking swing */
    var shX = 3;
    var shY = -24;
    if (cranking) {
      var crankAngle = t * 8.5;
      var handX = 14 + Math.cos(crankAngle) * 5.2;
      var handY = -21 + Math.sin(crankAngle) * 5.2;

      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.quadraticCurveTo(shX + 6, shY + 2, handX, handY);
      ctx.strokeStyle = PALETTE.lapis;
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = PALETTE.inkDeep;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Gloved hand gripping capstan crank handle + subtle gold motion spark
      ctx.beginPath();
      ctx.arc(handX, handY, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#e7cca0';
      ctx.fill();
      ctx.strokeStyle = PALETTE.inkDeep;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(handX + 2, handY - 2, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.goldHighlight;
      ctx.fill();
    } else {
      var armSwing = walking ? -Math.sin(walkCycle) * 5 : !grounded ? -4 : 0;
      var hx = shX + 3.5 + armSwing;
      var hy = shY + 9.5;
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(hx, hy);
      ctx.strokeStyle = PALETTE.lapisLight;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = PALETTE.inkDeep;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(hx, hy, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = '#e7cca0';
      ctx.fill();
      ctx.strokeStyle = PALETTE.inkDeep;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    ctx.restore();

    // Subtle invulnerability protective ring
    if (invuln) {
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.ellipse(0, -22, 18, 26, 0, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.goldHighlight;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  /**
   * Renders creeping border ink tendrils scaling smoothly with ink bleed percentage.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} bleed - Ink bleed progress (accepts 0..1 normalized OR 0..100 percentage)
   * @param {number} [width=1280] - Stage width
   * @param {number} [height=720] - Stage height
   * @param {number} [time=0] - Elapsed time in seconds
   */
  function drawMarginaliaEncroachment(ctx, bleed, width, height, time) {
    if (!ctx) return;

    var raw = Number(bleed) || 0;
    // Accept either 0..1 fraction or 0..100 percentage cleanly
    var p = raw > 1 ? raw / 100 : raw;
    p = Math.max(0, Math.min(1, p));
    if (p <= 0.005) return;

    var w = Math.max(100, Number(width) || 1280);
    var h = Math.max(100, Number(height) || 720);
    var t = Number(time) || 0;
    var dangerPulse = p > 0.55 ? 0.5 + 0.5 * Math.sin(t * (3.5 + p * 4)) : 0;

    ctx.save();

    /* 1. Encroaching iron-gall border shadow vignette */
    var innerR = Math.max(w * 0.16, w * (0.58 - p * 0.34));
    var outerR = Math.hypot(w * 0.52, h * 0.52);
    var vig = ctx.createRadialGradient(w * 0.5, h * 0.5, innerR, w * 0.5, h * 0.5, outerR);
    vig.addColorStop(0, 'rgba(26, 17, 10, 0)');
    vig.addColorStop(
      0.7,
      'rgba(32, 18, 12, ' + (p * 0.34 + dangerPulse * 0.08).toFixed(3) + ')'
    );
    vig.addColorStop(
      1,
      'rgba(18, 10, 7, ' + (Math.min(0.86, 0.16 + p * 0.68)).toFixed(3) + ')'
    );
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    /* 2. Creeping ink tendrils anchored along all 4 edges (deterministic) */
    var rng = createRng(902107);
    var maxReach = Math.min(w, h) * (0.04 + p * 0.24);
    var sideCount = Math.round(6 + p * 14);
    ctx.lineCap = 'round';

    function drawEdgeTendril(sx, sy, nx, ny, scale, idx) {
      var len = maxReach * (0.5 + rng() * 0.85) * scale;
      if (len < 6) return;
      var tx = -ny;
      var ty = nx;
      var sway1 = (rng() - 0.5) * 42 + Math.sin(t * 1.4 + idx * 1.1) * (4 + p * 7);
      var sway2 = (rng() - 0.5) * 48 - Math.cos(t * 1.1 + idx * 0.8) * (4 + p * 8);

      var c1x = sx + nx * (len * 0.35) + tx * sway1;
      var c1y = sy + ny * (len * 0.35) + ty * sway1;
      var c2x = sx + nx * (len * 0.72) + tx * sway2;
      var c2y = sy + ny * (len * 0.72) + ty * sway2;
      var ex = sx + nx * len + tx * (sway2 * 0.35);
      var ey = sy + ny * len + ty * (sway2 * 0.35);

      var grad = ctx.createLinearGradient(sx, sy, ex, ey);
      grad.addColorStop(0, 'rgba(20, 12, 8, ' + (0.65 + p * 0.3).toFixed(3) + ')');
      grad.addColorStop(0.62, 'rgba(43, 28, 17, ' + (0.48 + p * 0.32).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(72, 34, 22, 0.14)');

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(1.4, (3 + rng() * 5.2) * (0.45 + p * 0.75) * scale);
      ctx.stroke();

      // Secondary curling marginalia offshoot
      var bLen = len * 0.44;
      var bx = c1x + (nx * 0.6 + tx * (idx % 2 === 0 ? 0.8 : -0.8)) * bLen;
      var by = c1y + (ny * 0.6 + ty * (idx % 2 === 0 ? 0.8 : -0.8)) * bLen;
      ctx.beginPath();
      ctx.moveTo(c1x, c1y);
      ctx.quadraticCurveTo((c1x + bx) * 0.5 + tx * 10, (c1y + by) * 0.5 + ty * 10, bx, by);
      ctx.strokeStyle = 'rgba(26, 17, 10, ' + (0.38 + p * 0.35).toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.9, 1.8 * scale);
      ctx.stroke();

      // Bead tip droplet (glints subtly vermilion/amber near max bleed)
      ctx.beginPath();
      ctx.arc(ex, ey, Math.max(1.6, (2.2 + rng() * 2.5) * (0.5 + p * 0.65)), 0, Math.PI * 2);
      ctx.fillStyle = p > 0.72 && idx % 3 === 0 ? PALETTE.vermilion : PALETTE.inkDeep;
      ctx.globalAlpha = 0.72;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Top & bottom borders
    for (var i = 0; i < sideCount; i++) {
      var u = (i + 0.3 + rng() * 0.4) / sideCount;
      var cornerBoost = 1 + Math.pow(Math.abs(u - 0.5) * 2, 2) * 0.75;
      drawEdgeTendril(u * w, 0, 0, 1, cornerBoost, i);
      drawEdgeTendril(u * w, h, 0, -1, cornerBoost, i + 40);
    }

    // Left & right borders
    var vCount = Math.max(4, Math.round(sideCount * 0.62));
    for (var j = 0; j < vCount; j++) {
      var v = (j + 0.3 + rng() * 0.4) / vCount;
      var vBoost = 1 + Math.pow(Math.abs(v - 0.5) * 2, 2) * 0.75;
      drawEdgeTendril(0, v * h, 1, 0, vBoost, j + 80);
      drawEdgeTendril(w, v * h, -1, 0, vBoost, j + 120);
    }

    /* 3. Heavy danger pulse hairline along outer border when bleed > 55% */
    if (p > 0.55) {
      ctx.strokeStyle = 'rgba(189, 51, 33, ' + (0.28 + dangerPulse * 0.42).toFixed(3) + ')';
      ctx.lineWidth = 3 + dangerPulse * 3;
      ctx.strokeRect(2, 2, w - 4, h - 4);
    }

    ctx.restore();
  }

  // Export onto shared namespace
  NS.PALETTE = PALETTE;
  NS.createParchmentCache = createParchmentCache;
  NS.drawGearTeeth = drawGearTeeth;
  NS.drawPlatform = drawPlatform;
  NS.drawCanal = drawCanal;
  NS.drawMooringTarget = drawMooringTarget;
  NS.drawBarge = drawBarge;
  NS.drawGearCoupling = drawGearCoupling;
  NS.drawPuzzleRing = drawPuzzleRing;
  NS.drawCapstan = drawCapstan;
  NS.drawInkHazard = drawInkHazard;
  NS.drawPlayer = drawPlayer;
  NS.drawMarginaliaEncroachment = drawMarginaliaEncroachment;
  NS.Sprites = NS.Sprites || {};
  NS.Sprites.PALETTE = PALETTE;
  NS.Sprites.createParchmentCache = createParchmentCache;
  NS.Sprites.drawGearTeeth = drawGearTeeth;
  NS.Sprites.drawPlatform = drawPlatform;
  NS.Sprites.drawCanal = drawCanal;
  NS.Sprites.drawMooringTarget = drawMooringTarget;
  NS.Sprites.drawBarge = drawBarge;
  NS.Sprites.drawGearCoupling = drawGearCoupling;
  NS.Sprites.drawPuzzleRing = drawPuzzleRing;
  NS.Sprites.drawCapstan = drawCapstan;
  NS.Sprites.drawInkHazard = drawInkHazard;
  NS.Sprites.drawPlayer = drawPlayer;
  NS.Sprites.drawMarginaliaEncroachment = drawMarginaliaEncroachment;
})(window);
