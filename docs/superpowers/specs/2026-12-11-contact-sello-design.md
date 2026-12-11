# CONTACT con la dirección "Sello" — diseño corto

Fecha: 2026-12-11. Maqueta de referencia: `design/brutalismo/contact-sello.html` (dirección B de tres; A · Firma y C · Directorio se descartaron sin maqueta).

## Intención

La sección 04 CONTACT es la única que no habla el idioma brutalista del resto del sitio: dos cajas pequeñas lado a lado, una lista de enlaces con aspecto de panel de control y un formulario disfrazado de terminal (luces de ventana, prompt, heredoc, barra de vim), que es el cliché de "desarrollador" de medio internet. Además repite el título dos veces ("04 CONTACT" y "HABLEMOS") y no tiene ninguna letra deformada.

bmunoz quiere rediseñarla con el mismo lenguaje del hero, el menú póster, las cartas de DROPS y las cintas de MATERIAL. Las referencias fueron cuatro pines de Pinterest (contacto oscuro con palabra fantasma, contacto verde con el formulario montado sobre la palabra, "cONTACT" apoyado como piso, ficha de estudio de arquitectura con banda negra), usados solo como inspiración. De ellos se tomó: el formulario como un bloque de color plano montado sobre una palabra gigante, cada canal como una casilla con su flecha y la ficha de datos con etiquetas.

## Objetivos

- **La palabra es el título.** CONTACTO (ES) / CONTACT (EN) en Anybody 900, en contorno gris (`--ink-3`), a todo el ancho de la sección: una sola fila con un tamaño y un `wdth` que la llevan de borde a borde, como las cartas de DROPS. Reemplaza a `SectionHeader` y a "Hablemos". El número `04` va en mono, en `--acc-2`, sobre la primera letra.
- **El sello.** El formulario es un bloque cobalto plano (`--acc`, borde `--acc-line`, esquinas rectas) montado sobre la parte baja derecha de la palabra: en escritorio ocupa las columnas 6 a 12 y sube un 30 % del tamaño de la palabra sobre ella.
- **El momento: el envío se ve en la palabra.** Mientras sale la petición, las letras se rellenan de tinta una por una. Si la API responde con éxito, la palabra termina de llenarse y queda llena; si falla, se vacía en orden inverso. "Escribir otro mensaje" la vacía.
- **Los canales en una ficha.** A la izquierda del bloque, debajo del texto de entrada: CORREO a lo ancho en la primera fila (con COPIAR), y LINKEDIN, GITHUB y CV en tres casillas debajo. Etiqueta en mono, valor en Anybody condensado, flecha arriba a la derecha. Al pasar el cursor o enfocar, la casilla pasa a azul noche (`#151c3f`, el mismo de las cartas de DROPS) con borde `--acc-line`, la flecha se mueve y el valor se subraya.
- **Una franja de datos reales al pie de la sección:** "Medellín · CO", la hora local en vivo (el `MedellinClock` que ya existe) y "Respuesta al correo que dejes".
- **Campos de formulario sin terminal:** etiqueta en mono arriba y una línea de 2 px debajo, texto en Inter blanco. El botón es un bloque blanco con texto negro que sube 2 px al pasar el cursor y baja 1 px al presionar.
- **El comprobante se imprime dentro del bloque** al enviar: las mismas filas de hoy (DE, RESPONDER A, FECHA, ESTADO 202 ACCEPTED) en blanco sobre cobalto, el sello ENVIADO en Anybody con borde blanco que cae girado, y "Escribir otro mensaje".
- **API caída:** el bloque pierde el cobalto (fondo `--paper`, borde `--line`), los campos se ven apagados y deshabilitados y aparece el enlace "Enviar un correo", como hoy.
- **Una pantalla en escritorio:** la sección mide `100svh` desde 1024 px, con la palabra limitada al 39 % del alto de la ventana para que todo quepa a 1024×768 y a 1440×900.
- Las tres líneas finas de cobalto del hero van detrás de la sección, como en DROPS.

## No objetivos

- No cambia la lógica de `ContactForm`: validación, mapeo de errores 400, 429, 503 y red, el campo trampa, `Ctrl/⌘ + Enter`, el envío doble bloqueado, el estado `unavailable` que se libera cuando vuelve la API, el foco en el primer campo con error y en "Escribir otro mensaje".
- No cambia `portfolio-api` ni el contrato de `POST /contact`.
- No cambian el pie (END.), el menú ni los textos de otras secciones.
- No se agrega una foto ni un efecto de shader.

## Anti-objetivos

- Que la palabra se corte, se salga de la sección o salte de tamaño al cargar la fuente (antes de medir se oculta, como en DROPS).
- Que el relleno de la palabra prometa algo que no pasó: solo queda llena con una respuesta 2xx real.
- Perder accesibilidad: el título se lee una vez ("04 Contacto"), las letras son presentacionales; foco visible en todo; cada error debajo de su campo; contraste AA (blanco sobre `#1f3cc4` es 8.4:1; las etiquetas en `#d4dafb` sobre cobalto pasan AA); con movimiento reducido la palabra se llena o vacía de una vez, sin escalonado.
- Que el teléfono quede con scroll horizontal a 320 px.
- Volver al cliché de la terminal o a las sombras desplazadas del neo-brutalismo.

## Enfoques considerados

- **A · Firma:** ESCRÍBEME a todo el ancho apoyado abajo, como un eco del nombre del hero, con la ola del hero sobre las letras. Descartada: choca con el END. gigante del pie, que está justo debajo.
- **B · Sello (elegida):** la palabra en contorno con el formulario estampado encima. Es la única donde el movimiento cuenta algo real (el envío) y no decora; reusa el contorno que ya usan END. y las cartas tapadas de DROPS, y no repite la composición del menú.
- **C · Directorio:** los canales como cuatro filas gigantes deformadas y el formulario en una banda `→ ESCRÍBEME ←`. Descartada: se parece demasiado al menú póster (palabras apiladas con notas).

## Composición

Escritorio (desde 1024 px), de arriba abajo, dentro del gutter de la página:

1. La palabra, a todo el ancho, con `04` encima de la C.
2. Una rejilla de 12 columnas: a la izquierda (1–5) el texto de entrada (`contact.intro`) y la ficha, que se estira hasta el fondo del bloque; a la derecha (6–12) el bloque, montado sobre la palabra. Entre 1024 y 1279 px se reparte mitad y mitad (1–6 y 7–12) para que LINKEDIN, GITHUB y CV quepan en una línea.
3. La franja de datos, pegada al fondo de la sección, con un filete `--rule` arriba.

El bloque: una cabecera en mono ("MENSAJE · POST /CONTACT" a la izquierda; punto de estado y "API · EN LÍNEA" a la derecha, con los colores de estado de hoy), luego Nombre y Correo en dos columnas, Mensaje a lo ancho (crece hasta llenar el alto que le queda al bloque), y abajo el botón con la ayuda "Ctrl + Enter también envía · 0 / 2000".

Tablet y teléfono (menos de 1024 px): la palabra se ajusta solo al ancho; debajo van el texto de entrada, el bloque (la acción principal) y la ficha; la sección crece con lo que tiene. Por debajo de 520 px la ficha va en una columna y el botón ocupa todo el ancho.

## Decisiones de Claude (corregibles)

- **El relleno se maneja con CSS, no con estado compartido.** `ContactForm` ya pone `data-state` en el `<form>` (`idle`, `sending`, `sent`, `error`, `rate-limited`, `unavailable`). La sección lee ese estado con `:has()` y cada letra lleva su índice en `--i`: con `sending` se encienden las cinco primeras con `transition-delay: calc(var(--i) * 140ms)`; con `sent`, todas con `calc(var(--i) * 90ms)`; con cualquier otro estado se apagan con el retraso inverso. Así no hay que subir el estado ni tocar la lógica del formulario.
- **El ajuste de la palabra** reusa `fitSize` y `fitWdth` de `src/motion/drops/fitRows.ts` con una sola fila, en un componente nuevo `ContactWord` con el mismo patrón que `DropTitle` (medir cuando la fuente cargó y en cada cambio de tamaño, `--fs` y `--wd` como variables CSS, la copia de texto oculta para lectores de pantalla y las letras con `aria-hidden`). El alto disponible es el 39 % de la ventana desde 1024 px; por debajo manda el ancho.
- **El texto de la palabra** sale de `dict.nav.contact` ("Contacto" / "Contact") en mayúsculas; no hace falta una clave nueva.
- **Claves del diccionario.** Se agregan `contact.localTime` ("Hora local" / "Local time") y `contact.replyNote` ("Respuesta al correo que dejes" / "Reply goes to the email you leave"). Se quitan las que solo servían a la terminal o al título doble: `contact.title`, `contact.prompt`, `contact.command`, `contact.hint`, `contact.chars` y `contact.receipt.hint`. Las demás se mantienen. Las etiquetas de la ficha salen de claves existentes: `contact.email` en mayúsculas para CORREO, "LINKEDIN", "GITHUB" y "CV" fijas como hoy.
- **El contador** queda como "0 / 2000", sin la palabra "caracteres".
- **El cursor del sitio** muestra ESCRÍBEME sobre la sección (`data-cursor="write"`, como hoy) y ENVIAR sobre el botón de envío (`data-cursor="send"`; la clave `cursor.send` ya existe y hoy no la usa nadie: el botón dice ABRIR).
- **Se mantienen los ganchos de los tests:** `#contact-form-slot`, `[data-contact-card]` (pasa a la ficha), `data-state` y `data-outcome`, `data-api-state`, `data-contact-receipt`, los id `cf-*` y `data-cursor="write"` en la sección.
- **Tests que cambian:** el de ContactForm "counts message characters and switches to INSERT" pasa a comprobar solo el contador; "shows the live API state in the window bar" pasa a la cabecera del bloque; el e2e "the contact terminal fits a phone" se renombra y además comprueba la palabra a 320 px. Se agrega un test de `ContactWord` (las letras con `--i`, la copia oculta) y un e2e de que la palabra queda llena tras un envío 202 y vacía tras un 500.

## Lo que queda a quien lo construya

Tamaños finos, la cantidad exacta que el bloque sube sobre la palabra y los tiempos del relleno, ajustados a ojo en el navegador contra la maqueta. Revisar que el foco visible del botón blanco se vea sobre cobalto, que el comprobante quepa en el alto del bloque a 1024×768 y que el cursor del sitio muestre ESCRÍBEME sobre la palabra y ENVIAR sobre el botón.
