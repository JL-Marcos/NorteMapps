import json, math, collections
S = "C:/Users/kothy/AppData/Local/hermes/profiles/asistente-rxi/cache/scratch/"
N = "C:/Lab/Proyectos/Activos/Universidad Gabriela Mistral/ugm/Ramos Semestre I/XR e instalaciones Inmersivas/NorteMapps/"
P = json.load(open(S + "dwg-out/perimetro_propuesto.json"))
B = json.load(open(S + "dwg-out/pr_ventana.json", encoding="utf-8"))["ents"]
def dentro(x, y, poly):
    c = False
    for a in range(len(poly)):
        x1, y1 = poly[a]; x2, y2 = poly[a - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c
def cen(p): return (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))
def ar(p): return abs(sum(p[a][0] * p[a - 1][1] - p[a - 1][0] * p[a][1] for a in range(len(p)))) / 2
edif = [e["p"] for e in B if e["c"] == "OBRA-EDIFICACIONES" and e["t"] == "LWPOLYLINE" and len(e["p"]) >= 3 and dentro(*cen(e["p"]), P)]
pred = [e["p"] for e in B if e["c"] == "PREDIO" and e["t"] == "LWPOLYLINE" and len(e["p"]) >= 3 and dentro(*cen(e["p"]), P)]
man = [e["p"] for e in B if e["c"] == "OBRA-MANZANAS" and e.get("p") and len(e["p"]) >= 3 and dentro(*cen(e["p"]), P)]
print("dentro del perimetro propuesto: edificios", len(edif), "| predios", len(pred), "| manzanas", len(man))
a = sorted(ar(p) for p in edif); print("  edificios area m2: min %.0f mediana %.0f p90 %.0f max %.0f" % (a[0], a[len(a) // 2], a[int(len(a) * .9)], a[-1]))
b = sorted(ar(p) for p in pred); print("  predios area m2: min %.0f mediana %.0f p90 %.0f max %.0f" % (b[0], b[len(b) // 2], b[int(len(b) * .9)], b[-1]))
# predios sin edificio (ningun centro de edificio dentro del predio)
ec = [cen(p) for p in edif]
sin = [p for p in pred if not any(dentro(x, y, p) for x, y in ec)]
con = len(pred) - len(sin)
print("  predios con edificio:", con, "| sin edificio:", len(sin))
sa = sorted(ar(p) for p in sin)
if sa: print("  predios SIN edificio area: mediana %.0f, p25 %.0f, p75 %.0f, p90 %.0f; <=400 m2: %d; 100-400 m2: %d" % (sa[len(sa) // 2], sa[len(sa) // 4], sa[3 * len(sa) // 4], sa[int(len(sa) * .9)], len([v for v in sa if v <= 400]), len([v for v in sa if 100 <= v <= 400])))
# edificios del juego (OSM reales y relleno) dentro del perimetro
d = open(N + "activos/norte-maps-datos.js", encoding="utf-8").read()
j = json.loads(d[d.index("{"):d.rindex("}") + 1]); o = j["origen"]; R = 6371008.8
m = lambda lon, lat: ((lon - o["lon"]) * math.pi / 180 * R * math.cos(math.radians(o["lat"])), (lat - o["lat"]) * math.pi / 180 * R)
gj = [(e.get("real"), cen([m(*q) for q in e["pts"]])) for e in j["edificios"]]
print("edificios del archivo del juego dentro del perimetro: reales(OSM)", len([1 for r, c in gj if r and dentro(*c, P)]), "| relleno", len([1 for r, c in gj if (not r) and dentro(*c, P)]))
# densidad: huellas por manzana
print("manzanas: area mediana %.0f m2" % sorted(ar(p) for p in man)[len(man) // 2])
# distribucion espacial: predios sin edificio por cuadrante
cuad = collections.Counter()
for p in sin:
    x, y = cen(p); cuad[("E" if x > 0 else "O") + ("N" if y > -250 else "S")] += 1
print("predios sin edificio por cuadrante:", dict(cuad))
json.dump({"predios_sin": [[[round(q[0], 2), round(q[1], 2)] for q in p] for p in sin],
           "edificios": [[[round(q[0], 2), round(q[1], 2)] for q in p] for p in edif],
           "predios": [[[round(q[0], 2), round(q[1], 2)] for q in p] for p in pred]}, open(S + "dwg-out/pr_en_perimetro.json", "w"))
