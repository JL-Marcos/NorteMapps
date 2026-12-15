#!/usr/bin/env python3
"""Genera activos/barrio-sin-google.js: el barrio SIN datos extraidos de Google.

Uso (desde la raiz del repo):  python -I herramientas/generar_barrio_sin_google.py

Entradas (todas dentro del repo, con su procedencia en el propio archivo):
  activos/norte-maps-datos.js               calles y edificios de OpenStreetMap (ODbL), puntos y poligono de la Cooperativa
  activos/fuentes/perimetro-aprobado.json   perimetro aprobado por Jose el 2026-12-09
  activos/fuentes/pr-huellas-valdivia.json  huellas del Plan Regulador Comunal (pr.dwg, I. Municipalidad de Valdivia)
  activos/fuentes/osm-sedeno.json           calle Sedeño (OpenStreetMap)
  activos/fuentes/osm-calles.json           calles y pasajes con nombre de OpenStreetMap que tocan el perimetro
Salida: activos/barrio-sin-google.js  (window.NORTE_MAPS_SG)

Reglas (TODAS invencion del agente; ninguna dimension sale de Google):
  A. Pasajes y calles: se agregan los de OpenStreetMap que el archivo de datos no traia (solo los tramos que no estan ya cubiertos).
  B. Normalizacion de las huellas del plan regulador: el plano municipal no calza con OpenStreetMap (hasta ~15 m). Cada huella se corre en
     bloque, sin girarla, para que su frente quede a 1,8-2,1 m del borde de la calzada: si pisaba la calle se aparta; si quedaba entre
     2,6 y 14 m se acerca. Si al correrla choca con algo o sale del perimetro, se descarta (se cuenta en las estadisticas).
  C. Relleno: hileras de lotes a ambos lados de cada calle (frente 6-9,5 m, fondo 8-12 m, 0,4-1,2 m entre lotes, 1,8 m de borde de calzada, hasta 2
     hileras) y zona de campamento (casas chicas 5,5-7,5 x 7-8,7 m con giro irregular, al norte del gimnasio, lejos de calles).
  D. Reservas: no se ponen casas donde el juego elige el sitio de los juegos infantiles (se miden en la version anterior) ni detras del CECOF.
  E. Se descarta todo lo que pisa un edificio real, una calle, el humedal estilizado, el pasto, la multicancha, el gimnasio/CECOF/almacen,
     un punto de interes o sale del perimetro.
Semilla fija: la misma entrada da siempre la misma salida.
"""
# COMO LEER ESTE ARCHIVO (nota para Jose)
# Todo el trabajo ocurre en main(), en este orden; cada bloque lleva su titulo «# ----»:
#   1. Leer las entradas y fijar el sistema de coordenadas        (a_m)
#   2. Calles: las de los datos + Sedeno + Santiago + los pasajes de OSM que faltaban, conectados entre si   (regla A)
#   3. Zonas a respetar: humedal, pasto, gimnasio/CECOF, triangulo abierto, huerta, sitios de juegos          (regla D)
#   4. Edificios reales de OpenStreetMap dentro del perimetro
#   5. Casas del plan regulador, corridas para quedar a ~2 m de la calzada                                     (regla B)
#   6. Franja de la avenida Pedro Aguirre Cerda SIN relleno (decision de Jose: ahi hay area verde y desnivel)
#   7. Relleno: hileras de lotes a lado y lado de cada calle + campamento                                      (regla C)
#   8. Arboles del borde, vegetacion de la avenida y del humedal, y basura acercada a la calle
#   9. Escribir activos/barrio-sin-google.js (el juego lo lee en index.html como window.NORTE_MAPS_SG)
# CONVENCIONES
#   - Dentro del script las coordenadas son (x este, y NORTE) en METROS REALES desde el gimnasio. Al guardar se pasan a la convencion del juego
#     (x este, z SUR) invirtiendo el signo de y: por eso aparece -q[1] al escribir la salida.
#   - Todo es determinista: la semilla fija (SEMILLA) hace que la misma entrada de siempre la misma salida. Para variar el relleno, cambia la semilla.
#   - Los numeros marcados «ESTIMADO» o «decision del agente» son valores inventados por el agente, no medidos; se pueden cambiar sin romper nada.
# PARA MODIFICAR (ejemplos): VEREDA = distancia casa-calzada; AV_D0/AV_D1 = fondo de la franja sin casas junto a la avenida; los rangos de
# rnd.uniform en C1 = tamano de los lotes; `reservas` = lugares donde no se ponen casas.
import json, math, random, os, sys
R_TIERRA = 6371008.8
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEMILLA = 20261209
VEREDA = 1.8          # m entre el borde de la calzada y el frente de las casas de relleno (en la version con Google era 1,8 m fijo)

def leer_json(ruta): return json.load(open(os.path.join(RAIZ, ruta), encoding="utf-8"))

# ---------------- geometria ----------------
# Geometria basica. dentro = punto en poligono (cruce de rayos); poli_toca = dos poligonos se cortan o uno contiene al otro;
# dist_seg / punto_en_seg = distancia y punto mas cercano sobre un segmento; rect = rectangulo girado; circulo = poligono de n lados.
def dentro(x, y, poly):
    c = False
    for a in range(len(poly)):
        x1, y1 = poly[a]; x2, y2 = poly[a - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c
def centro(p): return (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))
def area(p): return abs(sum(p[a][0] * p[a - 1][1] - p[a - 1][0] * p[a][1] for a in range(len(p)))) / 2
def caja(p): xs = [q[0] for q in p]; ys = [q[1] for q in p]; return (min(xs), min(ys), max(xs), max(ys))
def cajas_se_tocan(a, b, m=0): return not (a[2] + m < b[0] or b[2] + m < a[0] or a[3] + m < b[1] or b[3] + m < a[1])
def seg_cruza(p1, p2, p3, p4):
    def o(a, b, c): return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    d1, d2, d3, d4 = o(p3, p4, p1), o(p3, p4, p2), o(p1, p2, p3), o(p1, p2, p4)
    return (d1 > 0) != (d2 > 0) and (d3 > 0) != (d4 > 0)
def poli_toca(A, B):
    for i in range(len(A)):
        for j in range(len(B)):
            if seg_cruza(A[i], A[(i + 1) % len(A)], B[j], B[(j + 1) % len(B)]): return True
    return dentro(*A[0], B) or dentro(*B[0], A)
def dist_seg(px, py, ax, ay, bx, by):
    sx, sy = bx - ax, by - ay; l2 = sx * sx + sy * sy
    t = max(0, min(1, ((px - ax) * sx + (py - ay) * sy) / l2)) if l2 else 0
    return math.hypot(px - ax - t * sx, py - ay - t * sy)
def punto_en_seg(px, py, ax, ay, bx, by):
    sx, sy = bx - ax, by - ay; l2 = sx * sx + sy * sy
    t = max(0, min(1, ((px - ax) * sx + (py - ay) * sy) / l2)) if l2 else 0
    return ax + t * sx, ay + t * sy
def dist_poli(px, py, P):
    return min(dist_seg(px, py, *P[a - 1], *P[a]) for a in range(len(P)))
def rect(cx, cy, largo, ancho, ang_deg):
    a = math.radians(ang_deg); ca, sa = math.cos(a), math.sin(a)
    return [(cx + x * ca - y * sa, cy + x * sa + y * ca) for x, y in [(-largo / 2, -ancho / 2), (largo / 2, -ancho / 2), (largo / 2, ancho / 2), (-largo / 2, ancho / 2)]]
def circulo(cx, cy, r, n=24): return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]

# Indice espacial: guarda poligonos en celdas de 40 m para preguntar «¿esto choca con algo cercano?» sin revisar todos (si no, el script tardaria minutos).
class Rejilla:
    """indice espacial simple para consultar obstaculos cercanos"""
    def __init__(self, celda=40): self.c = celda; self.d = {}; self.todos = []
    def _celdas(self, b):
        for i in range(int(b[0] // self.c), int(b[2] // self.c) + 1):
            for j in range(int(b[1] // self.c), int(b[3] // self.c) + 1): yield (i, j)
    def agregar(self, p):
        b = caja(p); k = len(self.todos); self.todos.append((p, b))
        for c in self._celdas(b): self.d.setdefault(c, []).append(k)
    def choca(self, p, margen=0.0):
        b = caja(p); b2 = (b[0] - margen, b[1] - margen, b[2] + margen, b[3] + margen); vistos = set()
        for c in self._celdas(b2):
            for k in self.d.get(c, []):
                if k in vistos: continue
                vistos.add(k); q, bq = self.todos[k]
                if cajas_se_tocan(b2, bq) and (poli_toca(p, q) or (margen and any(dist_poli(*v, q) < margen for v in p))): return True
        return False

def main():
    datos_txt = open(os.path.join(RAIZ, "activos/norte-maps-datos.js"), encoding="utf-8").read()
    datos = json.loads(datos_txt[datos_txt.index("{"):datos_txt.rindex("}") + 1])
    o = datos["origen"]
# Paso de longitud/latitud a metros, con el gimnasio (origen de los datos) en (0, 0). Aproximacion plana: sirve a esta escala (menos de 1 km).
    def a_m(lon, lat):   # (x este, y norte) desde el gimnasio
        return ((lon - o["lon"]) * math.pi / 180 * R_TIERRA * math.cos(math.radians(o["lat"])), (lat - o["lat"]) * math.pi / 180 * R_TIERRA)
    rnd = random.Random(SEMILLA)
    P = [tuple(p) for p in leer_json("activos/fuentes/perimetro-aprobado.json")["pts"]]
    PR_ = leer_json("activos/fuentes/pr-huellas-valdivia.json")["huellas"]
    sed = [a_m(*p) for p in leer_json("activos/fuentes/osm-sedeno.json")["pts_lonlat"]]

# El tercer numero de cada calle es el SEMIANCHO de la calzada en metros (avenida 8,1 = 16,2 m de ancho; calles 4,5 = 9 m; Santiago 2,75). Se usa para saber donde empieza la vereda.
    # ---- calles: datos (OSM) + Sedeño + Santiago ----
    calles = []   # (nombre, [(x,y)...], semiancho)
    for c in datos["calles"]:
        calles.append((c["nombre"], [a_m(*p) for p in c["pts"]], 8.1 if c["nombre"].startswith("Avenida") else 4.5))
    calles.append(("Sedeño", sed, 4.5))
    calles.append(("Santiago", [(x, -z) for x, z in [(311.9, 105.7), (348.8, 125.4), (381.7, 147.7), (393.7, 155.2)]], 2.75))
    # ---- A. pasajes y calles de OpenStreetMap que faltaban (solo los tramos no cubiertos) ----
# cubierto(): un punto de una via de OSM se descarta si ya hay una calle a menos de 7 m (no duplicar lo que el archivo de datos ya traia).
    def seg_lista(cs): return [(a[0], a[1], b[0], b[1]) for _, pts, _ in cs for a, b in zip(pts, pts[1:])]
    def cubierto(x, y, base, tol=7.0): return any(dist_seg(x, y, *s) < tol for s in base)
    base = seg_lista(calles); pasajes = []; conectados = [0]
    for via in leer_json("activos/fuentes/osm-calles.json")["vias"]:
        pts = [a_m(*p) for p in via["pts_lonlat"]]; den = []
        for a, b in zip(pts, pts[1:]):
            L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(L // 4))
            den += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
        den.append(pts[-1]); tramos, cur = [], []
        for q in den:
            if dentro(*q, P) and not cubierto(*q, base): cur.append(q)
            else:
                if len(cur) >= 3: tramos.append(cur)
                cur = []
        if len(cur) >= 3: tramos.append(cur)
        for tr in tramos:
            ancho = 5.0 if via["tipo"] == "living_street" else (4.0 if not via["nombre"] else 6.5)
            simp = [tr[0]] + [q for i, q in enumerate(tr[1:-1], 1) if i % 3 == 0] + [tr[-1]]
# Cada via se parte en tramos de >= 3 puntos que NO estan cubiertos y estan dentro del perimetro; se simplifica (1 de cada 3 puntos).
            # conexion (pedido de Jose, 9-dic): cada extremo se prolonga hasta el eje de la calle o pasaje mas cercano si queda a <= 16 m
            for fin in (0, -1):
                e = simp[fin]; mejor = None
                for sg in base:
                    px, py = punto_en_seg(e[0], e[1], *sg); dd = math.hypot(px - e[0], py - e[1])
                    if mejor is None or dd < mejor[0]: mejor = (dd, (px, py))
                if mejor and 0.5 < mejor[0] <= 16.0 and dentro(*mejor[1], P):
                    if fin == 0: simp = [mejor[1]] + simp
                    else: simp = simp + [mejor[1]]
                    conectados[0] += 1
            pasajes.append({"nombre": via["nombre"], "ancho": ancho, "pts_m": simp})
            base += [(a[0], a[1], b[0], b[1]) for a, b in zip(simp, simp[1:])]
            calles.append((via["nombre"], simp, ancho / 2))
# segs = todos los tramos de calle con su semiancho. holgura_calle(x, y) = distancia desde un punto al BORDE de la calzada mas cercana (negativa = esta sobre la calzada).
    segs = []
    for nom, pts, hw in calles:
        for i in range(len(pts) - 1): segs.append((pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], hw))
    def holgura_calle(x, y): return min(dist_seg(x, y, *s[:4]) - s[4] for s in segs)
    def calle_cercana(x, y):
        s = min(segs, key=lambda s: dist_seg(x, y, *s[:4]) - s[4]); return s, punto_en_seg(x, y, *s[:4])

    # ---- zonas a respetar ----
# Humedal: elipse estilizada. Solo el punto «humedal» de la Cooperativa es real (su extremo norte); el tamano (105 x 62 m de semiejes) lo decidio el agente. Declarado como representacion, no levantamiento.
    hum = [p for p in datos["puntos"] if p["nombre"] == "humedal"][0]
    hx, hy = a_m(hum["lon"], hum["lat"])        # el punto del humedal (de la Cooperativa) es su extremo norte
    H_CX, H_CY, H_A, H_B = hx + 2.0, hy - 100.0, 105.0, 62.0   # elipse estilizada: semieje N-S 105 m, E-O 62 m (decision del agente, opcion 2 de Jose)
    humedal = [(H_CX + H_B * math.cos(t), H_CY + H_A * math.sin(t)) for t in [2 * math.pi * i / 40 for i in range(40)]]
# pasto y vols (abajo): poligonos fijos del gimnasio, CECOF, almacen y multicancha, tomados de las medidas que ya usa index.html (en metros desde el gimnasio, x este, z sur; vol() los pasa a la convencion del script).
    pasto = [(-161.0, -50.7), (-106.6, -81.5), (-106.6, -118.3), (-138.2, -126.4), (-201.4, -118.3), (-185.2, -87.5)]
    def vol(cx, cz, ang, largo, ancho, m): return rect(cx, -cz, largo + 2 * m, ancho + 2 * m, -ang)
    vols = [vol(-5.9, -1.7, 29.5, 30.3, 22.1, 4), vol(-11.3, 16.7, 29.5, 22.0, 10.5, 4), vol(-7.2, 66.0, -148.8, 6, 8.5, 4), vol(293.7, 227.3, -55.2, 30, 16, 2)]
    # D. reservas: sitios que el juego elige por busqueda (medidos en la version anterior, p_sg_sitios.js): juegos del carrito y juegos detras del CECOF
    # la tercera: el triangulo abierto donde estan el gimnasio y el CECOF (Isabel Rodas en curva, Chuquicamata y Antofagasta); en la version anterior no tenia casas.
    # Se dibuja con los ejes de las calles: solo cierra el lado de adentro; el lado de afuera de la curva conserva sus casas (correccion de Jose, 9-dic).
# TRIANGULO ABIERTO: zona sin casas junto al gimnasio/CECOF (decision de Jose). Sus vertices siguen los ejes de Isabel Rodas (curva), Chuquicamata y Antofagasta. Cambiar un vertice mueve el borde de esa zona.
    triangulo = [(42, 40), (13, 44), (-9, 46), (-30, 47), (-51, 46), (-75, 45), (-93, 39), (-112, 29), (-119, 21), (-10.5, -53.4)]
    ph = [p for p in datos["puntos"] if p["nombre"] == "huerta"][0]; huerta_xy = a_m(ph["lon"], ph["lat"])
    reservas = [circulo(273.5, -214.0, 16.0), circulo(-34.0, 7.0, 42.0), triangulo, circulo(huerta_xy[0], huerta_xy[1], 14.0)]
# Todo lo que va a la rejilla `zonas` es lugar donde NO se pone relleno ni se corren casas encima.
    zonas = Rejilla()
    for pl in [humedal, pasto] + vols + reservas: zonas.agregar(pl)
# pois = puntos de interes (cassettes, basureros, huerta...): el relleno se mantiene a 9 m de ellos para no taparlos.
    pois = [a_m(p["lon"], p["lat"]) for p in datos["puntos"] if p.get("lon") is not None]
    pois += [a_m(r["lon"], r["lat"]) for r in datos.get("reciclaje", []) if r.get("lon") is not None]

    # ---- edificios reales ----
    osm_idx, osm_polis = [], []
    for k, e in enumerate(datos["edificios"]):
        if not e.get("real"): continue
        pl = [a_m(*q) for q in e["pts"]]
        if dentro(*centro(pl), P): osm_idx.append(k); osm_polis.append(pl)
# obst = rejilla con los edificios reales (OpenStreetMap + casas del plan regulador ya colocadas): contra ella se prueba cada casa nueva.
    obst = Rejilla()
    for pl in osm_polis: obst.agregar(pl)
    # ---- B. normalizacion de las huellas del plan regulador ----
    pr_polis, st_pr = [], {"duplicadas_osm": 0, "sin_cambio": 0, "apartadas": 0, "acercadas": 0, "descartadas_pisaba_calle": 0, "descartadas_choque": 0, "lejos_de_calle": 0}
# Para cada huella del plan regulador: se descarta si repite un edificio de OSM o cae en el triangulo; se mide el hueco entre su fachada y la calzada, y si no esta a ~2 m se corre en bloque (sin girarla) hacia o desde la calle, probando fracciones del desplazamiento (1; 0,75; 0,5; 0,25) hasta que no choque.
    for h in sorted(PR_, key=lambda h: (centro(h)[0], centro(h)[1])):
        pl = [tuple(q) for q in h]
        if any(poli_toca(pl, q) for q in osm_polis): st_pr["duplicadas_osm"] += 1; continue
        if dentro(*centro(pl), triangulo): st_pr["descartadas_en_explanada"] = st_pr.get("descartadas_en_explanada", 0) + 1; continue
        c = centro(pl); s, cp = calle_cercana(*c); d0 = math.hypot(c[0] - cp[0], c[1] - cp[1]) or 1e-6
        ux, uy = (c[0] - cp[0]) / d0, (c[1] - cp[1]) / d0
        gap = min((q[0] - cp[0]) * ux + (q[1] - cp[1]) * uy for q in pl) - s[4]      # hueco entre la fachada mas cercana y el borde de la calzada, en la direccion calle-casa
        objetivo = rnd.uniform(1.8, 2.1); nuevo = pl; estado = "sin_cambio"
        if gap > 14.0: estado = "lejos_de_calle"
        elif abs(gap - objetivo) > 0.8:
            movida = False
            for fr in (1.0, 0.75, 0.5, 0.25):
                dl = (objetivo - gap) * fr
                cand = [(q[0] + ux * dl, q[1] + uy * dl) for q in pl]
                if all(dentro(*q, P) and dist_poli(*q, P) >= 1.5 for q in cand) and not zonas.choca(cand, 0.5) and not obst.choca(cand, 0.5) and min(holgura_calle(*q) for q in cand) >= 0.8:
                    nuevo = cand; estado = "apartadas" if dl > 0 else "acercadas"; movida = True; break
            if not movida and gap < 0.8: st_pr["descartadas_pisaba_calle"] += 1; continue
        if obst.choca(nuevo, 0.3): st_pr["descartadas_choque"] += 1; continue
        st_pr[estado] += 1; pr_polis.append(nuevo); obst.agregar(nuevo)

# FRANJA DE LA AVENIDA (decision de Jose, 9-dic): a lo largo de toda la Av. Pedro Aguirre Cerda, de 9 a 48 m hacia el barrio, no se pone relleno y se plantan arboles. AV_D0/AV_D1 son estimados del agente.
    av = [a_m(*p) for p in [c for c in datos["calles"] if c["nombre"].startswith("Avenida")][0]["pts"]]
    AV_Y0, AV_Y1, AV_D0, AV_D1 = -700.0, -40.0, 9.0, 48.0   # franja a lo largo de TODA la avenida (decision de Jose, 9-dic: arriba de la avenida hay area verde con desnivel, sin casas); fondo de la franja ESTIMADO por el agente
    AV_Y_PLENA = (-335.0, -205.0)   # tramo donde Jose describio el lugar: ahi la vegetacion va completa; en el resto, a 60 %
# True si el punto esta del lado del barrio de la avenida y dentro de la franja. El signo del producto cruzado dice de que lado esta (la avenida va de NE a SW; el barrio queda a su derecha).
    def en_franja_av(x, y):
        if not (AV_Y0 <= y <= AV_Y1): return False
        mejor = None
        for a, b in zip(av, av[1:]):
            px, py = punto_en_seg(x, y, a[0], a[1], b[0], b[1]); d = math.hypot(px - x, py - y)
            if mejor is None or d < mejor[0]: mejor = (d, (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]))
        return mejor[1] < 0 and AV_D0 <= mejor[0] <= AV_D1   # lado del barrio (los puntos de la avenida van de NE a SW: el barrio queda a su derecha, hacia el noroeste)
    colocadas = Rejilla(); relleno = []; stats = {"calle": 0, "camp": 0, "rech": {"perimetro": 0, "calle": 0, "zona": 0, "poi": 0, "edificio": 0, "lote": 0}}
# probar(): todas las razones por las que un lote de relleno se rechaza, en orden (perimetro, franja de la avenida, calle, zonas reservadas, puntos de interes, edificios, otros lotes). Cada rechazo se cuenta en stats['rech'] para poder ver por que no entra mas.
    def probar(pl, vereda=VEREDA, perim_m=1.5):
        if not all(dentro(*q, P) and dist_poli(*q, P) >= perim_m for q in pl): stats["rech"]["perimetro"] += 1; return False
        cx, cy = centro(pl)
        if en_franja_av(cx, cy): stats["rech"]["zona"] += 1; return False
        if any(holgura_calle(*q) < vereda - 0.4 for q in pl + [(cx, cy)]) or any(seg_cruza(pl[i], pl[(i + 1) % 4], (s[0], s[1]), (s[2], s[3])) for i in range(4) for s in segs if cajas_se_tocan(caja(pl), (min(s[0], s[2]), min(s[1], s[3]), max(s[0], s[2]), max(s[1], s[3])), 1)):
            stats["rech"]["calle"] += 1; return False
        if zonas.choca(pl, 1.0) or dentro(cx, cy, humedal): stats["rech"]["zona"] += 1; return False
        if any(math.hypot(cx - px, cy - py) < 9 for px, py in pois): stats["rech"]["poi"] += 1; return False
        if obst.choca(pl, 0.8): stats["rech"]["edificio"] += 1; return False
        if colocadas.choca(pl, 0.4): stats["rech"]["lote"] += 1; return False
        return True
    def poner(pl, tipo):
        colocadas.agregar(pl); relleno.append({"t": tipo, "p": [[round(q[0], 2), round(-q[1], 2)] for q in pl]}); stats[tipo] += 1   # se guarda en coordenadas del juego [x, z sur]

# Para cada tramo de calle y cada lado: dos hileras de lotes (frente 6-9,5 m, fondo 8-12 m) a VEREDA de la calzada; `off` es la distancia del eje de la calle al centro del lote.
    # ---- C1. hileras a lo largo de las calles ----
    for nom, pts, hw in calles:
        for i in range(len(pts) - 1):
            (x0, y0), (x1, y1) = pts[i], pts[i + 1]; L = math.hypot(x1 - x0, y1 - y0)
            if L < 1: continue
            tx, ty = (x1 - x0) / L, (y1 - y0) / L; nx, ny = -ty, tx; ang = math.degrees(math.atan2(ty, tx))
            for lado in (1, -1):
                for fila in range(2):
                    s = rnd.uniform(0, 4)
                    while s < L:
                        w = rnd.uniform(6.0, 9.5); d = rnd.uniform(8.0, 12.0); gap = rnd.uniform(0.4, 1.2)
                        if s + w > L + 2: break
                        off = hw + VEREDA + d / 2 + fila * (rnd.uniform(9.0, 12.0) + 0.5)
                        sm = s + w / 2; cx = x0 + tx * sm + nx * lado * off; cy = y0 + ty * sm + ny * lado * off
                        pl = rect(cx, cy, w, d, ang)
                        if probar(pl): poner(pl, "calle")
                        s += w + gap

    # ---- C2. zona de campamento: lejos de las calles, al norte del gimnasio ----
# Campamento: una cuadricula de puntos (cada ~10,5 m, con ruido) al norte de Y_CAMP, a >= 9 m de cualquier calle y a >= 35 m del gimnasio; casas chicas con giro irregular (se ve distinto de las manzanas).
    Y_CAMP = 20.0
    cand = []
    xs = [p[0] for p in P]; ys = [p[1] for p in P]
    gx = min(xs)
    while gx < max(xs):
        gy = Y_CAMP
        while gy < max(ys):
            cand.append((gx + rnd.uniform(-2.5, 2.5), gy + rnd.uniform(-2.5, 2.5))); gy += 10.5
        gx += 10.5
    rnd.shuffle(cand)
    for cx, cy in cand:
        if not dentro(cx, cy, P) or holgura_calle(cx, cy) < 9: continue
        if math.hypot(cx, cy) < 35: continue
        w = rnd.uniform(5.5, 7.5); d = rnd.uniform(7.0, 8.7); ang = rnd.uniform(-160, -130)
        pl = rect(cx, cy, w, d, ang)
        if probar(pl, vereda=2.0): poner(pl, "camp")

    # ---- arboles del borde: hileras por regla, fuera del perimetro (no recorribles) ----
    arboles = []
# Arboles del borde: dos hileras por fuera del perimetro (no recorribles), una a 3-6,5 m y otra a 10-16 m, con separacion irregular. Solo dan marco visual.
    for hilera, (off0, off1, paso) in enumerate([(3.0, 6.5, 8.5), (10.0, 16.0, 18.0)]):
        for i in range(len(P)):
            (x0, y0), (x1, y1) = P[i - 1], P[i]; L = math.hypot(x1 - x0, y1 - y0)
            if L < 1: continue
            tx, ty = (x1 - x0) / L, (y1 - y0) / L; s = rnd.uniform(0, paso)
            while s < L:
                nx, ny = ty, -tx
                bx, by = x0 + tx * s, y0 + ty * s
                for sg in (1, -1):
                    qx, qy = bx + nx * sg * rnd.uniform(off0, off1), by + ny * sg * rnd.uniform(off0, off1)
                    if not dentro(qx, qy, P): arboles.append([round(qx, 1), round(-qy, 1)]); break
                s += paso * rnd.uniform(0.7, 1.3)

    # ---- vegetacion por regla: (1) franja de la avenida junto a la cancha; (2) zona verde al borde del humedal (solo donde no hay casas, calles ni edificios) ----
    veg = []
# libre_veg: un arbol solo se planta donde cabe un cuadrado de 3 m sin tocar casas, calles, zonas ni puntos de interes. Se recorre una cuadricula de 9 m con ruido: en la franja de la avenida (completa en el tramo AV_Y_PLENA, 60 % en el resto) y en un anillo de 45 m alrededor del humedal (55 %).
    def libre_veg(x, y, hol=3.0):
        pl = rect(x, y, 3.0, 3.0, 0)
        return dentro(x, y, P) and dist_poli(x, y, P) >= 3.0 and holgura_calle(x, y) >= hol and not obst.choca(pl, 1.0) and not colocadas.choca(pl, 1.0) and not zonas.choca(pl, 0.0) and not any(math.hypot(x - px, y - py) < 7 for px, py in pois)
    gx = min(p[0] for p in P)
    while gx < max(p[0] for p in P):
        gy = min(p[1] for p in P)
        while gy < max(p[1] for p in P):
            x, y = gx + rnd.uniform(-3.5, 3.5), gy + rnd.uniform(-3.5, 3.5)
            if en_franja_av(x, y) and libre_veg(x, y):
                if AV_Y_PLENA[0] <= y <= AV_Y_PLENA[1] or rnd.random() < 0.6: veg.append([round(x, 1), round(-y, 1)])
            elif ((x - H_CX) / (H_B + 45)) ** 2 + ((y - H_CY) / (H_A + 45)) ** 2 < 1 and not dentro(x, y, humedal) and libre_veg(x, y, 4.0) and rnd.random() < 0.55: veg.append([round(x, 1), round(-y, 1)])
            gy += 9.0
        gx += 9.0
    arboles += veg

    # ---- basura y puntos de reciclaje lejos de la calzada: se acercan a la calle mas cercana (regla del agente, como en la version con Google) ----
# Basura/puntos de reciclaje: los que quedan a mas de 10 m de la calzada se acercan a 3 m de la calle mas cercana (en la misma direccion), como en la version anterior. Los de Mamiña y el basurero del CECOF ya los corre index.html y se saltan aqui.
    basura = []
    cecof = [a_m(p["lon"], p["lat"]) for p in datos["puntos"] if p["nombre"] == "cecof"][0]
    mam = [c for c in datos["calles"] if c["nombre"].lower().startswith("mamin")][0]; mam_pts = [a_m(*p) for p in mam["pts"]]; mam_fin = max(mam_pts, key=lambda q: q[1])
    for k, r in enumerate(datos.get("reciclaje", [])):
        x, y = a_m(r["lon"], r["lat"])
        if r["tipo"] == "naturaleza" and math.hypot(x - cecof[0], y - cecof[1]) < 20: continue          # ya lo corre index.html (basurero del CECOF)
        if r["tipo"] == "basural" and math.hypot(x - mam_fin[0], y - mam_fin[1]) < 80: continue          # ya lo corre index.html (basural de Mamiña)
        sg, cp = calle_cercana(x, y); hol = holgura_calle(x, y)
        if hol <= 10.0: continue
        d = math.hypot(x - cp[0], y - cp[1]) or 1e-6; ux, uy = (x - cp[0]) / d, (y - cp[1]) / d
        nx_, ny_ = cp[0] + ux * (sg[4] + 3.0), cp[1] + uy * (sg[4] + 3.0)
        nombre_calle = [c[0] for c in calles if any(abs(sg[0] - q[0]) < 1e-6 and abs(sg[1] - q[1]) < 1e-6 for q in c[1])][:1]
        basura.append({"i": k, "tipo": r["tipo"], "de": [round(x, 1), round(-y, 1)], "a": [round(nx_, 1), round(-ny_, 1)], "calle": nombre_calle[0] if nombre_calle else "", "metros": round(hol, 1)})

    # ---- salida ----
    pr_game = [[[round(q[0], 2), round(-q[1], 2)] for q in pl] for pl in pr_polis]
    pas_game = [{"nombre": p["nombre"], "ancho": p["ancho"], "pts": [[round(q[0], 1), round(-q[1], 1)] for q in p["pts_m"]]} for p in pasajes]
    sal = {
        "version": "sin-google-2", "generado_con": "herramientas/generar_barrio_sin_google.py", "semilla": SEMILLA,
        "perimetro": [[round(p[0], 2), round(-p[1], 2)] for p in P],      # [x este, z sur] (el juego usa z hacia el sur)
        "sedeno": leer_json("activos/fuentes/osm-sedeno.json")["pts_lonlat"],
        "pasajes": pas_game,
        "humedal": [[round(q[0], 1), round(-q[1], 1)] for q in humedal],
        "osm_idx": osm_idx, "basura": basura, "pr": pr_game, "relleno": relleno, "arboles": arboles,
        "stats": {"osm_reales_dentro": len(osm_idx), "pr_dentro": len(pr_polis), "pr": st_pr, "pasajes_osm_agregados": len(pasajes), "extremos_conectados": conectados[0],
                  "relleno_calle": stats["calle"], "relleno_campamento": stats["camp"], "rechazos": stats["rech"], "arboles": len(arboles), "arboles_vegetacion": len(veg), "basura_movida": len(basura)},
        "procedencia": {
            "perimetro": "Poligono de la Cooperativa (activos/norte-maps-datos.js) al norte y oeste; Av. Pedro Aguirre Cerda y Sedeño de OpenStreetMap (ODbL); recta provisional NE sin fuente (decision de Jose, ajustable)",
            "pasajes": "OpenStreetMap (ODbL), vias con nombre que no estaban en el archivo de datos (consulta Overpass 2026-12-09)",
            "huellas_reales": "Plan Regulador Comunal de Valdivia (pr.dwg), I. Municipalidad de Valdivia, licencia de reutilizacion SIN CONFIRMAR; corridas en bloque para quedar a 1,8-2,1 m de la calzada (regla del agente); mas edificios de OpenStreetMap (ODbL)",
            "relleno": "Inventado por regla con semilla fija (este script). Sin datos de Google",
            "humedal": "Elipse estilizada inventada por el agente; solo el punto 'humedal' (extremo norte) viene de la Cooperativa. Extension aproximada, NO medida",
            "arboles_borde": "Hileras por regla fuera del perimetro. Sin deteccion en fotos",
            "pendiente": "Medidas del gimnasio, CECOF, almacen y multicancha (en index.html) provienen de la version con datos de Google y siguen igual hasta medirlas de nuevo"},
    }
# Salida: un .js con un objeto (window.NORTE_MAPS_SG). `procedencia` queda DENTRO del archivo para que cualquiera vea de donde sale cada cosa. No se edita a mano: se vuelve a correr este script.
    ruta = os.path.join(RAIZ, "activos/barrio-sin-google.js")
    with open(ruta, "w", encoding="utf-8") as f:
        f.write("// GENERADO por herramientas/generar_barrio_sin_google.py (semilla %d). No editar a mano.\n" % SEMILLA)
        f.write("window.NORTE_MAPS_SG = " + json.dumps(sal, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(json.dumps(sal["stats"], ensure_ascii=False))
    print("area perimetro m2: %.0f" % area(P), "| cobertura huellas+relleno: %.1f %%" % (100 * (sum(area(q) for q in osm_polis + pr_polis) + sum(area([(a, -b) for a, b in r["p"]]) for r in relleno)) / area(P)))
    print("pasajes OSM agregados:", sorted(set(p["nombre"] for p in pasajes)))
    for b in basura: print("basura", b["i"], b["tipo"], b["de"], "->", b["a"], b["calle"], "(estaba a", b["metros"], "m)")
    print("escrito:", ruta, os.path.getsize(ruta), "bytes")

if __name__ == "__main__": main()
