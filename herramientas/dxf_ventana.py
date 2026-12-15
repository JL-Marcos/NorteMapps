import sys, json, math, collections
src, out, R = sys.argv[1], sys.argv[2], float(sys.argv[3])

# UTM 18S (WGS84) del gimnasio
def utm(lat, lon, zona=18):
    a = 6378137.0; f = 1 / 298.257223563; k0 = 0.9996
    e2 = f * (2 - f); ep2 = e2 / (1 - e2)
    lat_r = math.radians(lat); lon0 = math.radians(-183 + 6 * zona)
    N = a / math.sqrt(1 - e2 * math.sin(lat_r) ** 2)
    T = math.tan(lat_r) ** 2; C = ep2 * math.cos(lat_r) ** 2; A = math.cos(lat_r) * (math.radians(lon) - lon0)
    M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * lat_r - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * math.sin(2 * lat_r)
             + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * math.sin(4 * lat_r) - (35 * e2 ** 3 / 3072) * math.sin(6 * lat_r))
    x = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T ** 2 + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000
    y = k0 * (M + N * math.tan(lat_r) * (A ** 2 / 2 + (5 - T + 9 * C + 4 * C ** 2) * A ** 4 / 24 + (61 - 58 * T + T ** 2 + 600 * C - 330 * ep2) * A ** 6 / 720)) + 10000000
    return x, y

GX, GY = utm(-39.8062214, -73.2206091)
print("gimnasio UTM18S", round(GX), round(GY))

capas = collections.defaultdict(lambda: {"n_total": 0, "n_ventana": 0, "tipos": collections.Counter()})
ents = []     # entidades dentro de la ventana
sec = None; cur = None; poly = None

def en_ventana(pts):
    return any(abs(x - GX) <= R and abs(y - GY) <= R for x, y in pts)

def cerrar():
    global cur
    if cur is None: return
    tipo, capa, pts, cerrada, extra = cur
    cur = None
    if tipo in ("VERTEX", "SEQEND"):
        return
    registrar(tipo, capa, pts, cerrada, extra)

def registrar(tipo, capa, pts, cerrada, extra):
    c = capas[capa]; c["n_total"] += 1
    if pts and en_ventana(pts):
        c["n_ventana"] += 1; c["tipos"][tipo] += 1
        ents.append({"t": tipo, "c": capa, "p": [[round(x - GX, 2), round(y - GY, 2)] for x, y in pts], "z": extra.get("z"), "cerr": cerrada, "txt": extra.get("txt")})

with open(src, encoding="latin-1") as f:
    pend_poly = None
    while True:
        a = f.readline()
        if not a: break
        b = f.readline()
        if not b: break
        c = a.strip(); v = b.rstrip("\r\n")
        if c == "0":
            if v == "ENDSEC":
                if cur: cerrar()
                if pend_poly: registrar(*pend_poly); pend_poly = None
                sec = None; continue
            if sec == "ENTITIES":
                if v == "VERTEX" and pend_poly is not None:
                    if cur: cerrar()
                    cur = ["VERTEX", None, [], False, {}]
                    continue
                if v == "SEQEND":
                    if cur: cerrar()
                    if pend_poly: registrar(*pend_poly); pend_poly = None
                    cur = ["SEQEND", None, [], False, {}]
                    continue
                if cur and cur[0] == "VERTEX":
                    if cur[2]: pend_poly[2].extend(cur[2])
                    cur = None
                elif cur:
                    if cur[0] == "POLYLINE":
                        pend_poly = [cur[0], cur[1], [], cur[3], cur[4]]; cur = None
                    else:
                        cerrar()
                cur = [v, None, [], False, {}]
                continue
            continue
        if c == "2" and sec is None and v in ("ENTITIES", "BLOCKS", "HEADER", "TABLES", "OBJECTS", "CLASSES"):
            sec = v; continue
        if sec == "ENTITIES" and cur is not None:
            if c == "8":
                cur[1] = v
            elif c == "10":
                try: cur[2].append([float(v), None])
                except: pass
            elif c == "20" and cur[2] and cur[2][-1][1] is None:
                try: cur[2][-1][1] = float(v)
                except: pass
            elif c == "30" and cur[0] in ("LWPOLYLINE", "TEXT", "INSERT"):
                pass
            elif c == "70" and cur[0] in ("LWPOLYLINE", "POLYLINE"):
                try: cur[3] = bool(int(v) & 1)
                except: pass
            elif c == "1" and cur[0] == "TEXT":
                cur[4]["txt"] = v
            elif c == "38" or (c == "30" and cur[0] == "3DFACE"):
                try: cur[4]["z"] = float(v)
                except: pass
    # normalizar puntos
    # (los puntos se guardaron como [x, y]; convertir en tuplas, descartando incompletos)

# post-proceso: ya registrados con listas [x,y]; nada más

json.dump({"gim": [GX, GY], "R": R, "capas": {k: {"n_total": v["n_total"], "n_ventana": v["n_ventana"], "tipos": dict(v["tipos"])} for k, v in capas.items()}, "ents": ents},
          open(out, "w", encoding="utf-8"), ensure_ascii=False)
for k, v in sorted(capas.items(), key=lambda kv: -kv[1]["n_ventana"])[:30]:
    print(k, v["n_total"], v["n_ventana"], dict(v["tipos"]))
