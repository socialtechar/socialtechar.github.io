(function () {
  'use strict';
  var d = document, raiz = d.documentElement, NS = 'http://www.w3.org/2000/svg';
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s) { return d.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(d.querySelectorAll(s)); }
  function limite(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function crear(tag, atr) { var e = d.createElementNS(NS, tag); Object.keys(atr).forEach(function (k) { e.setAttribute(k, atr[k]); }); return e; }

  /* ---------- Publicaciones de la tira ---------- */
  function foto(n, alt) {
    var i = new Image(560, 700);
    i.src = 'img/post-' + (n < 10 ? '0' : '') + n + '.webp'; i.alt = alt; i.decoding = 'async'; i.draggable = false;
    return i;
  }
  var tira = $('.tira');
  [14, 3, 9, 12, 7, 18, 1, 15, 5, 16, 11, 6].forEach(function (x, i) {
    var f = foto(x, 'Publicación de Social Tech, ' + (i + 1) + ' de 12'); f.loading = 'lazy'; tira.appendChild(f);
  });

  /* ---------- Vidrio líquido ----------
     Solo Chromium aplica filtros SVG al fondo. En Safari y Firefox la gota usa una
     copia ampliada de la pared, y el resto queda como vidrio esmerilado. */
  var ua = navigator.userAgent, conLente = /Chrome\//.test(ua) && !/CriOS/.test(ua);
  if (!conLente) raiz.classList.add('sin-lente');
  var defs = null, cuenta = 0;
  function mapa(w, h, r, bisel, lupa) {
    var c = d.createElement('canvas'), e = Math.max(w, h) > 320 ? 0.5 : 1;
    var cw = c.width = Math.max(1, Math.round(w * e)), ch = c.height = Math.max(1, Math.round(h * e));
    var x = c.getContext('2d'), im = x.createImageData(cw, ch), p = im.data, i, j, k = 0;
    for (j = 0; j < ch; j++) for (i = 0; i < cw; i++) {
      var px = (i + 0.5) / e - w / 2, py = (j + 0.5) / e - h / 2;
      var qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
      var ax = Math.max(qx, 0), ay = Math.max(qy, 0), largo = Math.sqrt(ax * ax + ay * ay);
      var dentro = -(largo + Math.min(Math.max(qx, qy), 0) - r), nx, ny;
      if (largo > 0) { nx = ax / largo; ny = ay / largo; } else if (qx > qy) { nx = 1; ny = 0; } else { nx = 0; ny = 1; }
      nx *= px < 0 ? -1 : 1; ny *= py < 0 ? -1 : 1;
      var t = limite(1 - dentro / bisel, 0, 1), m = 1 - Math.sqrt(1 - t * t);
      var dx = -nx * m, dy = -ny * m;
      if (lupa) { var q = (1 - t) * 0.42; dx -= px / (w / 2) * q; dy -= py / (h / 2) * q; }
      p[k++] = 128 + limite(dx, -1, 1) * 127; p[k++] = 128 + limite(dy, -1, 1) * 127; p[k++] = 128; p[k++] = 255;
    }
    x.putImageData(im, 0, 0); return c.toDataURL();
  }
  function lente(el) {
    var w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || el._w === w && el._h === h) return;
    el._w = w; el._h = h;
    var bisel = +el.getAttribute('data-lente'), lupa = el.hasAttribute('data-lupa');
    var r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2); if (getComputedStyle(el).borderTopLeftRadius.indexOf('%') > 0) r = Math.min(w, h) / 2;
    bisel = Math.min(bisel, h / 2, w / 2);
    if (!defs) { var s = crear('svg', { width: 0, height: 0, 'aria-hidden': 'true', class: "filtros" }); s.style.position = 'absolute'; defs = crear('defs', {}); s.appendChild(defs); d.body.appendChild(s); }
    if (!el._id) el._id = 'lente' + (++cuenta);
    var viejo = d.getElementById(el._id); if (viejo) viejo.remove();
    var f = crear('filter', { id: el._id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
    f.appendChild(crear('feImage', { href: mapa(w, h, r, bisel, lupa), x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'm' }));
    var fuerza = lupa ? w * 0.42 : bisel * 1.5;
    if (lupa) { /* los bordes separan apenas los colores, como un cristal grueso */
      [[1, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'], [0.965, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'], [0.93, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0']].forEach(function (c, i) {
        f.appendChild(crear('feDisplacementMap', { in: 'SourceGraphic', in2: 'm', scale: fuerza * c[0], xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' + i }));
        f.appendChild(crear('feColorMatrix', { in: 'd' + i, type: 'matrix', values: c[1], result: 'c' + i }));
      });
      f.appendChild(crear('feBlend', { in: 'c0', in2: 'c1', mode: 'screen', result: 'a' }));
      f.appendChild(crear('feBlend', { in: 'a', in2: 'c2', mode: 'screen' }));
    } else f.appendChild(crear('feDisplacementMap', { in: 'SourceGraphic', in2: 'm', scale: fuerza, xChannelSelector: 'R', yChannelSelector: 'G' }));
    defs.appendChild(f);
    el.style.setProperty('--lente', 'url(#' + el._id + ')');
  }
  if (conLente) {
    var ver = new ResizeObserver(function (es) { es.forEach(function (e) { lente(e.target); }); });
    $$('[data-lente]').forEach(function (e) { ver.observe(e); });
  }

  /* la luz del borde sigue al puntero */
  addEventListener('pointermove', function (e) { raiz.style.setProperty('--luz', (Math.atan2(e.clientY - innerHeight / 2, e.clientX - innerWidth / 2) * 57.3 + 90).toFixed(0) + 'deg'); }, { passive: true });

  /* nivel del vidrio, como en los ajustes del teléfono */
  var nivel = $('#nivel');
  function ponerNivel(v) { raiz.style.setProperty('--nivel', limite(+v || 0, 0, 100) / 100); }
  try { var g = parseInt(localStorage.getItem('nivel-vidrio'), 10); if (g >= 0 && g <= 100) { nivel.value = g; ponerNivel(g); } } catch (e) {}
  nivel.addEventListener('input', function () { ponerNivel(nivel.value); try { localStorage.setItem('nivel-vidrio', nivel.value); } catch (e) {} });

  /* ---------- Gota ---------- */
  var gota = $('.gota'), inicio = $('#inicio'), clon = $('.gota-clon'), pared = $('.pared');
  var px = 0, py = 0, tx = 0, ty = 0, vx = 0, vy = 0, tomada = false, tocada = false, visible = true, gx = 0, gy = 0;
  var copia = null, Z = 1.3;
  if (!conLente) { copia = pared.cloneNode(true); clon.appendChild(copia); }
  function medidas() {
    var tx0 = $('.inicio-texto'); inicio.style.setProperty('--texto', (tx0.offsetTop + tx0.offsetHeight) + 'px');
    var w = inicio.offsetWidth, h = inicio.offsetHeight, t = gota.offsetWidth;
    if (copia) { copia.style.width = w + 'px'; copia.style.height = h + 'px'; }
    if (!tocada) { if (w > 899) { tx = w * 0.89 - t / 2; ty = h * 0.64 - t / 2; } else { tx = w * 0.8 - t / 2; ty = h * 0.7 - t / 2; } px = px || tx; py = py || ty; }
    tx = limite(tx, 0, w - t); ty = limite(ty, 0, h - t);
  }
  function cuadro(ms) {
    if (visible) {
      var ox = 0, oy = 0;
      if (!tocada && !quieto) { ox = Math.sin(ms / 2600) * Math.min(70, innerWidth * 0.07); oy = Math.cos(ms / 3400) * 40; }
      vx = (vx + (tx + ox - px) * 0.085) * 0.74; vy = (vy + (ty + oy - py) * 0.085) * 0.74; px += vx; py += vy;
      var v = Math.min(Math.sqrt(vx * vx + vy * vy) / 130, 0.16), a = Math.atan2(vy, vx);
      gota.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px) rotate(' + a.toFixed(3) + 'rad) scale(' + (1 + v).toFixed(3) + ',' + (1 - v).toFixed(3) + ') rotate(' + (-a).toFixed(3) + 'rad)';
      if (copia) { var r = gota.offsetWidth / 2; copia.style.transform = 'translate(' + (r - (px + r) * Z) + 'px,' + (r - (py + r) * Z) + 'px) scale(' + Z + ')'; }
    }
    requestAnimationFrame(cuadro);
  }
  gota.addEventListener('pointerdown', function (e) { tomada = tocada = true; gx = e.clientX - px; gy = e.clientY - py; gota.setPointerCapture(e.pointerId); });
  gota.addEventListener('pointermove', function (e) { if (tomada) { tx = e.clientX - gx; ty = e.clientY - gy; medidas(); } });
  ['pointerup', 'pointercancel'].forEach(function (k) { gota.addEventListener(k, function () { tomada = false; }); });
  gota.addEventListener('keydown', function (e) {
    var m = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key]; if (!m) return;
    e.preventDefault(); tocada = true; tx += m[0]; ty += m[1]; medidas();
  });
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(inicio);
  addEventListener('resize', medidas); if (d.fonts) d.fonts.ready.then(medidas); medidas(); px = tx; py = ty; requestAnimationFrame(cuadro);

  /* ---------- Barra ---------- */
  var barra = $('.barra'), llamar = $('.llamar'), links = $$('.barra a'), secciones = $$('[data-tono]'), actual = null;
  var grupo = { inicio: 'inicio', suena: 'inicio', servicios: 'servicios', trabajos: 'trabajos', pasos: 'trabajos', dudas: 'dudas', contacto: 'contacto', curso: 'contacto' };
  function gotaEn(caja, el) { caja.style.setProperty('--x', el.offsetLeft + 'px'); caja.style.setProperty('--y', el.offsetTop + 'px'); caja.style.setProperty('--w', el.offsetWidth + 'px'); }
  function revisar() {
    var b = barra.getBoundingClientRect(), y = b.top + b.height / 2, medio = innerHeight * 0.45, id = 'inicio', tono = 'claro';
    secciones.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) tono = s.getAttribute('data-tono'); if (r.top <= medio && grupo[s.id]) id = grupo[s.id]; });
    barra.classList.toggle('oscura', tono === 'negro');
    if (llamar) { llamar.classList.toggle('papel', tono === 'naranja'); llamar.classList.toggle('clara', tono === 'negro'); llamar.classList.toggle('fuera', id === 'contacto'); }
    if (id !== actual) { actual = id; links.forEach(function (a) { if (a.getAttribute('data-sec') === id) { a.setAttribute('aria-current', 'true'); gotaEn(barra, a); } else a.removeAttribute('aria-current'); }); }
  }
  var pend = false;
  addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(function () { pend = false; revisar(); }); } }, { passive: true });

  /* ---------- Planes ---------- */
  var selector = $('.selector'), tabs = $$('.selector button');
  function elegir(t, foco) {
    tabs.forEach(function (b) { var si = b === t; b.setAttribute('aria-selected', si); b.tabIndex = si ? 0 : -1; d.getElementById(b.getAttribute('aria-controls')).hidden = !si; });
    gotaEn(selector, t); if (foco) t.focus();
  }
  tabs.forEach(function (b, i) {
    b.addEventListener('click', function () { elegir(b); });
    b.addEventListener('keydown', function (e) { var p = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (p) { e.preventDefault(); elegir(tabs[(i + p + tabs.length) % tabs.length], true); } });
  });
  function acomodar() { actual = null; revisar(); gotaEn(selector, $('.selector [aria-selected=true]')); }
  addEventListener('resize', acomodar); acomodar(); if (d.fonts) d.fonts.ready.then(acomodar);

  if (innerWidth > 899) $$('.incluye').forEach(function (x) { x.open = true; });

  /* ---------- Videos ---------- */
  var video = $('#reel'), tel = $('.telefono'), boton = $('#ver'), REELS = ['sobrino', 'vidrieras', 'plato', 'clientes'];
  function tocar() { var p = video.play(); if (p) p.catch(function () {}); }
  boton.addEventListener('click', function () { if (video.paused) tocar(); else video.pause(); });
  ['play', 'pause', 'ended'].forEach(function (k) { video.addEventListener(k, function () { var on = !video.paused && !video.ended; tel.classList.toggle('andando', on); boton.setAttribute('aria-label', on ? 'Pausar el video' : 'Reproducir el video'); }); });
  $$('[data-reel]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = b.getAttribute('data-reel'); if (REELS.indexOf(r) < 0) return;
      $$('[data-reel]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
      video.poster = 'img/reel-' + r + '.webp'; video.src = 'video/' + r + '.mp4'; tocar();
    });
  });
  new IntersectionObserver(function (e) { if (!e[0].isIntersecting) video.pause(); }).observe(tel);

  /* ---------- Consulta ----------
     No se envía ni se guarda nada: se arma un texto y lo manda la persona.
     Todo entra como texto plano; en este archivo no se usa innerHTML. */
  var form = $('#consulta'), listo = $('#listo'), error = $('#error'), ultimo = 0;
  var TEMAS = $$('#consulta option').map(function (o) { return o.value; });
  function limpiar(v, max) { return String(v || '').replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF<>]/g, ' ').replace(/[ ]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max); }
  $$('[data-plan]').forEach(function (a) { a.addEventListener('click', function () { var p = a.getAttribute('data-plan'); if (TEMAS.indexOf(p) >= 0) form.elements.tema.value = p; listo.hidden = true; form.hidden = false; }); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var por = e.submitter ? e.submitter.value : 'whatsapp', c = form.elements;
    var nombre = limpiar(c.nombre.value, 60), negocio = limpiar(c.negocio.value, 80), mensaje = limpiar(c.mensaje.value, 500);
    var tema = TEMAS.indexOf(c.tema.value) >= 0 ? c.tema.value : TEMAS[0];
    c.nombre.removeAttribute('aria-invalid'); error.textContent = '';
    if (nombre.length < 2) { c.nombre.setAttribute('aria-invalid', 'true'); error.textContent = 'Escribí tu nombre para que sepamos cómo llamarte.'; c.nombre.focus(); return; }
    if (Date.now() - ultimo < 3000) { error.textContent = 'Esperá unos segundos y probá de nuevo.'; return; }
    ultimo = Date.now();
    var texto = '¡Hola, Social Tech! Soy ' + nombre + (negocio ? ', de ' + negocio : '') + '.\n' +
      (tema === 'CURSO' ? 'Avísenme cuando abra el curso.' : tema === 'ORIENTACIÓN' ? 'Quiero que me orienten.' : 'Quiero consultar por ' + tema + '.') + (mensaje ? '\n\n' + mensaje : '');
    $('#copia').value = texto;
    var abrir = $('#abrir'), info = $('#listo-texto');
    form.hidden = true; listo.hidden = false; listo.focus();
    if (por === 'mail') {
      abrir.href = 'mailto:socialtech.ar@gmail.com?subject=' + encodeURIComponent('Consulta desde la web: ' + tema) + '&body=' + encodeURIComponent(texto);
      abrir.removeAttribute('target'); abrir.textContent = 'Abrir mi mail'; info.textContent = 'Abrí tu mail: ya va con el texto cargado. Solo falta enviarlo.';
    } else if (por === 'whatsapp') {
      abrir.href = 'https://wa.me/5491173134906?text=' + encodeURIComponent(texto); abrir.target = '_blank';
      abrir.textContent = 'Abrir WhatsApp'; info.textContent = 'Abrí WhatsApp: ya va con el texto cargado. Solo falta enviarlo.';
    } else {
      abrir.href = 'https://ig.me/m/socialtech.ar'; abrir.target = '_blank'; abrir.textContent = 'Abrir Instagram';
      info.textContent = 'Copiá el texto de abajo, abrí Instagram y pegalo en el chat.';
      if (navigator.clipboard) navigator.clipboard.writeText(texto).then(function () { info.textContent = 'Ya lo copiamos. Abrí Instagram y pegalo en el chat.'; }, function () {});
    }
  });
  $('#copia').addEventListener('focus', function () { this.select(); });
  $('#volver').addEventListener('click', function () { listo.hidden = true; form.hidden = false; form.elements.nombre.focus(); });
})();
