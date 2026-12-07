#!/usr/bin/env bash
set -euo pipefail
mkdir -p masterplan/plan masterplan/specs
cat > masterplan/proyecto.json <<'J'
{"nombre":"citas","modo":"greenfield","fase":6,"creado":"2026-12-07","rigor":"medio","modulos":[{"nombre":"citas","objetivo":"reservar turnos"}]}
J
cat > masterplan/specs/citas.md <<'J'
# Citas
### CIT-001
CUANDO un cliente elige un horario libre EL SISTEMA DEBE reservarlo y bloquearlo para otros.
J
cat > masterplan/plan/tareas.json <<'J'
[{"id":"T01","titulo":"Reservar un turno","ola":1,"depende":[],"agente":"masterplan:constructor","modulo":"citas","specs":["CIT-001"],"archivos":["src/modules/citas/logica/reservar.ts","src/modules/citas/citas.test.ts"],"hacer":"Reservar un horario libre y bloquearlo para los demás clientes.","criterios":["CUANDO un cliente elige un horario libre EL SISTEMA DEBE reservarlo","CUANDO dos clientes eligen el mismo horario EL SISTEMA DEBE aceptar solo al primero"],"verificar":["npm test"],"checkpoint":"git add -A && git commit -m T01 && git tag mp-T01","estado":"pendiente"}]
J
