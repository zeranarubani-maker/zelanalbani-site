/*! scene.js — dependency-free canvas-2D wireframe scenes for ZEE.
 * API: window.ZEE_SCENES.mount(canvas, variant, opts) -> { destroy, setVariant }
 * Variants: z, pit, strata, lattice, nodes. ES2018, no assets, no WebGL. */
(function (window, document) {
  'use strict';

  /* 1 · Palette, budget, math */
  var BONE = [244, 243, 239], SIGNAL = [229, 83, 61];
  var TAU = Math.PI * 2, FIT = 0.66, SEG_BUDGET = 2400;
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')'; }
  function rng(seed) {
    return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  }

  /* 2 · Stage: camera, projection, depth fade, batched crisp strokes */
  function Stage(ctx) {
    this.ctx = ctx; this.w = 1; this.h = 1; this.dpr = 1;
    this.cx = 0.5; this.cy = 0.5; this.camZ = 7; this.radius = 3; this.focal = 1;
    this.yaw = 0; this.pitch = 0; this.cyw = 1; this.syw = 0; this.cpt = 1; this.spt = 0;
    this._a = { x: 0, y: 0, d: 0 }; this._b = { x: 0, y: 0, d: 0 };
    this.begin();
  }
  Stage.prototype.begin = function () {
    this.layers = []; this.index = {}; this.dots = []; this.dotIndex = {}; this.beacons = []; this.count = 0;
  };
  Stage.prototype.resize = function (w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr; this.cx = w / 2; this.cy = h / 2;
  };
  Stage.prototype.fit = function (r) {
    this.radius = r;
    this.focal = FIT * Math.min(this.w, this.h) * Math.sqrt(Math.max(0.25, this.camZ * this.camZ - r * r)) / r;
  };
  Stage.prototype.setCamera = function () {
    this.cyw = Math.cos(this.yaw); this.syw = Math.sin(this.yaw);
    this.cpt = Math.cos(this.pitch); this.spt = Math.sin(this.pitch);
  };
  Stage.prototype.proj = function (x, y, z, o) {
    var x1 = x * this.cyw + z * this.syw, z1 = z * this.cyw - x * this.syw;
    var y1 = y * this.cpt - z1 * this.spt, z2 = y * this.spt + z1 * this.cpt;
    var d = this.camZ - z2, k = this.focal / (d > 0.35 ? d : 0.35);
    o.x = this.cx + x1 * k; o.y = this.cy - y1 * k; o.d = d;
    return o;
  };
  Stage.prototype.fade = function (d) {
    return 0.3 + 0.7 * clamp((this.camZ + this.radius - d) / (2 * this.radius), 0, 1);
  };
  Stage.prototype.seg = function (ax, ay, az, bx, by, bz, rgb, w, a) {
    if (this.count >= SEG_BUDGET) return;
    var A = this.proj(ax, ay, az, this._a), B = this.proj(bx, by, bz, this._b);
    if (A.d < 0.4 || B.d < 0.4) return;
    var al = a * this.fade(Math.min(A.d, B.d));
    if (al < 0.015) return;
    var q = Math.max(1, Math.min(24, Math.round(al * 24)));
    var key = (rgb === SIGNAL ? 's' : 'b') + w + ':' + q, L = this.index[key];
    if (!L) { L = this.index[key] = { rgb: rgb, w: w, a: q / 24, pts: [] }; this.layers.push(L); }
    L.pts.push(A.x, A.y, B.x, B.y); this.count++;
  };
  Stage.prototype.dot = function (x, y, z, size, rgb, a) {
    var p = this.proj(x, y, z, this._a);
    if (p.d < 0.4) return;
    var al = a * this.fade(p.d);
    if (al < 0.02) return;
    var q = Math.max(1, Math.min(24, Math.round(al * 24)));
    var key = (rgb === SIGNAL ? 's' : 'b') + q, D = this.dotIndex[key];
    if (!D) { D = this.dotIndex[key] = { rgb: rgb, a: q / 24, pts: [] }; this.dots.push(D); }
    D.pts.push(p.x, p.y, size);
  };
  Stage.prototype.beacon = function (x, y, z, size, rgb, a) {
    var p = this.proj(x, y, z, this._a);
    if (p.d < 0.4) return;
    this.beacons.push({ x: p.x, y: p.y, s: size, rgb: rgb, a: a * this.fade(p.d) });
  };
  Stage.prototype.flush = function () {
    var ctx = this.ctx, dpr = this.dpr, i, j, L, D, B, x, y, ds;
    for (i = 0; i < this.dots.length; i++) {
      D = this.dots[i]; ctx.fillStyle = rgba(D.rgb, D.a); ctx.beginPath();
      for (j = 0; j < D.pts.length; j += 3) {
        ds = Math.max(1, Math.round(D.pts[j + 2]));
        x = Math.round(D.pts[j] * dpr - ds / 2) / dpr; y = Math.round(D.pts[j + 1] * dpr - ds / 2) / dpr;
        ctx.rect(x, y, ds / dpr, ds / dpr);
      }
      ctx.fill();
    }
    this.layers.sort(function (a, b) { return a.a - b.a; });
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (i = 0; i < this.layers.length; i++) {
      L = this.layers[i]; ctx.strokeStyle = rgba(L.rgb, L.a); ctx.lineWidth = L.w / dpr;
      ctx.beginPath();
      for (j = 0; j < L.pts.length; j += 4) {
        ctx.moveTo(L.pts[j], L.pts[j + 1]); ctx.lineTo(L.pts[j + 2], L.pts[j + 3]);
      }
      ctx.stroke();
    }
    for (i = 0; i < this.beacons.length; i++) {
      B = this.beacons[i]; ds = Math.max(1, Math.round(B.s));
      x = Math.round(B.x * dpr - ds / 2) / dpr; y = Math.round(B.y * dpr - ds / 2) / dpr;
      ctx.fillStyle = rgba(B.rgb, B.a); ctx.fillRect(x, y, ds / dpr, ds / dpr);
    }
  };

  /* 3 · Polyline and orbit helpers */
  function loop(st, p, n, rgb, w, a) {
    for (var i = 0, j, i3, j3; i < n; i++) {
      j = (i + 1) % n; i3 = i * 3; j3 = j * 3;
      st.seg(p[i3], p[i3 + 1], p[i3 + 2], p[j3], p[j3 + 1], p[j3 + 2], rgb, w, a);
    }
  }
  function path(st, p, n, rgb, w, a) {
    for (var i = 0, i3; i < n - 1; i++) {
      i3 = i * 3; st.seg(p[i3], p[i3 + 1], p[i3 + 2], p[i3 + 3], p[i3 + 4], p[i3 + 5], rgb, w, a);
    }
  }
  function orbitPoint(r, tx, tz, phase, ang, out) {
    var x0 = Math.cos(ang) * r, z0 = Math.sin(ang) * r;
    var y1 = -z0 * Math.sin(tx), z1 = z0 * Math.cos(tx);
    var x2 = x0 * Math.cos(tz) - y1 * Math.sin(tz), y2 = x0 * Math.sin(tz) + y1 * Math.cos(tz);
    out[0] = x2 * Math.cos(phase) + z1 * Math.sin(phase); out[1] = y2;
    out[2] = z1 * Math.cos(phase) - x2 * Math.sin(phase);
    return out;
  }
  function orbitRing(st, r, tx, tz, phase, rgb, w, a) {
    var n = 64, pts = [], p = [0, 0, 0];
    for (var i = 0; i < n; i++) { orbitPoint(r, tx, tz, phase, i / n * TAU, p); pts.push(p[0], p[1], p[2]); }
    loop(st, pts, n, rgb, w, a);
  }
  // Fit a static point cloud over all yaw angles and a pitch range.
  function fitCloud(st, pts, p0, p1) {
    var mx = 0, my = 0, pi, k, i, x, y, z, ca, sa, cp, sp, p, x1, z1, y1, z2, d;
    for (pi = 0; pi < 3; pi++) {
      p = pi === 0 ? p0 : (pi === 1 ? p1 : (p0 + p1) / 2);
      cp = Math.cos(p); sp = Math.sin(p);
      for (k = 0; k < 36; k++) {
        ca = Math.cos(k / 36 * TAU); sa = Math.sin(k / 36 * TAU);
        for (i = 0; i < pts.length; i += 3) {
          x = pts[i]; y = pts[i + 1]; z = pts[i + 2];
          x1 = x * ca + z * sa; z1 = z * ca - x * sa;
          y1 = y * cp - z1 * sp; z2 = y * sp + z1 * cp;
          d = Math.max(0.6, st.camZ - z2);
          if (Math.abs(x1) / d > mx) mx = Math.abs(x1) / d;
          if (Math.abs(y1) / d > my) my = Math.abs(y1) / d;
        }
      }
    }
    st.focal = Math.min(FIT * st.w / mx, FIT * st.h / my) * 0.99;
  }
  function boxCloud(hx, hy, hz) {
    var p = [], i, j, k;
    for (i = -1; i <= 1; i += 2) for (j = -1; j <= 1; j += 2) for (k = -1; k <= 1; k += 2) {
      p.push(i * hx, j * hy, k * hz);
    }
    return p;
  }

  /* 4 · Scenes */
  // 'z' — three twisted extruded slices, three orbit rings, crosshairs.
  var Z_EDGE = [2, 2, 22, 2, 22, 6.6, 9.2, 17.4, 22, 17.4, 22, 22, 2, 22, 2, 17.4, 14.8, 6.6, 2, 6.6];
  function drawZ(st, t) {
    var sep = 0.28 + 0.2 * Math.sin(t * 0.7), slices = [], k, i, a, ca, sa, x, y, z, pts;
    for (k = 0; k < 3; k++) {
      pts = []; z = (k - 1) * sep; a = (k - 1) * (0.05 + 0.03 * Math.sin(t * 0.8 + k));
      ca = Math.cos(a); sa = Math.sin(a);
      for (i = 0; i < 10; i++) {
        x = (Z_EDGE[i * 2] - 12) * 0.11; y = (Z_EDGE[i * 2 + 1] - 12) * 0.11;
        pts.push(x * ca + z * sa, y, z * ca - x * sa);
      }
      slices.push(pts);
    }
    for (k = 0; k < 3; k++) loop(st, slices[k], 10, BONE, 1, k === 1 ? 0.95 : 0.5);
    for (k = 0; k < 2; k++) for (i = 0; i < 10; i++) {
      var P = slices[k], Q = slices[k + 1], o = i * 3;
      st.seg(P[o], P[o + 1], P[o + 2], Q[o], Q[o + 1], Q[o + 2], BONE, 1, 0.4);
    }
    for (i = -1; i <= 1; i++) for (k = -1; k <= 1; k++) {
      x = i * 1.5; y = k * 1.5;
      st.seg(x - 0.08, y, -1.55, x + 0.08, y, -1.55, BONE, 1, 0.14);
      st.seg(x, y - 0.08, -1.55, x, y + 0.08, -1.55, BONE, 1, 0.14);
    }
    var rings = [[1.9, 1.2, 0.25, 0.12, BONE, 0.2], [2.4, 0.4, -0.52, -0.1, SIGNAL, 0.45], [2.9, 0.95, 0.6, 0.07, BONE, 0.13]];
    for (i = 0; i < 3; i++) orbitRing(st, rings[i][0], rings[i][1], rings[i][2], t * rings[i][3] + i * 1.4, rings[i][4], i === 1 ? 1.25 : 1, rings[i][5]);
    var m = orbitPoint(2.4, 0.4, -0.52, t * -0.1 + 1.4, t * 0.5 + 0.4, [0, 0, 0]);
    st.beacon(m[0], m[1], m[2], 3, SIGNAL, 1);
  }

  // 'pit' — ten irregular bench contours, haul-road spiral, trucks, ground grid.
  function pitR(a, l) { return (1.6 - l * 0.137) * (1 + 0.05 * Math.sin(3 * a + l * 0.8) + 0.022 * Math.sin(5 * a - l * 0.5)); }
  function pitY(a, l) { return 0.55 - l * 0.16 + 0.025 * Math.sin(2 * a + l * 1.1); }
  function drawPit(st, t) {
    var i, j, a, r, pts;
    for (i = 0; i < 10; i++) {
      pts = [];
      for (j = 0; j < 44; j++) { a = j / 44 * TAU; r = pitR(a, i); pts.push(Math.cos(a) * r, pitY(a, i), Math.sin(a) * r); }
      loop(st, pts, 44, BONE, 1, 0.7 - i * 0.05);
    }
    pts = [];
    for (j = 0; j <= 200; j++) {
      var u = j / 200, l = u * 9;
      a = 1.1 + u * TAU * 2.7; r = pitR(a, l) + 0.02;
      pts.push(Math.cos(a) * r, pitY(a, l) + 0.03, Math.sin(a) * r);
    }
    path(st, pts, 201, SIGNAL, 1.25, 0.8);
    for (i = 0; i < 4; i++) {
      j = Math.floor(((t * 0.012 + i * 0.25) % 1) * 200) * 3;
      st.beacon(pts[j], pts[j + 1] + 0.03, pts[j + 2], 3, BONE, 0.95);
    }
    for (i = -4; i <= 4; i++) {
      r = i * 0.46;
      st.seg(-1.84, -1.02, r, 1.84, -1.02, r, BONE, 1, 0.11);
      st.seg(r, -1.02, -1.84, r, -1.02, 1.84, BONE, 1, 0.11);
    }
  }

  // 'strata' — folded seams with a fault, sliding core sample, strike/dip glyph.
  var FAULT = 0.95, DROP = 0.17;
  function strataY(x, z, l) {
    var y = -1.02 + l * 0.29 + 0.15 * Math.sin(x * 1.2 + z * 0.55 + l * 0.5) + 0.045 * Math.sin(x * 2.9 - z * 0.3 + l * 1.4);
    return x > FAULT ? y - DROP : y;
  }
  function seam(st, z, l, x0, x1, n, rgb, w, a) {
    var pts = [], x;
    for (var i = 0; i <= n; i++) { x = x0 + (x1 - x0) * i / n; pts.push(x, strataY(x, z, l), z); }
    path(st, pts, n + 1, rgb, w, a);
  }
  function drawStrata(st, t) {
    var s, l, z, hot, i, a;
    for (s = 0; s < 6; s++) {
      z = -1.3 + s * 0.52;
      for (l = 0; l < 8; l++) {
        hot = l === 5; a = hot ? 1 : 0.15 + s * 0.035;
        seam(st, z, l, -2.8, FAULT, 14, hot ? SIGNAL : BONE, hot ? 1.25 : 1, a);
        seam(st, z, l, FAULT, 2.8, 8, hot ? SIGNAL : BONE, hot ? 1.25 : 1, a);
      }
    }
    var gx = -3.06, r = 0.12, cy = 1.1 - ((t * 0.07) % 2.1), ang, yy;
    st.seg(gx, 1.5, 0, gx, -1.5, 0, BONE, 1, 0.18);
    for (i = 0; i < 9; i++) { a = -1.5 + i * 0.375; st.seg(gx - 0.045, a, 0, gx + 0.045, a, 0, BONE, 1, 0.18); }
    for (i = 0; i < 3; i++) {
      yy = cy - 0.21 + i * 0.21;
      for (l = 0; l < 14; l++) {
        var a0 = l / 14 * TAU, a1 = (l + 1) / 14 * TAU;
        st.seg(gx + Math.cos(a0) * r, yy, Math.sin(a0) * r, gx + Math.cos(a1) * r, yy, Math.sin(a1) * r, BONE, 1, 0.7);
      }
    }
    for (i = 0; i < 6; i++) {
      ang = i / 6 * TAU;
      st.seg(gx + Math.cos(ang) * r, cy - 0.21, Math.sin(ang) * r, gx + Math.cos(ang) * r, cy + 0.21, Math.sin(ang) * r, BONE, 1, 0.7);
    }
  }
  function dipOverlay(st) {
    var ctx = st.ctx, k = Math.min(1, st.w / 400, st.h / 300), s = 24 * k;
    var x0 = st.w - 30 * k - s * 1.7, y0 = st.h - 30 * k, x1 = x0 + s * 1.6, y1 = y0 - s * 0.7;
    var ang = Math.atan2(y1 - y0, x1 - x0), px = Math.cos(ang + Math.PI / 2), py = Math.sin(ang + Math.PI / 2);
    ctx.save(); ctx.strokeStyle = rgba(BONE, 0.45); ctx.lineWidth = 1 / st.dpr; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0 - s * 0.3, y0 + s * 0.1); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.beginPath(); ctx.arc(x0, y0, s * 0.9, ang, 0.04); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1 - px * 4 * k, y1 - py * 4 * k); ctx.lineTo(x1 + px * 4 * k, y1 + py * 4 * k); ctx.stroke();
    ctx.restore();
  }

  // 'lattice' — animated height-field dot grid with ribs and signal packets.
  function latticeH(x, z, t) { return 0.28 * Math.sin(x * 1.2 + t * 0.55) + 0.2 * Math.sin(z * 1.4 - t * 0.42 + 1.2); }
  function drawLattice(st, t) {
    var n = st.w < 640 ? 30 : 48, span = 2.3, step = span * 2 / (n - 1), i, j, x, z, y, pts;
    for (i = 0; i < n; i++) {
      x = -span + i * step;
      for (j = 0; j < n; j++) {
        z = -span + j * step; y = latticeH(x, z, t);
        st.dot(x, y, z, 1, BONE, 0.32 + 0.3 * clamp(y + 0.5, 0, 1));
      }
    }
    for (i = 0; i < n; i += 8) {
      x = -span + i * step; pts = [];
      for (j = 0; j < n; j++) { z = -span + j * step; pts.push(x, latticeH(x, z, t), z); }
      path(st, pts, n, BONE, 1, 0.15);
      z = -span + i * step; pts = [];
      for (j = 0; j < n; j++) { x = -span + j * step; pts.push(x, latticeH(x, z, t), z); }
      path(st, pts, n, BONE, 1, 0.15);
    }
    for (i = 0; i < 7; i++) {
      var u = (t * 0.13 + i / 7) % 1; x = -1.95 + i * 0.65; z = -span + u * span * 2;
      st.beacon(x, latticeH(x, z, t) + 0.04, z, 3, SIGNAL, 0.95);
    }
  }

  // 'nodes' — 14-node sphere graph with ten signal pulses.
  var NET = (function () {
    var rand = rng(0x5eed11), pts = [], edges = [], pulses = [], i, j;
    for (i = 0; i < 14; i++) {
      var u = rand() * 2 - 1, a = rand() * TAU, s = Math.sqrt(1 - u * u), r = 1.62 + rand() * 0.28;
      pts.push([Math.cos(a) * s * r, u * r, Math.sin(a) * s * r]);
    }
    for (i = 0; i < 14; i++) for (j = i + 1; j < 14; j++) {
      var dx = pts[i][0] - pts[j][0], dy = pts[i][1] - pts[j][1], dz = pts[i][2] - pts[j][2];
      if (dx * dx + dy * dy + dz * dz < 2.89) edges.push([i, j]);
    }
    if (!edges.length) for (i = 0; i < 14; i++) edges.push([i, (i + 1) % 14]);
    for (i = 0; i < 10; i++) pulses.push([Math.floor(rand() * edges.length), rand(), 0.14 + rand() * 0.12]);
    return { pts: pts, edges: edges, pulses: pulses };
  })();
  function drawNodes(st, t) {
    var i, e, p, q, u;
    for (i = 0; i < NET.edges.length; i++) {
      e = NET.edges[i]; p = NET.pts[e[0]]; q = NET.pts[e[1]];
      st.seg(p[0], p[1], p[2], q[0], q[1], q[2], BONE, 1, 0.16);
    }
    for (i = 0; i < NET.pts.length; i++) { p = NET.pts[i]; st.beacon(p[0], p[1], p[2], 2, BONE, 0.8); }
    for (i = 0; i < NET.pulses.length; i++) {
      e = NET.edges[NET.pulses[i][0]]; p = NET.pts[e[0]]; q = NET.pts[e[1]];
      u = (t * NET.pulses[i][2] + NET.pulses[i][1]) % 1;
      st.beacon(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u, 3, SIGNAL, 0.95);
    }
  }

  // Static extents used for an exact, no-clip fit of the flat scenes.
  var PIT_CLOUD = (function () {
    var p = [], i, a;
    for (i = 0; i < 24; i++) {
      a = i / 24 * TAU;
      p.push(Math.cos(a) * 1.76, 0.65, Math.sin(a) * 1.76);
      p.push(Math.cos(a) * 0.42, -0.9, Math.sin(a) * 0.42);
    }
    p.push(-1.84, -1.02, -1.84, 1.84, -1.02, -1.84, -1.84, -1.02, 1.84, 1.84, -1.02, 1.84);
    return p;
  })();
  var STRATA_CLOUD = (function () {
    var p = boxCloud(2.8, 1.4, 1.3);
    p.push(-3.18, 1.5, 0, -3.18, -1.5, 0, -3.18, 1.36, 0.13,
      -3.18, 1.36, -0.13, -3.18, -1.35, 0.13, -3.18, -1.35, -0.13);
    return p;
  })();
  var LATTICE_CLOUD = boxCloud(2.35, 0.55, 2.35);

  /* 5 · Scene registry: camera z, bounding radius, motion, draw */
  var SCENES = {
    z: { camZ: 6.8, r: 2.98, yaw: function (t) { return 0.5 * Math.sin(t * 0.16); },
      pitch: function (t) { return 0.225 + 0.075 * Math.sin(t * 0.23 + 0.6); }, draw: drawZ },
    pit: { camZ: 6.9, r: 2.85, cloud: PIT_CLOUD, p0: 0.43, p1: 0.67,
      yaw: function (t) { return 0.42 * Math.sin(t * 0.1) + 0.12; }, pitch: function () { return 0.55; }, draw: drawPit },
    strata: { camZ: 7.2, r: 3.45, cloud: STRATA_CLOUD, p0: 0.08, p1: 0.32,
      yaw: function (t) { return 0.16 + 0.4 * Math.sin(t * 0.09); }, pitch: function () { return 0.2; }, draw: drawStrata, overlay: dipOverlay },
    lattice: { camZ: 7.0, r: 3.4, cloud: LATTICE_CLOUD, p0: 0.38, p1: 0.62,
      yaw: function (t) { return t * 0.12; }, pitch: function () { return 0.5; }, draw: drawLattice },
    nodes: { camZ: 7.3, r: 1.98, yaw: function (t) { return t * 0.17; },
      pitch: function (t) { return 0.22 + 0.07 * Math.sin(t * 0.14); }, draw: drawNodes }
  };
  var VARIANTS = ['z', 'pit', 'strata', 'lattice', 'nodes'];

  /* 6 · Public API: mount, resize, pause, pointer parallax */
  function mount(canvas, variant, opts) {
    if (!canvas || !canvas.getContext) return null;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    opts = opts || {};
    var stage = new Stage(ctx), parent = canvas.parentElement || canvas;
    var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || opts.reducedMotion === true || opts.still === true;
    var active = VARIANTS.indexOf(variant) >= 0 ? variant : 'z';
    var t = 0, raf = 0, prev = 0, pending = 0, visible = true, dead = false, ro = null, io = null;
    var yawOff = 0, pitchOff = 0, tYaw = 0, tPitch = 0;

    function fitScene() {
      var sc = SCENES[active];
      stage.camZ = sc.camZ; stage.radius = sc.r;
      if (sc.cloud) fitCloud(stage, sc.cloud, sc.p0, sc.p1); else stage.fit(sc.r);
    }
    function render(now) {
      var sc = SCENES[active], d = stage.dpr;
      stage.yaw = sc.yaw(now) + yawOff; stage.pitch = sc.pitch(now) + pitchOff;
      stage.setCamera(); stage.begin(); sc.draw(stage, now);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(d, 0, 0, d, 0, 0); stage.flush();
      if (sc.overlay) sc.overlay(stage, now);
    }
    function measure() {
      if (dead) return;
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(1, rect.width || canvas.clientWidth || 300);
      var h = Math.max(1, rect.height || canvas.clientHeight || 150);
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var bw = Math.max(1, Math.round(w * dpr)), bh = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;
      stage.resize(w, h, bw / w); fitScene(); render(reduced ? 0 : t);
    }
    function canRun() { return !reduced && !dead && visible && !document.hidden; }
    function stop() { if (raf) { window.cancelAnimationFrame(raf); raf = 0; } prev = 0; }
    function start() { if (!raf && canRun()) raf = window.requestAnimationFrame(tick); }
    function tick(now) {
      raf = 0;
      if (!canRun()) { prev = 0; return; }
      if (!prev) prev = now;
      var dt = Math.min(0.05, (now - prev) / 1000); prev = now; t += dt;
      var k = 1 - Math.exp(-6 * dt);
      yawOff += (tYaw - yawOff) * k; pitchOff += (tPitch - pitchOff) * k;
      render(t); raf = window.requestAnimationFrame(tick);
    }
    function onPointer(e) {
      var r = parent.getBoundingClientRect();
      if (!r.width || !r.height) return;
      tYaw = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1) * 0.25;
      tPitch = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1) * -0.12;
    }
    function onLeave() { tYaw = 0; tPitch = 0; }
    function onVis() { if (document.hidden) stop(); else start(); }
    function onResize() {
      if (dead || pending) return;
      pending = window.requestAnimationFrame(function () { pending = 0; measure(); });
    }
    if ('ResizeObserver' in window) { ro = new ResizeObserver(onResize); ro.observe(canvas); }
    window.addEventListener('resize', onResize);
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) start(); else stop();
      });
      io.observe(canvas);
    }
    document.addEventListener('visibilitychange', onVis);
    if (!reduced && opts.parallax !== false) {
      parent.addEventListener('pointermove', onPointer, { passive: true });
      parent.addEventListener('pointerleave', onLeave, { passive: true });
      parent.addEventListener('pointercancel', onLeave, { passive: true });
    }
    measure(); start();

    function setVariant(v) {
      if (dead || VARIANTS.indexOf(v) < 0 || v === active) return;
      active = v; fitScene(); render(reduced ? 0 : t); start();
    }
    function destroy() {
      if (dead) return;
      dead = true; stop();
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      if (pending) { window.cancelAnimationFrame(pending); pending = 0; }
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      parent.removeEventListener('pointermove', onPointer);
      parent.removeEventListener('pointerleave', onLeave);
      parent.removeEventListener('pointercancel', onLeave);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    return { destroy: destroy, setVariant: setVariant };
  }

  window.ZEE_SCENES = window.ZEE_SCENES || {};
  window.ZEE_SCENES.mount = mount;
  window.ZEE_SCENES.variants = VARIANTS.slice();
})(window, document);
