# Planificación de FichajeApp

Plan para tener el proyecto **terminado el jueves 03/12/2026**, organizado según la
plantilla de la memoria de Digitech: las seis fases del apartado 8.1 y, para cada día,
la parte de la memoria que se redacta.

- **Inicio:** sábado 21/11/2026
- **Código cerrado (congelación de funcionalidades):** martes 01/12
- **Proyecto terminado:** jueves 03/12
- **Margen de la misma semana:** viernes 04/12 – domingo 06/12
- **Fecha límite oficial:** 14/01/2027
- **Dedicación estimada:** 4–6 horas al día durante 13 días
- **Punto de control: jueves 26/11 por la noche.** Si los fichajes no se guardan en la base de datos con sus tests, se recorta: el panel queda en consulta + exportación y las correcciones pasan a «Trabajos futuros».

## Resumen por fases (para el cronograma del apartado 8.2)

| Fase (apartado 8.1) | Inicio | Fin | Días |
|---|---|---|---|
| 1. Análisis de necesidades y requisitos | 21/11 | 21/11 | 1 |
| 2. Diseño de la solución | 22/11 | 23/11 | 2 |
| 3. Implementación y configuración | 24/11 | 01/12 | 8 |
| 4. Pruebas y verificación | 26/11 | 02/12 | tests desde el 26; pruebas finales el 02 |
| 5. Documentación | 21/11 | 03/12 | en paralelo todos los días |
| 6. Despliegue y evaluación | 02/12 | 03/12 | 2 |

## Plan día a día

### Sábado 21/11 — Fase 1: Análisis

| Tarea | Memoria |
|---|---|
| ✅ Montar GitHub Projects (campos Fase, Start date, Target date) y meter estas tareas | 8.2 |
| ✅ Requisitos funcionales y casos de uso (empleado y administrador) — `specs/001-fichaje-mvp/especificacion.md` | 8.1 Fase 1 |
| Introducción, objetivos, contextualización y justificación (falta la 6. Contextualización, ver `pendiente.md`) | 4, 5, 6 y 7 |

### Domingo 22/11 — Fase 2: Diseño (1/2)

| Tarea | Memoria |
|---|---|
| ✅ Diagrama entidad-relación (empresas, empleados, vínculos, fichajes, correcciones, administradores) — `plan.md` 3.1 y memoria 5.2 | 10. Base de datos |
| ✅ Arquitectura: paquetes `dominio` / `aplicacion` / `infraestructura` — `plan.md` 2 y memoria 5.1 | 10. Arquitectura |

### Lunes 23/11 — Fase 2: Diseño (2/2)

| Tarea | Memoria |
|---|---|
| ✅ Flujo de conversación del bot (vincular, fichar, consultar) — `plan.md` 7 (hecho el 24/11) | 10. Interfaces |
| ✅ Bocetos de las pantallas del panel — `plan.md` 8 (hecho el 24/11) | 10. Interfaces |
| Crear el bot en @BotFather y guardar el token en `.env` (nunca en el repo) | — |
| Tutorial exprés de Spring Boot | — |
| ✅ Redactar las fases de análisis y diseño (hecho el 24/11, con el seguimiento) | 8.1 Fases 1 y 2 |

### Martes 24/11 — Fase 3: Base del proyecto

| Tarea | Memoria |
|---|---|
| ✅ Esqueleto Spring Boot 4.1.3 + Maven + conexión a MySQL — T-01 a T-03 | 10. Configuraciones |
| ✅ Migración Flyway con el esquema, entidades JPA y repositorios — T-04 a T-07 | 10. Base de datos |
| Redactar herramientas y tecnologías (a partir de `notas.md`) | 9. Herramientas |

### Miércoles 25/11 — Fase 3: Núcleo

| Tarea | Memoria |
|---|---|
| ✅ Fichajes como eventos y cálculo de jornadas (T-08 y T-09) | 10.3 Cálculo de jornadas y reglas de fichaje |
| ✅ Reglas de doble entrada, salida sin entrada y tramo pendiente (T-10) | 10.3 Cálculo de jornadas y reglas de fichaje |

### Jueves 26/11 — Fase 4: Tests del núcleo · punto de control

| Tarea | Memoria |
|---|---|
| ✅ Tests JUnit: doble entrada, jornada abierta, medianoche, cambio de hora (y T-11 a T-13: `FicharServicio` y `ConsultaHorasServicio`) | 11. Pruebas |
| ✅ **Punto de control: fichajes guardándose en la base de datos con tests** (alcanzado el 26/11) | — |

### Viernes 27/11 — Fase 3: Bot de Telegram (1/2)

| Tarea | Memoria |
|---|---|
| ✅ Vincular cuenta con código (caduca, un solo uso, solo chat privado) — T-17 a T-20, adelantado al 26/11 | 10. Módulos |
| ✅ Fichar entrada y salida con botones — T-14, T-15 y T-20, adelantado al 26/11 | 10. Módulos |

### Sábado 28/11 — Fase 3: Bot de Telegram (2/2)

| Tarea | Memoria |
|---|---|
| ✅ Consultar horas de hoy y de la semana — T-21, adelantado al 26/11 | 10. Módulos |
| ✅ Protección frente a actualizaciones duplicadas (`update_id`): `MensajesDuplicados` y bucle de sondeo (T-16), adelantado al 26/11 | 10. Lógica |
| ✅ Prueba con el móvil (T-22): hecha el 26/11 en el PC con dos cuentas (resultados en `pendiente.md`) | 11. Pruebas |

### Domingo 29/11 — Fase 3: Panel (1/3)

| Tarea | Memoria |
|---|---|
| ✅ Login de administrador con Spring Security — T-23 a T-25, hecho el 30/11 | 10. Seguridad |
| ✅ Gestión de empleados y generación del código de vinculación — T-26 y T-27, hecho el 30/11 | 10. Interfaces |

### Lunes 30/11 — Fase 3: Panel (2/3)

| Tarea | Memoria |
|---|---|
| ✅ Listado y filtro de fichajes, con el aviso de tramos pendientes (T-28) | 10. Interfaces |
| ✅ Correcciones con motivo e historial — T-31 y T-32 | 10. Lógica |
| ✅ Aviso al empleado por el bot cuando se corrige un fichaje — T-33 | 10. Módulos |

### Martes 01/12 — Fase 3: Panel (3/3) · congelación del código

| Tarea | Memoria |
|---|---|
| ✅ Exportación a CSV por fechas — T-29, adelantado al 30/11 | 10. Módulos |
| ✅ Aislamiento por empresa en todas las consultas — T-30, adelantado al 30/11 | 10. Seguridad |
| ✅ P2 que quedaban: `/historial`, aviso de tramo pendiente y registro de acciones — T-34 a T-36, adelantado al 30/11 | 10. Módulos |
| ✅ **Fin del código nuevo: a partir de aquí solo se corrigen errores** — código congelado el 01/12 con `mvn verify` en verde (81 pruebas unitarias y 128 de integración) | — |

### Miércoles 02/12 — Fase 4: Pruebas · Fase 6: Despliegue

| Tarea | Memoria |
|---|---|
| ✅ Tabla de casos de prueba (como la memoria de ejemplo) — T-37: 26 casos, uno por RN y por HU, en el apartado 5.2 de la memoria | 11. Casos de prueba |
| ✅ Pruebas funcionales del bot y del panel — bot el 26/11, panel con bot el 01/12 y caducidad de la sesión (HU-04.7, la única sin prueba automática) el 02/12 | 11. Pruebas funcionales |
| ✅ Prueba de aislamiento con dos empresas ficticias — `AislamientoIT` y a mano el 02/12 con `jorge` y `marta` (`capturas/aislamiento/`) | 11. Pruebas funcionales |
| ✅ Capturas de evidencias — tres figuras en el apartado 5.3 de la memoria (bot, panel con bot y aislamiento) | 11. Evidencias |
| ✅ Errores encontrados y soluciones aplicadas — seis, en el apartado 5.5 de la memoria | 11. Errores y soluciones |
| ✅ Ensayar la demo completa (bot en el móvil + panel en el PC) | 8.1 Fase 6 |

### Jueves 03/12 — Fase 5: Documentación · Fase 6: Evaluación

| Tarea | Memoria |
|---|---|
| ✅ Capturas del código más relevante con su explicación — `ReglasFichaje` y `FicharServicio` en el 4.4, página del código de vinculación en el 4.6 (03/12) | 10. Desarrollo |
| ✅ Preparar el anexo con el código fuente (o archivo aparte) — anexo A escrito (03/12); falta el ZIP final | Anexo |
| ✅ Conclusiones (cumplimiento de objetivos, dificultades) y trabajos futuros — 6.1 con tabla de objetivos y 6.2 con dos mejoras más (03/12); resultados frente a los criterios de éxito en el 5.4 | 12 |
| ✅ Bibliografía (a partir de `notas.md`) — ya estaba completa: 15 referencias | 13 |
| ✅ Captura final del roadmap de GitHub Projects (03/12) | 8.2 |
| ✅ Resumen y abstract (se escriben al final) — 03/12 | 2 |
| ✅ Portada — sin agradecimientos, por decisión del alumno (03/12) | 1 y 3 |
| ✅ Revisión: que no quede texto rojo de la plantilla — sin texto rojo (03/12); no queda ningún recuadro amarillo, ver `pendiente.md` | — |

### Viernes 04/12 – domingo 06/12 — Margen

Retrasos, retoques de la memoria y preparación de la defensa.

## Cómo montarlo en GitHub Projects

1. En la vista **Backlog**, crea el campo **Fase** (*Single select*) con las seis fases.
2. Añade una tarea por fila con **+ Add item** y rellena *Fase*, *Start date* y *Target date*.
3. En **Monthly roadmap**: **View → Group by → Fase**.
4. Haz una captura ahora (planificación) y otra al terminar con todo en *Done* (cumplimiento).
