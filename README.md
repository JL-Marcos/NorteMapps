# NorteMapps

José Luis Marcos Silva · Realidades Extendidas y Experiencias Inmersivas · UGM · 2026

## 1 · Qué es

NorteMapps es una cartografía narrativa navegable de «La Norte Maps», proyecto de la Cooperativa de Relatos en la población Norte Grande (Valdivia). En vez de leer los relatos como archivos sueltos (murales, Instagram, documentos), el visitante recorre un mapa 3D del barrio en el navegador, recoge cassettes con relatos reales en audio, los guarda en una radio y reconstruye el mural pintado en el gimnasio. Está pensado para niñas, niños y jóvenes que participaron en las actividades de la Cooperativa, y para artistas e investigadores interesados en metodologías participativas (usuarios identificados en la Solemne 1). No requiere visor.

- Palabra que busco transmitir: **explorar** (el visitante recorre el barrio, descubre los cassettes y los relatos del territorio; la cartografía es el medio, la exploración es la experiencia).
- Frase del MVP: «una persona entra en mi escena, explora el barrio y siente curiosidad por lo que puede realizar y qué pasa si cumple la misión.»

## 2 · Cómo se usa

- Enlace a la escena: https://jl-marcos.github.io/NorteMapps/
- Dispositivo pensado: computador con mouse y teclado (principal). También funciona en teléfono: probado en un Huawei Y9s (Android, navegador Opera) y en un iPhone 17 (iOS 26.3, Safari). El joystick en pantalla camina y arrastrar el dedo mira; además, la vista se ajusta al mover el teléfono (el giroscopio), lo que da una interactividad con el mundo real. Eso lo notó el usuario del iPhone; en el código viene de `look-controls` de A-Frame, que trae ese seguimiento activado por defecto en móviles (documentación de A-Frame 1.7.0, propiedad `magicWindowTrackingEnabled`). En iOS la API de orientación del dispositivo pide permiso al usuario (MDN, `DeviceOrientationEvent.requestPermission()`). No comprobé yo si el Huawei también lo usa.
- Al entrar: el visitante aparece dentro de la radio (CECOF). Un tutorial le pide tocar el cassette de la mesa, tocar la radio para guardarlo y salir por la puerta marcada SALIDA. Junto a esa puerta, un cartel avisa que hay que traer los relatos a la radio para abrir la función del gimnasio.
- Afuera: recorre el barrio y toca los cassettes (2 a 6 clics, según el relato) para llevarlos en la mano. Mientras los lleva puede escucharlos en el **reproductor portátil** (abajo, al centro). Al tocar la radio los deposita y se enciende un punto verde en el mural del gimnasio. El botón **CC** activa los subtítulos de los relatos.
- Dentro de la radio, los relatos depositados quedan en la **repisa** y se escuchan al tocarlos. Con los 9 relatos reunidos se desbloquea el documental en la pantalla del gimnasio (frente a las gradas).
- Misión secundaria: recoger 5 montones de basura, depositarlos en los contenedores verdes y ver el videoclip «NORTE FLOW» en la pantalla de la cancha, detrás del gimnasio.
- Interacciones con los lugares (sin relato asociado): en El Narigón se toca un cajón y sale una fruta; en el carrito de comida rápida salen papas fritas; los perritos ladran, mueven la cola y echan un corazón; las camas de la huerta se cosechan y se vuelven a plantar; en la cancha se patea una pelota y se puede hacer gol.
- Al sacar un cassette se oye solo, y mientras se lleva uno aparece una baliza amarilla sobre la puerta del CECOF. Si se saca otro cassette mientras suena un relato, el que suena **no se corta**: el nuevo espera y empieza cuando el anterior termina.
- **Colectivo:** al tocar el auto estacionado del medio, junto al cassette de Locomoción (lleva un rombo amarillo), el visitante viaja sentado en el colectivo, con un conductor al volante, mirando alrededor, por la avenida Pedro Aguirre Cerda y la calle Chuquicamata hasta El Narigón (≈ 605 m, a unos 50 km/h). El botón «Llegar ahora» o la tecla Esc lo bajan antes; al llegar, un aviso dice que el CECOF queda unos 40 m al norte.
- **Vecinos que hablan:** siete figuras con un rombo celeste sobre la cabeza (afuera del CECOF, dentro del gimnasio y junto a los puntos de basura); al tocarlas dicen cuántos relatos faltan o dan una pista de dónde hay basura.
- **Exposición en el gimnasio:** siete fotos (taller, mural e inauguración del mapa) en atriles con luz puntual, con las caras difuminadas.
- **Multicancha:** tiene reja azul con una puerta; en el arco hay un portero que se mueve y ataja.
- El barrio está vivo: 20 personas, colectivos, un bus y perritos que se mueven; hay dos parques de juegos (junto al carrito y detrás del CECOF y el gimnasio).
- Límite del mapa: el visitante no puede alejarse del barrio. El territorio incluye el humedal completo, el campamento del norte y la avenida Pedro Aguirre Cerda hasta pasado el relato de Locomoción; una pared invisible lo detiene a unos 8 m del borde y una niebla cubre la distancia y se abre a medida que recoge relatos.
- Controles: W A S D y mouse (computador); joystick y arrastre del dedo (teléfono). Botón «Reiniciar» para volver a empezar; botón de pantalla completa (abajo a la derecha).

## 3 · Cómo está hecha

- Herramientas: A-Frame 1.7.0 (WebXR declarativo) con componentes propios en JavaScript dentro de `index.html`; publicado en GitHub Pages con HTTPS. Transcripciones con faster-whisper 1.2.1 (licencia MIT, según los metadatos del paquete instalado).
- Archivos que usé:

| Archivo | Qué es | Origen | Licencia |
|---|---|---|---|
| `index.html` | Escena y componentes | Escrito con un agente de código (Claude, vía Hermes) a partir de mis indicaciones | Obra del proyecto, sin material de terceros |
| A-Frame 1.7.0 (no está en el repo; se carga desde `aframe.io/releases/1.7.0/`) | Librería | aframe.io | MIT (verificado en el archivo LICENSE del código fuente) |
| `activos/radio.glb` | Modelo 3D de la radio | Generado con Claude (IA) a pedido mío; los metadatos del archivo indican que se construyó por código con la librería trimesh | Sin licencia de terceros. Anthropic asigna al usuario sus derechos sobre los resultados («we assign to you all of our right, title, and interest—if any—in Outputs», Condiciones del consumidor, §4) |
| `activos/texturas/panel.jpg`, `pared-gimnasio.jpg`, `piso-gimnasio.jpg`, `repisa.png` | Texturas de las salas | Generadas en Vizcom con mi cuenta de estudiante (Education); optimizadas a 512 px (la repisa, 1024 px) | Vizcom: conservo la propiedad de los diseños generados con una cuenta Education, pensada para uso académico y no comercial; Vizcom puede usar los diseños para mejorar sus servicios (Términos de servicio, §3.2, consultados el 16-nov-2026) |
| `activos/golpe.mp3`, `activos/campana.mp3` | Sonidos cortos de clic y de soltar el cassette | Entregados por el profesor | Licencia por confirmar |
| `activos/gimnasio.mp3`, `cecof.mp3`, `huerta.mp3`, `perritos.mp3`, `cancha.mp3`, `comida-rapida.mp3`, `locomocion.mp3`, `radio.mp3`, `casas.mp3` | Los 9 relatos en audio | Cooperativa de Relatos | Uso autorizado: soy integrante de la Cooperativa y tengo su autorización para trabajarlos |
| `activos/basura-recoger.mp3`, `activos/basura-depositar.mp3` | Sonidos de la misión de basura (uno corto, otro largo) | Grabación vocal hecha por mí (me la pasé por WhatsApp); el agente la convirtió a MP3 mono | Obra mía, sin material de terceros |
| `activos/exposicion/exp-1.jpg` … `exp-7.jpg` | Siete fotos de la exposición del gimnasio (taller, mural, inauguración del mapa), reducidas a 1024 px | Cooperativa de Relatos; las **caras están difuminadas** (los originales sin difuminar no están en el repo) | Uso en el proyecto autorizado como integrante; el permiso de las personas retratadas lo estoy confirmando con la Cooperativa (**por confirmar**) |
| `activos/mural/mural-completo.jpg` | Foto del mural «NORTE MAPS» del gimnasio | Cooperativa de Relatos | Uso autorizado (integrante de la Cooperativa) |
| `activos/mural/mural-completo recortado.jpg` | Recorte de la foto anterior, sin el suelo ni la pared superior; es el que se ve en la escena | Lo recorté yo (corte exacto desde la fila 375, sin cambiar la escala) | Igual que la foto original |
| `activos/ambiente-avenida.mp3` | Sonido ambiente de una avenida, que se oye en la calle y se corta dentro de las salas | Lo grabé yo con mi celular Huawei (el archivo me llegó como `WhatsApp Audio 2026-12-02 at 13.58.32`); el agente lo convirtió a MP3 mono (0,8 MB) y lo preparó para repetirse sin salto | Obra mía, sin material de terceros |
| `activos/norte-maps-datos.js` | Puntos, calles y territorio | Google My Maps de la Cooperativa; edificios © colaboradores de OpenStreetMap | Edificios: ODbL. Puntos, calles y territorio: de la Cooperativa de Relatos, de la que soy integrante (uso autorizado) |
| `activos/transcripciones/*.json` (los 9 relatos), más `radio.txt` y `radio.vtt` | Subtítulos y transcripción de los relatos | Texto corregido a mano por mí; los tiempos, palabra por palabra, los calculó el agente con faster-whisper (modelo `small`) y un script propio de alineación (`herramientas/subtitulos/`, fuera del repo) | El texto es el relato de la Cooperativa (uso autorizado). Whisper (OpenAI): código con licencia MIT; el modelo `small` usado a través de faster-whisper está publicado con licencia MIT (conversión de Systran) a partir de `openai/whisper-small` (Apache-2.0), según sus fichas en Hugging Face (consultadas el 18-nov-2026). Los textos del repo son los que corregí a mano, no la salida directa del modelo |
| Sonidos de las interacciones (fruta, ladridos, papas, cosecha, pelota) | Se oyen al tocar los lugares del barrio | Generados por código en el navegador (Web Audio); no hay archivos | Sin material de terceros |
| Imágenes de referencia (capturas de calle y fotogramas del documental «Norte Flow») | Las usé para darle forma a casas, rejas, el CECOF, el gimnasio, el jardín infantil y los patios | Material de terceros; las miré, pero no están en el repo ni en la escena | No se redistribuyen |
| Videoclip «NORTE FLOW» | Se abre desde la pantalla de la cancha | Escuela Documentales de Barrio, YouTube: https://youtu.be/nb0cvkEZ2zg?t=567 (desde 9:27) | Se incrusta desde YouTube, no se aloja aquí |
| Documental | Se abre desde la pantalla del gimnasio | YouTube: https://youtu.be/S1ep6XOCqaQ | Se incrusta desde YouTube, no se aloja aquí |

- El resto (calles, edificios, árboles, arbustos, humedal, vehículos, personas, perritos, juegos, rejas, cielo, casas, el rayado y los arcos del gimnasio) se genera por código; no hay archivos de imagen ni de modelo para ellos.
- Peso de `activos/`: ≈ 36,2 MB, de los cuales ≈ 33,3 MB son los 9 relatos. Es mucho mayor que los 5 MB que sugiere la guía de la Sesión 8 (ver sección 7).

## 4 · Decisiones

- **Escala 1:5** con altura de cámara proporcional: a escala 1:1 el barrio se sentía enorme.
- **Cassette como unidad de relato**: se extrae con clics, se lleva en la mano, se escucha con el reproductor portátil y se guarda en la radio. El video (documental) solo se desbloquea al depositar los 9 relatos en la radio.
- **Parte clave de mi proyecto (criterio A3): el origen, es decir, la radio y el tutorial que ocurre dentro de ella.** El visitante parte en la radio, donde están los relatos y donde el tutorial le muestra la mecánica (tomar el cassette, dejarlo en la radio, salir). Ahí la propuesta de emisión queda relativamente clara: al dejar un relato en la radio aparece la posibilidad de juntar los otros y ver qué sucede. Esa es la apuesta y la intención de la experiencia. Lo elegí porque en el origen se determina la misión y de ahí se abre el mundo abierto que he venido desarrollando; y el hecho de que los relatos estén distribuidos por el mapa es lo que genera la sensación de **explorar**.
- **Gimnasio y CECOF** modelados con la forma medida sobre imágenes de referencia; puertas por fuera de la cara a la calle y salas cerradas, con el tamaño del volumen exterior (el gimnasio mide 22,1 × 30,3 m). Las alturas son estimadas. Después de ver fotos de la calle les di aspecto de lugar y no de caja: el gimnasio como galpón de zinc con techo a dos aguas quebrado, y el CECOF como casa baja de tablas blancas con techo rojo.
- **Interior del gimnasio (decisión mía):** recorté el mural para que solo esté lo que corresponde y lo puse hacia el lado de las gradas; marqué una cancha mixta de fútbol y básquetbol, con dos arcos de fútbol en el suelo y dos aros desde la pared; la puerta de entrada está cerca de las gradas y el muro de la pantalla tiene dos puertas, «baño» y «camarín» (solo decorativas).
- **Luz, sonido y materiales** (apoyan «explorar»): luz focal sobre la radio, la repisa y el mural, para guiar la mirada; el golpe al tocar el cassette y la campana al depositarlo son sonidos posicionales; texturas de panel y de piso en las salas, graficas simples como dialogo con el usuario específico.
- **Los relatos acompañan al visitante (decisión)**: la idea original era que el visitante portara algo como una grabadora. Por eso los relatos no son posicionales: se escuchan desde el reproductor portátil que lleva consigo, o desde la radio y la repisa. Los sonidos de las interacciones con los lugares sí son posicionales.
- **Texturas con Vizcom** para dar carácter a las salas sin aumentar el peso.
- **Ambientación** (humedal con totora, vegetación del borde, casas de colores con techo a dos aguas, rejas y panderetas en los frentes, chimeneas y parabólicas, colectivos y un bus que circulan, autos estacionados, personas y perritos, multicancha, carrito de comida rápida, almacén «El Narigón», dos parques de juegos) para que el mapa no se sintiera vacío. Las posiciones se calibraron con los íconos del mapa referencial; varias son estimadas.
- **Detalles de patio y vegetación (decisión mía, a partir de mis fotos de referencia):** árboles de formas distintas (copa redonda y cipreses, además de los conos), uno de hojas rojo oscuro junto al carrito, arbustos, setos, leña con lona azul tras las rejas y postes de hormigón. Casi todas las casas del mapa son de relleno inventado (la pantalla de ayuda cuenta 45 reales y 816 de relleno), así que estos patios están inspirados en las fotos, pero no son los patios reales. Se activan por etapas con `?detalles=0` a `3` (ver sección 5).
- **Ventanas y rejas:** las rejas impiden el paso (decisión mía); a las casas tras una pandereta opaca les quité las ventanas que no se verían. Bajé casi todas las casas a un piso y dejé pocas de dos.
- **Patios interiores (decisión mía):** los espacios abiertos entre filas de casas quedan accesibles; no los cierro, porque son parte de explorar.
- **Casas sobre la calle:** el jardín infantil real y la capilla, tal como están en OpenStreetMap, invadían la calzada; recorté solo la esquina que la pisaba y dejé el resto como está.
- **Límite del mapa y niebla (decisión mía; el territorio nuevo lo decidimos con el agente a partir de fotos aéreas):** el territorio pasó de un polígono de 28 a uno de 47 vértices (≈ 215.000 → 292.000 m²) para incluir el humedal completo, el campamento del norte, la avenida con el relato de Locomoción y dos bahías del este cerradas con vegetación. La pared invisible quedó a 8 m del borde (antes ≈ 30 m) y una niebla que se abre con cada relato refuerza «explorar». Los valores no están calibrados. Se pueden volver atrás con `?limite=orig`, `?humedal=orig` y `?campamento=no`.
- **Casas leídas de una foto satelital (decisión mía, ejecutada por el agente):** una captura satelital mostraba cientos de techos en el interior de las manzanas donde los datos solo traían 5 edificios. El agente segmentó los techos claros y colocó 190 casas aproximadas (huella y giro leídos de la foto, altura de relleno), descartando las que pisaban calzadas, edificios existentes o el exterior del territorio. Son aproximadas: la segmentación no distingue casas pegadas ni techos oscuros, y no tracé los pasajes interiores que se ven en la foto (Tierra Amarilla, Visviri, Aguas Blancas). `?casasfoto=no` las quita.
- **Rendimiento con partición (decisión mía):** las casas y los elementos repetidos (árboles, totora, arbustos, chimeneas) se dividen en celdas y no se dibujan cuando están más allá de la niebla. Con niebla normal el peor ángulo que medí queda bajo 50.000 triángulos (sección 5), a costa de más llamadas de dibujo; con la niebla abierta (9 relatos reunidos) el pico en la ruta del colectivo llegó a ≈ 51.800, sobre los 50.000 del compromiso y bajo los 100.000 de la guía de la Sesión 8. No sé si en el Huawei limitan más los triángulos o las llamadas: por eso quedan `?casas=entera`, `?instancias=entera` y `?culling=no` para comparar.
- **Atardecer según los relatos entregados (idea mía, 3-dic; el agente la implementó):** al entrar es de día y, a medida que se entregan cassettes en la radio, la luz va cambiando a un atardecer (cielo, niebla, fondo y las dos luces), con una transición gradual. Las calles se oscurecen un poco con el atardecer para que no se pierda su forma contra el suelo. Con los 8 cassettes entregados el atardecer es completo y se desbloquea el cine. Decidí que termine en atardecer y no en noche para que siga legible. Para pruebas y video: `?atardecer=0.5` fija el avance (de 0 a 1) y `?atardecer=no` lo apaga. La versión con lluvia y charcos en los eriazos es solo una idea, no está hecha.
- **Basureros, minimapa, zona del cassette y piso del colectivo (avisos tuyos, 3-dic; el agente lo implementó):** (1) Los basureros (contenedores verdes) pasaron de 0,7 × 1 m a 1,4 × 1,7 m, con un cartel «BASURERO» arriba que mira siempre al visitante (una textura dibujada en canvas, sin fuente que descargar), una zona de toque invisible más ancha y son sólidos (antes se podía entrar en ellos). La baliza se subió para no tapar el cartel. `?basurero=1` deja el tamaño anterior. (2) El minimapa distingue los relatos: azul con borde blanco = falta, anillo amarillo = lo llevas pero aún no lo dejas en la radio, verde con marca = guardado en la radio; leyenda «faltan / guardados» abajo a la izquierda. (3) Zona de extracción del cassette más grande (confirmado por ti): una caja invisible de 1,2 × 0,9 × 1,2 m alrededor de la mesita también lo recoge; medido con rayos, antes recogían 8 de 24 y ahora 24 de 24, incluso apuntando a 45 cm del cassette. `?zonacassette=1` deja el tamaño anterior y `?zonacassette=2` lo agranda más. (4) El colectivo (cabina del viaje) tiene piso negro y un frente negro bajo el tablero, para no ver el camino por debajo.
- **Auto con aleron y radio (idea tuya, 3-dic; el agente lo implementó):** un auto azul con aleron recorre todas las calles (las 24 de los datos, unidas por cruces y empalmes: un recorrido de unos 10,8 km que cubre las 105 aristas y vuelve al punto de partida, unos 22 minutos a 29 km/h) y lleva la radio encendida: suena desde el auto (posicional, se oye más fuerte cuanto más cerca, y se silencia dentro de las salas). El audio es `activos/maqueta5-auto.mp3`: los primeros 30 s de «maqueta 5» (mono, volumen normalizado, 0,25 s de entrada y 2,5 s de salida para que el bucle no tenga corte). Parte cerca del gimnasio. `?autoradio=no` lo quita; `?autoradio=0.5` baja el volumen. Es una sola malla (1 llamada de dibujo, 212 triángulos). Origen y permiso del audio: no confirmados aquí.
- **Colisión con los vehículos que circulan (decisión mía, no confirmada):** el vehículo frena si estás en su carril unos metros más adelante y toca la bocina si queda muy cerca; si aun así hay contacto (de costado, o corriendo hacia él), te empuja fuera de la carrocería y suena la bocina (sintetizada, dos tonos). No aplica durante el viaje en colectivo ni dentro de las salas. `?colisionautos=no` la desactiva.
- **Los vehículos se esquivan entre sí (aviso tuyo, 3-dic; decisión mía, no confirmada):** (1) Encontré un defecto de origen en los colectivos y el bus: el desplazamiento de carril aplicaba dos veces el signo del sentido de marcha y se cancelaba, así que los que iban y venían por la misma calle compartían carril y se cruzaban de frente. Ahora todos van por la derecha de su sentido; al dar la vuelta en el extremo de su ruta cambian de lado de forma gradual (0,45 s). (2) Cada vehículo frena si hay otro (estacionado o en marcha) delante en su carril o cruzándose, con una zona de frenado que crece con la velocidad y prediciendo 0,6 s hacia adelante; si dos se ven mutuamente, cede el de número mayor. Si uno lleva más de 4 s frenado por otro, pasa 2,5 s sin frenar para que no se trabe nunca. `?esquivar=no` lo desactiva. (3) Los 3 colectivos estacionados junto a la avenida: se comprobó que no pisan ningún carril; además la fila se desplaza sola a lo largo de la avenida si alguna esquina de un auto queda a menos de 3,4 m del eje de cualquier calle (hoy no hace falta: desplazamiento 0). (4) El visitante ya no entra por las puntas de un estacionado (antes solo había un círculo de 1,8 m de radio; el auto mide 4,4 m).
- **Colectivo como pasajero (decisión mía, no confirmada con el profesor):** el viaje es una cámara que sigue la ruta, sin caminar ni colisiones, en lugar de un salto con transición. Me pareció más cercano a «explorar»; queda `?colectivo=no`.
- **Los relatos no se cortan entre sí (decisión mía, pedida por mí al probar):** al sacar un cassette con otro relato sonando, el nuevo espera su turno.
- **Interacciones con los lugares (decididas por mí):** fruta en El Narigón, papas en el carrito, cariño a los perritos, cosechar y plantar en la huerta y una pelota en la cancha. La huerta no da un cassette extra para no cambiar el conteo de 9 relatos.
- **Audio ambiente (decisión mía):** una avenida, ubicada en la zona más poblada cerca de El Narigón; se oye más cerca de ahí y se corta dentro del CECOF y del gimnasio.
- **Publicar por etapas:** antes de cada versión nueva decido qué sube, y la pruebo en mi teléfono para ver si se mantiene la fluidez.
- **Colisión por la huella exacta de cada edificio**, no por círculos, porque con círculos se podía entrar por las esquinas.
- **Pantalla completa de toda la página**, porque con la de A-Frame el video quedaba oculto.
- **Cambios respecto de la Solemne 1**:
  - Prometí 2 a 4 unidades narrativas; el prototipo tiene 8 relatos más el documental y el videoclip.
  - Prometí texto, imagen y audio; el texto alternativo se implementó como **subtítulos y transcripción**: generados con Whisper y **corregidos por mí**. Hoy los 9 relatos están subtitulados (botón CC); algunos pasajes dudosos faltan por revisar de oído (sección 7).
  - Prometí computador como dispositivo principal; se agregó control táctil para teléfono.
  - El hito de «primera prueba de usuario» estaba comprometido para el 21-oct en la Solemne 1. Esa fecha se desplazó: las pruebas en teléfono se hicieron el 4 de noviembre y las del computador el 28 de octubre.

## 5 · Testing

Video del recorrido: https://youtu.be/iBC2ZpKEoyQ (YouTube, no listado)

El video dura 5 min 42 s, más que los 2 a 4 minutos de la guía. Regrabé para acortarlo, pero la escena tiene varias interacciones (tutorial, relatos, reproductor, subtítulos, mural, pantalla, basura, videoclip) y no alcanzaba a mostrarlas todas en menos tiempo. Prioricé mostrar cada interacción.

Quién probó: «PC» lo probó el asistente en un navegador controlado por él (Edge sin tarjeta gráfica: sirve para comprobar lógica, estados e imágenes, **no** la fluidez), sobre las versiones locales que luego se publicaron; no es una prueba de usuario. «Android» lo prueba José en su teléfono. Las primeras pruebas (hasta la Solemne 2) son sobre la versión `37d9044`; la segunda ronda, más abajo, sobre las versiones del 29-nov al 2-dic.

### Abrir el enlace en ventana privada
- Resultado: carga en ventana privada en mi Huawei Y9s (Opera) y también en una pestaña privada en el computador. Además, el asistente comprobó con peticiones HTTP que el enlace sirve la versión `37d9044` con sus 11 recursos principales.
- Ajuste que hice: ninguno.

### Dispositivo elegido
- Resultado: Huawei Y9s con Opera. El joystick y el botón de correr (») funcionan. El botón de correr no acelera tanto como en el computador, pero sirve y se siente más orgánico. En la versión del 4-nov el botón de correr no respondía.
- Ajuste que hice: el botón de correr pasó de `click` a `pointerdown`; con eso funciona en el teléfono.

### Interacciones, una por una

| Interacción | PC (asistente) | Android (José) |
|---|---|---|
| Tutorial: cassette → radio → salida | Probado: los tres estados y la salida | Funciona: se completa |
| Puertas de las dos salas (entrar y salir) | Probado | Funciona |
| Extraer un cassette con clics | Probado en sesiones anteriores | Funciona |
| Depositar en la radio y encender el punto del mural | Probado | Funciona; los puntos calzan con los íconos |
| Reproductor portátil (reproducir, pausar, siguiente) | Probado | Funciona: suena |
| Botón CC y subtítulos de la radio | Probado: se ven en sus tiempos y se apagan | Funciona: se ven los subtítulos |
| Repisa del CECOF: tocar un relato depositado | Probado | Funciona |
| Misión de basura y contenedores | Probada en sesiones anteriores | Funciona |
| Video en pantalla completa | Probado abriendo el modal en pantalla completa; no probado el clic sobre la pantalla del gimnasio | Funciona |

- Ajuste que hice: el video no se veía en pantalla completa en el computador. Causa: el botón de pantalla completa de A-Frame pone solo el dibujo 3D en pantalla completa y deja oculto el resto de la página, incluida la ventana del video. Arreglo: un componente propio (`pantalla-completa-pagina`, en `index.html`) que lleva esa petición a la página entera. Con él la ventana del video se ve en pantalla completa; funciona en el computador y en el Android.
- Falla identificada y corregida: al pegarse a la pared de una casa se podía mirar hacia su interior (no se entra en ella). Causa: el margen de colisión con las casas (0,1 unidades de escena) era igual al plano cercano de la cámara (`near: 0.1`), así que muy pegado a una pared parte de ella no se dibujaba. En el video lo probé cambiando `near` desde el navegador; el valor que dejé es `near: 0.03`, y con eso dejé de ver el interior. Ese valor ya está en `index.html`. Lo probé de dos maneras: con el agente en un navegador, mirando una pared y una vista abierta del barrio sin parpadeos visibles, y en vivo durante la grabación del video. No lo probé en el teléfono.

### Fluidez del recorrido (Solemne 2)
- Resultado: en la versión de la Solemne 2, el recorrido en el Huawei Y9s (Opera) funcionaba, pero **dentro del gimnasio se ponía un poco más lento**. No medí fluidez (fps) ni en el PC ni en el teléfono.
- Ajuste que hice: después de esa prueba hice que las salas solo dibujen lo que se ve desde dentro, y ya no la escena completa; ver la segunda ronda.

### Entrar como si fuera la primera vez
- Resultado: el 4 de noviembre lo probó un amigo en un iPhone 17, con la versión publicada ese día (anterior a la actual). Entró sin indicaciones, se desplazó, movió cosas y recorrió el mapa; funcionó. Además salió del área construida y se fue muy lejos del barrio.
- Ajuste que hice: de esa observación surgió el límite del mapa con niebla (ver la segunda ronda).

### Segunda ronda (29-nov a 2-dic)

Qué se probó y por quién:
- **José, en el Huawei Y9s (Opera), con la versión publicada el 29-nov (`a336b78`):** se mueve fluido, carga rápido y los subtítulos le parecieron mejor sincronizados. Es una impresión mía; no medí fps ni segundos de carga. Envié el enlace a dos personas más; las dos respondieron (abajo).
- **Un usuario, en iPhone 17 (iOS 26.3, Safari), con la última versión publicada (`50f635b`):** me contó que los cassettes son fáciles de identificar y que no tuvo problemas para extraerlos. También notó que el juego usa el giroscopio del teléfono: la vista se ajusta al moverlo, y eso le da interactividad con el mundo real. Además se metió en un **patio interior** entre casas (un espacio abierto detrás de las filas de casas, al que se entra por un hueco) y no supo cómo salir.
- **Una jugadora de 10 años, en una tablet** (navegador Chrome; no me dijeron el modelo de la tablet; funcionó). Me contó que:
  - le faltaba sonido ambiente, «como que aún no se nota bien»;
  - el minimapa para ubicarse le pareció muy pequeño y podía ser un poco más grande (en una tablet, además, el tamaño de las cosas se percibe distinto);
  - aunque estaban los carteles, no entendió bien el objetivo del juego: falta reforzar que hay que recolectar los cassettes y volver a la radio;
  - lo que más le gustó fue la recolección de basura y que hubiera árboles en la escena.
- **José, en el Huawei:** intenté extraer un cassette y me costó hacer el clic. No sé si fue porque no tocaba la zona que corresponde o por la sensibilidad del teléfono. Un cálculo mío (estimado, no medido en el teléfono): la zona de clic es solo el cassette, de 18 × 11 cm reales, y en la pantalla del Y9s a 2 m mide unos 3 mm.
- **Asistente, en el computador (Edge sin tarjeta gráfica):** cada cambio se comprobó antes de publicar.

| Qué | PC (asistente) | Android (José) |
|---|---|---|
| Límite del mapa y niebla | Probado: desde 6 direcciones la cámara se frena fuera del borde; todos los puntos siguen alcanzables | No probado |
| Cassettes: identificarlos y extraerlos | Probado en sesiones anteriores | Huawei: me costó hacer el clic en uno (hipótesis: zona de clic pequeña o sensibilidad del teléfono; sin confirmar). iPhone (otro usuario): fáciles de identificar, sin problemas para extraerlos |
| Interacciones con los lugares (fruta, papas, perritos, huerta, pelota) | Probado: clic, estados y mensajes de cada una | No probado en el Android |
| Entender el objetivo (recolectar cassettes y volver a la radio) | Probado el tutorial y el cartel, pero no la comprensión de alguien nuevo | Tablet (jugadora de 10 años): no entendió bien el objetivo, aunque estaban los carteles |
| Mirar moviendo el teléfono (giroscopio) | No aplica en el computador | iPhone: funciona, lo notó el usuario. Huawei: no comprobado |
| Subtítulos de los 9 relatos (el de «casas» se sumó el 3-dic) | Probado el código con una simulación (sin audio real); los textos cubren hasta el final de cada audio | Funciona y se ve mejor sincronizado (29-nov); los pasajes dudosos faltan por oír (sección 7) |
| Gimnasio nuevo (mural, rayado, arcos, aros, puertas) | Probado: la puerta de entrada se toca desde 6 m y lleva afuera; mural y arcos se miraron en capturas | No probado |
| Segundo parque de juegos, detalles de patio, postes | Mirados en capturas, sin cosas dentro de casas ni sobre la calle | No probado |
| Versión actual completa (`50f635b`) | Regresión: zonas, interacciones y puerta del gimnasio igual que antes | iPhone (otro usuario): la recorrió, con lo que cuenta arriba. Huawei: no probada todavía |

Fallas que encontré o me señalaron, y su ajuste:
- **Un relato inalcanzable (locomoción):** la pared invisible lo dejaba fuera. Ajuste: un corredor hasta ese cassette y 15 m sin pared alrededor del borde.
- **Basura del norte difícil de ver:** ajuste: una baliza naranja sobre cada montón y una verde sobre los contenedores mientras se lleva basura.
- **Solo ladraban los perritos junto al cassette:** ajuste: cada perrito lleva su zona de clic.
- **Frutas todas redondas, y la pelota con piezas que sobresalían:** ajuste: una forma por fruta y la pelota con los pentágonos pintados.
- **Huerta sobre la calle:** ajuste: se reubicó con holgura respecto de la calzada.
- **Ruedas de los vehículos acostadas:** ajuste: corregidas.
- **Un glitch en la pared de El Narigón (dos colores superpuestos):** ajuste: la puerta, la vitrina y su marco quedan separados de la franja verde.
- **El mapa del gimnasio tapado por un arco y no a un lado de las gradas:** ajuste: lo moví hacia el lado de las gradas.
- **Casas sobre la calle (el jardín infantil sobre Iquique y la capilla sobre La Unión):** ajuste: recorté solo la esquina que invadía la calzada.

Fluidez de la versión actual:
- Resultado: **no la he probado en el Huawei**. Para compararla subí las mejoras por etapas, con un parámetro en la dirección: `?detalles=0` (como antes de los detalles de patio), `?detalles=1` (más árboles, arbustos y matorrales), `?detalles=2` (más setos y leña) y `?detalles=3` (más postes; es lo que se ve sin parámetro).
- Ajuste que hice: ninguno todavía. Si en el teléfono alguna etapa se siente más lenta, la dejo por defecto en la anterior.
- No probado: el Huawei con la versión actual.
- Quedan sin resolver (sección 7): el clic del cassette en el Huawei, el objetivo poco claro, el sonido ambiente poco notorio y el minimapa pequeño.

### Tercera ronda (3-dic): territorio nuevo, colectivo y casas leídas de la foto

Todo lo de esta ronda está **solo probado por el asistente en el computador** (Edge sin tarjeta gráfica: sirve para lógica, estados e imágenes, **no** para fluidez, audio ni tacto). Nada se probó todavía en el Huawei, el iPhone ni la tablet.

| Qué | PC (asistente) | Android (José) |
|---|---|---|
| Territorio nuevo (polígono, humedal, campamento, bahías, avenida) | Probado: los 8 cassettes del exterior quedan dentro del territorio, incluido el de Locomoción (antes quedaba fuera) | No probado |
| Colectivo | Probado: el viaje completo (≈ 605 m, sin saltos de posición) llega a Chuquicamata frente a El Narigón y muestra el aviso; se miró en capturas | No probado (táctil, giroscopio) |
| Los relatos no se cortan entre sí | Probado simulando el fin del primer relato: el segundo arranca y la cola queda vacía | No probado con el audio real ni en el iPhone |
| Ocultar por distancia (partición con niebla) | Probado: la imagen cambia en el 0,35 % de los píxeles (panel de fps y cosas animadas); no revisé punto por punto | No probado |
| Casas leídas de la foto (190) | Probado: se miró en capturas aéreas y encima de la foto; en el punto de medición suman ≈ 700 triángulos | No probado |
| Juncos sobre la calle Calama | Corregido: había 64 juncos sobre calles (62 en Calama, 2 en Iquique); ahora hay 0 sobre la calzada | No probado |
| Sonidos de basura | Solo se comprobó que cargan | No probado |
| Minimapa | Medido y visto en captura: la caja toma la forma del territorio (240 × 180 px en el computador) y el dibujo la llena; antes ocupaba ≈ 60 % de la caja cuadrada. Desde el 3-dic (tarde) es más translúcido y su tamaño sigue a la pantalla: en un teléfono vertical de 390 px mide 142 × 107 px (antes 242 × 182), el contador de relatos es más chico y el cartel de objetivo se acota para no tocarlo (medido con pantallas simuladas de 390 × 844, 360 × 740 y 844 × 390) | No probado en el teléfono |
| Basureros grandes con cartel, minimapa con estados, zona del cassette, piso del colectivo | Probado en el computador: capturas del basurero (cartel legible) y del minimapa con los tres estados, rayos reales sobre los 8 cassettes (24/24), y capturas desde el asiento mirando hacia abajo (antes se veía el suelo, ahora negro). En el centro del barrio cuesta 2 llamadas de dibujo y 24 triángulos más (94 → 92 con `?basurero=1&zonacassette=1`; 29.685 → 29.661). Qué tan fácil es acertar el cassette con el dedo y cómo se lee el cartel y el minimapa en un teléfono real no está probado | No probado en teléfono |
| Auto con aleron y radio | Probado en el computador: el recorrido cubre las 105 aristas sin saltos (máximo 0,5 m por medio metro), el auto avanza, se ve en captura con el aleron, y la radio pasa a «sonando» tras el primer toque. **No se oyó**: no se comprobó cómo suena, a qué distancia se percibe ni cómo se oye el bucle | No probado |
| Vehículos que se atraviesan entre sí | Medido con una simulación acelerada de 60 minutos (pasos de 50 ms, el visitante lejos): antes, cuadros con dos vehículos solapados: colectivo + colectivo 382, colectivo + auto 1.557, bus + auto 51 (≈ 2.000); ahora 43 + 45 = 88 (≈ 4 s por hora simulada), casi todos en giros de esquina, sin ningún solape con estacionados (antes y después). Paradas más largas por otro vehículo: 0,9 s, sin bloqueos. Es una simulación con la lógica del juego, no ojos sobre la pantalla en vivo | No probado |
| Colisión con vehículos y bocina | Probado en el computador con el auto: parado 5 m delante frena a 0 y toca la bocina; dentro de la carrocería es empujado a su superficie; lejos no pasa nada. Los colectivos y el bus usan el mismo código, pero no los probé uno por uno. **No se oyó** la bocina | No probado |
| Casa junto a la multicancha | Era una casa leída de la foto que pisaba la multicancha (centro 285,4 / 241,4 m reales, girada); la descarto en el código (con `?casasfoto=cancha` vuelve). La esquina queda como terreno vacío, comprobado en captura cenital | No probado |
| Atardecer por relatos entregados | Probado en el computador: con `?atardecer=` en 0, 0,5 y 1 (capturas); marcando relatos como entregados en vivo la luz cambia gradualmente y vuelve al reiniciar; también dentro de una sala; sin errores en consola. Sin costo medido: 178 llamadas y 35.624 triángulos en el centro del barrio, con y sin atardecer. **Falla que encontré en mi primera versión (la vi gracias a tu aviso):** el cielo del atardecer era una esfera transparente y se pintaba encima del suelo y de las calles como un velo naranja, y las calles se perdían. Lo corregí con una sola esfera de cielo que mezcla ambas texturas. Medido en una vista desde arriba con 8 relatos entregados: el contraste de luminancia entre calle y suelo es 1,21:1 con atardecer y 1,13:1 de día (con el velo caía a 1,07:1) | No probado en el teléfono; si se ve bien en el Huawei y si el atardecer se nota con audífonos y relatos reales, no lo sé |
| Al sacar un cassette se oye solo | Probado que el reproductor apunta a ese relato; el sonido real no se oyó | No probado (en el iPhone el navegador podría bloquearlo) |
| Vecinos que hablan, exposición del gimnasio, reja azul y portero de la multicancha, minimapa más grande | Probados en el computador: textos y estados de los vecinos, colisión de la reja, tiros atajados o gol, capturas de la exposición | No probado |
| Rendimiento | En el centro del barrio: 178 llamadas y ≈ 35.600 triángulos; en el interior de las manzanas nuevas, el peor de 6 puntos × 8 direcciones fue 40.499 triángulos y 222 llamadas. Es en Edge sin tarjeta gráfica y **no** mide fluidez | No medido |

Fallas que encontré o me señalaron, y su ajuste:
- **Juncos sobre la calle Calama (lo vi yo al probar):** el humedal nuevo, medido sobre la foto, pasa por la calle. Ajuste: la totora respeta 0,8 m del borde de la calzada.
- **Casas de la foto y del juego no coincidían (lo vi yo al comparar con una captura satelital):** había muchas menos casas en el juego que en la foto. Ajuste: las 190 casas aproximadas de arriba.

## 6 · Uso de IA

- **Qué le pedí a la IA**:
  - **Claude (agente de código, vía Hermes):** escribió la mayor parte del código de `index.html` (conversión de coordenadas del mapa, edificios, colisión, cassettes, salas, vehículos, personas, rejas, joystick, cielo, misión de basura, reproductor, subtítulos, límite del mapa y niebla, interacciones con los lugares, detalles de patio); alineó los subtítulos con el audio palabra por palabra; armó las pruebas que corren en el navegador del computador; convirtió el audio ambiente; creó ejemplos de los ejercicios de las guías de clase y un informe comparativo guías vs. código; y generó el modelo `radio.glb`.
  - **Vizcom:** las texturas de las salas.
  - **Whisper (faster-whisper):** la transcripción automática de los relatos y los tiempos de cada palabra; el texto lo corregí yo a mano.
  - **Claude, tercera ronda (3-dic):** el colectivo, que los relatos no se corten entre sí, la partición de las mallas con ocultamiento por distancia, el polígono nuevo del territorio, las casas leídas de una captura satelital (segmentación de techos), la corrección de los juncos sobre la calle y una transcripción automática de «casas» (sin corregir).
  - En la Solemne 1 declaré ChatGPT y Claude para organizar el documento.
- **Qué hice yo**:
  - **La idea y su traducción:** desarrollé la idea del mapa de recorrido y la conceptualización de «explorar»: cómo se traduce la cartografía situada, el trabajo con la comunidad, a esta plataforma digital. La frase del MVP también es mía.
  - **La investigación:** la entrevista a la Cooperativa (en este caso, entrevisté a una colega, otra persona que participa en ella) y la comprensión de su trabajo.
  - **La mecánica de juego**, que fui mejorando a medida que exploraba la escena: recolectar los cassettes, tener un punto de encuentro donde se guardan (la radio) y que eso active cosas en el mural hasta desbloquear el video.
  - **Qué se puede hacer en cada lugar:** decidí las interacciones (la fruta de El Narigón, las papas, el cariño a los perritos, la huerta, la pelota) y cuáles dejar fuera.
  - **El aspecto del lugar:** aporté las imágenes de referencia, y decidí las rejas, la altura de las casas, el gimnasio (el recorte del mural, el rayado de la cancha mixta, los arcos, los aros y las puertas), la fachada del CECOF y el segundo parque de juegos.
  - **El audio ambiente:** lo grabé yo con mi celular y decidí dónde suena.
  - **La escala y la proporción**, decididas por la sensación de navegación que tenía al recorrer el mapa.
  - **La posición de las cosas en el mapa:** hubo un traspaso automático del mapa al código, pero situar algunas cosas fue una decisión humana.
  - **Decidir qué cambia en cada versión**, subiendo y construyendo de forma gradual, y qué se publica y cuándo se hace cada commit y push.
  - **Las decisiones de territorio y recorrido de la tercera ronda:** que el humedal, el campamento y la avenida entren completos, la pared invisible a 8 m, el trayecto del colectivo (de Locomoción por la avenida hasta la calle que llega a El Narigón), grabar yo mismo los sonidos de la misión de basura (una grabación vocal), probarlos y que los relatos no se corten; subí la velocidad del colectivo y pedí un conductor; además noté la diferencia entre las casas de la foto satelital y las del juego, y que los juncos estaban sobre la calle.
  - **Probar cada versión en el PC y en el teléfono**, porque se comportan distinto en los dos sistemas, y señalar lo que se veía mal.
  - **Corregir las transcripciones:** los subtítulos los generó Whisper y necesitan corrección manual; corregí a mano los textos de los 9 relatos.
- **Qué hizo la IA**: El código lo escribió el agente a partir de mis indicaciones y mis decisiones.
- **Poder explicar y modificar el proyecto en vivo**: el proyecto se hizo con un agente de código y es mucho más largo que los ejercicios de clase, que son puntuales y apuntan a situaciones muy concretas. Por eso `index.html` está lleno de comentarios que explican cada parte; ahí me apoyo para entender la extensión del código y para ubicar lo que quiero explicar o modificar.

## 7 · Pendientes para el examen

Lo que ya cerré desde la Solemne 2: subtítulos de los 9 relatos, audio ambiente, sonido posicional de las interacciones con los lugares, interacciones menores, límite del mapa y niebla con la recolección, relato «casas» en lugar del duplicado de los perritos, exposición en el gimnasio, colectivo desde Locomoción y territorio ampliado (todo esto último solo probado en el computador, ver sección 5).

Lo que queda, en el orden en que pienso abordarlo:

- Probar la versión actual en el Huawei (por etapas con `?detalles=`).
- Dejar más claro el objetivo: recolectar los cassettes y llevarlos a la radio (una jugadora de 10 años no lo entendió, aunque estaban los carteles).
- Hacer más notorio el sonido ambiente (la jugadora de la tablet sintió que aún no se nota bien).
- Facilitar el clic de los cassettes en el teléfono (hoy la zona de clic es solo el cassette) y confirmar si era eso lo que me costó en el Huawei.
- Patios interiores entre casas (donde el usuario del iPhone entró y no supo salir): decidí dejarlos abiertos, como espacios que se pueden explorar. Falta, tal vez, poner en uno un grafiti de Norte Flow y asegurar que se vea cómo volver.
- Revisar y poblar las zonas de exploración que hoy no tienen nada.
- Pintar el nombre de cada calle en el suelo, como en las fotos de referencia. Queda en pausa.
- Detalles de las fotos que faltan: el jardín infantil con techo de zinc a dos aguas y la reja verde, el ala lila y la reja negra del CECOF, y la malla de cierre del gimnasio.
- Subtítulos: oír de nuevo los pasajes dudosos (la cancha, «chanchar» en comida rápida, «entrenamiento de boxeo» en el gimnasio y dos puntos de locomoción) y comprobar de oído la sincronía de «casas»: el texto es mío, y los guiones del texto marcan la otra voz (en el subtítulo aparece con «–» al inicio), pero tres pasajes de esa otra voz (0:24–0:30, 0:51 y 1:25) tienen tiempos estimados, porque la transcripción automática no la oyó, y dos duran menos de medio segundo en pantalla.
- Reducir el peso de los relatos (33,3 MB): ya preparé versiones comprimidas de los primeros, pero falta escucharlas, elegir una y reemplazar los archivos; «casas» (7,1 MB) aún no tiene versión comprimida.
- Probar la versión actual en el Huawei, el iPhone y la tablet: colectivo, relatos en cola, sonidos de basura, territorio nuevo y casas nuevas.
- Decidir si se trazan los pasajes interiores de la foto (Tierra Amarilla, Visviri, Aguas Blancas, Pasaje Chañihuin) y si se aumenta la densidad de casas arriba a la izquierda.
- La avenida Pedro Aguirre Cerda está algo más alta que el barrio; el juego es plano (decidir si se agrega una vereda o talud).
- Confirmar el permiso de las personas de las fotos de la exposición.
- Confirmar el origen y la licencia del audio «maqueta 5» (usado en el auto) y escuchar cómo suena el bucle y la bocina.
- Confirmar con el profesor si 50.000 triángulos es un límite fijo o una referencia.
- Quitar el panel de estadísticas (fps, llamadas y triángulos) antes de la entrega final. En el teléfono está oculto a propósito; con `?stats=1` en la dirección se ve también ahí (sirve para medir el Huawei).
- Texturas de suelo con mis fotos de calle.
- Confirmar con el profesor: la frase del MVP (el formato del curso es «El 16 de diciembre, una persona entra a mi escena, ___ y siente ___»), la licencia del golpe y la campana, y los datos del audio ambiente.
