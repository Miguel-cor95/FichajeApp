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
