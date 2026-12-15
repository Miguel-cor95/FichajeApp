# Guion de la defensa

Lo que se dice en cada diapositiva (20 minutos en total con las preguntas). Se genera a partir de las notas de la presentación con generar_guion.py. Lo que va entre paréntesis no se dice: es para las preguntas o son correcciones del ensayo.

## 1. FichajeApp (0:20)

Buenos días. Soy Miguel Cortés y os presento FichajeApp, mi proyecto de fin de ciclo.
Es una aplicación para registrar la jornada: los empleados fichan desde Telegram y la empresa lo gestiona desde una web.

(Antes de empezar: pantalla completa compartida y notificaciones silenciadas. Son 20 minutos en total con las preguntas: la exposición dura unos 12 y medio. Lo que va entre paréntesis o tras «Si preguntan» no se dice: es para las preguntas.)

## 2. Todo empezó con un «buenos días» (0:25)

En mis prácticas, cada día empieza con un «buenos días» en el chat del equipo.
Ese mensaje marca cuándo empiezo a trabajar, pero no queda registrado en ningún sitio.
Y pensé: ¿y si ese mismo gesto sirviera para fichar?
Así nació FichajeApp.

## 3. Lo que pide la ley: artículo 34.9 (0:40)

Además, fichar es obligatorio.
Desde mayo de 2019, el artículo 34.9 del Estatuto de los Trabajadores obliga a tres cosas.
Es obligatorio en todas las empresas, también en teletrabajo.
Uno: registrar cada día la hora de inicio y la de fin.
Dos: conservarlo durante cuatro años.
Tres: tenerlo disponible para el trabajador, sus representantes y la Inspección de Trabajo.
Muchas pequeñas empresas lo llevan en papel o en una hoja de cálculo. Eso se olvida, y se puede cambiar sin dejar rastro.

(Si preguntan por el teletrabajo: la ley de trabajo a distancia de 2021 también obliga a registrarlo.)

## 4. Cómo lo hice: primero especificar (2:10)

Para hacerlo seguí el desarrollo guiado por especificaciones.
Consiste en escribir primero qué debe hacer el software y por qué, y después implementarlo.
Es lo contrario de la programación por intuición, donde se le van pidiendo cosas a la IA sin seguir ningún plan. Abajo tenéis otras formas de trabajar, como el asistente de código o el desarrollo guiado por pruebas.
Lo elegí porque el profesor de Android del curso pasado nos enseñó a desarrollar con la IA así, y me gustó.
Empecé por la constitución: los principios que no cambian. Por ejemplo: «un fichaje nunca se borra ni se sobrescribe; una corrección crea un registro nuevo». Es así para cumplir la ley, que obliga a conservar los registros cuatro años y que sean fiables.
Después escribí qué tenía que hacer la aplicación y por qué: la especificación.
Después hice el plan técnico, que es el cómo. Ahí elegí la tecnología y razoné 22 decisiones antes de programar.
Usé Java 21 con Spring Boot, que ya trabajamos el curso pasado, así que conozco la tecnología. MySQL como base de datos, Flyway para crear las tablas, y un panel web con Thymeleaf y Spring Security para el login.
Y para Telegram, llamé a su API directamente, sin librería, para que el fichaje se guarde antes de confirmarlo.
Luego lo dividí en 39 tareas, cada una con su prueba.
Y solo entonces programé.
Me sirvió para resolver las dudas antes de escribir código. Por ejemplo: a mí en el trabajo alguna vez se me olvidaba fichar la salida.
Por eso, si una entrada lleva más de 16 horas abierta, la app la marca como pendiente: al empleado le llega un aviso por Telegram, y al administrador le sale destacada en el panel para que la corrija.

(Si preguntan por el número de decisiones: 22 en el plan aprobado el 24/11, y cuatro más (D-23 a D-26) que salieron al programar, el 29 y el 30/11.)

## 5. El objetivo: fichar con un mensaje (1:05)

El objetivo es que fichar sea tan fácil como escribir en el chat, y que el registro sea fiable.
La aplicación tiene dos partes.
El empleado pulsa Entrada en el bot de Telegram, y se registra la entrada con la fecha y la hora exacta. Igual con la salida. También puede consultar sus horas.
El administrador lo ve en el panel web: filtra los fichajes, los corrige (la corrección se guarda aparte y el original no se toca), los exporta a CSV para una auditoría y gestiona los empleados.
Y cada administrador solo ve los datos de su propia empresa. Es por privacidad: así los datos de una empresa nunca se mezclan con los de otra.
En el código lo hace la clase AdministradorDetalles, que guarda la empresa del administrador al iniciar sesión, y todas las consultas del panel filtran por esa empresa.

(Si preguntan más por el aislamiento: la empresa nunca viene del navegador. Los controladores la sacan de la sesión con @AuthenticationPrincipal, los servicios como EmpleadosServicio buscan con findByIdAndEmpresaId, y AislamientoIT lo comprueba: un empleado de otra empresa da 404. Código en la diapositiva 21.)

(Si preguntan por qué Telegram: su API es gratuita, el bot se crea en minutos y funciona en mi PC sin publicar nada en Internet. WhatsApp cobra por mensaje y necesita una dirección pública con HTTPS.)

## 6. He usado IA, y sé explicar lo que entrego (0:30)

Para hacerlo he usado IA: Claude Code.
Me ayudó a debatir la arquitectura y las alternativas, a generar el código y a guiarme en las pruebas.
La idea, los requisitos y las decisiones son míos. Y probé la aplicación con cuentas reales, buscando fallos.
Lo que generó lo he revisado y probado, y sé explicarlo, como vais a ver ahora.

## 7. Las reglas no saben que existe Telegram (0:45)

La aplicación está organizada en capas.
Abajo, el dominio: las reglas, en Java puro, sin Telegram ni base de datos.
En medio, los casos de uso: fichar, corregir, exportar.
Y arriba, lo que habla con el exterior: el bot, la web y MySQL.
Así, si mañana quiero usar WhatsApp en vez de Telegram, solo cambio esa parte, y las reglas no se tocan.
A la derecha está el recorrido de un mensaje: primero se guarda, y solo después se confirma a Telegram. Así no se pierde ningún fichaje.

## 8. Las reglas: ¿se acepta esta entrada? (0:40)

Este es el árbitro: decide si se acepta cada fichaje.
Uno: juzga con la hora en que se envió el mensaje, no con la hora en que llega. Si la app estuvo parada, el fichaje cuenta igual.
Dos: si ya hay una entrada abierta, rechaza la segunda.
Tres: si una entrada lleva más de 16 horas abierta, deja fichar otra con aviso, para no bloquear al empleado.
Cuatro: no devuelve un sí o un no. Devuelve un motivo, y así el bot sabe qué contestar.

(Si preguntan por qué no excepciones: rechazar una doble entrada es un caso normal, no un error.)

## 9. Lo difícil son las horas (0:45)

Lo más difícil fueron las horas.
Un turno de 22:00 a 06:00 dura 8 horas. Pero la noche del cambio de hora de marzo dura 7, y la de octubre, 9.
Uno: el turno cuenta entero en el día en que se entró.
Dos: guardo el momento exacto en UTC, y así el cambio de hora sale bien solo.
Tres: si alguien lleva más de 16 horas sin fichar la salida, se da por olvidada. Suma cero, y la hora de salida la corrige el administrador.

(Si preguntan por qué Instant y no LocalDateTime: LocalDateTime no tiene zona y daría siempre 8 horas.)

## 10. Guardar: todo o nada, y una sola vez (0:40)

Este servicio guarda cada fichaje.
Uno: es una transacción. Todo o nada, como una transferencia bancaria: el fichaje y la marca de mensaje atendido se guardan juntos, o no se guarda nada.
Dos: Telegram puede reenviar el mismo mensaje por un fallo de red. Si ya está apuntado, se ignora.
Tres: se guarda con persist, que falla si ya existe. Así nunca hay duplicado.
Cuatro: mientras ficha, bloqueo al empleado, para que no se cruce con una corrección desde la web.

(Si preguntan por qué bloquear al empleado y no el fichaje: el fichaje todavía no existe. Si preguntan por los dos @Transactional: el segundo se une a la transacción del primero, que es la propagación por defecto.)

## 11. Confirmar a Telegram solo lo guardado (0:40)

Esta es la parte que habla con Telegram. Tenía dos maneras de conectarme: con una librería o directamente con su API. Elegí directamente.
Telegram guarda cada mensaje hasta que le confirmo que lo tengo.
Uno: primero lo guardo.
Dos: si falla algo pasajero, como MySQL parado, no confirmo, y Telegram lo reenvía.
Tres: solo cuando está guardado, confirmo.
Cuatro: al final, respondo al empleado.
No usé la librería más conocida porque confirma antes de guardar: si la app se cayera justo ahí, se perdería el fichaje.

(Si preguntan qué pasa si se cae entre guardar y confirmar: Telegram lo reenvía y, como ya está apuntado, se ignora. El fichaje está; lo que se pierde es la confirmación al empleado.)

## 12. Un fichaje no se puede reescribir (0:35)

Un fichaje no se puede reescribir.
Si el administrador lo corrige, se crea una fila nueva, con quién lo cambió, cuándo y por qué.
Uno: no depende solo de mi código. El usuario de MySQL de la aplicación solo puede insertar fichajes, y no puede borrar nada. Es el principio de mínimo privilegio.
Dos: la hora que vale se calcula al leer, aplicando las correcciones sobre el original.

(Si preguntan quién crea las tablas: otro usuario de MySQL, fichajeapp_migra, que solo lo usa Flyway para crear y actualizar las tablas al arrancar.)

## 13. Funcionando (1/3): vincular la cuenta (0:35)

En vez de una demo en directo, os enseño el ensayo completo que hice el 2 de diciembre, con una cuenta real de Telegram.
Para usar la app, el empleado primero vincula su cuenta con un código que le da su empresa desde el panel, y que caduca a las 24 horas. Aquí lo veis (señalar la captura).
Carmen abre el enlace y su cuenta queda vinculada. El bot le explica qué datos se guardan.

## 14. Funcionando (2/3): fichar, consultar y exportar (0:20)

Carmen pulsa Entrada y el bot se lo confirma.
Con Hoy ve las horas que lleva.
Cuando pulsa Salida, le da el total del día.
Y la administradora ve ese tramo en el panel y lo exporta a CSV.

## 15. Funcionando (3/3): corregir y avisar (0:20)

La administradora corrige una salida y tiene que escribir el motivo, que es obligatorio.
El original se queda, la corrección va debajo, y a Carmen le llega un aviso por Telegram.
(Señalar la captura sin repetirlo.)

## 16. 210 pruebas automáticas, todas en verde (0:45)

Tengo 210 pruebas automáticas, y todas pasan.
82 son unitarias: prueban las reglas solas, sin base de datos.
128 son de integración: arrancan la aplicación con un MySQL de verdad.
Además, lo probé a mano con Telegram, con dos cuentas que creé, y ahí encontré fallos que las automáticas no veían, como el del CSV.
Al sumar en la hoja de cálculo la duración de los tramos, salía un minuto menos que el total del panel, porque cada tramo se cortaba a minutos. Lo arreglé poniendo la duración en horas, minutos y segundos, y ahora cuadra.

(Si preguntan por más: en Excel en la web el CSV salía todo en una columna, porque siempre separa por comas. Lo dejé así porque LibreOffice en español lo abre bien, y en Excel en la web se arregla con «Dividir texto en columnas».)

(Captura del aislamiento: diapositiva 22. Seguridad y RGPD: 23. Errores encontrados: 24.)

## 17. Objetivos cumplidos, con límites conocidos (0:55)

He cumplido los objetivos.
Se puede fichar con un toque y vincular la cuenta con un código.
El panel tiene gestión, filtros y exportación para una auditoría.
Las correcciones no borran el original, para que el registro sea fiable, como pide la normativa de registro horario.
El aislamiento entre empresas está comprobado.
Y están hechas las tres funciones opcionales.
También tiene límites, y prefiero contarlos yo.
Es un proyecto académico: funciona en local y sin HTTPS, porque no está publicado.
Telegram es un tercero: por eso solo se envían horas y totales.
Alguien podría fichar por otra persona. Como mejora futura, se podría pedir ubicación, biometría o una foto.
Y habría que pulir el formato del CSV para Excel en la web.

## 18. Lo siguiente: más canales y la nube (0:40)

Como siguiente paso, más canales. Como las reglas no saben que existe Telegram, añadir Slack, Teams o WhatsApp solo es cambiar la capa de fuera.
Slack tiene una API gratuita y es muy sencillo de integrar.
Teams no cobra por la API, pero pide una organización de Microsoft 365.
Y en WhatsApp los mensajes se cobran por unidad.
Para llevarla a la nube haría falta webhook y HTTPS, los datos en la Unión Europea y cifrados, y copias de seguridad durante cuatro años.
Muchas gracias. ¿Preguntas?
