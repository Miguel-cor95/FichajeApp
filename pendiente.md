# Pendiente

Cosas abiertas del proyecto FichajeApp a fecha 21/11/2026. Se irán tachando o borrando según se resuelvan.

## Para la próxima sesión (jueves 03/12/2026)

Estado al cerrar el 03/12: todas las tareas (T-01 a T-39) hechas y `mvn verify` en verde (210 pruebas). Estado al cerrar el 02/12: código congelado desde el 01/12; `mvn verify` pasa con 210 pruebas (82 unitarias y 128 de integración). El 02/12 se hizo todo lo del día incluido el ensayo de la demo (T-38): tabla de casos de prueba (T-37), prueba de aislamiento a mano, caducidad de la sesión a mano (HU-04.7, la única sin prueba automática), evidencias y errores. Además, la memoria se recortó (de 42 a 30 páginas) y se reordenó según la plantilla de Digitech (33 páginas, ver el apartado Memoria).

### Para terminar en local (anotado el 03/12)

El alumno lo termina en el PC. Al acabar cada punto, marcarlo aquí y en `planificacion.md`, regenerar el PDF si cambia la memoria, y hacer commit, push y fusión en `main`.

- [ ] **Revisar lo escrito en la nube el 03/12** (punto 3 de abajo), sobre todo las conclusiones (6.1, valoración personal) y CE-02 en el 5.4 («la confirmación llegó siempre al momento»: no se midió con cronómetro).
- [ ] **Recuadros amarillos (4):** agradecimientos; 1.2, dato de Teams y Slack en empresas españolas (opcional: si no hay fuente fiable, quitar el recuadro); 1.3, comparativa con otras aplicaciones de fichaje (opcional: ponerla o quitar el recuadro); anexo A, cuando conteste la tutora.
- [ ] **VS Code:** confirmar qué extensiones se usan de verdad y corregir la fila de la tabla de herramientas (apartado 3) y `notas.md`.
- [ ] **GitHub Projects:** captura final del roadmap con todo en «Done» y sustituir con ella `docs/memoria/img/planificacion_tabla.png` y `planificacion_cronograma.png` (2.2). Antes, crear y cerrar la incidencia de lo del 03/12 (memoria y T-39) en su fase, con Fase y fechas, y cerrar las fases 5 (#7) y 6 (#8) al terminar la memoria. Opcional: quitar las vistas *Quarterly roadmap* y *View 4*, los campos *Iteration* y *Quarter* y los «untitled project» vacíos.
- [ ] **Preguntar a la tutora:** formato de entrega del código (de eso depende el anexo A), la fecha límite (¿14/01/2027?) y lo del CSV en Excel en la web.
- [ ] **Defensa** (margen del 04/12 al 06/12): no está en el plan día a día. Si hay presentación, preparar las diapositivas a partir de la memoria y ensayar otra vez la demo (bot en el móvil y panel en el PC).
- [ ] **Al final:** regenerar Word y PDF, comprobar que no queda ningún recuadro amarillo y que no pasa de 40 páginas.

1. **Arrancar en el PC:** `podman start fichajeapp-mysql` (MySQL 8.4, puerto 3307) y, para usar el bot, `mvn spring-boot:run -Dspring-boot.run.profiles=demo`. Las pruebas en el PC: `SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3307/fichajeapp_test mvn verify`. En la nube no hace falta nada de esto (MySQL va instalado en el contenedor, en el 3306). En la nube se puede arrancar el panel sin bot, con los datos de demostración: `java -jar target/fichajeapp-0.1.0-SNAPSHOT.jar --spring.flyway.locations=classpath:db/migration,classpath:db/demo` (así se hicieron las capturas del 02/12).
2. ✅ **T-38, ensayo hecho el 02/12 (18:34 – 18:43) y contado en la memoria:** recorrido completo de CE-01 sin tocar la base de datos a mano, con la cuenta de Telegram que era de Luis: desvincularla en el panel (el bot rechaza `/hoy`), generar un código nuevo para Carmen (el del 01/12 quedó anulado), vincularse con el enlace, Entrada, Hoy, Salida (18:37 – 18:40), CSV (0:02:43; el bot y el panel dan 0 h 02 min), corregir la salida a las 18:41 con motivo, aviso al empleado y `/historial` (0 h 03 min, corregido). Todo salió como se esperaba. Evidencias en `capturas/demo/` (11 capturas, con el código y el enlace tapados, y el CSV). Contado en la Fase 6 de `generar_memoria.js`, con una figura (`docs/memoria/img/ensayo_demo.png`), a petición del alumno; la evaluación final frente a los objetivos sigue en su recuadro. Word y PDF regenerados en el PC (35 páginas). Incidencia #35 creada y cerrada en la Fase 6 #8, con fecha 02/12. Ese día se cerró la Fase 4 #6 y la Fase 6 #8 pasó a «In progress». Luis sigue desvinculado y esa cuenta es ahora la de Carmen.
3. ✅ **Memoria, lo del 03/12 hecho en la nube** (a petición del alumno, «haz lo que puedas en la nube»): resumen y abstract; 1.2 (organización, usuarios, infraestructura y limitaciones); evaluación en la Fase 6 (remite al 5.4 y al 6.1); código de `ReglasFichaje` y `FicharServicio` en el 4.4; captura del código de vinculación en el 4.6 (`docs/memoria/img/panel_codigo.png`, recortada de `capturas/demo/04`); 4.7, protección de datos (RGPD); 5.4, tabla con los seis criterios de éxito; 6.1, conclusiones con tabla de objetivos; 6.2, dos mejoras más (borrar pasados cuatro años y exportar a .xlsx). Sin texto rojo. Word y PDF regenerados en la nube: **37 páginas**. **El alumno tiene que revisarlo**, sobre todo las conclusiones (6.1, es su valoración personal) y CE-02 en el 5.4 («la confirmación llegó siempre al momento»: no se midió con cronómetro).
   **Recuadros amarillos que quedan (4), todos del alumno:** Agradecimientos; 1.2, dato sobre el uso de Teams y Slack en empresas españolas (solo si hay fuente fiable); 1.3, comparativa con otras aplicaciones de fichaje (opcional); anexo A (según lo que diga la tutora). Y en el PC: captura final del roadmap con todo en «Done» (2.2), que sustituye a `planificacion_tabla.png` y `planificacion_cronograma.png`.
4. ✅ **T-39 hecha el 03/12:** sin secretos en el historial de git (CE-06).
5. **GitHub Projects:** el 02/12, desde la nube, se crearon y cerraron #33 (T-37, casos de prueba) y #34 (pruebas a mano del 02/12: aislamiento y caducidad de la sesión) como subtareas de la Fase 4 #6. Fase Pruebas y fechas (02/12) puestas desde el PC el mismo día; no habían entrado solas en el tablero y hubo que añadirlas con `gh project item-add`. Al cerrar cada tarea: crear su incidencia, colgarla de su fase y ponerle Fase y fechas.
6. **Preguntar a la tutora:** formato de entrega del código, fecha límite y, de paso, lo del CSV en Excel en la web.

### Registro: prueba del panel con el bot en el PC (01/12)

✅ **Prueba del panel con el bot en el PC (01/12, hecha, también el CSV en Excel):** con la app en marcha (perfil `demo`) y la sesión de Marta en el panel:
   - Corregido el tramo de Ana del 26/11 que no tenía salida (salida 20:15, con motivo). Debe haber llegado el aviso de corrección a la cuenta de Telegram de Ana. Captura: `capturas/panel-bot/01-correccion-tramo-ana.jpg`.
   - Añadida desde el panel una entrada omitida de Luis el 01/12 a las 02:00. Eso manda a Luis el aviso de corrección y, a las 19:18, la tarea de avisos anotó y mandó el aviso de tramo pendiente (más de 16 horas abierto). Comprobado en el móvil de Luis: llegaron los dos avisos (19:13 y 19:18), con el motivo y la hora bien. Captura: `capturas/panel-bot/03-avisos-luis.webp`. También comprobado en la cuenta de Ana (Telegram de escritorio): llegó a las 19:13 el aviso de la corrección del 26/11, con la hora 20:15 y el motivo. Captura: `capturas/panel-bot/04-aviso-correccion-ana.webp` (la ayuda que sale arriba es del 26/11, de antes de `/historial`; la actual ya lo incluye). `/historial` probado en la cuenta de Luis a las 19:26: «Últimos 30 días, del lun 02/11 al mar 01/12», solo con los días que tienen fichajes (26/11 y 01/12), el de hoy marcado «(pendiente de salida) (corregido)» y el total. Captura: `capturas/panel-bot/05-historial-luis.png`. Después, al pulsar Salida en el bot a las 19:27, lo rechazó como debe: la entrada llevaba más de 16 horas abierta y esa salida la tiene que poner el responsable (`capturas/panel-bot/06-salida-rechazada-16h.png`). La salida se puso desde el panel (10:00, con motivo) y el tramo quedó cerrado en 8 h 00 min. A Luis le llegó a las 19:28 el aviso de esa corrección (`capturas/panel-bot/07-aviso-salida-luis.png`). Después cerrar ese tramo desde el panel o con el botón Salida del bot.
   - Generado el código de Carmen desde su ficha (`capturas/panel-bot/02-codigo-carmen.jpg`; caduca el 02/12 a las 19:13). Las dos cuentas de Telegram ya están vinculadas (Ana y Luis), así que para probar el enlace hace falta una tercera cuenta o desvincular una antes.
   - CSV exportado del 23/11 al 06/12 en `capturas/panel-bot/fichajes-talleres-norte.csv`: UTF-8 con BOM, separado por «;» y con saltos CRLF, que es lo que espera Excel en español. Abierto el 01/12 en **Excel en la web** (`capturas/panel-bot/08-csv-excel-web.png`): las tildes salen bien (el BOM funciona), pero todo queda en la columna A, porque Excel en la web siempre separa los CSV por comas y no hace caso a la configuración regional. Excel de escritorio con configuración española usa «;» como separador de listas, que es lo que pide RNF-11. **Falta abrirlo en Excel de escritorio en un Windows (CE-05)**. No se cambia el código: poner `sep=;` en la primera línea haría que Excel de escritorio no hiciera caso al BOM y estropearía las tildes, y pasar a comas iría contra RNF-11 y P-10. En Excel en la web se arregla pasando a modo Edición y usando Datos → Dividir texto en columnas → Punto y coma: salen las 7 columnas con las tildes bien (`capturas/panel-bot/09-csv-excel-web-columnas.png`). Contarlo en la memoria como limitación; el alumno no tiene Excel de escritorio (usa el de la nube). **Fallo encontrado (CE-05, totales):** al sumar la columna Duración del CSV salen 0:31 para Ana y 8:01 para Luis, pero el panel da 0 h 32 min y 8 h 02 min. El CSV trunca cada tramo a minutos y el panel suma los segundos y trunca solo el total. La especificación no dice cómo redondear. **Corregido el 01/12** (aprobado por el alumno): la duración del CSV va ahora en h:mm:ss; cambiados P-10 en la especificación, el plan y `ExportacionServicio`, con una prueba nueva. `mvn verify` en verde (210 pruebas). El CSV nuevo (`capturas/panel-bot/fichajes-talleres-norte.csv`) suma 0 h 32 min para Ana y 8 h 02 min para Luis, igual que el panel. Abierto de nuevo en Excel en la web: 7 columnas, tildes bien y duración en h:mm:ss (`capturas/panel-bot/09-csv-excel-web-columnas.png`). **CE-05 cumplido** (en Excel en la web, con «Dividir texto en columnas»; no se ha podido probar en Excel de escritorio porque el alumno no lo tiene).

## Decisiones

- [x] **Especificación (SDD):** constitución y especificación aprobadas el 21/11, con revisión de seguridad (`specs/`). Plan: apartados 1–6 aprobados el 22/11 (arquitectura y modelo de datos, ya en los apartados 5.1 y 5.2 de la memoria). Siguiente (23/11): apartados 7 y 8 del plan (bot y panel) y `tareas.md`.

- [x] **Conexión con Telegram:** decidido el 22/11: **llamadas directas a la API HTTP** con el `RestClient` de Spring (D-01 del plan, constitución v1.2). Motivo principal: la aplicación confirma cada mensaje a Telegram solo después de guardarlo. Si el 28/11 da problemas, se cambia a TelegramBots sin salir de `infraestructura.telegram`.

## Memoria

- [x] **Reordenar el borrador en Word** (`docs/memoria/`): **hecho el 02/12** según la plantilla en Word de Digitech (`Plantilla_memoria_proyecto.docx`) y la memoria de ejemplo que pasó el alumno, que numeran 1 a 6 (no 4 a 13 como el texto de instrucciones). Estructura: portada como la de la plantilla (logo de Digitech, ciclo, «Proyecto de Fin de Ciclo», alumno, tutora, curso 2026/2027); Resumen, Abstract y Agradecimientos sin número antes del índice; 1. Introducción (1.1 Objetivos, 1.2 Contextualización con los datos de teletrabajo y mensajería que estaban en el origen de la idea, 1.3 Justificación); 2. Gestión del proyecto (2.1 Metodología de trabajo con las seis fases; los requisitos van dentro de la Fase 1; 2.2 Planificación); 3. Herramientas; 4. Desarrollo (4.1 Arquitectura, 4.2 Estructura, 4.3 Base de datos con el modelo, 4.4 Reglas, 4.5 Bot, 4.6 Panel, 4.7 Seguridad); 5. Pruebas y resultados; 6. Conclusiones y trabajos futuros; Bibliografía sin número, fuera del índice y en gris; Anexo A. Cabecera «FichajeApp – 2026/27» con el logo y pie con el nombre del alumno y la página. Decidido con el alumno: requisitos en la Fase 1, diseño y seguridad en el 4. Se mantiene la fuente Calibri (la plantilla usa Arial); cambiarla alargaría la memoria. Lo que pedía el borrador anterior:
  - Falta la sección **6. Contextualización**.
  - **5. Objetivos** debe ir antes que **7. Justificación**.
  - Pruebas y resultados deben ir juntos en **11. Pruebas y Resultados** (en el borrador están separados en 7 y 11).
  - El borrador tiene dos apartados que la plantilla no trae: **4. Análisis de requisitos** (resumen de la especificación SDD) y **6. Seguridad y protección de datos**. Al reordenar hay que decidir dónde van: por ejemplo, los requisitos en **8.1, Fase 1 (análisis)** y la seguridad dentro de **10. Desarrollo**.

- [x] **Sintetizar la memoria (aviso del 26/11):** tiene que tener **entre 20 y 40 páginas**. Al alumno le dijeron que ya lleva 33; el PDF del 26/11 tiene 35 contando portada e índice. Hay que dejar sitio para lo que falta: pruebas con las capturas del bot (`capturas/t22-bot/`, unas 2-3 páginas), desarrollo y capturas del panel (2-3), resultados (1-2) y conclusiones (1). **Objetivo: bajar a unas 27-28 páginas antes de añadir eso.** Hacerlo a la vez que la reordenación del punto anterior. Análisis hecho el 26/11 (páginas del PDF) y recortes propuestos, pendientes de que el alumno los apruebe:

  | Apartado actual | Páginas | Propuesta | Se gana |
  |---|---|---|---|
  | Saltos de página | — | Cada capítulo empieza en página nueva (`h1` con `pageBreakBefore`) y quedan páginas casi vacías: p. 12 (102 palabras), 24 (51), 27 (88) y 31 (26). Quitar el salto en los capítulos cortos o en todos, si la plantilla no lo exige. | 1,5-2 |
  | 4. Análisis de requisitos | 7-12 (≈5,5) | Dejar actores, términos e historias de usuario. Cambiar las tablas de requisitos funcionales (22 filas) y no funcionales (11) por un párrafo cada una con lo esencial y remitir a `specs/`. Dejar en la tabla de reglas de negocio solo las que luego salen en pruebas y desarrollo (doble entrada, duplicado, olvidada, medianoche, cambio de hora, hora del fichaje, inmutabilidad y aislamiento) y resumir el resto en una frase. | ≈3 |
  | 5.3. Diseño de la interfaz | 15-18 (≈3,5) | Quitar la tabla de respuestas del bot y el boceto de la conversación: las capturas reales de T-22 lo enseñan mejor (en 11). Dejar la tabla de comandos y la de pantallas del panel; el boceto del panel se cambia por la captura real cuando esté. | ≈1-1,5 |
  | 9. Herramientas | 25-27 (≈2,3) | Juntar las seis tablas en una sola. Quitar el párrafo largo de por qué no TelegramBots, que ya se cuenta en 8.1 (fase 2): dejar una frase y remitir. | ≈1 |
  | 8.1. Metodología | 22 (≈1) | Acortar el relato fase a fase y quitar «Seguimiento a 24/11», que ya no aporta. SDD se explica aquí y no también al principio del 4. | ≈0,5 |
  | 7. Pruebas | 20-21 (≈2) | Pasa a 11. Pruebas y Resultados. Agrupar la tabla de 13 filas por niveles (dominio, servicios con MySQL, bot) para que no crezca fila a fila con las del panel. | ≈0,5 |
  | Repeticiones | — | 6. Seguridad repite RNF-04, RNF-05 y RN-12; 10.4 repite el long polling de 9.4. Dejar cada cosa en un sitio. | ≈0,5 |

  **Hecho el 02/12** (el alumno dio el visto bueno a los recortes): con las pruebas, las evidencias y los errores ya dentro, la memoria tenía **42 páginas** y se queda en **30**. Aplicado todo lo de la tabla: salto de página solo antes del capítulo 1; en el 4, requisitos funcionales y no funcionales en un párrafo cada uno y la tabla de reglas con las ocho principales; en el 5.3, sin la tabla de respuestas ni el boceto del bot, y el boceto del panel cambiado por una captura real del 02/12 (`capturas/panel/fichajes-02-12.png`); el 9 en una sola tabla, con lo de TelegramBots contado en el 8.1 (fase 2); el 8.1 acortado y sin «Seguimiento a 24/11»; en el 7, la tabla de clases agrupada por niveles (seis filas) y la de casos de prueba aparte; quitadas las repeticiones del 6, del 10.4 y del 10.5. También quitado el recuadro del 10.4 que pedía las capturas del bot (ya están en el 7.3). Queda sitio para el apartado 10 (código), resultados, conclusiones, resumen y agradecimientos sin pasar de 40. La reordenación según la plantilla se hizo también el 02/12 (punto anterior); con ella la memoria queda en 33 páginas.

  Total estimado: 8-9 páginas, suficiente para quedar en 27-28 sin tocar lo que más pesa en la nota (justificación, diseño, desarrollo).

- [x] **PDF de la memoria en el PC:** el PDF del 25/11 se generó con LibreOffice 26.8 *alpha* (versión de desarrollo) y salió mal: el código con una fuente que no era monoespaciada y el número de página resaltado en amarillo. El Word estaba bien. Se regeneró en la nube con LibreOffice 24.2 el mismo día. Hasta instalar una versión estable en el PC, generar el PDF en una sesión en la nube (`python3 docs/memoria/generar_pdf.py`) o comprobarlo antes de subirlo. **Resuelto el 02/12:** con LibreOffice 26.2.6 seguían los dos fallos, y `generar_pdf.py` ahora los corrige (Liberation Mono para el código y el formato del número de página). Para generar el Word en el PC, `docx` no está instalado: se usó la copia 9.6.1 de la caché de Codex con `NODE_PATH=~/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules node docs/memoria/generar_memoria.js`.

## A confirmar con el tutor

- [ ] Formato de entrega del código: ZIP, enlace al repositorio de GitHub o anexo dentro del PDF.
- [ ] Confirmar la fecha límite oficial (14/01/2027).

## GitHub Projects

- [x] Proyecto «FichajeApp» creado (se borraron o cerraron los «untitled project» sobrantes). Ojo: el 26/11, `gh project list` todavía muestra abiertos seis «@Miguel-cor95's untitled project» (números 1 a 6). Cerrarlos o borrarlos lo decide el alumno.
- [x] Campo **Fase** creado (reutilizando el campo *Team* de la plantilla) con las seis fases y colores. El roadmap ya agrupa por Fase.
- [ ] Meter las tareas de `planificacion.md` con *Start date* y *Target date* (se van metiendo día a día; hechas: Análisis y las dos tareas de Diseño del 22/11, #9 y #10, como subtareas de la Fase 2 #4; el 25/11 se añaden, ya cerradas, el diseño del bot y del panel, #11 y #12, en la Fase 2 #4, y T-01 a T-10, #13 a #16, en la Fase 3 #5; el 26/11, T-11 a T-21, #17 a #20, en la Fase 3 #5, y las pruebas del núcleo y T-22, #21 y #22, en la Fase 4 #6). **Desde el 26/11, `gh` en el PC tiene el permiso `project`**, así que la sesión local ya puede poner Fase, fechas y estado (`gh project item-edit`, proyecto 7): hechas el 26/11 para #10 y #17 a #22. Ese día también se cerró la Fase 2 #4 (diseño terminado el 24/11) y se pusieron «In progress» las fases 3, 4 y 5. Las incidencias nuevas entran solas en el tablero y pasan a «Done» al cerrarlas. Seguir así con cada tarea que se termine. El 30/11, desde la nube, se crearon y cerraron #23 a #31 (T-23 a T-36) como subtareas de la Fase 3 #5, y se cerró la Fase 3 (código terminado). Ese mismo día se movió #29 (prueba de aislamiento) a la Fase 4 #6, con las demás pruebas, y se colgaron #1 y #2 de la Fase 1 #3, que estaba vacía. El 30/11, desde el PC, se les pusieron Fase y fechas: #23 y #24, Implementación, del 29/11 al 30/11; #25 a #28, #30 y #31, Implementación, 30/11; #29, Pruebas, 30/11. El 01/12 se creó y cerró #32 (prueba del panel con el bot y del CSV en Excel, CE-05) como subtarea de la Fase 4 #6, con Fase Pruebas, 01/12 y «Done». Ese día también se alargó la Fase 2 #4 hasta el 25/11, porque #11 y #12 (diseño del bot y del panel) se hicieron el 24 y el 25/11. El 02/12 se crearon y cerraron #33 y #34 en la Fase 4 #6, y desde el PC se les pusieron Fase Pruebas y fechas (02/12).
- [ ] Revisar y ajustar las fechas a tu disponibilidad real.
- [x] Hacer la captura del roadmap para el apartado 8.2 (vista de tabla y cronograma, ya en la memoria).
- [ ] Limpiar lo que sobra: vistas *Quarterly roadmap* y *View 4*, campos *Iteration* y *Quarter*.

## Herramientas

- [ ] Confirmar qué extensiones de VS Code se usan de verdad (en `notas.md` pone «extensiones de Java y Spring Boot»).

## Prueba del bot con el móvil (T-22, en el PC)

Se hace en una sesión local de Claude Code en el PC (la carpeta del PC no se puede usar desde la nube). La red del entorno en la nube no deja llegar a `api.telegram.org`.

- [x] Bot creado en @BotFather el 26/11 (el auténtico: @BotFather con la insignia de verificado; ojo, existe uno falso, @FathepBot, que copia su foto y su descripción).
- [x] `.env` del PC creado el 26/11 en la raíz del proyecto, con las cuatro claves rellenas y la línea `spring.datasource.url=jdbc:mysql://localhost:3307/fichajeapp` (ver el punto siguiente). `git status` no lo muestra.
- [x] MySQL del PC (26/11): el PC tiene MariaDB 11.8 en el puerto 3306, que se usa en otros proyectos y no puede convivir instalada con MySQL. Por eso MySQL 8.4 va en un contenedor de podman, `fichajeapp-mysql`, en el puerto 3307, con red del anfitrión, los datos en el volumen `fichajeapp-mysql-data` y su configuración en `~/.config/fichajeapp/mysql.cnf` (fuera del repositorio). Esa configuración quita el `skip-name-resolve` de la imagen oficial: sin eso, las conexiones TCP desde 127.0.0.1 no cuentan como `localhost` y los usuarios `@localhost` de `db/crear-usuarios.sql` no pueden entrar. Usuarios y bases ya creados. Tras reiniciar el PC: `podman start fichajeapp-mysql`.
- [x] Java en el PC (26/11, instalado `java-25-openjdk-devel`): Fedora 44 no trae Java 21; hay Java 25, pero solo la parte *headless* (sin `javac`), y Maven falla con «release version 21 not supported». Instalar `sudo dnf install -y java-25-openjdk-devel`: compila para Java 21 (`<java.version>21</java.version>`), así que el código sigue siendo Java 21. Anotarlo en la memoria (entorno de desarrollo).
- [x] Pruebas de integración en el PC (26/11): `application-test.yml` apunta al 3306 (MariaDB), así que se lanzan con la URL del contenedor en una variable de entorno, que manda sobre los archivos de configuración: `SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3307/fichajeapp_test mvn verify`. Pasan las 136.
- [x] (26/11, funciona) Arrancar con el perfil `demo` (carga los datos de demostración y enciende el bot): `mvn spring-boot:run -Dspring-boot.run.profiles=demo`. En el log debe salir «Bot de Telegram en marcha».
- [x] (26/11, creados; caducan el 27/11 a las 19:11) Hasta que esté el panel (T-27) no se pueden generar códigos. Crear uno para Ana (`K7M2QX9P`) y otro para Luis (`ABCD2345`), de Talleres Norte, desde MySQL como root. Caducan en 24 horas:
  ```sql
  USE fichajeapp;
  INSERT INTO codigo_vinculacion (empleado_id, hash_codigo, generado_por, generado_en, caduca_en)
  SELECT e.id, SHA2(IF(e.nombre = 'Ana', 'K7M2QX9P', 'ABCD2345'), 256), 1,
         UTC_TIMESTAMP(6), UTC_TIMESTAMP(6) + INTERVAL 24 HOUR
  FROM empleado e WHERE e.empresa_id = 1 AND e.nombre IN ('Ana', 'Luis');
  ```
- [x] Con las dos cuentas de Telegram del alumno (una como Ana y otra como Luis), seguir esta lista y hacer una captura por fila (irá en el apartado 11 de la memoria). **Hechas las nueve el 26/11, comprobadas también en la base de datos.** En la 8, el bot contesta «Solo funciono en chat privado.» nada más añadirlo al grupo. La respuesta de la 2 y la 4 es la misma a propósito: el bot no dice si el código es inventado, usado o caducado. En la 7, la Entrada de las 19:43 se guardó con su hora al arrancar a las 19:48 y la segunda no se guardó. En la 9 se probó con un token falso en una variable de entorno (sin tocar el `.env`): el log dice «Telegram no acepta el token del bot (401)», el bot se para y el token no aparece.

  | # | Prueba | Resultado esperado |
  |---|---|---|
  | 1 | Escribir «hola» sin estar vinculado | Explica cómo vincularse |
  | 2 | Enviar un código falso | «Ese código no es válido» |
  | 3 | Cuenta 1 envía `K7M2QX9P` | Saludo a Ana, aviso de privacidad y botones |
  | 4 | Cuenta 2 envía `K7M2QX9P` (ya usado) y después `ABCD2345` | El primero no vale; con el segundo queda vinculada como Luis |
  | 5 | Entrada → Hoy → Salida → Semana | Horas correctas; cada cuenta ve solo las suyas |
  | 6 | Pulsar Entrada dos veces | Rechaza la segunda |
  | 7 | Parar la aplicación, pulsar Entrada, esperar 5 min, pulsar otra vez y arrancar | Registra la primera con su hora real y rechaza la segunda (HU-02.6) |
  | 8 | Añadir el bot a un grupo y escribirle | «Solo funciono en chat privado» |
  | 9 | Poner un token incorrecto en el `.env` y arrancar | El log avisa (401) y el token no aparece |

- [x] ~~Grabar un vídeo corto de la prueba para la defensa~~: el alumno prefiere capturas. Hechas el 26/11 y guardadas en `capturas/t22-bot/` (el nombre de la cuenta de Telegram está tapado en la del grupo).
- [x] Doble punto del saludo («vinculada a Talleres Norte S.L..») corregido el 26/11 en `BotTelegram` (también en «Esta cuenta ya está vinculada a…»), con una prueba nueva en `BotTelegramIT`.
- Para repetir la prueba desde cero (26/11): parar la aplicación, `DROP DATABASE fichajeapp` como root, volver a ejecutar `db/crear-usuarios.sql`, arrancar con el perfil `demo` y crear de nuevo los códigos con el SQL de arriba. En Telegram, borrar el historial del chat con el bot en las dos cuentas.

## Entorno en la nube (no se guarda nada sin aprobación)

- [x] Script de configuración guardado en el entorno «FichajeApp» el 24/11 (aprobado por el alumno): instala MySQL 8, ejecuta `db/preparar-mysql-pruebas.sh` y descarga las dependencias de Maven. Se estrena en la próxima sesión nueva: comprobar que MySQL está listo.
- [ ] Red: sin hosts extra. Secretos: ninguno.
- [x] El token del bot de Telegram va en un `.env` en el PC (creado el 26/11), incluido en `.gitignore` (no se puede proteger con los secretos del entorno porque va dentro de la URL).

## Al crear el proyecto Spring Boot

- [x] `spring-boot-starter-validation` 4.1.3 comprobado en Maven Central el 22/11.
- [x] Proyecto creado el 24/11 (T-01 a T-03). Todas las dependencias del plan resuelven con Spring Boot 4.1.3; `thymeleaf-extras-springsecurity6` 3.1.7 es la que gestiona Spring Boot (no existe una versión «7»).
