# Umbral: del hero a Drops (diseño)

Fecha: 2026-12-16 · Tamaño: cambio pequeño · Estado: aprobado e implementado

Prototipo: `design/hero-drops/`, variante `umbral`.

## Ajuste del mismo día: nada de Drops en la primera pantalla

Al verlo en el sitio, la barra fija al pie del hero no convenció: Drops se notaba antes de tiempo. Lo que sigue manda sobre el resto del documento donde se contradigan.

- El hero vuelve a medir la pantalla completa (`100svh`) y la flecha desaparece.
- La sección se arma con el scroll mientras entra (`buildDropsEntrance`): la línea de la barra se traza desde la izquierda, el título y luego cada nombre suben desde ella, y la primera carta sube a su sitio mientras su nombre se abre. Al subir se desarma igual. Queda completa antes de fijarse.
- En móvil la línea y el título hacen lo mismo con una animación CSS ligada al scroll, sin cargar GSAP. Donde el navegador no la soporta, la barra aparece ya terminada. Con movimiento reducido, también.
- El índice, el acople arriba y los clics no cambian.

## Intención

Hoy el paso del hero a Drops se siente plano: el fondo apenas cambia y la primera pantalla no anuncia que debajo hay proyectos. Con Umbral, el título de Drops es el borde inferior del hero. Sube con la página y queda arriba como barra e índice mientras se recorren las cartas. Es un solo gesto y acorta el recorrido.

## Qué cambia

- **Barra.** Una franja de alto `--nav-h` (64 px en móvil, 76 px desde 768 px), con el fondo de Drops (`--strip`) y una línea `--rule` arriba y abajo. A la izquierda va `01 DROPS`, que sigue siendo el `h2#work-title`. A la derecha, los nombres de los proyectos y una flecha decorativa.
- **Hero.** Mide `100svh - var(--nav-h)`, de modo que la barra se ve completa al cargar. El alto mínimo actual del hero se reduce en la misma medida. El nombre conserva su tamaño.
- **Drops fijado.** La barra es el borde superior de la sección. Al fijarse queda a la altura de ES/EN y MENÚ, que flotan sobre su derecha. La columna izquierda pierde el título: el resumen del proyecto sube y el contador `01 / 03` sigue abajo.
- **Índice.** Los nombres son enlaces a cada carta (`#drop-<slug>`). Con la pila fijada, un clic lleva al punto en que esa carta está encima, y el nombre activo se marca con tinta y subrayado morado. Sin la pila son anclas normales.
- **Flecha.** Se desvanece durante el primer tercio del recorrido. Es lo único animado aparte del scroll.

## Por tamaño y preferencia

| Caso | Barra | Índice | Se queda arriba |
|---|---|---|---|
| Escritorio con puntero fino, desde 1024 px | sí | sí | sí, con el pin de Drops |
| De 768 a 1023 px | sí | no, chocaría con ES/EN y MENÚ | según haya pin |
| Móvil | sí | no | no, pasa con la página |
| Movimiento reducido | sí | según el ancho | no |

## Cómo se construye

- La barra se renderiza siempre en el servidor como primer hijo de la sección, antes de `.layout`. `DropsStack` mantiene un solo árbol en todos los modos, para no perder el foco del teclado al activarse la pila.
- El pin no cambia: ya arranca cuando la sección toca el borde superior. El vuelo de la nube se calcula con la altura del hero y se ajusta solo.
- El nombre activo se escribe en el DOM desde `onActive`, igual que el contador. El clic en el índice reutiliza el cálculo de posición que ya usa el foco por teclado.
- La etiqueta accesible del índice se añade a los diccionarios `es` y `en`.
- `scroll-margin-top` de `#work` pasa a 0 en todos los modos, porque la barra ya deja sitio a la navegación.

## Qué no cambia

La pila de cartas y sus animaciones, el nombre estirable, la nube, los textos del hero y las demás secciones. No hay librerías nuevas ni recorrido extra.

## Alternativas

1. **La barra dentro de Drops (elegida).** Usa el pin que ya existe. El título queda en su sección y el HTML conserva su orden.
2. **Una barra `position: sticky` entre el hero y Drops.** Funcionaría sin JavaScript, pero el título saldría de su sección y habría que coordinarla con el pin.
3. **Una barra en el hero que se transforma en el título.** Duplica el texto y añade una segunda animación.

## Comprobación

- E2E que hay que actualizar: los dos de `hero.spec.ts` que exigen que el hero mida la pantalla completa. Ahora hero más barra miden la pantalla.
- E2E nuevos: la barra se ve entera al cargar (escritorio y móvil); queda en el borde superior al fijarse; no se cruza con la navegación a 1024 y 1440 px; un clic en un nombre trae su carta; el nombre activo cambia con el scroll; con movimiento reducido el enlace lleva a su carta.
- Todo lo que corre CI: lint, typecheck, test, build, e2e y Lighthouse. Atención especial al LCP y al CLS, porque el título en Anton pasa a la primera pantalla.
