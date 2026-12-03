# Tareas 001 · FichajeApp, versión mínima (MVP)

- **Estado:** ✅ aprobado el 24/11/2026.
- **Fuentes:** [`especificacion.md`](especificacion.md) (qué), [`plan.md`](plan.md) (cómo) y
  `planificacion.md` (cuándo).

> Cada tarea es un paso pequeño que se puede terminar y comprobar en el día. Una tarea
> está **hecha** cuando su prueba pasa y está en `main`. Se marcan con ✅ aquí y se
> cierran en GitHub Projects.

**Cómo leer la tabla:**
- **Cumple:** requisito, regla o decisión que implementa.
- **Prueba:** cómo se comprueba. Las reglas (RN) tienen siempre una prueba automática
  (constitución, art. VI).
- **Prio.:** P1 es imprescindible. Si el 26/11 no se alcanza el punto de control, las P2
  pasan a líneas futuras.

**Retraso:** el diseño del 23/11 se hizo el 24/11. Las tareas del 24/11 (T-01 a T-07) se
hacen el 24 y el 25, y las del 25 se juntan con las pruebas del 26. El punto de control
del 26/11 no se mueve.

---

## Bloque 1 · Base del proyecto (24/11 – 25/11)

| ID | Tarea | Cumple | Prueba | Prio. |
|---|---|---|---|---|
| ✅ T-01 | Crear el proyecto Maven: `pom.xml` con Spring Boot 4.1.3, Java 21 y las dependencias de plan 6; `FichajeAppApplication`; `.gitignore` con `.env` y `target/`. | Const. VIII, IX | `mvn verify` compila y arranca el contexto contra MySQL (`FichajeAppApplicationIT`). Hecho el 24/11. | P1 |
| ✅ T-02 | `application.yml` de plan 6, perfiles `demo` y `test`, y `.env.ejemplo` sin valores reales. | D-03, D-10 | La aplicación arranca con el perfil `test` sin token de Telegram. Hecho el 24/11. | P1 |
| ✅ T-03 | Script `db/crear-usuarios.sql`: base `fichajeapp` y `fichajeapp_test`, usuarios `fichajeapp_migra` y `fichajeapp` con los permisos de D-07. Se ejecuta una vez como root, a mano. En Linux, `db/preparar-mysql-pruebas.sh` lo hace todo. Los permisos de escritura de cada tabla los concede la migración de T-04 (MySQL no deja darlos sobre tablas que aún no existen). | D-07, const. XIII | `PermisosBaseDatosIT`: el usuario `fichajeapp` no puede hacer `UPDATE` ni `DELETE` en `fichaje`. Hecho el 24/11 (16 casos). | P1 |
| ✅ T-04 | Migración `V1__esquema.sql`: todas las tablas de plan 3 (las nueve del diagrama y las dos técnicas) con índices, columnas generadas y claves ajenas, y `V2__permisos_aplicacion.sql` con los permisos de escritura tabla a tabla. | Plan 3, RN-13, D-07 | Flyway las aplica sobre `fichajeapp_test` y `PermisosBaseDatosIT` pasa. Hecho el 24/11. | P1 |
| ✅ T-05 | Entidades JPA y repositorios Spring Data de `infraestructura.persistencia`. Consultas del panel con `...AndEmpresaId`. | D-04, RN-11 | `RepositoriosIT`: guardar y leer un fichaje; el instante vuelve igual (UTC, 6 decimales) aunque las pruebas corren en hora de Madrid; aislamiento por empresa; RN-13 en la base de datos. Hecho el 24/11. | P1 |
| ✅ T-06 | Datos de demostración `db/demo/V1000__datos_demo.sql`: dos empresas (una en Canarias, para enseñar P-05), un administrador y tres empleados cada una (contraseñas con BCrypt; usuarios `marta` y `jorge`, contraseña de demo `demo-fichaje`). | RF-15, D-11 | Arranca con el perfil `demo` y carga los datos (comprobado el 24/11). El inicio de sesión se prueba en T-23. | P1 |
| ✅ T-07 | Configuración de `Clock` (D-05). | D-05 | Se usa en todas las pruebas de reglas. Hecho el 24/11 (`RelojConfig`). | P1 |

## Bloque 2 · Núcleo: fichajes y jornadas (25/11 – 26/11)

| ID | Tarea | Cumple | Prueba | Prio. |
|---|---|---|---|---|
| ✅ T-08 | `dominio.fichaje`: `TipoFichaje`, `OrigenFichaje`, `FichajeVigente`, `Tramo`, `EstadoTramo`, `Jornada`. | Plan 2.2 | Las usan T-09 y T-10. | P1 |
| ✅ T-09 | `CalculadoraJornadas`: empareja entradas y salidas, tramo abierto, pendiente de salida al superar las 16 h, jornada por fecha local de la entrada, duración real. | RN-04, RN-05, RN-06 | `CalculadoraJornadasTest`: lun 22:00 → mar 06:00 = 8 h del lunes; 28/03 → 29/03 = 7 h; 24/10 → 25/10 = 9 h; 16 h exactas y 16 h + 1 s. | P1 |
| ✅ T-10 | `ReglasFichaje` y `ResultadoFichaje`: aceptar o rechazar con motivo. | RN-01, RN-02, RN-04 | `ReglasFichajeTest`: doble entrada, salida sin entrada, entrada con tramo pendiente (se acepta con aviso), salida con solo tramo pendiente (se rechaza). | P1 |
| ✅ T-11 | Estado vigente a partir de las correcciones (sin correcciones en esta tarea: solo el caso «vale el original»). | D-06 | `FichajesVigentes`, probado a través de `FicharServicioIT` y `ConsultaHorasServicioIT` (es una lectura de la base de datos, no una regla del dominio). Hecho el 26/11. | P1 |
| ✅ T-12 | `MensajesDuplicados` y `FicharServicio`: vinculación activa, bloqueo `FOR UPDATE`, reglas, `INSERT` de fichaje y `mensaje_procesado` en una transacción. Ojo: `save()` de Spring Data hace *merge* si la clave ya existe y no falla; para `mensaje_procesado` hay que usar `persist` o comprobar antes. | RN-03, RN-07, RN-14, plan 2.4 | `FicharServicioIT`: mismo `update_id` dos veces = un fichaje; empleado de baja = rechazo; se guarda la hora del mensaje, no la de proceso. Hecho el 26/11 (14 casos, dos de ellos de la ventana de medio año de D-23). | P1 |
| ✅ T-13 | `ConsultaHorasServicio`: hoy y semana (lunes a domingo) de un empleado, con el total provisional del tramo en curso. | RF-07, RF-08 | `ConsultaHorasServicioIT`. Hecho el 26/11 (7 casos). | P1 |
| ✅ | **Punto de control 26/11:** T-01 a T-13 hechas y sus pruebas pasan. Si no, las P2 pasan a líneas futuras. | — | `mvn verify` en verde. Alcanzado el 26/11: las P2 se mantienen. | — |

## Bloque 3 · Bot de Telegram (27/11 – 28/11)

Antes del 27/11: el bot creado en @BotFather y el token en `.env` (lo hace el alumno).

| ID | Tarea | Cumple | Prueba | Prio. |
|---|---|---|---|---|
| ✅ T-14 | Clases de `infraestructura.telegram.api` (`Update`, `Message`, `Chat`, `User`, teclado) con Jackson. | D-01 | `ClienteTelegramTest` las lee de un JSON real de ejemplo. Hecho el 26/11, adelantado. | P1 |
| ✅ T-15 | `ClienteTelegram`: `getUpdates`, `sendMessage`, `setMyCommands` con `RestClient`; el token sustituido por `***` en toda excepción. | D-01, const. XIII | `ClienteTelegramTest` con `MockRestServiceServer`: el token no aparece en ningún mensaje de error; 429 respeta `retry_after` (la excepción trae la espera; quien espera es `BucleSondeo`). Hecho el 26/11, adelantado (7 casos). | P1 |
| ✅ T-16 | `BucleSondeo` (`SmartLifecycle`): uno a uno y en orden, `offset` solo tras guardar, errores pasajeros, permanentes y al responder (plan 2.5); 401 y 409. | RN-03, RN-08, D-03 | `BucleSondeoTest`: no avanza si falla el guardado; error permanente → responde y avanza; fallo al enviar → 3 reintentos. Al arrancar, registra los comandos (`setMyCommands`), que se pasó aquí desde T-20. Hecho el 26/11, adelantado (11 casos; también 429, 409, sin red y esperas de 1 a 30 s). Arranque comprobado en la nube con un token falso: el token no sale en el log. | P1 |
| ✅ T-17 | `InterpreteMensajes`: comandos, palabras, `@UsuarioBot`, códigos (normalizados). | P-13, P-15, plan 7.2–7.3 | `InterpreteMensajesTest`. Hecho el 26/11, adelantado (21 casos). `/historial` aún no se entiende: llega con T-34. | P1 |
| ✅ T-18 | `dominio.vinculacion`: `GeneradorCodigo` (8 caracteres sin 0, O, 1, I) y `ReglasCodigo` (caducidad, uso, 5 intentos en 15 min). | RN-12, P-08 | `ReglasCodigoTest` y `GeneradorCodigoTest` (el hash SHA-256 de D-09 también está en `GeneradorCodigo`). Hecho el 26/11, adelantado. | P1 |
| ✅ T-19 | `VinculacionServicio.vincular`: hash SHA-256, una cuenta una vinculación, intentos fallidos. | RF-01, RN-12, RN-13, D-09 | `VinculacionServicioIT`: código válido, caducado, usado, cuenta ya vinculada, 6.º intento bloqueado. Hecho el 26/11, adelantado (10 casos; también empleado de baja, revincular tras desvincular y mensaje repetido). | P1 |
| ✅ T-20 | `BotTelegram` + `TecladoFichaje`: árbol de decisión de plan 7.3, textos de 7.4 a 7.8, solo chat privado, texto plano. `BotTelegram.procesar` guarda y devuelve la respuesta; la envía `BucleSondeo` (T-16), que también registra los comandos al arrancar. | RF-02, RF-03, RF-06, D-14, D-15, D-16 | `BotTelegramIT` (servicios y MySQL reales; solo se simula Telegram): una prueba por fila de las tablas de 7.4 a 7.6. Hecho el 26/11, adelantado. | P1 |
| ✅ T-21 | Respuestas de `/hoy` y `/semana` con el formato de 7.6. | RF-07, RF-08, D-17 | `BotTelegramIT`. Hecho el 26/11, adelantado (era del 28/11). | P1 |
| ✅ T-22 | Prueba manual con el móvil: vincular, entrada, `/hoy`, salida; parar la aplicación, fichar, arrancar (HU-02.6). | CE-01, CE-02 | Checklist en la memoria (apartado 11). Hecho el 26/11 en el PC: pasan las nueve pruebas de `pendiente.md`. | P1 |

## Bloque 4 · Panel (29/11 – 01/12)

| ID | Tarea | Cumple | Prueba | Prio. |
|---|---|---|---|---|
| ✅ T-23 | `SeguridadConfig`: login, logout `POST`, CSRF, sesión de 30 min, todo cerrado salvo `/login` y `/css/**`. | RF-09, RNF-04 | `InicioSesionIT` (7 casos con T-24). Hecho el 30/11. | P1 |
| ✅ T-24 | `BloqueoInicioSesion`: 5 fallos seguidos → 15 min; mensaje genérico. | RN-16 | `InicioSesionIT`. Hecho el 30/11. | P1 |
| ✅ T-25 | Plantilla común (cabecera, menú, mensajes) y `static/css`. Páginas de error sin detalles técnicos. | D-18, D-21 | Revisión visual. Hecho el 30/11 (`fragmentos.html`, `error.html`, `panel.css`). | P1 |
| ✅ T-26 | Empleados: lista, alta, edición, ficha, baja con confirmación. | RF-10, RN-14, HU-04 | `EmpleadosControladorIT`. Hecho el 30/11. | P1 |
| ✅ T-27 | Generar código (página de un solo uso con el enlace directo) y desvincular con confirmación; la ficha muestra la cuenta vinculada. | RF-11, RF-21, D-20 | `EmpleadosControladorIT` (9 casos con T-26). Hecho el 30/11. El botón de generar código solo sale si el empleado no tiene cuenta vinculada: con una cuenta activa el código no serviría (RN-13). | P1 |
| ✅ T-28 | Listado de fichajes: filtros, semana actual por defecto, totales, pendientes destacados y aviso de los pendientes fuera de las fechas (HU-05.4, D-24). | RF-12, RF-13, HU-05 | `FichajesControladorIT`: un tramo pendiente de hace meses sale en el aviso; al filtrar su día sale en el listado y no en el aviso; sin pendientes no hay aviso; los de otra empresa no salen (RN-11). Hecho el 30/11 (8 casos). | P1 |
| ✅ T-29 | Exportación CSV: UTF-8 con BOM, `;`, columnas de P-10, apóstrofo ante `= + - @`. | RF-14, RN-17, RNF-11 | `ExportacionServicioTest` (3 casos) y `ExportacionControladorIT` (4). Hecho el 30/11, adelantado: comprobado que LibreOffice lo abre con tildes y columnas. El 01/12, en Excel en la web: tildes bien, columnas con «Dividir texto en columnas» (la versión web separa siempre por comas), y la suma de la duración no cuadraba con el panel por truncar cada tramo a minutos; corregido: duración en h:mm:ss (P-10) y prueba nueva en `ExportacionServicioTest`. Vuelto a abrir en Excel en la web: la suma cuadra con el panel. CE-05 cumplido. | P1 |
| ✅ T-30 | `AislamientoIT`: con las dos empresas, cada ruta del panel con identificadores de la otra da 404. | RN-11, RNF-01 | La propia prueba (3 casos: 4 pantallas y el CSV sin datos de la otra empresa, 15 rutas con sus identificadores dan 404 sin cambiar nada). Hecho el 30/11, adelantado. | P1 |
| ✅ T-31 | `HoraLocalAdmin` y `ValidadorCorreccion`. | RN-06, RN-10 | `HoraLocalAdminTest` (29/03 02:30 no existe; 25/10 02:30 se toma la primera) y `ValidadorCorreccionTest`. Hecho el 30/11 (12 casos). | P2 |
| ✅ T-32 | `CorreccionServicio` + pantallas de corrección e historial del tramo, y añadir fichaje omitido. | RF-16, RF-17, RN-09 | `CorreccionServicioIT`: el fichaje original no cambia. Hecho el 30/11 (9 casos, más 4 de `CorreccionesControladorIT` para las pantallas). Completa T-11: `FichajesVigentes` ya aplica las correcciones, también a las reglas del bot. | P2 |
| ✅ T-33 | `CanalMensajeria` / `CanalTelegram`: aviso de corrección al empleado. | RF-18 | `CorreccionServicioIT` con el canal simulado y `CanalTelegramTest` (textos). El aviso sale solo si la corrección se ha guardado y un fallo al enviarlo no la deshace. Hecho el 30/11. | P2 |
| ✅ T-34 | `/historial` (30 días, jornadas corregidas marcadas). | RF-19 | `BotTelegramIT` (2 casos) e `InterpreteMensajesTest`. Hecho el 30/11, adelantado. Solo salen los días con fichajes, para que no sea una lista de guiones. | P2 |
| ✅ T-35 | `AvisosTramosTarea`: aviso de tramo pendiente, una sola vez. | RF-20 | `AvisosTramosTareaIT` (5 casos) y `CanalTelegramTest`. Hecho el 30/11, adelantado. Cada 5 minutos, solo con el bot encendido, y solo de tramos con la entrada en las últimas 48 horas (D-26). | P2 |
| ✅ T-36 | Registro de acciones del administrador y su pantalla. | RF-22 | `RegistroAccionesIT` (3 casos). Hecho el 30/11, adelantado. Se anota en la misma transacción que la acción; las correcciones ya llevan su autor y no se repiten aquí. | P2 |
| ✅ — | **Congelación del código 01/12:** a partir de aquí solo se corrigen errores. Hecha el 01/12. | — | `mvn verify` en verde: 81 pruebas unitarias y 128 de integración. | — |

## Bloque 5 · Pruebas finales y entrega (02/12 – 03/12)

| ID | Tarea | Cumple | Prueba | Prio. |
|---|---|---|---|---|
| ✅ T-37 | Tabla de casos de prueba de la memoria (una fila por RN y por historia). | RNF-09, CE-03 | `mvn verify` en verde. Hecho el 02/12: 26 casos (CP-01 a CP-26) en el apartado 5.2 de la memoria. | P1 |
| ✅ T-38 | Ensayo de la demo completa de CE-01 con el móvil y el PC, con capturas. | CE-01 | Capturas en la memoria. Ensayo hecho el 02/12, completo y sin fallos (`capturas/demo/`); contado en la Fase 6 de la memoria, con una figura. | P1 |
| ✅ T-39 | Comprobar que no hay secretos en el historial de git. | CE-06, RNF-05 | Búsqueda del token y las contraseñas en `git log -p`. Hecho el 03/12 en todas las ramas (96 commits): el `.env` nunca se ha subido, ningún token de bot y ninguna contraseña con valor. CE-06 cumplido. | P1 |

---

## Historial de cambios

| Fecha | Cambio |
|---|---|
| 03/12/2026 | T-39 hecha: sin secretos en el historial (CE-06). Todas las tareas terminadas. |
| 02/12/2026 | T-37 hecha: 26 casos de prueba, uno por RN y por HU. Todos los escenarios de aceptación tenían prueba automática salvo HU-04.7 (la sesión se cierra a los 30 minutos), que se probó a mano: tras 31 minutos sin actividad, el panel lleva al inicio de sesión. Aislamiento probado también a mano con `jorge` y `marta` (`capturas/aislamiento/`). `mvn verify` pasa con 82 pruebas unitarias y 128 de integración (210). |
| 01/12/2026 | Código congelado: desde hoy solo se corrigen errores. `mvn verify` pasa con 81 pruebas unitarias y 128 de integración, sin fallos ni pruebas omitidas, y no queda ningún TODO en `src/`. Siguen T-37 a T-39 (02/12 – 03/12). |
| 30/11/2026 | T-34 a T-36 adelantadas: bloque 4 terminado, código completo antes de la congelación del 01/12. `mvn verify` pasa con 81 pruebas unitarias y 128 de integración. |
| 30/11/2026 | T-29 y T-30 adelantadas (eran del 01/12): exportación CSV y prueba de aislamiento. Bloque 4 terminado salvo las P2 T-34 a T-36. `mvn verify` pasa con 80 pruebas unitarias y 118 de integración. |
| 30/11/2026 | T-31 a T-33 hechas: correcciones con motivo e historial y aviso al empleado. RN-10 se comprueba sobre cómo quedarían los fichajes y se rechaza la corrección que añade un problema (D-25 del plan). `mvn verify` pasa con 77 pruebas unitarias y 111 de integración. |
| 30/11/2026 | T-28 hecha: listado con filtros, totales, pendientes destacados y aviso de los pendientes fuera de las fechas (D-24). Un empleado de baja solo sale si tiene fichajes en esas fechas. |
| 30/11/2026 | T-23 a T-27 (eran del 29/11, que no se trabajó): inicio de sesión, bloqueo, plantilla, empleados y código de vinculación. Al darse de baja, se anula el código pendiente del empleado. |
| 26/11/2026 | T-22 en el PC con dos cuentas de Telegram: pasan las nueve pruebas de `pendiente.md`; el bloque 3 (bot) queda terminado. Corregido el doble punto del saludo cuando el nombre de la empresa acaba en punto, con una prueba nueva. MySQL 8.4 en podman, puerto 3307. `mvn verify` pasa con 136 pruebas. |
| 26/11/2026 | T-16 adelantada: bloque 3 terminado salvo la prueba con el móvil (T-22), que hace el alumno en su PC con el token. Para vincularse antes de T-27 hay un código de prueba en `pendiente.md`. `mvn verify` pasa con 62 pruebas unitarias y 73 de integración. |
| 26/11/2026 | T-14, T-15, T-17, T-20 y T-21 adelantadas. `BotTelegramTest` pasa a `BotTelegramIT` (con MySQL real) y `setMyCommands` al arrancar pasa a T-16. `mvn verify` pasa con 51 pruebas unitarias y 73 de integración. Del bot quedan T-16 (bucle) y T-22 (prueba con el móvil). |
| 26/11/2026 | T-18 y T-19 adelantadas (eran del 27/11). El 5.º fallo ya responde «Demasiados intentos» y bloquea; el 6.º no se comprueba. |
| 26/11/2026 | T-28 amplía su alcance con el aviso de tramos pendientes (HU-05.4, P-17). |
| 26/11/2026 | T-11 a T-13 implementadas: punto de control alcanzado. `mvn verify` pasa con 16 pruebas unitarias y 42 de integración sobre MySQL (ventana de D-23 cambiada a medio año). |
| 25/11/2026 | T-08 a T-10 implementadas. `mvn verify` pasa con 16 pruebas unitarias y 21 de integración sobre MySQL. |
| 24/11/2026 | Primer borrador, a partir del plan aprobado. Aprobado el mismo día. |
| 24/11/2026 | T-06 hecha: bloque 1 terminado. |
| 24/11/2026 | T-05 y T-07 hechas. Las entidades se relacionan por id (D-22 del plan). |
| 24/11/2026 | T-01 a T-04 hechas. Los permisos de escritura se conceden en una migración aparte (V2) porque MySQL no los admite sobre tablas que aún no existen. |
