# Menú: dirección "Póster" — Documento de diseño

Fecha: 2026-12-10. Maqueta de referencia: `design/brutalismo/menu-direcciones.html`, opción **B · Póster** (las opciones A y C quedan en el mismo archivo como descartadas).

Base: se construye encima del trabajo sin commit del árbol actual (hero nuevo con `HeroName` y `StarField`, `SiteMenu`, `e2e/menu.ts` y los cambios en `Nav`, estilos y diccionarios). Ese trabajo no se commitea por separado antes; el póster se suma a él. Cualquier cambio en `StarField` tiene que dejar el hero igual que está hoy en el árbol.

## 1. Intención

El panel que abre el botón MENÚ funciona y es brutalista, pero es el overlay de "lista gigante a pantalla completa" que usa medio internet: se ve básico. Quiero que abrir el menú se sienta como abrir un afiche, con la misma tensión tipográfica del resto del sitio, y que además cuente algo de quién soy, no solo lleve a una sección.

Las referencias son tres pines de Pinterest: la carta de bebidas de Brutø (palabras deformadas para llenar su caja, palabras en vertical), el póster "Brutalism" de cuatro piezas y, sobre todo, el póster "Good Things Take Time": titulares condensados enormes y apilados sobre una imagen, notas pequeñas en mono repartidas alrededor y texto vertical en el borde. De esas tres, se eligió la composición de "Good Things Take Time".

## 2. Metas, no metas y lo que sería un fracaso

Metas:

- El panel se ve como un póster: las cuatro secciones (Trabajo, Experiencia, Sobre mí, Contacto) apiladas en tipografía condensada que ocupa casi toda la altura, sobre la nube de puntos del hero, con notas en mono alrededor.
- Cada palabra lleva al lado una nota con su número y un dato real de esa sección.
- La nube de puntos es la misma del hero (`StarField`), viva, no una imitación.
- Se conserva todo lo que el menú ya resuelve: ver la sección 6.

No metas:

- Cambiar el botón MENÚ/CERRAR, el selector ES/EN o la barra fija de arriba a la derecha.
- Agregar secciones nuevas o cambiar a dónde lleva cada enlace.
- Llevar el grano o la textura de papel de las referencias al resto del sitio.
- Una foto mía. Se decidió que el portafolio siga sin mostrar mi cara: la nube de puntos ocupa el lugar que en la referencia tiene la persona.

Sería un fracaso, aunque funcione:

- Que se lea como una plantilla de "poster menu" sin relación con el sitio: la nube, la paleta (negro, tinta, cobalto) y Anybody tienen que ser las del sitio.
- Que el menú pierda accesibilidad respecto a hoy: foco visible, orden de tabulación lógico, Escape, movimiento reducido, contraste AA en las notas.
- Que abrir el menú encima del hero ponga a animar dos nubes a la vez.
- Que en un teléfono las palabras se corten o las notas se pisen.
- Que el repo público muestre algo sensible de la empresa (regla del repo: solo lo que ya está en los diccionarios y el contenido).

## 3. Enfoques considerados (para la nube)

1. **Reusar `StarField` en vivo (elegido).** El panel monta el mismo componente en un recuadro a la derecha, con una máscara radial para que se desvanezca en los bordes. Es la figura del hero y respira igual. El costo es que, con el menú abierto sobre el hero, habría dos canvas animando: el del hero se pausa mientras el menú está abierto.
2. **Un fotograma fijo de `StarField`.** Misma textura y sin costo, pero queda quieto y el póster pierde vida. Descartado.
3. **Trama de puntos en CSS** (como la maqueta). Lo más barato, pero es una retícula regular, no la nube orgánica, y se nota que son dos cosas distintas. Descartado.

## 4. La composición (escritorio, desde 768 px)

Fondo `--bg` a pantalla completa, como hoy. De atrás hacia adelante:

- **La nube**: un recuadro a la derecha, de unos 42 % del ancho por 80 % del alto, centrado hacia la mitad derecha, con máscara radial (opaco en el centro, transparente hacia los bordes). Las palabras largas (EXPERIENCIA) pueden pasar por encima de su borde izquierdo: esa superposición es parte de la referencia.
- **Las palabras**: lista apilada arriba a la izquierda, en Anybody 900 con `wdth` condensado (~58), interlineado ~0.8, tamaño tal que las cuatro líneas ocupen casi todo el alto libre entre la barra superior y el pie. La sección actual (`aria-current="location"`, como hoy) va en `--acc-2`.
- **Nota por palabra**: a la derecha de cada palabra, alineada con su parte de arriba, en JetBrains Mono pequeño y en mayúsculas: el número (01–04) en `--ink` y debajo una o dos líneas en `--ink-2`.
- **Bloques sueltos** en mono, con una raya corta debajo, repartidos sobre la zona de la nube: nombre y rol, "Empiezo por los datos" y "Lo que nadie ve y todos usan".
- **Borde derecho**: una tira vertical en mono espaciado con "Medellín · CO", las coordenadas y "Edición 2026", separados por filetes.
- **Pie**: filete `--line` a todo el ancho y debajo tres piezas: "B. Muñoz" a la izquierda, al centro el punto de estado + el texto de estado del backend + la hora de Medellín, y "MMXXVI" a la derecha.

## 5. Interacción y movimiento

- **Al pasar el cursor o enfocar con teclado una palabra**: las demás palabras quedan solo en contorno (relleno transparente, trazo `--line`), la palabra activa se ensancha un poco sobre `wdth` (~58 → ~72) y su nota pasa a `--acc-2`. Con foco de teclado se ve además el anillo de foco del sitio.
- **Táctil**: no hay hover; las notas se ven siempre y la sección actual va en cobalto.
- **Apertura**: se mantiene el barrido con `clip-path` de hoy. Propuesta mía: después del barrido las palabras suben línea por línea con un desfase corto y las notas aparecen al final, sin pasar de ~0.8 s en total.
- **Movimiento reducido**: sin barrido, sin entrada escalonada, sin ensanche animado (el cambio de estado es instantáneo) y la nube muestra un solo cuadro quieto, como ya hace `StarField`.

## 6. Lo que se conserva tal cual

Lo que ya hacen `SiteMenu.tsx` y `NavLinks.tsx`: la página de atrás queda `inert` y con el scroll bloqueado, el foco va al primer enlace al abrir, Escape cierra y devuelve el foco al botón, un enlace cierra el panel antes de navegar, el enlace actual se marca con el `IntersectionObserver` de la franja al 40 %, y fuera de la home los enlaces vuelven a `/{lang}#sección`. También se quedan los atributos `data-menu-button` y `data-menu-panel`, los enlaces dentro de un `nav` (los usa `e2e/menu.ts`) y `data-cursor="open"` en cada enlace.

## 7. Teléfonos (menos de 768 px) — propuesta mía

- Las palabras se apilan a todo el ancho, con el `wdth` ajustado para que EXPERIENCIA quepa (como hoy con `--links-wdth`).
- La nota de cada palabra baja a una sola línea en mono debajo de ella.
- La nube queda detrás de las palabras, centrada y más tenue, para que el texto mantenga contraste.
- Los bloques sueltos y la tira vertical se ocultan.
- El pie apila sus piezas, y el selector ES/EN se queda dentro del panel como hoy (`panelLang`).

## 8. Contenido de las notas

Todo en los dos idiomas, con claves nuevas en `src/i18n/dictionaries/{es,en}.json` bajo `nav` y respetando la prueba de paridad. Los datos salen del contenido que ya existe, no se inventan:

- 01 Trabajo: cantidad de drops (de `content/drops/{lang}`) y sus nombres.
- 02 Experiencia: la versión más reciente del changelog y su período ("v1.0 → hoy").
- 03 Sobre mí: una línea fija del diccionario ("quién está detrás de la API").
- 04 Contacto: el correo de `content/{lang}/profile.json`.
- Bloques: nombre y rol de `profile.json`/`hero`; "Empiezo por los datos" de la frase de `about.json` o una clave propia; "Lo que nadie ve y todos usan" del `tagline` de `profile.json`.
- Pie: la hora con `MedellinClock` y el estado con `StatusDot` + `StatusFoot`, los mismos componentes de hoy.

Hoy la celda "Ahora" muestra "Desarrollador backend, Home Power". En el póster, el rol va en el bloque de nombre; el nombre de la empresa puede ir ahí mismo, porque ya es público en el diccionario.

## 9. La nube dentro del menú

- `StarField` se monta dentro del panel solo mientras está abierto, para no gastar nada con el menú cerrado.
- Mientras el menú está abierto, la nube del hero se pausa: queda tapada y no tiene sentido animarla.
- Contraste (decisión mía, tras la revisión): el brillo central de `StarField` llega casi a blanco y el texto claro encima no pasa AA. En el menú la nube va atenuada (opacidad o intensidad alrededor de 0.55, como en la maqueta) y ningún texto se apoya sobre el núcleo brillante: los bloques sueltos y las notas se colocan sobre la zona tenue de la nube o fuera de ella. Si hace falta, `StarField` recibe una opción de intensidad además de la de encuadre.
- El encuadre en un recuadro pequeño tiene que dejar la nube reconocible (el brillo central visible, no un campo de estrellas disperso). `StarField` hoy calcula escala y centro pensando en el hero a pantalla completa, así que probablemente necesite una variante o parámetros de encuadre.

## 10. Lo que queda en manos de quien lo construya

- Cómo se pausa la nube del hero (un atributo en `<html>`/`<body>` que lea el bucle de `StarField`, un store pequeño o una prop).
- La API exacta de `StarField` para el encuadre del menú.
- Los tamaños finos de tipografía y posiciones, mientras respeten la composición de la sección 4 y la maqueta.
- Revisar la etiqueta del cursor personalizado sobre las palabras del menú: en una captura de hoy, sobre CONTACT solo se ve "EN" en vez de "OPEN". Hay que confirmar si es un bug y corregirlo si lo es.
- Actualizar los tests de `Nav`/`SiteMenu` y los e2e que dependan de las celdas de meta de hoy.
