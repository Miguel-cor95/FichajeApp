# Pendiente

Cosas abiertas del proyecto FichajeApp a fecha 21/11/2026. Se irán tachando o borrando según se resuelvan.

## Decisiones

- [x] **Especificación (SDD):** constitución y especificación aprobadas el 21/11, con revisión de seguridad (`specs/`). Plan: apartados 1–6 aprobados el 22/11 (arquitectura y modelo de datos, ya en los apartados 5.1 y 5.2 de la memoria). Siguiente (23/11): apartados 7 y 8 del plan (bot y panel) y `tareas.md`.

- [x] **Conexión con Telegram:** decidido el 22/11: **llamadas directas a la API HTTP** con el `RestClient` de Spring (D-01 del plan, constitución v1.2). Motivo principal: la aplicación confirma cada mensaje a Telegram solo después de guardarlo. Si el 28/11 da problemas, se cambia a TelegramBots sin salir de `infraestructura.telegram`.

## Memoria

- [ ] **Reordenar el borrador en Word** (`docs/memoria/`) para que siga la numeración de la plantilla de Digitech:
  - Falta la sección **6. Contextualización**.
  - **5. Objetivos** debe ir antes que **7. Justificación**.
  - Pruebas y resultados deben ir juntos en **11. Pruebas y Resultados** (en el borrador están separados en 7 y 11).
  - El borrador tiene dos apartados que la plantilla no trae: **4. Análisis de requisitos** (resumen de la especificación SDD) y **6. Seguridad y protección de datos**. Al reordenar hay que decidir dónde van: por ejemplo, los requisitos en **8.1, Fase 1 (análisis)** y la seguridad dentro de **10. Desarrollo**.

- [ ] **PDF de la memoria en el PC:** el PDF del 25/11 se generó con LibreOffice 26.8 *alpha* (versión de desarrollo) y salió mal: el código con una fuente que no era monoespaciada y el número de página resaltado en amarillo. El Word estaba bien. Se regeneró en la nube con LibreOffice 24.2 el mismo día. Hasta instalar una versión estable en el PC, generar el PDF en una sesión en la nube (`python3 docs/memoria/generar_pdf.py`) o comprobarlo antes de subirlo.

## A confirmar con el tutor

- [ ] Formato de entrega del código: ZIP, enlace al repositorio de GitHub o anexo dentro del PDF.
- [ ] Confirmar la fecha límite oficial (14/01/2027).

## GitHub Projects

- [x] Proyecto «FichajeApp» creado (se borraron o cerraron los «untitled project» sobrantes).
- [x] Campo **Fase** creado (reutilizando el campo *Team* de la plantilla) con las seis fases y colores. El roadmap ya agrupa por Fase.
- [ ] Meter las tareas de `planificacion.md` con *Start date* y *Target date* (se van metiendo día a día; hechas: Análisis y las dos tareas de Diseño del 22/11, #9 y #10, como subtareas de la Fase 2 #4; el 25/11 se añaden, ya cerradas, el diseño del bot y del panel, #11 y #12, en la Fase 2 #4, y T-01 a T-10, #13 a #16, en la Fase 3 #5). Desde la sesión no se pueden poner el campo Fase ni las fechas: lo hace el alumno en el tablero.
- [ ] Revisar y ajustar las fechas a tu disponibilidad real.
- [x] Hacer la captura del roadmap para el apartado 8.2 (vista de tabla y cronograma, ya en la memoria).
- [ ] Limpiar lo que sobra: vistas *Quarterly roadmap* y *View 4*, campos *Iteration* y *Quarter*.

## Herramientas

- [ ] Confirmar qué extensiones de VS Code se usan de verdad (en `notas.md` pone «extensiones de Java y Spring Boot»).

## Prueba del bot con el móvil (T-22, en el PC)

- [ ] Crear el bot en @BotFather y poner en el `.env` del PC `TELEGRAM_BOT_TOKEN` y `TELEGRAM_BOT_USUARIO` (sin la @). Desde la nube no se puede probar: la red del entorno no deja llegar a `api.telegram.org`.
- [ ] Arrancar con el perfil `demo` (carga los datos de demostración y enciende el bot): `mvn spring-boot:run -Dspring-boot.run.profiles=demo`. En el log debe salir «Bot de Telegram en marcha».
- [ ] Hasta que esté el panel (T-27) no se pueden generar códigos. Para probar, crear uno para Ana (Talleres Norte) desde MySQL como root; el código es `K7M2QX9P` y caduca en 24 horas:
  ```sql
  USE fichajeapp;
  INSERT INTO codigo_vinculacion (empleado_id, hash_codigo, generado_por, generado_en, caduca_en)
  SELECT e.id, SHA2('K7M2QX9P', 256), 1, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6) + INTERVAL 24 HOUR
  FROM empleado e WHERE e.empresa_id = 1 AND e.nombre = 'Ana';
  ```
- [ ] En el móvil: enviar `K7M2QX9P` al bot → saludo y botones. Después: Entrada, Hoy, Salida, Semana. Probar también un código falso, escribir «hola» y añadir el bot a un grupo.
- [ ] HU-02.6: parar la aplicación, pulsar Entrada dos veces con unos minutos de diferencia, arrancar → se registra la primera con su hora y la segunda se rechaza como doble entrada.
- [ ] Hacer capturas para la memoria (apartados 10.4 y 11).

## Entorno en la nube (no se guarda nada sin aprobación)

- [x] Script de configuración guardado en el entorno «FichajeApp» el 24/11 (aprobado por el alumno): instala MySQL 8, ejecuta `db/preparar-mysql-pruebas.sh` y descarga las dependencias de Maven. Se estrena en la próxima sesión nueva: comprobar que MySQL está listo.
- [ ] Red: sin hosts extra. Secretos: ninguno.
- [ ] El token del bot de Telegram va en un `.env` en el PC, incluido en `.gitignore` (no se puede proteger con los secretos del entorno porque va dentro de la URL).

## Al crear el proyecto Spring Boot

- [x] `spring-boot-starter-validation` 4.1.3 comprobado en Maven Central el 22/11.
- [x] Proyecto creado el 24/11 (T-01 a T-03). Todas las dependencias del plan resuelven con Spring Boot 4.1.3; `thymeleaf-extras-springsecurity6` 3.1.7 es la que gestiona Spring Boot (no existe una versión «7»).
