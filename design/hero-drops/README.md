# Del hero a Drops: transiciones

Prototipo para elegir qué pasa al hacer scroll entre el hero y la sección 01 antes de tocar el código del sitio. Se abre con `python3 -m http.server 4352 --bind 127.0.0.1 --directory design/hero-drops` en `http://localhost:4352/`. Arriba se elige la variante; se puede hacer scroll dentro, pulsar "Reproducir" o arrastrar el control de avance.

Usa las medidas, los tokens, el nombre estirable, la nube de partículas y la pila de cartas del sitio, copiados de `src/`. Cada fotograma depende solo de la posición del scroll, así que al subir se deshace igual. Por debajo de 768 px y con movimiento reducido no hay coreografía: las secciones van una detrás de otra.

- **Hoy:** la referencia.

## Qué hacen las referencias

Medido el 2026-12-16 a 1280×720, con rueda, en tiras de fotogramas cada 120 px.

- **north.cloud:** el hero mide 3 pantallas. El texto se va en la primera, línea por línea; un marco pequeño crece en el centro y, hacia 1,5 pantallas, el fondo pasa de negro a lila de golpe. El marco acaba siendo la retícula de la página.
- **santalarch.com:** la barra de navegación nace bajo el nombre gigante y se acopla arriba. Una frase se recorta en una línea fija; al llegar a una pantalla, dos planos negros se cierran sobre esa línea y la última palabra se invierte de negro a blanco sin moverse.
- **genomines.com:** casi no hay coreografía. El hero sube con la página mientras sus filamentos reaccionan; luego media pantalla de calma con un solo párrafo, y la imagen siguiente se fija a pantalla completa.
- **vault.hyperiux.com:** el fondo se queda fijo y el texto pasa por encima. Hay un tramo casi vacío con los logos y una frase tenue, y después un panel claro entra unos 35 px más angosto y se ensancha hasta los bordes.

Lo común: un solo elemento manda en cada tramo, algo se queda quieto mientras lo demás se mueve, y la sección nueva llega con un cambio claro de fondo. Hoy, entre el hero y Drops, el fondo apenas cambia (#11010c a #16011a).

## Variantes

Ronda 3, la actual. Toma el principio de cada referencia, no su forma:

- **1 · Umbral** (la barra de santalarch que se acopla): el título de Drops es el borde inferior del hero. Sube con la página y queda arriba como barra e índice de los tres proyectos. Es más corta que hoy y se conserva en móvil y con movimiento reducido, aunque allí la barra no se queda fija.
- **2 · Relevo** (el golpe de color de north y la inversión de santalarch): el hero se queda quieto, el morado del nombre sube y lo cubre, y lo que toca invierte sus colores. Detrás llega Drops. 1,25 pantallas.
- **3 · Estela** (los filamentos de genomines): la página se mueve como hoy y las partículas se estiran en líneas verticales. 1 pantalla. Es la que más dibuja por fotograma.
- **4 · Pausa** (la calma de genomines y vault): la nube se queda sola con una frase de "Sobre mí" antes de Drops. 1,6 pantallas, la más larga.

Ronda 2, un gesto tomado de cada web de referencia:

- **Marco** (north.cloud): el texto se va, la nube se queda y un marco se abre bajo el nombre hasta ser la tarjeta del primer proyecto.
- **Panel** (vault.hyperiux.com): la nube se queda quieta y Drops sube encima como un panel angosto que se ensancha hasta los bordes.
- **Corte** (santalarch.com): el nombre se borra al cruzar una línea fija y, cuando ya no queda nada, hay un corte seco a Drops. Es la más corta: 0,7 pantallas en vez de una.
- **Tarjeta** (genomines.com): el hero se recoge desde los bordes, queda como una tarjeta más y sale entero hacia arriba.

Ronda 1:

- **Cubrir:** el hero se queda quieto y Drops sube por encima, el mismo gesto con que cada carta tapa a la anterior.
- **Apertura:** la página se mueve como hoy y el nombre del primer proyecto se abre a lo ancho mientras entra, como ya hacen los otros dos.
- **Fundido:** el texto del hero se desvanece al subir y la nube queda sola un momento antes de Drops.

Antes hubo una ronda de cinco variantes más elaboradas (prensa, losas, partículas que forman la palabra) se descartó por rebuscada.

`lenis.min.js` es la copia de la versión instalada en el proyecto (licencia MIT).
