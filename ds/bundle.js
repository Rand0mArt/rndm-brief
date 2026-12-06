/* RNDM Design System — bundle.js
   Fondos vivos: Aura generativa, Patrón hex animado y Galaxia viva. Movimiento: aviso, pestañas,
   baraja, cargando, tareaHecha, tramos. JS vanilla, sin dependencias.
   Uso: RNDM.fondos.aura(el, { semilla, familia, vivo })
        RNDM.fondos.patron(canvas, { combinacion, composicion, semilla, densidad, escala, vivo, velocidad })
   Misma receta (familia/combinación · composición · semilla) = mismo fondo. */
(function () {
  'use strict';

  // ---------- azar con semilla ----------
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function nuevaSemilla() { return Math.floor(Math.random() * 9999) + 1; }
  var reducido = function () { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); };

  // ---------- paleta (oficial Evolución) ----------
  var P = { bg: '#101624', deep: '#06205D', cobalt: '#0026A6', ocean: '#13528E', mid: '#1F8FC4', aqua: '#6BE3C9', aquaL: '#8DEED8', light: '#C6C6C6', paper: '#EAF0FA', accent: '#E6FB5C' };

  // =====================================================================
  //  AURA GENERATIVA
  //  La semilla decide: cuántas luces (2–3), por qué orillas entran, su
  //  tamaño y color, el ángulo de la escalera de fondo y la forma del núcleo.
  //  El núcleo oscuro y el grano los pone la clase r-aura (bundle.css).
  // =====================================================================
  var FAMILIAS = {
    base:     { filo: [P.paper, P.aquaL], halo: [P.aqua, P.aquaL], fondo: [P.mid, P.ocean], ancho: [.8, 1.25] },
    fino:     { filo: [P.paper], halo: [P.aqua, P.mid], fondo: [P.mid, P.ocean], ancho: [.5, .75] },
    profundo: { filo: [P.aqua, P.aquaL], halo: [P.mid, P.ocean], fondo: [P.ocean, P.deep], ancho: [1.1, 1.5] },
    cobalto:  { filo: [P.paper], halo: [P.mid, P.aqua], fondo: [P.cobalt], ancho: [1, 1.4] },
    chispa:   { filo: [P.accent], halo: [P.aqua, P.aquaL], fondo: [P.mid, P.ocean], ancho: [.8, 1.2] }
  };

  function hexA(h, a) { var n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a.toFixed(2) + ')'; }
  function de(lista, r) { return lista[Math.floor(r() * lista.length)]; }
  // punto sobre el marco (0..1 recorre el perímetro)
  function enMarco(u) { u = ((u % 1) + 1) % 1; var k = u * 4, f = (k % 1) * 100;
    return k < 1 ? [f, 0] : k < 2 ? [100, f] : k < 3 ? [100 - f, 100] : [0, 100 - f]; }

  /* La semilla decide: colores del filo, halo y fondo dentro de la familia,
     grosor de la luz, hacia qué lado se carga y 1–2 destellos sobre el marco.
     El centro SIEMPRE queda ink-900. */
  function aura(el, op) {
    op = op || {};
    var semilla = op.semilla || nuevaSemilla(), familia = op.familia in FAMILIAS ? op.familia : 'base';
    var F = FAMILIAS[familia], r = mulberry(semilla * 31 + 7);
    var ancho = F.ancho[0] + r() * (F.ancho[1] - F.ancho[0]);
    el.classList.add('r-aura');
    el.style.setProperty('--aura-filo', hexA(de(F.filo, r), .85 + r() * .12));
    el.style.setProperty('--aura-halo', hexA(de(F.halo, r), .7 + r() * .2));
    el.style.setProperty('--aura-fondo', hexA(de(F.fondo, r), familia === 'cobalto' ? .9 : .35 + r() * .25));
    el.style.setProperty('--aura-ancho', ancho.toFixed(2));
    el.style.setProperty('--aura-dx', ((r() - .5) * 3).toFixed(2));
    el.style.setProperty('--aura-dy', ((r() - .5) * 3).toFixed(2));
    var n = 1 + (r() < .5 ? 1 : 0), capas = [], u0 = r();
    for (var i = 0; i < n; i++) {
      var pt = enMarco(u0 + i * (.35 + r() * .3)), c = i === 0 ? de(F.halo, r) : de(F.filo, r);
      capas.push('radial-gradient(' + (18 + r() * 14).toFixed(0) + '% ' + (14 + r() * 10).toFixed(0) + '% at ' + pt[0].toFixed(0) + '% ' + pt[1].toFixed(0) + '%, ' + hexA(c, .55 + r() * .25) + ' 0%, ' + hexA(c, 0) + ' 70%)');
    }
    el.style.backgroundImage = capas.join(', ');
    el.style.setProperty('--aura-desfase', '-' + (r() * 40).toFixed(1) + 's');
    el.classList.toggle('r-aura--vivo', op.vivo === true && !reducido()); // 8B: respira orgánico; el desfase hace que cada semilla respire distinto
    if (op.vivo) el.style.animationDelay = [11, 13, 17, 23].map(function (d) { return '-' + (r() * d * 2).toFixed(1) + 's'; }).join(', ');
    el.dataset.receta = 'aura · ' + familia + ' · #' + semilla;
    return { receta: el.dataset.receta, semilla: semilla, familia: familia };
  }

  // =====================================================================
  //  PATRÓN HEX (mismo algoritmo que el generador, con tiempo)
  //  El tiempo mueve el "viento" del campo: las manchas se deforman y
  //  respiran en su lugar, no se deslizan.
  // =====================================================================
  var COMBINACIONES = {
    colonia: { nombre: 'Colonia', ground: 'bg',
      layers: [{ to: .30, g: 'dot', c: 'deep', k: .5 }, { to: .42, g: 'ring', c: 'ocean' }, { to: .52, g: 'hatch', c: 'aqua' }, { to: 1, g: 'hexHole', c: 'accent' }],
      vein: { g: 'hatch', c: 'ocean', w: .045 } },
    circuito: { nombre: 'Circuito', ground: 'bg',
      layers: [{ to: .40, g: 'none' }, { to: .55, g: 'ringDot', c: 'accent', k: .85 }, { to: .68, g: 'hex', c: 'aqua', k: .9 }, { to: 1, g: 'hexHole', c: 'aqua' }],
      vein: { g: 'dot', c: 'ocean', w: .03 } },
    glaciar: { nombre: 'Glaciar', ground: 'bg',
      layers: [{ to: .28, g: 'hex', c: 'deep' }, { to: .44, g: 'hex', c: 'ocean' }, { to: .58, g: 'ring', c: 'mid' }, { to: .72, g: 'dot', c: 'aqua' }, { to: 1, g: 'spark', c: 'accent', k: .35 }],
      vein: null },
    chispa: { nombre: 'Chispa', ground: 'bg',
      layers: [{ to: .46, g: 'dot', c: 'deep', k: .35 }, { to: .60, g: 'ring', c: 'ocean' }, { to: .72, g: 'ringDot', c: 'aqua' }, { to: 1, g: 'spark', c: 'accent' }],
      vein: { g: 'tri', c: 'mid', w: .025 } },
    bloque: { nombre: 'Bloque', ground: 'aqua',
      layers: [{ to: .34, g: 'hexHole', c: 'deep' }, { to: .48, g: 'hatch', c: 'ocean' }, { to: .60, g: 'none' }, { to: .74, g: 'dot', c: 'deep', k: .8 }, { to: 1, g: 'hex', c: 'bg' }],
      vein: { g: 'hatch', c: 'accent', w: .03 } },
    musgo: { nombre: 'Musgo', ground: 'deep',
      layers: [{ to: .30, g: 'hex', c: 'bg' }, { to: .45, g: 'hatch', c: 'aqua' }, { to: .58, g: 'ring', c: 'mid' }, { to: .70, g: 'hatch', c: 'light' }, { to: 1, g: 'hexHole', c: 'accent' }],
      vein: { g: 'dot', c: 'aqua', w: .04 } },
    cobalto: { nombre: 'Cobalto', ground: 'cobalt',
      layers: [{ to: .34, g: 'dot', c: 'deep', k: .45 }, { to: .48, g: 'ring', c: 'mid' }, { to: .62, g: 'hex', c: 'deep' }, { to: .76, g: 'hatch', c: 'aqua' }, { to: 1, g: 'spark', c: 'accent', k: .5 }],
      vein: { g: 'dot', c: 'aqua', w: .03 } },
    marea: { nombre: 'Marea', ground: 'bg',
      layers: [{ to: .36, g: 'none' }, { to: .48, g: 'dot', c: 'ocean', k: .6 }, { to: .60, g: 'ring', c: 'mid' }, { to: .74, g: 'hexHole', c: 'aqua' }, { to: 1, g: 'hex', c: 'accent', k: .7 }],
      vein: { g: 'hatch', c: 'deep', w: .05 } }
  };
  // Solo texturas no figurativas (D, 5 dic): la composición Sello se retiró.
  var COMPOSICIONES = { campo: 'Campo', mosaico: 'Mosaico' };

  function hash(x, y, s) { var h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, s) { var t = 0, amp = .5, f = 1, n = 0; for (var o = 0; o < 4; o++) { t += amp * vnoise(x * f, y * f, s + o * 17); n += amp; amp *= .5; f *= 2.03; } return t / n; }
  function campo(x, y, s, t) {
    var ct = Math.cos(t), st = Math.sin(t);
    var wx = fbm(x + 3.1 + .55 * ct, y + 7.7 + .55 * st, s + 101), wy = fbm(x - 5.3 - .55 * st, y + 1.9 + .55 * ct, s + 202);
    var v = fbm(x + 1.6 * (wx - .5) * 2, y + 1.6 * (wy - .5) * 2, s);
    return Math.min(1, Math.max(0, (v - .5) * 1.9 + .5));
  }
  function hexPath(ctx, x, y, r) { ctx.beginPath(); for (var i = 0; i < 6; i++) { var a = Math.PI / 180 * (60 * i - 90); var px = x + r * Math.cos(a), py = y + r * Math.sin(a); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.closePath(); }
  function glifo(ctx, g, x, y, r, k, col, ground) {
    var s = r * k; ctx.fillStyle = col; ctx.strokeStyle = col;
    switch (g) {
      case 'hex': hexPath(ctx, x, y, s * .92); ctx.fill(); break;
      case 'hexHole': hexPath(ctx, x, y, s * .92); ctx.fill(); ctx.fillStyle = ground; hexPath(ctx, x, y, s * .38); ctx.fill(); break;
      case 'ring': ctx.lineWidth = Math.max(1, r * .16); hexPath(ctx, x, y, s * .72); ctx.stroke(); break;
      case 'dot': ctx.beginPath(); ctx.arc(x, y, s * .34, 0, 7); ctx.fill(); break;
      case 'ringDot': ctx.lineWidth = Math.max(1, r * .14); ctx.beginPath(); ctx.arc(x, y, s * .5, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, s * .14, 0, 7); ctx.fill(); break;
      case 'hatch': ctx.save(); hexPath(ctx, x, y, r * .95); ctx.clip(); ctx.lineWidth = Math.max(1, r * .13 * k); ctx.beginPath(); for (var i = -2; i <= 2; i++) { var o = i * r * .45; ctx.moveTo(x - r + o, y + r); ctx.lineTo(x + r + o, y - r); } ctx.stroke(); ctx.restore(); break;
      case 'spark': var R = s * .9, w = R * .22; ctx.beginPath(); ctx.moveTo(x, y - R); ctx.quadraticCurveTo(x + w, y - w, x + R, y); ctx.quadraticCurveTo(x + w, y + w, x, y + R); ctx.quadraticCurveTo(x - w, y + w, x - R, y); ctx.quadraticCurveTo(x - w, y - w, x, y - R); ctx.fill(); break;
      case 'tri': ctx.beginPath(); ctx.moveTo(x, y - s * .55); ctx.lineTo(x + s * .5, y + s * .35); ctx.lineTo(x - s * .5, y + s * .35); ctx.closePath(); ctx.fill(); break;
    }
  }

  function dibujarPatron(ctx, W, H, st, t) {
    var pr = COMBINACIONES[st.combinacion] || COMBINACIONES.colonia, ground = P[pr.ground];
    ctx.fillStyle = ground; ctx.fillRect(0, 0, W, H);
    var r = Math.min(W, H) / st.densidad / 1.73, dx = Math.sqrt(3) * r, dy = 1.5 * r;
    var freq = st.escala / Math.min(W, H), cx = W / 2, cy = H * (op.cy || .5), RR = Math.min(W, H) * .4;
    var rnd = mulberry(st.semilla * 7 + 3), cols = Math.ceil(W / dx) + 2, rows = Math.ceil(H / dy) + 2;
    for (var j = -1; j < rows; j++) {
      for (var i = -1; i < cols; i++) {
        var x = i * dx + (j & 1 ? dx / 2 : 0), y = j * dy, fx = x * freq, fy = y * freq, inside = true, edge = 1;
        if (st.composicion === 'sello') {
          var ox = x - cx, oy = y - cy, ax = Math.abs(ox), ay = Math.abs(oy);
          var hd = Math.max(ax * 2 / Math.sqrt(3), ax / Math.sqrt(3) + ay);
          inside = hd <= RR; edge = hd / RR;
          var a = Math.atan2(oy, ox), rr = Math.hypot(ox, oy), seg = Math.PI / 3;
          a = ((a % seg) + seg) % seg; if (a > seg / 2) a = seg - a;
          fx = rr * Math.cos(a) * freq * 1.4; fy = rr * Math.sin(a) * freq * 1.4;
        } else if (st.composicion === 'mosaico') { fx = Math.abs(x - cx) * freq; fy = Math.abs(y - cy) * freq; }
        var jit = rnd();
        if (!inside) { if (jit < .16) glifo(ctx, 'dot', x, y, r, .5, P.deep, ground); continue; }
        if (st.composicion === 'sello' && edge > .9) { if ((i + j) % 2 === 0) glifo(ctx, 'ringDot', x, y, r, .8, P.accent, ground); continue; }
        var f = campo(fx, fy, st.semilla, t);
        if (st.composicion === 'sello') f = Math.min(1, f * .9 + (1 - edge) * .3 + .06);
        if (st.composicion === 'sello' && edge < .12) continue;
        if (pr.vein) { var v = campo(fx * 1.3 + 9, fy * 1.3 - 4, st.semilla + 55, -t * .7); if (Math.abs(v - .5) < pr.vein.w) { glifo(ctx, pr.vein.g, x, y, r, .95, P[pr.vein.c], ground); continue; } }
        var lo = 0;
        for (var n = 0; n < pr.layers.length; n++) {
          var L = pr.layers[n];
          if (f <= L.to) {
            if (L.g === 'none') break;
            var u = (f - lo) / Math.max(.001, L.to - lo), core = Math.min(u, 1 - u) * 2;
            var k = (L.k || 1) * (.62 + .38 * Math.min(1, core * 1.6));
            if (core < .18 && jit < .35) break;
            glifo(ctx, L.g, x, y, r, k, P[L.c], ground); break;
          }
          lo = L.to;
        }
      }
    }
    if (st.composicion === 'sello') {
      var pulso = 1.6 * (1 + .08 * Math.sin(t * 3));
      glifo(ctx, 'spark', cx, cy, RR * .1, pulso, P.accent, ground);
    }
  }

  function patron(canvas, op) {
    op = op || {};
    if (canvas._rndmStop) canvas._rndmStop();
    var st = {
      combinacion: op.combinacion in COMBINACIONES ? op.combinacion : 'colonia',
      composicion: op.composicion in COMPOSICIONES ? op.composicion : 'campo',
      semilla: op.semilla || nuevaSemilla(), densidad: op.densidad || 30, escala: op.escala || 2.6
    };
    var vel = op.velocidad || 1, vivo = op.vivo !== false && !reducido();
    var ctx = canvas.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    function medir() {
      var b = canvas.getBoundingClientRect(), w = Math.max(1, Math.round((b.width || canvas.width) * dpr)), h = Math.max(1, Math.round((b.height || canvas.height) * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
    var t0 = performance.now(), raf = 0, ultimo = 0, visible = true;
    function cuadro(ahora) {
      raf = requestAnimationFrame(cuadro);
      if (!visible || ahora - ultimo < 66) return; // ~15 cuadros/s: suave y barato
      ultimo = ahora; medir();
      dibujarPatron(ctx, canvas.width, canvas.height, st, (ahora - t0) / 1000 * .12 * vel);
    }
    medir(); dibujarPatron(ctx, canvas.width, canvas.height, st, 0);
    var io = null;
    if (vivo) {
      if ('IntersectionObserver' in window) { io = new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }); io.observe(canvas); }
      raf = requestAnimationFrame(cuadro);
    }
    canvas._rndmStop = function () { cancelAnimationFrame(raf); if (io) io.disconnect(); };
    canvas.dataset.receta = (COMBINACIONES[st.combinacion].nombre + ' · ' + COMPOSICIONES[st.composicion] + ' · #' + st.semilla).toLowerCase();
    return { receta: canvas.dataset.receta, semilla: st.semilla, combinacion: st.combinacion, composicion: st.composicion, detener: canvas._rndmStop };
  }

  function azar(lista, r) { return lista[Math.floor((r || Math.random)() * lista.length)]; }

  var ns = {
    fondos: {
      aura: aura,
      patron: patron,
      familias: Object.keys(FAMILIAS),
      combinaciones: Object.keys(COMBINACIONES),
      composiciones: Object.keys(COMPOSICIONES),
      /* Un fondo nuevo cada vez: elige combinación, composición y semilla al azar. */
      patronAlAzar: function (canvas, op) { op = op || {}; return patron(canvas, { combinacion: op.combinacion || azar(Object.keys(COMBINACIONES)), composicion: op.composicion || azar(['campo', 'campo', 'mosaico']), semilla: nuevaSemilla(), vivo: op.vivo, densidad: op.densidad }); },
      auraAlAzar: function (el, op) { op = op || {}; return aura(el, { familia: op.familia || azar(['base', 'base', 'fino', 'profundo', 'cobalto', 'chispa']), semilla: nuevaSemilla(), vivo: op.vivo }); }
    }
  };

  // =====================================================================
  //  GALAXIA VIVA (animación 9B, D 6 dic)
  //  Espiral de hexágonos sobre rejilla fija. Los brazos giran y se tuercen
  //  (más rápido al centro) y cada hexágono se reacomoda a saltos (8 por s,
  //  cada uno a destiempo): crece, se vacía, cambia de tono. Bucle perfecto
  //  cada `ciclo` segundos. Nunca toca las orillas.
  //  Uso: RNDM.galaxia(canvas, { semilla, ciclo, paso, vivo, fondo, escala })
  // =====================================================================
  function ruidoPolar(r, nu, nw, su, sw, oct) {
    var out = new Float32Array(nu * nw), amp = 1, tot = 0;
    for (var o = 0; o < oct; o++) {
      var gu = Math.max(2, Math.round(su * Math.pow(2, o))), gw = Math.max(2, Math.round(sw * Math.pow(2, o))), g = new Float32Array(gu * gw);
      for (var k = 0; k < g.length; k++) g[k] = r();
      for (var a = 0; a < nu; a++) {
        var fu = a / (nu - 1) * (gu - 1), u0 = Math.floor(fu), u1 = Math.min(gu - 1, u0 + 1), tu = fu - u0; tu = tu * tu * (3 - 2 * tu);
        for (var b = 0; b < nw; b++) {
          var fw = b / nw * gw, w0 = Math.floor(fw) % gw, w1 = (w0 + 1) % gw, tw = fw - Math.floor(fw); tw = tw * tw * (3 - 2 * tw);
          var v0 = g[u0 * gw + w0] * (1 - tw) + g[u0 * gw + w1] * tw, v1 = g[u1 * gw + w0] * (1 - tw) + g[u1 * gw + w1] * tw;
          out[a * nw + b] += amp * (v0 * (1 - tu) + v1 * tu);
        }
      }
      tot += amp; amp *= .55;
    }
    for (var q = 0; q < out.length; q++) out[q] /= tot;
    return out;
  }
  function galaxia(canvas, op) {
    op = op || {};
    var semilla = op.semilla || 7, r = mulberry(semilla), ciclo = Math.max(10, Math.round((op.ciclo || 60) / 2) * 2), vivo = op.vivo !== false && !reducido();
    var dpr = Math.min(2, window.devicePixelRatio || 1), ctx = canvas.getContext('2d');
    var W = canvas.clientWidth || canvas.width, H = canvas.clientHeight || canvas.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var C = { ink: '#101624', deep: P.deep, cob: P.cobalt, oce: P.ocean, cer: P.mid, mint: P.aqua, lima: P.accent, gris: P.light };
    var paso = op.paso || Math.max(4, W / 230), RH = paso * Math.sqrt(3) / 2, K = 2.9, vertical = H > W * 1.1, tilt = (vertical ? 72 : -18) * Math.PI / 180, sq = .6;
    var R0 = (vertical ? Math.min(H * .375, W * .62) : Math.min(W * .375, H * .62)) * (op.escala || 1), cx = W / 2, cy = H * (op.cy || .5), marg = Math.max(18, Math.min(W, H) * .055);
    var NU = 200, NW = 360, LMIN = Math.log(.012), LMAX = Math.log(1.05);
    var raya = ruidoPolar(r, NU, NW, 4, 70, 5), grumo = ruidoPolar(r, NU, NW, 6, 10, 3), cambio = ruidoPolar(r, NU, NW, 5, 24, 3);
    var cel = [], ct = Math.cos(tilt), st = Math.sin(tilt);
    for (var j = 0; j * RH < H + RH; j++) for (var i = 0; i * paso < W + paso; i++) {
      var x = i * paso + (j % 2 ? paso / 2 : 0), y = j * RH, m = Math.min(x, y, W - x, H - y);
      if (m < marg) continue;
      var dx = x - cx, dy = y - cy, gx = dx * ct + dy * st, gy = (-dx * st + dy * ct) / sq, rr = Math.hypot(gx, gy) / R0;
      if (rr > 1.05) continue;
      var lr = Math.log(Math.max(rr, .012));
      cel.push({ x: x, y: y, r: rr, lr: lr, th: Math.atan2(gy, gx), ui: Math.min(NU - 1, Math.max(0, Math.round((lr - LMIN) / (LMAX - LMIN) * (NU - 1)))), ef: Math.min(1, (m - marg) / (marg * 1.4)), j: r() });
    }
    var estrellas = [];
    for (var e = 0; e < Math.round(W * H / 20000); e++) estrellas.push({ x: marg + r() * (W - 2 * marg), y: marg + r() * (H - 2 * marg), R: [.6, .8, 1.2][Math.floor(r() * 3)] * paso / 5, c: ['lima', 'gris', 'mint', 'gris'][Math.floor(r() * 4)], f: 1 + Math.floor(r() * 4), p: r() });
    var TAU = Math.PI * 2;
    function campo(c, t) {
      var phi = TAU * t / ciclo, w = c.th - K * c.lr - phi - .55 * (1 - Math.min(1, c.r)) * Math.sin(phi);
      w = ((w % TAU) + TAU) % TAU;
      var wi = Math.floor(w / TAU * NW) % NW, arm = 0;
      var brazos = [[0, 1], [Math.PI, 1], [Math.PI * .55, .45], [Math.PI * 1.55, .45]];
      for (var b = 0; b < 4; b++) { var d = ((w - brazos[b][0] + Math.PI) % TAU + TAU) % TAU - Math.PI, an = .3 + .55 * c.r; arm = Math.max(arm, brazos[b][1] * Math.exp(-(d / an) * (d / an))); }
      var k = c.ui * NW + wi, wv = Math.floor((((c.th - K * c.lr + 3 * phi) % TAU + TAU) % TAU) / TAU * NW) % NW;
      var sr = Math.max(0, (raya[k] - .3) / .45); sr = Math.pow(sr, 1.6);
      var cl = grumo[k] * .6 + cambio[c.ui * NW + wv] * .6;
      var env = Math.max(0, 1 - Math.pow(c.r, 2.5)), disco = .22 * Math.exp(-c.r / .35);
      var core = Math.exp(-(c.r / .045) * (c.r / .045)) * 1.3 + Math.exp(-(c.r / .13) * (c.r / .13)) * .35;
      return Math.max(0, (arm * (.15 + 1.35 * sr) * (.25 + .7 * cl) * env * (1.35 - .55 * c.r) + disco * sr * 1.4 + core * (.6 + .6 * sr)) * 1.45 * c.ef);
    }
    function hexa(p, x, y, R) { for (var k = 0; k < 6; k++) { var a = (60 * k - 90) * Math.PI / 180, px = x + R * Math.cos(a), py = y + R * Math.sin(a); k ? p.lineTo(px, py) : p.moveTo(px, py); } p.closePath(); }
    function cuadro(t) {
      var capas = {};
      function capa(col, tipo) { var key = col + tipo; return capas[key] || (capas[key] = { col: col, tipo: tipo, p: new Path2D() }); }
      ctx.clearRect(0, 0, W, H);
      if (op.fondo !== false) { ctx.fillStyle = C.ink; ctx.fillRect(0, 0, W, H); }
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R0 * .3);
      g.addColorStop(0, 'rgba(230,251,92,.38)'); g.addColorStop(.4, 'rgba(107,227,201,.12)'); g.addColorStop(1, 'rgba(31,143,196,0)');
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt); ctx.scale(1, .75); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R0 * .3, 0, TAU); ctx.fill(); ctx.restore();
      for (var n = 0; n < cel.length; n++) {
        var c = cel[n], tc = vivo ? Math.floor((t + c.j / 8) * 8) / 8 - c.j / 8 : 0, v = campo(c, tc), nc = Math.round(ciclo / 2), jj = (c.j * 7.31 + (((Math.floor(tc / 2 + c.j) % nc) + nc) % nc) * .137) % 1, col;
        if (v >= .42) {
          var tt = Math.min(1, (v - .42) / .75), R = paso * .5 * (.3 + .68 * Math.round(tt * 5) / 5);
          if (c.r < .035) col = 'lima'; else if (c.r < .07) col = jj < .35 ? 'lima' : 'mint';
          else if (c.r < .15) col = jj < .55 + .3 * tt ? 'mint' : 'cer'; else if (c.r < .3 && tt > .5) col = jj < .5 ? 'mint' : 'cer';
          else if (tt > .75) col = jj < .3 ? 'mint' : 'cer'; else if (tt > .45) col = jj < .55 ? 'cer' : 'cob'; else if (tt > .2) col = jj < .6 ? 'cob' : 'oce'; else col = jj < .5 ? 'oce' : 'deep';
          if (jj > .997) col = 'lima';
          hexa(capa(col, 'f').p, c.x, c.y, R);
        } else if (v >= .26) {
          col = c.r < .2 ? 'mint' : (jj < .3 ? 'cer' : (jj < .65 ? 'cob' : 'oce'));
          hexa(capa(col, 's').p, c.x, c.y, paso * .36);
        } else if (v >= .12 && c.j < .55) {
          col = c.j < .03 ? 'lima' : (c.j < .12 ? 'gris' : (c.j < .35 ? 'cer' : 'oce'));
          capa(col, 'd').p.arc(c.x, c.y, paso * .13, 0, TAU); capa(col, 'd').p.closePath();
        }
      }
      ['deep', 'oce', 'cob', 'cer', 'gris', 'mint', 'lima'].forEach(function (col) {
        ['d', 's', 'f'].forEach(function (tp) { var L = capas[col + tp]; if (!L) return;
          if (tp === 's') { ctx.strokeStyle = C[col]; ctx.lineWidth = Math.max(.6, paso / 7); ctx.stroke(L.p); } else { ctx.fillStyle = C[col]; ctx.fill(L.p); } });
      });
      estrellas.forEach(function (s) {
        ctx.globalAlpha = vivo ? .35 + .65 * (.5 + .5 * Math.cos(TAU * (t / ciclo * s.f * 6 + s.p))) : 1;
        ctx.fillStyle = C[s.c]; ctx.beginPath(); ctx.arc(s.x, s.y, s.R, 0, TAU); ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
    var raf = 0, t0 = performance.now() - (op.inicio || 0) * 1000, ult = 0, visible = true, io;
    function bucle(ahora) { raf = requestAnimationFrame(bucle); if (!visible || ahora - ult < 62) return; ult = ahora; cuadro(((ahora - t0) / 1000) % ciclo); }
    cuadro(op.inicio || 0);
    if (vivo) {
      raf = requestAnimationFrame(bucle);
      if ('IntersectionObserver' in window) { io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }); io.observe(canvas); }
    }
    canvas.dataset.receta = 'galaxia · #' + semilla + ' · ' + ciclo + ' s';
    return { receta: canvas.dataset.receta, cuadro: cuadro, detener: function () { cancelAnimationFrame(raf); if (io) io.disconnect(); } };
  }
  ns.galaxia = galaxia;

  // =====================================================================
  //  MOVIMIENTO (D, 6 dic): ayudantes JS de las animaciones elegidas
  // =====================================================================
  var CHISPA = '<svg viewBox="-48 -48 96 96" aria-hidden="true"><path d="M0-44C4-10 10-4 44 0C10 4 4 10 0 44C-4 10-10 4-44 0C-10-4-4-10 0-44Z"/></svg>'; // la chispa exacta del icono RNDM
  /* 5C · Indicador de carga con la chispa */
  ns.cargando = function (texto, op) { op = op || {}; return '<span class="ra-cargando' + (op.chico ? ' ra-cargando--chico' : '') + '" role="status">' + CHISPA + '<span>' + (texto || 'Cargando…') + '</span></span>'; };
  /* 7B · Letras barajadas que se acomodan en el texto final (≈ 35 ms por letra) */
  ns.baraja = function (el, texto) {
    var fin = texto || el.dataset.texto || el.textContent, ch = 'RNDM01#✦<>/+=*', i = 0;
    el.dataset.texto = fin; el.setAttribute('aria-label', fin); el.classList.add('r-baraja');
    if (reducido()) { el.textContent = fin; return; }
    clearInterval(el._baraja);
    el._baraja = setInterval(function () {
      i += .5;
      el.textContent = fin.split('').map(function (c, k) { return c === ' ' ? ' ' : (k < i ? c : ch[Math.floor(Math.random() * ch.length)]); }).join('');
      if (i >= fin.length) { clearInterval(el._baraja); el.textContent = fin; }
    }, 35);
  };
  /* 4C · Aviso: RNDM.aviso('Pago registrado', { accion: 'Deshacer', alHacer: fn, error: false, ms: 3000 }) */
  ns.aviso = function (texto, op) {
    op = op || {};
    var caja = document.querySelector('.ra-toasts');
    if (!caja) { caja = document.createElement('div'); caja.className = 'ra-toasts'; document.body.appendChild(caja); }
    var t = document.createElement('div');
    t.className = 'ra-toast' + (op.error ? ' ra-toast--error' : ''); t.setAttribute('role', op.error ? 'alert' : 'status'); t.textContent = texto;
    if (op.accion) { var b = document.createElement('button'); b.className = 'ra-toast__accion'; b.textContent = op.accion; b.onclick = function () { if (op.alHacer) op.alHacer(); quita(); }; t.appendChild(b); }
    caja.appendChild(t);
    var quitado = false;
    function quita() { if (quitado) return; quitado = true; t.classList.add('ra-toast--sale'); setTimeout(function () { t.remove(); }, reducido() ? 0 : 260); }
    setTimeout(quita, op.ms || 3000);
    return { quitar: quita };
  };
  /* 11B · Pestañas con indicador que viaja. vista(opcional) = elemento que recibe la entrada de lado */
  ns.pestanas = function (tabs, op) {
    op = op || {};
    tabs.classList.add('ra-tabs--viaja');
    var ind = tabs.querySelector('.ra-tabs__ind') || tabs.insertBefore(document.createElement('span'), tabs.firstChild);
    ind.className = 'ra-tabs__ind';
    var bs = [].slice.call(tabs.querySelectorAll('button'));
    function pon(b) { ind.style.left = b.offsetLeft + 'px'; ind.style.width = b.offsetWidth + 'px'; ind.style.top = b.offsetTop + 'px'; ind.style.height = b.offsetHeight + 'px'; ind.style.bottom = 'auto'; }
    bs.forEach(function (b, k) {
      b.addEventListener('click', function () {
        bs.forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        pon(b);
        if (op.vista) { op.vista.classList.remove('ra-vista-entra'); void op.vista.offsetWidth; op.vista.classList.add('ra-vista-entra'); }
        if (op.alCambiar) op.alCambiar(k, b);
      });
    });
    var sel = tabs.querySelector('[aria-selected="true"]') || bs[0];
    requestAnimationFrame(function () { ind.style.transition = 'none'; pon(sel); void ind.offsetWidth; ind.style.transition = ''; });
    window.addEventListener('resize', function () { pon(tabs.querySelector('[aria-selected="true"]') || bs[0]); });
  };
  /* Pantalla de acceso: galaxia viva de fondo + caja; RNDM.acceso(el) pone la galaxia y maneja «entrando» */
  ns.acceso = function (el, op) {
    op = op || {};
    function opG() { var v = el.clientHeight > el.clientWidth * 1.1; return { semilla: op.semilla || 7, ciclo: op.ciclo || 60, escala: op.escala || (v ? 1.05 : 1.45), cy: v ? .3 : .5 }; }
    var cv = el.querySelector('.r-acceso__fondo canvas'), g = cv ? galaxia(cv, opG()) : null;
    var form = el.querySelector('form');
    function cargando(si) { el.classList.toggle('is-cargando', si !== false); }
    if (form && op.alEntrar) form.addEventListener('submit', function (e) { e.preventDefault(); cargando(true); Promise.resolve(op.alEntrar(new FormData(form))).catch(function (err) { cargando(false); ns.aviso(err && err.message || 'No se pudo entrar', { error: true }); }); });
    var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (g) { g.detener(); g = galaxia(cv, opG()); } }, 250); });
    return { cargando: cargando, galaxia: function () { return g; } };
  };
  /* 6C · Marca una tarea como hecha (dibuja la palomita) */
  ns.tareaHecha = function (el, hecha) { el.classList.toggle('is-hecha', hecha !== false); };
  /* Barra de tramos: avance ponderado del proyecto (0–100) repartido en las 5 etapas (pesos 5/10/20/55/10). */
  var PESOS = [5, 10, 20, 55, 10];
  ns.tramos = function (p, op) {
    op = op || {}; var x = 0, h = '';
    PESOS.forEach(function (w) { var f = Math.max(0, Math.min(w, p - x)); h += '<i><b style="--v:' + Math.round(f / w * 100) + '%"></b></i>'; x += w; });
    return '<div class="ra-lane' + (op.clase ? ' ' + op.clase : '') + '" role="img" aria-label="Avance ' + Math.round(p) + ' %"><div class="ra-lane__t">' + h + '</div>' + (op.sinNumero ? '' : '<span>' + Math.round(p) + '%</span>') + '</div>';
  };
  ns.tramos.pesos = PESOS;
  window.RNDMDesignSystem_cf505b = ns;
  window.RNDM = window.RNDM || ns;
})();
