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
| GitHub Projects | 📌 | Tablero de tareas y cronograma del proyecto (equivalente a Trello, válido para el apartado 8.2 Planificación). Se usará para la captura del cronograma de la memoria. |

### Asistencia y entorno de desarrollo

| Herramienta | Estado | Función en el proyecto |
|---|---|---|
| Claude Code (entorno en la nube de Anthropic) | ✅ | Asistente de IA usado para debatir la arquitectura, comparar alternativas tecnológicas y configurar el entorno de desarrollo en la nube. |
| Entorno en la nube "FichajeApp" (contenedor Ubuntu 24.04) | ✅ | Entorno aislado donde se clona el repositorio y se prueban las instalaciones (Java, Maven, MySQL). Creado el 20/11/2026. |
| Visual Studio Code (con extensiones de Java y Spring Boot) | 📌 | Editor para escribir, ejecutar y depurar el código en el PC. |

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

## Líneas futuras

Ideas que no entran en el alcance del proyecto, pero que se pueden explicar
en la memoria como continuación.

### Escalabilidad: base de datos y aplicación en la nube

En el proyecto la demo se hace en local. Para pasar a producción con varias empresas:

- **Conexión configurable.** La URL, el usuario y la contraseña de la base de
  datos se leen de variables de entorno (`DB_URL`, `DB_USER`, `DB_PASSWORD`).
  Para pasar a una base de datos online no hay que tocar JPA, Flyway ni las
  entidades.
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
  El cambio queda limitado al adaptador de Telegram.
- **Multiempresa.** El diseño de tablas compartidas con `empresa_id` aguanta muchas
  empresas. Hay que indexar `(empresa_id, empleado_id, fecha)`.
- **RGPD.** Los fichajes son datos personales:
  - región de la UE;
  - contrato de encargado del tratamiento con el proveedor (art. 28 RGPD);
  - conexiones cifradas (TLS) y datos guardados cifrados.
- **Conservación de 4 años** (art. 34.9 ET). Copias de seguridad automáticas con
  esa retención y pruebas de restauración periódicas.
- **Secretos.** La contraseña de la base de datos y el token del bot van en variables de entorno o
  en un gestor de secretos, nunca en el repositorio.

---

## Entrega

- **El código fuente se puede entregar como anexo o como archivo aparte** (no hace falta pegarlo entero en la memoria). Indicado por el alumno el 20/11/2026.
- En el apartado **10. Desarrollo del Proyecto** la plantilla pide capturas de las partes **más relevantes** del código con la explicación de su lógica; el resto del código va en el anexo o en el archivo aparte.
- ❓ Por confirmar con el tutor: formato de la entrega del código (ZIP, enlace al repositorio de GitHub, o anexo dentro del PDF) y fecha límite (14/01/2027; objetivo de entrega: finales de diciembre).
