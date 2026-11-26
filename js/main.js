/* PIVOT P1-10K · ReVault Labs — vanilla JS */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  var raf = window.requestAnimationFrame.bind(window);

  /* ---------- nav ---------- */
  var nav = $('#nav'), toggle = $('#navToggle'), links = $('#navLinks');
  function onScroll() { nav.classList.toggle('is-scrolled', window.scrollY > 12); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function setMenu(open) {
    links.classList.toggle('open', open);
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  }
  toggle.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
  $$('a', links).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  document.addEventListener('click', function (e) {
    if (links.classList.contains('open') && !nav.contains(e.target)) setMenu(false);
  });

  // la sección activa depende de qué sección cruza el 40 % de la pantalla
  var navMap = {};
  $$('a', links).forEach(function (a) { navMap[a.getAttribute('href').slice(1)] = a; });
  var alias = { inicio: null, problema: 'reversible', conclusiones: 'kpis', galeria: 'equipo' };
  var spy = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var id = Object.prototype.hasOwnProperty.call(alias, e.target.id) ? alias[e.target.id] : e.target.id;
      Object.keys(navMap).forEach(function (k) { navMap[k].classList.toggle('is-active', k === id); });
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  $$('main section[id]').forEach(function (s) { spy.observe(s); });

  /* ---------- contadores ---------- */
  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = '1';
    var to = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || '0', 10), suffix = el.dataset.suffix || '';
    var show = function (v) { el.textContent = (el.dataset.format === 'n' ? fmt(v) : v.toFixed(dec)) + suffix; };
    if (reduce) { show(to); return; }
    var t0 = performance.now(), dur = 1400;
    (function tick(t) {
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      show(to * e);
      if (p < 1) raf(tick); else show(to);
    })(t0);
  }

  /* ---------- revelado al hacer scroll ---------- */
  $$('.reveal').forEach(function (el) {
    var sib = el.parentElement ? $$(':scope > .reveal', el.parentElement) : [];
    var i = sib.indexOf(el);
    if (i > 0) el.style.setProperty('--d', Math.min(i, 6) * 0.07 + 's');
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      $$('[data-count]', e.target).forEach(countUp);
      if (e.target.matches('[data-count]')) countUp(e.target);
      io.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -4% 0px' });
  $$('.reveal').forEach(function (el) { io.observe(el); });
  // red de seguridad: si algo no se reveló (impresión, captura, pestaña en segundo plano), se muestra todo
  window.addEventListener('beforeprint', function () { $$('.reveal').forEach(function (el) { el.classList.add('in'); $$('[data-count]', el).forEach(countUp); }); });

  /* ---------- hero: ilustración interactiva ---------- */
  var svg = $('#pivotSvg');
  var leds = $$('.led', svg);
  var state = { stand: true, steep: false, detached: false, charge: false };
  var ledStep = 0;
  function setLeds(n) { leds.forEach(function (l, i) { l.classList.toggle('on', i < n); }); }
  function pose() {
    var tilt = 0, leg = 90;
    if (state.detached) { tilt = 0; leg = 90; }
    else if (state.stand) { tilt = state.steep ? 34 : 20; leg = state.steep ? -8 : 30; }
    svg.style.setProperty('--tilt', tilt + 'deg');
    svg.style.setProperty('--leg', leg + 'deg');
    svg.classList.toggle('is-detached', state.detached);
    svg.classList.toggle('is-charging', state.charge);
  }
  var ledTimer = null;
  function runLeds() {
    clearInterval(ledTimer);
    if (reduce) { setLeds(5); return; }
    var ms = state.charge ? 260 : 650;
    ledTimer = setInterval(function () { ledStep = (ledStep + 1) % 7; setLeds(Math.min(ledStep, 5)); }, ms);
  }
  var btn = { stand: $('#tgStand'), orient: $('#tgOrient'), detach: $('#tgDetach'), charge: $('#tgCharge') };
  var hint = $('#demoHint');
  var HINT_DEFAULT = hint.textContent;
  function sync() {
    btn.stand.classList.toggle('is-on', state.stand && !state.detached);
    btn.stand.setAttribute('aria-pressed', String(state.stand && !state.detached));
    btn.stand.lastChild.textContent = state.stand ? ' Pata abierta' : ' Pata plegada';
    btn.orient.classList.toggle('is-on', state.steep && state.stand && !state.detached);
    btn.orient.setAttribute('aria-pressed', String(state.steep && state.stand && !state.detached));
    btn.detach.classList.toggle('is-on', state.detached);
    btn.detach.setAttribute('aria-pressed', String(state.detached));
    btn.charge.classList.toggle('is-on', state.charge);
    btn.charge.setAttribute('aria-pressed', String(state.charge));
    pose(); runLeds();
  }
  btn.stand.addEventListener('click', function () {
    if (state.detached) { state.detached = false; state.stand = true; }
    else state.stand = !state.stand;
    hint.textContent = state.stand ? 'Modo trípode: el teléfono se apoya solo para grabar o hacer videollamadas.' : 'Plegado: el equipo queda pegado al teléfono, delgado y listo para el bolsillo.';
    sync();
  });
  btn.orient.addEventListener('click', function () {
    state.detached = false; state.stand = true; state.steep = !state.steep;
    hint.textContent = state.steep ? 'Más inclinado: la pata cambia de ángulo, útil para escribir o ver video.' : 'Más vertical: ideal para videollamadas y para grabar.';
    sync();
  });
  btn.detach.addEventListener('click', function () {
    state.detached = !state.detached;
    hint.textContent = state.detached ? 'El imán se separa sin herramientas: el equipo se despega del teléfono y se reorienta.' : 'Vuelve a pegarse con un solo gesto.';
    sync();
  });
  btn.charge.addEventListener('click', function () {
    state.charge = !state.charge;
    hint.textContent = state.charge ? 'Carga de paso: el powerbank y el teléfono se cargan a la vez por el mismo puerto USB-C.' : HINT_DEFAULT;
    sync();
  });
  sync();

  /* ---------- capas reversibles ---------- */
  var G = {
    energia: '<svg viewBox="0 0 120 120"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><rect x="26" y="34" width="68" height="52" rx="12" opacity=".35"/><path class="a1" d="M20 48h64M70 34l16 14-16 14"/><path class="a2" d="M100 74H36M50 60 34 74l16 14"/></g></svg>',
    hardware: '<svg viewBox="0 0 120 120"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><rect x="28" y="40" width="64" height="44" rx="8" opacity=".4"/><g class="slide"><rect x="40" y="52" width="40" height="20" rx="4"/><path d="M48 72v6M60 72v6M72 72v6"/></g><circle cx="38" cy="32" r="3" fill="currentColor"/><circle cx="82" cy="32" r="3" fill="currentColor"/></g></svg>',
    uso: '<svg viewBox="0 0 120 120"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><g class="rot"><rect x="42" y="22" width="36" height="64" rx="8"/><path d="M52 94h16" opacity=".5"/></g><path d="M22 44a44 44 0 0 1 14-18M98 76a44 44 0 0 1-14 18" opacity=".5"/></g></svg>',
    fin: '<svg viewBox="0 0 120 120"><g class="spin" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M44 44h28l-7-11M76 76H48l7 11M32 62l11-19M88 58 77 77"/></g></svg>'
  };
  var L = [
    { k: 'energia', what: 'El flujo de carga va en ambos sentidos', title: 'Reversibilidad de energía', how: 'USB-C PD de entrada y salida, carga de paso y salida inalámbrica Qi2 hacia el teléfono. Se carga la batería y el teléfono a la vez.' },
    { k: 'hardware', what: 'Una reparación o el cambio de una pieza', title: 'Reversibilidad de hardware', how: 'Cable USB-C desmontable; batería y soporte modulares, para reparar en lugar de reemplazar todo el equipo.' },
    { k: 'uso', what: 'La orientación y el montaje', title: 'Reversibilidad de uso', how: 'Soporte plegable en doble orientación, horizontal y vertical, e imán que se separa sin herramientas.' },
    { k: 'fin', what: 'Que el producto termine en la basura', title: 'Reversibilidad del fin de vida', how: 'Programa de recompra y reciclaje de baterías y aluminio.' }
  ];
  var tabs = $$('.layers__tabs button'), panel = $('#layersPanel');
  var auto = true, li = 0;
  function showLayer(i) {
    var l = L[i]; li = i;
    tabs.forEach(function (b, j) { b.classList.toggle('is-on', j === i); b.setAttribute('aria-selected', String(j === i)); });
    $('#layersGlyph').innerHTML = G[l.k];
    $('#layersWhat').textContent = l.what;
    $('#layersTitle').textContent = l.title;
    $('#layersHow').textContent = l.how;
    panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap');
  }
  tabs.forEach(function (b, i) { b.addEventListener('click', function () { auto = false; showLayer(i); }); });
  showLayer(0);
  var layersIO = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting || reduce) return;
    layersIO.disconnect();
    var iv = setInterval(function () {
      if (!auto) { clearInterval(iv); return; }
      showLayer((li + 1) % L.length);
    }, 4500);
  }, { threshold: 0.5 });
  layersIO.observe($('#layers'));

  /* ---------- compatibilidad ---------- */
  var C = {
    mag: {
      txt: 'Con un iPhone MagSafe o Qi2, PIVOT P1-10K se pega con imán, carga sin cable y se abre como soporte. El iPhone 17 admite hasta 25 W con Qi2.2; los modelos anteriores, menos.',
      items: [[1, 'Se pega con imán a la espalda del teléfono'], [1, 'Carga inalámbrica Qi2'], [1, 'Pata plegable en doble orientación'], [1, 'Carga de paso: batería y teléfono a la vez'], [1, 'Cable USB-C desmontable para otros dispositivos']]
    },
    nomag: {
      txt: 'Sin imanes o sin carga inalámbrica, el teléfono se carga por el cable USB-C y el equipo sirve como batería. El soporte necesita que el equipo esté pegado al teléfono, por ejemplo con una funda magnética.',
      items: [[0, 'Se pega con imán (solo con funda magnética)'], [0, 'Carga inalámbrica Qi2'], [0, 'Pata plegable pegada al teléfono'], [1, 'Carga por cable USB-C'], [1, 'Cable USB-C desmontable para otros dispositivos']]
    }
  };
  var pick = $$('.compat__pick button');
  function compat(m) {
    var c = C[m];
    pick.forEach(function (b) { var on = b.dataset.m === m; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); });
    $('#compatList').innerHTML = c.items.map(function (it, i) {
      return '<li class="' + (it[0] ? 'ok' : 'no') + '" style="animation-delay:' + (i * 0.07) + 's"><svg aria-hidden="true"><use href="#' + (it[0] ? 'i-check' : 'i-x') + '"/></svg><span>' + it[1] + '</span></li>';
    }).join('');
    $('#compatTxt').textContent = c.txt;
  }
  pick.forEach(function (b) { b.addEventListener('click', function () { compat(b.dataset.m); }); });
  compat('mag');

  /* ---------- presupuesto ---------- */
  var B = [
    ['Planilla de seis meses (6 personas)', 79490], ['Infraestructura y primer lote', 75100],
    ['Marketing y comunicación', 19700], ['Contingencia de 10 %', 18429],
    ['Capacitación', 5500], ['Legal y administrativo', 4500]
  ];
  var BTOT = 202719, bmax = B[0][1];
  var bb = $('#budgetBars');
  bb.innerHTML = B.map(function (b) {
    return '<div class="bar" role="listitem"><span>' + b[0] + '</span><span class="bar__track"><i class="bar__fill" data-w="' + (b[1] / bmax * 100).toFixed(1) + '"></i></span><span class="bar__v"><b>US$ ' + fmt(b[1]) + '</b> · ' + (b[1] / BTOT * 100).toFixed(1) + ' %</span></div>';
  }).join('');
  var bio = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return; bio.disconnect();
    $$('.bar__fill', bb).forEach(function (f, i) { setTimeout(function () { f.style.width = f.dataset.w + '%'; }, reduce ? 0 : i * 120); });
  }, { threshold: 0.3 });
  bio.observe(bb);

  /* ---------- punto de equilibrio ---------- */
  var MARGIN = 17.05, INV = 7500;
  var TEAM = {
    ini: { pay: 13248, total: 202719, units: 780, label: 'equipo inicial de 6 personas' },
    full: { pay: 24155, total: 283941, units: 1420, label: 'equipo completo de 13 personas' }
  };
  var team = 'ini';
  var br = $('#beRange'), MAX = parseInt(br.max, 10);
  function be() {
    var t = TEAM[team], u = parseInt(br.value, 10), m = u * MARGIN, p = m / t.pay * 100;
    var need = t.pay / MARGIN;
    $('#beUnits').textContent = fmt(u);
    $('#beFill').style.width = Math.min(100, u / MAX * 100) + '%';
    $('.be__gauge').classList.toggle('is-short', m < t.pay * 0.995);
    var mark = $('#beMark'); mark.style.left = Math.min(100, need / MAX * 100) + '%';
    $('#beMarkTxt').textContent = fmt(need);
    $('#beMargin').textContent = 'US$ ' + fmt(m);
    $('#bePct').textContent = (p >= 100 ? '100+' : p.toFixed(1)) + ' %';
    $('#bePctLbl').textContent = 'Planilla mensual cubierta (US$ ' + fmt(t.pay) + ')';
    var recoverUnits = (t.total - INV) / MARGIN;
    $('#beMonthsLbl').textContent = 'Meses para recuperar la inversión (~' + fmt(recoverUnits) + ' unidades)';
    $('#beMonths').textContent = u ? (recoverUnits / u).toFixed(1) + ' meses' : '—';
    $('#beNote').textContent = 'Con el ' + t.label + ', la planilla de US$ ' + fmt(t.pay) + ' al mes pide unas ' + fmt(Math.round(need / 10) * 10) + ' unidades mensuales (la marca blanca del medidor). Sin contar el inventario del lote piloto (US$ 7,500), que se recupera al vender, la inversión por recuperar es de US$ ' + fmt(t.total - INV) + '. La estructura de financiamiento (socios, preventa o crédito) queda por definir.';
  }
  br.addEventListener('input', be);
  $$('.be__team button').forEach(function (b) {
    b.addEventListener('click', function () {
      team = b.dataset.t;
      $$('.be__team button').forEach(function (x) { var on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
      br.value = TEAM[team].units;
      be();
    });
  });
  be();

  /* ---------- KPIs ---------- */
  var K = [
    ['Satisfacción del cliente', 'Satisfacción', 'Puntuación de la encuesta posterior a la compra (1 a 5)', '4.5 o más', 'Mensual'],
    ['Satisfacción del cliente', 'Satisfacción', 'NPS: porcentaje de promotores menos el de detractores', '40 o más', 'Trimestral'],
    ['Satisfacción del cliente', 'Satisfacción', 'Devoluciones sobre unidades vendidas', '5 % o menos', 'Mensual'],
    ['Comunicación interna', 'Comunicación', 'Tiempo de primera respuesta a un pedido entre áreas', '4 h hábiles o menos', 'Semanal'],
    ['Comunicación interna', 'Comunicación', 'Acuerdos de la reunión semanal cumplidos a tiempo', '85 % o más', 'Semanal'],
    ['Comunicación con el cliente', 'Comunicación', 'Tiempo de primera respuesta humana en WhatsApp', '2 h o menos', 'Semanal'],
    ['Rentabilidad', 'Rentabilidad', 'Margen bruto promedio por unidad vendida', 'US$17 o más', 'Mensual'],
    ['Rentabilidad', 'Rentabilidad', 'Unidades vendidas por mes (cubren la planilla inicial)', '780 o más', 'Mensual'],
    ['Rentabilidad', 'Rentabilidad', 'Retorno de la inversión publicitaria', '3 o más', 'Mensual'],
    ['Objetivos estratégicos', 'Producto', 'Hitos del plan cumplidos a tiempo: prototipo, certificaciones, lote piloto, lanzamiento', '80 % o más', 'Mensual'],
    ['Calidad del producto', 'Producto', 'Unidades de prueba que pasan las pruebas de calor, carga y resistencia del soporte', 'Todas las unidades de prueba', 'Por lote'],
    ['Reversibilidad', 'Producto', 'Unidades devueltas para recompra o reciclaje sobre las vendidas', '10 % o más', 'Semestral']
  ];
  var kg = $('#kpis-grid');
  kg.innerHTML = K.map(function (k, i) {
    return '<article class="kpi" data-g="' + k[1] + '" style="animation-delay:' + (i * 0.04) + 's"><span class="kpi__area">' + k[0] + '</span><p class="kpi__name">' + k[2] + '</p><div class="kpi__meta"><span class="kpi__goal">' + k[3] + '</span><span class="kpi__freq">' + k[4] + '</span></div></article>';
  }).join('');
  $$('.kpi-filter button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.kpi-filter button').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      var f = b.dataset.f, n = 0;
      $$('.kpi', kg).forEach(function (k) {
        var show = f === 'all' || k.dataset.g === f;
        k.classList.toggle('hide', !show);
        if (show) { k.style.animation = 'none'; void k.offsetWidth; k.style.animation = ''; k.style.animationDelay = (n++ * 0.04) + 's'; }
      });
    });
  });

  /* ---------- galería ---------- */
  // Guarda las fotos en assets/img/ con estos nombres (jpg, png, webp o jpeg) y aparecen solas.
  var shots = [
    ['pivot-01', 'El producto de frente', 'wide tall contain'],
    ['shot-estudio', 'Pata abierta, vista de estudio', 'tall center'],
    ['shot-agua', 'Pegado al iPhone, con salpicaduras', 'tall center'],
    ['pivot-03', 'Pegado al teléfono', 'wide'], ['pivot-04', 'Vista del cuerpo', 'wide contain'],
    ['pivot-05', 'Vistas y colores: Grafito, Blanco Perla y Negro', 'wide tall contain'],
    ['pivot-06', 'Vista explosionada', 'wide tall contain'],
    ['pivot-08', 'En uso, con salpicaduras de agua', 'full']
  ];
  var exts = ['jpg', 'png', 'webp', 'jpeg'];
  var gal = $('#gallery');
  var phIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2"/><path d="M4 17l5-4 4 3 3-2 4 3"/></svg>';
  var lb = document.createElement('div'); lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', 'Imagen ampliada');
  lb.innerHTML = '<button class="lightbox__x" aria-label="Cerrar">×</button><img alt="">';
  document.body.appendChild(lb);
  function openLb(src, alt) { var i = $('img', lb); i.src = src; i.alt = alt; lb.classList.add('open'); document.body.style.overflow = 'hidden'; }
  function closeLb() { lb.classList.remove('open'); document.body.style.overflow = ''; }
  lb.addEventListener('click', closeLb);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLb(); });
  shots.forEach(function (s) {
    var d = document.createElement('figure');
    d.className = 'shot reveal ' + s[2].split(' ').filter(Boolean).map(function (c) { return 'shot--' + c; }).join(' ');
    d.innerHTML = '<div class="shot__ph"><div>' + phIcon + s[1] + '<br><code>assets/img/' + s[0] + '.jpg</code></div></div>';
    gal.appendChild(d); io.observe(d);
    (function tryExt(n) {
      if (n >= exts.length) return;
      var im = new Image(); im.alt = s[1];
      im.onload = function () { d.innerHTML = ''; d.appendChild(im); d.dataset.src = im.src; d.tabIndex = 0; d.setAttribute('role', 'button'); d.setAttribute('aria-label', 'Ampliar: ' + s[1]); };
      im.onerror = function () { tryExt(n + 1); };
      im.src = 'assets/img/' + s[0] + '.' + exts[n];
    })(0);
    function open() { if (d.dataset.src) openLb(d.dataset.src, s[1]); }
    d.addEventListener('click', open);
    d.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
})();
