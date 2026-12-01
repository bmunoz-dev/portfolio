# Hero "Lumos": la respuesta que todos ven y el código que nadie ve — Documento de diseño

Fecha: 2026-12-01 · Estado: borrador para aprobación · Afecta: `portfolio` (frontend) y `portfolio-api` (backend)

Previews aprobados como referencia visual: `docs/superpowers/specs/assets/hero-proposals.html` (variante D, revelador Lumos) y `docs/superpowers/specs/assets/hero-reveals.html`. El código de los previews es de maqueta: sirve para ver el comportamiento, no para copiarlo.

## 1. Intención

El hero actual ("BACK / END." más la etiqueta SPEC) se ve como un portafolio más. El autor quiere un hero original, moderno y profesional que lo represente: backend developer, gusto por lo futurista, estética streetwear y fan de Harry Potter.

El nuevo hero convierte el tagline ("construyo lo que nadie ve y todos usan") en una interacción. La superficie del hero es la respuesta de una API real; una varita encendida (guiño a "lumos") ilumina debajo el código que produce esa respuesta. Lo que se ve es la respuesta; lo que nadie ve es cómo se construye.

## 2. Audiencia y éxito

- **Recruiter:** en el primer segundo lee el nombre, el rol, la disponibilidad y encuentra el CV, sin tener que interactuar.
- **Tech lead:** entiende que es backend sin leer nada, prueba las rutas, ve latencias reales en la pestaña de red y lee código real bajo la varita.
- **Éxito:** el hero se recuerda ("el de la varita que muestra el código") y funciona como prueba del backend, no como decoración.

## 3. Objetivos, no objetivos y anti-objetivos

**Objetivos**
- Barra de petición con rutas que piden datos **reales** a `portfolio-api` y muestran estado y latencia reales.
- Titular gigante que cambia con la ruta (efecto de letras que se resuelven).
- Revelador Lumos: varita con luz que deja ver, bajo el titular, el código que responde esa ruta.
- Guiño a Harry Potter sutil y elegante.

**No objetivos**
- Rutas ocultas o easter eggs (por ejemplo `/9¾`): quedan para después.
- Los reveladores Sigilo y Capa: se descartan (siguen en los previews como referencia).
- Cambiar otras secciones del sitio.

**Anti-objetivos (sería un fracaso aunque funcione)**
- Mostrar un `200 OK` o una latencia que no vino de una petición real. Es la regla de "degradación honesta" del spec original.
- Que el nombre y el rol dependan de la API: si la API está caída o dormida, el hero se ve completo igual.
- Que la varita estorbe: tapar los botones, retrasar el contenido o bajar Lighthouse por debajo de los presupuestos.
- Nombres de la franquicia, citas de los libros o el símbolo como logo. El guiño es la varita y la palabra "lumos", nada más.
- Código bajo la varita que no exista de verdad.

## 4. Enfoques considerados

| Enfoque | Trade-off | Decisión |
|---|---|---|
| A · Rayos X (lentes) | Muy personal, pero el autor prefirió otra forma de revelar. | Base del revelado, sin lentes |
| B · Request (barra de rutas) | Muy backend y claro para un tech lead, pero sin el momento "wow". | Base de la barra y el titular |
| C · Corte (pulso por capas) | Cuenta bien el trabajo, pero es la menos editorial. | Descartado |
| **D · A + B con Lumos** | Une el gesto memorable de A con la prueba técnica de B. Es la más compleja de construir. | **Elegido por el autor** |
| Revelador Sigilo o Capa | Sigilo era el guiño más directo, Capa la más impactante. | Descartados por el autor; elegido **Lumos**, estilo fino (no cómic) |
| Datos locales en vez de API real | Más simple, pero la barra mentiría o perdería fuerza. | Descartado: **API real** (decisión del autor) |

## 5. Lo que ve el usuario

```
┌ nav (sin cambios) ─────────────────────────────────────────────┐
│ [GET] https://api.…/profile/whoami ▌  /whoami /stack /availability /drops │
│ ● 200 OK  41 ms  application/json                               │
│                                                                 │
│  BAYROL MUÑOZ                  ✦──────────╮  (varita)           │
│  BACKEND.        ← bajo la luz: código y titular en alambre     │
│                                                                 │
│ tagline …                     [DISPONIBLE · MEDELLÍN …] [GET /cv.pdf ↓] │
│ SYS.TIME 2026.12.01                         ALL SYSTEMS NOMINAL │
└─────────────────────────────────────────────────────────────────┘
```

**Barra de petición.** Verbo `GET`, la URL real y cuatro rutas como pestañas (`role="tablist"`, flechas izquierda/derecha). Al elegir una ruta, la URL se escribe, el estado pasa a "enviando" y luego muestra el resultado real (ver sección 7).

**Titular.** Dos líneas en Anton. La primera sólida, la segunda en contorno morado con brillo (el tratamiento actual de "END."). Las letras se resuelven una a una al cambiar de ruta. El `h1` conserva un nombre accesible estable: "Bayrol Muñoz — desarrollador backend" (localizado), sin importar la ruta; el contenido de cada ruta se anuncia en una región `aria-live` aparte.

| Ruta | Titular (ES / EN igual salvo idioma de los datos) |
|---|---|
| `/whoami` (por defecto) | BAYROL MUÑOZ / BACKEND. |
| `/stack` | NESTJS + TS / POSTGRESQL. |
| `/availability` | MEDELLÍN / HÍBRIDO. (EN: MEDELLÍN / HYBRID.) |
| `/drops` | NEXUS SOFT / +2 DROPS. |

El texto exacto de cada titular viene de la API (campo `headline`), con respaldo local.

**Nombre:** el hero usa el nombre completo, "Bayrol Muñoz", en el titular de `/whoami` y en el nombre accesible del `h1` (decisión del autor). Para eso se agrega un campo de nombre completo al perfil, usado solo por el hero. El resto del sitio (metadatos, imagen para compartir, pie, CV) sigue con `displayName` ("B. Muñoz").

**No hay panel JSON visible en la superficie** (como en la variante D aprobada). El cuerpo de la respuesta (`data`) se ve bajo la luz, junto al código (sección 9), y en la pestaña de red. La región `aria-live` anuncia solo el titular y el estado. *(Decisión de Claude.)*

**Capa revelada (bajo la luz).** Misma composición que la superficie, con el titular en contorno lavanda y líneas guía punteadas, sobre una retícula morada fina, y detrás el código de la ruta activa y el cuerpo real de la última respuesta, en mono. La barra, el tagline y los botones aparecen apagados. Es decorativa: `aria-hidden`, sin foco ni clics.

**Varita (estilo aprobado en el preview "fino mejorado").** Vara cilíndrica que se afina, con veta de brillo; casquillo morado y filo lavanda; empuñadura tallada en espiral; pomo con gema morada. Sombra suave sobre el titular. En la punta: núcleo blanco, doble halo, destello horizontal de lente. La luz respira despacio y tiñe de morado lo que ilumina. Motas de luz que suben, y chispas cuando se mueve rápido. Se inclina según la velocidad horizontal. Escala con el ancho (≈1.2× a 1.85×).

**Lumos maxima.** Clic (o tap) en el hero, fuera de botones y enlaces: la luz se expande a toda la pantalla unos 1.4 s y vuelve. Etiqueta junto al pomo: "lumos · clic para ver todo" → "lumos maxima" mientras dura.

**Desaparece del hero:** la etiqueta SPEC (sus datos pasan a `/whoami` y `/stack`) y el código de barras.

## 6. Comportamiento por dispositivo y preferencias

- **Escritorio con puntero fino:** la varita sigue al cursor con suavizado. Sin puntero en el hero (o 4 s quieto), recorre el titular sola en una trayectoria lenta. El cursor personalizado del sitio se oculta dentro del hero, salvo sobre la barra, los botones y los enlaces, donde vuelve con su etiqueta.
- **Táctil:** la varita se mueve sola; un tap fuera de los controles lanza lumos maxima. No hay arrastre (el scroll de la página no se toca).
- **`prefers-reduced-motion`:** sin recorrido automático, sin chispas, sin respiración ni efecto de letras. La varita queda quieta sobre el titular y, con puntero fino, se mueve directo al cursor sin suavizado. Lumos maxima se muestra y se oculta sin animación.
- **Scroll en escritorio: "bajada bajo la luz"** (reemplaza la dispersión de letras, que se veía desordenada; decisión del autor con el preview `assets/hero-scroll.html#b2`). Se conserva el pin. Al bajar, la luz nace donde está la varita en ese momento y se abre con borde suave y un anillo lavanda hasta cubrir el hero; el código sube en continuo; el titular en alambre crece 5 % y luego sube y se apaga; la superficie se atenúa. La varita se desvanece al empezar a bajar y vuelve al regresar arriba. El pie con el estado vivo queda siempre legible por encima de la luz. Todo va atado al scroll (scrub) y se revierte al subir. En móvil, táctil y movimiento reducido no hay pin ni bajada.
- **Sin JS:** se ve el hero con la ruta `/whoami` en su estado de respaldo local (sección 7), sin varita.

## 7. API real y degradación honesta

**Primer render (servidor):** el hero se renderiza con los datos de `/whoami` tomados del contenido local del frontend. El nombre, el rol, la disponibilidad y el CV nunca esperan a la red. La barra muestra la URL, y la línea de estado dice "verificando".

**Al cargar (cliente):** se hace la petición real a `GET /profile/whoami`. La línea de estado muestra el código HTTP real y la latencia medida en el cliente (desde el envío hasta el cuerpo completo). Si el titular de la respuesta difiere del local, se actualiza con el efecto de letras.

**Al elegir otra ruta:** petición real cada vez (el navegador puede servirla desde caché HTTP; si es así, la línea dice "caché" en lugar de inventar latencia).

**Estados de la línea de estado (todos con datos reales):**

| Situación | Línea de estado | Titular y código |
|---|---|---|
| Respuesta 2xx | `200 OK · 41 ms · application/json` | De la API |
| Arranque en frío (pasan ~2.5 s sin respuesta) | "despertando la API…" y se sigue esperando hasta 8 s | Respaldo local mientras tanto |
| Timeout, red o error 5xx | `SIN CONEXIÓN · datos locales` (o el código real, por ejemplo `503 · datos locales`) | Respaldo local, marcado así |
| 429 | `429 · demasiadas peticiones · datos locales` | Respaldo local |

El respaldo local de cada ruta está en `content/<lang>/hero.json` (titular y `data`), copia de `portfolio-api/src/profile/content/<lang>.ts`; el titular de `/drops` se calcula desde los drops MDX publicados.

## 8. Backend: módulo `profile` en `portfolio-api`

Sigue la estructura de módulos de feature del repo (controller, service, dto, spec y e2e).

- `GET /profile/:section?lang=es|en`, con `section` ∈ `whoami | stack | availability | drops`.
- `200`: `{ section, lang, headline: [string, string], data: <objeto por sección>, updatedAt }`.
- `400` si `lang` no es válido; `404` si la sección no existe; `429` con el límite global ya existente.
- `Cache-Control: public, max-age=300`.
- **Fuente de los datos:** módulos TypeScript de contenido dentro de `portfolio-api` (`src/profile/content/es.ts` y `en.ts`), validados al arrancar (forma, largo de titulares y paridad entre idiomas); si no validan, la app no arranca. Se sirven desde memoria. *(Decisión de Claude: no hace falta tabla ni migración para datos que cambian pocas veces. Son TypeScript y no JSON porque así compilan a `dist` sin configurar copia de assets y quedan tipados.)*
- Los errores salen con `Cache-Control: no-store`, y la ruta envía `Timing-Allow-Origin: *` para que el navegador pueda medir la latencia real desde otro origen.
- Documentado en Swagger (`/docs`) como el resto, con tests unitarios del servicio y e2e del endpoint (incluidos 400 y 404).
- Las rutas son en inglés, como `/status`, `/contact` y `/activity`; se muestran iguales en los dos idiomas. *(Decisión de Claude.)*

**`/drops`:** en la API es una lista estática editada a mano (título, clave, métrica). El respaldo local se calcula desde los drops MDX publicados. El titular lo encabeza el drop publicado con `order` más alto (el más reciente) y suma el resto ("+N drops"). *(Decisión de Claude.)*

**Duplicación aceptada:** el contenido existe en el frontend (respaldo y SSR) y en la API (respuesta viva). Si divergen, la API gana en cuanto responde. Mantenerlos alineados es una tarea manual al editar contenido; se documenta en los README de ambos repos. *(Decisión de Claude.)*

## 9. El código bajo la luz

- Cada ruta tiene un fragmento de código **real**, guardado como contenido del frontend (un archivo por ruta), con una primera línea de comentario que dice de qué archivo sale (por ejemplo `// portfolio-api/src/profile/profile.controller.ts`).
- `/whoami`, `/stack` y `/availability` muestran el código real del módulo `profile` y de la configuración de la API. `/drops` muestra código real de Nexus Soft (`dbnexus69/nexus_soft`), tal como está en el repo (Prisma, `empresa_id` y la política RLS), identificado como tal. Solo se usan fragmentos que escribió el autor; se comprueba con `git blame` en la copia local `../nexus_soft` (decisión del autor).
- Resaltado mínimo con dos tonos (palabras clave y valores), sin dependencias nuevas.

## 10. Restricciones

- Presupuestos del spec original: Lighthouse móvil rendimiento ≥ 85, accesibilidad ≥ 95, LCP < 2.5 s. El LCP es texto renderizado en el servidor (una letra del titular en escritorio, el tagline en móvil, porque cada letra es su propia caja); la varita y la capa revelada no pueden ser ni retrasar el LCP.
- La varita se dibuja con SVG que se actualiza por atributos, no reconstruyendo el DOM en cada cuadro. El bucle de animación se detiene cuando el hero sale de pantalla o la pestaña se oculta.
- Sin dependencias nuevas en el frontend (GSAP, SplitText y Lenis ya están).
- Accesibilidad: foco visible en la barra y las rutas; la capa revelada y la varita son `aria-hidden`; el contraste de la línea de estado cumple AA.
- Todo el texto nuevo, en los diccionarios ES/EN.

## 11. Tests que cambian

- Unitarios del hero: dejan de buscar la etiqueta SPEC; cubren el nombre accesible estable, las rutas como pestañas y el respaldo local.
- Unitarios de la línea de estado: cada fila de la tabla de la sección 7.
- E2E del hero: el pin y la dispersión con el titular nuevo (el conteo de glifos deja de ser 7), cambio de ruta contra una API simulada, API caída mostrando "datos locales", reduced motion sin animación, móvil sin pin.
- Backend: spec del servicio y e2e del endpoint.

## 12. A criterio del builder

- Estructura de componentes, nombres de archivos y forma exacta del respaldo local.
- Coreografía del efecto de letras y de la dispersión en scroll, mientras respete la sección 6.
- Detalles finos de la varita (curvas, cantidades de partículas), tomando el preview como referencia.
- Cómo simular la API en los e2e del frontend.
- Orden de entrega entre los dos repos, siempre que el frontend funcione con el backend aún sin el endpoint (usa el respaldo y lo dice).
