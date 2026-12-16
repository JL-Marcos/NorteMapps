# Procedencia de los datos

Los datos del barrio están en `activos/barrio.js` y se generan con `herramientas/generar_barrio.py` (semilla fija 20261209; sin dependencias). Documento de trabajo: se actualiza cuando cambian las fuentes.

| Dato | Fuente | Estado |
|---|---|---|
| Perímetro: norte y oeste | Polígono del mapa de la Cooperativa (My Maps), ya en `activos/norte-maps-datos.js` | Propio/Cooperativa |
| Perímetro: este y sur | Av. Pedro Aguirre Cerda y calle Sedeño, de OpenStreetMap (ODbL) | OSM |
| Perímetro: recta del noreste (de (237, −5) a Locomoción) | Sin fuente; la trazó el agente y José la aprobó como provisoria | Provisorio |
| Calles | OpenStreetMap (ODbL), ya en `activos/norte-maps-datos.js`, más Sedeño | OSM |
| 198 huellas de casas | Plan Regulador Comunal de Valdivia, `pr.dwg`, I. Municipalidad de Valdivia (https://www.munivaldivia.cl/doctos/plan_regulador/, descargado el 9-dic-2026, SHA-256 `75a2653d…bb1dad`) | **Licencia de reutilización sin confirmar** (se consulta al profesor) |
| 22 edificios con nombre o tipo | OpenStreetMap (ODbL) | OSM |
| ~521 casas de relleno | Inventadas por regla con semilla fija (hileras a ambos lados de cada calle; zona de campamento al norte) | Invención del agente |
| Humedal | Elipse estilizada; solo el punto «humedal» (extremo norte) viene de la Cooperativa. La extensión (210 × 124 m) es una elección del agente, **no medida** | Estilizado |
| Árboles del borde | Hileras por regla fuera del perímetro | Regla |
| Calle Santiago | OpenStreetMap (vía 103416555) | OSM |

## Lo que se quitó del código
Ya no hay forma de activarlo: 190 casas leídas de la foto satelital · 50 casas del campamento ubicadas por un borde trazado en foto · 29 casas junto a 5 pasajes trazados a ojo · los 5 pasajes · polígono del humedal medido en foto · borde de árboles detectado por color en foto · 576 casas de relleno anteriores · polígono de 47 vértices trazado sobre la foto. Siguen en el historial de git (etiqueta `respaldo-pre-sin-google`).

## Lo que viene de la versión anterior (estimaciones, pendientes de rectificar)
- Medidas del gimnasio (30,3 × 22,1 m) y del CECOF (22 × 10,5 m): leídas de la imagen satelital.
- Polígono del pasto (`POLI_PASTO`) y posición de la multicancha: medidos o estimados sobre el mapa referencial.
- Segundo parque de juegos «detrás del CECOF y el gimnasio»: ubicado desde una foto de `referencias/` cuyo origen no está registrado.
- Fachadas del gimnasio y el CECOF: referencia visual de capturas de Street View.
- 20 de las 50 casas del campamento anterior quedaban fuera del perímetro nuevo; la zona de campamento nueva es una regla (al norte, lejos de las calles) y su ubicación exacta no sale de ninguna fuente.

## No verificado
- Fluidez (fps) en el teléfono. En Edge sin GPU solo se midieron lógica y triángulos.
- Que el plan regulador sea reutilizable.

## Ajustes del 9-dic (noche), según el recorrido de José
- **Triángulo del gimnasio y el CECOF** (Isabel Rodas en curva, Chuquicamata y Antofagasta): reservado sin casas con el trazado de los ejes de las calles. El lado exterior de la curva conserva sus casas. Regla del agente.
- **Huerta:** reservado un círculo de 14 m alrededor del punto «huerta» (queda en la misma posición que en la versión anterior).
- **Pasajes:** 28 tramos de OpenStreetMap; cada extremo se prolonga hasta la calle o pasaje más cercano si queda a 16 m o menos (36 extremos conectados). Se agregan 4 vías sin nombre de OpenStreetMap (unclassified/service). El nombre se pinta en el pasaje si el tramo mide 14 m o más.
- **Franja de la avenida junto a la cancha:** entre 9 y 48 m del eje de la Av. Pedro Aguirre Cerda, de y = −335 a −205 m desde el gimnasio, no se ponen casas de relleno y se plantan árboles. Límites ESTIMADOS por el agente a partir de lo que dictó José; falta confirmar cuáles casas son.
- **Vegetación:** 86 árboles por regla (franja de la avenida y anillo de 45 m alrededor del humedal estilizado, donde no hay casas ni calles).
- **Basura:** 7 puntos de reciclaje a más de 10 m de la calzada se acercan a 3 m del borde de la calle más cercana (regla del agente; `?basuracalle=orig` los deja donde estaban). No cambia el archivo de la Cooperativa.
- **Árbol rojo (decisión de José, 9-dic):** queda a 3 m del montón de basura más cercano al carrito (285,6; 189,7 m) y lo acompaña un árbol verde de copa redonda a 3 m. `?arbolrojo=orig` lo deja junto al carrito.

## Parámetros de URL para probar (9-dic)
`?vereda=no` · `?basuracalle=orig` · `?arbolrojo=orig` · `?sat=2` (por defecto desde el 14-dic; `?sat=1` = colores como antes) · `?nieblak=1.5` (niebla más lejos; más casas dibujadas) · `?atardecer=0.5` · `?sinniebla=1`.
