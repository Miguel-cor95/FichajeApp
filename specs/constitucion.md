# Constitución de FichajeApp

Principios que no cambian de una especificación a otra. Si una especificación o un
plan los contradice, manda la constitución; para cambiarla hay que hacerlo de forma
explícita, subiendo la versión y anotando el motivo al final.

**Versión 1.2** · 22/11/2026 · ✅ Aprobada

---

## I. Especificación antes que código

No se instala, se crea ni se programa nada sin una especificación aprobada (sin
preguntas abiertas que la afecten), un plan aprobado y su lista de tareas.

> Origen: el 20/11/2026 se instaló MySQL y se crearon carpetas antes de cerrar el
> debate de arquitectura, y hubo que deshacerlo.

## II. El registro no se reescribe

Los fichajes no se modifican ni se borran. Una corrección se guarda como un registro
nuevo con su autor, su fecha, su motivo y el valor anterior y el nuevo. Nada se borra
en esta versión (los registros se conservan al menos cuatro años, art. 34.9 ET).

## III. Cada empresa es un compartimento estanco

Toda lectura y escritura se filtra por la empresa del usuario que la hace. Nunca se
confía en un identificador que llega del navegador sin comprobar a qué empresa
pertenece. La prueba de integración con dos empresas ficticias es obligatoria.

## IV. El tiempo se guarda en UTC

Los instantes se guardan en UTC. Solo se convierten a la zona horaria de la empresa
para mostrarlos o para interpretar una hora que escribe el administrador. Las
duraciones son siempre la diferencia entre dos instantes. No se guarda nunca una
hora local sin su zona.

## V. El núcleo no conoce el canal

Tres capas, en los paquetes ya decididos:

- `dominio`: entidades y reglas de negocio. No depende de Spring, de la base de datos
  ni de Telegram.
- `aplicacion`: casos de uso (fichar, consultar, corregir, vincular…).
- `infraestructura`: base de datos, Telegram y panel web.

Telegram es un adaptador. Añadir Slack, Teams o WhatsApp debe consistir en escribir
otro adaptador, sin tocar las reglas de negocio.

## VI. Toda regla de negocio tiene su prueba

Cada regla (RN-xx) de la especificación tiene al menos una prueba automática
(JUnit 5), escrita antes o a la vez que el código que la implementa. Las pruebas de
integración usan MySQL real, no una base de datos en memoria.

## VII. Simplicidad

Un único proyecto Spring Boot (monolito), con el panel renderizado en el servidor.
Sin SPA, sin microservicios y sin dependencias «por si acaso». Entre dos opciones
válidas se elige la que se pueda explicar mejor en la memoria y en la defensa.

## VIII. Stack fijado

| Pieza | Elección |
|---|---|
| Lenguaje | Java 21 (OpenJDK) |
| Construcción | Maven 3.9 |
| Framework | Spring Boot 4.1.3 |
| Persistencia | Spring Data JPA + Flyway |
| Base de datos | MySQL 8 |
| Panel | Spring Security + Thymeleaf |
| Canal | Telegram Bot API con long polling |
| Pruebas | JUnit 5 + Spring Boot Test |

Con Telegram se habla mediante llamadas directas a su API HTTP, con el `RestClient`
de Spring (decisión D-01 del plan 001, 22/11/2026). No se usa la librería TelegramBots.
Cualquier cambio del stack se anota en `notas.md` con su motivo.

## IX. Secretos fuera del repositorio

El token del bot y las contraseñas van en un `.env` incluido en `.gitignore`. En el
entorno en la nube solo se ejecutan pruebas, con el bot desactivado.

## X. Prudencia legal

Ni el código ni la memoria afirman que la aplicación «cumple la ley»: el software
solo no puede garantizarlo. Se describe lo que hace, por ejemplo: «el historial
permite reconstruir cada fichaje y sus correcciones».

## XI. Idioma

La aplicación, los mensajes del bot, la documentación y los commits, en español. Los
nombres del dominio en el código también en español (`Fichaje`, `Empleado`…), sin
tildes ni eñes en los identificadores.

## XII. Documentación viva

Cada decisión se anota en `notas.md`. Si algo cambia durante el desarrollo, primero
se actualiza la especificación o el plan, y después el código. La memoria se
alimenta de estos documentos.

## XIII. Programación segura

Reglas que cumple todo el código, sea cual sea la especificación:

- En las plantillas Thymeleaf se usa siempre el texto escapado (`th:text`), nunca
  `th:utext`.
- Las consultas usan parámetros de JPA; nunca se construye SQL concatenando texto.
- La empresa se toma siempre de la sesión del administrador, nunca de un parámetro
  que llega del navegador.
- Nunca se registran en los logs las URLs de Telegram, porque llevan el token dentro.
- La aplicación se conecta a MySQL con un usuario propio con los permisos justos,
  nunca con root.

---

## Historial de cambios

| Versión | Fecha | Cambio |
|---|---|---|
| 1.0 | 21/11/2026 | Primera versión, a partir de las decisiones del 20/11/2026. Aprobada el mismo día. |
| 1.1 | 21/11/2026 | Se añade el art. XIII (programación segura) tras la revisión de seguridad. |
| 1.2 | 22/11/2026 | Art. VIII: se cierra la decisión pendiente sobre Telegram (API HTTP directa). |
