#!/usr/bin/env bash
# Se ejecuta al empezar cada sesión de Claude Code (hook SessionStart).
# Lo que imprime entra en el contexto de Claude. Nunca debe hacer fallar la sesión.

cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" 2>/dev/null || exit 0

hoy=$(TZ=Europe/Madrid date +%d/%m)
echo "=== Inicio de sesión FichajeApp · hoy es $(TZ=Europe/Madrid date +%d/%m/%Y) ==="

# 1. Trabajo de otras sesiones que no ha llegado a main
if timeout 30 git fetch origin --prune --quiet 2>/dev/null; then
  echo
  echo "## Ramas con commits que no están en origin/main"
  hay=0
  for rama in $(git for-each-ref --format='%(refname:short)' refs/remotes/origin | grep -v -e '^origin/main$' -e '^origin/HEAD$' -e '^origin$'); do
    n=$(git rev-list --count origin/main.."$rama" 2>/dev/null || echo 0)
    if [ "$n" -gt 0 ]; then
      hay=1
      echo "- $rama: $n commit(s), el último: $(git log -1 --format='%ad · %s' --date=format:'%d/%m %H:%M' "$rama")"
    fi
  done
  [ "$hay" -eq 0 ] && echo "- Ninguna: todo está en main."
  actual=$(git rev-list --count HEAD..origin/main 2>/dev/null || echo 0)
  [ "$actual" -gt 0 ] && echo "- AVISO: la rama actual va $actual commit(s) por detrás de origin/main. Fusionar antes de trabajar."
else
  echo "(No se pudo consultar GitHub: revisar las ramas a mano con 'git fetch'.)"
fi

# 2. Lo que toca hoy según planificacion.md
echo
echo "## Plan de hoy ($hoy) en planificacion.md"
if grep -q "^### .* $hoy " planificacion.md 2>/dev/null; then
  awk -v d=" $hoy " 'index($0,"### ")==1 { p = index($0,d) > 0 } p' planificacion.md
else
  echo "- No hay apartado para hoy. Ver el siguiente día en planificacion.md."
fi

# 3. Lo abierto en pendiente.md
echo
echo "## Abierto en pendiente.md"
grep -n -- '- \[ \]' pendiente.md 2>/dev/null | sed 's/\*\*//g' || true

echo
echo "Protocolo de inicio y cierre de sesión: ver CLAUDE.md."
exit 0
