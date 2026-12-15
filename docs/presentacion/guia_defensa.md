# Guía para defender el código

Para estudiar, no para leer en la defensa. La condición de la tutora: usar IA está bien si
entiendes el código y sabes explicar y defender lo que has desarrollado.

**Cómo usarla:** abre cada archivo en VS Code, explícalo en voz alta sin mirar y después
comprueba. Si algo no te sale, eso es lo que hay que repasar. Las rutas parten de
`src/main/java/es/fichajeapp/`.

## 1. El recorrido que tienes que saber de memoria

Un empleado pulsa «Entrada»:

1. `infraestructura/telegram/BucleSondeo.java:101` `vuelta()` pide los mensajes con `getUpdates`.
2. `BucleSondeo.java:136` `atender()` llama a `bot.procesar(...)`.
3. `infraestructura/telegram/BotTelegram.java:85` `procesar()` abre la transacción, descarta repetidos,
   comprueba que el chat es privado e interpreta la orden.
4. `aplicacion/FicharServicio.java:71` `fichar()` se une a esa transacción; `atender()` (línea 81)
   busca la vinculación, bloquea al empleado y carga sus fichajes.
5. `dominio/fichaje/ReglasFichaje.java:11` `decidir()` dice si se acepta y por qué.
6. Si se acepta, se guarda el fichaje. Después se anota el mensaje y termina la transacción.
7. `BucleSondeo.java:153` avanza el `offset` y en la 155 envía la respuesta.
8. El siguiente `getUpdates(offset)` confirma a Telegram que puede olvidar el mensaje.

## 2. Lo que hay que saber de cada clase

| Clase | Qué hace | El porqué que te pueden pedir |
|---|---|---|
| `dominio/fichaje/CalculadoraJornadas` | Ordena los fichajes, empareja entradas y salidas y agrupa por día | Ordena por instante y después por id: Telegram da la hora en segundos y puede haber dos iguales |
| `dominio/fichaje/Tramo` | Una entrada con su salida, su estado y su duración | Es un `record` inmutable. `> 0` y no `>= 0`: a las 16 horas exactas aún se puede fichar la salida |
| `dominio/fichaje/ReglasFichaje` | Acepta o rechaza | Devuelve un motivo: rechazar una doble entrada es un caso normal, no una excepción |
| `aplicacion/FicharServicio` | Une reglas y base de datos | Ventana de medio año (D-23) para no cargar todos los fichajes |
| `aplicacion/MensajesDuplicados` | Cada mensaje, una vez | `persist` falla si la clave existe; `save` haría un merge. `MANDATORY` obliga a que ya haya transacción |
| `aplicacion/FichajesVigentes` | La hora que vale tras las correcciones | El original no se toca: se recalcula al leer |
| `aplicacion/CorreccionServicio` | Añadir, cambiar la hora o anular | El aviso se envía en `afterCommit`: si la corrección no se guarda, no se avisa |
| `dominio/correccion/ValidadorCorreccion` | Que la corrección sea coherente | Rechaza la que añade un problema, no la que deja uno que ya estaba |
| `dominio/correccion/HoraLocalAdmin` | Hora local a instante | `getValidOffsets`: 0 desfases, la hora no existe; 2, existe dos veces |
| `dominio/vinculacion/GeneradorCodigo` | Códigos de 8 caracteres | `SecureRandom`, sin 0/O ni 1/I, y solo se guarda el hash SHA-256 |
| `infraestructura/telegram/ClienteTelegram` | Llamadas HTTP | Quita el token de los errores, porque va en la URL |
| `infraestructura/seguridad/SeguridadConfig` | Todo exige sesión salvo `/login`, `/css/**` y `/error` | CSRF está activo por defecto en Spring Security |
| `aplicacion/puertos/CanalMensajeria` | Interfaz para avisar al empleado | Otro canal sería otra implementación |

## 3. Preguntas difíciles

**¿Por qué dos `@Transactional`, en `BotTelegram` y en `FicharServicio`?** La propagación por
defecto es `REQUIRED`: el segundo se une a la transacción del primero. El servicio la conserva
para poder usarse y probarse solo.

**¿La capa `aplicacion` es independiente de la infraestructura?** No del todo: usa los
repositorios y las entidades JPA. Sí lo es de Telegram, y `dominio` no depende de Spring ni de
JPA. Es una decisión: lo que puede cambiar es el canal, no la base de datos.

**¿Qué pasa si se cae justo después de guardar?** Telegram reenvía el mensaje y
`mensaje_procesado` lo descarta. El fichaje está, pero el empleado se queda sin confirmación.

**¿Y si MySQL está parado?** `esPasajero` lo detecta, no avanza el `offset` y reintenta
esperando cada vez más, hasta 30 segundos.

**¿Puede haber dos copias del bot?** No: Telegram responde 409 y la aplicación espera 30 segundos.
Para repartir carga haría falta webhook.

**¿Cómo evita MySQL que una cuenta esté en dos empleados?** Con una columna calculada que solo
tiene valor si la vinculación está activa, y un índice único encima (`V1__esquema.sql:58`). Un
índice único admite varios `NULL`, por eso se puede volver a vincular.

**¿SHA-256 para el código y BCrypt para la contraseña?** El código es aleatorio, de un solo uso,
dura 24 horas y tiene límite de intentos, y hay que buscarlo por su hash. La contraseña la elige
una persona y dura: necesita un hash lento y con sal.

**¿Y la inyección SQL?** Todas las consultas van con parámetros, de Spring Data o JPQL.

**¿Qué mejorarías?** Reenviar la confirmación perdida. Y el «16 horas» está como constante en
`Tramo.java:11`, pero también escrito en dos textos del bot (`CanalTelegram.java:43` y
`BotTelegram.java:195`): si cambia, hay que cambiar los tres.

## 4. Experimentos (hazlos en una copia del proyecto, sin subirlos)

Antes de ejecutar, di qué prueba va a fallar y por qué. Los dos primeros se comprobaron el
03/12 con las 82 pruebas unitarias: `mvn test -Dtest='*Test'`.

1. Cambia 16 por 12 en `Tramo.java:11`.
   Fallan 2: `aceptaLaSalidaConDieciseisHorasExactas` y
   `elTramoSigueEnCursoConDieciseisHorasYQuedaPendienteUnSegundoDespues`.
2. Cambia `if (entradaAbierta.isPresent())` por `if (false)` en `ReglasFichaje.java:18`.
   Falla 1: `rechazaLaDobleEntradaYDevuelveLaHoraAbierta`.
3. En `EmpleadosServicio.java:50`, cambia `findByIdAndEmpresaId(empleadoId, empresaId)` por
   `findById(empleadoId)` y pasa `AislamientoIT` (necesita MySQL). Razona qué debería fallar
   antes de mirarlo. (Sin comprobar.)

## 5. La IA

Cuenta la verdad, con tus palabras. El repositorio es público y en el historial se ve qué
commits son de Claude, así que lo que digas tiene que cuadrar con eso y con la memoria.

- Para qué la usé:
- Qué decidí yo:
- Qué cambié o rechacé de lo que propuso:
- Qué fallo encontré yo:
- Qué he aprendido que antes no sabía:

## 6. Chuleta del simulacro (14/12)

La defensa es ante una sola persona, la tutora: hablarle de tú y en singular.

Respuestas repasadas en voz alta. Dilas con tus palabras, no de memoria literal.

**¿Cómo has usado la IA?** Claude Code me sirvió para debatir la arquitectura y ver qué
alternativas había, para generar el código y para guiarme en las pruebas. La idea, los
requisitos, guiar la especificación y las decisiones, y probar con cuentas reales buscando
fallos (el «S.L..», el CSV en Excel) los hice yo. Lo que genera la IA lo he revisado y
probado, y sé explicar cada parte. *(Prepara también: ¿qué le corregiste? ¿qué has aprendido?)*

**¿Por qué las reglas no saben que existe Telegram?** Son Java puro, sin Telegram ni base de
datos. Para pasar a WhatsApp o Slack solo escribo la parte que habla con ese canal, y las
reglas se prueban sin arrancar nada.

**¿Qué pasa al corregir un fichaje?** El original no se toca nunca. La corrección es una fila
nueva en `correccion`: qué fichaje, hora de antes y de después, quién, cuándo y por qué (el
motivo es obligatorio). La ley pide un registro fiable: se puede corregir, pero todo deja rastro.

**Mensaje repetido de Telegram.** Cada mensaje trae un identificador; se apunta en
`mensaje_procesado` en la misma transacción que el fichaje. Si vuelve, se ignora. *Ojo:* si el
empleado pulsa Entrada dos veces son dos mensajes distintos: eso es la regla de doble entrada.

**Cambio de hora y olvido (son dos cosas).** Guardo el instante en UTC (`Instant`) y resto: la
noche de marzo da 7 h y la de octubre 9 h, que es lo real. Aparte, si una entrada lleva más de
16 h abierta, queda pendiente, suma 0 y la salida la pone el administrador.

**Empleado de otra empresa en la URL.** La empresa sale de la sesión, nunca del navegador, y
todas las consultas filtran por ella. Sale 404, igual que si no existiera: un 403 confirmaría
que existe.

**Unitaria o de integración.** Las unitarias (82) prueban las reglas solas, sin base de datos:
la pieza en el banco. Las de integración (128) arrancan Spring con un MySQL real: el coche montado.

**¿Y si ficha un compañero por otro?** Limitación conocida y dejada fuera a propósito. Se podría
resolver con GPS o biometría, pero la biometría es un dato especialmente protegido por el RGPD.

**¿Por qué no hay demo en directo?** (Desde el 15/12 no hay demo: las diapositivas 13 a 15 enseñan el ensayo del 02/12.) Preferí enseñar el ensayo completo con capturas reales: en una llamada de Teams una demo depende de la red, de Telegram y de tenerlo todo arrancado, y así aprovecho el tiempo para explicar el código. El ensayo está contado en la memoria, en la Fase 6.

**¿Por qué Telegram y no WhatsApp?** API gratuita y bot en minutos con BotFather (WhatsApp
cobra por mensaje y pide cuenta de empresa verificada); long polling, así que funciona en mi PC
sin publicar nada en Internet; además, ya lo conocía bien; y añadir WhatsApp sería otra pieza de infraestructura.

**¿Por qué sin librería de Telegram?** La librería confirma el mensaje a Telegram antes de que
yo lo guarde: si la app falla en ese momento, el fichaje se pierde. Yo guardo primero y confirmo
después (avanzar el `offset`). Además, tres dependencias menos, y su integración con Spring era
para la 3.5, no la 4.1.3.

**¿Qué es una transacción?** Todo o nada, como una transferencia bancaria. Al fichar, guardo el
fichaje y apunto el mensaje en la misma transacción: ni duplicados ni perdidos. Dentro, bloqueo
al empleado (`FOR UPDATE`) para que no se cruce con una corrección del panel.

**¿Por qué dos usuarios de MySQL?** `fichajeapp_migra` lo usa Flyway para crear las tablas;
`fichajeapp` es el de la aplicación, con permisos mínimos: en fichajes y correcciones solo
insertar, y no puede borrar nada. Aunque el código fallara, MySQL no deja reescribir un
fichaje (`PermisosBaseDatosIT`). Es el principio de mínimo privilegio.

**¿Qué es Spring Boot?** Un framework de Java para aplicaciones de servidor (no es la base de
datos: esa es MySQL). Es el estándar y lo practicamos en clase. Me dio hecho el panel
(Spring MVC y Thymeleaf), el login (Spring Security), el acceso a MySQL (Spring Data JPA) y las
transacciones, y así me centré en las reglas.

**¿Qué hace Flyway?** Crea y actualiza las tablas con scripts SQL numerados (V1, V2…); al
arrancar aplica los que falten. La base de datos queda versionada como el código.

**¿Qué es SDD y te sirvió?** Primero se especifica qué tiene que hacer la aplicación y por qué
(sin tecnología), después el cómo en un plan técnico, luego las tareas y al final el código.
Resolví 13 dudas antes de programar (olvidar la salida, turnos de medianoche), cada requisito
tiene su tarea y su prueba, y terminé en plazo.
