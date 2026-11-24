# FichajeApp: instrucciones para Claude

Proyecto final de un alumno: aplicación de registro de jornada (fichaje) por Telegram
con panel web para el administrador. Java 21, Spring Boot 4.1.3, MySQL 8. Se trabaja con
Spec-Driven Development: no se programa nada que no esté en la especificación y el plan.
Todo se escribe en español.

## Dónde está cada cosa

| Archivo | Qué es |
|---|---|
| `planificacion.md` | Plan día a día (qué toca cada día y a qué apartado de la memoria va). |
| `pendiente.md` | Decisiones y tareas abiertas sin fecha fija. |
| `notas.md` | Herramientas, fuentes y líneas futuras para redactar la memoria. |
| `specs/README.md` | Estado de cada paso de SDD (constitución, especificación, plan, tareas). |
| `specs/constitucion.md` | Principios que manda sobre todo lo demás. |
| `specs/001-fichaje-mvp/` | `especificacion.md` (qué), `plan.md` (cómo), `tareas.md` (pasos). |
| `docs/memoria/` | Memoria en Word: se genera con `node docs/memoria/generar_memoria.js`; los diagramas con `generar_diagramas.js`; el PDF con el índice relleno, con `python3 docs/memoria/generar_pdf.py` (LibreOffice). Regenerar el PDF siempre que cambie el Word. |

## Al empezar cada sesión

El hook `.claude/hooks/inicio-sesion.sh` imprime tres cosas. Actuar sobre ellas antes de nada:

1. **Ramas con commits que no están en `origin/main`.** Cada sesión en la nube trabaja en
   una rama distinta, así que el trabajo de una sesión anterior puede estar ahí y no en
   `main`. Revisar qué traen (`git log` y `git diff --stat`), contárselo al alumno y
   fusionar en la rama de trabajo lo que siga valiendo. No repetir trabajo ya hecho.
2. **El plan de hoy** según `planificacion.md`. Comprobar en `specs/README.md`,
   `pendiente.md` y el historial de git si ya está hecho (las tareas hechas llevan ✅).
3. **Lo abierto en `pendiente.md`**, sobre todo lo que tenga fecha límite cercana.

Con eso, decirle al alumno en pocas líneas qué toca hoy y qué está adelantado o atrasado.

## Al terminar cada tarea (no esperar al final de la sesión)

La sesión puede cerrarse en cualquier momento y el contenedor se borra. Por eso:

1. Actualizar el estado donde corresponda: ✅ en `planificacion.md`, tachar o mover en
   `pendiente.md`, estado e historial en `specs/README.md` y en el documento de `specs/`.
2. Hacer commit y `git push` de la rama de trabajo.
3. Fusionar esa rama en `main` y subir `main` (el alumno lo autoriza de forma permanente
   en este proyecto, ver más abajo). Así la siguiente sesión, que parte de `main`, lo tiene.

Si algo queda a medias, dejarlo anotado en `pendiente.md` con lo que falta, para que la
siguiente sesión pueda seguir sin depender de la conversación.

## Autorizaciones permanentes del alumno

- Fusionar la rama de trabajo de la sesión en `main` y hacer push de `main`, siempre que
  la fusión no tenga conflictos. Con conflictos, preguntar antes.
- No incluye: borrar ramas, reescribir historia, `push --force` ni crear pull requests.

## Compilar y probar

- `mvn verify` ejecuta todas las pruebas; las de integración (`*IT`) necesitan MySQL.
- En la nube, el script de configuración del entorno «FichajeApp» instala MySQL y lo
  prepara al crear el contenedor. Si aun así no está (`mysql --version` falla):
  `apt-get update && apt-get install -y mysql-server`, y después
  `bash db/preparar-mysql-pruebas.sh` (arranca MySQL, crea un `.env` con contraseñas
  aleatorias si no existe y crea las bases y los usuarios). Al retomar una sesión,
  basta con `bash db/preparar-mysql-pruebas.sh`.

## Reglas

- Nunca subir secretos: el token del bot y las contraseñas van en `.env` (en `.gitignore`).
- Las fechas se escriben en formato dd/mm/aaaa, en hora de Madrid.
- **Memoria (`docs/memoria/`):** se escribe en primera persona del alumno (Miguel), con un
  estilo natural y sencillo: frases directas, pocas negritas, contando el porqué de cada
  decisión como lo contaría él. Los recuadros «[Por completar]» son notas para que los
  rellene el alumno: no se rellenan sin que lo pida. Tutora: Arantxa Herrera.
- Si algo del plan contradice la especificación o la constitución, mandan ellas.
