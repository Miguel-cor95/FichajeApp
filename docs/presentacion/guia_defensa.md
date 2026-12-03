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
