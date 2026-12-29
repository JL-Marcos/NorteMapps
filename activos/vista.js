/* DOS VISTAS DEL MISMO BARRIO (idea de Jose, 29-dic): «dibujada» (activos/estilo-a-mano.js) y «liviana» (el aspecto anterior, para telefonos antiguos).
   Es el mismo juego: mismos relatos, misiones y avance guardado. Solo cambia como se ve.

   Cual se usa, en este orden:
     1) ?estilo=orig (liviana) o ?estilo=mano (dibujada) en la direccion
     2) lo que eligio la persona (portada o boton del juego); queda guardado en este navegador
     3) si no eligio: liviana en telefonos con una tarjeta grafica antigua de la lista, dibujada en el resto
   Ademas, si la dibujada va lenta en la calle (menos de 22 cuadros por segundo durante 8 s), se ofrece cambiar. Nunca cambia sola.
   Este archivo se carga ANTES de la escena. ?gpu=texto simula otra tarjeta (pruebas). */
(function () {
  var q = new URLSearchParams(location.search), CLAVE = 'nm-vista';   // no empieza con «norte-maps-» para que «Reiniciar» no la borre
  function leer() { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } }
  function gpu() {
    if (q.get('gpu')) return q.get('gpu');
    try { var g = document.createElement('canvas').getContext('webgl'), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)), l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); return n; } catch (e) { return ''; }
  }
  // Tarjetas de telefonos antiguos o de entrada. Lista del agente, por ajustar con pruebas reales (el Huawei Y9s trae Mali-G51).
  var ANTIGUAS = /Mali-(4\d\d|T\d+|G31|G51|G52|G71|G72)\b|Adreno \(TM\) ([345]\d\d|60\d|61[0-2])\b|PowerVR/i;
  var pedida = { orig: 'liviana', mano: 'dibujada' }[q.get('estilo')], elegida = leer(), nombreGpu = pedida || elegida ? '' : gpu();
  var vista = pedida || (elegida === 'liviana' || elegida === 'dibujada' ? elegida : (ANTIGUAS.test(nombreGpu) ? 'liviana' : 'dibujada'));
  window.NM_VISTA = { actual: vista, porque: pedida ? 'direccion' : elegida ? 'elegida' : 'automatica', gpu: nombreGpu, fps: null, cambiar: cambiar };

  function cambiar(v) {
    try { localStorage.setItem(CLAVE, v); } catch (e) {}
    var u = new URL(location.href); ['estilo', 'calidad'].forEach(function (k) { u.searchParams.delete(k); });
    if (u.href === location.href) location.reload(); else location.replace(u.href);
  }
  var css = document.createElement('style');
  css.textContent = '.nm-vistas{display:flex;gap:8px;align-items:center;justify-content:center;font:14px system-ui,sans-serif;color:#cfd3d6;flex-wrap:wrap}' +
    '.nm-vistas button,#nm-lenta button{min-height:44px;padding:8px 16px;border-radius:22px;border:1.5px solid rgba(255,233,168,.55);background:transparent;color:#FFE9A8;font:600 14px system-ui,sans-serif;cursor:pointer}' +
    '.nm-vistas button[aria-pressed="true"],#nm-lenta button.si{background:#FFE9A8;color:#101214;border-color:#FFE9A8}' +
    '#vista-boton{margin-left:6px;font:12px system-ui,sans-serif;padding:6px 10px;border:0;border-radius:6px;background:rgba(0,0,0,.55);color:#fff;cursor:pointer}' +
    '#nm-lenta{position:fixed;left:50%;top:96px;transform:translateX(-50%);z-index:17;width:min(88vw,360px);box-sizing:border-box;padding:14px;border-radius:12px;background:rgba(16,18,20,.94);color:#fff;font:15px/1.4 system-ui,sans-serif;text-align:center}' +
    '#nm-lenta div{display:flex;gap:8px;justify-content:center;margin-top:10px;flex-wrap:wrap}';
  document.head.appendChild(css);

  var portada = document.getElementById('portada');
  if (portada) {
    var c = document.createElement('div'); c.className = 'nm-vistas'; c.setAttribute('role', 'group'); c.setAttribute('aria-label', 'Vista del barrio');
    [['dibujada', 'Dibujada'], ['liviana', 'Liviana']].forEach(function (o) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = o[1]; b.setAttribute('aria-pressed', String(vista === o[0]));
      b.title = o[0] === 'liviana' ? 'Para teléfonos antiguos' : 'El barrio dibujado a mano';
      b.addEventListener('click', function (e) { e.stopPropagation(); if (vista !== o[0]) cambiar(o[0]); });
      b.addEventListener('keydown', function (e) { e.stopPropagation(); }); c.appendChild(b);
    });
    var nota = document.createElement('div'); nota.className = 'nm-vistas'; nota.style.fontSize = '12px'; nota.textContent = 'Liviana: para teléfonos antiguos';
    portada.appendChild(c); portada.appendChild(nota);
  }
  var hud = document.getElementById('hud');
  if (hud) {
    var otra = vista === 'dibujada' ? 'liviana' : 'dibujada', bt = document.createElement('button'); bt.id = 'vista-boton'; bt.type = 'button'; bt.textContent = vista === 'dibujada' ? '✏️ Vista' : '⚡ Vista';
    bt.title = 'Vista ' + vista + ' · cambiar a ' + otra; bt.setAttribute('aria-label', bt.title);
    bt.addEventListener('click', function () { if (confirm('¿Cambiar a la vista ' + otra + '? El juego se vuelve a cargar y tus relatos quedan guardados.')) cambiar(otra); }); hud.appendChild(bt);
  }

  // Aviso si va lenta: solo cuenta en la calle, con la pagina a la vista, y descarta los primeros 4 s.
  if (vista !== 'dibujada') return;
  var ini = 0, n = 0, listo = false;
  (function medir(t) {
    if (listo) return; requestAnimationFrame(medir); if (!t) return;
    var cam = document.querySelector('a-scene [camera]'), enCalle = cam && cam.object3D && cam.object3D.position.x < 200 && !document.getElementById('portada') && !document.hidden;
    if (!enCalle) { ini = 0; return; } if (!ini) { ini = t; n = 0; return; } if (t - ini < 4000) { n = 0; return; }
    n++; if (t - ini < 12000) return;
    var fps = n / ((t - ini - 4000) / 1000); window.NM_VISTA.fps = Math.round(fps); ini = 0; if (fps < 22) { listo = true; ofrecer(); }
  })();
  function ofrecer() {
    var d = document.createElement('div'); d.id = 'nm-lenta'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'El juego va lento'); d.textContent = 'El barrio dibujado va lento en este equipo. ¿Pasar a la vista liviana? Tus relatos quedan guardados.';
    var f = document.createElement('div'), si = document.createElement('button'), no = document.createElement('button'); si.className = 'si'; si.textContent = 'Cambiar'; no.textContent = 'Seguir así'; si.onclick = function () { cambiar('liviana'); }; no.onclick = function () { d.remove(); }; f.appendChild(si); f.appendChild(no); d.appendChild(f); document.body.appendChild(d);
  }
})();
