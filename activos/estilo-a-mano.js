/* ESTILO A MANO (rama estilo-norte-flow)
   El barrio se ve como un dibujo a medias: plumon azul sobre papel y calco a lapiz en el suelo, como los que hicieron los
   participantes en el documental «Norte Maps». El color sale del CECOF y avanza con cada relato entregado.
   Al recoger un cassette hay un instante de color alrededor, que despues se apaga.

   Las texturas son PROVISORIAS, dibujadas por codigo (las escribio el agente): no son los dibujos originales de los ninos.
   No cambia la logica del juego. Tres partes:
     1) COSAS: lo que se acumula en los patios, ampliaciones a medio hacer, cables y grifos (geometria nueva)
     2) AGUA:  el humedal como el raso azul del mapa de tela (refleja lo mismo que los charcos)
     2b) ARBOLES: ramas por repeticion (cada rama se divide en ramas mas chicas) y hojas dibujadas; reemplazan a los conos
     2c) SOMBRAS: el sol proyecta la sombra de casas, arboles, cercos y postes; se alargan con el atardecer
     2d) HUMO: sale de la chimenea de las casas que tienen leña en el patio; en lo dibujado son rulos de lapiz
     2e) SUELO: pasto, barro y ripio mezclados segun la distancia a la calle y a las casas
     2f) LUCES: con cada relato se encienden ventanas, y la luz de la puerta del CECOSF se ve desde lejos: es adonde se vuelve
     3) DIBUJO: una pasada final que redibuja cada cuadro (lineas, lapiz y color)

   Direccion: ?estilo=orig (como antes) · ?voces=0..9 (fija cuanto color hay) · ?quieto=1 (la linea no tiembla) · ?temblor=0..6 (1 por defecto)
              ?cosas=no (sin objetos nuevos) · ?arboles=orig (los de antes) · ?sombras=no · ?humo=no · ?barro=no · ?luces=no · ?res=0.5..1 (fija la resolucion; sin esto se ajusta sola) · ?calidad=baja (sin sombras de contacto, menos resolucion) */
(function () {
  var q = new URLSearchParams(location.search);
  if (window.NM_VISTA ? window.NM_VISTA.actual === 'liviana' : q.get('estilo') === 'orig') return;   // la vista la elige activos/vista.js
  var BAJA = q.get('calidad') === 'baja';
  var QUIETO = q.get('quieto') === '1' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var TEMBLOR = q.has('temblor') ? Math.max(0, Math.min(6, parseFloat(q.get('temblor')) || 0)) : 1;   // cuanto se mueve la linea del dibujo
  var CECOF = [-11.3, 16.7];                       // metros reales desde el gimnasio
  // Radio de color (m) segun relatos entregados: con 1 (la radio) apenas sale del CECOF; con 9 cubre todo.
  var RADIOS = [0, 34, 62, 95, 135, 185, 250, 335, 450, 900];

  /* RUIDO PRECALCULADO: antes cada pixel calculaba el ruido con formulas (decenas de veces por cuadro) y en una grafica integrada el juego bajaba a ~13 fps.
     Ahora se calcula una sola vez, se guarda en una textura y se lee. Los valores son los mismos, asi que charcos, barro y manchas quedan en su lugar. */
  var uRuido = { value: (function () {
    var N = 1024, d = new Uint8Array(N * N), f = function (x) { return x - Math.floor(x); };
    for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) { var x = f((i < 512 ? i : i - N) * 0.1031), y = f((j < 512 ? j : j - N) * 0.1030), k = x * (y + 33.33) + y * (x + 33.33); x += k; y += k; d[j * N + i] = Math.round(f((x + y) * x) * 255); }
    var t = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
  })() };
  function azar(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function voces() {
    var v = parseFloat(q.get('voces')); if (!isNaN(v)) return Math.max(0, Math.min(9, v));
    return (window.NORTE_MAPS.puntos || []).filter(function (p) { return p.fragmento && localStorage.getItem('norte-maps-recolectado-' + p.fragmento) === '1'; }).length;
  }

  var espera = setInterval(function () {
    var sc = document.querySelector('a-scene'), el = document.getElementById('mapa');
    var comp = el && el.components && el.components['norte-maps'];
    if (!sc || !sc.renderer || !sc.camera || !comp || !comp.vallasInfo || !comp.detallesItems || !comp.camara) return;
    clearInterval(espera);
    try { if (q.get('cosas') !== 'no') cosas(el, comp); } catch (e) { console.warn('estilo a mano, cosas:', e); }
    try { if (q.get('arboles') !== 'orig') arboles(el, comp); } catch (e) { console.warn('estilo a mano, arboles:', e); }
    try { agua(el, comp); } catch (e) { console.warn('estilo a mano, agua:', e); }
    try { if (q.get('sombras') !== 'no') sombras(sc, el, comp); } catch (e) { console.warn('estilo a mano, sombras:', e); }
    try { if (q.get('barro') !== 'no') suelo(el, comp); } catch (e) { console.warn('estilo a mano, suelo:', e); }
    try { if (q.get('luces') !== 'no') ventanas(el, comp); } catch (e) { console.warn('estilo a mano, ventanas:', e); }
    comp.zonaActual = null;                        // que el ocultamiento por zona vuelva a contar los objetos nuevos
    marcar(el); setInterval(function () { marcar(el); }, 4000);
    dibujo(sc, comp);
  }, 200);

  /* Marcas en el canal alfa, que lee la pasada final: 0,5 = agua; 0,65 = calle (puede tener charcos); 0,8 = conserva siempre su color.
     Regla: el LUGAR se dibuja (la lista de abajo); todo lo demas (gente, perros, juegos, cassettes, lo que hay en los patios) tiene color siempre. */
  var LUGAR = /^(cielo|suelo|territorio|calles|veredas|pasajes|vallas|edificios|humedal|pasto|totora|chimeneas|parabolicas|arbustos|arboles|detalles-postes|cables|letreros)/, vistas = new WeakSet();
  function marcar(el) {
    var lugar = new Set(); Object.keys(el.object3DMap).forEach(function (k) { if (LUGAR.test(k)) lugar.add(el.object3DMap[k]); });
    function poner(m, a) {
      if (!m || vistas.has(m) || m.transparent || !(m.isMeshStandardMaterial || m.isMeshBasicMaterial)) return; vistas.add(m);
      var antes = m.onBeforeCompile;
      m.onBeforeCompile = function (sh, r) { if (antes) antes.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = ' + a.toFixed(2) + ';'); };
      var clave = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : ''; m.customProgramCacheKey = function () { return 'marca' + a + clave; }; m.needsUpdate = true;
    }
    ['calles', 'pasajes'].forEach(function (k) { var o = el.getObject3D(k); if (o) poner(o.material, 0.65); });
    (function bajar(o) { if (lugar.has(o) || LUGAR.test(o.name)) return; if (o.isMesh) [].concat(o.material).forEach(function (m) { poner(m, 0.8); }); o.children.forEach(bajar); })(el.object3D);
  }

  /* ---------- 1) COSAS ---------- */
  function cosas(el, comp) {
    var E = comp.escala, T = THREE, rnd = azar(20222024), info = { patios: 0, piezas: 0, ampliaciones: 0, cables: 0, grifos: 0, tipos: {} };
    var celdas = {}, M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(1, 1, 1), C = new T.Color();
    var gCaja = new T.BoxGeometry(1, 1, 1).toNonIndexed(), gTubo = new T.CylinderGeometry(0.5, 0.5, 1, 7, 1).toNonIndexed(), gBola = new T.IcosahedronGeometry(0.5, 0), gMac = new T.CylinderGeometry(0.5, 0.36, 1, 7, 1).toNonIndexed(), gRueda = new T.TorusGeometry(0.36, 0.13, 4, 9).toNonIndexed(), gMonton = new T.ConeGeometry(0.5, 1, 7, 1, true).toNonIndexed();
    // marco local: u = a lo largo del cerco, n = hacia la casa, y = arriba. Todo en metros reales.
    function pieza(m, geo, w, h, d, u, y, n, color, rx, ry, rz) {
      Q.setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'));
      M.compose(P.set(u, y, n), Q, S.set(w, h, d)); M.premultiply(m);
      var k = Math.floor(m.elements[12] / (90 * E)) + ',' + Math.floor(m.elements[14] / (90 * E));
      var c = celdas[k] || (celdas[k] = { p: [], c: [] }), a = geo.attributes.position, v = new T.Vector3(); C.set(color);
      for (var i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); c.p.push(v.x, v.y, v.z); c.c.push(C.r, C.g, C.b); }
      info.piezas++;
    }
    function marco(x, z, ux, uz, nx, nz) {
      return new T.Matrix4().set(ux * E, 0, nx * E, x, 0, E, 0, 0, uz * E, 0, nz * E, z, 0, 0, 0, 1);
    }
    var MAD = ['#C79A63', '#B98A55', '#D3AC78', '#A67A4C'], VIVOS = ['#D8433B', '#F0B429', '#2E9C95', '#E0719C', '#3D74C9', '#F2EFE6'];
    function de(l) { return l[Math.floor(rnd() * l.length)]; }
    // cada cosa recibe el marco, su lugar u y el fondo libre f (m)
    var HACER = {
      tablas: function (m, u, f) { var n = 5 + Math.floor(rnd() * 8); for (var i = 0; i < n; i++) pieza(m, gCaja, 1.9 + rnd() * 0.7, 0.05, 0.16 + rnd() * 0.06, u + (rnd() - 0.5) * 0.2, 0.06 + Math.floor(i / 2) * 0.065, f * (i % 2 ? 0.62 : 0.4), de(MAD), 0, (rnd() - 0.5) * 0.09, 0); },
      fierros: function (m, u, f) { var n = 5 + Math.floor(rnd() * 5); for (var i = 0; i < n; i++) { var h = 2.1 + rnd() * 1.1; pieza(m, gCaja, 0.035, h, 0.035, u + i * 0.07 - 0.2, h / 2, f * 0.72, rnd() < 0.7 ? '#8A4A2C' : '#6E6A66', 0.13 + rnd() * 0.05, 0, (rnd() - 0.5) * 0.22); } },
      zinc: function (m, u, f) { var n = 1 + Math.floor(rnd() * 3); for (var i = 0; i < n; i++) { var g = (rnd() - 0.5) * 0.16; for (var j = 0; j < 5; j++) pieza(m, gCaja, 0.16, 2.0, 0.025 + (j % 2) * 0.03, u + i * 0.22 + (j - 2) * 0.165, 0.97, f * 0.66 - i * 0.05, i === 1 ? '#A8644A' : '#B9C0C4', 0.2, 0, g); } },
      tambor: function (m, u, f) { pieza(m, gTubo, 0.56, 0.86, 0.56, u, 0.43, f * 0.5, rnd() < 0.75 ? '#2B62B8' : '#D9772B'); if (rnd() < 0.4) pieza(m, gTubo, 0.5, 0.05, 0.5, u + 0.05, 0.89, f * 0.5, '#4A3A2C'); },
      lena: function (m, u, f) { for (var y = 0; y < 5; y++) for (var i = 0; i < 6 - (y > 3 ? 2 : 0); i++) pieza(m, gTubo, 0.2 + rnd() * 0.05, Math.min(0.42, f * 0.6), 0.2, u + (i - 2.5) * 0.21 + (y % 2) * 0.09, 0.11 + y * 0.18, f * 0.55, de(['#C48A55', '#B07A48', '#D8AE7C', '#8F6238']), Math.PI / 2); if (rnd() < 0.6) pieza(m, gCaja, 1.5, 0.04, Math.min(0.62, f * 0.8), u, 1.03, f * 0.55, rnd() < 0.5 ? '#2C5FA8' : '#2F8F5B', 0.06, 0, 0.05); },
      pale: function (m, u, f) { for (var i = 0; i < 6; i++) pieza(m, gCaja, 1.1, 0.1, 0.022, u, 0.12 + i * 0.18, f * 0.7 - i * 0.03, de(MAD), 0.17); [-0.5, 0, 0.5].forEach(function (x) { pieza(m, gCaja, 0.08, 1.12, 0.08, u + x, 0.56, f * 0.7, '#A67A4C', 0.17); }); },
      ladrillos: function (m, u, f) { for (var i = 0; i < 14; i++) if (rnd() > 0.12) pieza(m, gCaja, 0.27, 0.13, 0.14, u + (i % 4) * 0.29 - 0.43, 0.07 + Math.floor(i / 4) * 0.14, f * 0.5, de(['#B9553A', '#A84A33', '#C66A4B']), 0, (rnd() - 0.5) * 0.1); },
      macetas: function (m, u, f) { var n = 2 + Math.floor(rnd() * 3); for (var i = 0; i < n; i++) { var x = u + (i - n / 2) * 0.42, h = 0.24 + rnd() * 0.12, t = 0.32 + rnd() * 0.22; pieza(m, gMac, 0.3, h, 0.3, x, h / 2, f * 0.35, de(['#C4633F', '#E8E1D2', '#3D74C9', '#F0B429'])); pieza(m, gBola, t, t * 1.2, t, x, h + t * 0.45, f * 0.35, de(['#4C9A4A', '#3C8450', '#6BAA46'])); for (var j = 0; j < 3; j++) pieza(m, gBola, 0.1, 0.1, 0.1, x + (rnd() - 0.5) * t * 0.8, h + t * (0.6 + rnd() * 0.5), f * 0.35 - t * 0.34, de(['#E0476B', '#F5C63C', '#F4F0FA', '#C65BC0'])); } },
      ropa: function (m, u, f) { [-1.1, 1.1].forEach(function (x) { pieza(m, gCaja, 0.06, 1.95, 0.06, u + x, 0.97, f * 0.5, '#8C7A62'); }); pieza(m, gCaja, 2.2, 0.018, 0.018, u, 1.86, f * 0.5, '#444444'); for (var i = 0; i < 5; i++) { var h = 0.42 + rnd() * 0.36; pieza(m, gCaja, 0.32, h, 0.02, u - 0.86 + i * 0.43, 1.85 - h / 2, f * 0.5, de(VIVOS), (rnd() - 0.5) * 0.24); } },
      gas: function (m, u, f) { var c = de(['#E9E4D6', '#D9A72B', '#2E7F8C']), n = 1 + Math.floor(rnd() * 2); for (var i = 0; i < n; i++) { pieza(m, gTubo, 0.3, 0.52, 0.3, u + i * 0.36, 0.3, f * 0.72, c); pieza(m, gTubo, 0.2, 0.12, 0.2, u + i * 0.36, 0.62, f * 0.72, '#8A8F94'); } },
      neumaticos: function (m, u, f) { var n = 1 + Math.floor(rnd() * 4), flor = rnd() < 0.5; for (var i = 0; i < n; i++) pieza(m, gRueda, 0.72, 0.72, 0.8, u + (rnd() - 0.5) * 0.08, 0.11 + i * 0.2, f * 0.5, flor ? de(VIVOS) : '#2D2D31', Math.PI / 2); if (flor) for (var j = 0; j < 4; j++) pieza(m, gBola, 0.2, 0.26, 0.2, u + (rnd() - 0.5) * 0.3, 0.2 + n * 0.2, f * 0.5 + (rnd() - 0.5) * 0.2, j ? '#4C9A4A' : de(['#E0476B', '#F5C63C'])); },
      bici: function (m, u, f) { var z = f * 0.62, c = de(VIVOS); [-0.48, 0.48].forEach(function (x) { pieza(m, gRueda, 0.68, 0.68, 0.2, u + x, 0.32, z, '#2D2D31'); }); pieza(m, gCaja, 0.62, 0.045, 0.045, u + 0.05, 0.68, z, c); pieza(m, gCaja, 0.6, 0.045, 0.045, u + 0.08, 0.5, z, c, 0, 0, 0.7); pieza(m, gCaja, 0.045, 0.5, 0.045, u - 0.24, 0.55, z, c, 0, 0, 0.18); pieza(m, gCaja, 0.045, 0.6, 0.045, u + 0.42, 0.6, z, c, 0, 0, 0.2); pieza(m, gCaja, 0.05, 0.04, 0.44, u + 0.36, 0.92, z, '#33343A'); pieza(m, gCaja, 0.24, 0.06, 0.13, u - 0.28, 0.84, z, '#33343A'); },
      escalera: function (m, u, f) { [-0.19, 0.19].forEach(function (x) { pieza(m, gCaja, 0.06, 2.7, 0.06, u + x, 1.32, f * 0.7, '#B98A55', 0.2); }); for (var i = 0; i < 7; i++) pieza(m, gCaja, 0.4, 0.045, 0.045, u, 0.28 + i * 0.36, f * 0.7 + (i - 3) * 0.072, '#C79A63'); },
      silla: function (m, u, f) { var c = de(['#F2EFE6', '#D8433B', '#3D74C9', '#2F8F5B']), z = f * 0.45; pieza(m, gCaja, 0.44, 0.05, 0.42, u, 0.42, z, c); pieza(m, gCaja, 0.44, 0.44, 0.04, u, 0.66, z + 0.2, c, 0.12); [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]].forEach(function (q) { pieza(m, gCaja, 0.045, 0.42, 0.045, u + q[0], 0.21, z + q[1], c); }); },
      carretilla: function (m, u, f) { var z = f * 0.5; pieza(m, gMac, 0.9, 0.3, 0.55, u, 0.5, z, de(['#3F7D52', '#C4633F', '#3D74C9'])); pieza(m, gRueda, 0.4, 0.4, 0.35, u + 0.58, 0.19, z, '#2D2D31'); [-0.2, 0.2].forEach(function (k) { pieza(m, gCaja, 1.5, 0.045, 0.045, u - 0.16, 0.42, z + k, '#8C7A62', 0, 0, -0.12); pieza(m, gCaja, 0.045, 0.42, 0.045, u - 0.3, 0.2, z + k, '#6E6A66'); }); },
      casaperro: function (m, u, f) { var z = f * 0.55, p = Math.min(0.75, f * 0.8), c = de(MAD.concat(['#D8433B', '#2E9C95'])); pieza(m, gCaja, 0.72, 0.6, p, u, 0.3, z, c); pieza(m, gCaja, 0.3, 0.4, 0.02, u, 0.22, z - p / 2 - 0.012, '#2A2320'); [-1, 1].forEach(function (k) { pieza(m, gCaja, 0.52, 0.04, p + 0.14, u + k * 0.2, 0.72, z, '#A8644A', 0, 0, -k * 0.62); }); pieza(m, gMac, 0.2, 0.08, 0.2, u + 0.55, 0.04, z - p * 0.3, '#C9CDD0'); },
      ripio: function (m, u, f) { pieza(m, gMonton, 1.5, 0.55, Math.min(1.3, f), u, 0.27, f * 0.5, rnd() < 0.5 ? '#B9A982' : '#9A9A98'); pieza(m, gCaja, 0.045, 1.25, 0.045, u + 0.25, 0.8, f * 0.55, '#B98A55', 0.25, 0, 0.12); pieza(m, gCaja, 0.24, 0.3, 0.03, u + 0.17, 0.3, f * 0.4, '#5C5F66', 0.25); },
      sacos: function (m, u, f) { for (var i = 0; i < 5; i++) pieza(m, gCaja, 0.6, 0.15, 0.38, u + (i % 2) * 0.5 - 0.2 + (rnd() - 0.5) * 0.08, 0.08 + Math.floor(i / 2) * 0.15, f * 0.5, i % 3 ? '#D9D2C0' : '#C9BFA6', 0, (rnd() - 0.5) * 0.25); },
      puerta: function (m, u, f) { pieza(m, gCaja, 0.8, 1.95, 0.05, u, 0.95, f * 0.72, de(['#F2EFE6', '#7FB0C9', '#8A5A3A', '#9CC29A']), 0.17); pieza(m, gBola, 0.07, 0.07, 0.07, u + 0.3, 0.95, f * 0.68, '#C9A227'); if (rnd() < 0.6) { pieza(m, gCaja, 0.95, 0.95, 0.04, u + 0.75, 0.5, f * 0.66, '#F2EFE6', 0.2); pieza(m, gCaja, 0.8, 0.8, 0.05, u + 0.75, 0.5, f * 0.65, '#8FB6CC', 0.2); } },
      artesa: function (m, u, f) { var z = f * 0.6; pieza(m, gCaja, 0.75, 0.22, 0.46, u, 0.78, z, '#C9CBC6'); [-0.3, 0.3].forEach(function (x) { pieza(m, gCaja, 0.08, 0.68, 0.4, u + x, 0.34, z, '#A9ABA6'); }); pieza(m, gMac, 0.36, 0.28, 0.36, u + 0.65, 0.14, z * 0.8, de(VIVOS)); },
      triciclo: function (m, u, f) { var z = f * 0.4, c = de(VIVOS); pieza(m, gRueda, 0.34, 0.34, 0.3, u + 0.28, 0.16, z, '#2D2D31'); [-0.12, 0.12].forEach(function (k) { pieza(m, gRueda, 0.24, 0.24, 0.3, u - 0.18, 0.11, z + k, '#2D2D31'); }); pieza(m, gCaja, 0.5, 0.05, 0.06, u + 0.02, 0.28, z, c, 0, 0, 0.3); pieza(m, gCaja, 0.18, 0.05, 0.16, u - 0.14, 0.32, z, c); pieza(m, gCaja, 0.04, 0.04, 0.3, u + 0.22, 0.52, z, c); },
      pintura: function (m, u, f) { var n = 2 + Math.floor(rnd() * 3), c = de(VIVOS); for (var i = 0; i < n; i++) { pieza(m, gTubo, 0.2, 0.22, 0.2, u + i * 0.24, 0.11, f * 0.6 + (rnd() - 0.5) * 0.2, '#C9CDD0'); pieza(m, gTubo, 0.17, 0.02, 0.17, u + i * 0.24, 0.23, f * 0.6, c); } },
      pelota: function (m, u, f) { pieza(m, gBola, 0.24, 0.24, 0.24, u, 0.12, f * 0.35, de(VIVOS)); pieza(m, gCaja, 0.4, 0.14, 0.2, u + 0.5, 0.14, f * 0.4, de(VIVOS), 0, 0.5); }
    };
    // Cuantas veces aparece cada nombre = que tan comun es. Para cambiar la regla de los patios, basta editar esta lista.
    var BOLSA = ['tablas', 'tablas', 'lena', 'lena', 'lena', 'fierros', 'fierros', 'zinc', 'zinc', 'tambor', 'pale', 'ladrillos', 'macetas', 'macetas', 'macetas', 'ropa', 'ropa', 'pelota',
      'gas', 'gas', 'neumaticos', 'neumaticos', 'bici', 'bici', 'escalera', 'silla', 'silla', 'carretilla', 'casaperro', 'casaperro', 'ripio', 'sacos', 'puerta', 'artesa', 'triciclo', 'pintura'];
    // Lo que se le agrega al muro: medidor de luz, parche de otra madera, pintura que llego hasta donde alcanzo el tarro, tabla con macetas. n = distancia del cerco al muro.
    function enMuro(m, L, n) {
      var u = 0.8 + rnd() * Math.max(0.1, L - 1.6), z = n - 0.09;
      pieza(m, gCaja, 0.26, 0.38, 0.12, u, 1.65, z, '#8E959B'); pieza(m, gCaja, 0.03, 1.2, 0.03, u, 2.4, z + 0.03, '#33343A');
      if (rnd() < 0.42) { var w = 0.9 + rnd() * 0.8, x = 0.8 + rnd() * Math.max(0.1, L - 1.6), k = Math.floor(w / 0.17), alto = 0.7 + rnd() * 0.7; for (var i = 0; i < k; i++) pieza(m, gCaja, 0.16, alto + (rnd() - 0.5) * 0.18, 0.03, x + (i - k / 2) * 0.17, alto / 2 + 0.06, z, de(MAD.concat(['#8FA7B5', '#E8E1D2']))); }
      if (rnd() < 0.26) { var c = de(['#D8433B', '#2E9C95', '#F0B429', '#E58FB0', '#7FB04F']), a = Math.min(L * 0.6, 1.4 + rnd() * 2), x0 = rnd() < 0.5 ? 0.3 : L - 0.3 - a; for (var j = 0; j < Math.floor(a / 0.3); j++) pieza(m, gCaja, 0.31, 1.2 + rnd() * 0.9, 0.012, x0 + 0.15 + j * 0.3, 0.75, z + 0.05, c); info.pintadas = (info.pintadas || 0) + 1; }
    }
    var conLena = {}, casa = {}; comp.casasInfo.forEach(function (c, i) { casa[c.k] = c; c.pol = comp.poligonos[i]; });
    var items = comp.detallesItems.filter(function (i) { return i.t !== 'poste'; });
    comp.vallasInfo.lista.forEach(function (v) {
      var c = casa[v.k]; if (!c || v.x1 === undefined || v.off < 0.55 || rnd() < 0.10) return;   // 90 % de los patios con cerco tienen cosas (decision del agente)
      var nx = -v.uz, nz = v.ux; if ((c.cx - v.x1) * nx + (c.cz - v.z1) * nz < 0) { nx = -nx; nz = -nz; }
      var m = marco(v.x1, v.z1, v.ux, v.uz, nx, nz), L = v.L / E, f = Math.min(v.off, 1.7); if (L > 2.4) enMuro(m, L, v.off); var u = 1.0 + rnd() * 0.5, alguno = false, cuantas = 0;
      while (u < L - 0.9) {
        var x = v.x1 + v.ux * u * E + nx * f * 0.5 * E, z = v.z1 + v.uz * u * E + nz * f * 0.5 * E;
        var ocupado = items.some(function (i) { return Math.hypot(i.x - x, i.z - z) < 1.5 * E; });
        if (!ocupado && rnd() < 0.80) { var t = de(BOLSA); HACER[t](m, u, f); info.tipos[t] = (info.tipos[t] || 0) + 1; if (t === 'lena') conLena[v.k] = 1; alguno = true; cuantas++; }
        u += 1.55 + rnd() * 1.1;
      }
      if (alguno) { info.patios++; (info.lista = info.lista || []).push({ k: v.k, x: v.x1 + v.ux * v.L / 2, z: v.z1 + v.uz * v.L / 2, nx: nx, nz: nz, ux: v.ux, uz: v.uz, n: cuantas, t: v.t }); }
    });
    // Casas sin cerco: una o dos cosas contra el muro que da a la calle, sin invadir la vereda.
    var conCerco = {}; comp.vallasInfo.lista.forEach(function (v) { conCerco[v.k] = 1; }); info.sinCerco = 0;
    function dentro(P, x, z) { var d = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d; }
    comp.casasInfo.forEach(function (c) {
      if (conCerco[c.k] || !c.pol || !comp.holguraCalle || rnd() < 0.2) return; var p = c.pol.pts, mejor = null;
      for (var i = 0; i < p.length; i++) {
        var a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 3 * E) continue;
        var ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, nx = -uz, nz = ux, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if ((c.cx - mx) * nx + (c.cz - mz) * nz < 0) { nx = -nx; nz = -nz; }
        var h = comp.holguraCalle(mx - nx * E, mz - nz * E); if (h > 0.9 * E && (!mejor || h < mejor.h)) mejor = { h: h, a: a, l: l, ux: ux, uz: uz, nx: nx, nz: nz };
      }
      if (!mejor) return; var F = 0.95, m = marco(mejor.a[0] - mejor.nx * F * E, mejor.a[1] - mejor.nz * F * E, mejor.ux, mejor.uz, mejor.nx, mejor.nz), L = mejor.l / E, puesto = false; enMuro(m, L, F);
      for (var u = 0.9 + rnd(); u < L - 0.7; u += 2.2 + rnd() * 1.6) {
        var x = mejor.a[0] + (mejor.ux * u - mejor.nx * 0.5) * E, z = mejor.a[1] + (mejor.uz * u - mejor.nz * 0.5) * E;
        if (rnd() < 0.35 || comp.poligonos.some(function (o) { return x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && dentro(o.pts, x, z); }) || items.some(function (i) { return Math.hypot(i.x - x, i.z - z) < 1.5 * E; })) continue;
        var t = de(BOLSA); HACER[t](m, u, F); info.tipos[t] = (info.tipos[t] || 0) + 1; if (t === 'lena') conLena[c.k] = 1; puesto = true;
      }
      if (puesto) info.sinCerco++;
    });
    // Techos: neumaticos, piedras y tablas que sujetan el zinc (se busca la altura real del techo con un rayo hacia abajo).
    var techos = Object.keys(el.object3DMap).filter(function (k) { return /^edificios-celda/.test(k); }).map(function (k) { return el.object3DMap[k]; }), ray = new T.Raycaster(), abajo = new T.Vector3(0, -1, 0); info.techos = 0;
    el.object3D.updateMatrixWorld(true);
    comp.casasInfo.forEach(function (c) {
      if (!c.pol || rnd() > 0.34) return; var p = c.pol.pts, n = 2 + Math.floor(rnd() * 3), algo = false;
      for (var i = 0; i < n; i++) {
        var a = p[Math.floor(rnd() * p.length)], r = 0.25 + rnd() * 0.45, x = c.cx + (a[0] - c.cx) * r, z = c.cz + (a[1] - c.cz) * r;
        ray.set(new T.Vector3(x, 12 * E, z), abajo); var g = ray.intersectObjects(techos, false)[0]; if (!g || g.point.y < 2 * E) continue;
        var m = marco(x, z, 1, 0, 0, 1), y = g.point.y / E, t = rnd(); algo = true;
        if (t < 0.5) pieza(m, gRueda, 0.72, 0.72, 0.8, 0, y + 0.1, 0, '#2D2D31', Math.PI / 2); else if (t < 0.8) pieza(m, gBola, 0.34, 0.24, 0.3, 0, y + 0.1, 0, '#9A9A98'); else pieza(m, gCaja, 1.6, 0.06, 0.14, 0, y + 0.12, 0, de(MAD), 0, rnd() * 3);
      }
      if (algo) info.techos++;
    });
    // Ampliaciones a medio hacer: el armazon de un segundo piso que espera. Una de cada ~16 casas (decision del agente).
    comp.casasInfo.forEach(function (c) {
      if (c.doble || !c.pol || c.pol.pts.length !== 4 || rnd() > 0.075) return;
      var p = c.pol.pts, alto = Math.min(c.alto, 3), ax = p[1][0] - p[0][0], az = p[1][1] - p[0][1], bx = p[3][0] - p[0][0], bz = p[3][1] - p[0][1];
      var la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); if (la < 4 * E || lb < 4 * E) return;
      var m = marco(c.cx, c.cz, ax / la, az / la, bx / lb, bz / lb), A = la / E * 0.36, B = lb / E * 0.36, h = 2.2, y0 = alto - 0.1;
      for (var s = 0; s < 4; s++) {
        var lado = s % 2 ? A : B, otro = s % 2 ? B : A, sg = s < 2 ? 1 : -1, n = Math.max(2, Math.round(2 * otro / 1.1));
        for (var i = 0; i <= n; i++) { var w = -otro + 2 * otro * i / n; pieza(m, gCaja, 0.09, h, 0.09, s % 2 ? sg * lado : w, y0 + h / 2, s % 2 ? w : sg * lado, de(MAD)); }
        if (s !== 3) pieza(m, gCaja, s % 2 ? 0.09 : 2 * otro + 0.1, 0.1, s % 2 ? 2 * otro + 0.1 : 0.09, s % 2 ? sg * lado : 0, y0 + h, s % 2 ? 0 : sg * lado, de(MAD));   // falta una viga
      }
      var paños = 1 + Math.floor(rnd() * 3); for (var k = 0; k < paños; k++) pieza(m, gCaja, 1.15, h * 0.92, 0.03, -A + 0.62 + k * 1.2, y0 + h * 0.46, -B - 0.05, '#D9B57E');   // el forro llego hasta donde alcanzo
      info.ampliaciones++; (info.ampl = info.ampl || []).push({ k: c.k, x: c.cx, z: c.cz });
    });
    // Chimeneas que humean: las de las casas con leña en el patio (si no tenian chimenea, se les pone) y una de cada cuatro del resto.
    var conChim = {}, sorteo = azar(777); info.humo = []; info.chimeneasNuevas = 0;
    Object.keys(el.object3DMap).forEach(function (k) {
      if (!/^chimeneas/.test(k)) return; var im = el.object3DMap[k], Mi = new T.Matrix4();
      for (var i = 0; i < im.count; i++) { im.getMatrixAt(i, Mi); var x = Mi.elements[12], y = Mi.elements[13], z = Mi.elements[14], c = comp.casasInfo.find(function (o) { return Math.hypot(o.cx - x, o.cz - z) < 0.02; }), r = sorteo(); if (c) conChim[c.k] = 1; if ((c && conLena[c.k]) || r < 0.25) info.humo.push([x, y + 0.82 * E, z]); }
    });
    var armazon = {}; (info.ampl || []).forEach(function (a) { armazon[a.k] = 1; });
    comp.casasInfo.forEach(function (c) {
      if (!conLena[c.k] || conChim[c.k] || armazon[c.k]) return; ray.set(new T.Vector3(c.cx, 12 * E, c.cz), abajo); var g = ray.intersectObjects(techos, false)[0]; if (!g || g.point.y < 2 * E) return;
      var m = marco(c.cx, c.cz, 1, 0, 0, 1), y = g.point.y / E; pieza(m, gTubo, 0.2, 1.1, 0.2, 0, y + 0.35, 0, '#6B6E73'); pieza(m, gMonton, 0.42, 0.16, 0.42, 0, y + 1.02, 0, '#55585E'); info.humo.push([c.cx, g.point.y + 0.95 * E, c.cz]); info.chimeneasNuevas++;
    });
    // Grifos amarillos junto a algunos postes (minuto 4:07 de Norte Flow)
    var postes = comp.detallesItems.filter(function (i) { return i.t === 'poste'; });
    postes.forEach(function (p, i) {
      if (i % 11 !== 3) return; var m = marco(p.x, p.z, 1, 0, 0, 1);
      pieza(m, gTubo, 0.26, 0.62, 0.26, 0.7, 0.31, 0, '#F2B61F'); pieza(m, gBola, 0.3, 0.26, 0.3, 0.7, 0.66, 0, '#F2B61F'); pieza(m, gTubo, 0.14, 0.44, 0.14, 0.7, 0.44, 0, '#E0A413', 0, 0, Math.PI / 2); info.grifos++;
    });
    var mat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, side: T.DoubleSide }), tri = 0;
    Object.keys(celdas).forEach(function (k, i) {
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(celdas[k].p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(celdas[k].c, 3)); g.computeBoundingSphere();
      var me = new T.Mesh(g, mat); el.setObject3D('cosas-' + i, me); if (comp.celdasNiebla) comp.celdasNiebla.push(me); tri += celdas[k].p.length / 9;
    });
    // Cables: cada poste con sus dos mas cercanos a menos de 58 m, tres hilos que cuelgan
    var pc = [], hechos = {};
    postes.forEach(function (a, i) {
      postes.map(function (b, j) { return { j: j, d: Math.hypot(a.x - b.x, a.z - b.z) }; }).filter(function (o) { return o.j !== i && o.d < 58 * E; }).sort(function (x, y) { return x.d - y.d; }).slice(0, 2).forEach(function (o) {
        var id = Math.min(i, o.j) + '-' + Math.max(i, o.j); if (hechos[id]) return; hechos[id] = 1; info.cables++;
        var b = postes[o.j], px = -(b.z - a.z) / o.d, pz = (b.x - a.x) / o.d;
        [-0.5, 0.1, 0.55].forEach(function (s, h) {
          var ant = null; for (var t = 0; t <= 10; t++) { var r = t / 10, y = (6.75 - h * 0.32 - 4 * (0.55 + 0.35 * h) * r * (1 - r)) * E, pt = [a.x + (b.x - a.x) * r + px * s * E, y, a.z + (b.z - a.z) * r + pz * s * E]; if (ant) pc.push.apply(pc, ant.concat(pt)); ant = pt; }
        });
      });
    });
    var gc = new T.BufferGeometry(); gc.setAttribute('position', new T.Float32BufferAttribute(pc, 3));
    var cab = new T.LineSegments(gc, new T.LineBasicMaterial({ color: '#22242C', depthWrite: false })); cab.renderOrder = 6; el.setObject3D('cables', cab);
    info.triangulos = tri; info.celdas = Object.keys(celdas).length; comp.cosasInfo = info;
  }

  /* ---------- 2b) ARBOLES ---------- */
  function hojas(pino) {   // manojo de hojas dibujado en un canvas (blanco: el color lo pone cada arbol)
    var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d'), r = azar(pino ? 77 : 41); g.lineCap = 'round';
    if (pino) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(2, 64); g.lineTo(124, 64); g.stroke(); for (var i = 0; i < 26; i++) { var x = 4 + i * 4.6, l = (1 - i / 27) * 52 + 8; [-1, 1].forEach(function (s) { var v = 190 + r() * 65; g.strokeStyle = 'rgb(' + [v, v, v].map(Math.floor) + ')'; g.lineWidth = 4 + r() * 2; g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 13 + r() * 8, 64 + s * l * (0.75 + r() * 0.3)); g.stroke(); }); } }
    else for (var k = 0; k < 46; k++) { var a = r() * 6.28, d = Math.sqrt(r()) * 46, v2 = 175 + r() * 80; g.save(); g.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); g.rotate(a + (r() - 0.5) * 1.6); g.fillStyle = 'rgb(' + [v2, v2, v2].map(Math.floor) + ')'; g.beginPath(); g.ellipse(0, 0, 12 + r() * 5, 5 + r() * 3, 0, 0, 6.3); g.fill(); g.restore(); }
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function arboles(el, comp) {
    var T = THREE, E = comp.escala, info = comp.arbolesMano = { arboles: 0, tri: {} };
    function obra() { return { p: [], u: [], c: [], n: [] }; }
    var CORT = [1.35, 0.52, 0.62];   // corteza: se multiplica por el verde del arbol y da un cafe
    function rama(o, a, b, ra, rb) {   // tronco de cono de 4 caras; uv en una zona opaca de la textura
      var d = b.clone().sub(a).normalize(), x = new T.Vector3(1, 0, 0); if (Math.abs(d.x) > 0.8) x.set(0, 0, 1); var s = new T.Vector3().crossVectors(d, x).normalize(), t = new T.Vector3().crossVectors(d, s);
      for (var i = 0; i < 4; i++) { var A = i * Math.PI / 2, B = A + Math.PI / 2, n0 = s.clone().multiplyScalar(Math.cos(A)).addScaledVector(t, Math.sin(A)), n1 = s.clone().multiplyScalar(Math.cos(B)).addScaledVector(t, Math.sin(B));
        var q = [a.clone().addScaledVector(n0, ra), a.clone().addScaledVector(n1, ra), b.clone().addScaledVector(n1, rb), b.clone().addScaledVector(n0, rb)], N = n0.clone().add(n1).normalize();
        [0, 1, 2, 0, 2, 3].forEach(function (k) { o.p.push(q[k].x, q[k].y, q[k].z); o.u.push(0.5, 0.5); o.c.push(CORT[0], CORT[1], CORT[2]); o.n.push(N.x, N.y, N.z); }); }
    }
    function hoja(o, c, ex, ey, v, cen) {   // cuadrado con hojas; la normal sale del centro de la copa para que la luz la envuelva
      var q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (k) { return c.clone().addScaledVector(ex, k[0]).addScaledVector(ey, k[1]); });
      [0, 1, 2, 0, 2, 3].forEach(function (k) { var N = q[k].clone().sub(cen).normalize(); N.y += 0.35; N.normalize(); o.p.push(q[k].x, q[k].y, q[k].z); o.u.push([0, 1, 1, 0][k], [0, 0, 1, 1][k]); o.c.push(v, v, v); o.n.push(N.x, N.y, N.z); });
    }
    // Arbol fractal: cada rama termina en tres ramas mas cortas; en la ultima vuelta van las hojas.
    function fractal(sem, prof, abre) {
      var o = obra(), r = azar(sem), cen = new T.Vector3(0, 3.6, 0);
      (function crece(a, d, largo, radio, k) {
        var b = a.clone().addScaledVector(d, largo); rama(o, a, b, radio, radio * 0.62);
        if (k <= 1) for (var h = 0; h < 2; h++) { var e = new T.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), f = new T.Vector3().crossVectors(e, new T.Vector3(r() - 0.5, r() - 0.3, r() - 0.5)).normalize(), z = 0.62 + r() * 0.26; hoja(o, b.clone().addScaledVector(d, 0.12), e.multiplyScalar(z), f.multiplyScalar(z), 0.72 + r() * 0.42, cen); }
        if (!k) return;
        for (var i = 0; i < 3; i++) { var g = i * 2.094 + r() * 1.1, l = abre * (0.75 + r() * 0.5), lat = new T.Vector3(Math.cos(g), 0, Math.sin(g)), nd = d.clone().multiplyScalar(Math.cos(l)).addScaledVector(lat, Math.sin(l)); nd.y += 0.10; crece(b, nd.normalize(), largo * (0.60 + r() * 0.16), radio * 0.56, k - 1); }
      })(new T.Vector3(0, 0, 0), new T.Vector3((r() - 0.5) * 0.16, 1, (r() - 0.5) * 0.16).normalize(), 1.95, 0.17, prof);
      return o;
    }
    function pino(sem) {   // pisos de ramas que se achican hacia arriba, cada una cae un poco
      var o = obra(), r = azar(sem), alto = 6.8, cen = new T.Vector3(0, 1.5, 0); rama(o, new T.Vector3(), new T.Vector3(0, alto, 0), 0.17, 0.03);
      for (var y = 1.0, k = 0; y < alto - 0.15; y += 0.62 - k * 0.018, k++) { var L = (1 - (y - 1) / (alto - 0.8)) * 1.95 + 0.22, n = 6; for (var i = 0; i < n; i++) { var g = i * 6.283 / n + k * 0.5 + r() * 0.3, l = L * (0.8 + r() * 0.35), d = new T.Vector3(Math.cos(g), -0.26 - r() * 0.16, Math.sin(g)).normalize(), lat = new T.Vector3(-Math.sin(g), 0, Math.cos(g)); hoja(o, new T.Vector3(0, y + 0.22, 0).addScaledVector(d, l * 0.5), d.clone().multiplyScalar(l * 0.5), lat.multiplyScalar(l * 0.33), 0.66 + r() * 0.4, cen); } }
      return o;
    }
    function cipres(sem) { var o = obra(), r = azar(sem), cen = new T.Vector3(0, 2, 0); rama(o, new T.Vector3(), new T.Vector3(0, 5.6, 0), 0.12, 0.03); for (var i = 0; i < 34; i++) { var y = 0.5 + i * 0.185, g = i * 2.4, a = 0.62 * Math.sin(Math.min(1, (y + 0.4) / 2.2) * 1.57) * (1 - Math.pow(y / 7.2, 3)); hoja(o, new T.Vector3(Math.cos(g) * a * 0.45, y, Math.sin(g) * a * 0.45), new T.Vector3(-Math.sin(g), 0, Math.cos(g)).multiplyScalar(a * 0.8), new T.Vector3(Math.cos(g) * 0.25, 1, Math.sin(g) * 0.25).multiplyScalar(0.58), 0.68 + r() * 0.4, cen); } return o; }
    function geo(o) { var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p.map(function (v) { return v * E; }), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(o.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); g.computeBoundingSphere(); return g; }
    function material(tex) {
      var m = new T.MeshStandardMaterial({ map: tex, vertexColors: true, alphaTest: 0.42, side: T.DoubleSide, roughness: 1 });
      m.onBeforeCompile = function (sh) { sh.uniforms.tV = uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float tV;').replace('#include <begin_vertex>', '#include <begin_vertex>\n float fV = instanceMatrix[3].x*1.7 + instanceMatrix[3].z*2.3, hV = transformed.y*transformed.y*.035; transformed.x += (sin(tV*.9+fV) + .4*sin(tV*2.3+fV*2.+transformed.z*5.))*hV; transformed.z += cos(tV*.7+fV)*hV*.6;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>'); sh.fragmentShader = sh.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'); };
      return m;
    }
    var mH = material(hojas(false)), mP = material(hojas(true)), VAR = [[geo(fractal(3, 3, 0.62)), mH], [geo(fractal(17, 3, 0.78)), mH], [geo(fractal(29, 3, 0.50)), mH], [geo(pino(5)), mP], [geo(pino(11)), mP], [geo(cipres(7)), mH]];
    VAR.forEach(function (v, i) { info.tri[i] = v[0].attributes.position.count / 3; });
    var VERDES = ['#4E8F4A', '#5C9A48', '#3F7D45', '#6E9A44', '#7FA24C', '#4A8A5C'], OSC = ['#2F6B45', '#3A7548', '#2C5F42', '#44794A'], celdas = {}, M = new T.Matrix4(), C = new T.Color(), fuera = [];
    function tomar(im, tipo) {
      for (var i = 0; i < im.count; i++) {
        im.getMatrixAt(i, M); im.getColorAt(i, C); var x = M.elements[12], z = M.elements[14], h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1, rojo = C.r > C.g * 1.15;
        var v = tipo === 'cipres' ? 5 : (tipo === 'redondos' || h > (tipo === 'borde' ? 0.68 : 0.52)) ? Math.floor(h * 97) % 3 : 3 + Math.floor(h * 97) % 2, id = v + '|' + Math.floor(x / (200 * E)) + ',' + Math.floor(z / (200 * E));
        (celdas[id] = celdas[id] || []).push({ m: new T.Matrix4().makeRotationY(h * 6.28).premultiply(M), c: rojo ? '#B23A48' : (v > 2 ? OSC[Math.floor(h * 53) % 4] : VERDES[Math.floor(h * 71) % 6]) }); info.arboles++;
      }
    }
    Object.keys(el.object3DMap).forEach(function (k) {
      var t = /^arboles-(inst-0|inst-1|inst-2|redondos|cipres)/.exec(k); if (!t) return; fuera.push(k); if (t[1] !== 'inst-0' && t[1] !== 'inst-2') tomar(el.object3DMap[k], t[1]);
    });
    // Los del borde del barrio cuelgan sueltos (sin nombre): se reconocen por la medida de su cono y de su tronco.
    el.object3D.children.filter(function (o) { var g = o.isInstancedMesh && o.geometry, a = g && g.parameters; return a && ((g.type === 'ConeGeometry' && Math.abs(a.height - 5.2 * E) < 1e-6) || (g.type === 'CylinderGeometry' && Math.abs(a.height - 2.2 * E) < 1e-6 && Math.abs(a.radiusBottom - 0.25 * E) < 1e-6)); })
      .forEach(function (o) { if (o.geometry.type === 'ConeGeometry') { tomar(o, 'borde'); info.borde = o.count; } el.object3D.remove(o); });
    if (comp.celdasNiebla) comp.celdasNiebla = comp.celdasNiebla.filter(function (m) { return !fuera.some(function (k) { return el.object3DMap[k] === m; }); });
    fuera.forEach(function (k) { el.removeObject3D(k); });
    Object.keys(celdas).forEach(function (id, n) {
      var l = celdas[id], v = VAR[+id.split('|')[0]], im = new T.InstancedMesh(v[0], v[1], l.length); l.forEach(function (a, i) { im.setMatrixAt(i, a.m); im.setColorAt(i, C.set(a.c)); });
      im.computeBoundingSphere(); el.setObject3D('arboles-mano-' + n, im); if (comp.celdasNiebla) comp.celdasNiebla.push(im);
    });
    info.mallas = Object.keys(celdas).length;
  }

  /* ---------- 2) AGUA: raso azul ---------- */
  var uT = { value: 0 };
  function agua(el, comp) {
    var me = el.getObject3D('humedal-agua'); if (!me) return;
    me.material = new THREE.ShaderMaterial({
      depthWrite: false, side: THREE.DoubleSide, blending: THREE.NoBlending,
      uniforms: { t: uT, e: { value: comp.escala } },
      vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: [
        'varying vec3 w; uniform float t, e;',
        'float alt(vec2 p){ float a = sin(p.x*.55 + sin(p.y*.32 + t*.35)*1.7 + t*.28); float b = sin(p.y*.8 - p.x*.35 + sin(p.x*.5 - t*.22)*1.4); return a*.6 + b*.4 + .22*sin(p.x*1.9 + p.y*1.3 + t*.6); }',
        'void main(){ vec2 p = w.xz / e; float h = .35;',
        '  vec3 n = normalize(vec3(alt(p - vec2(h,0.)) - alt(p + vec2(h,0.)), 1.15, alt(p - vec2(0.,h)) - alt(p + vec2(0.,h))));',
        '  vec3 v = normalize(cameraPosition - w), l = normalize(vec3(-.45,.7,.5));',
        '  float d = max(dot(n,l),0.), s = pow(max(dot(n, normalize(l+v)),0.), 26.), r = pow(1. - max(dot(n,v),0.), 3.);',
        '  vec3 c = mix(vec3(.012,.045,.30), vec3(.05,.25,.82), d*d) + s*vec3(.75,.85,1.) + r*vec3(.10,.18,.34);',
        '  gl_FragColor = vec4(c, .5); }'          // alfa 0,5 = marca para la pasada final: el agua conserva siempre su color
      ].join('\n')
    });
  }

  /* ---------- 2c) SOMBRAS ----------
     Un sol propio reemplaza al de la escena (copia su color, fuerza y altura) y cubre SOMBRA_M metros alrededor del visitante.
     El mapa de sombras NO se recalcula en cada cuadro: solo si el visitante avanzo 7 m, si el sol se movio o al salir de una sala.
     Por eso solo proyecta sombra lo que esta quieto: gente, perros y vehiculos la reciben pero no la proyectan. */
  var SOMBRA_M = 95, antesDeDibujar = null;
  function sombras(sc, el, comp) {
    var T = THREE, R = sc.renderer, E = comp.escala, movil = BAJA || AFRAME.utils.device.isMobile(), lado = movil ? 2048 : 4096;
    var solOrig = document.getElementById('luz-sol').getObject3D('light'), ambOrig = document.getElementById('luz-ambiente').getObject3D('light');
    var sol = new T.DirectionalLight('#fff', 1), info = comp.sombrasInfo = { proyectan: 0, reciben: 0, recalculos: 0, lado: lado }, r = SOMBRA_M * E;
    sol.castShadow = true; sol.shadow.mapSize.set(lado, lado); sol.shadow.radius = 2.2; sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.022;
    sol.shadow.autoUpdate = false; var k = sol.shadow.camera; k.left = k.bottom = -r; k.right = k.top = r; k.near = 1; k.far = 90; k.updateProjectionMatrix();
    sc.object3D.add(sol); sc.object3D.add(sol.target); solOrig.visible = false; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;

    // Se mira cada objeto en tres momentos: lo que no se movio, proyecta.
    var vistos = new Map(), W = new T.Vector3(), forzar = 0;
    function firma(o) { var e = o.matrixWorld.elements; return [e[12], e[13], e[14], e[0], e[2]].map(function (v) { return v.toFixed(3); }).join() + (o.isInstancedMesh ? '|' + o.instanceMatrix.version : ''); }
    function revisar(ultima) {
      info.proyectan = info.reciben = 0;
      el.object3D.traverse(function (o) {
        if (!o.isMesh || W.setFromMatrixPosition(o.matrixWorld).x > 200) return; var m = [].concat(o.material)[0], f = firma(o), a = vistos.get(o); if (!a) vistos.set(o, a = { f: f, quieto: true }); if (a.f !== f) a.quieto = false; a.f = f;
        if (!ultima || !m) return; var plano = !m.depthWrite || m.transparent;
        o.receiveShadow = !!m.isMeshStandardMaterial; o.castShadow = a.quieto && !plano && (m.isMeshStandardMaterial || m.alphaTest > 0) && o.name !== 'edificios' && !o.userData.sinSombra; if (o.castShadow) info.proyectan++; if (o.receiveShadow) info.reciben++;
      });
      if (ultima) { forzar = 3; vistos.clear(); }
    }
    revisar(false); setTimeout(function () { revisar(false); }, 900); setTimeout(function () { revisar(true); }, 1900);

    var dir = new T.Vector3(), cen = new T.Vector3(1e9, 0, 0), dx = new T.Vector3(), dy = new T.Vector3(), ultY = 0, sala = false, arriba = new T.Vector3(0, 1, 0), guard = [0], colAmb = new T.Color();
    antesDeDibujar = function (c) {
      var p = comp.camara.object3D.position, enSala = p.x > 200; dir.copy(document.getElementById('luz-sol').object3D.position); dir.y = Math.max(0.42, dir.y * 0.70 - 0.14);   // sol mas bajo que el original: la sombra cruza la vereda de dia (~1,1 veces el alto) y la calle al atardecer (~3 veces)
      sol.color.copy(solOrig.color); sol.intensity = solOrig.intensity * (enSala ? 1 : 2.9); guard[0] = ambOrig.intensity; colAmb.copy(ambOrig.color); if (!enSala) { ambOrig.intensity *= 0.72; ambOrig.color.r *= 0.86; ambOrig.color.g *= 0.94; ambOrig.color.b *= 1.12; }   // sol mas fuerte y sombra algo mas fria
      if (!enSala && (forzar > 0 || sala || Math.abs(dir.y - ultY) > 0.012 || Math.hypot(p.x - cen.x, p.z - cen.z) > 7 * E)) {
        ultY = dir.y; colocar(p); if (forzar) forzar--;
      }
      sala = enSala;
    };
    function colocar(p) {
        dir.normalize(); dx.crossVectors(arriba, dir).normalize(); dy.crossVectors(dir, dx); var paso = 2 * r / lado;   // se ajusta al pixel del mapa para que el borde no tiemble al caminar
        cen.set(p.x, 0, p.z); var a = Math.round(cen.dot(dx) / paso) * paso, b = Math.round(cen.dot(dy) / paso) * paso, d = cen.dot(dir); sol.target.position.set(0, 0, 0).addScaledVector(dx, a).addScaledVector(dy, b).addScaledVector(dir, d);
        sol.position.copy(sol.target.position).addScaledVector(dir, 45); sol.shadow.needsUpdate = true; info.recalculos++;
    }
    antesDeDibujar.preparar = function () { dir.copy(document.getElementById('luz-sol').object3D.position); colocar({ x: CECOF[0] * E, z: CECOF[1] * E }); };
    antesDeDibujar.despues = function () { ambOrig.intensity = guard[0]; ambOrig.color.copy(colAmb); };
  }

  /* ---------- 2e) SUELO ----------
     Mezcla de texturas (splatting). Primero se pinta un mapa del barrio visto desde arriba: rojo = distancia al borde de la calzada (de 3 m adentro a 12 m
     afuera), verde = cercania a una casa (hasta 6 m), azul = cercania al humedal (hasta 30 m). Con ese mapa y ruido, cada punto del suelo decide si es pasto,
     barro o ripio. No mueve ni tapa calles ni veredas: solo les ensucia los bordes. */
  function suelo(el, comp) {
    var T = THREE, E = comp.escala, X0 = -430, Z0 = -290, LADO = 1060, N = 2048, k = N / LADO, cv = document.createElement('canvas'); cv.width = cv.height = N; var g = cv.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
    var capa = document.createElement('canvas'); capa.width = capa.height = N; var c = capa.getContext('2d'); c.lineCap = c.lineJoin = 'round';
    function px(x, z) { return [(x / E - X0) * k, (z / E - Z0) * k]; }
    function volcar() { g.drawImage(capa, 0, 0); c.clearRect(0, 0, N, N); }
    var tramos = [];
    ['calles', 'pasajes'].forEach(function (n) { var o = el.getObject3D(n); if (!o) return; var p = o.geometry.attributes.position, ix = o.geometry.index.array;
      for (var i = 0; i < ix.length; i += 6) { var a = ix[i], b = a + 2, f = function (v) { return px((p.getX(v) + p.getX(v + 1)) / 2, (p.getZ(v) + p.getZ(v + 1)) / 2); }; tramos.push({ a: f(a), b: f(b), w: Math.min(Math.hypot(p.getX(a) - p.getX(a + 1), p.getZ(a) - p.getZ(a + 1)), Math.hypot(p.getX(b) - p.getX(b + 1), p.getZ(b) - p.getZ(b + 1))) / E }); } });
    for (var d = 12; d >= -3; d -= 0.375) { c.strokeStyle = 'rgb(' + Math.round((12 - d) / 15 * 255) + ',0,0)'; tramos.forEach(function (t) { var w = (t.w + 2 * d) * k; if (w < 0.5) return; c.lineWidth = w; c.beginPath(); c.moveTo(t.a[0], t.a[1]); c.lineTo(t.b[0], t.b[1]); c.stroke(); }); }
    volcar();
    function forma(pts) { c.beginPath(); pts.forEach(function (q, i) { var v = px(q[0], q[1]); if (i) c.lineTo(v[0], v[1]); else c.moveTo(v[0], v[1]); }); c.closePath(); }
    for (var d2 = 6; d2 > 0; d2 -= 0.5) { c.strokeStyle = c.fillStyle = 'rgb(0,' + Math.round((1 - d2 / 6) * 255) + ',0)'; c.lineWidth = d2 * 2 * k; comp.casasInfo.forEach(function (h) { if (h.pol) { forma(h.pol.pts); c.stroke(); c.fill(); } }); }
    volcar();
    var hb = el.getObject3D('humedal-barro'); if (hb) { hb.geometry.computeBoundingBox(); var b = hb.geometry.boundingBox, ce = px((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2), rx = (b.max.x - b.min.x) / 2 / E, rz = (b.max.z - b.min.z) / 2 / E; for (var d3 = 30; d3 >= 0; d3 -= 2) { c.fillStyle = 'rgb(0,0,' + Math.round((1 - d3 / 30) * 255) + ')'; c.beginPath(); c.ellipse(ce[0], ce[1], (rx + d3) * k, (rz + d3) * k, 0, 0, 6.3); c.fill(); } volcar(); }
    var tex = new T.CanvasTexture(cv); tex.flipY = false; tex.minFilter = T.LinearFilter; tex.generateMipmaps = false; comp.sueloInfo = { tramos: tramos.length, lienzo: N };
    if (!BAJA) try { matas(el, comp, cv, X0, Z0, k); } catch (e) { console.warn('estilo a mano, matas:', e); }
    var COMUN = [
      'uniform sampler2D tMez; uniform float sE; varying vec3 sW;',
      'float sh(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }',
      'uniform sampler2D tRu; float sv(vec2 p){ vec2 i = floor(p), f = fract(p); return texture2D(tRu, (i + f*f*(3.-2.*f) + .5)/1024.).r; }',
      'float sf(vec2 p){ return sv(p)*.5 + sv(p*2.03+7.1)*.3 + sv(p*4.1+3.7)*.2; }',
      'vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }',
      // ripio: piedras sueltas de ~12 cm, cada una con su gris; x = altura, y = tono
      'vec2 piedras(vec2 p){ vec2 i = floor(p), f = fract(p); float m = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x,y), o = vec2(sh(i+g), sh(i+g+17.)), r = g + o - f; float a = sh(i+g+5.)*3.14, tam = .55 + sh(i+g+9.)*.75; r = mat2(cos(a),sin(a),-sin(a),cos(a))*r; float d = max(abs(r.x), max(abs(r.y)*1.35, abs(r.x+r.y)*.78))/tam; if (d < m) { m = d; id = sh(i+g+41.); } } return vec2(smoothstep(.60,.30,m), id); }',
      'vec3 mezcla(vec2 m, float pasto, float barro, float ripio, float det){',
      '  float n = sf(m*.8), fino = mix(.5, sv(m*9.), det), hoja = mix(.5, sv(vec2(m.x*13. + m.y*3., m.y*4.5)), det); vec2 pi = vec2(.5); if (det > .01 && ripio > .02) pi = mix(pi, piedras(m*10. + (sv(m*3.)-.5)*.8), det);',
      '  vec3 cP = mix(vec3(.33,.45,.20), vec3(.60,.63,.31), sf(m*.23+3.)*.75 + (hoja-.5)*.55); cP = mix(cP, vec3(.66,.61,.38), smoothstep(.60,.78, sf(m*.11+21.))*.6);',
      '  vec3 cB = mix(vec3(.40,.33,.27), vec3(.66,.57,.46), clamp(n*1.5-.25 + (fino-.5)*.4, 0., 1.)); cB *= 1. - .18*smoothstep(.55,.72, sv(m*2.6+8.));',
      '  vec3 cR = mix(vec3(.45,.41,.36), mix(vec3(.50,.47,.43), vec3(.69,.66,.61), pi.y), pi.x) * (.88 + .24*n);',
      '  float a = pasto + hoja*.38, b2 = barro + (1.-fino)*.22, c2 = ripio + pi.x*.34, t = max(a, max(b2, c2)) - .16; vec3 w = max(vec3(a,b2,c2) - t, 0.);',      // gana el mas alto: el borde queda en matas y piedras, no en degradado
      '  return lin((cP*w.x + cB*w.y + cR*w.z) / (w.x+w.y+w.z)); }'
    ].join('\n');
    var LEER = ['{ vec2 m = sW.xz/sE; vec4 z = texture2D(tMez, (m - vec2(' + X0 + '.,' + Z0 + '.))/' + LADO + '.); float d = 12. - z.r*15., casa = z.g, hum = z.b, det = 1. - smoothstep(.012,.075, length(fwidth(m)));',
      'float g1 = sf(m*.14), g2 = sf(m*.55+13.), pat = sf(m*.19+40.);'].join('\n');
    // Cada capa del suelo usa la mezcla a su manera.
    var CAPAS = {
      territorio: 'float ba = smoothstep(4.6,1.2, d + (g1-.5)*7. + (g2-.5)*2.6)*.95 + hum*.35*g1; float ri = casa*(.35 + pat*1.15) - .12; diffuseColor.rgb = mezcla(m, .62 - ba*.35 - casa*.12, ba, ri, det); }',
      'veredas': 'float su = smoothstep(.95,1.55, d + (g2-.5)*1.5) + smoothstep(.60,.74,g1)*.8; vec3 v = diffuseColor.rgb*(.80 + .30*sf(m*1.7)); v *= 1. - .22*smoothstep(.45,.2, sf(m*.6+5.)); diffuseColor.rgb = v; if (su > .01) diffuseColor.rgb = mix(v, mezcla(m, .50 + (g1-.5)*.6, .52, .18 + (pat-.5)*.5, det), clamp(su,0.,1.)*.92); }',
      'pasajes': 'float hu = smoothstep(.55,.12, abs(d + 1.25 + (g2-.5)*.5)), ce = smoothstep(-1.7,-2.3,d); vec3 v = mezcla(m, .12 + ce*.42 + smoothstep(-.5,.2,d)*.35 + (g1-.5)*.5, .36 + hu*.45 + (g2-.5)*.4, .50 + (pat-.5)*.7 - hu*.30, det); diffuseColor.rgb = v*(1. - hu*.14); }',
      calles: 'float su = smoothstep(-1.35,-.05, d + (g2-.5)*1.7 + (g1-.5)*.9); vec3 v = diffuseColor.rgb*(.98 + .30*sf(m*.45)) * (1. - .14*smoothstep(.55,.75, sf(m*.9+31.))); diffuseColor.rgb = v; if (su > .01) diffuseColor.rgb = mix(v, mezcla(m, .10 + smoothstep(-.5,.1,d)*.45*g1, .62, .22 + (pat-.5)*.8, det), su*.72); }',
      suelo: 'diffuseColor.rgb = mezcla(m, .62, hum*.4*g1 + (g1-.62)*.9, 0., det); }'
    };
    [['territorio', 'territorio'], ['territorio-ext', 'territorio'], ['veredas', 'veredas'], ['veredas-pasajes', 'veredas'], ['pasajes', 'pasajes'], ['calles', 'calles'], ['suelo', 'suelo']].forEach(function (par) {
      var o = el.getObject3D(par[0]); if (!o) return; var m = o.material;
      m.onBeforeCompile = function (sh) {
        sh.uniforms.tRu = uRuido; sh.uniforms.tMez = { value: tex }; sh.uniforms.sE = { value: E };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 sW;').replace('#include <project_vertex>', '#include <project_vertex>\n sW = (modelMatrix*vec4(transformed,1.)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + COMUN).replace('#include <map_fragment>', '#include <map_fragment>\n' + LEER + CAPAS[par[1]]);
      };
      m.customProgramCacheKey = function () { return 'suelo-' + par[1]; }; m.needsUpdate = true;
    });
  }

  function matas(el, comp, cv, X0, Z0, k) {   // matas de pasto alto donde termina la vereda y contra los cercos; se agrupan en manchones
    var T = THREE, E = comp.escala, r = azar(9091), N = cv.width, dat = cv.getContext('2d').getImageData(0, 0, N, N).data, celdas = {}, max = AFRAME.utils.device.isMobile() ? 2500 : 9000, n = 0;
    var c = document.createElement('canvas'); c.width = 128; c.height = 64; var g = c.getContext('2d'); g.lineCap = 'round';
    for (var i = 0; i < 44; i++) { var x = 10 + r() * 108, h = 26 + r() * 34, in_ = (r() - 0.5) * 34, v = Math.floor(165 + r() * 90); g.strokeStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.lineWidth = 2 + r() * 2.2; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + in_ * 0.2, 64 - h * 0.6, x + in_, 64 - h); g.stroke(); }
    var tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
    var geo = new T.BufferGeometry(), p = [], u = [], nn = []; [0, 1.05, 2.1].forEach(function (a) { var X = Math.cos(a) * 0.42 * E, Z = Math.sin(a) * 0.42 * E, H = 0.42 * E; [[-X, 0, -Z, 0, 0], [X, 0, Z, 1, 0], [X, H, Z, 1, 1], [-X, 0, -Z, 0, 0], [X, H, Z, 1, 1], [-X, H, -Z, 0, 1]].forEach(function (q) { p.push(q[0], q[1], q[2]); u.push(q[3], q[4]); nn.push(0, 1, 0); }); });
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); geo.setAttribute('normal', new T.Float32BufferAttribute(nn, 3));
    var m = new T.MeshStandardMaterial({ map: tx, alphaTest: 0.4, side: T.DoubleSide, roughness: 1, depthWrite: false });   // sin profundidad: asi la pasada final no les dibuja contorno
    m.onBeforeCompile = function (sh) { sh.uniforms.tV = uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float tV;').replace('#include <begin_vertex>', '#include <begin_vertex>\n float fV = instanceMatrix[3].x*3.1 + instanceMatrix[3].z*2.3; transformed.x += uv.y*(sin(tV*1.6+fV) + .5*sin(tV*3.7+fV*2.))*' + (0.035 * E).toFixed(5) + ';'); sh.fragmentShader = sh.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'); };
    var LL = N / k, COL = ['#8DAE4C', '#A3B95A', '#7BA04A', '#C2BB6A', '#D6C47E'], M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), P = new T.Vector3(), Y = new T.Vector3(0, 1, 0), C = new T.Color();
    for (var t = 0; t < 60000 && n < max; t++) {   // centro del manchon
      var cx = X0 + r() * LL, cz = Z0 + r() * LL, w = 2 + Math.floor(r() * 7), tono = r();
      for (var j = 0; j < w; j++) {
        var x2 = cx + (r() - 0.5) * 2.4, z2 = cz + (r() - 0.5) * 2.4, px = Math.floor((x2 - X0) * k), pz = Math.floor((z2 - Z0) * k); if (px < 0 || pz < 0 || px >= N || pz >= N) continue;
        var o = (pz * N + px) * 4, d = 12 - dat[o] / 255 * 15, casa = dat[o + 1] / 255; if (d < 1.15 || d > 5.5 || casa > 0.93 || r() < (d - 1.15) / 5) continue;
        var s = 0.55 + r() * 0.8; Q.setFromAxisAngle(Y, r() * 6.28); M.compose(P.set(x2 * E, 0, z2 * E), Q, S.set(s, s * (0.7 + r() * 0.7), s)); var id = Math.floor(x2 / 110) + ',' + Math.floor(z2 / 110); (celdas[id] = celdas[id] || []).push({ m: M.clone(), c: COL[Math.min(4, Math.floor((tono * 0.7 + r() * 0.3) * 5))] }); n++;
      }
    }
    Object.keys(celdas).forEach(function (id, i) { var l = celdas[id], im = new T.InstancedMesh(geo, m, l.length); l.forEach(function (a, q2) { im.setMatrixAt(q2, a.m); im.setColorAt(q2, C.set(a.c)); }); im.computeBoundingSphere(); im.userData.sinSombra = true; im.renderOrder = 4; el.setObject3D('pasto-matas-' + i, im); if (comp.celdasNiebla) comp.celdasNiebla.push(im); });
    comp.sueloInfo.matas = n; comp.sueloInfo.celdas = Object.keys(celdas).length;
  }

  /* ---------- 2f) LUCES ----------
     Cada casa tiene un turno: se enciende cuando el atardecer (los relatos entregados) llega a ese punto. Primero las que tienen humo; una de cada cuatro queda a oscuras.
     Dentro de la ventana se simula una pieza (interior mapping): un rayo choca con piso, muros o cielo raso dentro de una caja imaginaria. No hay geometria ni gente adentro. */
  var LUZ_CECOSF = [-1.0, 2.35, 22.5], DIR_CECOSF = [0.8704, 0.4924], uTarde = { value: 0 }, uNiebla = { value: new THREE.Vector2(1e5, 2e5) }, turnos = [];
  function ventanas(el, comp) {
    var T = THREE, E = comp.escala, L = comp.ventanasInfo && comp.ventanasInfo.lista; if (!L || !L.length) return;
    var r = azar(3131), humea = {}, turno = {}, sc = document.querySelector('a-scene'), p = [], qq = [], ej = [], dd = [], ix = [], n = 0;
    (comp.cosasInfo && comp.cosasInfo.humo || []).forEach(function (h) { var c = comp.casasInfo.find(function (o) { return Math.hypot(o.cx - h[0], o.cz - h[2]) < 0.02; }); if (c) humea[c.k] = 1; });
    L.forEach(function (w) {
      if (turno[w.k] === undefined) { var a = r(); turno[w.k] = humea[w.k] ? 0.06 + a * 0.55 : (r() < 0.32 ? 9 : 0.18 + a * 0.76); }
      var sem = r(); if (turno[w.k] > 1 || r() < 0.18) return;
      var a = w.a, hw = a[6] / 2, off = 0.085 * E, v = p.length / 3;
      [[-1, a[7]], [1, a[7]], [1, a[8]], [-1, a[8]]].forEach(function (c) { p.push(a[0] + a[2] * hw * c[0] + a[4] * off, c[1], a[1] + a[3] * hw * c[0] + a[5] * off); qq.push(hw * c[0] / E, c[1] / E); ej.push(a[2], a[3], a[4], a[5]); dd.push(sem, turno[w.k], hw / E, a[8] / E); });
      ix.push(v, v + 1, v + 2, v, v + 2, v + 3); turnos.push([a[0] + a[4] * 0.25 * E, (a[7] + a[8]) / 2, a[1] + a[5] * 0.25 * E, turno[w.k], sem]); n++;
    });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('q', new T.Float32BufferAttribute(qq, 2)); g.setAttribute('ej', new T.Float32BufferAttribute(ej, 4)); g.setAttribute('dd', new T.Float32BufferAttribute(dd, 4)); g.setIndex(ix);
    var m = new T.ShaderMaterial({
      side: T.DoubleSide, uniforms: { tarde: uTarde, t: uT, e: { value: E }, nie: uNiebla, nc: { value: sc.object3D.fog ? sc.object3D.fog.color : new T.Color('#CFE3F2') } },
      vertexShader: 'attribute vec2 q; attribute vec4 ej, dd; varying vec2 vq; varying vec4 vj, vd; varying vec3 w; varying float on; uniform float tarde; void main(){ vq = q; vj = ej; vd = dd; on = smoothstep(dd.y-.015, dd.y+.03, tarde); vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = on < .01 ? vec4(2.,2.,2.,1.) : projectionMatrix*viewMatrix*p; }',
      fragmentShader: [
        'varying vec2 vq; varying vec4 vj, vd; varying vec3 w; varying float on; uniform float t, e; uniform vec2 nie; uniform vec3 nc;',
        'float h(float x){ return fract(sin(x*127.1)*43758.5453); }',
        'void main(){ float s = vd.x; vec3 V = normalize(w - cameraPosition); vec3 d = vec3(dot(V.xz, vj.xy), V.y, max(-dot(V.xz, vj.zw), .04)); vec3 o = vec3(vq.x + (h(s+2.)-.5)*.9, vq.y, 0.);',
        '  float tx = ((d.x > 0. ? 1.6 : -1.6) - o.x)/(abs(d.x) < 1e-3 ? 1e-3 : d.x), ty = ((d.y > 0. ? 2.35 : 0.) - o.y)/(abs(d.y) < 1e-3 ? 1e-3 : d.y), tz = 2.7/d.z, tt = min(tx, min(ty, tz)); vec3 k = o + d*tt;',
        '  vec3 muro = s < .25 ? vec3(.80,.62,.38) : s < .5 ? vec3(.52,.66,.60) : s < .75 ? vec3(.82,.55,.50) : vec3(.78,.74,.62), c = muro;',
        '  if (tt == ty) c = d.y > 0. ? vec3(.80,.74,.62) : vec3(.34,.20,.11); else if (tt == tz) {',                                                                 // al fondo: un cuadro y un mueble
        '    float cx = (h(s+5.)-.5)*1.6; if (abs(k.x-cx) < .28 && abs(k.y-1.62) < .20) c = abs(k.x-cx) < .24 && abs(k.y-1.62) < .16 ? vec3(.30,.42,.55) : vec3(.22,.13,.07); float mx = (h(s+7.)-.5)*1.8; if (abs(k.x-mx) < .55 && k.y < 1.05) c = vec3(.30,.17,.09)*(abs(fract(k.y*2.6)-.5) < .05 ? .6 : 1.); }',
        '  vec3 am = vec3(0., 2.0, 1.3) - k; float f = 1./(1. + .42*dot(am,am)); vec3 luz = s > .93 ? vec3(.35,.60,1.)*(.55 + .25*sin(t*5.3+s*40.)*sin(t*2.1) ) : vec3(1.,.70,.36); c *= luz*f*2.9;',
        '  float ab = h(s+11.) < .34 ? 0. : .45 + .5*h(s+13.), en = abs(vq.x)/vd.z; if (en > ab) c = mix(vec3(.90,.62,.34), muro, .35)*luz*(.80 + .10*sin(vq.x*42. + s*9.));',      // cortina: cerrada en una de cada tres
        '  float ma = max(smoothstep(.93,.95,en), max(smoothstep(.035,.02,abs(vq.x)), max(smoothstep(vd.w-.05,vd.w-.03,vq.y), smoothstep(.96,.94,vq.y)))); c = mix(c, vec3(.16,.12,.10), ma*.85);',
        '  c = mix(c, nc, smoothstep(nie.x, nie.y*1.6, distance(w, cameraPosition))*.8); gl_FragColor = vec4(c*on, .8); }'
      ].join('\n')
    });
    var me = new T.Mesh(g, m); me.frustumCulled = false; el.setObject3D('ventanas-encendidas', me); comp.lucesInfo = { lista: L.filter(function (w) { return turno[w.k] < 1; }).map(function (w) { return w.a; }), ventanas: n, casas: Object.keys(turno).filter(function (k) { return turno[k] < 1; }).length };
  }
  // Resplandores: se suman a la imagen ya dibujada. Uno pequeño por ventana, y en la puerta del CECOSF un foco, su cono de luz y un halo grande que asoma sobre los techos.
  function resplandor(comp, U) {
    if (q.get('luces') === 'no') return null; var T = THREE, E = comp.escala, es = new T.Scene(), c = [], d = [];
    turnos.forEach(function (v) { c.push(v[0], v[1], v[2]); d.push(1.5, v[3], v[4] > 0.93 ? 1 : 0, 0.34); });
    var lx = LUZ_CECOSF[0] * E, ly = LUZ_CECOSF[1] * E, lz = LUZ_CECOSF[2] * E; [[0.5, 0.80], [2.8, 0.24], [13, 0.30]].forEach(function (h, i) { c.push(lx, ly + (i === 2 ? 1.6 * E : 0), lz); d.push(h[0], -1, 0, h[1]); });
    var pl = new T.PlaneGeometry(2, 2), g = new T.InstancedBufferGeometry(); g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('c', new T.InstancedBufferAttribute(new Float32Array(c), 3)); g.setAttribute('d', new T.InstancedBufferAttribute(new Float32Array(d), 4)); g.instanceCount = c.length / 3;
    var un = { tDep: U.tDep, res: U.res, nf: U.nf, e: U.e, tarde: uTarde }, base = { transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending, uniforms: un };
    var PROF = 'uniform sampler2D tDep; uniform vec2 res, nf; uniform float e, tarde; float fondo(){ float D = texture2D(tDep, gl_FragCoord.xy/res).x; return D < .999999 ? nf.x*nf.y/(nf.y - D*(nf.y-nf.x)) : 1e5; }\n';
    var m = new T.ShaderMaterial(Object.assign({}, base, {
      vertexShader: 'attribute vec3 c; attribute vec4 d; uniform float e, tarde; varying vec2 q; varying float a, pr, tv, ra; void main(){ q = position.xy; tv = d.z; ra = d.x; vec4 v = viewMatrix*vec4(c,1.); pr = -v.z; bool puerta = d.y < 0.; a = d.w*(puerta ? mix(.10, 1., smoothstep(.0,.75,tarde)) : smoothstep(d.y-.015, d.y+.03, tarde)*(1.-smoothstep(16.,30.,pr))); v.xy += q*d.x*e; gl_Position = a < .004 || pr < .02 ? vec4(2.,2.,2.,1.) : projectionMatrix*v; }',
      fragmentShader: PROF + 'varying vec2 q; varying float a, pr, tv, ra; void main(){ float r = length(q); if (r > 1.) discard; float f = pow(1.-r, 2.2), k = smoothstep(-ra*.55*e, ra*.35*e, fondo() - pr); vec3 c = mix(vec3(1.,.66,.30), vec3(.40,.62,1.), tv); gl_FragColor = vec4(c*f*k*a, 1.); }'
    }));
    var me = new T.Mesh(g, m); me.frustumCulled = false; es.add(me);
    var gc = new T.CylinderGeometry(0.12 * E, 1.9 * E, LUZ_CECOSF[1] * E, 28, 1, true), mc = new T.ShaderMaterial(Object.assign({}, base, {
      side: T.DoubleSide, vertexShader: 'varying vec3 n, v; varying float y, pr; void main(){ y = uv.y; vec4 p = modelViewMatrix*vec4(position,1.); v = p.xyz; pr = -p.z; n = normalMatrix*normal; gl_Position = projectionMatrix*p; }',
      fragmentShader: PROF + 'varying vec3 n, v; varying float y, pr; void main(){ float c = pow(abs(dot(normalize(n), normalize(v))), 1.6), k = smoothstep(0., .5*e, fondo() - pr); gl_FragColor = vec4(vec3(1.,.70,.36)*c*k*(.04 + .30*y*y)*mix(.06,1.,smoothstep(0.,.75,tarde)), 1.); }' }));
    var co = new T.Mesh(gc, mc); co.position.set(lx, ly / 2, lz); co.frustumCulled = false; es.add(co); return es;
  }

  /* ---------- 2d) HUMO ----------
     Cada chimenea suelta bocanadas que suben, se abren y se van con el viento. Se dibuja DESPUES de la pasada final, para que en la zona con color
     sea humo y en la zona dibujada sean rulos de lapiz. Todo el movimiento lo calcula la tarjeta grafica. */
  function humo(comp, U) {
    var L = comp.cosasInfo && comp.cosasInfo.humo; if (!L || !L.length || q.get('humo') === 'no') return null;
    var T = THREE, POR = BAJA || AFRAME.utils.device.isMobile() ? 10 : 16, r = azar(4242), n = L.length * POR, base = new Float32Array(n * 3), dat = new Float32Array(n * 4);
    L.forEach(function (p, i) { var fuerza = 0.65 + r() * 0.6, ini = r(); for (var j = 0; j < POR; j++) { var k = i * POR + j; base.set(p, k * 3); dat.set([(j + r() * 0.6) / POR + ini, r(), fuerza, 9 + r() * 0.01 + (i % 5) * 0.7], k * 4); } });
    var g = new T.InstancedBufferGeometry(), pl = new T.PlaneGeometry(2, 2); g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('base', new T.InstancedBufferAttribute(base, 3)); g.setAttribute('dat', new T.InstancedBufferAttribute(dat, 4)); g.instanceCount = n;
    var m = new T.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { tRu: uRuido, tDep: U.tDep, res: U.res, nf: U.nf, nie: U.nie, foco: U.foco, pulso: U.pulso, radio: U.radio, avance: U.avance, tarde: U.tarde, hierve: U.hierve, e: U.e, t: uT },
      vertexShader: [
        'attribute vec3 base; attribute vec4 dat; uniform float t, e, radio, avance; uniform vec2 foco, nie; uniform vec4 pulso; varying vec2 q; varying float a, zona, prof, sem, vida;',
        'void main(){ float p = fract(t/dat.w + dat.x); vida = p; sem = dat.y; q = position.xy;',
        '  vec3 c = base; c.y += e*dat.z*(7.4*(1.-exp(-1.9*p))); float v = pow(p,1.35)*(7.5 + 1.6*sin(t*.23 + base.x*.6)); c.xz += e*v*vec2(.86,-.42);',
        '  c.x += e*sin(p*7. + dat.y*6.3 + t*.4)*.34*p; c.z += e*cos(p*6. + dat.y*9.1)*.34*p;',
        '  float gi = dat.y*6.28 + p*1.1; vec2 k = mat2(cos(gi),sin(gi),-sin(gi),cos(gi))*position.xy; vec4 mv = viewMatrix*vec4(c,1.); float d = -mv.z; prof = d;',
        '  mv.xy += k*e*dat.z*mix(.22,2.0,pow(p,.8)); gl_Position = projectionMatrix*mv;',
        '  a = smoothstep(0.,.02,p)*pow(1.-p,1.15)*(1.-smoothstep(nie.x*.7, mix(nie.x,nie.y,.35), d)); if (a < .004 || d < .02) gl_Position = vec4(2.,2.,2.,1.);',
        '  float df = distance(base.xz/e, foco); zona = max(smoothstep(4.,-4.,df-radio), smoothstep(.93,1.,avance)); zona = max(zona, smoothstep(4.,-4.,distance(base.xz/e,pulso.xy)-pulso.z)*pulso.w); }'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D tDep; uniform vec2 res, nf; uniform float t, e, tarde, hierve; varying vec2 q; varying float a, zona, prof, sem, vida;',
        'float h2(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }',
        'uniform sampler2D tRu; float vn(vec2 p){ vec2 i = floor(p), f = fract(p); return texture2D(tRu, (i + f*f*(3.-2.*f) + .5)/1024.).r; }',
        'void main(){ float d = length(q); if (d > 1.) discard; float n = vn(q*1.7 + sem*37.)*.62 + vn(q*3.9 + sem*71. - t*.12)*.38;',
        '  float D = texture2D(tDep, gl_FragCoord.xy/res).x, z = D < .999999 ? nf.x*nf.y/(nf.y - D*(nf.y-nf.x)) : 1e5; float tapa = smoothstep(0., .5*e, z - prof); if (tapa <= 0.) discard;',
        '  float cuerpo = smoothstep(1.,.15, d + (n-.5)*1.1);',
        '  vec3 hc = mix(mix(vec3(.58,.62,.70), vec3(.93,.95,.98), n), mix(vec3(.42,.34,.46), vec3(1.,.84,.70), n), tarde); float ha = min(.62, cuerpo*a*.72);',
        '  float an = atan(q.y,q.x)/6.2832, es = fract(d*1.9 - an + (n-.5)*.35 + sem + hierve*.013), li = smoothstep(.20,.07,abs(es-.5))*smoothstep(1.,.86,d)*smoothstep(.30,.48, vn(vec2(an*9., d*4.) + sem*50.));',   // rulo de lapiz: una espiral con cortes
        '  float la = li*min(.75, a*1.7)*step(.35, fract(sem*7.3)); vec3 lc = vec3(.20,.24,.50);',
        '  gl_FragColor = vec4(mix(lc, hc, zona), mix(la, ha, zona)*tapa); }'
      ].join('\n')
    });
    var me = new T.Mesh(g, m), es = new T.Scene(); me.frustumCulled = false; es.add(me); comp.humoInfo = { chimeneas: L.length, nuevas: comp.cosasInfo.chimeneasNuevas, bocanadas: n }; return es;
  }

  /* ---------- 3) DIBUJO ---------- */
  function dibujo(sc, comp) {
    var T = THREE, R = sc.renderer, E = comp.escala, orig = R.render, rt = null, tam = new T.Vector2();
    var U = {
      tRu: uRuido, tCol: { value: null }, tDep: { value: null }, res: { value: new T.Vector2() }, nf: { value: new T.Vector2() }, cam: { value: new T.Vector3() },
      r0: { value: new T.Vector3() }, rx: { value: new T.Vector3() }, ry: { value: new T.Vector3() }, ang: { value: 0.001 }, e: { value: E },
      nie: { value: new T.Vector2() }, hierve: { value: 0 }, temblor: { value: TEMBLOR }, dentro: { value: 0 }, radio: { value: 0 }, avance: { value: 0 }, foco: { value: new T.Vector2(CECOF[0], CECOF[1]) }, uv0: uT, tarde: uTarde, luzP: { value: new T.Vector3().fromArray(LUZ_CECOSF) }, luzU: { value: new T.Vector2().fromArray(DIR_CECOSF) }, luzI: { value: 0 }, vp: { value: new T.Matrix4() }, hor: { value: new T.Color('#CFE3F2') }, pulso: { value: new T.Vector4(0, 0, 0, 0) }
    };
    var mat = new T.ShaderMaterial({
      uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, defines: BAJA ? {} : { SOMBRA: 1 },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: [
        'varying vec2 u; uniform sampler2D tCol, tDep; uniform vec2 res, nf, nie, foco; uniform vec3 cam, r0, rx, ry; uniform vec4 pulso; uniform float ang, e, uv0, temblor, hierve, dentro, radio, avance;',
        'float h2(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }',
        'uniform sampler2D tRu; float vn(vec2 p){ vec2 i = floor(p), f = fract(p); return texture2D(tRu, (i + f*f*(3.-2.*f) + .5)/1024.).r; }',
        'float fbm(vec2 p){ return vn(p)*.5 + vn(p*2.03+7.1)*.3 + vn(p*4.1+3.7)*.2; }',
        'vec3 rayo(vec2 a){ return r0 + rx*(a.x*2.-1.) + ry*(a.y*2.-1.); }',
        // 1/profundidad: es lineal en la pantalla para cualquier plano, asi que su segunda derivada solo aparece en aristas y siluetas.
        // El suelo no escribe profundidad: se calcula cortando el rayo con el plano y = 0.
        'float iz(vec2 a){ a = (floor(a*res)+.5)/res; float d = texture2D(tDep, a).x; if (d < .999999) return (nf.y - d*(nf.y-nf.x)) / (nf.x*nf.y); float y = rayo(a).y; return y < 0. ? -y/max(cam.y,.01) : 0.; }',
        'float borde(vec2 a, float g){ a = (floor(a*res)+.5)/res; g = max(1., floor(g+.5)); vec2 p = g/res; float c = iz(a); float s = abs(iz(a+vec2(p.x,0.))+iz(a-vec2(p.x,0.))-2.*c) + abs(iz(a+vec2(0.,p.y))+iz(a-vec2(0.,p.y))-2.*c); return smoothstep(.55, 1.5, s / (max(c,.004)*g*ang)); }',
        // trazo de lapiz: rayas cortadas; k = cuanto cubre (0 a 1)
        'float raya(vec2 p, float k){ float j = p.y + (vn(vec2(p.x*.22, p.y*.9))-.5)*.7; float b = abs(fract(j)-.5)*2.; float corte = vn(vec2(p.x*.35 + floor(j)*17.3, floor(j)*3.1)); float grano = vn(p*vec2(3.1,5.3)); return smoothstep(1.-k-.26, 1.-k+.24, b*.46 + corte*.30 + grano*.24); }',
        // el mismo trazo a la escala justa para que mida lo mismo de cerca y de lejos, pegado al mundo
        'float trazo(vec2 p, float pie, float dens, float k){ float s = log2(max(pie*dens, 1e-4)); float a = floor(s), f = s-a; return mix(raya(p/exp2(a), k), raya(p/exp2(a+1.), k), smoothstep(.25,.75,f)); }',
        'float calco(vec2 p, float pie, float k){ float s = log2(max(pie*3.2, 1e-4)); float a = floor(s), f = s-a; float g = mix(fbm(p/exp2(a)), fbm(p/exp2(a+1.)), smoothstep(.25,.75,f)); return smoothstep(.72-k*.62, .84-k*.42, g); }',
        'uniform mat4 vp; uniform vec3 hor, luzP; uniform vec2 luzU; uniform float tarde, luzI;',
        'vec4 reflejo(vec3 p, vec3 d){ float t = .12*e/.2; vec4 no = vec4(mix(hor, mix(vec3(.36,.60,.86), vec3(.50,.38,.58), tarde), smoothstep(.02,.5,d.y)), 0.); for (int i = 0; i < 18; i++) { vec4 c = vp*vec4(p + d*t, 1.); if (c.w <= 0.) break; vec2 a = c.xy/c.w*.5+.5; if (a.x<0.||a.x>1.||a.y>1.||a.y<0.) break; float z = iz(a), dz = c.w - 1./max(z,1e-5); if (texture2D(tDep,a).x < .999999 && dz > 0. && dz < t*.55 + .25) return vec4(pow(clamp(texture2D(tCol,a).rgb,0.,1.), vec3(1./2.2)), 1.); t *= 1.3; } return no; }',
        'float ola(vec2 p){ float a = sin(p.x*.55 + sin(p.y*.32 + uv0*.35)*1.7 + uv0*.28); float b = sin(p.y*.8 - p.x*.35 + sin(p.x*.5 - uv0*.22)*1.4); return a*.6 + b*.4; }',
        'void main(){',
        '  vec3 ra = rayo(u), dir = normalize(ra); vec2 du = dir.xz*38. + dir.y*23.;',
        '  vec2 tiembla = ((vec2(vn(du), vn(du.yx + 31.)) - .5) * 1.7 + (vec2(vn(du + 7.3 + hierve*5.3), vn(du.yx + 58. + hierve*3.7)) - .5) * .55*temblor) * (dentro > .5 ? .45 : 1.) / res * (res.y/800.);',
        '  vec4 T = texture2D(tCol, u + tiembla*.6); vec3 c = pow(clamp(T.rgb,0.,1.), vec3(1./2.2));',
        '  float marca = step(.42,T.a)*step(T.a,.58), calle = step(.58,T.a)*step(T.a,.72), vivo = step(.72,T.a)*step(T.a,.9);',
        '  float z = iz(u), dep = texture2D(tDep,u).x; bool cielo = z <= 0.0004; float dist = cielo ? 1e4 : 1./z; vec3 pos = cam + ra*dist, m = pos/e;',
        '  float gro = max(1., res.y/800.);',
        '  float pap = vn(gl_FragCoord.xy*.55/gro)*.5 + vn(gl_FragCoord.xy*.17/gro)*.5; vec3 papel = vec3(.968,.955,.925) - (pap-.5)*.045;',
        '  float lum = dot(c, vec3(.3,.59,.11)); vec3 tinta = vec3(.13,.20,.62), grafito = vec3(.27,.28,.33);',
        '  float niebla = cielo ? 1. : smoothstep(nie.x, nie.y, dist);',
        '  vec3 dib = papel, pin = c; float zona, fijo = max(max(dentro, marca), vivo*.86*(1.-niebla));',
        '  if (cielo) {',
        '    vec2 cp = dir.xz/(max(dir.y,0.)+.45)*30.; cp = vec2(cp.x+cp.y, cp.y-cp.x)*.7; float mancha = smoothstep(.42,.70, fbm(cp*.075)); float t = raya(cp*vec2(.55,1.9), .22 + .42*mancha) * (.25+.75*mancha);',
        '    dib = mix(papel, mix(papel, vec3(.62,.74,.90), .75), t*.9*smoothstep(.0,.30,dir.y)); dib = mix(dib, tinta*.8, smoothstep(.62,.38,lum)*.8);',
        '    pin = mix(c, c*c, .12) + (pap-.5)*.05 - (raya(cp*vec2(.5,1.7),.5)-.5)*.02;',
        '    zona = clamp(avance*1.15, 0., 1.); zona = smoothstep(0.,1., zona*1.6 - (1.-dir.y)*.3 - (fbm(cp*.35)-.5)*.6);',
        '  } else {',
        '    vec2 p = 1./res; vec3 pd = cam + (ra + rx*2.*p.x)/max(iz(u+vec2(p.x,0.)),1e-4) - pos, pi = pos - cam - (ra - rx*2.*p.x)/max(iz(u-vec2(p.x,0.)),1e-4);',
        '    vec3 pa = cam + (ra + ry*2.*p.y)/max(iz(u+vec2(0.,p.y)),1e-4) - pos, pb = pos - cam - (ra - ry*2.*p.y)/max(iz(u-vec2(0.,p.y)),1e-4);',
        '    vec3 dx = dot(pd,pd) < dot(pi,pi) ? pd : pi, dy = dot(pa,pa) < dot(pb,pb) ? pa : pb; vec3 N = normalize(cross(dx,dy)); if (dot(N,dir) > 0.) N = -N;',
        '    bool piso = dep >= .999999 || (N.y > .97 && m.y < .3);',
        '    float cosv = max(abs(dot(N,dir)), .12), pie = dist*ang/e/ (piso ? sqrt(cosv) : cosv);',
        '    vec3 tg = abs(N.y) > .985 ? vec3(1,0,0) : normalize(cross(vec3(0,1,0), N)); vec2 q = piso ? m.xz : vec2(dot(m,tg), abs(N.y) > .25 ? dot(m, cross(N,tg)) : m.y);',
        '    float sombra = 0.;',
        '    #ifdef SOMBRA',
        '      float rp = clamp(1.1*e/(dist*ang), 3., 60.); float gi = h2(gl_FragCoord.xy)*6.28;',
        '      for (int i = 0; i < 7; i++) { float a = gi + float(i)*2.4, r = rp*(float(i)+.7)/7.; vec2 a2 = u + vec2(cos(a),sin(a))*r/res; float zs = iz(a2); if (zs > .001 && zs < z*2.) { vec3 d = cam + rayo(a2)/zs - pos; float L = length(d); sombra += max(0., dot(N,d)/max(L,1e-3) - .12) * smoothstep(1.9*e, .3*e, L); } }',
        '      sombra = clamp(sombra/7.*2.1, 0., 1.);',
        '    #endif',
        // Primero se decide si este punto esta dibujado o con color; despues se calcula solo lo que hace falta.
        '    float df = distance(m.xz, foco), ir = 0., dp = 1e4; zona = max(fijo, smoothstep(.93,1.,avance));',
        '    if (zona < .999 || pulso.w > .001) { ir = (fbm(m.xz*.07)-.5)*26. + (trazo(m.zx, pie, 24., .5)-.5)*7.; dp = distance(m.xz, pulso.xy) + ir*.6; zona = max(max(zona, smoothstep(3.,-3., df + ir - radio)), smoothstep(4.,-4., dp - pulso.z)*pulso.w); }',
        // --- dibujado: papel, lapiz y plumon ---
        '    if (zona < .995) {',
        '    float osc = clamp((.80-lum)*1.25, 0., .85);',
        '    vec3 clr = clamp(mix(vec3(lum), c, 1.5)*.55+.45, 0., 1.);',
        '    float mano = smoothstep(.22,.66, vn(q*.55+3.)); float resto = trazo(vec2(q.x*.5+q.y, q.y*.5-q.x), pie, 13., .56)*.55 + .45*calco(q, pie*.7, .75);',
        '    float quedo = smoothstep(.40,.62, vn(floor(m.xz/9.)*3.7 + .5)); dib = mix(dib, clr, resto*(piso ? .34 : .34 + .60*quedo)*(.55+.45*mano));',      // algunas casas alcanzaron a pintarse
        '    if (piso) { float k = calco(m.xz*vec2(1.,1.12), pie, clamp(osc*1.05 + sombra*.5, 0., .95)); k *= .45 + .55*trazo(vec2(m.x+m.z, m.z-m.x)*.7, pie, 16., .62); dib = mix(dib, grafito, k*.30); dib = mix(dib, vec3(1.), step(.90,lum)*.8); }',
        '    else {',
        '      dib = mix(dib, mix(grafito,tinta,.45), trazo(vec2(q.x+q.y, q.y-q.x)*.7, pie, 10., clamp(osc*.62,0.,.75))*.30*(.35+.65*mano));',
        '      float an = abs(N.y) > .25 ? .34 : .24, co = (abs(N.y) > .25 ? q.x : q.y)/an, lar = abs(N.y) > .25 ? q.y : q.x;',                      // zinc en los techos, tabla en los muros
        '      float l = abs(fract(co + (vn(vec2(lar*.8, floor(co)*9.1))-.5)*.28)-.5)*2.; float gl = clamp(pie*2.4/an, .05, .9); float tab = smoothstep(1.-gl, 1.-gl*.3, l) * smoothstep(.95,.35, pie*3.2/an) * step(.26, vn(vec2(lar*.55, floor(co)*5.7)));',
        '      dib = mix(dib, tinta, tab*.62);',
        '    }',
        '    dib = mix(dib, tinta*.9, trazo(vec2(q.x-q.y, q.x+q.y)*.7, pie, 9., clamp(sombra*.95,0.,.8))*.5);',
        '    dib = mix(dib, papel, smoothstep(.15,1.,niebla)*.97); }',
        // --- con color: lo que ya fue contado ---
        '    float mk = zona > .005 ? trazo(q*vec2(.8,1.), pie, 17., .5) : 0.; pin = pow(c, vec3(.88)); pin *= 1. - .028*mk*(1.-niebla); pin += (pap-.5)*.05; pin = mix(pin, pin*vec3(.52,.50,.66), sombra*(1.-niebla)*.85);',
        '    if (calle > .5 && dentro < .5 && niebla < .95) {',                                                                                       // hormigon mojado: charcos
        '      float ch = fbm(m.xz*.21 + 4.7) + (vn(m.xz*1.3)-.5)*.05, agua = smoothstep(.645,.655,ch), orilla = smoothstep(.630,.645,ch)*(1.-agua);',
        '      if (agua > .01) { vec3 on = normalize(vec3((vn(m.xz*5.+uv0)-.5)*.035, 1., (vn(m.zx*5.-uv0)-.5)*.035)); vec4 rf = reflejo(pos, reflect(dir, on)); float fr = .38 + .55*pow(1.-max(-dir.y,0.), 3.);',
        '        pin = mix(pin, mix(pin*.62, rf.rgb*vec3(.86,.90,.96), fr), agua);',
        '        float rl = dot(rf.rgb, vec3(.3,.59,.11)); if (zona < .995) dib = mix(dib, mix(papel, vec3(.60,.73,.92), trazo(vec2(m.x*.6,m.z*2.), pie, 12., .30 + rf.a*clamp(.95-rl,0.,.5))*.8), agua); }',
        '      pin *= 1. - orilla*.22; dib = mix(dib, tinta, orilla*smoothstep(90.,20.,dist/e)*.55);',
        '    }',
        '    if (marca > .5) {',                                                                                                                    // humedal: el raso refleja lo mismo que los charcos, con sus pliegues
        '      vec2 w = m.xz; float g0 = ola(w); vec3 on = normalize(vec3((g0-ola(w+vec2(.4,0.)))*.10, 1., (g0-ola(w+vec2(0.,.4)))*.10)); vec4 rf = reflejo(pos, reflect(dir, on));',
        '      float fr = .30 + .60*pow(1.-max(-dir.y,0.), 2.5); pin = mix(pin, rf.rgb*vec3(.72,.82,1.), fr*(1.-niebla*.5)); }',
        '    pin += vec3(.075,.05,.012)*smoothstep(60.,0.,df)*(1.-niebla)*(1.-dentro);',                             // luz calida alrededor del CECOF
        '    if (luzI > .001 && niebla < .98) { vec3 Lv = luzP - m; float L2 = dot(Lv,Lv); pin += max(1.12-pin, 0.)*(pin*1.7 + .05)*vec3(1.,.66,.32)*(max(dot(N, Lv/sqrt(L2)), 0.)*.85 + .15)*luzI*1.75/(1. + L2*.045)*smoothstep(-1.35,-1.05, dot(m.xz - luzP.xz, luzU)); }',      // luz de la puerta del CECOSF sobre el muro, la vereda y la calle
        '    pin += vec3(1.,.80,.35)*smoothstep(5.,0.,abs(dp - pulso.z))*pulso.w*.5;',
        '  }',
        '  zona = max(zona, fijo); vec3 r = mix(dib, pin, zona);',
        // --- linea: dos pasadas de plumon que no calzan del todo ---
        '  float g = 1.25*gro; vec2 o2 = tiembla*1.9 + vec2(1.3,-.9)*gro/res; float li = borde(u+tiembla, g); float l2 = borde(u+o2, g*.75) * smoothstep(.45,.7, vn(du*.6+9.));',
        '  float lej = exp(-max(0., (cielo ? 0. : dist/e) - 25.)/75.); if (cielo) { float zz = max(iz(u+vec2(g,0.)/res), max(iz(u-vec2(g,0.)/res), max(iz(u+vec2(0.,g)/res), iz(u-vec2(0.,g)/res)))); lej = zz > .0004 ? exp(-max(0.,1./zz/e-25.)/75.) : 0.; niebla = 0.; }',
        '  float ln = clamp(max(li, l2*.7)*lej*(1.-niebla*.85), 0., 1.); r = mix(r, mix(tinta, vec3(.07,.09,.26), zona*.7), ln*mix(.88, dentro > .5 ? .35 : .62, zona));',
        '  gl_FragColor = vec4(clamp(r,0.,1.), 1.);',
        '}'
      ].join('\n')
    });
    var quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
    var esc2 = new T.Scene(), cam2 = new T.Camera(); esc2.add(quad);
    var est = { radio: RADIOS[1], avance: 0, n: -1, tN: 0, pulso: null, activo: true, error: null }, ant = performance.now(), v1 = new T.Vector3(), inv = new T.Matrix4();
    comp.estiloMano = est;
    var escLuz = null; try { escLuz = resplandor(comp, U); } catch (e) { console.warn('estilo a mano, resplandor:', e); }
    var escHumo = null; try { escHumo = humo(comp, U); } catch (e) { console.warn('estilo a mano, humo:', e); }

    // El instante: al recoger un cassette, una mancha de color se abre donde estas y se apaga sola en ~14 s.
    var llevaba = contarLleva();
    function contarLleva() { return (window.NORTE_MAPS.puntos || []).filter(function (p) { return p.fragmento && localStorage.getItem('norte-maps-llevando-' + p.fragmento) === '1'; }).length; }
    window.addEventListener('norte-maps:llevando-cambio', function () {
      var a = contarLleva(); if (a > llevaba) { var p = comp.camara.object3D.position; if (p.x < 200) est.pulso = { x: p.x / E, z: p.z / E, t: 0 }; } llevaba = a;
    });

    function destino(w, h) {
      if (rt) { rt.depthTexture.dispose(); rt.dispose(); }
      rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: BAJA ? 0 : 4 });
      rt.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); U.tCol.value = rt.texture; U.tDep.value = rt.depthTexture; U.res.value.set(w, h);
    }
    if (AFRAME.utils.device.isMobile()) R.setPixelRatio(Math.min(window.devicePixelRatio, BAJA ? 1 : 1.5));
    R.info.autoReset = false;
    /* RESOLUCION AUTOMATICA: si el equipo no llega a 36 cuadros por segundo, el barrio se dibuja con menos pixeles (hasta 65 %) y se estira a la pantalla. Los textos y botones no cambian.
       Vuelve a subir si sobra velocidad, con un maximo de dos intentos para que no este cambiando a cada rato. */
    var baseP = R.getPixelRatio(), fija = parseFloat(q.get('res')), aj = { n: 0, t: 0, bien: 0, mal: 0, subidas: 0 }; est.escala = fija > 0 ? Math.max(0.3, Math.min(1, fija)) : 1; if (est.escala < 1) R.setPixelRatio(baseP * est.escala);
    function ajustar(ms) {
      if (fija > 0 || ms > 400 || document.hidden) return; aj.n++; aj.t += ms; if (aj.t < 1200) return;
      var fps = aj.n * 1000 / aj.t, e0 = est.escala; aj.n = aj.t = 0; est.fps = Math.round(fps); if (performance.now() < aj.libre) return;
      if (fps < 36) { aj.bien = 0; if (fps < 25 || ++aj.mal >= 2) { aj.mal = 0; est.escala = Math.max(0.65, e0 * Math.max(0.80, Math.min(0.94, Math.sqrt(fps / 42)))); } }   // una caida breve no cuenta: tiene que repetirse
      else if (aj.mal = 0, fps > 57 && e0 < 1) { if (++aj.bien >= 7 && aj.subidas < 2) { aj.subidas++; aj.bien = 0; est.escala = Math.min(1, e0 * 1.14); } } else aj.bien = 0;
      if (est.escala !== e0) { R.setPixelRatio(baseP * est.escala); aj.libre = performance.now() + 700; }
    }
    aj.libre = performance.now() + 9000;   // la carga inicial no cuenta

    /* PREPARAR EL BARRIO: la primera vez que se sale de la sala, la tarjeta grafica compilaba de golpe todos los materiales y el juego se congelaba (~2 s medidos).
       Ahora se compilan en segundo plano mientras se ve la portada, y se dibuja una vez todo el barrio en una imagen diminuta que nadie ve. ?preparar=no lo desactiva. */
    if (q.get('preparar') !== 'no') setTimeout(function () {
      var t0 = performance.now(), chico = new T.WebGLRenderTarget(32, 32, { type: T.HalfFloatType }), ca = sc.camera.clone(), raiz = document.getElementById('mapa').object3D, cambios = [];
      function pon(o, v) { if (o.visible !== v) { cambios.push([o, o.visible]); o.visible = v; } }
      function calle() {   // como se ve desde la calle: las salas (y sus focos) apagadas y el barrio visible. La cantidad de luces es parte de cada material compilado.
        raiz.children.forEach(function (h) { if (h.position.x > 200) return pon(h, false); var luz = false; h.traverse(function (o) { if (o.isLight) luz = true; }); if (!luz) h.traverse(function (o) { pon(o, true); }); });
      }
      function volver() { cambios.reverse().forEach(function (c) { c[0].visible = c[1]; }); cambios = []; R.setRenderTarget(null); }
      if (antesDeDibujar) antesDeDibujar.preparar();
      calle(); R.setRenderTarget(chico); var pr; try { pr = R.compileAsync(sc.object3D, sc.camera); } finally { volver(); }
      if (escHumo) R.compile(escHumo, sc.camera); if (escLuz) R.compile(escLuz, sc.camera);
      pr.then(function () {
        ca.position.set(10, 260, 40); ca.rotation.set(-Math.PI / 2, 0, 0); ca.updateMatrixWorld(true); calle();
        try { if (antesDeDibujar) antesDeDibujar.preparar(); R.setRenderTarget(chico); orig.call(R, sc.object3D, ca); } finally { volver(); chico.dispose(); }
        est.preparado = Math.round(performance.now() - t0);
      }).catch(function (e) { console.warn('estilo a mano, preparar:', e); });
    }, 2300);

    R.render = function (s, c) {
      if (s === sc.object3D && antesDeDibujar && !R.getRenderTarget()) { antesDeDibujar(c); try { return pintar(s, c); } finally { antesDeDibujar.despues(); } }
      return pintar(s, c);
    };
    function pintar(s, c) {
      if (s !== sc.object3D || c !== sc.camera || !est.activo || R.xr.isPresenting || R.getRenderTarget()) { if (s === sc.object3D) R.info.reset(); return orig.call(R, s, c); }
      var ya = performance.now(), dt = Math.min(100, ya - ant); ajustar(ya - ant); ant = ya;
      R.getDrawingBufferSize(tam); if (!rt || rt.width !== tam.x || rt.height !== tam.y) destino(tam.x, tam.y);
      est.tN -= dt; if (est.n < 0 || est.tN < 0) { est.n = voces(); est.tN = 500; }
      var i = Math.floor(est.n), rF = RADIOS[i] + (RADIOS[Math.min(9, i + 1)] - RADIOS[i]) * (est.n - i), aF = Math.max(0, est.n - 1) / 8, k = est.listo ? 1 - Math.exp(-dt / 1800) : 1; est.listo = true;
      est.radio += (rF - est.radio) * k; est.avance += (aF - est.avance) * k;
      if (est.pulso) { var pu = est.pulso; pu.t += dt / 1000; var f = Math.min(1, Math.max(0, (14 - pu.t) / 6)); U.pulso.value.set(pu.x, pu.z, 55 * (1 - Math.exp(-pu.t / 1.6)), f * f * (3 - 2 * f)); if (pu.t > 14) { est.pulso = null; U.pulso.value.w = 0; } }
      uT.value += dt / 1000; if (!QUIETO) U.hierve.value = Math.floor(uT.value * 1.6) % 7;
      R.info.reset(); R.setRenderTarget(rt); orig.call(R, s, c); R.setRenderTarget(null);
      var pe = c.projectionMatrix.elements, me = c.matrixWorld;
      U.cam.value.setFromMatrixPosition(me); U.nf.value.set(c.near, c.far); U.ang.value = 2 / pe[5] / tam.y;
      U.rx.value.setFromMatrixColumn(me, 0).normalize().multiplyScalar(1 / pe[0]); U.ry.value.setFromMatrixColumn(me, 1).normalize().multiplyScalar(1 / pe[5]); U.r0.value.setFromMatrixColumn(me, 2).normalize().negate();
      U.tarde.value = comp.atd ? comp.atd.actual : 0; U.luzI.value = escLuz ? 0.08 + 0.92 * Math.min(1, uTarde.value / 0.75) : 0; U.dentro.value = U.cam.value.x > 200 ? 1 : 0; U.radio.value = est.radio; U.avance.value = est.avance;
      U.vp.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); if (s.fog) { U.nie.value.set(s.fog.near, s.fog.far); uNiebla.value.copy(U.nie.value); U.hor.value.copy(s.fog.color).convertLinearToSRGB(); } else U.nie.value.set(1e5, 2e5);
      orig.call(R, esc2, cam2);
      if (U.dentro.value < 0.5) { var ac = R.autoClear; R.autoClear = false; if (escHumo) orig.call(R, escHumo, c); if (escLuz) orig.call(R, escLuz, c); R.autoClear = ac; }
    }
  }
})();
