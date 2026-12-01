# Plan técnico 001 · FichajeApp, versión mínima (MVP)

- **Estado:** ✅ aprobado. Apartados 1 a 6 el 22/11/2026; apartados 7 y 8 el 24/11/2026.
- **Especificación:** [`especificacion.md`](especificacion.md) (aprobada el 21/11/2026).
- **Siguiente:** [`tareas.md`](tareas.md).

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
| D-07 | **Dos usuarios de MySQL:** `fichajeapp_migra` (crea tablas, solo lo usa Flyway) y `fichajeapp` (la aplicación). El de la aplicación **no tiene `DELETE` en ninguna tabla** y en `fichaje` y `correccion` solo tiene `SELECT` e `INSERT`. `db/crear-usuarios.sql` le da `SELECT` sobre la base y la migración `V2` el resto, tabla a tabla (MySQL no deja conceder permisos sobre tablas que aún no existen). | Permisos justos, y la inmutabilidad la garantiza también la base de datos, no solo el código. | Const. XIII, RN-09, RN-15 |
| D-08 | **La vinculación es genérica por canal** (`canal` + `id_externo`), no columnas de Telegram. | Añadir Slack o Teams no cambia el esquema. | RNF-10 |
| D-09 | **Los códigos de vinculación se guardan con su hash (SHA-256)**, no en claro. El panel muestra el código solo al generarlo. | Como una contraseña de un solo uso: quien lea la base de datos no puede vincularse. | RN-12, RNF-06 |
| D-10 | **El token y las contraseñas, en `.env`**, cargado con `spring.config.import=optional:file:.env[.properties]`. | Spring Boot lo lee sin librerías extra y el archivo está en `.gitignore`. | Const. IX, RNF-05 |
| D-11 | **Datos de demostración en un perfil `demo`** (migraciones en `db/demo`), separados del esquema (`db/migration`). | El esquema no arrastra datos ficticios y la demo se carga con un solo parámetro. | RF-15 |
| D-12 | **Pruebas de integración contra un MySQL real** con un esquema propio (`fichajeapp_test`), sin Testcontainers. | La constitución pide MySQL real y en el entorno en la nube no hay Docker. Menos dependencias. | Const. VI, VII |
| D-13 | **Arquitectura por capas con el núcleo puro** (apartado 2), sin duplicar cada entidad en el dominio. | Ver el apartado 2.3. | Const. V, VII |
| D-22 | **Las entidades JPA se relacionan por id** (`empresaId`, `empleadoId`), sin `@ManyToOne`. `FichajeEntidad`, `CorreccionEntidad` y las tablas de registro llevan `@Immutable`. Decidido el 24/11 al implementar T-05. | Con `open-in-view: false` no hay errores de carga perezosa; el filtro por empresa queda explícito en cada consulta (RN-11); Hibernate nunca genera un `UPDATE` sobre un fichaje. | Const. II, III, VII |
| D-23 | **Al fichar, las reglas miran los fichajes del último medio año (183 días).** Un tramo pendiente de salida más antiguo ya no se recuerda en el bot, pero sigue guardado (RN-15) y el administrador lo ve en el panel (RF-12, RF-13). Decidido el 26/11 al implementar T-12; el alumno cambió el plazo de 31 días a medio año el mismo día. | El aviso al empleado ayuda a completar el registro diario de jornada (art. 34.9 ET), así que se mantiene mucho tiempo; medio año cubre de sobra vacaciones y bajas largas. La ley no fija cuánto hay que avisar y no se borra nada. | RN-04 |
| D-24 | **El aviso de tramos pendientes del panel (HU-05.4) se calcula con todos los fichajes de la empresa**, sin ventana de fechas, en `ConsultaHorasServicio`. Decidido el 26/11. | Con el estado vigente calculado (D-06), un tramo pendiente no se puede buscar con una consulta SQL sencilla. Con los volúmenes de una pyme (unos 500 fichajes por empleado y año) cargarlo todo es rápido; si creciera, se guardaría aparte la última entrada abierta de cada empleado (línea futura). | RF-13, P-17 |
| D-25 | **Una corrección se rechaza si añade un incumplimiento de RN-10**, no si deja uno que ya había. Decidido el 30/11 al implementar T-31. | Del bot pueden venir tramos pendientes seguidos de otra entrada (RN-04). Si se exigiera que todo quedara perfecto, no se podría corregir el primero sin corregir antes todos los demás. | RN-10, RN-04 |
| D-26 | **El aviso de tramo pendiente (RF-20) solo sale para tramos con la entrada en las últimas 48 horas**, y se comprueba cada 5 minutos con el bot encendido. Decidido el 30/11 al implementar T-35. | Al poner en marcha el aviso, o tras tener el bot parado unos días, no le llegan de golpe al empleado avisos de tramos olvidados hace tiempo; esos los ve el administrador en el panel (HU-05.4). | RF-20, RN-04 |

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
├── aplicacion            (también EstadoCuenta y ResultadoVinculacion)
│   ├── FicharServicio            RF-04, RF-05, RF-06 · RN-01..04, RN-07, RN-14
│   ├── ResultadoFichar           lo que necesita el canal para responder (plan 7.5)
│   ├── FichajesVigentes          estado vigente de los fichajes (3.3, D-06)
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
    │                  (long polling y confirmación), BotTelegram (atiende cada mensaje
    │                  y devuelve un MensajeSaliente), InterpreteMensajes (→ Orden),
    │                  TecladoFichaje, Formato (horas y fechas de D-17), CanalTelegram
    │                  (implementa CanalMensajeria) y api/ (Update, Message, Chat, User…)
    ├── web            controladores del panel, formularios y CsvRespuesta
    └── seguridad      SeguridadConfig, AdministradorDetalles, BloqueoInicioSesion
```

Recursos:

```text
src/main/resources
├── application.yml
├── db/migration   V1__esquema.sql, V2__permisos_aplicacion.sql (permisos de D-07)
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
    F->>R: decidir(ENTRADA, 08:02, fichajes)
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

`CalculadoraJornadas` (dominio) ordena los fichajes vigentes de un empleado por
instante y, si coinciden, por identificador. Empareja cada `ENTRADA` con la `SALIDA`
que la sigue. Una `ENTRADA` seguida de otra `ENTRADA`, o la última sin salida, es un
tramo abierto; si han pasado
más de 16 horas, está **pendiente de salida** (RN-04). Cada tramo va a la jornada de la
fecha local de su entrada (RN-05) y su duración es `Duration.between` de dos instantes
(RN-06).

Al validar un fichaje, `ReglasFichaje` calcula los tramos a la hora del mensaje,
también si se procesa más tarde (RN-07).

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

### 7.1. Principios

| ID | Decisión | Motivo | Cumple |
|---|---|---|---|
| D-14 | **Mensajes en texto plano**, sin `parse_mode` (ni Markdown ni HTML). | El nombre del empleado o el motivo de una corrección podrían llevar caracteres que Telegram interpretaría como formato y el mensaje fallaría. En texto plano no hay nada que escapar. | Const. XIII, RF-06 |
| D-15 | **Teclado fijo de cuatro botones:** `Entrada` `Salida` / `Hoy` `Semana`, con `is_persistent` y `resize_keyboard`. Además de las palabras «entrada» y «salida» (P-13), se aceptan «hoy» y «semana» escritas tal cual, porque es el texto que envían los botones. | Fichar y consultar son un toque (RNF-07, CE-02). Amplía P-13 solo para las consultas; no es lenguaje natural. | RNF-07, D-02 |
| D-16 | **Todo mensaje atendido se anota en `mensaje_procesado`**, no solo los fichajes, en la misma transacción que lo que guarde. La respuesta se envía después. | RN-03 dice que un mensaje repetido no genera «otra respuesta»: también vale para `/hoy` o un código. | RN-03 |
| D-17 | **Las horas se muestran en 24 h (`08:02`) en la zona de la empresa del empleado**, y las duraciones como `7 h 45 min`. Las fechas, `lun 23/11`. | RNF-02, RNF-07. | Const. IV |

### 7.2. Comandos

Se registran con `setMyCommands` al arrancar, para que salgan en el menú de Telegram:

| Comando | Qué hace | Requisito |
|---|---|---|
| `/start` | Sin código: saludo y explicación de cómo vincularse (o los botones, si ya está vinculado). Con código (`/start ABCD2345`, lo que envía Telegram al abrir el enlace directo): intenta la vinculación. | RF-01, RF-03 |
| `/entrada`, `/salida` | Fichar. Igual que los botones. | RF-04, RF-05 |
| `/hoy`, `/semana` | Consultar las horas. Igual que los botones. | RF-07, RF-08 |
| `/historial` *(P2)* | Jornadas de los últimos 30 días. | RF-19 |
| `/ayuda` | Qué puede hacer el bot y a quién acudir. | RF-03 |

Los comandos y las palabras no distinguen mayúsculas y admiten espacios alrededor
(`Entrada`, `ENTRADA`, ` entrada `). También se acepta la forma `/entrada@UsuarioBot`, que
Telegram usa al elegir un comando del menú.

### 7.3. Cómo se decide la respuesta

`InterpreteMensajes` convierte cada mensaje en una **orden** (vincular, fichar entrada,
fichar salida, hoy, semana, historial, ayuda, desconocida) y `BotTelegram` la atiende.
Las comprobaciones van en este orden:

```mermaid
flowchart TD
    A[Llega un mensaje] --> B{¿Ya procesado?<br/>RN-03}
    B -- Sí --> Z[Se ignora, sin respuesta]
    B -- No --> C{¿Chat privado?}
    C -- No --> G[«Solo funciono en chat privado»<br/>RF-02]
    C -- Sí --> D{¿Cuenta con<br/>vinculación activa?}
    D -- No --> E{¿Es un código?<br/>/start CODIGO o 8 caracteres}
    E -- Sí --> V[Vinculación<br/>apartado 7.4]
    E -- No --> H[Cómo vincularse<br/>o «ya no estás vinculado»]
    D -- Sí --> O{Orden}
    O -- Entrada/Salida --> P[FicharServicio<br/>apartado 7.5]
    O -- Hoy/Semana/Historial --> Q[ConsultaHorasServicio<br/>apartado 7.6]
    O -- Código --> R[«Esta cuenta ya está vinculada»<br/>HU-01.4]
    O -- Desconocida --> S[«No te he entendido» + ayuda]
```

- Un empleado **de baja** con la cuenta aún vinculada no puede fichar («Estás de baja y no
  puedes fichar», RN-14), pero sí consultar sus horas: el empleado tiene derecho a acceder
  a sus registros (art. 34.9 ET) y el bot es su única vía.
- Solo se atienden **mensajes de texto**. Una foto, un audio o una pegatina se tratan como
  orden desconocida.
- Un mensaje se considera **código** si, quitando espacios y guiones y pasándolo a
  mayúsculas, tiene 8 caracteres del alfabeto de P-08. Así un texto cualquiera de alguien
  sin vincular no gasta intentos (RN-12).
- En los grupos el bot no hace nada más que responder que solo funciona en privado. Con
  el modo privacidad de Telegram, en un grupo el bot solo recibe los comandos dirigidos
  a él, así que no lee las conversaciones.

### 7.4. Vinculación (HU-01)

| Situación | Respuesta del bot | Regla |
|---|---|---|
| Código válido | «Hola, Ana. Tu cuenta ya está vinculada a Talleres Norte. Usa los botones para fichar la entrada y la salida.» + aviso de privacidad + teclado. | HU-01.1, RNF-06 |
| Código caducado, usado o inexistente | «Ese código no es válido. Pide uno nuevo a tu responsable.» No dice cuál de los tres casos es. | HU-01.2 |
| 5.º intento fallido en 15 min | «Demasiados intentos. Vuelve a probar dentro de 15 minutos.» Mientras dure, cualquier código recibe esa respuesta, sin comprobarlo. | HU-01.5, RN-12 |
| Cuenta ya vinculada que envía un código | «Esta cuenta ya está vinculada a Ana López. Si no eres tú, pide a tu responsable que la desvincule.» No gasta el código. | HU-01.4, RN-13 |
| Sin vincular, cualquier otro mensaje | «Para usar este bot necesitas un código de vinculación. Pídeselo a tu responsable y envíamelo aquí, o abre el enlace que te dé.» | HU-01.6, RF-03 |
| Cuenta que estuvo vinculada y se desvinculó | «Esta cuenta ya no está vinculada. Pide un código nuevo a tu responsable.» + se quita el teclado (`remove_keyboard`). | HU-02.8, RN-14 |

**Aviso de privacidad** (RNF-06), un solo mensaje al vincularse:

> Para registrar tu jornada, FichajeApp guarda tu nombre, el identificador de esta
> cuenta de Telegram y su nombre visible, y la hora de cada fichaje. No guarda tu
> teléfono ni tu ubicación. Tu empresa es la responsable de estos datos.

### 7.5. Fichar (HU-02 y HU-09)

La hora es siempre `message.date` (RN-07). Respuestas de `FicharServicio`:

| Situación | Respuesta | Regla |
|---|---|---|
| Entrada sin tramo abierto | «Entrada registrada a las 08:02.» | HU-02.1 |
| Entrada con un tramo pendiente de salida de otro día | «Entrada registrada a las 08:02. Ojo: el tramo del lun 23/11 desde las 08:05 sigue sin salida. Pide a tu responsable que lo corrija.» | HU-02.7, RN-04 |
| Entrada con un tramo abierto | «Ya tienes una entrada registrada a las 08:02. No se ha registrado otra.» | HU-02.3, RN-01 |
| Salida con tramo abierto | «Salida registrada a las 14:00. Tramo: 5 h 58 min. Total de hoy: 5 h 58 min.» El total es el de la jornada de la entrada (RN-05). | HU-02.2 |
| Salida sin tramo abierto | «No tienes ninguna entrada abierta. Tu última salida fue a las 14:00.» (o «Hoy no tienes fichajes.» si no hay ninguna). | HU-02.4, RN-02 |
| Salida con solo un tramo pendiente de salida | «Tu entrada del lun 23/11 a las 08:05 lleva más de 16 horas abierta. Esa salida la tiene que corregir tu responsable.» | HU-09.2, RN-04 |
| Empleado de baja | «Estás de baja y no puedes fichar. Si es un error, habla con tu responsable.» | HU-02.8, RN-14 |
| Error permanente | «No se ha podido registrar. Vuelve a intentarlo y, si se repite, avisa a tu responsable.» | Apartado 2.5 |

Una hora que no es de hoy lleva la fecha: «Tu última salida fue el lun 23/11 a las
16:10», «Salida registrada a las 06:00 (mar 24/11)».

### 7.6. Consultas (HU-03 y HU-08)

`/hoy`, con un tramo en curso:

```text
Hoy, mar 24/11
08:02 – 14:00   5 h 58 min
en curso desde las 15:00   1 h 12 min
Total: 7 h 10 min (provisional, hasta las 16:12)
```

`/semana`:

```text
Semana del lun 23/11 al dom 29/11
lun 23/11   8 h 05 min
mar 24/11   7 h 10 min (provisional)
mié 25/11   —
...
Total: 15 h 15 min
```

Un tramo pendiente de salida sale como `08:05 – pendiente de salida` y no suma
(HU-03.3). `/historial` *(P2)* usa el formato de `/semana` con los 30 últimos días y marca
con `(corregido)` las jornadas que tienen alguna corrección.

### 7.7. Avisos que inicia el bot *(P2)*

Los envía `CanalTelegram` (puerto `CanalMensajeria`) al chat privado guardado en la
vinculación activa. Si el empleado no tiene vinculación activa, no se envía nada.

- **Corrección** (RF-18): «Tu responsable ha corregido un fichaje: salida del lun 23/11,
  antes sin hora, ahora 17:30. Motivo: olvidó fichar la salida.»
- **Tramo pendiente de salida** (RF-20): «Tu entrada del lun 23/11 a las 08:05 lleva más
  de 16 horas sin salida. Pide a tu responsable que la corrija.» Se envía una sola vez
  por tramo (tabla `aviso_tramo`).

### 7.8. Ayuda

```text
Puedes usar los botones o escribir:
/entrada – fichar la entrada
/salida – fichar la salida
/hoy – tus horas de hoy
/semana – tus horas de esta semana
/historial – tus jornadas de los últimos 30 días
Si te equivocas al fichar, pide a tu responsable que lo corrija.
```

## 8. Pantallas del panel

### 8.1. Principios

| ID | Decisión | Motivo | Cumple |
|---|---|---|---|
| D-18 | **Sin JavaScript.** Thymeleaf y una hoja de estilos. Las acciones que no se pueden deshacer (dar de baja, desvincular) piden confirmación en una página propia, con un formulario `POST`. | Const. VII. Funciona igual sin JavaScript y se prueba con MockMvc. | Const. VII |
| D-19 | **Toda acción que cambia algo es un `POST` con token CSRF** y termina con una redirección (`POST`-redirección-`GET`) y un mensaje de confirmación. | Al recargar no se repite la acción (RNF-04). | RNF-04 |
| D-20 | **El código de vinculación se muestra una sola vez**, en la página que sigue a generarlo (atributo *flash*). Después la ficha solo dice «código pendiente, caduca el …». | D-09: no se guarda en claro y no se puede volver a mostrar. | RN-12 |
| D-21 | **Un identificador de otra empresa da 404**, igual que uno que no existe. Las páginas de error no muestran detalles técnicos. | RN-11, const. III. | RN-11 |

### 8.2. Mapa de pantallas

| Ruta | Pantalla | Requisito |
|---|---|---|
| `GET /login` | Inicio de sesión | RF-09, RN-16 |
| `GET /` | Redirige a `/fichajes` | — |
| `GET /fichajes` | Listado de fichajes con filtros y aviso de tramos pendientes | RF-12, RF-13 |
| `GET /empleados` | Lista de empleados | RF-10 |
| `GET /empleados/nuevo`, `POST /empleados` | Alta | RF-10 |
| `GET /empleados/{id}` | Ficha del empleado | RF-10, RF-11, RF-21 |
| `GET /empleados/{id}/editar`, `POST /empleados/{id}` | Edición | RF-10 |
| `POST /empleados/{id}/codigo` | Generar código → página del código | RF-11 |
| `GET` y `POST /empleados/{id}/desvincular` | Confirmar y desvincular | RF-11 |
| `GET` y `POST /empleados/{id}/baja` | Confirmar y dar de baja | RF-10, RN-14 |
| `GET /exportar`, `GET /exportar/csv` | Formulario y descarga | RF-14 |
| `GET /tramos/{fichajeId}`, `POST /tramos/{fichajeId}/correcciones` *(P2)* | Historial y corrección de un tramo | RF-16, RF-17 |
| `GET /fichajes/nuevo`, `POST /fichajes` *(P2)* | Añadir un fichaje omitido | RF-16 |
| `GET /acciones` *(P2)* | Registro de acciones | RF-22 |
| `POST /logout` | Cerrar sesión | RF-09 |

Todo exige sesión salvo `/login` y `/css/**`. Cierre automático a los 30 minutos sin
actividad (RNF-04).

### 8.3. Bocetos

**Estructura común.** Cabecera con el nombre de la empresa, el del administrador y
«Cerrar sesión»; menú con Fichajes, Empleados, Exportar (y Registro, si entra P2); debajo,
el mensaje de la última acción («Empleado dado de alta.») y el contenido.

**Inicio de sesión.** Usuario, contraseña y «Entrar». Un único mensaje de error para
todo, también para la cuenta bloqueada: «Usuario o contraseña incorrectos, o cuenta
bloqueada temporalmente.» (HU-04.1, RN-16).

**Fichajes** (pantalla de inicio):

```text
┌───────────────────────────────────────────────────────────────────────┐
│ Talleres Norte                          Admin: Marta  [Cerrar sesión] │
│ Fichajes · Empleados · Exportar                                       │
├───────────────────────────────────────────────────────────────────────┤
│ ⚠ Hay 2 tramos pendientes de salida fuera de estas fechas:            │
│   Eva Ruiz, vie 02/10 desde las 08:05                     [Ver día]   │
│   Luis Pérez, lun 16/11 desde las 09:00                   [Ver día]   │
│                                                                       │
│ Empleado [Todos ▾]  Desde [23/11/2026]  Hasta [29/11/2026]  [Filtrar] │
│                                                                       │
│ Ana López                                       Total: 15 h 15 min    │
│  lun 23/11   08:05 – 16:10   8 h 05 min                               │
│  mar 24/11   08:02 – 14:00   5 h 58 min                               │
│              15:00 – en curso                   (provisional)         │
│                                                                       │
│ Luis Pérez                                      Total:  6 h 00 min    │
│  lun 23/11 ⚠ 08:05 – PENDIENTE DE SALIDA        [Corregir]            │
│  mar 24/11   09:00 – 15:00   6 h 00 min   (corregido) [Historial]     │
└───────────────────────────────────────────────────────────────────────┘
```

Por defecto, la semana actual de todos los empleados (HU-05.1). Los tramos pendientes
de salida van destacados con color y un icono, no solo con color (HU-05.3). Los que no
entran en las fechas elegidas salen en el aviso de arriba, sean de cuando sean (HU-05.4,
D-24); el aviso desaparece cuando no queda ninguno. «Corregir» e
«Historial» solo existen si entra P2.

**Empleados:**

```text
│ [+ Nuevo empleado]                                                    │
│ Nombre        Id. interno  Estado   Telegram                          │
│ Ana López     E-014        Activo   Vinculado: «Ana L.» (23/11 09:12) │
│ Luis Pérez    —            Activo   Código pendiente (caduca 25/11)   │
│ Eva Ruiz      E-002        Baja     —                                 │
```

Cada nombre lleva a la ficha.

**Ficha del empleado:**

```text
│ Ana López · E-014 · Activo                              [Editar]      │
│ Telegram: vinculado a «Ana L.» el 23/11/2026 a las 09:12              │
│           [Desvincular]                                               │
│ [Generar código de vinculación]                       [Dar de baja]   │
│ Últimos fichajes → enlace a Fichajes filtrado por este empleado       │
```

Si no está vinculado, en lugar de la cuenta sale «Sin vincular» o «Código pendiente,
caduca el …». Un empleado de baja no tiene botones de código ni de baja (HU-04.5).

**Código generado:**

```text
│ Código para Luis Pérez:   K7M2-QX9P                                   │
│ Caduca el 25/11/2026 a las 10:30.                                     │
│ Enlace directo: https://t.me/FichajeAppBot?start=K7M2QX9P             │
│ Este código solo se muestra ahora. Si lo pierdes, genera otro.        │
│ El código anterior, si lo había, ya no vale.                          │
```

El guion es solo para leerlo mejor; el bot lo acepta con o sin él (7.3).

**Exportar.** Desde y hasta (obligatorios) y empleado (opcional, «Todos» por defecto),
y el botón «Descargar CSV». El CSV va en UTF-8 con BOM y separador `;` para que Excel y
LibreOffice en español lo abran bien (RNF-11), con las columnas de P-10. La duración va en
h:mm:ss, para que su suma en la hoja de cálculo coincida con el total del panel (CE-05).

**Corrección de un tramo** *(P2)*. Arriba, el tramo y su historial (fecha, autor, tipo,
valor anterior, valor nuevo y motivo). Debajo, las acciones posibles: añadir la salida,
cambiar la hora de la entrada o de la salida, o anular. Cada una con fecha, hora (en hora
local, que `HoraLocalAdmin` convierte a UTC según RN-06) y **motivo obligatorio**. Si la
corrección dejaría datos incoherentes, se vuelve al formulario con el motivo del rechazo
(RN-10). Los avisos de cambio de hora («esa hora no existe el 29/03», «se ha tomado la
primera 02:30 del 25/10») salen junto al campo.

---

## Historial de cambios

| Fecha | Cambio |
|---|---|
| 22/11/2026 | Borrador de los apartados 1 a 6: decisiones, arquitectura, modelo de datos, trazabilidad, concurrencia y configuración. |
| 22/11/2026 | D-01 aprobada: API HTTP directa en lugar de TelegramBots. Se añade el apartado 2.5 y se quitan las dependencias de TelegramBots. |
| 22/11/2026 | Apartados 1 a 6 aprobados (incluidas D-09 y D-12). El diagrama de capas pasa a un SVG compartido con la memoria. |
| 22/11/2026 | Revisión SDD: errores pasajeros, permanentes y al responder en 2.5 (cumple RF-06); excepción de RN-08 según la decisión P-14 de la especificación. |
| 24/11/2026 | Apartados 7 (flujo del bot) y 8 (pantallas del panel), con las decisiones D-14 a D-21. Aprobados el mismo día. Dos de ellas se anotan en la especificación (P-15 y P-16). |
| 24/11/2026 | Al implementar T-03 y T-04: los permisos de D-07 se reparten entre `db/crear-usuarios.sql` y la migración `V2__permisos_aplicacion.sql`. |
| 24/11/2026 | D-22: entidades relacionadas por id e inmutables donde corresponde (T-05). |
| 01/12/2026 | Al probar CE-05 en Excel: la duración del CSV pasa de h:mm a h:mm:ss, porque truncar cada tramo a minutos hacía que la suma no cuadrara con el total del panel (P-10 de la especificación). |
| 30/11/2026 | Al implementar T-34 a T-36: D-26; `/historial` muestra solo los días con fichajes; `CanalMensajeria` gana `avisarTramoPendiente`; el menú del panel lleva «Exportar» y «Registro». |
| 30/11/2026 | Al implementar T-23 a T-33: `AdministradorDetalles` lleva la empresa y su zona horaria; el puerto `CanalMensajeria` recibe un `AvisoCorreccion` y el texto lo redacta `CanalTelegram`; D-25. |
| 26/11/2026 | Al implementar T-14 a T-21: `BotTelegram.procesar` guarda en una transacción y devuelve la respuesta (`MensajeSaliente`); `BucleSondeo` la envía, de modo que un fallo al enviar no deshace lo guardado (2.5). |
| 26/11/2026 | D-24 y aviso de tramos pendientes en el listado de fichajes (HU-05.4, P-17 de la especificación), aprobado por el alumno. |
| 26/11/2026 | Al implementar T-11 a T-13: D-23 (ventana de medio año para las reglas, primero 31 días); `FichajesVigentes` y `ResultadoFichar` en `aplicacion`. `MensajesDuplicados` anota con `persist`, no con `save`. |
| 25/11/2026 | Al implementar T-09 y T-10: `ReglasFichaje.decidir` ya no recibe la hora actual, porque evalúa los tramos a la hora del mensaje (RN-07); los fichajes del mismo instante se ordenan por identificador. Se actualizan el diagrama de 2.4 y el apartado de cálculo de jornadas. |
