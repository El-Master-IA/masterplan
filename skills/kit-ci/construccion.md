# Kit · ci · construcción

Segunda mitad del kit `masterplan:kit-ci`. Las decisiones y los candados están en `SKILL.md`.

## Archivos que produce
```
.github/workflows/ci.yml      jobs: calidad, masterplan, pruebas, build, e2e (referencia: skills/kit-ci/ci.yml)
.nvmrc                        versión de Node que usan tu máquina y CI (verifícala con masterplan:investigador)
package.json                  scripts: lint, typecheck, test, build, test:e2e, mp:deriva, mp:modulos
masterplan/bin/               el CLI de Masterplan copiado en la fase 5 (el CI no tiene el plugin instalado)
docs/ci.md                    qué revisa cada job, cómo reproducirlo en local, quién puede cambiar la protección de main
```
Los nombres de los jobs (`calidad`, `masterplan`, `pruebas`, `build`, `e2e`) son los que la
protección de `main` marca como obligatorios: cámbialos solo junto con esa regla.

### Reproducir una revisión en local
Cada job es un comando que la persona también corre:

| Job | Comando local |
|---|---|
| `calidad` | `npm run lint && npm run typecheck` |
| `masterplan` | `npm run mp:deriva` y `npm run mp:modulos` |
| `pruebas` | `supabase start && npm test` |
| `build` | `npm run build` |
| `e2e` | `npm run test:e2e` |

### Proteger `main`
Con la CLI de GitHub, una vez, con los nombres de job del workflow:
```bash
gh api -X PUT repos/<dueño>/<repo>/branches/main/protection --input - <<'JSON'
{
  "required_status_checks": { "strict": true, "contexts": ["calidad", "masterplan", "pruebas", "build", "e2e"] },
  "enforce_admins": true,
  "required_pull_request_reviews": null,
  "restrictions": null
}
JSON
```
Lo ejecuta la persona o el conductor con su permiso explícito: cambia la configuración del repo.
Si el plan no permite protección de ramas en repos privados, anótalo en `docs/ci.md` y deja el
workflow como revisión obligatoria por convención del equipo.

## Pasos que agrega al plan
Cada paso va a `plan/tareas.json` con `kit: "masterplan:kit-ci"`.

**Workflow base** (ola del esqueleto, hito `esqueleto`)
- Archivos: `.github/workflows/ci.yml`, `.nvmrc`, `package.json`
- CUANDO se abre un PR con un error de lint EL SISTEMA DEBE marcar `calidad` en rojo y los demás jobs seguir su curso.
- CUANDO se abre un PR sin errores EL SISTEMA DEBE marcar todos los jobs en verde.
- CUANDO se empuja un commit nuevo a la rama de un PR EL SISTEMA DEBE cancelar la corrida anterior.
- Verificar: `gh run list --workflow ci.yml --limit 1` con conclusión `success`

**Revisiones de Masterplan**
- Archivos: `.github/workflows/ci.yml`, `masterplan/bin/`, `package.json` (`mp:deriva`, `mp:modulos`)
- CUANDO un archivo importa la parte interna de otro módulo EL SISTEMA DEBE marcar `masterplan` en rojo.
- CUANDO un brief de `masterplan/olas/` incumple el contrato de instrucciones EL SISTEMA DEBE marcar `masterplan` en rojo con el nombre del brief.
- CUANDO una variable de entorno se usa sin estar documentada EL SISTEMA DEBE marcar `masterplan` en rojo (deriva).
- Verificar: `npm run mp:deriva && npm run mp:modulos`

**Base y e2e en CI**
- Archivos: `.github/workflows/ci.yml`, `playwright.config.ts`
- CUANDO el job `pruebas` arranca EL SISTEMA DEBE levantar la base local, aplicar todas las migraciones desde cero y cargar la semilla.
- CUANDO falla un e2e EL SISTEMA DEBE subir el reporte y las trazas como artefacto.
- Verificar: corrida de CI en verde y artefacto presente en una corrida que falló a propósito

**Protección de la rama principal**
- Archivos: configuración del repo, `docs/ci.md`
- CUANDO alguien intenta empujar directo a `main` EL SISTEMA DEBE rechazarlo.
- CUANDO un PR tiene una revisión en rojo EL SISTEMA DEBE impedir mezclarlo.
- Verificar: `gh api repos/<dueño>/<repo>/branches/main/protection`

**Presupuesto de tiempo**
- CUANDO la corrida de un PR supera el presupuesto EL SISTEMA DEBE dejar el hallazgo anotado en `docs/ci.md` con la medición.
- Verificar: `gh run list --workflow ci.yml --limit 5 --json createdAt,updatedAt`

## Pruebas obligatorias
1. Rojo a propósito: un PR con un error de lint pone `calidad` en rojo; se corrige y vuelve a verde.
2. Un PR que importa `@/modules/<a>/logica/<x>` desde otro módulo pone `masterplan` en rojo.
3. Un brief mal formado en `masterplan/olas/` pone `masterplan` en rojo.
4. Un PR desde un fork o con un secreto ausente corre sin acceso a secretos y sigue pasando las revisiones que no los necesitan.
5. Dos pushes seguidos a la misma rama cancelan la primera corrida; dos a `main` corren ambas.
6. La corrida mide su duración y cabe en el presupuesto.
7. La protección de `main` rechaza un push directo.

Las cuatro primeras se hacen una vez en la tarea del esqueleto y su salida queda en `masterplan/evidencia/`.

## Lista de producción
- [ ] Workflow en verde en `main` con la última versión del código
- [ ] Rama `main` protegida con las cinco revisiones obligatorias
- [ ] Los nombres de los jobs coinciden con los de la protección
- [ ] Secretos de CI cargados en la configuración del repo (nunca en el workflow) y solo los que se usan
- [ ] `.nvmrc` coincide con la versión de Node que usa el hosting
- [ ] Acciones de terceros con versión fijada y revisada
- [ ] `docs/ci.md` dice qué revisa cada job y cómo reproducirlo en local
- [ ] Los workflows de despliegue (`masterplan:kit-deploy`) se disparan solo con el CI en verde

## Trampas
- Renombrar un job sin actualizar la protección deja la revisión antigua como "pendiente
  para siempre" o, peor, la quita de las obligatorias. Cambia ambos en el mismo cambio.
- `continue-on-error: true` o `|| true` convierten un rojo en verde. Si una revisión es inestable,
  arréglala o sácala del workflow con una nota; no la silencies.
- `pull_request_target` ejecuta código de un fork con secretos. Usa `pull_request` y deja los
  secretos fuera de las revisiones de PR.
- Un `npm install` en CI modifica el lockfile sin avisar. Usa `npm ci`, que falla si el lockfile no coincide.
- Una caché que no incluye el lockfile en su clave entrega dependencias viejas. Deja que `setup-node`
  gestione la caché por lockfile.
- El gate local y el CI que difieren generan el "en mi máquina pasa". Llama a los mismos scripts en ambos.
- Un workflow lento se salta con "luego lo arreglo". Mide la duración en cada corrida y reparte en
  paralelo cuando pase del presupuesto.
- Cancelar corridas de `main` puede cortar un despliegue a medias. Cancela solo ramas de trabajo.
- Los valores de relleno de variables deben ser claramente falsos (`ci-sin-valor-real`) y públicos;
  un valor real escrito en el workflow es un secreto filtrado.
- Una acción sin versión fija ejecuta lo último que publique su autora. Fija la versión.
