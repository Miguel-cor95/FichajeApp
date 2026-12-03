# Notas del proyecto FichajeApp

Anotaciones de trabajo para redactar la memoria (sobre todo el apartado
**9. Herramientas y Tecnologías Utilizadas** y el **13. Bibliografía**).
La plantilla pide explicar la **función** de cada herramienta, no solo nombrarla.

Estados: ✅ usada · 📌 decidida (aún sin usar) · ❓ por confirmar

---

## Origen de la idea (apartado 1.1 de la memoria)

- Inspirada en el **teletrabajo**: la jornada suele empezar con un mensaje por **Teams** o **WhatsApp** ("buenos días, empiezo"), que no queda como registro horario. La idea es fichar con ese mismo gesto.
- Según el alumno, Teams y WhatsApp son las más usadas en España; Telegram y Slack, en menor medida.
- Datos que lo apoyan:
  - WhatsApp: 94 % de penetración mensual entre internautas (IAB Spain, Estudio de Redes Sociales 2026).
  - Teletrabajo: 1 de cada 4 ocupados teletrabaja, 19 % híbrido y 6 % remoto (VI Radiografía del Teletrabajo de InfoJobs, 2026, vía MuyPymes).
  - Ley 10/2021 de trabajo a distancia, art. 14: el registro horario también es obligatorio en teletrabajo (inicio y fin de jornada).
- Teams y Slack en España (03/12/2026, fuentes que encontró el alumno, comprobadas en el original): IDC, Telefónica Empresas y Microsoft, 2024, 79 % de 800 empresas medianas y grandes usa plataformas como Teams o Zoom (Servimedia); ECIC 2024, p. 39, Teams 58,8 % y Slack 11,7 % en España, con muestra muy pequeña (3,8 % de 626; los porcentajes encajan con unas 17 respuestas a esa pregunta).

---

## Metodología (apartado 8.1 de la memoria)

- 📌 **Spec-Driven Development (SDD)**, elegida por el alumno el 21/11/2026: primero se especifica qué hace la aplicación, después cómo, y solo entonces se programa.
- Los documentos están en `specs/`: constitución (principios), especificación (historias, requisitos y reglas), plan técnico y tareas. El estado de cada uno, en `specs/README.md`.
- ✅ 21/11/2026: constitución y especificación 001 aprobadas. Las 13 decisiones tomadas al pulirla están en el apartado 11 de `specs/001-fichaje-mvp/especificacion.md`.
- ✅ 21/11/2026: revisión de seguridad. Se añaden RF-21, RF-22, RN-16 y RN-17 a la especificación, el art. XIII (programación segura) a la constitución y las limitaciones conocidas al apartado 6 de la memoria.
- ❓ Fuente para la bibliografía: pendiente.

---

## Herramientas y tecnologías

### Control de versiones y gestión

| Herramienta | Estado | Función en el proyecto |
|---|---|---|
| Git | ✅ | Control de versiones del código y de la documentación. |
| GitHub (repositorio privado `FichajeApp`) | ✅ | Alojamiento remoto del repositorio y copia de seguridad del código. Creado el 20/11/2026. |
| GitHub Projects | 📌 | Tablero de tareas y cronograma del proyecto (equivalente a Trello, válido para el apartado 8.2 Planificación). Se usará para la captura del cronograma de la memoria. |

### Asistencia y entorno de desarrollo

| Herramienta | Estado | Función en el proyecto |
|---|---|---|
| Claude Code (entorno en la nube de Anthropic) | ✅ | Asistente de IA usado como apoyo durante todo el proyecto: para debatir la arquitectura y las alternativas, para hacer gran parte del código, de las pruebas y de la documentación, y para configurar el entorno de desarrollo en la nube. |
| Entorno en la nube "FichajeApp" (contenedor Ubuntu 24.04) | ✅ | Entorno aislado donde se clona el repositorio y se prueban las instalaciones (Java, Maven, MySQL). Creado el 20/11/2026. |
| Visual Studio Code (con extensiones de Java y Spring Boot) | 📌 | Editor para escribir, ejecutar y depurar el código en el PC. |
| Mermaid | ✅ | Diagramas como texto dentro de los documentos de `specs/` (secuencia y modelo de datos completo); GitHub los muestra directamente. |
| SVG + Playwright (Chromium) | ✅ | Los diagramas de la memoria (capas y entidad-relación) se dibujan en SVG y se convierten a PNG con `docs/memoria/generar_diagramas.js`, para que se lean bien en una página A4. |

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
| `RestClient` de Spring (llamadas directas a la API HTTP) | 📌 | Comunicación con Telegram desde un adaptador aislado (`getUpdates`, `sendMessage`, `setMyCommands`). Decidido el 22/11/2026 frente a la librería TelegramBots: así la aplicación confirma cada mensaje a Telegram solo después de guardarlo (no se pierden fichajes si se cae), no añade dependencias y controla que el token no salga en los logs. TelegramBots 10.3.0 confirma los mensajes antes de procesarlos y añade OkHttp, Kotlin y una segunda versión de Jackson; su starter para Spring declara Spring Boot 3.5.5. |
| @BotFather | 📌 | Bot oficial de Telegram para crear el bot de FichajeApp y obtener su token (que va en `.env`). Se usa antes del 27/11/2026. |

### Canales futuros (línea futura, apartado 12.2 de la memoria)

Comprobado el 20/11/2026:

| Canal | ¿De pago? | Detalle |
|---|---|---|
| Slack | No | Espacio gratuito: hasta 10 apps. Socket Mode evita publicar una URL (como el long polling). |
| Microsoft Teams | La API no | Canal estándar gratuito en Azure AI Bot Service. Barrera: hace falta una organización de Microsoft 365 con subida de apps propias activada; el sandbox gratuito (M365 Developer Program) solo para suscriptores de Visual Studio Pro/Enterprise o socios. Necesita URL pública HTTPS. |
| WhatsApp | Sí (por mensaje) | Acceso a la Cloud API gratuito. Desde el 01/10/2026 Meta cobra los mensajes de servicio a partir de 1.000 gratis/mes por número; las plantillas (mensajes que inicia la empresa) se cobran siempre. |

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
| Código de TelegramBots 10.x (`BotSession.java`, `LongPollingSingleThreadUpdateConsumer.java`) — https://github.com/rubenlagus/TelegramBots | Cuándo confirma la librería los mensajes a Telegram (antes de procesarlos). Motivo de la decisión D-01. | 22/11/2026 |
| Estatuto de los Trabajadores, art. 34.9 — https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430#a34 | Requisitos del registro de jornada (inicio y fin diarios, conservación 4 años, acceso de trabajadores, representantes e Inspección). | 20/11/2026 |
| Meta — Pricing on the WhatsApp Business Platform — https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing | Coste de la API de WhatsApp (cambio del 01/10/2026). | 20/11/2026 |
| Microsoft — Azure AI Bot Service, Upload your custom app y M365 Developer Program (Microsoft Learn) | Coste y requisitos de acceso para un bot de Teams. | 20/11/2026 |
| Slack — Usage limits for free workspaces — https://slack.com/help/articles/115002422943 | Límites del plan gratuito de Slack. | 20/11/2026 |
| Ley 10/2021, de trabajo a distancia, art. 14 — https://www.boe.es/buscar/act.php?id=BOE-A-2021-11472 | Registro horario en teletrabajo. | 20/11/2026 |
| IAB Spain — Estudio de Redes Sociales 2026 — https://iabspain.es/iab-spain-presenta-estudio-rrss-2026/ | Uso de WhatsApp en España (94 %). | 20/11/2026 |
| MuyPymes (datos de InfoJobs) — https://www.muypymes.com/2026/09/24/importante-teletrabajo-espana | Porcentaje de teletrabajo en España (25 %). | 20/11/2026 |
| Plantilla de memoria y memoria de ejemplo (Campus Digitech) | Estructura y nivel esperado de la memoria. | 20/11/2026 |

---

## Líneas futuras (apartado 12.2 de la memoria)

Ideas que no entran en el alcance del proyecto, pero que se pueden explicar
en la memoria como continuación. Los canales futuros (Slack, Teams, WhatsApp)
están más arriba, en «Canal de mensajería».

### Escalabilidad: base de datos y aplicación en la nube

Anotado el 20/11/2026 y revisado el 22/11/2026 con el plan técnico
(`specs/001-fichaje-mvp/plan.md`). En el proyecto la demo se hace en local. Para
pasar a producción con varias empresas:

- **Conexión configurable.** Las contraseñas de la base de datos ya se leen de
  variables de entorno (`FICHAJEAPP_DB_PASSWORD`, `FICHAJEAPP_DB_MIGRA_PASSWORD`,
  apartado 6 del plan). Para una base de datos online bastaría con leer también la
  URL y el usuario de variables de entorno (`spring.datasource.url` y `username`).
  No hay que tocar JPA, Flyway ni las entidades.
- **Dónde alojar MySQL** (opciones anotadas el 20/11/2026; precios y planes sin
  comprobar):
  - *Base de datos gestionada* (AWS RDS, Google Cloud SQL, Azure Database for
    MySQL, DigitalOcean, Aiven). El proveedor se encarga de las copias de
    seguridad, las actualizaciones y las réplicas. Es la opción preferida para escalar.
  - *VPS con Docker Compose* (aplicación + MySQL). Es más barato, pero las copias de
    seguridad, las actualizaciones y la seguridad corren por cuenta propia.
  - *Intermedio*: aplicación en un VPS o PaaS y base de datos gestionada aparte.
- **Telegram: pasar de long polling a webhook.** Con long polling solo puede
  haber una instancia de la aplicación leyendo actualizaciones. Para tener varias
  instancias detrás de un balanceador hace falta webhook (URL pública con HTTPS).
  El cambio queda limitado al adaptador `infraestructura.telegram`.
- **Multiempresa.** El diseño de tablas compartidas con `empresa_id` aguanta muchas
  empresas. Los fichajes ya tienen índice por (`empleado_id`, `instante`) y no guardan
  `empresa_id`, porque un empleado no cambia de empresa (apartado 3.2 del plan).
  Con muchos datos habría que medir los listados del panel por empresa y fechas.
- **RGPD.** Los fichajes son datos personales:
  - región de la UE;
  - contrato de encargado del tratamiento con el proveedor (art. 28 RGPD);
  - conexiones cifradas (TLS) y datos guardados cifrados.
- **Conservación de 4 años** (art. 34.9 ET). Copias de seguridad automáticas con
  esa retención y pruebas de restauración periódicas.
- **Secretos.** La contraseña de la base de datos y el token del bot van en variables
  de entorno o en un gestor de secretos, nunca en el repositorio.

---

## Entrega

- **El código fuente se puede entregar como anexo o como archivo aparte** (no hace falta pegarlo entero en la memoria). Indicado por el alumno el 20/11/2026.
- En el apartado **10. Desarrollo del Proyecto** la plantilla pide capturas de las partes **más relevantes** del código con la explicación de su lógica; el resto del código va en el anexo o en el archivo aparte.
- ❓ Por confirmar con el tutor: formato de la entrega del código (ZIP, enlace al repositorio de GitHub, o anexo dentro del PDF) y fecha límite (14/01/2027; objetivo: proyecto terminado el 03/12/2026, ver `planificacion.md`).
