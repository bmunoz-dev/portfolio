# Rediseño brutalista del portafolio: investigación y tres opciones

Maquetas estáticas para elegir dirección antes de tocar el código de Next.js. Las tres usan el contenido real de `content/es` y de los casos en `content/drops/es`; ninguna copia código, textos ni imágenes de las referencias. Para verlas: `python3 -m http.server 4330 --directory design/brutalismo` y abrir `http://localhost:4330/`.

## Qué es el brutalismo web

El término viene de la arquitectura (béton brut, hormigón en bruto): dejar la estructura y el material a la vista en lugar de esconderlos. En la web se traduce en mostrar la estructura de la página (la rejilla, las reglas, las tablas, los enlaces por defecto) en vez de decorarla, y en dejar que la tipografía y el contenido hagan el trabajo visual.

Hoy conviven dos corrientes. El brutalismo "clásico" es austero: casi sin CSS, aspecto de HTML crudo, monoespaciadas, enlaces azules subrayados, rejillas de texto (Craigslist, Are.na, la etapa de Bloomberg Businessweek). El neo-brutalismo es la versión estilizada: colores planos que chocan, bordes gruesos, bloques bien definidos, tipografía enorme y, casi siempre, sombras desplazadas y pegatinas.

Las críticas más repetidas son la accesibilidad y la navegación confusa. Por eso las tres opciones rompen la estética, no la usabilidad: contraste alto, foco visible, navegación normal, movimiento reducido respetado y todo el texto en HTML.

## Lo que se repite en las referencias (y se evita)

En bitwip, aya, pinnacl, giordanobetti y los dos pines se repiten: titulares gigantes en mayúsculas, un acento ácido (naranja en bitwip y aya, lima en pinnacl), bloques de color con bordes gruesos y una rejilla visible. En el neo-brutalismo de Pinterest además aparecen sombras desplazadas, pegatinas y bentos de tarjetas.

Para no caer en lo genérico, ninguna opción usa sombras desplazadas, pegatinas, marquesinas, naranja ni lima, ni repite la Anton en mayúsculas del portafolio actual. Cada opción saca su recurso visual del oficio de backend: el corte de un edificio por capas, una respuesta HTTP y un modelo entidad-relación.

## Opción A · Plano

La página es una lámina de obra. Hormigón (`#d9d6ce`), tinta (`#171614`) y un solo azul cobalto (`#1f3bd1`). IBM Plex Sans Condensed para titulares e IBM Plex Mono para anotaciones. Toma de pinnacl la rejilla dibujada y las tablas de cifras, y del pin de Saturno la ficha técnica; lo propio es el corte A–A del hero, con el stack por pisos que se construye desde los datos hacia arriba (porque "empiezo por los datos"), y las cotas que miden cada cifra real. El stack es un cuadro de materiales y el pie de página un cajetín de plano.

## Opción B · Índice

Brutalismo de documento: la página se lee como una respuesta del servidor. Papel (`#f3f1eb`), tinta (`#111111`), azul de enlace (`#0033e6`), reglas de 1 px. Instrument Serif enorme para el nombre y los proyectos, Geist y Geist Mono para el resto. Toma de giordanobetti el índice de proyectos con metadatos en columnas y el serif condensado; lo propio es la línea de estado `GET /es · 200 OK`, la fila que se "selecciona" en azul y abre a la derecha la arquitectura real del proyecto, el README y el `git log` como sección de experiencia.

## Opción C · Entidades

Neo-brutalismo de bloques sin sus clichés. Crema (`#f1ebdd`) con bloques planos rosa (`#ff86ad`), mostaza (`#f4c22b`) y verde botella (`#0b5d4b`), borde de tinta de 3 px y esquinas rectas. Bricolage Grotesque estrecha y pesada con DM Mono. Toma de aya y del pin neo-brutalista los bloques grandes de color; lo propio es que cada bloque es una tabla del modelo de datos del portafolio (`persona`, `proyectos`, `empleo_actual`) unida a las demás con líneas de relación en notación pata de gallo, los proyectos como tablas con columna, tipo y valor, y el stack como la tabla intermedia de una relación N:M.

## Qué se mantiene en las tres

Hero solo en la primera pantalla con nombre, rol, ciudad y disponibilidad; una sola acción principal (ver los proyectos) y el CV; secciones de una o dos pantallas; animación de entrada una vez al cargar y micro-interacciones al pasar el cursor; `prefers-reduced-motion` respetado; responsive hasta 390 px.

## Fuentes

- [Webflow: Brutalist website design](https://webflow.com/blog/10-brutalist-websites)
- [Nielsen Norman Group: Neobrutalism](https://www.nngroup.com/articles/neobrutalism/)
- [Smashing Magazine: The Split Personality Of Brutalist Web Development](https://www.smashingmagazine.com/2020/01/split-personality-brutalist-web-development/)
- [LogRocket: Web brutalism](https://blog.logrocket.com/ux-design/web-brutalism/)

## Hero · Ola (`hero-ola.html`)

Toma de pinnacl.co la estructura del hero: fondo negro, figura de partículas a pantalla completa, línea de datos arriba a la izquierda, MENÚ con borde arriba a la derecha y el nombre a todo el ancho, pegado abajo, con líneas guía finas.

Toma de gehry.getty.edu las letras: "BAYROL" y "MUÑOZ" comparten un bloque; cada letra conserva su ancho sobre el eje `wdth` de Anybody y se estira en vertical hasta la frontera entre las dos líneas. En reposo la frontera ondula suave. Solo con el cursor encima, la línea de arriba se levanta bajo el cursor y la ondulación lo sigue con calma; al salir vuelve a su forma. El ancho de las letras no cambia nunca, solo su altura. En táctil, un toque lanza una ola corta.

La figura sigue el video de partículas de Pinterest en su campo de estrellas: unas 42.000 partículas cálidas y diminutas (algunas en cubo) repartidas por todo el hero, con un brillo suave en el centro. No cambia de forma: un flujo de ruido lento solo la hace respirar y se balancea despacio. Se detiene fuera de pantalla y queda quieta con `prefers-reduced-motion`.

El hero quedó sin ficha de datos, sin texto de entrada y sin botón de pausa: arriba la línea de datos y el menú; abajo "Ver los proyectos" en el borde izquierdo, "Descargar el CV" en el derecho y el nombre.

Acento: cobalto oscuro `#1f3cc4` (texto blanco encima). Para comparar quedan `?c=rojo` y `?c=crema`.
