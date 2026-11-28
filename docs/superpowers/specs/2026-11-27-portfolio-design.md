# Portafolio personal — Documento de diseño

Fecha: 2026-11-27 · Estado: borrador para aprobación

## 1. Intención

Portafolio personal de B. Muñoz, backend developer, cuyo objetivo principal es **conseguir empleo como backend developer**. Debe mostrar competencia técnica y, a la vez, la identidad de la persona: gusto por lo futurista, estética monocromática con toques de morado, estilo streetwear y sus lentes como rasgo reconocible. No debe parecer una plantilla genérica.

El sitio en sí funciona como prueba de habilidad: el frontend es la vitrina y un **backend propio y real** respalda partes vivas del sitio.

## 2. Audiencia

1. **Recruiters** (poco técnicos, revisan en segundos): deben encontrar rápido quién es, qué rol busca, su disponibilidad, el CV y el contacto.
2. **Tech leads e ingenieros** (técnicos, leen a fondo): deben encontrar casos de estudio con arquitectura, decisiones y resultados, además de la API pública del backend.

Acción buscada: que contacten o descarguen el CV.

## 3. Objetivos, no objetivos y anti-objetivos

**Objetivos**
- Identidad visual propia y memorable (sección 5).
- Animaciones de alto nivel inspiradas en las referencias dadas (sección 7).
- Backend propio que alimente datos vivos del sitio y esté documentado (sección 9).
- Español e inglés.
- Contenido editable sin tocar componentes (archivos de contenido).

**No objetivos (por ahora)**
- Blog.
- Modo claro: el sitio es **solo oscuro**.
- Contenido real de proyectos: los 3 "drops" quedan como espacios reservados hasta que el autor los defina.
- Panel de administración o CMS.

**Anti-objetivos (sería un fracaso aunque funcione)**
- Que las animaciones escondan o retrasen el contenido para un recruiter.
- Barras o porcentajes de habilidades.
- Un sitio lento (ver presupuestos en la sección 10).
- Que una caída del backend rompa el sitio.
- Copiar assets, textos o diseños de las webs de referencia: se recrean las técnicas, no los sitios.

## 4. Enfoques considerados

| Enfoque | Trade-off | Decisión |
|---|---|---|
| **Next.js + GSAP + Lenis, con backend propio aparte** | El layout persistente de React facilita el cursor y las transiciones entre páginas. El backend separado luce el perfil. Envía más JS, así que hay que cuidar el rendimiento. | **Elegido por el autor** |
| Astro + GSAP + Lenis | Logra las mismas animaciones con menos JS base, pero la ventaja se pierde cuando todo el sitio está animado, y coordinar el cursor entre páginas cuesta más trabajo. | Descartado |
| Astro estático + backend como fase 2 | Es lo más rápido y simple, pero el autor no quiere un sitio "estático" y prioriza las animaciones. | Descartado por el autor |
| Nuxt | Lo usan dos de las referencias, pero solo conviene si se domina Vue. | Descartado |

## 5. Identidad visual (decidida con mockups)

Mockup de referencia del hero aprobado: `docs/superpowers/specs/assets/hero-mockup.html`. Los textos del mockup son de relleno.

**Concepto:** "Editorial streetwear nocturno". Es un lookbook de marca de ropa aplicado a un backend developer: tipografía enorme y condensada, una etiqueta de prenda como ficha técnica y proyectos presentados como "drops".

**Color (solo modo oscuro, morado a "nivel 1" = acento puntual):**
- Fondo `#0a0a0c` con retícula sutil (líneas `#ffffff07`, celda de 40px).
- Texto principal `#ededf0`, secundario `#9a9aa0`, apagado `#6e6e76`, bordes `#3a3a40`.
- Acento morado `#9b6bff`, con lavanda `#c9b2ff` para texto sobre contorno.
- El morado solo aparece en: el contorno de "END.", el punto final, el indicador de estado, el encabezado de la etiqueta SPEC, la línea de escaneo, la píldora de disponibilidad, las métricas y la sombra desplazada del proyecto destacado.

**Tipografía:**
- Display: **Anton** (condensada, mayúsculas) para el hero y los títulos de tarjetas.
- Texto: **Inter**.
- Datos y etiquetas: **JetBrains Mono**.

**Elementos firma:**
- **Logo: unos lentes** en línea (SVG) + "BM®".
- Hero: "BACK" sólido y "END." solo en contorno morado con **brillo sutil** (el brillo va en el contorno, nunca rellena la letra) y punto morado sólido.
- **Etiqueta SPEC** (como etiqueta de prenda): encabezado claro, filas MODEL / ROLE / COLLECTION / MATERIAL y código de barras, con bordes de 2px.
- **Línea de escaneo** morada horizontal con brillo.
- **Píldora de disponibilidad** ("AVAILABLE · REMOTE / HÍBRIDO"): fondo transparente, borde y texto morados, con brillo leve. Al lado, el botón CV con borde gris.
- **Sin sticker "Open to work"**: se eliminó a pedido del autor.
- Pie del hero en mono: hora del sistema y "ALL SYSTEMS NOMINAL" (dato vivo, ver sección 9).
- Tarjetas de proyecto con borde de 2px. La destacada lleva sombra desplazada morada (`5px 5px 0`).

## 6. Estructura del sitio

Página principal (scroll único):

1. **HERO**: como en el mockup.
2. **01 DROPS**: 3 tarjetas de proyecto. Por ahora son espacios reservados ("DROP 0X · COMING SOON"). Cada una enlazará a su caso de estudio.
3. **02 CHANGELOG**: experiencia laboral como notas de versión (`v3.0 · Empresa · 2024–hoy · qué construyó / impacto`).
4. **03 MATERIAL**: stack agrupado por categoría (Lenguajes · Frameworks · Datos · Infra), en texto y con contexto. Sin barras.
5. **04 ABOUT**: quién es fuera del código (futurismo, streetwear, lentes), con una foto tratada en el estilo del sitio. Incluye un panel **SYSTEM.ACTIVITY** con la actividad reciente de GitHub en forma de mapa de calor en grises y morado, alimentado por `GET /activity` *(decisión de Claude)*.
6. **05 CONTACT**: email, LinkedIn, GitHub y CV, con el estilo de la etiqueta y el indicador de estado. Al lado va un **formulario de contacto** con estética de terminal (nombre, email, mensaje) que usa `POST /contact`. Si el backend no responde, el formulario se desactiva y muestra el email directo *(decisión de Claude)*.

**Página de caso de estudio** (`/[lang]/drops/[slug]`), con plantilla fija: Problema → Arquitectura (diagrama) → Decisiones y trade-offs → Resultados (métricas) → Stack → Links (repo, demo).

**Idiomas:** español e inglés, con selector visible. El idioma por defecto se toma del navegador; si no se reconoce, se usa inglés.

## 7. Interacciones y animación

Las tres referencias del autor se adaptan a la identidad del sitio sin copiar sus assets.

**a) Tipografía cinética en el hero** (referencia: istdawards.com). Al hacer scroll, la sección del hero queda fija y las letras de "BACK/END." se separan, rotan, cambian de escala y se recolocan, en sincronía con el scroll (scrub). Al terminar, la composición se resuelve y deja ver la siguiente sección. La duración debe ser corta (aproximadamente 1 a 1.5 alturas de pantalla) para no retener al recruiter.

**b) Tarjetas animadas con el scroll** (referencia: blink.capital).
- **DROPS**: pila de tarjetas fijas tipo "historia", con barras de progreso arriba que avanzan con el scroll. Cada tarjeta es un drop.
- **CHANGELOG**: cada entrada aparece como una notificación que entra y escribe su texto letra por letra.

**c) Cursor personalizado** (referencia: ilcapoproduction.com). Es una pequeña etiqueta rectangular que sigue al mouse con un leve retraso (interpolación), con borde morado brillante y texto en mono. Cambia de texto y de tamaño según el contexto: `SCROLL` en el hero, `VER DROP` sobre tarjetas, `CV ↓` sobre el botón de CV, `ABRIR` sobre links. Se encoge o desaparece sobre texto y links nativos cuando estorba. Persiste entre páginas sin parpadear.

**Otros**
- Scroll suave en todo el sitio.
- Transiciones entre la página principal y los casos de estudio.

**Reglas de accesibilidad y robustez (obligatorias)**
- Con `prefers-reduced-motion: reduce` no hay escenas fijas ni scrub: el contenido aparece estático o con un fundido simple, y no hay scroll suave.
- En dispositivos táctiles o sin hover no hay cursor personalizado. Las animaciones de móvil son una versión simplificada.
- Todo el texto existe en el HTML renderizado por el servidor, de modo que es legible y enlazable aunque falle el JS.
- Navegación completa por teclado y foco visible.

## 8. Arquitectura del frontend

- **Next.js (App Router) + TypeScript.**
- **GSAP** (ScrollTrigger + SplitText) para la animación y **Lenis** para el scroll suave.
- Estilos con **CSS de variables (tokens de diseño)** según la sección 5. No se usa Tailwind: los efectos (contornos, brillos, retícula) se controlan mejor así. *(Decisión de Claude: el builder puede usar CSS Modules o similar mientras respete los tokens.)*
- **Contenido en el repo:**
  - Datos de la etiqueta SPEC y del perfil en JSON.
  - Drops y casos de estudio en MDX.
  - Changelog y stack en JSON o MDX.
  - Todo por idioma.
- Las páginas se renderizan en el servidor o se pregeneran. Los datos vivos (sección 9) se piden al backend y nunca bloquean el render.

## 9. Backend propio

Es un servicio separado del frontend, pequeño, real y público, que vive en su propio repositorio.

**Stack y convenciones (decisión del autor):** **NestJS + TypeScript**, organizado por módulos de feature con esta estructura:

```
src/
├── <feature>/
│   ├── dto/              # create-*.dto.ts, update-*.dto.ts
│   ├── entities/         # *.entity.ts
│   ├── <feature>.controller.ts
│   ├── <feature>.service.ts
│   ├── <feature>.module.ts
│   └── <feature>.service.spec.ts
├── common/               # decorators, filters, guards, pipes genéricos
├── config/               # configuración global
└── app.module.ts
```

Los módulos de feature son `status`, `contact` y `activity`. Cada servicio lleva **tests unitarios** (`*.service.spec.ts`), y además hay **tests E2E** (`test/*.e2e-spec.ts`, con supertest) que cubren cada endpoint, incluidos los casos de error y de degradación. El rate limiting, el filtro de excepciones y la validación global (`ValidationPipe` + class-validator en los DTO) van en `common/`, y las variables de entorno validadas en `config/`. La especificación OpenAPI se genera desde el código con `@nestjs/swagger` y se sirve en `/docs`. El ORM es **TypeORM**, porque la convención de `entities/*.entity.ts` corresponde a él *(decisión de Claude)*.

**Persistencia:** usa **PostgreSQL** gestionado con escalado a cero (Neon o similar), para guardar los mensajes de contacto, además de enviarlos por correo, y la caché de actividad de GitHub. Así el backend muestra SQL real y `/status` tiene dependencias que vigilar: la base de datos y la API de GitHub *(decisión de Claude)*.

**Endpoints iniciales:**
- `GET /status`: estado del sistema (uptime, versión, latencia y salud de sus dependencias). Alimenta el indicador "ONLINE" y "ALL SYSTEMS NOMINAL" del hero.
- `POST /contact`: formulario de contacto con validación, rate limiting y protección anti-spam. Notifica al autor por correo.
- `GET /activity`: resumen de la actividad reciente de GitHub, cacheado.

**Requisitos:**
- **Especificación OpenAPI** publicada y enlazada desde el sitio ("ver la API de este portafolio").
- **Degradación honesta:** si el backend no responde, el sitio sigue funcionando y el indicador muestra un estado real (por ejemplo, `DEGRADED`), nunca un "ONLINE" falso.
- Despliegue en contenedor con escalado a cero o un costo mínimo. El frontend tolera los arranques en frío.
- CI que ejecute lint, tests unitarios y E2E en cada push. El repo del backend debe ser presentable, porque forma parte del portafolio.

## 10. Restricciones y presupuestos

- **Rendimiento** (en móvil, Lighthouse): rendimiento ≥ 85, accesibilidad ≥ 95, LCP < 2.5 s.
- Fuentes autoalojadas y con subset.
- Hosting de costo bajo o gratuito: frontend en Vercel *(decisión de Claude)*; backend en un servicio de contenedores con escalado a cero (Cloud Run, Fly.io o similar, a elección del builder).
- El sitio debe funcionar en las dos últimas versiones de Chrome, Firefox, Safari y Edge, y en móvil.

## 11. Lo que queda a criterio del builder

- Estructura de carpetas, librería de MDX, librería de i18n y forma de los JSON de contenido.
- Coreografía exacta de las animaciones (curvas, tiempos, rotaciones), mientras respete la sección 7 y su duración.
- Versión móvil simplificada de cada animación.
- Proveedor de correo para el contacto y método anti-spam.
- Cómo se representa la foto en el estilo del sitio.
- Cuándo y por qué el estado pasa a `DEGRADED`.

## 12. Pendiente del autor

Nada de esto bloquea empezar:

- Contenido de los 3 drops (casos de estudio).
- Datos reales: nombre a mostrar, textos, experiencia, stack, foto, CV en PDF, email y redes.
- Dominio.
