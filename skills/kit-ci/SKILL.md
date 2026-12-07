---
name: kit-ci
description: >-
  Integración continua desde el día 1 con GitHub Actions: un workflow que corre lint, typecheck,
  pruebas con la base local, build y e2e de humo, más las revisiones de Masterplan (deriva, límites
  entre módulos y revisión de las instrucciones de cada ola), con jobs en paralelo, caché, permisos
  mínimos, cancelación de corridas viejas, rama principal protegida con revisiones obligatorias y
  presupuesto de tiempo. Úsala al escribir arquitectura.md (fase 3), al planear la ola del esqueleto
  (fase 5) y en tareas con kit masterplan:kit-ci. EN: continuous integration, GitHub Actions,
  required checks, branch protection, caching, CI gates, flaky pipelines.
---

# Kit · CI

Cada cambio pasa por las mismas revisiones antes de mezclarse, en una máquina limpia y sin
depender de que alguien se acuerde. El workflow se crea en la ola del esqueleto y queda en verde
antes de construir la primera función (base B8).

## Cuándo aplica
- Siempre, desde la primera tarea del plan.
- Al escribir `masterplan/arquitectura.md`: la sección "Integración continua" sale de este kit.
- En brownfield: cuando se publica desde la máquina de alguien, cuando hay un workflow que falla
  siempre y todos lo ignoran, o cuando `main` acepta cambios sin pasar por un PR.

## Preguntas de negocio (se asume el default)
| # | Pregunta | Default recomendado | Qué cambia |
|---|---|---|---|
| 1 | "¿Quieres que ningún cambio llegue a producción sin pasar las revisiones, incluso los tuyos?" | Sí: todo entra por un PR con las revisiones en verde | Rama `main` protegida con revisiones obligatorias; sin ellas hay atajos que se vuelven costumbre |
| 2 | "¿Cuánto estás dispuesto a esperar por cada cambio?" | Hasta 10 minutos | Presupuesto de tiempo: si se pasa, los jobs se reparten en paralelo y lo lento se mueve a `main` o a la noche |
| 3 | "¿Dónde vive el código?" | GitHub | GitHub Actions. En otro alojamiento (GitLab, Bitbucket) se traducen las mismas puertas a su sintaxis |

## Decisión
| Si… | Entonces… | Por qué |
|---|---|---|
| Hay varias revisiones independientes (lint, tipos, pruebas, build) | Un job por revisión, en paralelo | El tiempo total es el del job más lento y cada fallo dice cuál fue |
| El proyecto es Masterplan | Un job `masterplan` con `deriva`, `modulo revisar` e `instruccion revisar` sobre `masterplan/olas/**/*.brief.md` | La documentación, el plan y los límites entre módulos se revisan igual que el código |
| Las pruebas necesitan base de datos | Supabase local con `supabase start` y `supabase db reset` (o un servicio Postgres en el job) | Las migraciones se prueban desde cero en cada corrida |
| Hay Playwright | Un job `e2e` que espera a calidad, pruebas y build; sube trazas solo si falla | El e2e es lento: no corre si lo barato ya falló |
| El e2e completo tarda más que el presupuesto | En PR corre el humo; el completo corre en `main` o de noche | El PR responde rápido y `main` sigue cubierto |
| Se instalan dependencias | `npm ci` con caché del gestor y Node desde `.nvmrc` | Mismo árbol y misma versión de Node que en tu máquina |
| Una corrida nueva llega a la misma rama | Cancela la anterior; en `main` no cancela | No se gasta tiempo en commits viejos y un deploy a medias no se corta |
| Un job necesita un secreto | Se declara solo en ese job y no en PRs desde forks | Un PR ajeno no puede leer secretos |
| El workflow necesita escribir (comentar, publicar) | Permiso mínimo en ese job; el resto en `contents: read` | Un paso comprometido no puede modificar el repo |
| Una acción de terceros | Fijada a una versión (o a su commit) verificada con `masterplan:investigador` | Una acción que cambia sola cambia tu CI |
| `main` acepta cambios directos | Protege `main`: PR obligatorio y revisiones requeridas por nombre de job | Sin protección, el verde es opcional |

## Dónde corre según el perfil
| Perfil | Puertas | Particularidades |
|---|---|---|
| React + Vite + Supabase (`react-vite-supabase-vercel.md`) | `lint`, `typecheck`, `test` (con Supabase local), `build`, `test:e2e` sobre `vite preview` | Variables públicas de relleno para que `build` pase la validación de configuración |
| Next.js (`nextjs-supabase-vercel.md`) | Las mismas; el e2e arranca con `next start` | Guarda la caché de compilación de Next entre corridas; las variables de servidor de relleno viven en el job, no en el repo |
| Node en contenedor (`node-railway.md`) | `lint`, `typecheck`, `test` con un servicio Postgres del job, `build` de la imagen | Un job más: construir el contenedor y arrancarlo contra `/salud` |
| Cloudflare (`cloudflare.md`) | Las mismas, con las pruebas contra el entorno local de Workers | Las migraciones de D1 se aplican en local dentro del job |

`masterplan:kit-deploy` se apoya en este workflow: sus despliegues y migraciones a producción son
workflows aparte que se disparan solo con el CI en verde.

## Base B8 y su relación con las demás
- **B7:** el job `pruebas` ejecuta el mismo `npm test` que la persona.
- **B3:** el job `build` falla si una variable requerida falta; por eso lleva valores de relleno.
- **B1 y B2:** el job `calidad` corre el lint con las reglas de límites (`masterplan:kit-modulos`).
- El gate local (`plan/gate.md`) y el workflow ejecutan los mismos scripts de `package.json`: un
  solo origen para "qué significa que está bien".

## Candados
| Código | Regla | Cómo se verifica |
|---|---|---|
| CI-01 | Existe `.github/workflows/ci.yml` y corre en `pull_request` y en `push` a `main` | grep del `on:` |
| CI-02 | El workflow llama a los scripts npm del gate (lint, typecheck, test, build), no a comandos copiados | comparar el workflow con `plan/gate.md` |
| CI-03 | Corre `deriva`, `modulo revisar` y `instruccion revisar` sobre los briefs de `masterplan/olas/` | grep de los tres subcomandos |
| CI-04 | `main` está protegida: PR obligatorio y las revisiones del workflow como requeridas | `gh api repos/<dueño>/<repo>/branches/main/protection` |
| CI-05 | El workflow declara `permissions` mínimos a nivel superior (`contents: read`) | grep de `permissions:` |
| CI-06 | Ningún secreto escrito en el workflow; los `secrets.*` aparecen solo en los jobs que los necesitan y nunca en eventos de forks | grep de `secrets.` y de `pull_request_target` |
| CI-07 | `concurrency` cancela corridas viejas por rama y no cancela en `main` | grep de `cancel-in-progress` |
| CI-08 | Instala con `npm ci` y caché; la versión de Node sale de `.nvmrc` o `engines` | grep de `npm ci` y de `node-version-file` |
| CI-09 | Las acciones de terceros van fijadas a versión verificada; ningún `curl … \| sh` | grep de `uses:` sin versión y de `\| sh` |
| CI-10 | Todo job tiene `timeout-minutes` | grep por job |
| CI-11 | Una corrida de PR cabe en el presupuesto de tiempo de `arquitectura.md` | `gh run list --workflow ci.yml --limit 5` |
| CI-12 | El workflow está en verde en la ola del esqueleto, antes de construir funciones (B8) | `gh run list --branch <rama> --limit 1` con conclusión `success` |
| CI-13 | Las revisiones no se silencian: ni `continue-on-error: true` ni `\|\| true` en las puertas | grep en el workflow |

## Construcción
Archivos, pasos del plan, pruebas obligatorias, lista de producción y trampas están en
`construccion.md` (junto a este archivo). El workflow de referencia, válido como YAML, está en
`skills/kit-ci/ci.yml`. Lo lee quien planea (fase 5) y quien construye (fase 6); para decidir en la
fase 3 basta este archivo.
