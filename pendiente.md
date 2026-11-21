# Pendiente

Cosas abiertas del proyecto FichajeApp a fecha 21/11/2026. Se irán tachando o borrando según se resuelvan.

## Decisiones

- [ ] **Conexión con Telegram:** librería TelegramBots (módulos sin Spring) o API HTTP directa.
  - Recomendación: la librería, por el plazo (menos código y menos riesgo).
  - Decidir **antes del viernes 27/11**, que es cuando empieza el bot.
  - Motivo de la duda: el starter de TelegramBots para Spring declara Spring Boot 3.5.5, y se va a usar Spring Boot 4.1.3.

## Memoria

- [ ] **Reordenar el borrador en Word** (`docs/memoria/`) para que siga la numeración de la plantilla de Digitech:
  - Falta la sección **6. Contextualización**.
  - **5. Objetivos** debe ir antes que **7. Justificación**.
  - Pruebas y resultados deben ir juntos en **11. Pruebas y Resultados** (en el borrador están separados en 7 y 11).

## A confirmar con el tutor

- [ ] Formato de entrega del código: ZIP, enlace al repositorio de GitHub o anexo dentro del PDF.
- [ ] Confirmar la fecha límite oficial (14/01/2027).

## GitHub Projects

- [ ] Comprobar el nombre del proyecto (la ruta mostraba «@Miguel-cor95's untitled project»); si sigue así, renombrarlo en `···` → **Settings**.
- [ ] Crear el campo **Fase** (*Single select*) con las seis fases.
- [ ] Meter las tareas de `planificacion.md` con *Start date* y *Target date*.
- [ ] Revisar y ajustar las fechas a tu disponibilidad real.
- [ ] Agrupar el **Monthly roadmap** por Fase y hacer la primera captura para el apartado 8.2.

## Herramientas

- [ ] Confirmar qué extensiones de VS Code se usan de verdad (en `notas.md` pone «extensiones de Java y Spring Boot»).

## Entorno en la nube (no se guarda nada sin aprobación)

- [ ] Script de configuración: instalar MySQL 8 y descargar las dependencias de Maven. Se propondrá cuando exista el `pom.xml`, después de probarlo.
- [ ] Red: sin hosts extra. Secretos: ninguno.
- [ ] El token del bot de Telegram va en un `.env` en el PC, incluido en `.gitignore` (no se puede proteger con los secretos del entorno porque va dentro de la URL).

## Al crear el proyecto Spring Boot

- [ ] Volver a comprobar en Maven Central `spring-boot-starter-validation` 4.1.3 (la consulta dio un error 429 transitorio).
