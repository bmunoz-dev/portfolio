# MATERIAL como cintas de logos — diseño corto

## Intención

La matriz actual (12 tecnologías × 3 usos, en dos tablas) muestra demasiada información. bmunoz quiere que la sección enseñe de un vistazo con qué ha trabajado: el icono de cada tecnología, su nombre y un dato corto, en movimiento, con la referencia de los carruseles de Framer y Squarespace pero en el estilo brutalista del portafolio, sin copiarlos.

## Objetivos

- Cada tecnología es una baldosa cuadrada con borde duro: logo grande monocromo, nombre en mayúsculas y las marcas cortas de dónde se usó (DESARROLLO REAL / PROYECTOS PROPIOS / SENA, con los mismos colores de marca que hoy).
- Dos cintas horizontales que se desplazan solas en sentidos opuestos: la primera con lenguajes y frameworks, la segunda con datos e infra (6 baldosas cada una).
- La cinta se pausa al pasar el mouse y se puede arrastrar con el mouse o con el dedo; al soltarla sigue girando desde donde quedó. Cada cinta lleva un subtítulo con sus categorías (por ejemplo "Lenguajes · Frameworks"), sin numeración. No hay botón de pausa: bmunoz lo pidió quitar (2026-12-10), aunque WCAG 2.2.2 pide un control de pausa para teclado.

## No objetivos

- No hay detalle al hacer clic (sería la opción C; se puede sumar después).
- El contexto largo ("Schemas, migrations and triggers") no se muestra en la vista principal. Se conserva en `stack.json` y en el esquema por si se usa más adelante.
- No se cambia el contenido de `stack.json` ni el número de tecnologías.

## Anti-objetivos

- Que se sienta como un clon de Framer o Squarespace: sin esquinas redondeadas, sin capturas, sin sombras suaves.
- Que el movimiento estorbe: con "reducir movimiento" activado las baldosas se muestran quietas en una grilla.
- Que un lector de pantalla oiga las tecnologías repetidas: la copia que se usa para cerrar el bucle va con `aria-hidden` e `inert`.

## Enfoques considerados

- **A. Dos cintas que se mueven solas (elegido).** Es lo que se pidió (iconos, nombre y algo corto), es lo más barato de construir y 12 tecnologías llenan bien dos filas. Pierde la lectura pausada.
- **B. Tarjetas grandes arrastrables por categoría.** Más ordenadas, pero son solo 4 tarjetas, poco para un carrusel.
- **C. A + detalle al hacer clic.** Lo mejor de ambas, pero con más trabajo y más cuidado de accesibilidad. Queda como posible paso posterior.

## Decisiones

- Logos: trazados SVG de Simple Icons (CC0), copiados a un módulo local con un solo color (`currentColor`), sin dependencia en tiempo de ejecución. *Decisión de Claude.*
- SQL y Testing no tienen un logo propio adecuado: se muestran con un glifo tipográfico en la fuente mono del sitio, con el mismo tamaño que los logos. *Decisión de Claude.*
- Animación con CSS (`@keyframes` y `translateX` sobre una pista duplicada), no con GSAP: es un bucle continuo y no hace falta más. La segunda fila va en sentido inverso. *Decisión de Claude.*
- La reducción de movimiento se respeta con `prefers-reduced-motion` en CSS, en línea con `useMotionPrefs`. *Decisión de Claude.*
- Se mantienen `data-material-item` y `data-material-usage` para que los e2e sigan teniendo de dónde agarrarse; se actualizan los tests de `e2e/page.spec.ts` que dependen de la tabla.
- Celular: las mismas dos cintas, con baldosas más pequeñas.

## Lo que queda al constructor

Tamaño exacto de las baldosas, velocidad de las cintas y separación entre ellas, ajustados al ojo en el navegador; las claves nuevas del diccionario, si hacen falta, en `en.json` y `es.json` a la vez (las vigila `parity.test.ts`).
