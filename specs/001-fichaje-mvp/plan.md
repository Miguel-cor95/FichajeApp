# Plan técnico 001 · FichajeApp, versión mínima (MVP)

- **Estado:** ✅ apartados 1 a 6 aprobados el 22/11/2026. 📝 Faltan los apartados 7 y 8.
- **Especificación:** [`especificacion.md`](especificacion.md) (aprobada el 21/11/2026).
- **Siguiente:** apartados 7 y 8 (flujo del bot y pantallas del panel) el 23/11, y después `tareas.md`.

> La especificación dice **qué** hace la aplicación. Este plan dice **cómo**: paquetes,
> tablas, librerías y dónde se cumple cada regla. Si algo de aquí contradice la
> especificación o la constitución, mandan ellas.

---

## 1. Decisiones técnicas

| ID | Decisión | Motivo | Cumple |
|---|---|---|---|
| D-01 | **Llamadas directas a la API HTTP de Telegram** con el `RestClient` de Spring y el Jackson que ya trae Spring Boot. Se usan tres métodos: `getUpdates` (long polling), `sendMessage` y `setMyCommands`. Decidido el 22/11 (ver 2.5). | **La aplicación decide cuándo confirma cada mensaje a Telegram: solo después de guardarlo.** Así un mensaje no se pierde si la aplicación se cae (HU-02.6, RN-07). Además, no añade dependencias, controla qué se escribe en los logs y se explica mejor en la defensa. Se descartó la librería TelegramBots 10.3.0 porque confirma los mensajes antes de procesarlos y añade OkHttp, Kotlin y una segunda versión de Jackson. | Const. VII, VIII, XIII · RN-03, RN-07, RNF-08 |
| D-02 | **Botones fijos bajo el teclado** (*reply keyboard*), no botones dentro del mensaje. | Al pulsarlos se envía un mensaje normal, que trae la hora de envío (`message.date`). Los botones dentro del mensaje no la traen. | RN-07, P-02 |
| D-03 | **El bot se arranca solo si `fichajeapp.telegram.habilitado=true`.** | En el entorno en la nube y en las pruebas el bot está apagado y no hace falta el token. | Const. IX |
| D-04 | **Instantes en columnas `DATETIME(6)` en UTC**, mapeados a `java.time.Instant` con `hibernate.jdbc.time_zone=UTC`. | `TIMESTAMP` convierte según la zona de la sesión y acaba en 2038. Con 6 decimales MySQL no redondea un instante «hacia el futuro». | Const. IV, RN-06 |
| D-05 | **Hora actual a través de un `java.time.Clock`** inyectado. | Las pruebas fijan el reloj (medianoche, cambio de hora, 16 h) sin esperar. | Const. VI |
| D-06 | **El estado vigente se calcula, no se guarda.** Un fichaje nunca se actualiza; su hora vigente y si está anulado salen de sus correcciones. | El registro no se reescribe. | Const. II, RN-09 |
| D-07 | **Dos usuarios de MySQL:** `fichajeapp_migra` (crea tablas, solo lo usa Flyway) y `fichajeapp` (la aplicación). El de la aplicación **no tiene `DELETE` en ninguna tabla** y en `fichaje` y `correccion` solo tiene `SELECT` e `INSERT`. | Permisos justos, y la inmutabilidad la garantiza también la base de datos, no solo el código. | Const. XIII, RN-09, RN-15 |
| D-08 | **La vinculación es genérica por canal** (`canal` + `id_externo`), no columnas de Telegram. | Añadir Slack o Teams no cambia el esquema. | RNF-10 |
| D-09 | **Los códigos de vinculación se guardan con su hash (SHA-256)**, no en claro. El panel muestra el código solo al generarlo. | Como una contraseña de un solo uso: quien lea la base de datos no puede vincularse. | RN-12, RNF-06 |
| D-10 | **El token y las contraseñas, en `.env`**, cargado con `spring.config.import=optional:file:.env[.properties]`. | Spring Boot lo lee sin librerías extra y el archivo está en `.gitignore`. | Const. IX, RNF-05 |
| D-11 | **Datos de demostración en un perfil `demo`** (migraciones en `db/demo`), separados del esquema (`db/migration`). | El esquema no arrastra datos ficticios y la demo se carga con un solo parámetro. | RF-15 |
| D-12 | **Pruebas de integración contra un MySQL real** con un esquema propio (`fichajeapp_test`), sin Testcontainers. | La constitución pide MySQL real y en el entorno en la nube no hay Docker. Menos dependencias. | Const. VI, VII |
| D-13 | **Arquitectura por capas con el núcleo puro** (apartado 2), sin duplicar cada entidad en el dominio. | Ver el apartado 2.3. | Const. V, VII |

## 2. Arquitectura

### 2.1. Capas y dependencias

![Capas de FichajeApp y sus dependencias](../../docs/memoria/img/arquitectura_capas.svg)

El diagrama se mantiene a mano en `docs/memoria/img/arquitectura_capas.svg`, que es
la misma figura que usa la memoria.

Reglas de dependencia (las flechas solo van en ese sentido):

- `dominio` no importa nada de Spring, JPA ni Telegram. Solo Java 21.
- `infraestructura.seguridad` también lee los administradores de `persistencia` para el
  inicio de sesión (no se dibuja para no cargar el diagrama).
- `aplicacion` usa `dominio` y los repositorios de `infraestructura.persistencia`, pero
  **nunca** importa `infraestructura.telegram` ni `infraestructura.web`.
- Para avisar al empleado (RF-18, RF-20), `aplicacion` define el puerto
  `CanalMensajeria` y `infraestructura.telegram` lo implementa. Así el caso de uso
  «corregir» avisa sin saber que existe Telegram.
- Los adaptadores (`telegram`, `web`) traducen su entrada (un mensaje, un formulario) a
  una llamada a un caso de uso y su resultado a una respuesta. No contienen reglas.

### 2.2. Paquetes

Paquete base: `es.fichajeapp`.

```text
es.fichajeapp
├── FichajeAppApplication.java
├── dominio
│   ├── fichaje        TipoFichaje, OrigenFichaje, FichajeVigente, Tramo, EstadoTramo,
│   │                  Jornada, CalculadoraJornadas, ReglasFichaje, ResultadoFichaje
│   ├── correccion     TipoCorreccion, ValidadorCorreccion, HoraLocalAdmin
│   └── vinculacion    GeneradorCodigo, ReglasCodigo
├── aplicacion
│   ├── FicharServicio            RF-04, RF-05, RF-06 · RN-01..04, RN-07, RN-14
│   ├── ConsultaHorasServicio     RF-07, RF-08, RF-12, RF-19
│   ├── VinculacionServicio       RF-01, RF-11, RF-21 · RN-12, RN-13
│   ├── EmpleadosServicio         RF-10 · RN-14
│   ├── CorreccionServicio        RF-16, RF-17, RF-18 · RN-06, RN-09, RN-10
│   ├── ExportacionServicio       RF-14 · RN-17
│   ├── RegistroAccionesServicio  RF-22
│   ├── AvisosTramosTarea         RF-20 (@Scheduled)
│   ├── MensajesDuplicados        RN-03
│   └── puertos/CanalMensajeria
└── infraestructura
    ├── persistencia   entidades JPA (EmpresaEntidad…) y repositorios Spring Data
    ├── telegram       TelegramConfig, ClienteTelegram (llamadas HTTP), BucleSondeo
    │                  (long polling y confirmación), BotTelegram (atiende cada mensaje),
    │                  InterpreteMensajes, TecladoFichaje, CanalTelegram (implementa
    │                  CanalMensajeria) y api/ (Update, Message, Chat, User…)
    ├── web            controladores del panel, formularios y CsvRespuesta
    └── seguridad      SeguridadConfig, AdministradorDetalles, BloqueoInicioSesion
```

Recursos:

```text
src/main/resources
├── application.yml
├── db/migration   V1__esquema.sql
├── db/demo        V1000__datos_demo.sql   (solo con el perfil demo)
├── templates      plantillas Thymeleaf
└── static/css     estilos del panel
```

### 2.3. Por qué no una arquitectura hexagonal completa

En una arquitectura hexagonal «de libro», `aplicacion` solo conocería interfaces y cada
tabla tendría dos clases (la del dominio y la entidad JPA) más un traductor entre
ambas. Con ocho tablas y doce días de desarrollo, eso duplica código sin aportar nada
que se vaya a usar: la base de datos no va a cambiar, el canal sí.

Por eso el aislamiento se pone donde la especificación lo pide (RNF-10):

- Las **reglas** (dominio) son Java puro y se prueban sin Spring ni base de datos.
- El **canal** está detrás de un adaptador: un bot de Slack sería otro paquete
  `infraestructura.slack` que llama a los mismos servicios y otra fila de `canal` en
  la vinculación.
- La **persistencia** la usan los servicios directamente, a través de Spring Data.

Es una simplificación consciente y se justifica en la memoria (apartado 10) y en la
defensa (constitución, art. VII).

### 2.4. Recorrido de un fichaje

```mermaid
sequenceDiagram
    actor E as Empleado
    participant T as Telegram
    participant S as BucleSondeo
    participant B as BotTelegram
    participant F as FicharServicio
    participant R as ReglasFichaje (dominio)
    participant DB as MySQL

    E->>T: pulsa «Entrada» (08:02)
    S->>T: getUpdates(offset = 123)
    T-->>S: update 123, message.date = 08:02
    S->>B: atender(update 123)
    B->>F: fichar(canal, idExterno, ENTRADA, 08:02, update 123)
    F->>DB: ¿mensaje 123 ya procesado? (RN-03)
    F->>DB: vinculación activa + empleado (bloqueado con FOR UPDATE)
    F->>DB: fichajes vigentes recientes
    F->>R: decidir(ENTRADA, 08:02, fichajes, ahora)
    R-->>F: Aceptado (o Rechazado con motivo)
    F->>DB: INSERT fichaje + INSERT mensaje_procesado (misma transacción)
    F-->>B: resultado
    B->>T: sendMessage «Entrada registrada a las 08:02»
    S->>T: getUpdates(offset = 124): confirma el 123
```

### 2.5. Cómo se habla con Telegram

`BucleSondeo` es un hilo propio que arranca y se para con la aplicación (`SmartLifecycle`),
solo si `fichajeapp.telegram.habilitado=true`:

1. Pide los mensajes con `getUpdates(offset, timeout = 50 s, allowed_updates = ["message"])`.
   Telegram mantiene la conexión abierta hasta que llega algo o pasan los 50 segundos.
2. Atiende los mensajes **de uno en uno y en orden**. Cada uno se guarda en su propia
   transacción.
3. **Solo cuando un mensaje se ha guardado**, el `offset` pasa a `update_id + 1`. La
   siguiente llamada a `getUpdates` con ese `offset` es la que le dice a Telegram que
   ya puede olvidarlo.
4. Si algo falla, depende del tipo de error (tabla siguiente). Nunca se deja un intento
   de fichaje sin respuesta, salvo que la respuesta misma no se pueda enviar (RF-06).

| Tipo de error | Ejemplo | Qué hace la aplicación |
|---|---|---|
| **Pasajero** al procesar | MySQL parado, se pierde la conexión, bloqueo entre transacciones (`TransientDataAccessException` y similares) | No avanza el `offset`. Espera (1, 2, 4… hasta 30 s) y reintenta sin límite. El mensaje espera en Telegram y no se pierde. |
| **Permanente** al procesar | Un fallo del código ante un mensaje inesperado | Reintentar no serviría: fallaría igual. La transacción se deshace, se responde «No se ha podido registrar. Vuelve a intentarlo y, si se repite, avisa a tu responsable», se anota en el log con el `update_id` (sin el texto del mensaje) y se pasa al siguiente. La respuesta es veraz: no se ha guardado nada. |
| **Al responder** | Corte de red, o el empleado ha bloqueado el bot (403) | El fichaje ya está guardado. Se reintenta el envío 3 veces en unos segundos; si sigue fallando, se anota en el log y se continúa (excepción de RN-08). |

El `offset` se guarda en memoria y empieza en 0 al arrancar. Telegram reenvía entonces
todo lo que no se le confirmó, y `mensaje_procesado` descarta lo que ya estaba guardado
(RN-03).

Errores de Telegram que se tratan:

| Respuesta | Qué hace la aplicación |
|---|---|
| 429 *Too Many Requests* | Espera los segundos que indica `retry_after`. |
| 409 *Conflict* (otra copia del bot está pidiendo mensajes) | Lo anota y reintenta a los 30 s. |
| 401 *Unauthorized* (token incorrecto) | Para el bot con un mensaje claro en el log, sin el token. |
| Error de red o tiempo agotado | Espera y reintenta, como en el paso 4. |

**El token va dentro de la URL** (`https://api.telegram.org/bot<token>/método`) y las
excepciones de red de Spring incluyen la URL en su mensaje. Por eso `ClienteTelegram`
captura todas las excepciones y las vuelve a lanzar con el token sustituido por `***`.
Una prueba comprueba que el token no aparece en ningún mensaje de error (const. XIII).

El tiempo de espera de lectura del cliente HTTP es de 60 s, mayor que los 50 s del long
polling, para que una espera normal no se confunda con un fallo.

## 3. Modelo de datos

### 3.1. Diagrama entidad-relación

```mermaid
erDiagram
    EMPRESA ||--o{ ADMINISTRADOR : tiene
    EMPRESA ||--o{ EMPLEADO : tiene
    EMPLEADO ||--o{ VINCULACION : "se vincula con"
    EMPLEADO ||--o{ CODIGO_VINCULACION : recibe
    EMPLEADO ||--o{ FICHAJE : registra
    FICHAJE ||--o{ CORRECCION : "se corrige con"
    ADMINISTRADOR ||--o{ CORRECCION : hace
    ADMINISTRADOR ||--o{ CODIGO_VINCULACION : genera
    ADMINISTRADOR ||--o{ ACCION_ADMIN : realiza
    FICHAJE ||--o| AVISO_TRAMO : "avisa de"

    EMPRESA {
        bigint id PK
        varchar nombre
        varchar zona_horaria "Europe/Madrid"
    }
    ADMINISTRADOR {
        bigint id PK
        bigint empresa_id FK
        varchar usuario UK
        varchar hash_contrasena "BCrypt"
        varchar nombre
        int intentos_fallidos
        datetime bloqueado_hasta "nullable"
        boolean activo
    }
    EMPLEADO {
        bigint id PK
        bigint empresa_id FK
        varchar nombre
        varchar apellidos
        varchar identificador_interno "nullable, UK por empresa"
        varchar estado "ACTIVO | BAJA"
        datetime dado_de_alta_en
        datetime dado_de_baja_en "nullable"
    }
    VINCULACION {
        bigint id PK
        bigint empleado_id FK
        varchar canal "TELEGRAM"
        varchar id_externo "id numérico de usuario"
        varchar chat_externo "chat privado"
        varchar nombre_visible
        datetime vinculada_en
        datetime desvinculada_en "nullable"
        bigint desvinculada_por FK "nullable"
    }
    CODIGO_VINCULACION {
        bigint id PK
        bigint empleado_id FK
        char hash_codigo UK "SHA-256"
        bigint generado_por FK
        datetime generado_en
        datetime caduca_en
        datetime usado_en "nullable"
        datetime anulado_en "nullable"
    }
    FICHAJE {
        bigint id PK
        bigint empleado_id FK
        varchar tipo "ENTRADA | SALIDA"
        datetime instante "UTC"
        varchar origen "BOT | CORRECCION"
        datetime registrado_en "UTC"
    }
    CORRECCION {
        bigint id PK
        bigint fichaje_id FK
        varchar tipo "ANADIR | CAMBIAR_HORA | ANULAR"
        datetime instante_anterior "nullable"
        datetime instante_nuevo "nullable"
        varchar motivo
        bigint administrador_id FK
        datetime realizada_en
    }
    ACCION_ADMIN {
        bigint id PK
        bigint administrador_id FK
        varchar accion
        varchar elemento
        bigint elemento_id "nullable"
        datetime realizada_en
    }
    AVISO_TRAMO {
        bigint fichaje_id PK
        datetime enviado_en
    }
```

Tablas técnicas, sin relaciones, que no salen en el diagrama de la memoria:

- **`mensaje_procesado`** (`canal`, `id_mensaje`) como clave primaria compuesta, más
  `procesado_en`. Es la protección de RN-03.
- **`intento_vinculacion_fallido`** (`id`, `canal`, `id_externo`, `instante`), con un
  índice por (`canal`, `id_externo`, `instante`). Se cuentan los de los últimos 15
  minutos (RN-12).

### 3.2. Detalles que no se ven en el diagrama

| Tabla | Detalle | Para qué |
|---|---|---|
| `vinculacion` | Columna generada `id_externo_activo` = `id_externo` si `desvinculada_en` es nula, y nula si no, con `UNIQUE (canal, id_externo_activo)`. | MySQL no tiene índices parciales. Así una cuenta solo puede tener **una vinculación activa** en toda la instalación (RN-13), y tras desvincularse puede volver a vincularse. |
| `vinculacion` | Igual con `empleado_activo`: `UNIQUE (empleado_activo)`. | Un empleado tiene como mucho una cuenta activa. |
| `empleado` | `UNIQUE (empresa_id, identificador_interno)`. | El identificador interno no se repite dentro de una empresa; MySQL admite varios nulos. |
| `fichaje` | Índice (`empleado_id`, `instante`). | Listados por empleado y fechas, y el último fichaje al fichar. |
| `codigo_vinculacion` | Índice por `empleado_id`. | Anular el código anterior al generar uno nuevo. |
| Todas | `ENGINE=InnoDB`, `utf8mb4`, claves ajenas sin `ON DELETE CASCADE`. | Nada se borra (RN-15); una clave ajena con borrado en cascada no tendría sentido. |

`fichaje` no guarda `empresa_id`: un empleado no cambia de empresa, y el filtro por
empresa se hace a través de `empleado`. Así no hay dos datos que puedan contradecirse.

### 3.3. Cómo se calcula el estado vigente

Un fichaje nunca cambia (D-06). Su estado vigente sale de sus correcciones, en orden de
`realizada_en`:

- Sin correcciones: vale su `instante` original.
- `CAMBIAR_HORA`: vale el `instante_nuevo` de la última.
- `ANULAR`: deja de contar.
- `ANADIR`: el fichaje se crea con `origen = CORRECCION` y la corrección lo acompaña
  para dejar el motivo y el autor.

`CalculadoraJornadas` (dominio) recibe los fichajes vigentes de un empleado ordenados
por instante y los empareja: cada `ENTRADA` con la `SALIDA` que la sigue. Una `ENTRADA`
seguida de otra `ENTRADA`, o la última sin salida, es un tramo abierto; si han pasado
más de 16 horas, está **pendiente de salida** (RN-04). Cada tramo va a la jornada de la
fecha local de su entrada (RN-05) y su duración es `Duration.between` de dos instantes
(RN-06).

Para que una corrección que mueve una hora no deje un tramo fuera del listado, las
consultas por fechas cargan un día de margen por cada lado y filtran después.

## 4. Dónde se cumple cada regla

| Regla | Dónde se implementa | Prueba prevista |
|---|---|---|
| RN-01 Doble entrada | `ReglasFichaje` | `ReglasFichajeTest` (unitaria) |
| RN-02 Salida sin entrada | `ReglasFichaje` | `ReglasFichajeTest` |
| RN-03 Mensaje duplicado | `MensajesDuplicados` + clave primaria de `mensaje_procesado`; `BucleSondeo` confirma solo lo guardado | `FicharServicioIT` (el mismo `update_id` dos veces) y `BucleSondeoTest` (no avanza el `offset` si falla el guardado) |
| RN-04 Tramo olvidado | `CalculadoraJornadas`, `ReglasFichaje` | `CalculadoraJornadasTest`, `ReglasFichajeTest` |
| RN-05 Medianoche | `CalculadoraJornadas` | `CalculadoraJornadasTest` (lunes 22:00 → martes 06:00 = 8 h del lunes) |
| RN-06 Cambio de hora | `CalculadoraJornadas`, `HoraLocalAdmin` | `CalculadoraJornadasTest` (7 h y 9 h), `HoraLocalAdminTest` (hora inexistente y repetida) |
| RN-07 Hora del fichaje | `BotTelegram` (usa `message.date`) | `InterpreteMensajesTest`, `FicharServicioIT` |
| Const. XIII Token fuera de los logs | `ClienteTelegram` | `ClienteTelegramTest` (con `MockRestServiceServer`) |
| RN-08 Solo cuenta lo confirmado | `BucleSondeo` (tipos de error de 2.5); mensajes de rechazo de `FicharServicio` (HU-02.3, HU-02.4) | `BucleSondeoTest` (error permanente: se responde y se avanza; fallo al enviar: 3 reintentos) y prueba funcional manual |
| RN-09 Inmutabilidad | D-06 y D-07 | `CorreccionServicioIT` (el original sigue igual) y prueba de que el usuario `fichajeapp` no puede hacer `UPDATE fichaje` |
| RN-10 Coherencia de correcciones | `ValidadorCorreccion` | `ValidadorCorreccionTest` |
| RN-11 Aislamiento | Todas las consultas del panel reciben la empresa de la sesión (`...AndEmpresaId`) | `AislamientoIT` con dos empresas (RNF-01) |
| RN-12 Código de vinculación | `GeneradorCodigo`, `ReglasCodigo`, `VinculacionServicio` | `ReglasCodigoTest`, `VinculacionServicioIT` |
| RN-13 Una cuenta, un empleado | Índice único de 3.2 + `VinculacionServicio` | `VinculacionServicioIT` |
| RN-14 Baja y desvinculación | `FicharServicio` | `FicharServicioIT` |
| RN-15 Conservación | D-07 (sin `DELETE`) | La misma prueba de permisos de RN-09 |
| RN-16 Bloqueo del inicio de sesión | `BloqueoInicioSesion` | `InicioSesionIT` |
| RN-17 Fórmulas en el CSV | `ExportacionServicio` | `ExportacionServicioTest` |

## 5. Concurrencia y fallos

- **Dos toques seguidos:** `BucleSondeo` atiende los mensajes de uno en uno y en orden
  (2.5), así que el segundo ya ve el tramo abierto.
  Además, `FicharServicio` bloquea la fila del empleado (`SELECT … FOR UPDATE`) para
  que un fichaje y una corrección del panel no se crucen.
- **La aplicación se para:** al arrancar, Telegram entrega los mensajes pendientes con
  su hora real (RN-07, HU-02.6), incluidos los que se recibieron y no llegaron a
  guardarse, porque no se habían confirmado (2.5). Los que lleven más de 24 horas se
  pierden (RN-08).
- **Se cae justo después de guardar y antes de responder:** el fichaje está guardado y
  el mensaje marcado como procesado, así que al reintentar no se duplica, pero el
  empleado no recibe la confirmación. Es la excepción de RN-08 (decisión P-14 de la
  especificación): si el empleado repite el gesto, el rechazo le indica que ya estaba
  hecho (HU-02.3, HU-02.4). Si lo que falla es el envío con la aplicación en marcha, los
  3 reintentos de 2.5 cubren los cortes breves.
- **Hora del servidor:** las reglas usan el `Clock` y Telegram da su propia hora, así que
  un reloj del PC desajustado no cambia la hora de los fichajes del bot, pero sí la
  regla de las 16 horas. Se documenta.

## 6. Configuración

`application.yml` (valores sin secretos; los secretos vienen del `.env`):

```yaml
spring:
  config.import: optional:file:.env[.properties]
  datasource:
    url: jdbc:mysql://localhost:3306/fichajeapp
    username: fichajeapp
    password: ${FICHAJEAPP_DB_PASSWORD}
  flyway:
    user: fichajeapp_migra
    password: ${FICHAJEAPP_DB_MIGRA_PASSWORD}
  jpa:
    open-in-view: false
    hibernate.ddl-auto: validate
    properties.hibernate.jdbc.time_zone: UTC
server.servlet.session.timeout: 30m
fichajeapp:
  telegram:
    habilitado: false
    token: ${TELEGRAM_BOT_TOKEN:}
    usuario-bot: ${TELEGRAM_BOT_USUARIO:}
    sondeo: 50s
    tiempo-lectura: 60s
  tramo-olvidado: 16h
  codigo-vinculacion:
    validez: 24h
    intentos-max: 5
    ventana-intentos: 15m
```

- `ddl-auto: validate`: el esquema lo crea Flyway; Hibernate solo comprueba que las
  entidades coinciden.
- `open-in-view: false`: las consultas se hacen en los servicios, no al pintar la página.
- No se activa el log de las peticiones HTTP: llevarían el token en la URL
  (constitución, art. XIII, y apartado 2.5).
- Perfiles: `demo` (carga `db/demo` y activa el bot) y `test` (esquema
  `fichajeapp_test`, bot apagado).

Dependencias de `pom.xml` (todas con la versión que gestiona Spring Boot 4.1.3). Para
Telegram no hace falta ninguna: el `RestClient` viene con `spring-boot-starter-webmvc` y
se configura a mano con el cliente HTTP de Java (`JdkClientHttpRequestFactory`).

| Dependencia | Para qué |
|---|---|
| `spring-boot-starter-webmvc` | Servidor web y controladores del panel, y `RestClient` para la API de Telegram. |
| `spring-boot-starter-thymeleaf` + `thymeleaf-extras-springsecurity6` | Plantillas del panel y datos del usuario en ellas. |
| `spring-boot-starter-security` | Inicio de sesión, CSRF y sesiones. |
| `spring-boot-starter-validation` | Validación de formularios (motivo obligatorio, longitudes). Comprobada en Maven Central el 22/11. |
| `spring-boot-starter-data-jpa` | Entidades y repositorios. |
| `spring-boot-starter-flyway` + `flyway-mysql` | Migraciones del esquema. |
| `mysql-connector-j` (runtime) | Controlador JDBC de MySQL. |
| `spring-boot-starter-test`, `spring-boot-starter-webmvc-test`, `spring-security-test` | JUnit 5, MockMvc y pruebas con usuario autenticado. |

## 7. Flujo de conversación del bot

*Se redacta el 23/11.*

## 8. Pantallas del panel

*Se redacta el 23/11.*

---

## Historial de cambios

| Fecha | Cambio |
|---|---|
| 22/11/2026 | Borrador de los apartados 1 a 6: decisiones, arquitectura, modelo de datos, trazabilidad, concurrencia y configuración. |
| 22/11/2026 | D-01 aprobada: API HTTP directa en lugar de TelegramBots. Se añade el apartado 2.5 y se quitan las dependencias de TelegramBots. |
| 22/11/2026 | Apartados 1 a 6 aprobados (incluidas D-09 y D-12). El diagrama de capas pasa a un SVG compartido con la memoria. |
| 22/11/2026 | Revisión SDD: errores pasajeros, permanentes y al responder en 2.5 (cumple RF-06); excepción de RN-08 según la decisión P-14 de la especificación. |
