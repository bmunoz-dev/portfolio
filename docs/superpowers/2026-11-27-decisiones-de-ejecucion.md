# Decisiones tomadas durante la ejecución

Registro de las decisiones que Claude tomó en tu nombre al ejecutar los planes `portfolio-api` y `portfolio-web`. Cada una incluye qué se decidió y qué costaría si resultara equivocada. Revísalas y corrige las que no compartas.

## portfolio-api

1. **Repositorio y rama:** los dos repos se inicializaron localmente y todo el trabajo quedó en la rama `feat/initial-build`. No se hizo push ni se crearon remotos. Costo si es incorrecto: ninguno.
2. **Postgres local para tests E2E:** se corre con `pnpm db:up` (docker compose, puerto 5433). Costo: menor.
3. **Salud de GitHub tras un arranque en frío:** si no hay sincronización en memoria, se usa el snapshot guardado (menos de 24 h → `up`, más → `down`, sin snapshot → `unknown`). Además se lanza una sincronización al arrancar. Así no se reporta una caída falsa después de cada scale-to-zero. Costo: cambio pequeño en un archivo.
4. **Test de base de datos colgada:** se simula sobrescribiendo el provider de `DatabaseHealth`. Costo: ninguno.
5. **Vitest + ESM en lugar de Jest:** el CLI actual de NestJS (v12) genera Vitest. Se adoptó porque el spec solo exige tests unitarios y E2E. Costo: cambiar de runner sería mecánico.
6. **Registro explícito de migraciones** en `src/database/migrations/index.ts`, porque el glob no funcionaba bajo Vitest. Costo: hay que registrar cada migración nueva a mano (el archivo tiene un comentario que lo recuerda).
7. **`/status` nunca responde 500:** un indicador que falla se reporta como `down`. Costo: ninguno.
8. **`TRUST_PROXY`:** sin esta variable, detrás del proxy de Cloud Run o Fly todos los visitantes comparten IP y el límite de 3 mensajes sería global. En producción hay que configurar `TRUST_PROXY=1`. Costo: pequeño.
9. **Salt del hash de IP:** se mantuvo `DATABASE_URL` como salt, como dice el plan, en vez de un `IP_HASH_SECRET` dedicado. Costo: los hashes cambian si rotas la contraseña de la base de datos, sin impacto funcional.
10. **Descripción de `stale` en OpenAPI:** dice "más de 6 h y el refresco falló", pero ahora también es `true` mientras un refresco tarda más de 1.5 s o durante el cooldown de 5 minutos. El frontend solo muestra la etiqueta "CACHED". Costo: documentación levemente inexacta.
11. **`statement_timeout` de 5 s aplica también a las migraciones al arrancar:** las migraciones actuales son mínimas. Una migración larga en el futuro tendría que correrse con `pnpm migration:run` y un timeout mayor. Costo: ese deploy fallaría rápido con un error claro.
12. **Logs repetidos:** si varios visitantes esperan el mismo refresco y falla, el error se registra una vez por visitante. Costo: solo ruido en los logs.

## portfolio-web

1. **Scaffold de Next.js:** se generó en un directorio temporal y se copió al repo existente. Costo: ninguno.
2. **Etiquetas de Playwright:** los tags `@mobile`, `@reduced` y `@fixtures` deciden en qué proyecto corre cada test. Costo: ajustar la configuración.
3. **PDFs de CV de ejemplo** en `public/cv/es.pdf` y `public/cv/en.pdf`. **Reemplázalos por tu CV real.** Costo: ninguno.
4. **Contenido separado en `read.ts` y `load.ts`:** `read.ts` es Node puro para los tests y `load.ts` es server-only para la app. Costo: mínimo.
5. **Navegación:** "Trabajo" lleva a los drops (`#work`) y "Experiencia" al changelog. Antes había dos enlaces que apuntaban a los drops. Costo: cambiar un texto.
6. **Dos grises del mockup aclarados** para cumplir el contraste WCAG AA, porque el presupuesto de accesibilidad ≥ 95 pesa más que la fidelidad exacta. Costo: un poco menos fiel al mockup.
7. **Hero cinético:**
   - El pin se crea de inmediato y se recalcula cuando cargan las fuentes.
   - Lenis se redimensiona en cada refresh.
   - En escritorio con movimiento completo, el hero ocupa la altura de la pantalla.

   Costo: hay más espacio bajo el tagline que en el mockup, fácil de ajustar.
8. **Tests del hero acotados a su propio pin,** para que el pin de los drops no los rompa. Costo: ninguno.
9. **Tarjetas de drops tapadas:** se oscurecen con `brightness(0.6)` en lugar de transparencia, para que no se vean unas a través de otras. El texto del changelog vuelve a ser texto plano al terminar de escribirse, por accesibilidad. Costo: pequeño.
10. **Foco en el stack de drops:** el scroll al tarjeta enfocada se difiere un frame para que el navegador no lo sobrescriba. Costo: ninguno.
11. **Link del README al repo `portfolio-api`:** es un placeholder (`../portfolio-api`). **Cámbialo por la URL real de GitHub antes de publicar.** Costo: un link roto hasta que lo cambies.
12. **Cursor nativo siempre visible:** la etiqueta sigue al puntero sin ocultarlo, igual que en tu referencia ilcapoproduction.com. Costo: si prefieres ocultar el cursor nativo, se puede activar después.
13. **Diferidos para ti:**
    - Validar URLs y emails del contenido con zod `.url()`/`.email()` y usar `.strict()`.
    - Correr axe también en `/es`, en los casos de estudio y en el 404.
