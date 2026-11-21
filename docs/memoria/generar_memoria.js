// Genera la memoria del proyecto (Memoria_FichajeApp.docx).
// Uso: node docs/memoria/generar_memoria.js
// El texto en amarillo marca lo que falta por completar.

const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  LevelFormat, TableOfContents, PageBreak, Footer, Header, PageNumber, ImageRun,
} = require("docx");

const FONT = "Calibri";
const ACCENT = "1F4E79";
const PAGE_W = 11906; // A4
const MARGIN = 1418;  // 2,5 cm
const CONTENT_W = PAGE_W - 2 * MARGIN;

// ---------- Ayudas ----------

// Convierte "texto **negrita** texto" en TextRuns.
function runs(text, extra = {}) {
  return text.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((part) =>
    part.startsWith("**")
      ? new TextRun({ text: part.slice(2, -2), bold: true, ...extra })
      : new TextRun({ text: part, ...extra })
  );
}

const p = (text, opts = {}) =>
  new Paragraph({ children: runs(text), spacing: { after: 120, line: 300 }, alignment: AlignmentType.JUSTIFIED, ...opts });

const pending = (text) =>
  new Paragraph({
    children: [new TextRun({ text: `[PENDIENTE] ${text}`, shading: { type: ShadingType.CLEAR, fill: "FFFF00", color: "auto" }, italics: true })],
    spacing: { after: 120, line: 300 },
  });

const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)], pageBreakBefore: true });
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] });
const h3 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(text)] });

const bullet = (text) =>
  new Paragraph({ children: runs(text), numbering: { reference: "bullets", level: 0 }, spacing: { after: 60, line: 300 } });

const border = { style: BorderStyle.SINGLE, size: 4, color: "A6A6A6" };
const borders = { top: border, bottom: border, left: border, right: border };

function cell(text, width, { header = false, shade, keep = false } = {}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    shading: header
      ? { fill: ACCENT, type: ShadingType.CLEAR, color: "auto" }
      : shade ? { fill: shade, type: ShadingType.CLEAR, color: "auto" } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ keepNext: keep, children: runs(text, header ? { bold: true, color: "FFFFFF" } : {}) })],
  });
}

// keep: mantiene la tabla entera en la misma página que su pie.
function table(headers, rows, widths, { keep = false } = {}) {
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, widths[i], { header: true, keep })) }),
      ...rows.map((r, ri) =>
        new TableRow({ children: r.map((c, i) => cell(c, widths[i], { shade: ri % 2 ? "F2F2F2" : undefined, keep })) })
      ),
    ],
  });
}

let nTabla = 0, nFigura = 0;
const caption = (text) =>
  new Paragraph({ children: [new TextRun({ text, italics: true, size: 18, color: "595959" })], spacing: { before: 60, after: 240 }, alignment: AlignmentType.CENTER });

const tcap = (text) => caption(`Tabla ${++nTabla}. ${text}`);
const fcap = (text) => caption(`Figura ${++nFigura}. ${text}`);

// Imagen centrada, ajustada a un ancho en píxeles.
function img(file, widthPx) {
  const data = fs.readFileSync(path.join(__dirname, "img", file));
  const w = data.readUInt32BE(16), h = data.readUInt32BE(20); // cabecera PNG
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    keepNext: true,
    spacing: { before: 120 },
    children: [new ImageRun({ type: "png", data, transformation: { width: widthPx, height: Math.round(h * widthPx / w) } })],
  });
}

// ---------- Portada ----------

const portada = [
  new Paragraph({ spacing: { before: 2400 }, children: [] }),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "MEMORIA DEL PROYECTO", size: 28, color: "595959", bold: true })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 240, after: 240 }, children: [new TextRun({ text: "FichajeApp", size: 72, bold: true, color: ACCENT })] }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: "Sistema de registro de jornada laboral con bot de Telegram y panel web de administración", size: 28 })],
  }),
  new Paragraph({ spacing: { before: 2400 }, children: [] }),
  ...[
    ["Alumno/a", "[PENDIENTE: nombre y apellidos]"],
    ["Ciclo formativo", "[PENDIENTE: ciclo]"],
    ["Centro", "Campus Digitech"],
    ["Tutor/a", "[PENDIENTE: nombre del tutor/a]"],
    ["Fecha de entrega", "[PENDIENTE: fecha] (límite: 14/01/2027)"],
  ].map(([k, v]) =>
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [
        new TextRun({ text: `${k}: `, bold: true }),
        new TextRun(v.startsWith("[PENDIENTE") ? { text: v, shading: { type: ShadingType.CLEAR, fill: "FFFF00", color: "auto" } } : v.includes("[PENDIENTE")
          ? { text: v, shading: { type: ShadingType.CLEAR, fill: "FFFF00", color: "auto" } } : { text: v }),
      ],
    })
  ),
];

// ---------- Índice ----------

const indice = [
  new Paragraph({ children: [new PageBreak()] }),
  new Paragraph({ children: [new TextRun({ text: "Índice", bold: true, size: 32, color: ACCENT })], spacing: { after: 240 } }),
  new TableOfContents("Índice", { hyperlink: true, headingStyleRange: "1-3" }),
  new Paragraph({
    children: [new TextRun({ text: "(En Word: clic derecho sobre el índice → «Actualizar campos» para que aparezcan los números de página.)", italics: true, size: 18, color: "808080" })],
  }),
];

// ---------- Contenido ----------

const contenido = [
  // 1
  h1("1. Introducción"),
  p("**FichajeApp** es una aplicación para el **registro de la jornada laboral** pensada para pequeñas y medianas empresas. Los empleados fichan la entrada y la salida desde **Telegram**, una aplicación de mensajería que ya llevan en el móvil, sin tener que instalar nada nuevo ni acudir a un terminal físico. Cada empresa dispone además de un **panel web de administración** desde el que consultar y gestionar los fichajes de su plantilla."),
  p("La aplicación es **multiempresa**: varias empresas comparten la misma instalación, pero cada administrador solo puede ver y gestionar los datos de la suya."),
  h2("1.1. Origen de la idea"),
  p("La idea del proyecto nace de la experiencia del **teletrabajo**. Cuando se trabaja desde casa, es habitual que la jornada empiece con un mensaje en la aplicación de mensajería del equipo, normalmente **Microsoft Teams** o **WhatsApp**: un «buenos días, empiezo» que, en la práctica, marca el inicio de la jornada, pero que no queda guardado como registro horario. FichajeApp propone aprovechar ese mismo gesto: que fichar sea tan sencillo como escribir un mensaje en la aplicación que el trabajador ya tiene abierta."),
  p("El teletrabajo tiene hoy un peso importante en España. Según la VI Radiografía del Teletrabajo de InfoJobs (2026), **uno de cada cuatro ocupados teletrabaja**: un 19 % en modalidad híbrida y un 6 % totalmente en remoto."),
  p("En cuanto a las aplicaciones, **WhatsApp** es la más extendida: según el Estudio de Redes Sociales 2026 de IAB Spain, la utiliza el **94 % de los internautas** cada mes. En el entorno de empresa también está muy presente **Microsoft Teams**, la herramienta de comunicación de Microsoft 365, y en menor medida se usan **Telegram** y **Slack**."),
  pending("Si se encuentra un dato fiable de uso de Teams y Slack en las empresas españolas, añadirlo aquí con su fuente."),
  h2("1.2. Alcance de esta versión"),
  p("El objetivo a largo plazo es que el empleado pueda fichar desde cualquiera de estas aplicaciones. Esta primera versión empieza por **Telegram**, porque su API es gratuita y permite hacer la demostración desde un PC sin publicar la aplicación en Internet. **Slack**, **Microsoft Teams** y **WhatsApp** quedan como líneas futuras: WhatsApp cobra por mensaje y Teams requiere una organización de Microsoft 365 para poder probar el bot (apartado 12.2)."),

  // 2
  h1("2. Justificación y marco legal"),
  p("Desde mayo de 2019, el **artículo 34.9 del Estatuto de los Trabajadores** obliga a todas las empresas a garantizar el registro diario de la jornada de sus trabajadores. Los puntos de la norma que condicionan el diseño de la aplicación son:"),
  bullet("El registro debe incluir el **horario concreto de inicio y de finalización** de la jornada de cada trabajador."),
  bullet("La empresa debe **conservar los registros durante cuatro años**."),
  bullet("Los registros deben estar a disposición de los **trabajadores**, de sus **representantes legales** y de la **Inspección de Trabajo y Seguridad Social**."),
  p("La obligación alcanza también al **teletrabajo**. El **artículo 14 de la Ley 10/2021, de trabajo a distancia**, establece que el registro horario debe reflejar fielmente el tiempo que la persona que trabaja a distancia dedica a su actividad laboral, incluido el **inicio y la finalización de la jornada**."),
  p("Muchas pequeñas empresas siguen cumpliendo esta obligación con hojas en papel o de cálculo, que son fáciles de olvidar, de modificar sin dejar rastro y difíciles de consultar. En el teletrabajo el problema es mayor, porque no hay un terminal de fichaje en la oficina y el inicio de la jornada suele quedar reducido a un mensaje informal. FichajeApp busca ofrecer una alternativa sencilla para el empleado y con un registro fiable para la empresa."),
  pending("Añadir, si se quiere, una comparativa breve con soluciones existentes en el mercado."),

  // 3
  h1("3. Objetivos"),
  h2("3.1. Objetivo general"),
  p("Desarrollar una aplicación que permita a los empleados de varias empresas registrar su jornada desde Telegram y a cada empresa gestionar esos registros desde un panel web, cumpliendo los requisitos del artículo 34.9 del Estatuto de los Trabajadores."),
  h2("3.2. Objetivos específicos"),
  bullet("Permitir al empleado **fichar la entrada y la salida** mediante un bot de Telegram."),
  bullet("Ofrecer un **panel web de administración** con inicio de sesión para consultar y gestionar los fichajes."),
  bullet("Garantizar el **aislamiento entre empresas**: cada administrador solo accede a los datos de la suya."),
  bullet("Permitir la **corrección de fichajes** erróneos dejando constancia de la corrección."),
  bullet("Aplicar las **reglas de negocio** que evitan registros incorrectos: doble entrada, mensajes duplicados de Telegram, jornadas que quedan abiertas, jornadas que cruzan la medianoche y cambios de hora."),
  bullet("Mantener el esquema de la base de datos **versionado** y cubrir las reglas de negocio con **pruebas automáticas**."),
  pending("Revisar la lista de objetivos cuando esté cerrado el alcance definitivo."),

  // 4-7
  h1("4. Análisis de requisitos"),
  h2("4.1. Requisitos funcionales"),
  pending("Listar los requisitos funcionales (RF-01, RF-02…) del empleado y del administrador."),
  h2("4.2. Requisitos no funcionales"),
  pending("Seguridad, aislamiento entre empresas, conservación de datos 4 años, rendimiento, usabilidad…"),
  h2("4.3. Reglas de negocio"),
  p("Desde el inicio se han identificado los siguientes casos que la aplicación debe tratar correctamente:"),
  table(
    ["Caso", "Descripción"],
    [
      ["Doble entrada", "El empleado intenta fichar la entrada cuando ya tiene una jornada abierta."],
      ["Actualización duplicada de Telegram", "Telegram puede entregar el mismo mensaje más de una vez; no debe generar dos fichajes."],
      ["Jornada abierta", "El empleado olvida fichar la salida y la jornada queda sin cerrar."],
      ["Medianoche", "Jornadas que empiezan un día y terminan al siguiente."],
      ["Cambio de hora", "Jornadas que coinciden con el cambio de horario de verano o de invierno."],
    ],
    [2800, CONTENT_W - 2800]
  ),
  tcap("Reglas de negocio identificadas."),
  pending("Explicar cómo se resuelve cada caso cuando esté implementado."),

  h1("5. Diseño de la aplicación"),
  h2("5.1. Arquitectura"),
  p("La aplicación se organiza en tres partes que comparten el mismo lenguaje (Java) y la misma base de datos:"),
  bullet("**Núcleo:** contiene las entidades y las reglas de negocio del registro de jornada."),
  bullet("**Bot de Telegram:** canal por el que el empleado ficha. La comunicación con Telegram se encapsula en un **adaptador aislado**, de forma que el resto de la aplicación no depende de la librería concreta que se use. Este mismo diseño permitirá añadir otros canales de mensajería en el futuro (apartado 12.2) sin modificar el núcleo."),
  bullet("**Panel de administración:** aplicación web, renderizada en el servidor, desde la que el administrador gestiona su empresa."),
  pending("Insertar diagrama de arquitectura."),
  h2("5.2. Modelo de datos"),
  p("La base de datos relacional guarda, entre otros, las **empresas**, los **empleados**, los **fichajes** y las **correcciones**."),
  pending("Insertar diagrama entidad-relación y describir cada tabla."),
  h2("5.3. Diseño de la interfaz"),
  pending("Conversación del bot y bocetos/capturas de las pantallas del panel."),

  h1("6. Seguridad y protección de datos"),
  p("El acceso al panel requiere inicio de sesión y los permisos se limitan por empresa, de modo que un administrador no puede consultar datos de otra. Este aislamiento se comprobará con una prueba de integración específica entre dos empresas ficticias."),
  pending("Completar: tratamiento de datos personales (RGPD), almacenamiento de contraseñas, conservación durante 4 años."),

  h1("7. Pruebas"),
  p("Se prevén dos niveles de pruebas:"),
  bullet("**Pruebas unitarias (JUnit 5)** de las reglas de negocio de la Tabla 1."),
  bullet("**Pruebas de integración (Spring Boot Test con MySQL real)**, incluida la prueba de aislamiento entre dos empresas ficticias."),
  pending("Añadir los casos de prueba y sus resultados cuando se ejecuten."),

  // 8
  h1("8. Gestión del proyecto"),
  h2("8.1. Metodología"),
  p("El proyecto se organiza en **seis fases**: análisis, diseño, implementación, pruebas, documentación, y despliegue y evaluación. Las fases no son estrictamente secuenciales: las pruebas empiezan mientras todavía se está implementando, y la documentación se redacta en paralelo durante todo el proyecto, a medida que se completa cada fase."),
  p("Cada fase se registra como una incidencia (issue) del repositorio de GitHub (de la #3 a la #8) y se sigue desde **GitHub Projects**, donde un campo **Fase** agrupa las tareas y les asigna un color."),
  p("Para controlar el riesgo de retraso se fijan dos puntos de control:"),
  bullet("**Punto de control (26/11/2026):** si para ese día los fichajes no se guardan en la base de datos con sus pruebas, se recorta el alcance: el panel queda en consulta y exportación, y las correcciones pasan a líneas futuras."),
  bullet("**Congelación del código (01/12/2026):** a partir de ese día no se añaden funcionalidades nuevas; solo se corrigen errores."),
  pending("Ampliar la descripción de la metodología si la plantilla lo pide."),
  h2("8.2. Planificación"),
  p("La planificación y el seguimiento de las tareas se realizan con **GitHub Projects**, el tablero integrado en el propio repositorio del proyecto. Permite organizar las tareas por estado (pendiente, en curso, terminada) y visualizarlas en forma de cronograma. La Tabla 2 resume las fechas de cada fase."),
  table(
    ["Fase", "Inicio", "Fin"],
    [
      ["1. Análisis", "21/11/2026", "21/11/2026"],
      ["2. Diseño", "22/11/2026", "23/11/2026"],
      ["3. Implementación", "24/11/2026", "01/12/2026"],
      ["4. Pruebas", "26/11/2026", "02/12/2026"],
      ["5. Documentación", "21/11/2026", "03/12/2026"],
      ["6. Despliegue y evaluación", "02/12/2026", "03/12/2026"],
    ],
    [CONTENT_W - 4000, 2000, 2000]
  ),
  tcap("Fases del proyecto y sus fechas."),
  table(
    ["Hito", "Fecha"],
    [
      ["Creación del repositorio y del entorno de desarrollo", "20/11/2026"],
      ["Inicio de las fases del proyecto", "21/11/2026"],
      ["Punto de control: fichajes guardados con sus pruebas", "26/11/2026"],
      ["Congelación del código", "01/12/2026"],
      ["Fin previsto de las fases", "03/12/2026"],
      ["Fecha límite de entrega", "14/01/2027"],
    ],
    [CONTENT_W - 2800, 2800],
    { keep: true }
  ),
  tcap("Hitos del proyecto."),
  p("La Figura 1 muestra la vista de tabla del proyecto en GitHub Projects, con cada fase agrupada y sus fechas de inicio y fin."),
  img("planificacion_tabla.png", 520),
  fcap("Vista de tabla de las fases en GitHub Projects."),
  p("La Figura 2 muestra el cronograma (vista Roadmap), donde se aprecia la duración de cada fase y cómo se solapan la implementación, las pruebas y la documentación."),
  img("planificacion_cronograma.png", 600),
  fcap("Cronograma del proyecto en GitHub Projects."),

  // 9
  h1("9. Herramientas y Tecnologías Utilizadas"),
  p("A continuación se describen las herramientas y tecnologías empleadas en el proyecto, agrupadas por categorías, junto con la función que cumple cada una."),
  h2("9.1. Control de versiones y gestión"),
  table(["Herramienta", "Función en el proyecto"], [
    ["Git", "Control de versiones del código y de la documentación."],
    ["GitHub", "Alojamiento remoto del repositorio privado FichajeApp y copia de seguridad del código."],
    ["GitHub Projects", "Tablero de tareas y cronograma del proyecto: las seis fases se registran como incidencias, se agrupan con el campo Fase y se visualizan en las vistas de tabla y de cronograma (apartado 8.2)."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Herramientas de control de versiones y gestión."),
  h2("9.2. Asistencia y entorno de desarrollo"),
  table(["Herramienta", "Función en el proyecto"], [
    ["Claude Code (Anthropic)", "Asistente de inteligencia artificial utilizado para debatir la arquitectura, comparar alternativas tecnológicas y configurar el entorno de desarrollo en la nube."],
    ["Entorno en la nube (contenedor Ubuntu 24.04)", "Entorno aislado donde se clona el repositorio y se prueban las instalaciones de Java, Maven y MySQL."],
    ["Visual Studio Code", "Editor, con las extensiones de Java y Spring Boot, para escribir, ejecutar y depurar el código."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Herramientas de asistencia y entorno de desarrollo."),
  h2("9.3. Lenguajes y frameworks"),
  table(["Herramienta", "Función en el proyecto"], [
    ["Java 21 (OpenJDK)", "Lenguaje principal de toda la aplicación: núcleo, bot y panel."],
    ["Maven 3.9", "Gestión de dependencias y construcción del proyecto."],
    ["Spring Boot 4.1.3", "Framework base: configuración, inyección de dependencias y servidor web integrado. Se elige la versión 4.1.3, estable, en lugar de la 4.2.0, publicada muy recientemente."],
    ["Spring Data JPA", "Acceso a la base de datos mediante entidades y repositorios."],
    ["Spring Security", "Inicio de sesión del administrador y control de permisos, de forma que cada administrador solo ve su empresa."],
    ["Thymeleaf", "Plantillas HTML del panel de administración, renderizadas en el servidor."],
    ["Flyway", "Migraciones de la base de datos: el esquema queda versionado en archivos SQL."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Lenguajes y frameworks."),
  h2("9.4. Canal de mensajería"),
  table(["Herramienta", "Función en el proyecto"], [
    ["Telegram Bot API (long polling)", "Canal por el que el empleado ficha la entrada y la salida. El modo long polling permite que la aplicación consulte los mensajes a Telegram, lo que hace posible la demostración desde un PC sin publicar una URL en Internet."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Canal de mensajería."),
  pending("Decidir si la comunicación con Telegram se hace con la librería TelegramBots (módulos sin Spring) o llamando directamente a la API HTTP. El starter de TelegramBots para Spring no se usa porque declara Spring Boot 3.5.5, incompatible con la versión elegida."),
  h2("9.5. Base de datos"),
  table(["Herramienta", "Función en el proyecto"], [
    ["MySQL 8", "Base de datos relacional que almacena empresas, empleados, fichajes y correcciones. Su instalación (versión 8.0.46) se probó en el entorno en la nube."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Base de datos."),
  h2("9.6. Pruebas"),
  table(["Herramienta", "Función en el proyecto"], [
    ["JUnit 5", "Pruebas automáticas de las reglas de negocio: doble entrada, actualización duplicada de Telegram, jornada abierta, medianoche y cambio de hora."],
    ["Spring Boot Test + MySQL", "Pruebas de integración contra una base de datos real, incluida la prueba de aislamiento entre dos empresas ficticias."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Herramientas de pruebas."),

  // 10
  h1("10. Desarrollo del Proyecto"),
  p("En este apartado se muestran las partes más relevantes del código junto con la explicación de su lógica. El código fuente completo se adjunta como anexo (ver apartado 14)."),
  pending("Añadir capturas del código más relevante y su explicación a medida que se desarrolle."),

  // 11-12
  h1("11. Resultados"),
  pending("Capturas de la aplicación funcionando: bot de Telegram y panel de administración."),

  h1("12. Conclusiones y líneas futuras"),
  h2("12.1. Conclusiones"),
  pending("Valoración final y dificultades encontradas."),
  h2("12.2. Líneas futuras: nuevos canales de fichaje"),
  p("Como ampliación del proyecto se prevé que los empleados puedan fichar también desde **Slack**, **Microsoft Teams** y **WhatsApp**, de modo que cada empresa use la herramienta de mensajería con la que ya trabaja. Gracias al adaptador aislado descrito en el apartado 5.1, cada nuevo canal se añadiría como un adaptador más, sin cambiar las reglas de negocio."),
  p("Antes de incluirlos se revisaron las condiciones de uso de cada plataforma (consulta realizada el 20/11/2026):"),
  table(["Canal", "Situación"], [
    ["Slack", "Su API se puede usar sin coste: los espacios de trabajo gratuitos admiten hasta 10 aplicaciones. Además, el modo **Socket Mode** permite recibir los mensajes sin publicar una URL, igual que el long polling de Telegram. Es el canal más sencillo de añadir."],
    ["Microsoft Teams", "La API en sí **no es de pago**: Teams es un canal estándar de Azure AI Bot Service, que no tiene coste. La barrera es el **acceso**: para probar el bot hace falta una organización de Microsoft 365 con Teams en la que un administrador permita subir aplicaciones propias, y el entorno de pruebas gratuito de Microsoft (Microsoft 365 Developer Program) solo está disponible para suscriptores de Visual Studio Professional o Enterprise y para socios de Microsoft. Además, Teams entrega los mensajes en una URL pública (HTTPS), por lo que la demostración no se podría hacer desde el PC como con Telegram."],
    ["WhatsApp", "El acceso a la API (WhatsApp Cloud API de Meta) es gratuito, pero **los mensajes se cobran por unidad**. Desde el 1 de octubre de 2026, Meta cobra también los mensajes de servicio (las respuestas a mensajes que envía el usuario) a partir de los 1.000 gratuitos al mes por número de teléfono, y las plantillas, que son los mensajes que inicia la empresa (por ejemplo, un recordatorio de fichar la salida), se cobran siempre. Las tarifas dependen del país."],
  ], [2000, CONTENT_W - 2000]),
  tcap("Condiciones de los canales de mensajería previstos."),
  p("Por estos motivos, en esta versión se mantiene Telegram como único canal, al ser gratuito, no requerir licencias y permitir la demostración sin publicar la aplicación en Internet."),
  pending("Otras posibles mejoras."),

  // 13
  h1("13. Bibliografía"),
  ...[
    "Agencia Estatal Boletín Oficial del Estado. (2015). Real Decreto Legislativo 2/2015, de 23 de octubre, por el que se aprueba el texto refundido de la Ley del Estatuto de los Trabajadores (art. 34.9). https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430#a34 [Consulta: 20/11/2026]",
    "Agencia Estatal Boletín Oficial del Estado. (2021). Ley 10/2021, de 9 de julio, de trabajo a distancia (art. 14). https://www.boe.es/buscar/act.php?id=BOE-A-2021-11472 [Consulta: 20/11/2026]",
    "IAB Spain. (2026). Estudio de Redes Sociales 2026. https://iabspain.es/iab-spain-presenta-estudio-rrss-2026/ [Consulta: 20/11/2026]",
    "MuyPymes. (2026, 24 de septiembre). ¿Cómo de importante es el teletrabajo en España? [Datos de la VI Radiografía del Teletrabajo de InfoJobs]. https://www.muypymes.com/2026/09/24/importante-teletrabajo-espana [Consulta: 20/11/2026]",
    "Spring. (s. f.). Spring Boot documentation. https://docs.spring.io/spring-boot/ [Consulta: 20/11/2026]",
    "Apache Software Foundation. (s. f.). Maven Central Repository. https://repo.maven.apache.org/maven2/ [Consulta: 20/11/2026]",
    "Telegram. (s. f.). Telegram Bot API. https://core.telegram.org/bots/api [Consulta: 20/11/2026]",
    "Lagus, R. (s. f.). TelegramBots [Repositorio de código]. GitHub. https://github.com/rubenlagus/TelegramBots [Consulta: 20/11/2026]",
    "Meta. (s. f.). Pricing on the WhatsApp Business Platform. Meta for Developers. https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing [Consulta: 20/11/2026]",
    "Meta. (s. f.). Upcoming pricing updates for Meta Business Agent, service and utility messages. Meta for Developers. https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages [Consulta: 20/11/2026]",
    "Microsoft. (s. f.). Azure AI Bot Service. https://azure.microsoft.com/en-us/products/ai-services/ai-bot-service [Consulta: 20/11/2026]",
    "Microsoft. (s. f.). Upload your custom app. Microsoft Learn. https://learn.microsoft.com/en-us/microsoftteams/platform/concepts/deploy-and-publish/apps-upload [Consulta: 20/11/2026]",
    "Microsoft. (s. f.). Join the Microsoft 365 Developer Program with a Visual Studio Professional or Enterprise subscription. Microsoft Learn. https://learn.microsoft.com/office/developer-program/join-with-visual-studio [Consulta: 20/11/2026]",
    "Slack. (s. f.). Usage limits for free workspaces. Slack Help Center. https://slack.com/help/articles/115002422943 [Consulta: 20/11/2026]",
    "Campus Digitech. (s. f.). Plantilla de memoria del proyecto y memoria de ejemplo [Documentación interna].",
  ].map((ref) => new Paragraph({ children: [new TextRun(ref)], spacing: { after: 160, line: 300 }, indent: { left: 567, hanging: 567 } })),

  // 14
  h1("14. Anexos"),
  h2("Anexo A. Código fuente"),
  p("El código fuente completo de la aplicación no se incluye en el cuerpo de la memoria; se entrega como anexo o como archivo aparte."),
  pending("Confirmar con el tutor el formato de entrega del código: ZIP, enlace al repositorio de GitHub o anexo dentro del PDF."),
];

// ---------- Documento ----------

const doc = new Document({
  creator: "FichajeApp",
  title: "Memoria del proyecto FichajeApp",
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 32, bold: true, color: ACCENT },
        paragraph: { spacing: { before: 0, after: 240 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 26, bold: true, color: ACCENT },
        paragraph: { spacing: { before: 300, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 23, bold: true, color: "404040" },
        paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: {
    config: [{
      reference: "bullets",
      levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } } }],
    }],
  },
  features: { updateFields: true },
  sections: [
    {
      properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } }, titlePage: true },
      headers: {
        default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "FichajeApp · Memoria del proyecto", size: 18, color: "808080" })] })] }),
        first: new Header({ children: [] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "808080" })] })] }),
        first: new Footer({ children: [] }),
      },
      children: [...portada, ...indice, ...contenido],
    },
  ],
});

const out = path.join(__dirname, "Memoria_FichajeApp.docx");
Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(out, buf);
  console.log("Generado:", out);
});
