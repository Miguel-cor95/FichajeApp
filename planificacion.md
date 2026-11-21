# Planificación de FichajeApp

Plan intensivo para tener el proyecto **prácticamente terminado el domingo 29/11/2026**
(objetivo ambicioso: viernes 27/11 para el código). Organizado según la plantilla
de la memoria de Digitech: las seis fases del apartado 8.1 y, para cada día, la parte
de la memoria que se redacta.

- **Inicio:** sábado 21/11/2026
- **Código cerrado (congelación de funcionalidades):** viernes 27/11
- **Proyecto prácticamente terminado:** domingo 29/11
- **Fecha límite oficial:** 14/01/2027 → todo diciembre queda como margen para revisar y pulir
- **Dedicación estimada:** 6–8 horas al día durante 9 días
- **Punto de control: martes 24/11 por la noche.** Si los fichajes no se guardan en la base de datos con sus tests, se recorta: el panel queda en consulta + exportación y las correcciones pasan a «Trabajos futuros».

## Resumen por fases (para el cronograma del apartado 8.2)

| Fase (apartado 8.1) | Inicio | Fin | Días |
|---|---|---|---|
| 1. Análisis de necesidades y requisitos | 21/11 | 21/11 | 1 |
| 2. Diseño de la solución | 22/11 | 22/11 | 1 |
| 3. Implementación y configuración | 23/11 | 27/11 | 5 |
| 4. Pruebas y verificación | 24/11 | 28/11 | tests desde el día 24; pruebas finales el 28 |
| 5. Documentación | 21/11 | 29/11 | en paralelo todos los días |
| 6. Despliegue y evaluación | 28/11 | 29/11 | 2 |

## Plan día a día

### Sábado 21/11 — Fase 1: Análisis

| Tarea | Memoria |
|---|---|
| Montar GitHub Projects (campos Fase, Start date, Target date) y meter estas tareas | 8.2 |
| Describir problema, contexto y finalidad | 4. Introducción |
| Objetivo general y objetivos específicos | 5. Objetivos |
| Tipo de organización, usuarios, necesidades, limitaciones | 6. Contextualización |
| Por qué es necesario (registro de jornada, art. 34.9 ET) | 7. Justificación |
| Requisitos funcionales y casos de uso (empleado y administrador) | 8.1 Fase 1 |

### Domingo 22/11 — Fase 2: Diseño

| Tarea | Memoria |
|---|---|
| Diagrama entidad-relación (empresas, empleados, vínculos, fichajes, correcciones, administradores) | 10. Base de datos |
| Arquitectura: paquetes `dominio` / `aplicacion` / `infraestructura` | 10. Arquitectura |
| Flujo de conversación del bot (vincular, fichar, consultar) | 10. Interfaces |
| Bocetos de las pantallas del panel | 10. Interfaces |
| Crear el bot en @BotFather y guardar el token en `.env` (nunca en el repo) | — |
| Tutorial exprés de Spring Boot | — |
| Redactar las fases de análisis y diseño | 8.1 Fases 1 y 2 |

### Lunes 23/11 — Fase 3: Implementación (base)

| Tarea | Memoria |
|---|---|
| Esqueleto Spring Boot 4.1.3 + Maven + conexión a MySQL | 10. Configuraciones |
| Migración Flyway con el esquema de la base de datos | 10. Base de datos |
| Entidades JPA y repositorios | 10. Módulos |
| Redactar herramientas y tecnologías (a partir de `notas.md`) | 9. Herramientas |

### Martes 24/11 — Fase 3: Núcleo + Fase 4: tests

| Tarea | Memoria |
|---|---|
| Fichajes como eventos y cálculo de jornadas | 10. Lógica |
| Reglas: doble entrada, jornada abierta («pendiente de salida») | 10. Lógica |
| Tests JUnit: doble entrada, jornada abierta, medianoche, cambio de hora | 11. Pruebas |
| **Punto de control: fichajes guardándose en la base de datos con tests** | — |

### Miércoles 25/11 — Fase 3: Bot de Telegram

| Tarea | Memoria |
|---|---|
| Vincular cuenta con código (caduca, un solo uso, solo chat privado) | 10. Módulos |
| Fichar entrada y salida con botones | 10. Módulos |
| Consultar horas de hoy y de la semana | 10. Módulos |
| Protección frente a actualizaciones duplicadas (`update_id`) | 10. Lógica |

### Jueves 26/11 — Fase 3: Panel (1/2)

| Tarea | Memoria |
|---|---|
| Login de administrador con Spring Security | 10. Seguridad |
| Gestión de empleados y generación del código de vinculación | 10. Interfaces |
| Listado y filtro de fichajes | 10. Interfaces |

### Viernes 27/11 — Fase 3: Panel (2/2) · congelación del código

| Tarea | Memoria |
|---|---|
| Correcciones con motivo e historial | 10. Lógica |
| Aviso al empleado por el bot cuando se corrige un fichaje | 10. Módulos |
| Exportación a CSV por fechas | 10. Módulos |
| Aislamiento por empresa en todas las consultas | 10. Seguridad |
| **Fin del código nuevo: a partir de aquí solo se corrigen errores** | — |

### Sábado 28/11 — Fase 4: Pruebas · Fase 6: Despliegue

| Tarea | Memoria |
|---|---|
| Tabla de casos de prueba (como la memoria de ejemplo) | 11. Casos de prueba |
| Pruebas funcionales del bot y del panel | 11. Pruebas funcionales |
| Prueba de aislamiento con dos empresas ficticias | 11. Pruebas funcionales |
| Capturas de evidencias | 11. Evidencias |
| Errores encontrados y soluciones aplicadas | 11. Errores y soluciones |
| Ensayar la demo completa (bot en el móvil + panel en el PC) | 8.1 Fase 6 |

### Domingo 29/11 — Fase 5: Documentación · Fase 6: Evaluación

| Tarea | Memoria |
|---|---|
| Capturas del código más relevante con su explicación | 10. Desarrollo |
| Preparar el anexo con el código fuente (o archivo aparte) | Anexo |
| Conclusiones (cumplimiento de objetivos, dificultades) y trabajos futuros | 12 |
| Bibliografía (a partir de `notas.md`) | 13 |
| Captura final del roadmap de GitHub Projects | 8.2 |
| Resumen y abstract (se escriben al final) | 2 |
| Portada y agradecimientos | 1 y 3 |
| Revisión: que no quede texto rojo de la plantilla | — |

## Cómo montarlo en GitHub Projects

1. En la vista **Backlog**, crea el campo **Fase** (*Single select*) con las seis fases.
2. Añade una tarea por fila con **+ Add item** y rellena *Fase*, *Start date* y *Target date*.
3. En **Monthly roadmap**: **View → Group by → Fase**.
4. Haz una captura ahora (planificación) y otra el domingo con todo en *Done* (cumplimiento).
