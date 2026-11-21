# Planificación de FichajeApp

Lista de tareas del proyecto. Las **fechas de cada fase son las de GitHub
Projects** (las de las capturas del apartado 8.2 de la memoria). Las fechas de
cada tarea son orientativas y encajan dentro de su fase. Algunas fases se
solapan: las pruebas empiezan mientras se implementa y la documentación va en
paralelo a todo el proyecto.

- **Inicio:** 21/11/2026
- **Fin de las fases:** 03/12/2026
- **Fecha límite oficial:** 14/01/2027 (del 04/12 al 14/01 queda como margen)
- **Punto de control:** 27/11/2026. Si para ese día el núcleo no guarda fichajes en la base de datos con sus tests, se recorta el panel a solo consulta y exportación, y las correcciones pasan a «Trabajos futuros».

## Resumen por fases (igual que en GitHub Projects)

| Fase | Inicio | Fin | Duración |
|---|---|---|---|
| 1. Análisis | 21/11 | 21/11 | 1 día |
| 2. Diseño | 22/11 | 23/11 | 2 días |
| 3. Implementación | 24/11 | 01/12 | 8 días |
| 4. Pruebas | 26/11 | 02/12 | 7 días |
| 5. Documentación (en paralelo) | 21/11 | 03/12 | todo el proyecto |
| 6. Despliegue y evaluación | 02/12 | 03/12 | 2 días |

## Tareas

### Fase 1. Análisis (21/11)

| Tarea | Inicio | Fin |
|---|---|---|
| Describir el problema y el contexto (introducción, origen de la idea, justificación) | 21/11 | 21/11 |
| Estudiar el registro de jornada (art. 34.9 ET y art. 14 de la Ley 10/2021) | 21/11 | 21/11 |
| Definir los requisitos funcionales (bot y panel) | 21/11 | 21/11 |
| Definir los roles (empleado y administrador) y los casos de uso | 21/11 | 21/11 |
| Hacer un tutorial básico de Spring Boot | 21/11 | 21/11 |

### Fase 2. Diseño (22/11 – 23/11)

| Tarea | Inicio | Fin |
|---|---|---|
| Diseñar el diagrama entidad-relación (empresas, empleados, vínculos, fichajes, correcciones, administradores) | 22/11 | 22/11 |
| Definir la arquitectura (paquetes `dominio`, `aplicacion`, `infraestructura`) | 22/11 | 22/11 |
| Diseñar el flujo de conversación del bot (vincular, fichar, consultar) | 23/11 | 23/11 |
| Bocetar las pantallas del panel y el flujo de navegación | 23/11 | 23/11 |

### Fase 3. Implementación (24/11 – 01/12)

| Tarea | Inicio | Fin |
|---|---|---|
| Crear el esqueleto Spring Boot 4.1.3 y las migraciones Flyway con el esquema | 24/11 | 24/11 |
| Programar el núcleo: fichajes como eventos y cálculo de jornadas | 25/11 | 27/11 |
| Reglas de negocio: doble entrada, jornada abierta («pendiente de salida») | 25/11 | 27/11 |
| Tests JUnit del núcleo | 25/11 | 27/11 |
| **Punto de control (27/11): fichajes guardándose en la base de datos con tests** | 27/11 | 27/11 |
| Bot de Telegram: vincular cuenta con código (caduca, un solo uso, solo chat privado) | 28/11 | 28/11 |
| Bot de Telegram: fichar entrada y salida con botones, consultar horas de hoy y de la semana | 28/11 | 29/11 |
| Bot de Telegram: protección frente a actualizaciones duplicadas (`update_id`) | 29/11 | 29/11 |
| Panel: login de administrador con Spring Security | 30/11 | 30/11 |
| Panel: gestión de empleados y generación del código de vinculación | 30/11 | 30/11 |
| Panel: listado y filtro de fichajes | 30/11 | 01/12 |
| Panel: correcciones con motivo y historial, y aviso al empleado por el bot | 01/12 | 01/12 |
| Panel: exportación a CSV por fechas | 01/12 | 01/12 |
| Aislamiento por empresa en todas las consultas | 30/11 | 01/12 |

### Fase 4. Pruebas (26/11 – 02/12)

| Tarea | Inicio | Fin |
|---|---|---|
| Redactar los casos de prueba (como la tabla de la memoria de ejemplo) | 26/11 | 26/11 |
| Pruebas funcionales del bot y del panel | 30/11 | 02/12 |
| Prueba de aislamiento con dos empresas ficticias | 01/12 | 01/12 |
| Pruebas de jornada que cruza la medianoche y de cambio de hora | 02/12 | 02/12 |
| Documentar errores encontrados y soluciones aplicadas | 26/11 | 02/12 |
| Capturas de evidencias | 01/12 | 02/12 |

### Fase 5. Documentación (21/11 – 03/12)

| Tarea | Inicio | Fin |
|---|---|---|
| Ir redactando la memoria en paralelo a cada fase | 21/11 | 02/12 |
| Capturas del código más relevante con su explicación (apartado 10) | 28/11 | 02/12 |
| Preparar el anexo con el código fuente (o archivo aparte) | 02/12 | 02/12 |
| Conclusiones, trabajos futuros y bibliografía | 02/12 | 03/12 |
| Resumen, abstract y agradecimientos | 03/12 | 03/12 |
| Revisión final y maquetación | 03/12 | 03/12 |

### Fase 6. Despliegue y evaluación (02/12 – 03/12)

| Tarea | Inicio | Fin |
|---|---|---|
| Ensayar la demo completa (bot en el móvil y panel en el PC) | 02/12 | 02/12 |
| Evaluar el grado de cumplimiento de los objetivos | 03/12 | 03/12 |
| Versión final lista para entregar | 03/12 | 03/12 |

### Margen (04/12 – 14/01)

Retoques, corrección de la memoria y preparación de la defensa.

## Cómo está montado en GitHub Projects

- Cada fase es una issue del repositorio (#3 a #8) con fecha de inicio (*Start date*) y de fin (*Target date*).
- Vistas: **Backlog** (tabla agrupada por fase) y **Monthly roadmap** (cronograma). Son las dos capturas del apartado 8.2 de la memoria.
- Mueve las tarjetas a *Hecho* según avances; la captura final sirve de evidencia.
