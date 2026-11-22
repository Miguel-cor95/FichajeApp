# Pendiente

Cosas abiertas del proyecto FichajeApp a fecha 21/11/2026. Se irán tachando o borrando según se resuelvan.

## Decisiones

- [x] **Especificación (SDD):** constitución y especificación aprobadas el 21/11, con revisión de seguridad (`specs/`). Siguiente: `plan.md` (borrador de los apartados 1–6 el 22/11; faltan bot y panel el 23/11) y `tareas.md` (23/11).

- [ ] **Conexión con Telegram:** librería TelegramBots (módulos sin Spring) o API HTTP directa.
  - Propuesta en `plan.md` (D-01): **TelegramBots 10.3.0, módulos sin Spring** (`telegrambots-longpolling` + `telegrambots-client`). Falta aprobarla junto con el plan.
  - Comprobado el 22/11: depende de OkHttp, Jackson 2 y Kotlin, y Spring Boot 4.1.3 ya gestiona Jackson 2 (2.21.8) y Kotlin (2.3.21), así que no choca.
  - Motivo de la duda: el starter de TelegramBots para Spring declara Spring Boot 3.5.5, y se va a usar Spring Boot 4.1.3.

## Memoria

- [ ] **Reordenar el borrador en Word** (`docs/memoria/`) para que siga la numeración de la plantilla de Digitech:
  - Falta la sección **6. Contextualización**.
  - **5. Objetivos** debe ir antes que **7. Justificación**.
  - Pruebas y resultados deben ir juntos en **11. Pruebas y Resultados** (en el borrador están separados en 7 y 11).
  - El borrador tiene dos apartados que la plantilla no trae: **4. Análisis de requisitos** (resumen de la especificación SDD) y **6. Seguridad y protección de datos**. Al reordenar hay que decidir dónde van: por ejemplo, los requisitos en **8.1, Fase 1 (análisis)** y la seguridad dentro de **10. Desarrollo**.

## A confirmar con el tutor

- [ ] Formato de entrega del código: ZIP, enlace al repositorio de GitHub o anexo dentro del PDF.
- [ ] Confirmar la fecha límite oficial (14/01/2027).

## GitHub Projects

- [x] Proyecto «FichajeApp» creado (se borraron o cerraron los «untitled project» sobrantes).
- [x] Campo **Fase** creado (reutilizando el campo *Team* de la plantilla) con las seis fases y colores. El roadmap ya agrupa por Fase.
- [ ] Meter las tareas de `planificacion.md` con *Start date* y *Target date* (se van metiendo día a día; hechas: Análisis).
- [ ] Revisar y ajustar las fechas a tu disponibilidad real.
- [x] Hacer la captura del roadmap para el apartado 8.2 (vista de tabla y cronograma, ya en la memoria).
- [ ] Limpiar lo que sobra: vistas *Quarterly roadmap* y *View 4*, campos *Iteration* y *Quarter*.

## Herramientas

- [ ] Confirmar qué extensiones de VS Code se usan de verdad (en `notas.md` pone «extensiones de Java y Spring Boot»).

## Entorno en la nube (no se guarda nada sin aprobación)

- [ ] Script de configuración: instalar MySQL 8 y descargar las dependencias de Maven. Se propondrá cuando exista el `pom.xml`, después de probarlo.
- [ ] Red: sin hosts extra. Secretos: ninguno.
- [ ] El token del bot de Telegram va en un `.env` en el PC, incluido en `.gitignore` (no se puede proteger con los secretos del entorno porque va dentro de la URL).

## Al crear el proyecto Spring Boot

- [x] `spring-boot-starter-validation` 4.1.3 comprobado en Maven Central el 22/11.
