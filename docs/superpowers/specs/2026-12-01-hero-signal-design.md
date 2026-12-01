# Hero "Señal": cada petición toma forma — Documento de diseño

Fecha: 2026-12-01 · Estado: aprobado por el autor (preview `assets/hero-directions.html#d4`) · Reemplaza: el revelador Lumos de `2026-12-01-hero-lumos-design.md` (varita, capa revelada y bajada al hacer scroll).

## 1. Intención

El autor pidió un hero más original y alineado con sus referencias (propagande.studio, vadimcarazan.com, rishabh-upadhyay.com): fondo casi negro, una sola pieza visual central, el nombre grande anclado abajo, una fila de metadatos diminuta arriba y casi nada de interfaz. La varita se descarta. La pieza central pasa a ser una nube de puntos en 3D que toma una forma distinta para cada ruta de la API: la respuesta "toma forma".

## 2. Lo que ve el usuario

- **Header global (todas las páginas), desde 1100 px:** logo · Currently (rol y empresa) · Based in (Medellín, CO y la hora local de Medellín) · Status (punto y "ALL SYSTEMS NOMINAL" del estado real) · Navigation (cuatro enlaces e idioma). Cada celda con una etiqueta gris diminuta encima. Por debajo de 1100 px el header queda como antes.
- **Marco:** el hero vive dentro de un marco de 1 px con dos cortes diagonales (arriba a la izquierda y abajo a la derecha).
- **Arriba a la izquierda:** una frase corta por ruta (parte en blanco, parte en gris) y la línea de estado real (`200 OK · 41 ms · application/json`).
- **Arriba a la derecha:** las cuatro rutas como píldoras (`role="tablist"`, flechas, Home y End).
- **Centro:** la nube de puntos (canvas 2D). Formas: esfera (`/whoami`), base de datos de tres discos (`/stack`), handshake: dos nodos, cliente y servidor, unidos por arcos con paquetes lavanda que van y vuelven (`/availability`; decisión del autor, preview `assets/hero-availability-shapes.html#link`), onda (`/drops`). Gira despacio y el cursor empuja los puntos.
- **Abajo a la izquierda:** el titular en dos líneas (Anton), el de la API; segunda línea en contorno morado. El efecto de letras al cambiar de ruta se conserva.
- **Abajo a la derecha:** tres datos de la respuesta (etiqueta y valor), el texto de la ruta, el botón principal de la ruta y "Download CV", y el índice (`/02 of 04 · stack`).

Todo lo de arriba a la izquierda y abajo a la derecha cambia con la ruta, con un fundido corto.

| Ruta | Botón principal | Destino |
|---|---|---|
| `/whoami` | See the work | `#work` |
| `/stack` | See the full stack | `#material` |
| `/availability` | Write to me | `#contact` |
| `/drops` | Read the case studies | `#work` |

## 3. De dónde sale cada dato

- **Titular y tres datos:** de la respuesta real de `GET /profile/:section` (o del respaldo local, que tiene la misma forma). Los datos se leen de `data` con un formateador por ruta (`src/lib/hero-facts.ts`); si la forma no es la esperada, la fila se omite en vez de inventar.
- **Frase, texto y botones:** diccionarios ES/EN (`hero.copy.<ruta>`). En `/whoami` el texto es el tagline del perfil.
- **Hora de Medellín:** se pinta en el cliente después de montar (en el servidor, `--:--`), para no romper la hidratación.

## 4. Lo que se quita

La varita (`LumosWand`, `lumosMath`), la capa revelada (`XrayLayer`, `xray-highlight`, `getXraySnippets`), la bajada bajo la luz al hacer scroll (`buildHeroDive`, `diveStore`; la reemplaza la dispersión de la sección 5), el pie del hero (SYS.TIME y estado: el estado pasa al header), la pill de disponibilidad (pasa a los datos de `/availability`) y la línea de escaneo. Los archivos de `content/xray/` quedan en el repo sin uso hasta que el autor decida.

## 5. Movimiento

- **Scroll en escritorio: dispersión** (decisión del autor). En el modo `full` (puntero fino, ≥ 768 px, sin movimiento reducido) el hero queda fijo una pantalla. Al bajar, la nube se abre hacia los bordes y se apaga (`scatterStore`), la frase, las pestañas y el bloque inferior se desvanecen, y el titular sube 80 px y se apaga; luego entra Drops. Todo va atado al scroll y se revierte al subir. En móvil, táctil y movimiento reducido no hay pin.
- Entrada única al cargar (letras del titular) y efecto de letras al cambiar de ruta, como antes.
- La nube aparece armada y quieta; empieza a girar con la primera interacción (puntero, scroll, toque, teclado) o tras 4 s de inactividad, para no competir con la carga. Se detiene fuera de pantalla y con la pestaña oculta; en táctil dibuja a 30 fps. Con `prefers-reduced-motion`: sin giro ni empuje, los puntos saltan a la forma nueva sin transición.
- Sin JavaScript: el hero se ve completo con `/whoami` y su respaldo local; la línea de estado dice "offline · local data".

## 6. Restricciones

Las del spec original siguen: LCP en texto del servidor (el canvas se carga en un chunk aparte y no puede ser el LCP), Lighthouse móvil ≥ 85 en rendimiento y ≥ 95 en accesibilidad, sin dependencias nuevas, texto nuevo en ES y EN, nada que no venga de una petición real se muestra como real.
