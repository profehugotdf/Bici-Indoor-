# Bici Indoor (repo Bici-Indoor-)

> Archivo de instrucciones para Claude (y para cualquiera que trabaje en este repo). Se lee solo al arrancar una conversación con este repo. Si algo de acá deja de ser cierto, actualizalo en el mismo cambio.


Rodillo BKOOL Smart Pro por ANT+ FE-C (stick USB). Además:
- sensores ANT+ de cadencia y de velocidad de rueda Garmin, y banda de pulso Polar por BLE;
- rutas GPX con pendiente;
- vista 3D con escenario, más el paisaje real que manda Rumbo (horizonte, cerros, color del suelo);
- Forma (CTL/ATL/TSB), velódromo y bike fitting.

## Lo propio de este repo

- Versión en el `<title>` y en el `<h1>`: `Bici Indoor · vNNN`. Subirla en cada entrega.
- Lo pesado va en IndexedDB `bici_indoor` (almacén `kv`), con `bigGet`/`bigSet`. Esas claves están en `BIG_KEYS`: `bici_sesiones`, `bici_routes`, `bici_route_extra`. En localStorage queda `bici_sesiones` como resumen sin muestras, porque Mi plan lo lee de ahí.
- Rutas de Rumbo: `rumboImport()` lee `#rumbo=z…`.
  - v167: el `land` (costados reales cada 25 m) va en `bici_route_extra` y lo dibuja `roadBands` por franja. El bloque `landDec`/`landFranja`/`landDecorFranja`/`landCasa`… es **el mismo que en Correr**: si se cambia acá, copiarlo allá. En ida y vuelta, `LD.map` usa `mirrorD`.
- v172: el editor de escenarios tiene lados a mano por tramo (`izq`/`der` en `bici_scenes`); `landDeRuta()` combina el land de Rumbo con eso (`landConEscenas`, del bloque land) y también arma cuadras en tramos de ciudad de rutas que no vienen de Rumbo.
- v173: 🌉 `infra` que manda Rumbo (`[[tipo, desde m, hasta m, lado, altura m|null],…]`: puente, tunel, terraplen, desmonte; lado 0 = por el camino, 1 = izquierda, −1 = derecha). Va en `bici_route_extra` (`infra`) y lo dibuja `roadBands` (`infraEn`, `INFRA_TALUD`=2 → talud 1:2): puente con barandas, túnel con paredes, techo, luces y boca, terraplén y desmonte con talud. Es solo dibujo: no entra en la física ni en `bici_bridges`. En la vuelta de un ida y vuelta se espeja con `mirrorD` y se cambian los lados. Correr debe leer el mismo formato.
- v174: la vista 3D del camino (`#road`) va de borde a borde de la pantalla (`100vw` con margen negativo); `fitRoad()` calcula el alto del ancho con la proporción 356:240 y se rehace al girar el teléfono.
- v175: el pulso en vivo (`hHr`) toma el color de su zona (`hrZonaPintar`, `hrZonaDe`): % del umbral de pulso (`bici_hr_threshold` o el compartido `pulsoUmbralBici`; Z1 <85, Z2 85–89, Z3 90–94, Z4 95–99, Z5 ≥100); sin umbral, % de la FC máx en uso y el rótulo dice "(FC máx)". Mismos colores que Correr y Kayak.
- v176: ☀️ luz de la escena (igual que Correr v150): `LUZ`, `luzCuadro`, `luzSol`, `luzCara`, `luzSombra`, `luzVia`, `luzHuellas`, dentro del **bloque land** (copiarlo idéntico a Correr). Los árboles genéricos (`decor` trees/lengas) se dibujan con `landArbol`. El ciclista: sombra hacia el lado contrario al sol, volumen en la espalda y el casco, y se acuesta en las curvas (`inclinaCurva(d)` → `opts.curva`, tope 12°, solo dibujo). `shadeHex` devuelve `rgb()`: no pasarlo a `mixHex`.
- v168: 🌬️ clima real del recorrido (Open-Meteo, sin clave): `WX`, `wxActivo()`. El viento de frente/cola según `bearingAt` entra en la física (aire relativo y densidad de ahora) y en el rodillo como pendiente equivalente (igual que el rebufo); se ve en el 3D. Ajustes en `bici_wx`, último dato por ruta en `bici_wx_last`. El bloque `wxTraer`/`wxRelativo`/`wxCielo`/`wxAire`/`wxEspuma`/`wxFlecha` es **el mismo que en Kayak y Correr**.
  - Guarda las escenas en `bici_scenes`, el suavizado por ruta en `bici_route_opts` y el horizonte, los cerros y el suelo en `bici_route_extra`.
  - `drawRealHorizon` usa `HZ_EX=1.5` y comprime con `tanh` (`HZ_MAX=13`).
- v209: 🌊 mar lejano (WebGL de rutas, con paisaje real): `marFn(name)` → `S.mar(d)` = [izq, der] metros hasta el mar (0 = no). `marCalcular` mira las teselas satelitales z14 (`marTesela`: base de Rumbo o internet, `marEsAgua`) cada 50 m a 150 m–3,5 km por lado; mar = agua seguida (≥3 puntos) que llega a ≥1,25 km. Solo en memoria (no se guarda); si faltan fotos reintenta al minuto. En `mundo`: `MR`/`hayMR`, la tierra baja desde 40 m (o 180 m con `cost`) hasta el nivel del mar, agua en la tanda `AW` (bruma ×0,33). Diagnóstico: `marDiag` en el botón de la vista 3D.
- v208: 🚁 el dron de rutas usa `gHc` (altura del camino interpolada a lo largo, sin el serrucho de la muestra más cercana cada 4 m) y en `dronAlto` el margen de 1,5 m se achica cerca del ciclista (antes subía 3-4 m de golpe cada 4 m). El pie del ciclista WebGL va adelante → abajo (`.3-.175*sin`): antes pedaleaba para atrás.
- v207: ↔️ la animación de la Carrera Virtual (`#repRoad`) va de borde a borde como `#road` (`100vw`, margen negativo) y `fitRepRoad()` saca el alto del ancho (356:240); se rehace al girar. Los `<select>` tienen `max-width:100%` (el de Conexión estiraba la página a 617 px en un teléfono de 412).
- v206: 🏷️ carteles discretos: `glMarcas(ctx,items)` (`{x,y,color,txt,gap}`) dibuja un puntito del color de cada corredor y la distancia chica solo en el más cercano. Lo usan la Carrera Virtual en ruta (WebGL), `glVeloOverlay` (velódromo WebGL), `drawVelodrome3D` (2D de respaldo, dentro de la rotación de la cámara) y el fantasma en vivo de ruta (solo el puntito). Se quitó `glRotulo`. Las flechas de los que quedan fuera de cuadro no cambiaron.
- v205: 🚁 el dron no se mete en el terreno: rutas `dronAlto(eye,tgt,gH,yMe)` con `gT` del mundo (3 m sobre el suelo y vista despejada hasta lo que mira, tope 90 m); velódromo `veloSuelo(x,z)` (pista con peralte, baranda, tribunas, pared, techo a 17 m) y `veloDronLibre` (si no hay lugar bajo el techo, se acerca al ciclista). El suavizado del dron se reinicia si el reloj va para atrás o la posición no es un número.
- v204: 📷 cinco vistas como Kayak (`GL_CAMS`, orden `GL_CAM_ORDEN`: 0 trasera, 3 frontal, 1 alta, 2 primera persona, 4 dron; `bici_gl_cam`) en rutas (GLR) y velódromo (GLV), en vivo y en la Carrera Virtual (`#repCams`). GLR: `ciclista(o)` dibuja a cualquiera (`S.riders` `{s,lat,color,crank}`), `camDron`, `GLR.proj()` para rótulos; con frontal/dron el mundo arranca 140 m atrás (`ATR`, `BK`). El fantasma en vivo y la Carrera Virtual en ruta van en WebGL (`glRepFalla` vuelve a 2D). GLV: `camera(pOwn,L,mode,riders)` con las cinco; `glCamAtrasM` dice hasta dónde atrás se ve a un rival.
- v202: 📷 cámaras de la vista WebGL (`S.camMode`: 0 de atrás, 1 alta a 13 m, 2 primera persona sin dibujar al ciclista, FOV 68) en `bici_gl_cam`; `glCamPoner`, `glCamFila` (filas `#sceneCams` y `#roadCams`), tocar `#scenePrev`/`#road` pasa a la siguiente. `mundo` devuelve `cam.fov`.
- v201: 🍁 `lengas` también manda sobre el land de Rumbo (en `VEGL` y `landVegEscena`); en WebGL rama `dk==='lengas'` propia (tres lengas por celda, copa en pisos). Rural (`trees`) NO manda sobre el land a propósito: es el escenario por defecto de las rutas de Rumbo.
- v200: 🏡🌲 barrio en el monte automático (WebGL): con `land` uso 1 sin casa de OSM y `cost` con foto verde de ese costado (`subVerde`), `landGL` pone casas espaciadas (`casaGL`) y árboles en vez de la cuadra sintética; con Yungas/pinar los árboles los pone el decor. `landGL()` se llama después de definir `casaGL`.
- v199: 🏡 casas dispersas por tramo: botón `#sceneCasas` → campo `casas:"disp"` en `bici_scenes` (sin campo = no; `sceneAt` lo devuelve). WebGL: `casaGL` en `mundo` (celda del decor con `conCasa`, nunca dos seguidas del mismo lado, 10–28 m del camino, entrada de tierra y a veces auto; en ladera con cimiento); estilo `S.estilo` de `casaEstilo(name)` por la latitud del inicio: `sur` (chapa, < −45°), `piedra` (Europa), `teja`. 2D: `landCasa` en la rama sin land de `roadBands`.
- v198: ⛰️🌿 cornisa con monte: botón "⛰️ Cornisa" del tramo (`#sceneCornisa`, pared `auto` sí/no). En WebGL, con decor en `VEGW` (yungas, trees, lengas, pinar) la pared es ladera cubierta (roca solo junto al camino) y el bucle de decor pone plantas en pared y barranco (`enLadera`, altura con `gY`). Escenario nuevo `pinar` (Bosque de pinos, montaña; `heredaCielo`), que como Yungas manda sobre el land (`VEGL`, `landVegEscena`). En 2D la pared sigue de roca.
- v197: 🌅 cambios de tramo graduales en WebGL: `GLR.draw` recibe `scFn` (escenario de cada lugar; `decAt` en `mundo` mezcla las vegetaciones en ±`MEZ`=55 m) y `sc` pasa por `sceneSuave` (cielo, cerros, suelo, asfalto y bruma fundidos en ±150 m). Escenas con `heredaCielo` (Yungas) toman sky/mtnCol/mtnAmp/snow/bruma del tramo vecino en `sceneAt`.
- v196: 🌿 con escenario Yungas y `land` de Rumbo, el monte lo pone el escenario donde el uso del suelo no es casas/barrio/agua/arena/roca/cementerio/nieve (clases 0, 4–8, 12): WebGL `vegE` (landGL saltea esos costados y el bucle de decor corre también con land); 2D `landVegEscena` y parámetro nuevo `veg` de `landDecorFranja` (bloque land: copiar a Correr).
- v195: ✂️ editor de tramos por cursor: el punto elegido en la franja (`#sceneStrip`, ahora se toca/arrastra), el perfil o el plano es el cursor; `sceneCortar` (✂️ Cortar acá, copia el tramo que parte), `sceneUnir` (🔗 Unir con el anterior), `sceneElegir` desde tarjetas con dibujito (`sceneThumb`, `SCENE_ICON`) y agua/pared/costados en "⚙️ Más" (`sceneRowExtras`, compartido con la lista, que quedó plegada en `#sceneLista`). `renderSceneTramo(force)` arma el panel; en ida y vuelta un punto de la vuelta edita el km espejado de la ida (`sceneCursorIdaKm`). Los cortes van redondeados a 0,01 km (`sceneTramoIdx` tolera 0,006). Mismo formato en `bici_scenes`.
- v194: 🌳 escenario `yungas` (Yungas, selva de montaña): `SCENES.yungas` con `decor:"yungas"` y `bruma` (multiplica la niebla del WebGL, `fogK`). WebGL: bloque `dk==='yungas'` del decor de `mundo` (árboles de copa en bultos, helechos, sotobosque, borde de matas, selva de atrás). 2D: `landArbol` tipos `yunga`/`helecho`/`mata` — están en el **bloque land**: copiarlos a Correr.
- v193: 🏞️ `cost` que manda Rumbo (`{sp:25,n,off:[6,12,20,35,60,100,180],col,d}`: por muestra 26 bytes = izquierda y derecha, cada una 7 alturas respecto del camino (valor+128, 1 m) + rgb cerca (8–22 m) + rgb lejos (50–150 m) de la foto satelital): va en `bici_route_extra` (`cost`, decodificado en `routeExtra` como `u`); `costEn(name,d)` da `{off,h:[izq,der],c,agua}` en el sentido de la marcha (vuelta espejada, lados cambiados) y `glRutaExtra` lo pasa a `GLR.draw` (`cost`). En `mundo` (`CO`, `hayCO`): con `cost` no se usan pared/valle/agua del escenario; el suelo sigue la ladera real ×1,3 (`CSX`), color de la foto (`colTerreno`), agua solo donde queda al nivel del mar y la foto es azul, árboles de `decor` sobre la ladera y solo donde la foto es verde, el piso de abajo baja hasta la barranca más honda. Solo la vista WebGL. Correr debe leer el mismo formato.
- v192: 🛰️ foto satelital de fondo en el plano del Escenario de la ruta (`SAT`, `satTile`, `satDibujar` dentro de `drawSceneMap`; tilde `#sceneSat`, clave `bici_mapa_sat`, prendido). Teselas Esri World Imagery: primero de la base de Rumbo (`indexedDB.open('rumbo',1)`, almacén `tiles`, clave `sat/z/x/y`; si la base no existe se aborta `onupgradeneeded` para **no crearla vacía**), si no de internet. Mientras baja usa la de menos zoom.
- v191: 🏞️ `lin` que manda Rumbo (`[[tipo, ancho m, [d, costado m, d, costado m,…]],…]`, d desde el inicio, costado + = izquierda de la marcha; tipo 0 arroyo, 1 río/canal, 10 ruta, 11 calle, 12 servicio/huella, 13 sendero/bicisenda): va en `bici_route_extra` (`lin`); `linEn(name,d0,d1)` lo da en el sentido de la marcha (la vuelta de un ida y vuelta: distancia espejada y costado cambiado) y `glRutaExtra` lo pasa a `GLR.draw` (`lin`). En `mundo`: cauce excavado en `gT` (no corta la calzada) con una cinta de agua, y cintas de calle en la tanda R. Solo se ve en la vista WebGL. Correr debe leer el mismo formato. Además el puente de `infra` con lado ≠ 0 ya no hunde el suelo bajo la calzada.
- v190: el ciclista de la vista WebGL (bloque "el ciclista" de `mundo`): bici detallada, ruedas con reflector que gira (`S.d`), piernas con rodilla resuelta (2 barras), torso, brazos, casco, cabeceo con la pendiente y inclinación en curvas (`S.v` = velocidad m/s, tope 12°; la vista previa usa 6). Helpers `P3`, `limb`, `bx`.
- v189: el clima (`WX`) en la vista WebGL en vivo: `S.wx={W,t}` desde `glRutaExtra` (solo con clima prendido y recorrido en curso); `wxCielo` antes del 3D, niebla ×(1+lluvia+nubes), asfalto/suelo mojados, árboles que se mecen (`sway`, `cone` con punta corrida); lluvia y rachas siguen en la capa 2D `wxAire`.
- v188: la vista WebGL suaviza la altura (núcleo triangular ±28 m sobre la altura cruda cada 4 m, `KY_`) y el rumbo (±16 m, `KB_`) en `traza()` y usa Catmull-Rom entre muestras (la cámara y el ciclista dejan de "subir escalones"); los cerros van en columnas de 2° con ángulos absolutos y tono fijo por columna (antes parpadeaban al girar).
- v187: la vista WebGL quita el escalonado de grises de la calzada (un solo tono, normal hacia arriba) y suma luz y sombras: sol de `LUZ.az` a 42° (`S.luz={az,k}` desde `glRutaExtra`; k baja con nubes/lluvia y en túneles), sombras proyectadas (`shad`, `shTree`, `shBox`: casco convexo en la tanda `Sh` con mezcla alfa) del ciclista, árboles y casas, y resplandor del sol (`luzSol`). Falta: clima visible, ciclista mejor.
- v186: la vista WebGL dibuja `infra` de Rumbo (puente con barandas y pilas, túnel con techo y luces, terraplén y desmonte con talud 1:2); `glRutaExtra` pasa `infra` (usa `infraEn`, que ya espeja la vuelta). Falta: clima, luz/sombras, ciclista.
- v185: la vista WebGL del camino ahora también es la vista en vivo (`#road`, sin fantasma; `glVivoFalla` vuelve a la 2D si falla) y dibuja el `land` de Rumbo (`landGL()` dentro de `mundo`: casas/edificios/galpones con techo, cuadras sintéticas, veredas, calzada angosta o de tierra, árboles, faroles; suelo por uso). `glRutaExtra(name,sc)` arma `land`, `gs` y `hz` para vista previa y en vivo. `GLR.draw` toma `land`. Falta: infra (puentes/túneles), clima, luz/sombras, ciclista.
- v184: el suelo de la vista WebGL del camino es una grilla fija en el mundo (4 niveles, `traza()` integra el recorrido desde el km 0 con caché por ruta `S.key`) con altura por posición (calzada más cercana): arregla el suelo que tapaba la calzada en retornos y lazos.
- v183: vista WebGL del camino: desnivel dibujado ×2,6 (`EXAG`) con la cámara inclinada según la pendiente, y el suelo lateral no tapa la calzada de otro tramo (cambios de sentido y lazos).
- v182: en la vista WebGL del camino el campo de los costados se aplana y baja pasados los 40 m (antes copiaba la altura del camino hasta 400 m y armaba "paneles" de tierra en las subidas con curva); los cerros van en franjas.
- v181: la vista WebGL del camino arma los vértices en una grilla fija de 4 m de distancia absoluta (no se re-muestrea al avanzar: evita los saltos del fondo).
- v180: 🧊 vista WebGL del camino en la vista previa del Escenario de la ruta (`GLR`, `glRutaOn()`, tilde `#sceneGl`, clave `bici_gl_ruta`, por defecto prendido): arma un mundo 3D por punto (calzada con pendiente y curvas, costados según escenario, `decor` en 3D, horizonte real de Rumbo o cerros inventados, ciclista de atrás) en un canvas aparte que se copia al 2D; si falla, vuelve al dibujo 2D (`roadBands`). Todavía no usa `land` de Rumbo, clima, puentes/túneles ni la vista en vivo (`#road`). El diagnóstico sale en el botón de copiar de la vista 3D.
- v203: 🧭 navegación común (Correr, Bici y Kayak): barra fija abajo, bloque `/*NAVB-INI*/…/*NAVB-FIN*/` en el CSS y en el JS, **idéntico en las tres apps** (copiarlo si se cambia). `navbArmar({acento, items, mas, actual, enSesion})` al final del script. En Bici `biciIr(btnId)` cierra la tarjeta abierta con su propio Volver (`BICI_PANTALLAS`) y aprieta el botón de la nueva (los botones del final de `#setup` quedan escondidos); se esconde con `state` riding/paused y con el resumen. Pantalla nueva = sumarla a `BICI_PANTALLAS` y a `mas`.
- La fecha de la Forma va en hora **local**.

## Quién y cómo trabajamos

- Usuario: Hugo (profe de educación física y entrenador de triatlón en Ushuaia). Escribe en castellano rioplatense; la app, los textos y los comentarios del código también van en rioplatense.
- Prueba todo en el teléfono: Brave para Android (Samsung S26 Ultra). Manda capturas o videos de pantalla. En Android no hay herramientas de desarrollador: cualquier diagnóstico tiene que estar **adentro de la app** (una tarjeta o un botón de "copiar").
- Si Hugo pega código o un prompt que viene de otra conversación, **primero mirá cómo está el repo ahora** y después actuá. No lo apliques a ciegas.
- **GitHub es la única fuente de verdad.** Arrancá siempre desde lo que está en `main`, nunca desde una copia vieja de otra conversación. Ya pasó: dos versiones de Mi plan se separaron y hubo que unirlas a mano.

## Filosofía de las apps (todas iguales)

- **Un solo `index.html`** con el CSS y el JS adentro. Sin dependencias externas ni build. Funciona sin conexión.
- Hosting: GitHub Pages en `profehugotdf.github.io/<repo>/`. Lo que se sube a `main` se publica solo, en un minuto.
- Pensada para el celular: botones grandes, tolerante a pantallas apagadas y a cortes de señal.
- **No perder datos nunca.** Si guardar falla, que se vea en pantalla, y la sesión no se descarta. Nada de `catch(e){}` mudos en lo que guarda.
- Cambios aditivos: no tocar lo que ya anda (poses, fórmulas calibradas, claves de almacenamiento) salvo que el pedido sea justo eso.

## Cómo entregar un cambio

1. Leer el código que se va a tocar (y lo que lo usa) antes de editar.
2. Si es un bug, primero reproducirlo con una prueba (Node con el pedazo de JS, o Playwright con la página). Después arreglarlo y ver que la prueba pase.
3. Chequear la sintaxis de cada `<script>` (por ejemplo con `node -e "new Function(código)"` o `node --check` sobre el JS extraído).
4. Si la app muestra un número de versión, subirlo y anotar en el comentario de historial **qué se cambió y por qué** (incluido lo que dijo o mostró Hugo).
5. Commit en castellano, directo a `main`, y avisarle a Hugo en pocas líneas qué cambió y cómo probarlo en el teléfono.

## Lo usan otras personas

Además de Hugo, usan las apps su primo, su hermano y compañeros, cada uno en su teléfono y con sus datos (que quedan solo en ese teléfono).

- **Nada personal en el código.** Nada de valores por defecto pensados para Hugo: peso, edad, umbrales, calibraciones de sus equipos, su ciudad, su nombre en los ejemplos. Lo personal se pregunta o se toma del perfil compartido (`entrenamiento_perfil`, `entrenamiento_umbrales`), y si no hay nada, se usa un valor neutro.
- **Los cambios en cómo se guardan los datos tienen que leer lo viejo** (migrar), nunca empezar de cero ni borrar. Una actualización les llega a todos al instante.
- Lo que depende de un equipo (rodillo, sensor, ergómetro) tiene que decir qué hace falta y cómo calibrarlo, para quien no lo tiene configurado.

## Ecosistema compartido (mismo origen profehugotdf.github.io)

Todas las apps comparten `localStorage` (unos 5 MB en total para todas) y pueden leer las claves de las otras.

- `entrenamiento_forma_registro`: `[{fecha:'AAAA-MM-DD', deporte, tss, id, calorias?}]`. Es la Forma combinada (CTL/ATL/TSB con EWMA). Cada app hace upsert **por id** y **nunca** pisa las entradas de otra. La fecha es **local**: no usar `toISOString().slice(0,10)`, porque corre el día (bug que ya pasó).
- `entrenamiento_umbrales`: `{ritmoUmbralCarreraSegKm, pulsoUmbralCarrera, ftpBici, pulsoUmbralBici, pulsoUmbralKayak, historial}`. Se leen como respaldo cuando la app no tiene uno propio. Al escribir, leer el objeto entero y tocar solo lo propio.
- `entrenamiento_perfil`: `{pesoKg, fechaNacimiento, sexo, historialPeso…}`. Mismo criterio que umbrales.
- Resúmenes que lee Mi plan: `correr_sesiones`, `bici_sesiones`, `kayak_sesiones`, `fuerza_sesiones`, `rumbo_sesiones`. Lo pesado (muestras, tracks) va a IndexedDB, y en localStorage queda un resumen sin muestras (`_resumen:true`) con la misma clave.
- TSS:
  - Correr y Kayak: `100 × horas × (valor/umbral)²`.
  - Bici: potencia normalizada/FTP.
  - Fuerza: sRPE de Foster (`RPE × min / 6`).
  - Rumbo: NGP con pendiente para correr, potencia estimada/FTP para bici.
  - Una salida grabada por Rumbo **y** por la app dedicada cuenta una sola vez, la de la dedicada.
- Rumbo abre las otras apps con `#rumbo=` en el link:
  - Bici, Correr y Kayak: `z` + base64url de JSON comprimido con deflate-raw. Bici y Correr reciben el mismo paquete (gpx con la altura, escenas, horizonte, cerros, suelo y `land`: qué hay a cada costado cada 25 m: uso del suelo, casa más cercana con pisos y distancia, tipo de camino); Kayak recibe `app:'kayak'`, puntos, orillas y perfil, horizonte y cerros.
  - Mi plan: base64 de `{v,s:[sesiones]}`, sin comprimir.
- Hay una app de Backup (`profehugotdf.github.io`) que exporta y restaura localStorage e IndexedDB de todas.
