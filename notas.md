# Notas del proyecto FichajeApp

Anotaciones de trabajo para redactar la memoria (sobre todo el apartado
**9. Herramientas y Tecnologías Utilizadas** y el **13. Bibliografía**).
La plantilla pide explicar la **función** de cada herramienta, no solo nombrarla.

Estados: ✅ usada · 📌 decidida (aún sin usar) · ❓ por confirmar

---

## Herramientas y tecnologías

### Control de versiones y gestión

| Herramienta | Estado | Función en el proyecto |
|---|---|---|
| Git | ✅ | Control de versiones del código y de la documentación. |
| GitHub (repositorio privado `FichajeApp`) | ✅ | Alojamiento remoto del repositorio y copia de seguridad del código. Creado el 20/11/2026. |
| GitHub Projects | ❓ | Tablero de tareas y cronograma (equivalente a Trello, válido para el apartado 8.2 Planificación). |

### Asistencia y entorno de desarrollo

| Herramienta | Estado | Función en el proyecto |
|---|---|---|
| Claude Code (entorno en la nube de Anthropic) | ✅ | Asistente de IA usado para debatir la arquitectura, comparar alternativas tecnológicas y configurar el entorno de desarrollo en la nube. |
| Entorno en la nube "FichajeApp" (contenedor Ubuntu 24.04) | ✅ | Entorno aislado donde se clona el repositorio y se prueban las instalaciones (Java, Maven, MySQL). Creado el 20/11/2026. |
| IDE local (IntelliJ IDEA / VS Code) | ❓ | Edición y depuración del código en el PC. |

### Lenguajes y frameworks

| Herramienta | Estado | Función en el proyecto |
|---|---|---|
| Java 21 (OpenJDK) | 📌 | Lenguaje principal de toda la aplicación (núcleo, bot y panel). |
| Maven 3.9 | 📌 | Gestión de dependencias y construcción del proyecto. |
| Spring Boot 4.1.3 | 📌 | Framework base: configuración, inyección de dependencias y servidor web integrado. Se fija la 4.1.3 (estable) en lugar de la 4.2.0 (recién publicada). |
| Spring Data JPA | 📌 | Acceso a la base de datos mediante entidades y repositorios. |
| Spring Security | 📌 | Login del administrador y control de permisos (cada administrador solo ve su empresa). |
| Thymeleaf | 📌 | Plantillas HTML del panel de administración, renderizadas en el servidor. |
| Flyway | 📌 | Migraciones de la base de datos: el esquema queda versionado en archivos SQL. |

### Canal de mensajería

| Herramienta | Estado | Función en el proyecto |
|---|---|---|
| Telegram Bot API (long polling) | 📌 | Canal por el que el empleado ficha entrada y salida. Long polling permite hacer la demo desde el PC sin publicar una URL. |
| TelegramBots (módulos sin Spring) **o** API HTTP directa | ❓ | Comunicación con Telegram desde un adaptador aislado. El starter para Spring de TelegramBots declara Spring Boot 3.5.5, por eso no se usa. |

### Base de datos

| Herramienta | Estado | Función en el proyecto |
|---|---|---|
| MySQL 8 | 📌 | Base de datos relacional (empresas, empleados, fichajes, correcciones…). Probada su instalación (8.0.46) en el entorno en la nube el 20/11/2026. |

### Pruebas

| Herramienta | Estado | Función en el proyecto |
|---|---|---|
| JUnit 5 | 📌 | Pruebas automáticas de las reglas de negocio (doble entrada, actualización duplicada de Telegram, jornada abierta, medianoche, cambio de hora). |
| Spring Boot Test + MySQL real | 📌 | Pruebas de integración, incluida la prueba de aislamiento entre dos empresas ficticias. |

---

## Fuentes consultadas (para la Bibliografía)

| Fuente | Para qué se consultó | Fecha |
|---|---|---|
| Documentación de Spring Boot — https://docs.spring.io/spring-boot/ | Versiones disponibles (4.2.0 y 4.1.3). | 20/11/2026 |
| Maven Central — https://repo.maven.apache.org/maven2/ | Versiones de Spring Boot, TelegramBots y dependencias gestionadas. | 20/11/2026 |
| `pom.xml` del starter de TelegramBots — https://github.com/rubenlagus/TelegramBots | Compatibilidad del starter con Spring Boot (declara 3.5.5). | 20/11/2026 |
| Telegram Bot API — https://core.telegram.org/bots/api | Funcionamiento del bot, long polling y actualizaciones. | 20/11/2026 |
| Estatuto de los Trabajadores, art. 34.9 — https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430#a34 | Requisitos del registro de jornada (inicio y fin diarios, conservación 4 años, acceso de trabajadores, representantes e Inspección). | 20/11/2026 |
| Plantilla de memoria y memoria de ejemplo (Campus Digitech) | Estructura y nivel esperado de la memoria. | 20/11/2026 |

---

## Entrega

- **El código fuente se puede entregar como anexo o como archivo aparte** (no hace falta pegarlo entero en la memoria). Indicado por el alumno el 20/11/2026.
- En el apartado **10. Desarrollo del Proyecto** la plantilla pide capturas de las partes **más relevantes** del código con la explicación de su lógica; el resto del código va en el anexo o en el archivo aparte.
- ❓ Por confirmar con el tutor: formato de la entrega del código (ZIP, enlace al repositorio de GitHub, o anexo dentro del PDF) y fecha límite (14/01/2027; objetivo de entrega: finales de diciembre).

---

## Errores e incidencias (para el apartado 11: Pruebas y Resultados)

La plantilla pide: errores encontrados y soluciones aplicadas. Se apuntan aquí según aparecen.
Estados: ✅ resuelto · ⏳ pendiente · ⚠️ vigilar

### Fase de preparación y diseño (20/11/2026)

| Nº | Error / incidencia | Causa | Solución aplicada | Estado |
|---|---|---|---|---|
| 1 | `gh repo create` devolvió **HTTP 403** al intentar crear el repositorio desde el entorno en la nube. | La sesión solo puede operar sobre repositorios ya existentes; no puede crear repos nuevos en la cuenta. | El repositorio se creó a mano en github.com y después se conectó a la sesión. | ✅ |
| 2 | `gh auth status` indicaba que el token `GH_TOKEN` era inválido. | El token del entorno no sirve para la API general de GitHub. Las operaciones del repositorio se hacen por la vía que ofrece la sesión. | No hace falta acción: el git del repo funciona (clone y push correctos). | ✅ |
| 3 | `git rev-parse HEAD` falló tras clonar el repositorio. | El repositorio estaba vacío (sin ningún commit), por lo que `HEAD` no existe todavía. | No era un fallo: se creó la rama `main` y el primer commit con `notas.md`. | ✅ |
| 4 | El starter de **TelegramBots** (`telegrambots-springboot-longpolling-starter` 10.3.0) declara **Spring Boot 3.5.5**, pero se quiere usar Spring Boot 4.1.3. | El starter no está actualizado a Spring Boot 4. | No se usa el starter. Pendiente de decidir entre los módulos de TelegramBots sin Spring o la API HTTP directa (ver «Herramientas»). | ⏳ |
| 5 | Maven Central devolvió **HTTP 429** al comprobar `spring-boot-starter-validation`. | Límite de peticiones de Maven Central (error transitorio); no significa que el artefacto no exista. | Pendiente de repetir la comprobación al crear el `pom.xml`. | ⏳ |
| 6 | El **token del bot de Telegram** va dentro de la URL de cada llamada (`api.telegram.org/bot<TOKEN>/...`), y el mecanismo de secretos del entorno en la nube solo inyecta credenciales en cabeceras. | Diseño de la API de Telegram frente a las limitaciones del entorno. | El bot real se ejecutará en el PC con el token en un `.env` que **no se sube** al repositorio (incluirlo en `.gitignore`). En la nube solo tests, con el bot desactivado. | ⚠️ |

### Errores de planteamiento corregidos

| Nº | Error | Corrección |
|---|---|---|
| 7 | Se escribió «así se cumple el registro de jornada». Es una afirmación de cumplimiento legal que el software por sí solo no puede garantizar (art. 34.9 ET). | La memoria dirá: «El historial permite reconstruir cada fichaje y sus correcciones». ✅ |
| 8 | En el caso de la demo se decía que «ambos pueden ver qué ocurrió», pero el empleado no tiene acceso al panel web en el MVP. | El bot avisará al empleado cuando se corrija un fichaje y tendrá un comando para consultar su historial. ⏳ (por implementar) |

### Incidencia de proceso

| Nº | Incidencia | Resolución |
|---|---|---|
| 9 | Se instaló MySQL en el contenedor de la nube y se crearon carpetas del proyecto antes de que se hubiera cerrado el debate de arquitectura. | Se borraron las carpetas vacías (el repositorio no quedó afectado). MySQL solo existe en el contenedor temporal de esa sesión. Desde entonces no se instala ni se crea nada hasta cerrar las decisiones. ✅ |

### Errores previstos (ya cubiertos en el diseño de pruebas)

Casos que dieron problemas en la memoria de ejemplo o en bots reales; se probarán desde el principio:

- Desfase de zona horaria (ejemplo: reservas que caían al día siguiente): se guarda en UTC y se muestra en Europe/Madrid.
- Pulsar «Entrada» dos veces seguidas.
- Recibir dos veces la misma actualización de Telegram (restricción única sobre `update_id`).
- Jornada abierta sin salida («pendiente de salida»).
- Jornadas que cruzan la medianoche y cambio de hora (marzo y octubre).
- Un administrador consultando o corrigiendo datos de otra empresa (prueba con dos empresas ficticias).
