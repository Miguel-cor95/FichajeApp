# Las decisiones del plan técnico

Resumen para estudiar de `specs/001-fichaje-mvp/plan.md`. El plan se aprobó el 24/11 con **22 decisiones** (D-01 a D-22); **otras 4** (D-23 a D-26) salieron al programar, el 26 y el 30/11. Están también, de reserva, en las diapositivas 25 a 28 de la presentación.

**Frase para la defensa:** «En el plan técnico razoné 22 decisiones antes de programar, y otras cuatro salieron al programar. La más importante es la D-01: llamar a Telegram sin librería, para confirmar cada mensaje solo después de guardarlo.»

## Telegram y el bot

| | Qué decidí | Por qué |
|---|---|---|
| D-01 | Llamo a la API de Telegram directamente, sin librería | Así confirmo cada mensaje solo después de guardarlo |
| D-02 | Botones fijos bajo el teclado, no dentro del mensaje | Pulsarlos envía un mensaje normal, que trae su hora de envío |
| D-03 | El bot solo arranca si está activado en la configuración | En las pruebas y en la nube no hace falta el token |
| D-14 | Los mensajes del bot van en texto plano | Un nombre o un motivo con símbolos no rompe el mensaje |
| D-15 | Cuatro botones fijos: Entrada, Salida, Hoy y Semana | Fichar y consultar es un toque |
| D-16 | Todo mensaje atendido se apunta en mensaje_procesado | Un mensaje repetido no da otro fichaje ni otra respuesta |
| D-17 | Horas en formato 24 h en la zona de la empresa (08:02, 7 h 45 min) | Se entiende a la primera y no depende del móvil |

## Datos, tiempo y seguridad

| | Qué decidí | Por qué |
|---|---|---|
| D-04 | Los instantes se guardan en UTC (DATETIME(6)) | No dependen de la zona y no caducan en 2038 como TIMESTAMP |
| D-05 | La hora actual sale de un reloj (Clock) que se puede fijar | Las pruebas de medianoche o de 16 h no tienen que esperar |
| D-06 | La hora vigente se calcula al leer; el fichaje nunca se actualiza | El registro no se reescribe |
| D-07 | Dos usuarios de MySQL: uno para Flyway y otro, mínimo, para la app | La app no puede borrar ni modificar fichajes |
| D-08 | La vinculación es genérica: canal + identificador | Añadir Slack o Teams no cambia las tablas |
| D-09 | El código de vinculación se guarda con su hash (SHA-256) | Quien lea la base de datos no puede vincularse |
| D-10 | El token y las contraseñas van en .env, fuera del repositorio | Nunca se suben secretos a GitHub |
| D-22 | Las entidades se relacionan por id, sin @ManyToOne | El filtro por empresa queda a la vista en cada consulta |

## Panel, arquitectura y pruebas

| | Qué decidí | Por qué |
|---|---|---|
| D-11 | Datos de demostración en un perfil aparte (demo) | El esquema no arrastra datos ficticios |
| D-12 | Pruebas de integración con un MySQL real | Lo pide la constitución; sin Docker ni Testcontainers |
| D-13 | Capas con el núcleo puro, sin duplicar entidades | Lo que puede cambiar es el canal, no la base de datos |
| D-18 | Panel sin JavaScript: Thymeleaf y CSS | Más simple, y se prueba con MockMvc |
| D-19 | Todo cambio es un POST con token CSRF y redirección | Al recargar la página no se repite la acción |
| D-20 | El código de vinculación se enseña una sola vez | No se guarda en claro, así que no se puede volver a mostrar |
| D-21 | Un id de otra empresa da 404, como si no existiera | Un 403 confirmaría que existe |

## Las cuatro que salieron al programar

| | Qué decidí | Por qué |
|---|---|---|
| D-23 | Al fichar, las reglas miran el último medio año | No hace falta cargar todos los fichajes; lo antiguo se ve en el panel |
| D-24 | El aviso de tramos pendientes del panel usa todos los fichajes | La hora vigente se calcula, así que no basta una consulta SQL |
| D-25 | Se rechaza una corrección que añade un problema, no la que deja uno que ya había | Si no, no se podría corregir el primero de varios tramos pendientes |
| D-26 | El aviso de tramo pendiente solo sale para entradas de las últimas 48 h | Tras tener el bot parado, no le llueven avisos antiguos al empleado |
