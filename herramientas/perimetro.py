import json, math
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon as MP
S = "C:/Users/kothy/AppData/Local/hermes/profiles/asistente-rxi/cache/scratch/"
N = "C:/Lab/Proyectos/Activos/Universidad Gabriela Mistral/ugm/Ramos Semestre I/XR e instalaciones Inmersivas/NorteMapps/"
d = open(N + "activos/norte-maps-datos.js", encoding="utf-8").read()
j = json.loads(d[d.index("{"):d.rindex("}") + 1]); o = j["origen"]; R = 6371008.8
m = lambda lon, lat: ((lon - o["lon"]) * math.pi / 180 * R * math.cos(math.radians(o["lat"])), (lat - o["lat"]) * math.pi / 180 * R)
def ar(p): return abs(sum(p[a][0] * p[a - 1][1] - p[a - 1][0] * p[a][1] for a in range(len(p)))) / 2
yel = [m(*p) for p in j["territorio"]]
html = open(N + "index.html", encoding="utf-8").read(); i = html.index("var TERR_NUEVO_M = "); k = html.index("];", i)
red = [(p[0], -p[1]) for p in json.loads(html[html.index("[", i):k + 1])]
r = json.load(open(S + "dwg-out/osm_barrio.json"))
sed = []; av = []
for el in r["elements"]:
    t = el.get("tags", {}); g = el.get("geometry")
    if not g: continue
    nm = t.get("name", "")
    if nm.startswith("Sede") and "highway" in t: sed.append([m(q["lon"], q["lat"]) for q in g])
    if nm == "Pedro Aguirre Cerda" and t.get("highway") == "trunk": av.append([m(q["lon"], q["lat"]) for q in g])
# Sedeño: ordenar de oeste a este
pts = [q for w in sed for q in w]
pts.sort(key=lambda q: q[0])
W, J = pts[0], pts[-1]
print("Sedeño: extremo oeste (%.0f, %.0f), extremo este/cruce avenida (%.0f, %.0f)" % (W + J))
loc = [m(p["lon"], p["lat"]) for p in j["puntos"] if (p.get("nombre") or "") == "Locomoción" or "ocomo" in (p.get("nombre") or "")][0]
print("Locomoción: (%.0f, %.0f)" % loc)
# puntos de la avenida (todas las calzadas) entre el cruce con Sedeño y Locomoción: tomar los de la calzada oeste (menor x para igual y)
ap = sorted([q for w in av for q in w if J[1] - 20 <= q[1] <= loc[1] + 20], key=lambda q: q[1])
oeste = []
for q in ap:
    if not oeste or q[1] - oeste[-1][1] > 25:
        oeste.append(q)
    elif q[0] < oeste[-1][0] and abs(q[1] - oeste[-1][1]) < 25 and abs(q[0] - oeste[-1][0]) < 60: oeste[-1] = q
print("puntos de la avenida (calzada oeste) usados:", len(oeste))
# parte del amarillo: camino por el norte desde el vértice más cercano a W hasta el más cercano al NE (237,-5)
def cerca(P, pt): return min(range(len(P)), key=lambda a: math.hypot(P[a][0] - pt[0], P[a][1] - pt[1]))
iw = cerca(yel, (-370, -222)); ine = cerca(yel, (237, -5))
n = len(yel)
def camino(a, b, paso):
    out = [a]
    while out[-1] != b: out.append((out[-1] + paso) % n)
    return out
c1 = camino(iw, ine, 1); c2 = camino(iw, ine, -1)
norte = c1 if max(yel[a][1] for a in c1) > max(yel[a][1] for a in c2) else c2
print("vértices del amarillo usados por el norte:", len(norte), "de", n)
perim = [yel[a] for a in norte]
# del NE del amarillo a Locomoción (recta provisional), bajar por la avenida hasta el cruce con Sedeño, volver por Sedeño hasta el extremo oeste
perim += [(loc[0] + 12, loc[1] + 25)]
perim += [(q[0] + 14, q[1]) for q in sorted(oeste, key=lambda q: -q[1])]
perim += [J] + [q for q in sorted(pts, key=lambda q: -q[0])]
perim += [yel[iw]]
print("area del perímetro propuesto: %.0f m2 | amarillo %.0f | 47 vértices %.0f" % (ar(perim), ar(yel), ar(red)))
json.dump(perim, open(S + "dwg-out/perimetro_propuesto.json", "w"))
fig, ax = plt.subplots(figsize=(11, 10))
ax.add_patch(MP(yel, closed=True, fc=(1, 1, 0, 0.25), ec="orange", lw=1.5))
ax.add_patch(MP(red, closed=True, fill=False, ec="red", lw=1, ls="--"))
ax.add_patch(MP(perim, closed=True, fill=False, ec="blue", lw=2.5))
for e in j["edificios"]:
    if e.get("real"):
        p = [m(*q) for q in e["pts"]]
        ax.add_patch(MP(p, closed=True, fc="purple" if ar(p) > 600 else "gray", ec="none", alpha=0.6))
for w in av:
    ax.plot([q[0] for q in w], [q[1] for q in w], color="green", lw=1.5)
for w in sed:
    ax.plot([q[0] for q in w], [q[1] for q in w], color="navy", lw=2.5)
H = [[-59.0,325.4],[-50.8,312.0],[-42.6,301.8],[-34.2,291.7],[-24.8,272.7],[-13.0,247.4],[-0.4,232.7],[12.0,234.3],[27.0,246.6],[43.6,263.0],[58.6,275.5],[71.0,287.2],[82.5,301.0]]
ax.plot([p[0] for p in H], [-p[1] for p in H], "g-", lw=4)
for nom, p in [(p.get("nombre") or p.get("id"), m(p["lon"], p["lat"])) for p in j["puntos"]]:
    ax.plot(*p, "k.", ms=5); ax.text(p[0] + 4, p[1] + 4, str(nom), fontsize=7)
ax.text(W[0] + 10, W[1] - 25, "Sedeño", color="navy", fontsize=10)
ax.text(120, -430, "Av. Pedro Aguirre Cerda ->", color="green", fontsize=9, rotation=55)
ax.annotate("N", xy=(-380, 215), xytext=(-380, 150), arrowprops=dict(arrowstyle="->", lw=2), fontsize=14, ha="center")
ax.annotate("E", xy=(-300, 130), xytext=(-380, 130), arrowprops=dict(arrowstyle="->", lw=2), fontsize=14, va="center")
ax.set_xlim(-420, 620); ax.set_ylim(-620, 260); ax.set_aspect("equal"); ax.grid(alpha=0.2)
ax.set_title("Azul grueso = perímetro propuesto (Locomoción - avenida - Sedeño - oeste). Amarillo = datos. Rojo discontinuo = 47 vértices", fontsize=9)
fig.savefig(S + "dwg-out/perimetro_propuesto.png", dpi=80, bbox_inches="tight")
print("png:", S + "dwg-out/perimetro_propuesto.png")
