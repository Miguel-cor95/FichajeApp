# Planificación de FichajeApp

Lista de tareas para montar en **GitHub Projects** (apartado 8.2 de la memoria).
Las fases son las de la plantilla (apartado 8.1). Las fechas son orientativas:
la plantilla de ejemplo indica que en la práctica algunas fases se solapan.

- **Inicio:** 21/11/2026
- **Objetivo de entrega:** 31/12/2026
- **Fecha límite oficial:** 14/01/2027 (del 1 al 14 de enero queda como margen de seguridad)
- **Punto de control:** 12/12/2026. Si para ese día el bot no guarda fichajes en la base de datos con sus tests, se recorta el panel a solo consulta y exportación, y las correcciones pasan a «Trabajos futuros».

## Resumen por fases (para el cronograma de la memoria)

| Fase | Inicio | Fin | Duración |
|---|---|---|---|
| 1. Análisis de necesidades y requisitos | 21/11 | 27/11 | 7 días |
| 2. Diseño de la solución | 28/11 | 04/12 | 7 días |
| 3. Implementación y configuración | 05/12 | 21/12 | 17 días |
| 4. Pruebas y verificación | 22/12 | 26/12 | 5 días |
| 5. Documentación (en paralelo; redacción final) | 21/11 | 31/12 | todo el proyecto |
| 6. Despliegue y evaluación | 28/12 | 31/12 | 4 días |

## Tareas

### Fase 1. Análisis (21/11 – 27/11)

| Tarea | Inicio | Fin |
|---|---|---|
| Describir el problema y el contexto (introducción, contextualización, justificación) | 21/11 | 23/11 |
| Estudiar el registro de jornada (art. 34.9 del Estatuto de los Trabajadores) | 22/11 | 24/11 |
| Definir los requisitos funcionales (bot y panel) | 24/11 | 26/11 |
| Definir los roles (empleado y administrador) y los casos de uso | 25/11 | 27/11 |
| Hacer un tutorial básico de Spring Boot | 21/11 | 27/11 |

### Fase 2. Diseño (28/11 – 04/12)

| Tarea | Inicio | Fin |
|---|---|---|
| Diseñar el diagrama entidad-relación (empresas, empleados, vínculos, fichajes, correcciones, administradores) | 28/11 | 30/11 |
| Definir la arquitectura (paquetes `dominio`, `aplicacion`, `infraestructura`) | 30/11 | 01/12 |
| Diseñar el flujo de conversación del bot (vincular, fichar, consultar) | 01/12 | 02/12 |
| Bocetar las pantallas del panel y el flujo de navegación | 02/12 | 04/12 |

### Fase 3. Implementación y configuración (05/12 – 21/12)

| Tarea | Inicio | Fin |
|---|---|---|
| Crear el esqueleto Spring Boot 4.1.3 y las migraciones Flyway con el esquema | 05/12 | 08/12 |
| Programar el núcleo: fichajes como eventos y cálculo de jornadas | 09/12 | 12/12 |
| Reglas de negocio: doble entrada, jornada abierta («pendiente de salida») | 09/12 | 12/12 |
| Tests JUnit del núcleo | 09/12 | 12/12 |
| **Punto de control (12/12): fichajes guardándose en la base de datos con tests** | 12/12 | 12/12 |
| Bot de Telegram: vincular cuenta con código (caduca, un solo uso, solo chat privado) | 13/12 | 14/12 |
| Bot de Telegram: fichar entrada y salida con botones, consultar horas de hoy y de la semana | 14/12 | 15/12 |
| Bot de Telegram: protección frente a actualizaciones duplicadas (`update_id`) | 15/12 | 16/12 |
| Panel: login de administrador con Spring Security | 17/12 | 17/12 |
| Panel: gestión de empleados y generación del código de vinculación | 17/12 | 18/12 |
| Panel: listado y filtro de fichajes | 18/12 | 19/12 |
| Panel: correcciones con motivo y historial, y aviso al empleado por el bot | 19/12 | 20/12 |
| Panel: exportación a CSV por fechas | 20/12 | 21/12 |
| Aislamiento por empresa en todas las consultas | 17/12 | 21/12 |

### Fase 4. Pruebas y verificación (22/12 – 26/12)

| Tarea | Inicio | Fin |
|---|---|---|
| Redactar los casos de prueba (como la tabla de la memoria de ejemplo) | 22/12 | 22/12 |
| Pruebas funcionales del bot y del panel | 22/12 | 24/12 |
| Prueba de aislamiento con dos empresas ficticias | 23/12 | 23/12 |
| Pruebas de jornada que cruza la medianoche y de cambio de hora | 24/12 | 24/12 |
| Documentar errores encontrados y soluciones aplicadas | 22/12 | 26/12 |
| Capturas de evidencias | 24/12 | 26/12 |

### Fase 5. Documentación (todo el proyecto; redacción final 27/12 – 31/12)

| Tarea | Inicio | Fin |
|---|---|---|
| Ir redactando la memoria en paralelo a cada fase | 21/11 | 26/12 |
| Capturas del código más relevante con su explicación (apartado 10) | 15/12 | 26/12 |
| Preparar el anexo con el código fuente (o archivo aparte) | 27/12 | 28/12 |
| Conclusiones, trabajos futuros y bibliografía | 27/12 | 29/12 |
| Resumen, abstract y agradecimientos | 29/12 | 30/12 |
| Revisión final y maquetación | 30/12 | 31/12 |

### Fase 6. Despliegue y evaluación (28/12 – 31/12)

| Tarea | Inicio | Fin |
|---|---|---|
| Ensayar la demo completa (bot en el móvil y panel en el PC) | 28/12 | 29/12 |
| Evaluar el grado de cumplimiento de los objetivos | 29/12 | 30/12 |
| Entrega | 31/12 | 31/12 |

### Margen (01/01 – 14/01)

Retoques, corrección de la memoria y preparación de la defensa. Navidad (24/12–26/12) y Nochevieja caen dentro del calendario, así que se ha dejado la fase de pruebas y la documentación como trabajo flexible en esos días.

## Cómo montarlo en GitHub Projects

1. En el repositorio, pestaña **Projects** → **New project**. Plantilla **Roadmap** o **Table**.
2. Añade los campos **Fase** (selección única), **Inicio** (fecha) y **Fin** (fecha).
3. Pega las tareas (una línea por tarea) en la vista de tabla y rellena fase y fechas.
4. Crea la vista **Roadmap**, agrupada por Fase, usando Inicio y Fin: esa es la captura para el apartado 8.2.
5. Mueve las tarjetas a *Hecho* según avances; la captura final sirve de evidencia.
