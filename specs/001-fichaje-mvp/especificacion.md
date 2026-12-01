# Especificación 001 · FichajeApp, versión mínima (MVP)

- **Estado:** ✅ aprobada el 21/11/2026. Siguiente paso: `plan.md` (22/11/2026).
- **Fecha:** 21/11/2026
- **Fuentes:** `notas.md`, `planificacion.md`, borrador de la memoria y decisiones del 20/11/2026.
- **Cambios:** 21/11/2026, revisión de seguridad: RF-21, RF-22, RN-16, RN-17, cambios en RN-13, RNF-04 y RNF-06, y apartado 10.1. 22/11/2026, tras diseñar el plan: excepción en RN-08, HU-02.4 y P-14. 24/11/2026, al diseñar el bot: P-15 y P-16. 26/11/2026, al implementar el fichaje: HU-05.4, RF-13 y P-17. 01/12/2026, al probar CE-05 en Excel: duración del CSV en h:mm:ss (P-10).

> Este documento dice **qué** hace la aplicación y **por qué**. El **cómo** (clases,
> tablas, librerías) irá en `plan.md`. Las decisiones que se tomaron al pulirla están
> en el apartado 11.

---

## 1. Problema

Desde mayo de 2019, el art. 34.9 del Estatuto de los Trabajadores obliga a registrar
cada día la hora de inicio y de fin de la jornada de cada trabajador, conservar los
registros cuatro años y ponerlos a disposición de los trabajadores, sus representantes
y la Inspección de Trabajo. El art. 14 de la Ley 10/2021 extiende la obligación al
teletrabajo.

Muchas pequeñas empresas lo hacen con papel u hojas de cálculo: se olvida, se puede
modificar sin dejar rastro y cuesta consultarlo. En teletrabajo, el inicio de la
jornada suele quedarse en un «buenos días, empiezo» por Teams o WhatsApp, que no
queda como registro.

**FichajeApp** convierte ese gesto en un registro: el empleado ficha con un mensaje
desde Telegram y cada empresa consulta, corrige y exporta los registros de su
plantilla desde un panel web. Varias empresas comparten la instalación sin ver los
datos de las demás.

## 2. Actores

| Actor | Cómo usa la aplicación | A qué datos accede |
|---|---|---|
| Empleado | Bot de Telegram, solo en chat privado. No tiene acceso al panel. | Sus propios fichajes. |
| Administrador de empresa | Panel web con usuario y contraseña. | Todo lo de su empresa y nada de otras. |
| Sistema | Tareas automáticas (avisos de tramos olvidados). | — |
| Representantes e Inspección | No usan la aplicación: reciben la exportación CSV del administrador. | Lo que se les exporte. |

## 3. Glosario

| Término | Significado |
|---|---|
| Fichaje | Evento de **entrada** o de **salida** de un empleado en un instante concreto. |
| Tramo | Periodo entre una entrada y su salida. Un día puede tener varios (jornada partida, pausas). |
| Tramo abierto | Entrada que todavía no tiene salida. |
| Tramo pendiente de salida | Tramo abierto que supera el umbral de RN-04: se da por olvidado. |
| Jornada | Conjunto de tramos de un empleado cuya entrada cae en una misma fecha, en hora local. |
| Hora local | Hora en la zona horaria de la empresa (Europe/Madrid por defecto). |
| Vinculación | Asociación entre una cuenta de Telegram y un empleado. |
| Código de vinculación | Código de un solo uso que genera el administrador para que el empleado se vincule. |
| Corrección | Cambio que hace un administrador (añadir un fichaje, cambiar su hora o anularlo) con un motivo. Nunca borra el original. |

---

## 4. Historias de usuario

**Prioridades.** **P1** es el MVP mínimo, lo que se defiende pase lo que pase. **P2**
completa el MVP; si el 26/11/2026 no se ha alcanzado el punto de control de
`planificacion.md`, las historias P2 pasan a «Trabajos futuros». Cada historia se
puede probar por separado.

### HU-01 · Vincular mi cuenta de Telegram — Empleado · P1

Quiero vincular mi Telegram con mi ficha de empleado mediante un código que me da el
administrador, para poder fichar desde el móvil sin instalar nada.

*Prueba independiente:* con un empleado dado de alta y un código generado, la
vinculación se completa desde un chat privado y el bot saluda al empleado por su nombre.

1. **Dado** un código válido, **cuando** el empleado lo envía al bot por chat privado
   (escribiéndolo o desde el enlace directo), **entonces** queda vinculado, el
   código deja de valer, y el bot muestra los botones de fichar y un aviso breve de
   privacidad.
2. **Dado** un código caducado, ya usado o inexistente, **cuando** lo envía, **entonces**
   el bot responde que no es válido y que pida otro al administrador.
3. **Dado** un grupo de Telegram, **cuando** alguien escribe al bot, **entonces** no
   vincula ni ficha y responde que solo funciona en chat privado.
4. **Dada** una cuenta de Telegram ya vinculada, **cuando** envía otro código, **entonces**
   se rechaza: una cuenta corresponde a un solo empleado (RN-13).
5. **Dados** 5 intentos fallidos desde la misma cuenta en 15 minutos, **entonces** el
   bot deja de aceptar códigos de esa cuenta durante 15 minutos.
6. **Dado** un usuario sin vincular, **cuando** escribe cualquier otra cosa, **entonces**
   el bot le explica cómo vincularse.

### HU-02 · Fichar entrada y salida — Empleado · P1

Quiero fichar la entrada y la salida con un solo toque, para que mi jornada quede
registrada sin esfuerzo.

*Prueba independiente:* un empleado vinculado ficha entrada y salida, y el tramo
aparece con su duración.

1. **Dado** que no tengo tramo abierto, **cuando** pulso «Entrada», **entonces** se registra
   con la hora de envío (RN-07) y el bot confirma: «Entrada registrada a las 08:02».
2. **Dado** un tramo abierto, **cuando** pulso «Salida», **entonces** se registra y el bot
   confirma la hora, la duración del tramo y el total del día.
3. **Dado** un tramo abierto, **cuando** pulso «Entrada», **entonces** se rechaza (RN-01) y el
   bot recuerda a qué hora fiché la entrada.
4. **Dado** que no tengo tramo abierto, **cuando** pulso «Salida», **entonces** se rechaza
   (RN-02) y el bot me indica la hora de mi última salida, si la hay. Así, si repito una
   salida que ya quedó registrada sin confirmación (RN-08), sé que está hecha.
5. **Dado** que Telegram entrega dos veces el mismo mensaje, **entonces** se registra un
   solo fichaje y se responde una sola vez (RN-03).
6. **Dado** que la aplicación estaba parada, **cuando** pulso «Entrada» a las 08:00 y,
   sin respuesta, otra vez a las 08:05, **entonces** al arrancar registra la entrada de
   las 08:00, confirma con esa hora y rechaza la segunda como doble entrada.
7. **Dado** que tengo un tramo pendiente de salida de otro día, **cuando** pulso
   «Entrada», **entonces** se registra y el bot me recuerda que aquel tramo sigue sin
   salida y que debo pedir la corrección a mi responsable (RN-04).
8. **Dado** que estoy dado de baja o desvinculado, **cuando** intento fichar, **entonces**
   no se registra nada y el bot me lo indica (RN-14).

Además de los botones, se aceptan los comandos `/entrada` y `/salida` y las palabras
«entrada» y «salida» escritas tal cual.

### HU-03 · Consultar mis horas — Empleado · P1

Quiero ver cuánto llevo trabajado hoy y esta semana, para controlar mi jornada sin
pedírselo a nadie.

*Prueba independiente:* con fichajes de varios días, `/hoy` y `/semana` muestran los
totales esperados.

1. **Cuando** envío `/hoy`, **entonces** veo los tramos de hoy (entrada, salida, duración) y
   el total. Si hay un tramo abierto, aparece «en curso desde las 08:02» y el total lo
   incluye hasta el momento de la consulta, marcado como provisional.
2. **Cuando** envío `/semana`, **entonces** veo el total de cada día de lunes a domingo de
   la semana actual y el total semanal.
3. **Dado** un tramo pendiente de salida, **entonces** aparece como «pendiente de salida» y
   no suma horas.

### HU-04 · Gestionar los empleados de mi empresa — Administrador · P1

Quiero dar de alta a los empleados y entregarles su código, para que puedan empezar a
fichar.

*Prueba independiente:* el administrador inicia sesión, da de alta un empleado, genera
su código y el empleado se vincula con él (HU-01).

1. **Dados** un usuario y una contraseña correctos, **entonces** entro al panel y solo veo
   mi empresa. Si son incorrectos, el mensaje de error no dice cuál de los dos falla.
   Tras 5 intentos fallidos seguidos, la cuenta queda bloqueada 15 minutos (RN-16).
2. **Cuando** doy de alta un empleado con nombre y apellidos, **entonces** aparece en
   la lista como «sin vincular».
3. **Cuando** genero un código, **entonces** veo el código, su caducidad y el enlace
   directo al bot. Si genero otro, el anterior deja de valer.
4. **Cuando** desvinculo a un empleado (por ejemplo, porque cambia de móvil), **entonces**
   su cuenta de Telegram ya no puede fichar, puedo generarle un código nuevo y sus
   fichajes anteriores se conservan.
5. **Cuando** doy de baja a un empleado, **entonces** ya no puede fichar y sus datos se
   conservan. No existe la opción de borrar.
6. **Cuando** cierro la sesión, **entonces** hay que volver a iniciarla para entrar.
7. **Dados** 30 minutos sin actividad en el panel, **entonces** la sesión se cierra sola.
8. **Cuando** un empleado se vincula, **entonces** veo en su ficha el nombre de la cuenta
   de Telegram y la fecha y hora de la vinculación, y puedo desvincularla si no la
   reconozco (RF-21).
9. *(P2)* **Cuando** doy de alta, edito o doy de baja a un empleado, genero un código,
   desvinculo una cuenta o exporto datos, **entonces** queda anotado quién lo hizo y
   cuándo (RF-22).

### HU-05 · Consultar los fichajes de mi empresa — Administrador · P1

Quiero ver los fichajes de mi plantilla filtrando por empleado y por fechas, para
revisar las jornadas y detectar olvidos.

*Prueba independiente:* con fichajes de dos empleados, el filtro muestra solo los del
empleado y las fechas elegidas, con sus totales.

1. **Cuando** abro el listado, **entonces** veo la semana actual de todos los empleados,
   agrupada por jornada, con horas locales y el total por empleado.
2. **Cuando** filtro por empleado y por rango de fechas, **entonces** solo veo esos tramos.
3. **Dado** un tramo pendiente de salida, **entonces** aparece destacado.
4. **Dado** que hay tramos pendientes de salida fuera de las fechas que estoy viendo,
   **entonces** arriba del listado aparece un aviso con cuántos son y, de cada uno, el
   empleado y el día y la hora de la entrada, con un enlace que filtra ese día. Sale
   siempre, sea cual sea su antigüedad, hasta que se corrijan (P-17).

### HU-06 · Exportar los registros — Administrador · P1

Quiero descargar los registros de un periodo en CSV, para entregarlos a un trabajador,
a sus representantes o a la Inspección de Trabajo.

*Por qué es P1:* es la vía por la que los registros llegan a quien la ley dice que
debe poder consultarlos.

*Prueba independiente:* la exportación de un rango abre en Excel y en LibreOffice con
las tildes y las columnas correctas, y sus totales coinciden con el listado.

1. **Cuando** elijo un rango de fechas (obligatorio) y, si quiero, un empleado,
   **entonces** descargo un CSV con una fila por tramo.
2. **Dado** un tramo corregido, **entonces** la fila lo indica. **Dado** un tramo pendiente
   de salida, **entonces** aparece con la salida vacía y ese estado.

### HU-07 · Corregir un fichaje — Administrador · P2

Quiero corregir los fichajes erróneos u olvidados dejando constancia del motivo, para
que el registro refleje la realidad sin perder el original.

*Prueba independiente:* se corrige un tramo pendiente de salida y el historial
muestra el estado anterior, el nuevo, el autor y el motivo.

1. **Dado** un tramo pendiente de salida, **cuando** le añado una salida a las 17:30 con un
   motivo, **entonces** el tramo queda cerrado y marcado como corregido, y en el
   historial se ve el tramo original sin salida.
2. **Dado** un fichaje con la hora equivocada, **cuando** cambio la hora con un motivo,
   **entonces** el historial muestra la hora anterior y la nueva, quién lo cambió y cuándo.
3. **Dada** una entrada pulsada por error, **cuando** la anulo con un motivo, **entonces**
   deja de contar y en el historial aparece como anulada.
4. **Dada** una corrección sin motivo, **entonces** no se guarda.
5. **Dada** una corrección que dejaría datos incoherentes (RN-10), **entonces** se rechaza
   explicando por qué.

### HU-08 · Enterarme de las correcciones y ver mi historial — Empleado · P2

Quiero saber cuándo se corrige uno de mis fichajes y poder consultar mi historial,
porque no tengo acceso al panel.

*Por qué:* el empleado tiene derecho a acceder a sus registros (art. 34.9 ET) y, en el
MVP, el bot es su única vía.

1. **Cuando** un administrador guarda una corrección sobre uno de mis fichajes,
   **entonces** el bot me avisa con el valor anterior, el nuevo y el motivo.
2. **Cuando** envío `/historial`, **entonces** veo mis jornadas de los últimos 30 días
  , con los tramos corregidos marcados.

### HU-09 · Tramos olvidados — Sistema · P1 (estado) y P2 (aviso)

Quiero que un olvido de la salida no bloquee al empleado ni invente horas, para que el
registro siga siendo fiable.

1. *(P1)* **Dado** un tramo abierto desde hace más de 16 horas, **entonces** pasa a
   «pendiente de salida»: deja de bloquear una entrada nueva y no se cierra solo.
2. *(P1)* **Dado** un tramo pendiente de salida, **cuando** el empleado pulsa «Salida»,
   **entonces** se rechaza y el bot explica que su responsable debe corregir ese tramo.
3. *(P2)* **Cuando** un tramo pasa a pendiente de salida, **entonces** el bot avisa al
   empleado.

---

## 5. Requisitos funcionales

| ID | Requisito | Historia | Prioridad |
|---|---|---|---|
| RF-01 | Vincular una cuenta de Telegram a un empleado con un código de un solo uso y con caducidad. | HU-01 | P1 |
| RF-02 | Atender solo chats privados; en grupos, no vincular ni fichar. | HU-01 | P1 |
| RF-03 | Explicar cómo vincularse a quien escribe sin estar vinculado, y ofrecer `/ayuda`. | HU-01 | P1 |
| RF-04 | Fichar la entrada. | HU-02 | P1 |
| RF-05 | Fichar la salida. | HU-02 | P1 |
| RF-06 | Responder a cada intento de fichaje con una confirmación (con la hora local registrada) o con el motivo del rechazo. | HU-02 | P1 |
| RF-07 | Consultar las horas de hoy (`/hoy`). | HU-03 | P1 |
| RF-08 | Consultar las horas de la semana (`/semana`). | HU-03 | P1 |
| RF-09 | Inicio y cierre de sesión del administrador. | HU-04 | P1 |
| RF-10 | Alta, edición y baja de empleados (sin borrado). | HU-04 | P1 |
| RF-11 | Generar el código de vinculación (anulando el anterior) y desvincular. | HU-04 | P1 |
| RF-12 | Listar los tramos por empleado y por rango de fechas, con totales. | HU-05 | P1 |
| RF-13 | Destacar los tramos pendientes de salida en el panel, también los que quedan fuera de las fechas del listado. | HU-05, HU-09 | P1 |
| RF-14 | Exportar a CSV por rango de fechas y, opcionalmente, por empleado. | HU-06 | P1 |
| RF-15 | Cargar unos datos iniciales de demostración: dos empresas ficticias, con un administrador y varios empleados cada una. No hay alta de empresas desde la aplicación. | — | P1 |
| RF-16 | Corregir fichajes: añadir uno omitido, cambiar su hora o anularlo, siempre con motivo. | HU-07 | P2 |
| RF-17 | Mostrar el historial de correcciones de cada tramo. | HU-07 | P2 |
| RF-18 | Avisar al empleado por el bot cuando se corrige uno de sus fichajes. | HU-08 | P2 |
| RF-19 | Consultar el historial de los últimos 30 días (`/historial`). | HU-08 | P2 |
| RF-20 | Avisar al empleado cuando uno de sus tramos pasa a pendiente de salida. | HU-09 | P2 |
| RF-21 | Mostrar en la ficha del empleado la cuenta de Telegram vinculada (su nombre visible) y la fecha y hora de la vinculación. | HU-04 | P1 |
| RF-22 | Registrar las acciones del administrador (altas, ediciones, bajas, códigos generados, desvinculaciones y exportaciones) con su autor y su fecha. | HU-04 | P2 |

## 6. Reglas de negocio

Cada regla tendrá al menos una prueba automática (constitución, art. VI). RN-01,
RN-03, RN-04, RN-05 y RN-06 son los cinco casos identificados al plantear el proyecto;
el resto han salido al especificar. En la memoria están en el apartado 4.5.

| ID | Regla | Comportamiento esperado |
|---|---|---|
| RN-01 | **Doble entrada** | Con un tramo abierto (no pendiente), una entrada nueva se rechaza y no se registra nada. |
| RN-02 | **Salida sin entrada** | Sin un tramo abierto, una salida se rechaza y no se registra nada. |
| RN-03 | **Mensaje duplicado** | Cada mensaje de Telegram se procesa como mucho una vez. Si llega repetido, no genera otro fichaje ni otra respuesta. |
| RN-04 | **Tramo olvidado** | Un tramo abierto desde hace más de 16 horas se considera pendiente de salida. No bloquea una entrada nueva, no admite la salida por el bot y nunca se cierra automáticamente: solo una corrección lo cierra. |
| RN-05 | **Medianoche** | Un tramo pertenece a la jornada de la fecha local de su entrada y cuenta entero en ese día. Ej.: lunes 22:00 → martes 06:00 son 8 h del lunes. |
| RN-06 | **Cambio de hora** | La duración es el tiempo real transcurrido. Ej.: 28/03/2026 22:00 → 29/03/2026 06:00 = **7 h**; 24/10/2026 22:00 → 25/10/2026 06:00 = **9 h**. Al corregir, una hora que no existe (29/03/2026 de 02:00 a 02:59) se rechaza, y una que existe dos veces (25/10/2026 de 02:00 a 02:59) se toma como la primera, en horario de verano, y se indica. |
| RN-07 | **Hora del fichaje** | Se registra la hora en que Telegram recibió el mensaje, no la hora en que la aplicación lo procesa. Así, si la aplicación estaba parada, los fichajes se registran con su hora real al ponerse al día, y el empleado no puede alterar la hora. |
| RN-08 | **Solo cuenta lo confirmado** | Un fichaje solo está hecho cuando el bot lo confirma. Telegram guarda los mensajes pendientes 24 horas: si la aplicación está parada más tiempo, esos mensajes se pierden y el empleado no recibe confirmación. *Excepción:* si la aplicación se detiene justo después de guardar un fichaje y antes de responder, el fichaje queda registrado sin confirmación. Si el empleado vuelve a pulsar, el bot le indica que ya estaba hecho (HU-02.3 y HU-02.4), y también puede comprobarlo con `/hoy`. |
| RN-09 | **Inmutabilidad** | Los fichajes no se modifican ni se borran. Las correcciones se guardan aparte con autor, fecha, motivo, valor anterior y valor nuevo. El listado muestra el estado vigente y el historial, todo. |
| RN-10 | **Coherencia de las correcciones** | Después de una corrección: cada salida es posterior a su entrada, no hay tramos solapados del mismo empleado, no hay nada en el futuro y hay como mucho un tramo abierto. El motivo es obligatorio. |
| RN-11 | **Aislamiento entre empresas** | Un administrador solo ve y modifica datos de su empresa. Pedir un recurso de otra empresa (por ejemplo, cambiando el identificador en la URL) responde igual que si no existiera. |
| RN-12 | **Código de vinculación** | 8 caracteres, un solo uso, caduca a las 24 horas. Generar uno nuevo anula el anterior. Máximo 5 intentos fallidos por cuenta de Telegram cada 15 minutos. |
| RN-13 | **Una cuenta, un empleado** | Una cuenta de Telegram se vincula a un solo empleado en toda la instalación. La cuenta se identifica por su identificador numérico de usuario, nunca por su alias, que el usuario puede cambiar. |
| RN-14 | **Baja y desvinculación** | Un empleado dado de baja o desvinculado no puede fichar. Sus registros se conservan. |
| RN-15 | **Conservación** | En esta versión no se borra ningún registro. La purga pasados los cuatro años queda como trabajo futuro. |
| RN-16 | **Bloqueo del inicio de sesión** | 5 intentos fallidos seguidos sobre una misma cuenta de administrador la bloquean 15 minutos. El mensaje de error sigue siendo genérico. |
| RN-17 | **Fórmulas en el CSV** *(P2)* | Un valor que empiece por `=`, `+`, `-` o `@` se exporta precedido de un apóstrofo, para que la hoja de cálculo no lo ejecute como fórmula. |

## 7. Requisitos no funcionales

| ID | Requisito |
|---|---|
| RNF-01 | **Aislamiento:** se verifica con una prueba de integración con dos empresas ficticias que cubre todas las pantallas del panel, incluido el acceso con identificadores de la otra empresa. |
| RNF-02 | **Horas correctas:** las horas se muestran siempre en hora local y las duraciones son correctas a medianoche y en los cambios de hora (RN-05, RN-06). |
| RNF-03 | **Trazabilidad:** a partir del historial se puede reconstruir cada fichaje y todas sus correcciones. |
| RNF-04 | **Seguridad del panel:** contraseñas guardadas con un hash, nunca en claro; formularios protegidos frente a CSRF; cierre de sesión, y cierre automático tras 30 minutos de inactividad. |
| RNF-05 | **Secretos:** el token del bot y las credenciales de la base de datos no están en el repositorio. |
| RNF-06 | **Privacidad (RGPD):** del empleado solo se guardan los datos necesarios: nombre, apellidos, el identificador de su cuenta de Telegram, el nombre visible de esa cuenta al vincularse (para que el administrador la reconozca) y, si la empresa lo usa, un identificador interno. Ni teléfono ni ubicación. Al vincularse recibe un aviso breve de privacidad. |
| RNF-07 | **Usabilidad del bot:** fichar es un toque desde los botones; la respuesta llega en menos de 3 segundos en condiciones normales; textos en español y horas en formato 24 h. |
| RNF-08 | **Demostración local:** el bot funciona sin publicar ninguna URL en Internet y el panel se sirve desde el propio PC. |
| RNF-09 | **Calidad:** cada RN tiene al menos una prueba automática y el esquema de la base de datos está versionado. |
| RNF-10 | **Extensibilidad:** añadir otro canal de mensajería no obliga a cambiar las reglas de negocio. |
| RNF-11 | **CSV:** se abre correctamente en Excel y en LibreOffice con configuración española (tildes y separador). |

## 8. Entidades clave

Sin detalle técnico; las tablas y columnas van en el plan.

- **Empresa:** nombre y zona horaria.
- **Administrador:** pertenece a una empresa; usuario, contraseña e intentos fallidos de inicio de sesión.
- **Empleado:** pertenece a una empresa; nombre, apellidos, identificador interno opcional y estado (activo o de baja).
- **Vinculación:** une un empleado con una cuenta de Telegram; nombre visible de la cuenta y fechas de alta y de fin.
- **Código de vinculación:** para un empleado; caducidad y si ya se usó.
- **Fichaje:** de un empleado; tipo (entrada o salida), instante y origen (bot o corrección).
- **Registro de acciones** *(P2)*: acción, administrador, fecha y elemento afectado.
- **Corrección:** sobre un fichaje (o añadiendo uno); tipo, valor anterior, valor nuevo, motivo, autor y fecha.

## 9. Criterios de éxito

| ID | Criterio |
|---|---|
| CE-01 | La demostración completa funciona sin tocar la base de datos a mano: vincular → fichar entrada → `/hoy` → fichar salida → exportar; y, si entra P2, corregir → aviso al empleado → `/historial`. |
| CE-02 | Fichar la entrada cuesta un toque desde el chat abierto y la confirmación llega en menos de 3 segundos. |
| CE-03 | Todas las RN tienen pruebas automáticas y todas pasan, incluida la prueba de aislamiento. |
| CE-04 | Los ejemplos de medianoche y de cambio de hora de RN-05 y RN-06 dan exactamente las horas indicadas. |
| CE-05 | El CSV abre en Excel y en LibreOffice y sus totales coinciden con los del panel. |
| CE-06 | Ningún secreto aparece en el historial de git. |

## 10. Fuera de alcance en esta versión

- Otros canales: Slack, Microsoft Teams y WhatsApp (línea futura, apartado 12.2 de la memoria).
- Entender lenguaje natural («buenos días, empiezo»): solo botones, comandos y las palabras exactas.
- Acceso del empleado al panel web.
- Que el empleado deshaga o corrija sus propios fichajes, o que solicite una corrección desde el bot.
- Alta de empresas y administradores desde la aplicación, y recuperación de contraseña.
- Horarios, cuadrantes, horas extra, vacaciones, ausencias y nóminas.
- Recordatorios a una hora fija (exigen conocer el horario de cada empleado).
- Geolocalización y aplicación móvil propia.
- Purga automática de registros a los cuatro años.
- Reenviar la confirmación que no llegó a enviarse cuando la aplicación se detiene entre guardar un fichaje y responder (excepción de RN-08).
- Publicación en Internet: la demostración es local.
- Otros idiomas.

### 10.1. Limitaciones de seguridad aceptadas

- **Sin HTTPS en la demostración:** el panel se sirve en local. Publicarlo exigiría HTTPS.
- **Telegram es un tercero:** los chats con bots no tienen cifrado de extremo a extremo,
  así que Telegram ve los mensajes. Por eso el bot solo intercambia horas y totales.
- **Fichar por otro:** un compañero podría fichar desde el móvil de otro. Evitarlo
  exigiría geolocalización o biometría, que quedan fuera de alcance.

---

## 11. Decisiones tomadas al pulir la especificación

Preguntas que quedaron abiertas en el primer borrador. Todas se cerraron el
21/11/2026 aceptando la propuesta. Si alguna se reabre, vuelve a ❓ y se marca en el
texto afectado.

| ID | Pregunta | Decisión | Afecta a | Estado |
|---|---|---|---|---|
| P-01 | ¿Qué pasa si el empleado olvida fichar la salida? | Un tramo abierto más de **16 h** pasa a «pendiente de salida»: no bloquea la siguiente entrada, no se cierra solo y no se inventa la hora. 16 h deja margen para turnos de 12 h y atrapa cualquier olvido de un día para otro. | RN-04, HU-09 | ✅ |
| P-02 | ¿La hora del fichaje es la de envío o la de procesamiento? | La de **envío** (la que pone Telegram). Consecuencia para el plan: hay que usar los botones fijos bajo el teclado, porque al pulsar los botones dentro de un mensaje Telegram no informa de la hora. | RN-07, HU-02, plan | ✅ |
| P-03 | ¿Se admiten varios tramos en un día (jornada partida, pausas)? | **Sí**, sin un concepto de «pausa» aparte: cada par entrada-salida es un tramo y la jornada suma todos. | Glosario, HU-02 | ✅ |
| P-04 | Un tramo que cruza la medianoche, ¿a qué día cuenta? | **Entero al día de la entrada**, que es lo que se espera en un turno de noche. | RN-05, HU-03 | ✅ |
| P-05 | ¿Zona horaria fija o por empresa? | **Por empresa**, con Europe/Madrid por defecto. Cuesta poco y cubre a las empresas de Canarias (una hora menos). | RN-06, entidad Empresa | ✅ |
| P-06 | ¿Qué correcciones puede hacer el administrador? | Tres: **añadir** un fichaje omitido, **cambiar la hora** de uno y **anularlo**. | HU-07, RN-09, RN-10 | ✅ |
| P-07 | ¿Quién crea las empresas y los administradores? | Nadie desde la aplicación: se cargan como **datos iniciales** (dos empresas ficticias, que además sirven para la prueba de aislamiento). El modelo admite varios administradores por empresa. | RF-15 | ✅ |
| P-08 | ¿Cómo es el código de vinculación? | **8 caracteres** sin los que se confunden entre sí (0 y O, 1 e I), válido **24 h**. El panel muestra también un **enlace directo** al bot que lleva el código incluido, para que el empleado solo tenga que pulsar «Iniciar». | RN-12, HU-01, HU-04 | ✅ |
| P-09 | ¿Cuánto alcanza `/historial`? | Los **últimos 30 días**. Para periodos más largos, el empleado pide la exportación al administrador. | HU-08 | ✅ |
| P-10 | ¿Qué columnas lleva el CSV? | Una fila por tramo: empleado, fecha, entrada, salida, duración, estado (cerrado, pendiente de salida) y corregido (sí/no). La duración va en h:mm:ss (cambio del 01/12/2026): si se trunca cada tramo a minutos, la suma en la hoja de cálculo sale hasta un minuto por tramo por debajo del total del panel, que suma los segundos (CE-05). | HU-06 | ✅ |
| P-11 | ¿Qué datos se piden del empleado? | Nombre y apellidos. Opcionalmente, un identificador interno de la empresa. Sin DNI ni teléfono (minimización de datos). | HU-04, RNF-06 | ✅ |
| P-12 | ¿Se recuerda al empleado que fiche la salida? | Solo el aviso cuando el tramo pasa a pendiente de salida (P2). Los recordatorios a hora fija quedan fuera. | HU-09, RF-20 | ✅ |
| P-13 | ¿Se puede fichar escribiendo? | Sí, con `/entrada` y `/salida` y con las palabras «entrada» y «salida» escritas tal cual, sin distinguir mayúsculas. Nada de lenguaje natural. | HU-02 | ✅ |
| P-14 | Al diseñar el plan (22/11/2026): ¿qué pasa si la aplicación se detiene entre guardar un fichaje y responder? | Se **acepta como excepción** de RN-08: el fichaje queda registrado sin confirmación. Si el empleado repite el gesto, el rechazo le dice que ya estaba hecho (HU-02.3, HU-02.4). Se descartó guardar la respuesta para reenviarla: más código en los días del bot para un caso rarísimo. Queda como trabajo futuro. | RN-08, HU-02, plan 2.5 | ✅ |
| P-15 | Al diseñar el bot (24/11/2026): ¿cómo se consultan las horas con un toque? | El teclado lleva también los botones **Hoy** y **Semana**, y por eso se aceptan las palabras «hoy» y «semana» escritas tal cual, además de `/hoy` y `/semana`. Sigue sin haber lenguaje natural. | HU-03, P-13, plan D-15 | ✅ |
| P-16 | Al diseñar el bot (24/11/2026): ¿un empleado de baja puede consultar sus horas? | **Sí**, si su cuenta sigue vinculada: no puede fichar (RN-14), pero puede usar `/hoy`, `/semana` y `/historial`. Tiene derecho a acceder a sus registros (art. 34.9 ET) y el bot es su única vía. | RN-14, HU-03, HU-08, plan 7.3 | ✅ |
| P-17 | Al implementar el fichaje (26/11/2026): el listado abre en la semana actual, así que un tramo olvidado hace meses solo se ve si se buscan esas fechas. ¿Cómo se entera el administrador? | Un **aviso fijo** arriba del listado con todos los tramos pendientes de salida de su empresa que no salen en pantalla, sin límite de antigüedad. Un tramo sin salida es un día con el registro de jornada incompleto (art. 34.9 ET) y el administrador es quien puede corregirlo. El bot, en cambio, solo lo recuerda al empleado durante medio año (plan D-23). Decidido por el alumno. | HU-05, RF-13, plan D-24 | ✅ |
