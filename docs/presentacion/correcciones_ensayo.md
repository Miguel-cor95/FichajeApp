# Correcciones del ensayo

Lo que sale al ensayar la exposición en voz alta. Cada corrección se pasa también a las notas
de su diapositiva (entre paréntesis, tras «Correcciones del ensayo»), para verla al presentar.

## Ensayo del 15/12/2026

### General e introducción (diapositivas 1 y 5)

- Quitar «joder» y las muletillas («bueno, pues»). Hablar despacio y respirar entre frases.
- Decir «gratuito» una sola vez: elegí Telegram por gratuito y sencillo.

### Base legal (diapositiva 3)

- Decir siempre el nombre entero: «el artículo 34.9 del Estatuto de los Trabajadores».
- Obligatorio desde 2019 en todas las empresas, también en teletrabajo.
- Registro diario de la hora de inicio y la de fin.
- Se conserva «durante cuatro años», no «cada cuatro años».
- Disponible para el trabajador, sus representantes y la Inspección de Trabajo.
- Llamarlo «la base legal del proyecto», no «constitución» (la constitución es el documento de principios de SDD).

### Cómo lo hice (diapositiva 4)

- Antes de decir por qué elegí SDD, decir qué es: desarrollo guiado por especificaciones.
  Primero se escribe qué debe hacer el software y por qué, y después se implementa.
- Contrastarlo con el vibe coding: pedirle cosas a la IA sobre la marcha, sin un plan.
- Mi motivo: el profesor de Android del curso pasado nos enseñó a desarrollar con IA así, y me gustó.
- Al explicar la constitución («los principios que no cambian»), dar una regla de ejemplo:
  «un fichaje nunca se borra ni se sobrescribe; una corrección crea un registro nuevo» (principio II).
- Decir «con la IA», no «con AIA».
- En la regla de ejemplo, no decir «porque lo indica la ley», sino «para cumplir la ley, que obliga a
  conservar los registros cuatro años y que sean fiables».
- El plan técnico, para decirlo tal cual: «Después hice el plan técnico, que es el cómo. Ahí elegí la
  tecnología y razoné 22 decisiones antes de programar. Usé Java 21 con Spring Boot, que ya trabajamos el
  curso pasado, así que conozco la tecnología. MySQL como base de datos, Flyway para crear las tablas, y un
  panel web con Thymeleaf y Spring Security para el login. Y para Telegram, llamé a su API directamente, sin
  librería, para que el fichaje se guarde antes de confirmarlo.» (El plan tiene 26 decisiones: 22 aprobadas
  el 24/11 y 4 que salieron al programar.)
- «El plan técnico, que es el cómo»: en tono afirmativo, no como pregunta.
- Thymeleaf se pronuncia «taim-lif», no «TimeLeaf».
- Acabar siempre la frase de Telegram: «para que el fichaje se guarde antes de confirmarlo».
- Decir «solo entonces programé», no «probé».
- No decir «pensaba que me iba a retrasar».
- Ejemplo del olvido, comprobado con el código: «A mí en el trabajo alguna vez se me olvidaba fichar la
  salida. Por eso, si una entrada lleva más de 16 horas abierta, la app la marca como pendiente: al empleado
  le llega un aviso por Telegram, y al administrador le sale destacada en el panel para que la corrija.»
  (Ojo: la app no avisa al administrador con un mensaje, se lo destaca en el panel; y detecta la salida
  olvidada, no la entrada.)

### El objetivo (diapositiva 5)

- «El empleado pulsa Entrada en el bot de Telegram, y se registra la entrada con la fecha y la hora exacta.
  Igual con la salida.»
- «El administrador lo ve en el panel web: filtra los fichajes, los corrige (la corrección se guarda aparte y
  el original no se toca), los exporta a CSV para una auditoría y gestiona los empleados.»
- «Cada administrador solo ve los datos de su propia empresa. Es por privacidad: así los datos de una
  empresa nunca se mezclan con los de otra.»
- La clase: «En el código lo hace la clase **AdministradorDetalles**, que guarda la empresa del
  administrador al iniciar sesión, y todas las consultas del panel filtran por esa empresa.»
  Si preguntan más: los controladores la sacan de la sesión con `@AuthenticationPrincipal`, los servicios
  como `EmpleadosServicio` buscan con `findByIdAndEmpresaId`, y `AislamientoIT` lo comprueba.

### IA (diapositiva 6)

- Mantener «todo lo que generó la IA lo he revisado, probado y sé explicarlo».

### Capas (diapositiva 7)

- Lo explicaste muy bien. No hace falta decir «hexagonal».

### El árbitro (diapositiva 8)

- Uno: juzga con la hora en que se envió el mensaje, no con la hora en que llega.
- Dos: si hay una entrada abierta, rechaza la segunda.
- Tres: si una entrada lleva más de 16 horas abierta, deja fichar otra con aviso, para no bloquear al empleado.
- Cuatro: no devuelve sí o no, sino un motivo, para que el bot sepa qué contestar.

### Las horas (diapositiva 9)

- «Un turno de 22:00 a 6:00 dura 8 horas, pero la noche del cambio de hora de marzo dura 7 y la de octubre 9.»
- «Guardo el momento exacto en UTC, y así el cambio de hora sale bien solo.»
- Más de 16 horas sin salida se da por olvidada: suma cero y la hora de salida la corrige el administrador.

### La transacción (diapositiva 10)

- Es «transacción», no «transicional». Usar la analogía de la transferencia bancaria.
- Sin «yo qué sé»: «Telegram puede reenviar el mismo mensaje por un fallo de red. Si ya está apuntado, se ignora.»
- «Se guarda con persist, que falla si ya existe. Así nunca hay duplicado.»
- Bloqueo al empleado mientras ficha, para no cruzarse con una corrección desde la web.

### Confirmar a Telegram (diapositiva 11)

- Empezar con: «Tenía dos maneras de conectarme: con una librería o directamente con su API. Elegí directamente.»
- En este orden: primero guardo; si falla algo pasajero (MySQL parado), no confirmo y Telegram lo reenvía;
  solo cuando está guardado, confirmo; al final respondo al empleado.
- «No usé la librería más conocida porque confirma antes de guardar: si la app se cayera justo ahí, se perdería el fichaje.»
- Si se cae entre guardar y confirmar, Telegram lo reenvía y, como ya está apuntado, se ignora.

### No se reescribe (diapositiva 12)

- «Se crea una fila nueva, con quién lo cambió, cuándo y por qué.»
- El usuario de MySQL de la aplicación (`fichajeapp`) solo puede insertar fichajes y no puede borrar: mínimo privilegio.
- El otro usuario se llama **`fichajeapp_migra`** (no «Playboy»): solo lo usa Flyway para crear y actualizar las tablas al arrancar.
- Sin «por si tenéis curiosidad».

### Funcionando (diapositivas 13 y 14)

- «Para usar la app, el empleado primero vincula su cuenta con un código que le da su empresa desde el
  panel, y que caduca a las 24 horas.» Señalar la captura. (El código lo genera la administradora en el panel.)
- «Carmen pulsa Entrada y el bot se lo confirma. Con Hoy ve las horas que lleva. Cuando pulsa Salida, le da
  el total del día. Y la administradora ve ese tramo en el panel y lo exporta a CSV.»

### Corregir y avisar (diapositiva 15)

- «La administradora corrige una salida y tiene que escribir el motivo, que es obligatorio. El original se
  queda, la corrección va debajo, y a Carmen le llega un aviso por Telegram.» Después señalar la captura sin
  repetirlo. (Comprobado en el código: `ValidadorCorreccion` rechaza la corrección sin motivo y `CorreccionServicio` envía el aviso al
  confirmar la transacción.)

### Pruebas (diapositiva 16)

- Tu frase está bien: «Tengo 210 pruebas automáticas y todas pasan. 82 son unitarias: prueban las reglas
  solas, sin base de datos. Y 128 son de integración: arrancan la aplicación con un MySQL. Además, lo probé a
  mano con Telegram, con dos cuentas que creé, y ahí encontré fallos que las automáticas no veían, como el del CSV.»
- Es «CSV», no «CSW».
- El fallo del CSV, para decirlo (01/12): «Al sumar en la hoja de cálculo la duración de los tramos, salía un
  minuto menos que el total del panel, porque cada tramo se cortaba a minutos. Lo arreglé poniendo la duración
  en horas, minutos y segundos, y ahora cuadra.»
- Si preguntan por más: en Excel en la web el CSV salía todo en una columna (siempre separa por comas). Se dejó
  así porque LibreOffice en español lo abre bien; en Excel en la web se arregla con «Dividir texto en columnas».

### Objetivos y límites (diapositiva 17)

- Objetivos: fichar con un toque y vincular con un código; panel con gestión, filtros y exportación para una
  auditoría; correcciones sin borrar el original, para que el registro sea fiable, como pide «la normativa de
  registro horario» (no «la Constitución»); aislamiento entre empresas comprobado; las tres funciones opcionales.
- Límites: «es un proyecto académico: funciona en local y sin HTTPS, porque no está publicado» (sin «no está
  solucionado»); Telegram es un tercero, solo se envían horas y totales; fichar por otra persona, como mejora
  futura con ubicación, biometría o foto; pulir el formato del CSV para Excel en la web.

### Lo siguiente (diapositiva 18)

- Engancharlo con las capas: «como las reglas no saben que existe Telegram, añadir Slack, Teams o WhatsApp solo
  es cambiar la capa de fuera».
- Slack: «tiene una API gratuita y es muy sencillo de integrar». Teams: sin coste de API, pero pide una
  organización de Microsoft 365. WhatsApp: los mensajes se cobran por unidad.
- Nube: «webhook» (no «Webhub») y HTTPS, datos en la UE y cifrados, y «copias de seguridad» (no «de antaños»)
  durante cuatro años.

### Formas de desarrollar con IA (diapositiva 4, añadido tras la pasada final)

- Decirlo en español: «desarrollo guiado por especificaciones».
- Frase: «Para hacerlo seguí el desarrollo guiado por especificaciones. Consiste en escribir primero qué debe
  hacer el software y por qué, y después implementarlo. Es lo contrario de la programación por intuición, donde
  se le van pidiendo cosas a la IA sin seguir ningún plan.»
- En pantalla, en lugar del cronograma, cuatro formas de desarrollar con IA: programación por intuición (vibe
  coding), asistente de código (programación en pareja con la IA), desarrollo guiado por pruebas (TDD) y
  desarrollo guiado por especificaciones (SDD), la que he seguido. En la nota solo se nombran: no alargar.

## Pasada final (15/12)

Todas las correcciones de arriba están ya en las notas de su diapositiva como frase final para leer; las notas
ya no llevan la lista de correcciones aparte. Los tiempos de cada nota salen del número de palabras (unos 140
por minuto y una pausa): la lectura completa dura unos 12 minutos y 45 segundos. La diapositiva 4 (método) es la
más larga (unos 2 minutos): si hay que recortar, empezar por ahí.

## Ensayo cronometrado del 15/12 (ya aplicado)

Aplicado a las notas, al guion y a la guía al terminar el ensayo (unos 13 minutos de corrido).

- **El tribunal es una sola persona: la tutora.** Pasar a singular todo lo que esté en plural en las notas,
  el guion y la guía: «os presento» → «te presento» o «presento», «tenéis» → «tienes», «como vais a ver» →
  «como vas a ver», «el tribunal» → «la tutora».
- Decir «Claude Code», no «Cloud Code».
- «Las decisiones son mías», no «ediciones».
- Thymeleaf se pronuncia «taim-lif», no «TimeLive».
- «Si una entrada lleva más de 16 horas, la app lo marca», no «entidad» ni «la API».
- El profesor de Android del curso pasado se llama Joan (puede ir en la nota de la diapositiva 4).
- El detalle técnico del aislamiento (`@AuthenticationPrincipal`, `findByIdAndEmpresaId`) se queda en la nota
  de la diapositiva 5, pero entre paréntesis: no se dice.
- Respuesta a «¿por qué Telegram?»: «Su API es gratuita, el bot se crea en minutos y funciona en mi PC sin
  publicar nada en Internet. Además, ya lo conocía bien.»
- Capturas: «En vez de una demo en directo, que siempre es arriesgada, te enseño el ensayo que hice el 2 de
  diciembre con una cuenta real de Telegram.» El código de vinculación se lo da la empresa desde el panel.
  «Carmen abre el enlace y su cuenta queda vinculada; el bot le explica qué datos se guardan.»
- Límites: mantener «también tiene límites y prefiero contarlos yo».
- Comparativa (reserva, diapositiva 19): rematar con «Son productos de pago. Sesame HR se usa con su propia app;
  la mía funciona desde un chat que el empleado ya usa.» No decir que Control Laboral necesita su propia app:
  también deja fichar por WhatsApp y Telegram.
- Diapositiva 4 recortada (de unos 2:10 a 1:45) porque de corrido salían 13 minutos.
