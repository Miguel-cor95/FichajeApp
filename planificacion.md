# Planificación de FichajeApp

Lista de tareas para montar en **GitHub Projects** (apartado 8.2 de la memoria).
Las fases son las de la plantilla (apartado 8.1) y siguen los pasos de
Spec-Driven Development de `specs/README.md`.

- **Inicio:** 21/11/2026
- **Objetivo:** viernes **27/11/2026**, con la aplicación terminada y probada.
- **Límite propio:** jueves **03/12/2026**, con la memoria cerrada y entregada. Del 28/11 al 02/12 se cierra la memoria y se absorbe cualquier retraso.
- **Fecha límite oficial:** 14/01/2027. No cambia, pero ya no se cuenta con ella.
- **Punto de control:** martes **24/11/2026** por la noche. Si para entonces el bot no guarda fichajes en MySQL con los tests del núcleo en verde, las historias P2 de la especificación (correcciones, avisos y `/historial`) pasan a «Trabajos futuros», y el jueves 26/11 se dedica a terminar P1.

> Plan anterior: del 21/11 al 31/12 (seis semanas), con el punto de control el
> 12/12. Se acortó el 21/11/2026 a petición del alumno.

## Resumen por fases (para el cronograma de la memoria)

| Fase | Inicio | Fin | Duración |
|---|---|---|---|
| 1. Análisis de necesidades y requisitos | 21/11 | 21/11 | 1 día |
| 2. Diseño de la solución | 22/11 | 22/11 | 1 día |
| 3. Implementación y configuración | 23/11 | 26/11 | 4 días |
| 4. Pruebas y verificación (las pruebas de cada regla, junto al código) | 23/11 | 27/11 | 5 días |
| 5. Documentación (en paralelo; redacción final) | 21/11 | 02/12 | todo el proyecto |
| 6. Despliegue y evaluación | 27/11 | 03/12 | 5 días |

## Tareas

### Fase 1. Análisis · sábado 21/11 (SDD: pasos 0 a 2)

| Tarea | Inicio | Fin |
|---|---|---|
| Constitución, historias de usuario, requisitos y reglas de negocio (`specs/`) | 21/11 | 21/11 |
| **Cerrar las 13 preguntas abiertas de la especificación** | 21/11 | 21/11 |
| Revisar la introducción, la justificación y los objetivos de la memoria | 21/11 | 21/11 |

### Fase 2. Diseño · domingo 22/11 (SDD: pasos 3 y 4)

| Tarea | Inicio | Fin |
|---|---|---|
| `plan.md`: arquitectura (`dominio`, `aplicacion`, `infraestructura`) y diagrama entidad-relación | 22/11 | 22/11 |
| `plan.md`: flujo de conversación del bot y bocetos de las pantallas del panel | 22/11 | 22/11 |
| Decidir la librería de Telegram (TelegramBots sin Spring o API HTTP directa) | 22/11 | 22/11 |
| `tareas.md` y volcado a GitHub Projects | 22/11 | 22/11 |
| Crear el bot con BotFather y guardar el token en un `.env` que no se sube | 22/11 | 22/11 |
| Repaso de Spring Boot: lo justo para empezar el esqueleto el lunes | 22/11 | 22/11 |

### Fase 3. Implementación · lunes 23/11 a jueves 26/11 (SDD: paso 5)

| Día | Tarea | Referencia en la especificación |
|---|---|---|
| Lun 23/11 | Esqueleto Spring Boot 4.1.3, conexión a MySQL y migraciones Flyway con el esquema | RNF-09 |
| Lun 23/11 | Núcleo: fichajes, tramos y jornadas, con sus tests JUnit | RN-01, RN-02, RN-04 a RN-07 |
| Lun 23/11 | Datos iniciales: dos empresas ficticias con su administrador y sus empleados | RF-15 |
| Mar 24/11 | Bot: vinculación con código y enlace directo | HU-01, RN-12, RN-13 |
| Mar 24/11 | Bot: fichar entrada y salida, confirmaciones y mensajes duplicados | HU-02, RN-03, RN-08 |
| Mar 24/11 | Bot: `/hoy` y `/semana` | HU-03 |
| **Mar 24/11** | **Punto de control: el bot guarda fichajes en MySQL y los tests del núcleo pasan** | — |
| Mié 25/11 | Panel: inicio de sesión y gestión de empleados (alta, baja, código, desvincular) | HU-04 |
| Mié 25/11 | Panel: listado y filtro de fichajes, con los pendientes de salida destacados | HU-05 |
| Mié 25/11 | Panel: exportación a CSV | HU-06 |
| Mié 25/11 | Aislamiento por empresa y su prueba de integración con dos empresas | RN-11, RNF-01 |
| Jue 26/11 | *(P2)* Correcciones con motivo e historial | HU-07, RN-09, RN-10 |
| Jue 26/11 | *(P2)* Aviso al empleado, `/historial` y aviso de tramo pendiente de salida | HU-08, HU-09 |

### Fase 4. Pruebas y verificación · lunes 23/11 a viernes 27/11

| Tarea | Inicio | Fin |
|---|---|---|
| Prueba automática de cada regla, escrita junto a su código | 23/11 | 26/11 |
| Anotar los errores encontrados y las soluciones aplicadas | 23/11 | 27/11 |
| Casos de prueba de la memoria a partir de los escenarios de aceptación | 27/11 | 27/11 |
| Pruebas de medianoche, cambio de hora y aislamiento | 27/11 | 27/11 |
| Capturas de evidencias | 27/11 | 27/11 |
| **Objetivo: aplicación terminada (27/11)** | 27/11 | 27/11 |

### Fase 5. Documentación · en paralelo, con cierre del 28/11 al 02/12

| Tarea | Inicio | Fin |
|---|---|---|
| Requisitos y reglas de negocio (apartado 4) a partir de la especificación | 21/11 | 22/11 |
| Diseño (apartado 5), seguridad y protección de datos (apartado 6) y metodología y planificación (apartado 8) a partir del plan | 22/11 | 23/11 |
| Capturas del código más relevante con su explicación (apartado 10) | 24/11 | 28/11 |
| Pruebas y resultados (apartados 7 y 11) | 28/11 | 28/11 |
| Conclusiones, trabajos futuros y bibliografía | 29/11 | 29/11 |
| Resumen, abstract, agradecimientos y anexo con el código | 30/11 | 30/11 |
| Revisión final y maquetación | 01/12 | 02/12 |

### Fase 6. Despliegue y evaluación · viernes 27/11 a jueves 03/12

| Tarea | Inicio | Fin |
|---|---|---|
| Ensayar la demo completa (bot en el móvil y panel en el PC) | 27/11 | 27/11 |
| Evaluar el cumplimiento de los objetivos con los criterios de éxito de la especificación | 28/11 | 28/11 |
| **Entrega** (antes si la memoria está lista) | 03/12 | 03/12 |

## Riesgos del plan corto

- **Un día de retraso no tiene dónde ir** antes del viernes: se absorbe con el margen del 28/11 al 02/12 o recortando P2 en el punto de control.
- **El plan depende de cerrar la especificación hoy.** Sin las respuestas a las preguntas abiertas no se puede escribir el plan técnico el domingo.
- **Poco tiempo para aprender Spring Boot.** Cada pieza se explica mientras se programa: esas explicaciones son las del apartado 10 y las que harán falta en la defensa.

## Cómo montarlo en GitHub Projects

1. En el repositorio, pestaña **Projects** → **New project**. Plantilla **Roadmap** o **Table**.
2. Añade los campos **Fase** (selección única), **Inicio** (fecha) y **Fin** (fecha).
3. Pega las tareas (una línea por tarea) en la vista de tabla y rellena fase y fechas.
4. Crea la vista **Roadmap**, agrupada por Fase, usando Inicio y Fin: esa es la captura para el apartado 8.2.
5. Mueve las tarjetas a *Hecho* según avances; la captura final sirve de evidencia.
