# Del hero a Drops: transiciones

Prototipo para elegir qué pasa al hacer scroll entre el hero y la sección 01 antes de tocar el código del sitio. Se abre con `python3 -m http.server 4352 --bind 127.0.0.1 --directory design/hero-drops` en `http://localhost:4352/`. Arriba se elige la variante; se puede hacer scroll dentro, pulsar "Reproducir" o arrastrar el control de avance.

Usa las medidas, los tokens, el nombre estirable, la nube de partículas y la pila de cartas del sitio, copiados de `src/`. Cada fotograma depende solo de la posición del scroll, así que al subir se deshace igual. Por debajo de 768 px y con movimiento reducido no hay coreografía: las secciones van una detrás de otra.

- **Hoy:** la referencia.

Ronda actual, un gesto tomado de cada web de referencia:

- **1 · Marco** (north.cloud): el texto se va, la nube se queda y un marco se abre bajo el nombre hasta ser la tarjeta del primer proyecto.
- **2 · Panel** (vault.hyperiux.com): la nube se queda quieta y Drops sube encima como un panel angosto que se ensancha hasta los bordes.
- **3 · Corte** (santalarch.com): el nombre se borra al cruzar una línea fija y, cuando ya no queda nada, hay un corte seco a Drops. Es la más corta: 0,7 pantallas en vez de una.
- **4 · Tarjeta** (genomines.com): el hero se recoge desde los bordes, queda como una tarjeta más y sale entero hacia arriba.

Ronda anterior:

- **Cubrir:** el hero se queda quieto y Drops sube por encima, el mismo gesto con que cada carta tapa a la anterior.
- **Apertura:** la página se mueve como hoy y el nombre del primer proyecto se abre a lo ancho mientras entra, como ya hacen los otros dos.
- **Fundido:** el texto del hero se desvanece al subir y la nube queda sola un momento antes de Drops.

Antes hubo una ronda de cinco variantes más elaboradas (prensa, losas, partículas que forman la palabra) se descartó por rebuscada.

`lenis.min.js` es la copia de la versión instalada en el proyecto (licencia MIT).
