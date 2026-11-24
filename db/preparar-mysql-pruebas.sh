#!/usr/bin/env bash
# Prepara MySQL para ejecutar las pruebas en Linux (entorno en la nube o PC con Linux).
# - Arranca MySQL si está parado.
# - Si no hay .env, lo crea con contraseñas aleatorias (nunca se sube: está en .gitignore).
# - Crea las bases y los usuarios con db/crear-usuarios.sql.
# Necesita poder entrar en MySQL como root sin contraseña (lo normal en el contenedor).
# En Windows no hace falta: se ejecuta db/crear-usuarios.sql a mano (ver su cabecera).
set -euo pipefail
cd "$(dirname "$0")/.."

if ! mysqladmin -u root status >/dev/null 2>&1; then
  service mysql start >/dev/null
fi

if [ ! -f .env ]; then
  {
    echo "FICHAJEAPP_DB_PASSWORD=$(openssl rand -hex 16)"
    echo "FICHAJEAPP_DB_MIGRA_PASSWORD=$(openssl rand -hex 16)"
  } > .env
  chmod 600 .env
  echo "Creado .env con contraseñas aleatorias."
fi

set -a; . ./.env; set +a
mysql -u root \
  --init-command="SET @pass_app='${FICHAJEAPP_DB_PASSWORD}'; SET @pass_migra='${FICHAJEAPP_DB_MIGRA_PASSWORD}'" \
  -e "source db/crear-usuarios.sql"
echo "MySQL listo para las pruebas (bases fichajeapp y fichajeapp_test)."
