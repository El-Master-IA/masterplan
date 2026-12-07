# Plan de trabajo · contador

Generado por `masterplan.mjs plan` · 2026-12-07 · fase 5 (planear) · rigor bajo

## Objetivo
Un programa de terminal que cuenta palabras, líneas y caracteres de un archivo de texto y los imprime en JSON. Métrica de éxito: node bin/contador.mjs README.md imprime un JSON válido con las tres cuentas y sale 0..

## Flujo principal (prueba de punta a punta)
1. La persona corre node bin/contador.mjs <archivo>
2. El programa imprime {"palabras":n,"lineas":n,"caracteres":n} y sale 0

## Fuera de alcance
- Leer varios archivos a la vez
- Leer desde la entrada estándar
- Contar en PDF o Word
- Publicar en npm
- Opciones de formato distintas de JSON

## Módulos
| Módulo | Para qué | Tareas | Olas |
|---|---|---|---|
| conteo | contar palabras, líneas y caracteres | 0/3 | 1, 2, 3 |

## Hoja de ruta
| Tramo | Fases | Estado | Tiempo |
|---|---|---|---|
| definir | 0, 1, 2 | hecho | — |
| disenar-y-aprobar | 3, 4, 5 | en curso | ~40 min |
| construir | 6 | pendiente | ~2.5 h |
| publicar | 7 | pendiente | ~45 min |
| operar | 8 | pendiente | ~0 min |

Tiempo restante estimado: ~3.9 h de trabajo con Claude (sin contar esperas de la persona).

## Olas
### Ola 1 · hito esqueleto · 0/1
- [ ] T01 · Base del proyecto · conteo

### Ola 2 · hito visible · 0/1
- [ ] T02 · Contar palabras, líneas y caracteres · conteo

### Ola 3 · 0/1
- [ ] T03 · Programa de terminal · conteo

## Siguiente paso
T01 (Base del proyecto). Meta lista para pegar: `masterplan.mjs goal`.

## Cómo se verifica
Gate rápido: `node --test`, `node bin/contador.mjs masterplan/datos.md`. Cada tarea deja su evidencia en `masterplan/evidencia/<id>.txt`.
Límites de módulos: `masterplan.mjs modulo revisar`. Instrucciones a agentes: `masterplan.mjs instruccion revisar`.
