# DROPS con la piel "Carta" — diseño corto

Fecha: 2026-12-10. Maqueta de referencia: `design/brutalismo/drops-direcciones.html`, variante **A2 · Carta** (A1 Afiche y A3 Plancha quedan en el mismo archivo como descartadas).

## Intención

A bmunoz le gusta cómo funciona hoy DROPS (la pila fijada con scroll, el contador grande "01 / 03", las barras de progreso), pero quiere que hable el mismo idioma brutalista del hero, del menú póster y de las cintas de MATERIAL: letras, bordes y animaciones. Se cambia la piel, no la estructura. Y con menos texto: el detalle de cada proyecto ya está en la página del drop.

## Objetivos

- El nombre de cada drop va partido en filas del mismo tamaño, en Anybody 900, y cada fila se deforma a lo ancho (eje `wdth`) para llenar la caja, como la carta de Brutø que inspiró el menú.
- Cada tarjeta muestra solo: el tipo en una etiqueta mono con fondo cobalto, "DROP 0N", el nombre, la cifra si la hay y "Ver drop →".
- Al entrar una tarjeta, sus filas se abren de `wdth` 50 hasta su ancho final, al ritmo del scroll. La tarjeta que queda tapada pasa a verse en contorno (relleno transparente, trazo `--line`), como las palabras del menú.
- Al pasar el mouse o enfocar con teclado la tarjeta de arriba, pasa a azul noche (24 % de `--acc` sobre `--paper`, cerca de `#151c3f`) con borde `--acc-line`; el nombre sigue en `--ink` y el número y la cifra pasan a `--acc-2`. (Antes se llenaba de cobalto completo; se cambió el 2026-12-10 porque era la mancha de color más fuerte de la página.)
- Las tres líneas finas de cobalto del hero van detrás de la sección.
- El número grande del contador pasa a Anybody 900 condensado, con el mismo contorno cobalto de hoy.

## No objetivos

- No cambian la pila, el pin, las barras, el contador ni su lógica (`DropsStack`, la línea de tiempo y el atajo del enlace `#work`), salvo lo necesario para animar el ancho y el contorno.
- No se muestran el resumen, el stack ni los enlaces en la tarjeta. El resumen sigue en el contenido y en la página del drop (metadatos y cabecera).
- El título de sección `01 DROPS` sigue con `SectionHeader` en Anton, igual que las demás secciones.

## Anti-objetivos

- Que el nombre se corte, se salga de la caja o salte de tamaño al cargar la fuente.
- Perder accesibilidad: foco visible, contraste AA (blanco sobre `#1f3cc4` pasa), movimiento reducido y la lista simple en celular.
- Volver a llenar la tarjeta de texto.

## Enfoques considerados

- **A1 · Afiche:** el nombre en una línea al pie, tira vertical "DROP 01 · 2026", resumen y sombra dura. Con más texto. Descartada.
- **A2 · Carta (elegida):** filas deformadas que llenan la caja. Es la que más personalidad tiene con menos texto y la más cercana al menú.
- **A3 · Plancha:** sin caja, solo una raya gruesa arriba. La más limpia, pero se aleja de las tarjetas de MATERIAL. Descartada.

## Decisiones de Claude (corregibles)

- **Cómo se parte el nombre:** por espacios ("NEXUS / SOFT", "PORTAFOLIO / + API"). Un nombre de una sola palabra puede indicar sus filas con un campo opcional nuevo en el frontmatter, `rows` (por ejemplo `rows: [AND, ERP]` en andERP), en los dos idiomas. Si no lo trae, queda en una fila.
- **Ajuste del ancho:** en el cliente, cuando la fuente ya cargó y con un `ResizeObserver`. Todas las filas comparten un tamaño, limitado por el alto de la caja y por la fila más larga a `wdth` 50. Cada fila busca el `wdth` (50–150) que la deja de borde a borde y lo guarda en una variable CSS. Antes de medir, las filas se ven a `wdth` 100 con un tamaño fijo, para que no se salgan.
- **Animación:** el ancho se anima con una variable CSS desde `buildDropsTimeline`, en el mismo tramo en que la tarjeta sube; el contorno se activa con un atributo (`data-covered`) cuando la tarjeta queda tapada. No se agrega librería.
- **Movimiento reducido y celular:** sin pila, como hoy. Las filas se muestran directo con su ancho final, sin animación, y la caja tiene una altura mínima para que la carta respire.
- **Tests:** se mantienen `data-drop`, `data-status`, `data-drops-current` y `data-drops-kind`. El e2e que busca el texto "DROP 01 · CASE STUDY" se ajusta al nuevo orden (tipo y número por separado).

## Lo que queda a quien lo construya

Tamaños finos, márgenes de la caja y el desfase exacto de la apertura del ancho, ajustados a ojo en el navegador contra la maqueta. Revisar que las tarjetas "coming soon", si vuelven a usarse, sigan funcionando con la misma piel (sin "Ver drop").
