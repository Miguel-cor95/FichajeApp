// Genera la memoria del proyecto (Memoria_FichajeApp.docx).
// Uso: node docs/memoria/generar_memoria.js
// El texto en amarillo marca lo que falta por completar.

const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  LevelFormat, TableOfContents, PageBreak, Footer, Header, PageNumber, ImageRun, TabStopType,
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
    children: [new TextRun({ text: `[Por completar] ${text}`, shading: { type: ShadingType.CLEAR, fill: "FFFF00", color: "auto" }, italics: true })],
    spacing: { after: 120, line: 300 },
  });

const h1 = (text, { salto = false } = {}) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)], pageBreakBefore: salto });
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] });
const h3 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(text)] });
const h4 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_4, children: [new TextRun(text)] });
// Título sin número y fuera del índice (Resumen, Abstract, Bibliografía y anexos).
const titulo = (text, { salto = false } = {}) => new Paragraph({
  pageBreakBefore: salto, keepNext: true, spacing: { before: salto ? 0 : 480, after: 240 },
  children: [new TextRun({ text, bold: true, size: 32, color: ACCENT })],
});

const bullet = (text) =>
  new Paragraph({ children: runs(text), numbering: { reference: "bullets", level: 0 }, spacing: { after: 60, line: 300 } });

// Lista numerada: cada lista nueva pasa su propia referencia para empezar en 1.
const numbered = (text, ref = "pasos") =>
  new Paragraph({ children: runs(text), numbering: { reference: ref, level: 0 }, spacing: { after: 60, line: 300 } });

// Fragmento de código en letra monoespaciada, con fondo gris.
const code = (text) => text.split("\n").map((linea, i, todas) =>
  new Paragraph({
    keepNext: i < todas.length - 1,
    spacing: { before: i === 0 ? 80 : 0, after: i === todas.length - 1 ? 160 : 0 },
    shading: { type: ShadingType.CLEAR, fill: "F2F2F2", color: "auto" },
    indent: { left: 200, right: 200 },
    children: [new TextRun({ text: linea || " ", font: "Consolas", size: 17 })],
  }));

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
// keepLast: solo la última fila va con el pie, para que el pie no quede solo en otra página.
function table(headers, rows, widths, { keep = false, keepLast = false } = {}) {
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, widths[i], { header: true, keep })) }),
      ...rows.map((r, ri) =>
        new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i], { shade: ri % 2 ? "F2F2F2" : undefined, keep: keep || (keepLast && ri === rows.length - 1) })) })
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

// ---------- Portada (como la plantilla de Digitech) ----------

const LOGO = fs.readFileSync(path.join(__dirname, "img", "logo_digitech.png"));
const centrado = (text, run = {}, spacing = { after: 120 }) =>
  new Paragraph({ alignment: AlignmentType.CENTER, spacing, children: [new TextRun({ text, ...run })] });

const portada = [
  new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { before: 600, after: 600 },
    children: [new ImageRun({ type: "png", data: LOGO, transformation: { width: 360, height: 120 } })],
  }),
  centrado("CICLO FORMATIVO DE GRADO SUPERIOR", { size: 28, bold: true }),
  centrado("DESARROLLO DE APLICACIONES MULTIPLATAFORMA", { size: 28, bold: true }),
  centrado("Proyecto de Fin de Ciclo", { size: 26 }, { before: 240, after: 1200 }),
  centrado("FichajeApp", { size: 72, bold: true, color: ACCENT }, { after: 200 }),
  centrado("Sistema de registro de jornada laboral con bot de Telegram y panel web de administración", { size: 26 }, { after: 1600 }),
  centrado("Miguel Cortés Dos Santos", { size: 26, bold: true }),
  centrado("Tutora: Arantxa Herrera", { size: 24 }),
  centrado("Curso: 2026/2027", { size: 24 }),
];

// ---------- Resumen y abstract (sin número, antes del índice) ----------

const preliminares = [
  titulo("Resumen", { salto: true }),
  p("FichajeApp es una aplicación de registro de jornada para pequeñas y medianas empresas. Los empleados fichan la entrada y la salida desde un bot de Telegram, con un solo toque y sin instalar nada, y el administrador de cada empresa gestiona la plantilla y los registros desde un panel web. La idea nace del teletrabajo: si la jornada ya empieza con un mensaje al equipo, fichar puede ser igual de fácil."),
  p("El objetivo era cumplir lo que pide el artículo 34.9 del Estatuto de los Trabajadores: registrar cada día la hora de inicio y de fin, conservar los registros y tenerlos disponibles. La he desarrollado con Java 21, Spring Boot y MySQL, siguiendo Spec-Driven Development: primero la especificación, después el plan técnico y por último el código. La aplicación es multiempresa y cada administrador solo ve los datos de la suya. Los fichajes no se modifican nunca: las correcciones se guardan aparte con su motivo, y es la propia base de datos la que impide borrar o reescribir el registro."),
  p("Se han cumplido todos los objetivos, también las funciones opcionales: correcciones con aviso al empleado, historial y registro de acciones. Las 210 pruebas automáticas pasan, y la demostración completa, del móvil al panel y a la exportación en CSV, funciona sin tocar la base de datos a mano. Como continuación, recomiendo añadir otros canales de mensajería, como Slack, Teams o WhatsApp, y llevar la aplicación a la nube con las garantías de protección de datos que exige el RGPD."),
  titulo("Abstract"),
  p("FichajeApp is a working time recording application for small and medium-sized businesses. Employees clock in and out from a Telegram bot, with a single tap and without installing anything, and each company's administrator manages staff and records from a web panel. The idea comes from remote work: if the working day already starts with a message to the team, clocking in can be just as easy."),
  p("The goal was to meet the requirements of article 34.9 of the Spanish Workers' Statute: recording the start and end time of each working day, keeping the records and making them available. I developed it with Java 21, Spring Boot and MySQL, following Spec-Driven Development: first the specification, then the technical plan and finally the code. The application is multi-tenant, and each administrator can only see their own company's data. Clock-in records are never modified: corrections are stored separately with their reason, and the database itself prevents the records from being deleted or rewritten."),
  p("All the objectives have been met, including the optional features: corrections with a notice to the employee, history and an administrator activity log. All 210 automated tests pass, and the full demonstration, from the phone to the panel and the CSV export, works without editing the database by hand. As future work, I recommend adding other messaging channels, such as Slack, Teams or WhatsApp, and moving the application to the cloud with the data protection guarantees required by the GDPR."),
];

// ---------- Índice ----------

const indice = [
  titulo("Índice", { salto: true }),
  new TableOfContents("Índice", { hyperlink: true, headingStyleRange: "1-3" }),
];

// ---------- Contenido ----------

const contenido = [
  // 1
  h1("1. Introducción", { salto: true }),
  p("FichajeApp es una aplicación para registrar la jornada laboral, pensada para pequeñas y medianas empresas. Los empleados fichan la entrada y la salida desde **Telegram**, que ya tienen en el móvil, así que no hace falta instalar nada ni tener un terminal de fichaje en la oficina. Cada empresa tiene además un **panel web** desde el que consulta y gestiona los fichajes de su plantilla."),
  p("La he planteado como una aplicación multiempresa: varias empresas pueden usar la misma instalación, pero cada administrador solo ve los datos de la suya."),
  p("La idea me surgió pensando en el teletrabajo. Cuando se trabaja desde casa, lo normal es empezar el día con un mensaje al equipo por Teams o por WhatsApp, un «buenos días, empiezo». Ese mensaje marca de hecho el inicio de la jornada, pero no queda guardado en ningún registro horario. Lo que propongo con FichajeApp es aprovechar ese mismo gesto: que fichar sea tan fácil como mandar un mensaje desde la aplicación que el trabajador ya tiene abierta."),
  p("Mi idea a largo plazo es que se pueda fichar desde cualquier aplicación de mensajería: Telegram, WhatsApp, Teams o Slack. Para esta primera versión he empezado por Telegram porque su API es gratuita y me permite hacer la demostración desde mi PC sin publicar nada en Internet. Slack, Teams y WhatsApp los dejo como trabajos futuros: WhatsApp cobra por mensaje y para probar un bot de Teams hace falta una organización de Microsoft 365 (apartado 6.2)."),
  h2("1.1. Objetivos"),
  h3("Objetivo general"),
  p("Mi objetivo es desarrollar una aplicación con la que los empleados de varias empresas puedan registrar su jornada desde Telegram y cada empresa pueda gestionar esos registros desde un panel web, teniendo en cuenta lo que pide el artículo 34.9 del Estatuto de los Trabajadores: registrar cada día el inicio y el fin de la jornada, conservar los registros y poder consultarlos."),
  h3("Objetivos específicos"),
  bullet("Que el empleado pueda vincular su cuenta de Telegram de forma segura, con un código de un solo uso que le da su empresa."),
  bullet("Que pueda fichar la entrada y la salida con un solo toque, guardando la hora a la que envía el mensaje."),
  bullet("Que pueda consultar sus horas desde el propio bot, ya que no tiene acceso al panel."),
  bullet("Crear un panel web con inicio de sesión para que el administrador gestione a los empleados y consulte los fichajes."),
  bullet("Poder exportar los registros a CSV para entregarlos a los trabajadores, a sus representantes o a la Inspección de Trabajo."),
  bullet("Asegurar que cada administrador solo accede a los datos de su empresa."),
  bullet("Poder corregir fichajes erróneos u olvidados sin borrar el original, dejando el motivo y avisando al empleado."),
  bullet("Tratar bien los casos que pueden estropear el registro: doble entrada, mensajes repetidos de Telegram, salidas olvidadas, turnos que cruzan la medianoche y cambios de hora."),
  bullet("Tener el esquema de la base de datos versionado y una prueba automática para cada regla de negocio."),
  h2("1.2. Contextualización"),
  p("El teletrabajo no es algo minoritario. Según la VI Radiografía del Teletrabajo de InfoJobs (2026), uno de cada cuatro ocupados en España teletrabaja: un 19 % de forma híbrida y un 6 % en remoto total."),
  p("En cuanto a las aplicaciones de mensajería, WhatsApp es la más usada: según el Estudio de Redes Sociales 2026 de IAB Spain, la usa cada mes el 94 % de los internautas. En el trabajo, por lo que yo he visto, también se usa mucho Microsoft Teams, y en menor medida Telegram y Slack. Según un estudio de IDC, Telefónica Empresas y Microsoft (Servimedia, 2024), hecho a 800 empresas medianas y grandes, el 79 % usa plataformas como Teams o Zoom. Por aplicaciones solo he encontrado la encuesta ECIC 2024: en España, el 58,8 % usa Teams para comunicarse en su organización y el 11,7 %, Slack. Es solo una orientación, porque los españoles eran el 3,8 % de los 626 participantes, unas 24 personas."),
  p("FichajeApp va dirigida a pequeñas y medianas empresas de cualquier sector que tienen que llevar el registro de jornada y no quieren comprar un terminal de fichaje: un taller, una panadería, una gestoría o un equipo que teletrabaja. Las dos empresas de demostración que he usado en las pruebas, Talleres Norte y Panadería Atlántica, son de este tipo."),
  p("Tiene dos tipos de usuarios. Los empleados solo usan el bot de Telegram, para fichar y consultar sus horas. El administrador de cada empresa, normalmente quien lleva el personal, usa el panel web. Los representantes de los trabajadores y la Inspección de Trabajo no usan la aplicación: reciben el CSV que les entrega el administrador."),
  p("La empresa necesita muy poca infraestructura: cada empleado, un móvil con Telegram, y el administrador, un ordenador con navegador. La aplicación y la base de datos van en un solo equipo, que en esta versión es mi PC."),
  p("También tiene limitaciones: todos los empleados necesitan una cuenta de Telegram, el panel funciona en local y no está publicado en Internet, y la aplicación no comprueba desde dónde ficha cada uno (apartado 4.7)."),
  h2("1.3. Justificación"),
  p("Desde mayo de 2019, el artículo 34.9 del Estatuto de los Trabajadores obliga a todas las empresas a llevar un registro diario de la jornada de sus trabajadores. De esa norma, lo que más ha influido en cómo he diseñado la aplicación es lo siguiente:"),
  bullet("El registro tiene que recoger la hora concreta de inicio y de fin de la jornada de cada trabajador."),
  bullet("La empresa tiene que conservar los registros durante cuatro años."),
  bullet("Los registros tienen que estar a disposición de los trabajadores, de sus representantes legales y de la Inspección de Trabajo y Seguridad Social."),
  p("Esto me llevó a tres decisiones de diseño: ningún fichaje se borra ni se sobrescribe (las correcciones se guardan aparte y con su motivo), el empleado puede consultar sus horas desde el propio bot y el administrador puede exportar los registros para entregárselos a quien los pida."),
  p("La obligación también se aplica al teletrabajo. El artículo 14 de la Ley 10/2021, de trabajo a distancia, dice que el registro horario tiene que reflejar fielmente el tiempo que la persona dedica a su trabajo, incluido el inicio y el final de la jornada."),
  p("Muchas pequeñas empresas siguen llevando este registro en papel o en una hoja de cálculo. Es fácil olvidarse, se puede cambiar sin que quede rastro y cuesta consultarlo. En teletrabajo es todavía peor, porque no hay un terminal de fichaje y el inicio de la jornada se queda en un mensaje informal. Con FichajeApp quiero ofrecer algo que al empleado le cueste lo mínimo y que a la empresa le dé un registro fiable."),
  p("Ya hay aplicaciones de fichaje en el mercado. Sesame HR es más completa: se puede fichar desde la web, el móvil, un QR o, en los planes superiores, WhatsApp, pero pide contratar un mínimo de 15 empleados, que en el plan básico son 71,25 euros al mes. Control Laboral, desde 19,90 euros al mes el primer año, también deja fichar por WhatsApp y por Telegram, así que la idea del chat no es nueva. FichajeApp no compite con ellas en funciones: es un proyecto más pequeño, pensado para guardar siempre el fichaje original junto con cada corrección y su motivo, y para poder añadir otros canales sin cambiar las reglas."),

  // 2
  h1("2. Gestión del proyecto"),
  h2("2.1. Metodología de trabajo"),
  p("He dividido el proyecto en seis fases: análisis, diseño, implementación, pruebas, documentación, y despliegue y evaluación. No van una detrás de otra de forma estricta: las pruebas empiezan mientras todavía estoy programando, y la documentación la voy escribiendo a la vez durante todo el proyecto."),
  p("Dentro de esas fases sigo Spec-Driven Development (SDD). Primero escribo y reviso una especificación con lo que tiene que hacer la aplicación y por qué (historias de usuario, requisitos y reglas de negocio); después, un plan técnico con cómo lo voy a construir; y solo entonces programo. El código y las pruebas los compruebo contra la especificación. Todos estos documentos están en la carpeta specs/ del repositorio: una constitución con los principios que no cambian, la especificación, el plan y la lista de tareas."),
  p("Cada fase es una incidencia (issue) del repositorio de GitHub (de la #3 a la #8), y las sigo desde GitHub Projects, donde un campo Fase las agrupa y les da un color."),
  p("Para no quedarme sin tiempo me puse dos puntos de control:"),
  bullet("Punto de control (26/11/2026): si ese día los fichajes no se guardan en la base de datos con sus pruebas, recorto el alcance. Las funciones P2 (fase 1), como las correcciones, pasan a trabajos futuros, y el panel se queda en consulta y exportación."),
  bullet("Congelación del código (01/12/2026): desde ese día no añado nada nuevo, solo corrijo errores."),
  h3("Fase 1. Análisis de necesidades y requisitos (21/11/2026)"),
  p("Escribí la constitución, con los principios que no cambian (el registro no se reescribe, cada empresa está aislada, el tiempo se guarda en UTC, el núcleo no sabe qué canal de mensajería se usa y toda regla tiene su prueba), y la especificación, con los actores, las historias de usuario, los requisitos y las reglas de negocio. Me quedaron 13 preguntas abiertas, como qué hacer si el empleado olvida fichar la salida o a qué día cuenta un turno que pasa de la medianoche. Las cerré, anoté cada decisión con su motivo, hice una revisión de seguridad (de ahí salen las limitaciones del apartado 4.7) y aprobé la especificación ese mismo día."),
  p("A continuación resumo esa especificación; la versión completa está en la carpeta specs/ del repositorio."),
  p("A cada historia y a cada requisito le puse una prioridad: P1, imprescindible, que es la versión mínima que presento pase lo que pase, y P2, que la completa y que habría pasado a trabajos futuros si el 26/11/2026 no llegaba al punto de control de la planificación."),
  p("Para entender los requisitos hay cuatro términos que uso todo el rato:"),
  bullet("Fichaje: cada entrada o salida de un empleado en un momento concreto."),
  bullet("Tramo: el tiempo entre una entrada y su salida. Un día puede tener varios, por ejemplo en una jornada partida."),
  bullet("Jornada: todos los tramos de un empleado cuya entrada cae en el mismo día."),
  bullet("Pendiente de salida: un tramo que lleva más de 16 horas abierto y que doy por olvidado."),

  h4("Actores"),
  table(["Actor", "Cómo usa la aplicación", "A qué datos accede"], [
    ["Empleado", "Bot de Telegram, solo en chat privado. No tiene acceso al panel.", "Sus propios fichajes."],
    ["Administrador de empresa", "Panel web, con usuario y contraseña.", "Todos los datos de su empresa y ninguno de las demás."],
    ["Sistema", "Tareas automáticas, como avisar de una salida olvidada.", "—"],
    ["Representantes e Inspección de Trabajo", "No usan la aplicación: reciben la exportación CSV que les entrega el administrador.", "Lo que se les exporte."],
  ], [2300, 4070, 2700]),
  tcap("Actores de la aplicación."),

  h4("Historias de usuario"),
  p("He descrito cada funcionalidad como una historia de usuario: quién la necesita, qué quiere hacer y con qué prioridad."),
  table(["ID", "Actor", "Historia", "Prioridad"], [
    ["HU-01", "Empleado", "Vincular mi cuenta de Telegram con un código que me da la empresa.", "P1"],
    ["HU-02", "Empleado", "Fichar la entrada y la salida con un solo toque.", "P1"],
    ["HU-03", "Empleado", "Consultar mis horas de hoy y de la semana.", "P1"],
    ["HU-04", "Administrador", "Gestionar los empleados de mi empresa y entregarles su código de vinculación.", "P1"],
    ["HU-05", "Administrador", "Consultar los fichajes de mi empresa filtrando por empleado y por fechas.", "P1"],
    ["HU-06", "Administrador", "Exportar los registros de un periodo a CSV.", "P1"],
    ["HU-07", "Administrador", "Corregir un fichaje erróneo u olvidado dejando constancia del motivo.", "P2"],
    ["HU-08", "Empleado", "Enterarme de las correcciones de mis fichajes y consultar mi historial.", "P2"],
    ["HU-09", "Sistema", "Detectar las salidas olvidadas sin bloquear al empleado ni inventar horas (el aviso al empleado es P2).", "P1"],
  ], [900, 1700, 5370, 1100]),
  tcap("Historias de usuario."),
  p("En la especificación, cada historia tiene sus escenarios de aceptación, con el esquema «dado… cuando… entonces…», que luego me sirvieron como casos de prueba (apartado 5.2). Por ejemplo, para HU-02: dado un tramo abierto, cuando pulso otra vez «Entrada», entonces se rechaza y el bot me recuerda a qué hora fiché la entrada."),

  h4("Requisitos funcionales"),
  p("La especificación tiene 22 requisitos funcionales, cada uno ligado a una historia. Los del bot cubren la vinculación con un código de un solo uso, que solo atienda chats privados, fichar la entrada y la salida con una respuesta siempre, también cuando se rechaza, y consultar las horas de hoy y de la semana. Los del panel cubren el inicio de sesión, la gestión de los empleados y de su código, la cuenta de Telegram vinculada en la ficha de cada uno, el listado de tramos con los pendientes de salida destacados, la exportación a CSV y los datos de demostración. Los de prioridad P2 añaden las correcciones con su historial, el aviso al empleado cuando se le corrige un fichaje, /historial, el aviso de tramo pendiente y el registro de las acciones del administrador. La lista completa está en la carpeta specs/."),

  h4("Requisitos no funcionales"),
  p("Los 11 requisitos no funcionales dicen cómo tiene que ser la aplicación: cada empresa aislada de las demás y comprobado con una prueba; las horas en la zona de la empresa y bien calculadas a medianoche y en los cambios de hora; cada corrección se puede reconstruir desde su historial; el panel y los secretos, protegidos (apartado 4.7); del empleado solo se guardan los datos necesarios, sin teléfono ni ubicación; fichar es un toque y el bot responde en menos de 3 segundos; la demostración funciona en local, sin publicar nada en Internet; cada regla de negocio tiene su prueba automática; se puede añadir otro canal sin tocar las reglas, y el CSV se abre bien en Excel y en LibreOffice en español."),

  h4("Reglas de negocio"),
  p("Las reglas de negocio son los casos que la aplicación tiene que resolver bien para que el registro sea fiable. Cinco los tenía claros desde que planteé el proyecto (doble entrada, mensaje duplicado, salida olvidada, medianoche y cambio de hora); el resto me fueron saliendo al escribir la especificación. Cada regla tiene al menos una prueba automática (apartado 5.2). Estas son las que más han influido en el diseño:"),
  table(["ID", "Regla", "Comportamiento esperado"], [
    ["RN-01", "Doble entrada", "Con un tramo abierto (que no esté pendiente de salida), una entrada nueva se rechaza y no se registra nada."],
    ["RN-03", "Mensaje duplicado", "Telegram puede entregar el mismo mensaje más de una vez. Cada mensaje se procesa como mucho una vez: el duplicado no genera otro fichaje ni otra respuesta."],
    ["RN-04", "Salida olvidada", "Un tramo abierto desde hace más de 16 horas pasa a «pendiente de salida». No bloquea una entrada nueva, no admite la salida por el bot y nunca se cierra solo: solo lo cierra una corrección del administrador. El margen de 16 horas permite turnos de 12 horas y detecta cualquier olvido de un día para otro."],
    ["RN-05", "Medianoche", "Un tramo pertenece a la jornada del día de su entrada y cuenta entero en ese día. Por ejemplo, de lunes a las 22:00 a martes a las 06:00 son 8 horas del lunes."],
    ["RN-06", "Cambio de hora", "La duración es el tiempo real transcurrido: de 22:00 a 06:00 son **7 horas** la noche del 28 al 29/03/2026 y **9 horas** la del 24 al 25/10/2026. Al corregir, una hora que no existe ese día se rechaza y una que existe dos veces se toma como la primera."],
    ["RN-07", "Hora del fichaje", "Se registra la hora en que Telegram recibió el mensaje, no la hora en que la aplicación lo procesa. Así, si la aplicación estaba parada, los fichajes se registran con su hora real, y el empleado no puede alterarla."],
    ["RN-09", "Inmutabilidad", "Los fichajes no se modifican ni se borran. Las correcciones se guardan aparte con su autor, su fecha, su motivo y el valor anterior y el nuevo."],
    ["RN-11", "Aislamiento entre empresas", "Un administrador solo ve y modifica datos de su empresa. Pedir un recurso de otra empresa responde igual que si no existiera."],
  ], [1000, 2200, 5870]),
  tcap("Reglas de negocio principales."),
  p("Las demás tratan la salida sin entrada (RN-02), los mensajes que no se llegan a confirmar (RN-08), la coherencia de las correcciones (RN-10), el código de vinculación (RN-12), que una cuenta sea de un solo empleado (RN-13), las bajas (RN-14), la conservación de los registros (RN-15), el bloqueo del inicio de sesión (RN-16) y las fórmulas en el CSV (RN-17)."),
  h3("Fase 2. Diseño de la solución (22/11/2026 – 24/11/2026)"),
  p("Escribí el plan técnico, con 22 decisiones razonadas: la arquitectura y el modelo de datos (apartados 4.1 y 4.3), dónde se cumple cada regla y con qué prueba, qué hacer ante fallos, y el bot y el panel (apartados 4.5 y 4.6). La que más me costó fue cómo hablar con Telegram. Descarté la librería TelegramBots, la más conocida para Java, porque confirma a Telegram que ha recibido un mensaje antes de que mi aplicación lo guarde, y si fallara justo entonces se perdería el fichaje; además añade tres dependencias y su integración con Spring está preparada para la versión 3.5.5, no para la 4.1.3 que uso. Llamando yo a la API solo confirmo cada mensaje después de guardarlo."),
  p("Terminé la fase con la lista de tareas: 39 pasos pequeños, cada uno con el requisito que cumple y la prueba con la que lo doy por terminado. El diseño del bot y del panel me llevó más de lo previsto, pero el 24/11 recuperé el retraso terminando también la base del proyecto."),
  h3("Fase 3. Implementación y configuración (24/11/2026 – 01/12/2026)"),
  p("Programé siguiendo la lista de tareas, por bloques: la base del proyecto (estructura, configuración, base de datos, entidades y datos de demostración), el núcleo de los fichajes y las jornadas, el bot y el panel. Cada tarea la daba por terminada cuando pasaba su prueba. Llegué al punto de control del 26/11 ese mismo día, con los fichajes guardados en MySQL y sus pruebas, así que mantuve el alcance. El 29/11 no pude trabajar y el 30/11 hice lo de los dos días, y aun así me dio tiempo a terminar también las tres funciones P2 antes de congelar el código el 01/12."),
  h3("Fase 4. Pruebas y verificación (26/11/2026 – 02/12/2026)"),
  p("Las pruebas automáticas empezaron con el código, porque cada tarea llevaba la suya. Además hice tres rondas de pruebas a mano: el bot con el móvil el 26/11, el panel junto con el bot el 01/12, y el aislamiento entre empresas y la caducidad de la sesión el 02/12. Lo cuento todo en el apartado 5."),
  h3("Fase 5. Documentación (21/11/2026 – 03/12/2026)"),
  p("La documentación la he hecho a la vez que el resto. La especificación, el plan y la lista de tareas los iba actualizando con cada decisión, y esta memoria la he ido escribiendo apartado a apartado conforme terminaba cada fase."),
  h3("Fase 6. Despliegue y evaluación (02/12/2026 – 03/12/2026)"),
  p("El 02/12 ensayé la demostración completa, con MySQL y la aplicación en mi PC y una cuenta real de Telegram. Como mis dos cuentas ya estaban vinculadas de las pruebas anteriores, empecé desvinculando en el panel la de Luis: al escribir /hoy, el bot contestó que esa cuenta ya no estaba vinculada. Después generé un código para Carmen y vinculé la cuenta con el enlace, que era lo que me faltaba por probar."),
  p("Con la cuenta ya como Carmen fiché la entrada a las 18:37, consulté las horas de hoy y fiché la salida a las 18:40. Exporté el CSV y la duración coincidía con la del panel: 2 minutos y 43 segundos en el CSV y 2 minutos en el panel, que no muestra los segundos. Por último corregí la salida a las 18:41 desde el panel, con su motivo. Al empleado le llegó el aviso, y /historial ya daba 3 minutos y marcaba el día como corregido. Todo salió bien a la primera y sin tocar la base de datos a mano, que es lo que pedía la especificación."),
  img("ensayo_demo.png", 600),
  fcap("Ensayo de la demostración (02/12): la conversación de Carmen con el bot y, a la derecha, la corrección de su salida en el panel."),
  p("Para cerrar el proyecto comparé lo que había hecho con los objetivos del apartado 1.1 y con los seis criterios de éxito que me puse en la especificación. Los criterios los cuento en el apartado 5.4 y los objetivos, en las conclusiones (apartado 6.1)."),
  h2("2.2. Planificación"),
  p("Para planificar y seguir las tareas uso GitHub Projects, el tablero que viene integrado en el propio repositorio. Con él organizo las tareas por estado (pendiente, en curso, terminada) y las veo como un cronograma. En esta tabla resumo las fechas de cada fase:"),
  table(
    ["Fase", "Inicio", "Fin"],
    [
      ["1. Análisis", "21/11/2026", "21/11/2026"],
      ["2. Diseño", "22/11/2026", "24/11/2026"],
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
      ["Especificación aprobada (Spec-Driven Development)", "21/11/2026"],
      ["Plan técnico y lista de tareas aprobados", "24/11/2026"],
      ["Base del proyecto terminada (estructura, base de datos y datos de demostración)", "24/11/2026"],
      ["Punto de control: fichajes guardados con sus pruebas", "26/11/2026"],
      ["Congelación del código", "01/12/2026"],
      ["Fin previsto de las fases", "03/12/2026"],
      ["Fecha límite de entrega", "14/01/2027"],
    ],
    [CONTENT_W - 2800, 2800],
    { keep: true }
  ),
  tcap("Hitos del proyecto."),
  p("En la siguiente figura se ve la vista de tabla del proyecto en GitHub Projects al terminar, con las seis fases cerradas, sus fechas y sus subtareas hechas."),
  img("planificacion_tabla.png", 600),
  fcap("Vista de tabla de las fases en GitHub Projects, todas terminadas."),
  p("Y este es el cronograma (vista Roadmap), donde se ve lo que dura cada fase y cómo se solapan la implementación, las pruebas y la documentación."),
  img("planificacion_cronograma.png", 600),
  fcap("Cronograma final del proyecto en GitHub Projects."),

  // 3
  h1("3. Herramientas y tecnologías utilizadas"),
  p("Estas son las herramientas y tecnologías que he usado y para qué:"),
  table(["Herramienta", "Para qué la uso"], [
    ["Git y GitHub", "Control de versiones del código y de la documentación, en un repositorio público."],
    ["GitHub Projects", "Tablero y cronograma de las fases y las tareas (apartado 2.2)."],
    ["Claude Code (Anthropic)", "Asistente de inteligencia artificial. Lo he usado como apoyo durante todo el proyecto: para debatir la arquitectura y las alternativas, para hacer gran parte del código, de las pruebas y de la documentación, y para configurar el entorno de desarrollo en la nube (un contenedor con Ubuntu 24.04)."],
    ["Visual Studio Code", "Editor, con las extensiones de Java y Spring Boot."],
    ["Java 21 y Maven 3.9", "Lenguaje de toda la aplicación y construcción del proyecto con sus dependencias."],
    ["Spring Boot 4.1.3", "Framework base: configuración, inyección de dependencias y servidor web. Elegí la 4.1.3, estable, y no la 4.2.0, recién publicada."],
    ["Spring Data JPA (Hibernate)", "Acceso a la base de datos con entidades y repositorios. Al arrancar comprueba que las entidades coinciden con las tablas."],
    ["Spring Security y Thymeleaf", "Inicio de sesión del administrador y páginas del panel, generadas en el servidor."],
    ["Flyway", "Migraciones: el esquema de la base de datos queda versionado en archivos SQL."],
    ["MySQL 8", "Base de datos, con dos usuarios: uno que solo usa Flyway para crear las tablas y otro, con los permisos mínimos, para la aplicación. En mi PC va en un contenedor de podman (apartado 5.5)."],
    ["Telegram Bot API y RestClient", "El canal del empleado, en modo long polling: es mi aplicación la que pide los mensajes, así que la demostración se hace sin publicar ninguna URL. Con el RestClient de Spring llamo a getUpdates, sendMessage y setMyCommands, sin otra librería (apartado 2.1, fase 2)."],
    ["@BotFather", "Crear el bot de Telegram y obtener su token, que guardo en el archivo .env y nunca en el repositorio."],
    ["JUnit 5, AssertJ y Spring Boot Test", "Pruebas unitarias y de integración contra un MySQL real, con su propia base de datos (apartado 5)."],
    ["Mermaid, SVG y Playwright", "Diagramas de la documentación y capturas del panel. Las figuras de la memoria las dibujo en SVG y las paso a imagen con Playwright."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Herramientas y tecnologías."),

  // 4
  h1("4. Desarrollo del proyecto"),
  p("En este apartado enseño las partes más importantes del código y explico cómo funcionan. El código completo lo entrego aparte, en un archivo ZIP, como explico en el anexo A."),
  p("La aplicación tiene dos interfaces, una para cada tipo de usuario: el bot de Telegram, con el que el empleado ficha y consulta sus horas, y el panel web, con el que el administrador gestiona a los empleados y consulta, corrige y exporta los registros. El diseño completo, con el texto exacto de cada respuesta del bot y todas las pantallas, está en los apartados 7 y 8 del plan técnico (carpeta specs/)."),
  h2("4.1. Arquitectura"),
  p("FichajeApp es una sola aplicación Spring Boot que contiene tanto el bot como el panel web. Lo hice así por simplicidad: un único proyecto que construyo, pruebo y ejecuto en mi PC. Dentro, he organizado el código en tres capas, cada una en su paquete:"),
  bullet("dominio: las reglas del registro de jornada (doble entrada, tramo olvidado, medianoche, cambio de hora, coherencia de las correcciones…). Es Java sin nada más: no depende de Spring, ni de la base de datos, ni de Telegram, así que sus pruebas son rápidas y sencillas."),
  bullet("aplicacion: los casos de uso (fichar, consultar las horas, vincular una cuenta, gestionar empleados, corregir, exportar). Coordinan el dominio y la base de datos dentro de una transacción."),
  bullet("infraestructura: todo lo que habla con el exterior, es decir, el bot de Telegram, el panel web con su seguridad y el acceso a MySQL con las entidades JPA y los repositorios."),
  img("arquitectura_capas.png", 600),
  fcap("Capas de la aplicación y sus dependencias."),
  p("Las dependencias van siempre en el mismo sentido: el bot y el panel llaman a los casos de uso, y estos usan el dominio y la base de datos. Los casos de uso no saben que existe Telegram. Cuando uno de ellos tiene que avisar al empleado, por ejemplo al corregirle un fichaje, lo hace a través de una interfaz mía, CanalMensajeria, que implementa la parte de Telegram. Así, si algún día añado Slack o Teams, solo tendría que escribir otra implementación, sin tocar las reglas (apartado 6.2)."),
  p("No he hecho una arquitectura hexagonal completa, en la que cada tabla tendría una clase de dominio, una entidad JPA y un conversor entre las dos. Con el plazo que tengo, eso sería duplicar código sin ganar nada, porque lo que de verdad puede cambiar en el futuro es el canal de mensajería, no la base de datos. Por eso he separado las reglas y el canal, que es donde la especificación lo pide, y nada más."),
  h3("Recorrido de un fichaje"),
  p("Esto es lo que pasa cuando el empleado pulsa «Entrada» en Telegram:"),
  numbered("La aplicación pide a Telegram los mensajes nuevos (long polling) y recibe el del empleado con la hora a la que lo envió."),
  numbered("Comprueba que ese mensaje no se haya atendido ya, por si Telegram lo entrega dos veces."),
  numbered("Busca al empleado por su cuenta de Telegram y bloquea su fila en la base de datos, para que no se cruce con una corrección que se esté haciendo desde el panel."),
  numbered("Las reglas del dominio deciden si la entrada se acepta o se rechaza, y por qué."),
  numbered("Si se acepta, guarda el fichaje y marca el mensaje como atendido en la misma transacción."),
  numbered("Contesta al empleado («Entrada registrada a las 08:02») y solo después le confirma a Telegram que el mensaje está atendido. Si la aplicación se cayera antes, Telegram lo volvería a mandar y el fichaje no se perdería."),
  h2("4.2. Estructura y configuración"),
  p("Es un único proyecto Maven con Spring Boot 4.1.3 y Java 21. El código está en el paquete es.fichajeapp, dividido en las tres capas del apartado 4.1: dominio, aplicacion e infraestructura."),
  p("La configuración está en application.yml y no tiene ningún secreto. Las contraseñas de la base de datos y el token del bot los leo de un archivo .env que no se sube al repositorio, y Spring Boot lo carga sin necesidad de ninguna librería:"),
  ...code(`spring:
  config:
    import: optional:file:.env[.properties]
  datasource:
    url: jdbc:mysql://localhost:3306/fichajeapp
    username: fichajeapp
    password: \${FICHAJEAPP_DB_PASSWORD}
  flyway:
    user: fichajeapp_migra          # solo Flyway crea tablas
    password: \${FICHAJEAPP_DB_MIGRA_PASSWORD}
  jpa:
    hibernate:
      ddl-auto: validate            # Hibernate comprueba, no crea
    properties:
      hibernate.jdbc.time_zone: UTC # instantes siempre en UTC`),
  p("Tengo dos perfiles: demo, que carga los datos de demostración y enciende el bot, y test, que usa una base de datos aparte para las pruebas y deja el bot apagado. Así puedo pasar las pruebas sin el token de Telegram."),
  h2("4.3. Base de datos"),
  p("Uso MySQL 8. El esquema lo creo y lo versiono con migraciones de Flyway, y todas las horas las guardo en UTC; solo las paso a la zona horaria de la empresa para enseñarlas. Las tablas principales son nueve:"),
  table(["Tabla", "Qué guarda"], [
    ["empresa", "Nombre y zona horaria (Europe/Madrid por defecto). Las empresas se cargan como datos iniciales."],
    ["administrador", "Usuario del panel: nombre de usuario, contraseña cifrada con BCrypt, intentos fallidos y hora hasta la que está bloqueado."],
    ["empleado", "Nombre, apellidos, identificador interno opcional y estado (activo o de baja). Nunca se borra."],
    ["vinculacion", "Une un empleado con su cuenta de mensajería: canal (Telegram), identificador numérico de la cuenta, nombre visible y fechas de vinculación y de desvinculación."],
    ["codigo_vinculacion", "Código de un solo uso para vincularse, guardado como hash SHA-256, con su caducidad y las fechas de uso o anulación."],
    ["fichaje", "Cada entrada o salida: empleado, tipo, instante, origen (bot o corrección) y hora a la que la aplicación lo guardó."],
    ["correccion", "Cada cambio sobre un fichaje: tipo (añadir, cambiar la hora o anular), valor anterior y nuevo, motivo, administrador y fecha."],
    ["accion_admin", "Registro de las acciones del administrador: altas, bajas, códigos generados, desvinculaciones y exportaciones."],
    ["aviso_tramo", "Fichajes de entrada cuyo tramo pasó a «pendiente de salida» y de los que ya se avisó al empleado, para no avisar dos veces."],
  ], [2400, CONTENT_W - 2400]),
  tcap("Tablas de la base de datos."),
  p("Además hay dos tablas técnicas sin relaciones: mensaje_procesado, donde guardo el identificador de cada mensaje de Telegram ya atendido para no procesarlo dos veces, e intento_vinculacion_fallido, que uso para limitar a cinco los intentos fallidos de vinculación cada quince minutos."),
  p("En la figura siguiente se ven las tablas con sus claves y cómo se relacionan."),
  img("modelo_datos.png", 600),
  fcap("Diagrama entidad-relación."),
  p("Hay algunas decisiones del modelo que quiero explicar:"),
  bullet("Los fichajes no se modifican nunca. Una corrección es una fila nueva en la tabla correccion, y la hora que vale en cada momento la calculo a partir de las correcciones. Para que no dependa solo de mi código, el usuario de MySQL con el que trabaja la aplicación solo puede leer e insertar en fichaje y correccion, y no puede borrar en ninguna tabla."),
  bullet("Una cuenta de Telegram solo puede estar vinculada a un empleado. MySQL no tiene índices únicos condicionales, así que en la tabla vinculacion he puesto una columna calculada que solo tiene valor mientras la vinculación está activa, con un índice único encima. Así la misma cuenta no puede estar vinculada a dos empleados a la vez, pero sí volver a vincularse si antes se desvinculó."),
  bullet("La vinculación no está atada a Telegram: guardo el canal y el identificador de la cuenta en ese canal, así que añadir otro canal no obliga a cambiar las tablas."),
  bullet("El fichaje no guarda la empresa: la saco a través del empleado, que nunca cambia de empresa. Así no tengo el mismo dato en dos sitios con el riesgo de que no coincidan."),
  p("El esquema lo versiono con Flyway en tres archivos SQL: V1 crea las once tablas, V2 da los permisos al usuario de la aplicación y V1000 carga los datos de demostración, solo con el perfil demo."),
  p("Los permisos son una parte que quiero destacar, porque hacen que sea la propia base de datos la que impide reescribir el registro. El usuario con el que trabaja la aplicación solo puede leer, y en la migración V2 le doy, tabla por tabla, lo justo para escribir. En fichaje y correccion solo puede insertar, y no puede borrar en ninguna tabla:"),
  ...code(`GRANT INSERT, UPDATE ON empleado           TO 'fichajeapp'@'localhost';
GRANT INSERT, UPDATE ON vinculacion        TO 'fichajeapp'@'localhost';
GRANT INSERT         ON fichaje            TO 'fichajeapp'@'localhost';
GRANT INSERT         ON correccion         TO 'fichajeapp'@'localhost';
-- ... ninguna tabla tiene DELETE`),
  p("Puse estos permisos en una migración, y no en el script que crea los usuarios, porque MySQL no deja dar permisos sobre tablas que todavía no existen. La prueba PermisosBaseDatosIT (apartado 5) comprueba que MySQL rechaza cualquier intento de modificar un fichaje o de borrar datos."),
  p("En Java, cada tabla tiene su entidad JPA. Las relaciono por el identificador (por ejemplo, empleadoId) y no con relaciones de JPA, para que el filtro por empresa se vea claro en cada consulta. La entidad del fichaje no tiene ningún método para modificarla y lleva la anotación @Immutable, así que Hibernate nunca va a generar un UPDATE sobre ella:"),
  ...code(`@Entity
@Immutable
@Table(name = "fichaje")
public class FichajeEntidad {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long empleadoId;
    private TipoFichaje tipo;   // ENTRADA o SALIDA
    private Instant instante;   // hora del mensaje de Telegram, en UTC
    ...
}`),
  p("Las horas las guardo como Instant de Java en columnas DATETIME(6) de MySQL, siempre en UTC y con microsegundos. Solo las paso a la zona horaria de la empresa para mostrarlas, y la duración de un tramo es siempre la resta entre dos instantes, por eso los cambios de hora no la alteran."),
  h2("4.4. Cálculo de jornadas y reglas de fichaje"),
  p("En CalculadoraJornadas ordeno las entradas y salidas de un empleado y las emparejo. Si encuentro dos entradas seguidas, dejo la primera sin salida y abro otro tramo con la segunda."),
  p("Agrupo los tramos por la fecha local de la entrada, en la zona de la empresa. De lunes a las 22:00 a martes a las 06:00, las ocho horas cuentan en el lunes. Calculo la duración con Duration.between sobre los dos instantes. En el cambio de hora, ese turno dura siete horas en marzo y nueve en octubre."),
  ...code(`LocalDate fecha = tramo.entrada().instante().atZone(zonaEmpresa).toLocalDate();
porFecha.computeIfAbsent(fecha, clave -> new ArrayList<>()).add(tramo);`),
  p("Un tramo sin salida suma horas al total provisional hasta las 16 horas exactas. Pasado ese límite, lo marco como pendiente de salida. Deja de sumar horas y queda pendiente de corrección."),
  p("En ReglasFichaje compruebo los tramos a la hora del mensaje, aunque se procese más tarde. Rechazo una segunda entrada si hay un tramo en curso y una salida si no hay un tramo que cerrar. Si solo queda un tramo pendiente, acepto otra entrada y devuelvo un aviso para pedir la corrección."),
  p("FicharServicio une todo esto con la base de datos, y lo hace en una sola transacción. Primero mira si el mensaje ya se había atendido, porque Telegram puede entregar el mismo dos veces. Después comprueba que la cuenta está vinculada y que el empleado no está de baja, y bloquea su fila en MySQL para que un fichaje y una corrección del panel no se crucen. Con los fichajes del último medio año aplica las reglas y, si las supera, guarda el fichaje. Al final anota el mensaje como atendido. Si algo falla por el camino, no se guarda nada."),
  p("Lo de medio año lo decidí pensando en el registro de jornada. Un tramo sin salida es un día con el registro incompleto, así que prefiero que el bot se lo recuerde al empleado durante mucho tiempo, también después de unas vacaciones o una baja larga. Pasado ese plazo no se pierde nada: el fichaje sigue en la base de datos y el administrador lo ve en el panel."),
  p("Para anotar el mensaje no uso el save de Spring Data. Con una clave que ya existe, save no da error: intenta actualizar la fila. Uso persist, que sí falla, y así la clave primaria de la tabla es la última barrera contra un mensaje repetido."),
  p("Así decide ReglasFichaje qué pasa con una entrada. Es Java sin dependencias, así que la pruebo con JUnit sin base de datos:"),
  ...code(`public ResultadoFichaje decidir(TipoFichaje tipo, Instant instante,
        List<FichajeVigente> fichajes) {
    // Las reglas se aplican a la hora de envío del mensaje (RN-07)
    List<Tramo> tramos = CalculadoraJornadas.calcularTramos(fichajes, instante);
    Optional<Instant> entradaAbierta = ultimaEntrada(tramos, EstadoTramo.EN_CURSO);
    Optional<Instant> entradaPendiente =
            ultimaEntrada(tramos, EstadoTramo.PENDIENTE_DE_SALIDA);
    if (tipo == TipoFichaje.ENTRADA) {
        if (entradaAbierta.isPresent()) {             // RN-01: doble entrada
            return new ResultadoFichaje(Motivo.DOBLE_ENTRADA, entradaAbierta);
        }
        if (entradaPendiente.isPresent()) {           // RN-04: se acepta con aviso
            return new ResultadoFichaje(Motivo.ENTRADA_CON_TRAMO_PENDIENTE,
                    entradaPendiente);
        }
        return new ResultadoFichaje(Motivo.ENTRADA_ACEPTADA, Optional.empty());
    }
    ...                                               // la salida, igual
}`),
  p("El resultado no es un simple sí o no, sino un motivo junto con la hora de la entrada que afecta. Con eso el bot sabe qué contestar, y en un rechazo le puede recordar al empleado a qué hora fichó la entrada que tiene abierta."),
  p("Y este es el método de FicharServicio que atiende cada mensaje. Con @Transactional, el fichaje y la marca de mensaje atendido se guardan juntos o no se guarda ninguno:"),
  ...code(`@Transactional
public ResultadoFichar fichar(String canal, String idExterno, TipoFichaje tipo,
        Instant instante, String idMensaje) {
    if (mensajes.yaProcesado(canal, idMensaje)) {     // RN-03: mensaje repetido
        return new ResultadoFichar.Duplicado();
    }
    ResultadoFichar resultado = atender(canal, idExterno, tipo, instante);
    mensajes.anotar(canal, idMensaje);                // persist: falla si ya existe
    return resultado;
}`),
  p("El canal le llega como un texto («telegram») y no como algo de Telegram. Es la separación del apartado 4.1: si un día añado otro canal, este servicio no cambia."),
  h2("4.5. Bot de Telegram"),
  p("Para mí lo importante era que fichar costara un solo toque. Por eso el bot muestra un teclado fijo con cuatro botones debajo del campo de texto: Entrada, Salida, Hoy y Semana. Elegí este tipo de teclado, y no los botones que salen dentro de un mensaje, por un motivo técnico: al pulsarlo se envía un mensaje normal, y ese mensaje llega con la hora a la que el empleado lo mandó. Esa es la hora que guardo (regla RN-07), así que si la aplicación tarda en procesarlo la hora no cambia, y el empleado tampoco la puede manipular."),
  table(["Comando", "Qué hace"], [
    ["/start", "Sin código, explica cómo vincularse. Con código (lo envía Telegram al abrir el enlace directo que genera el panel), vincula la cuenta."],
    ["/entrada, /salida", "Fichar la entrada o la salida. Equivalen a los botones y a las palabras «entrada» y «salida»."],
    ["/hoy, /semana", "Horas de hoy, con el tramo en curso, y total de cada día de la semana."],
    ["/historial", "Jornadas de los últimos 30 días (prioridad P2)."],
    ["/ayuda", "Qué puede hacer el bot y a quién acudir si hay un error."],
  ], [2400, CONTENT_W - 2400]),
  tcap("Comandos del bot."),
  p("Antes de contestar, el bot hace siempre las mismas comprobaciones y en el mismo orden: si el mensaje ya lo había atendido (Telegram a veces lo entrega dos veces), lo ignora; si viene de un grupo, avisa de que solo funciona en privado; después mira si la cuenta está vinculada y, por último, qué orden es. Los mensajes van en texto plano, sin formato, para que el nombre de un empleado o el motivo de una corrección no puedan romper el mensaje."),
  p("Cada intento de fichaje recibe respuesta, también los rechazos, y en ese caso el bot explica el motivo. En las capturas del apartado 5.3 se ve una conversación real."),
  p("El bot lo he separado en piezas pequeñas. ClienteTelegram hace las tres llamadas a la API de Telegram que necesito: pedir los mensajes, enviar una respuesta y registrar los comandos del menú. InterpreteMensajes convierte el texto en una orden (fichar la entrada, la salida, consultar hoy o la semana, un código de vinculación o algo que no entiende). BotTelegram decide qué hacer con cada orden y prepara el texto de la respuesta, pero las reglas no están ahí: llama a los servicios de la aplicación."),
  p("El token del bot va dentro de la URL de cada llamada, y los errores de red de Spring incluyen la URL en su mensaje. Si dejara pasar esos errores tal cual, el token acabaría en el log. Por eso ClienteTelegram captura cualquier error y lo vuelve a lanzar con el token cambiado por tres asteriscos, y una prueba comprueba que no aparece."),
  p("Para vincular la cuenta, el empleado envía el código que le da su responsable, escrito o desde el enlace directo. Solo guardo el hash del código, así que ni yo puedo verlo en la base de datos. Si una cuenta falla cinco veces en quince minutos, el bot deja de comprobar los códigos que envía durante ese tiempo, aunque alguno sea bueno: así no se pueden probar códigos al azar."),
  p("BotTelegram no envía la respuesta: la devuelve. Primero se guarda todo en una transacción (el fichaje y el mensaje como atendido) y después se envía. Si el envío falla, el fichaje ya está guardado y no se pierde."),
  p("De pedir los mensajes y enviar las respuestas se encarga BucleSondeo, un hilo que arranca con la aplicación. Pide los mensajes a Telegram, los atiende de uno en uno y en orden, y solo le confirma a Telegram un mensaje cuando ya está guardado. Si MySQL está parado, no avanza: espera, cada vez un poco más, y lo vuelve a intentar, y mientras tanto el mensaje sigue guardado en Telegram. Si el fallo es del propio código, reintentar no serviría, así que responde al empleado que no se ha podido registrar y pasa al siguiente."),
  h2("4.6. Panel del administrador"),
  p("El panel lo genero en el servidor con Thymeleaf y no lleva JavaScript. Todo lo que cambia datos va en un formulario protegido contra CSRF, y lo que no se puede deshacer, como dar de baja a un empleado o desvincular su cuenta, pide confirmación en una página aparte."),
  table(["Pantalla", "Qué permite"], [
    ["Inicio de sesión", "Entrar con usuario y contraseña. Un único mensaje de error, que no dice si falla el usuario o la contraseña."],
    ["Fichajes", "Ver los tramos de la plantilla por empleado y por fechas, con sus totales. Los tramos pendientes de salida aparecen destacados, y los que quedan fuera de las fechas elegidas salen en un aviso arriba, sean de cuando sean, hasta que se corrigen. Es la pantalla de inicio."],
    ["Empleados y ficha del empleado", "Dar de alta, editar y dar de baja; ver la cuenta de Telegram vinculada y cuándo se vinculó; desvincularla."],
    ["Código de vinculación", "Generar el código de 8 caracteres y el enlace directo al bot. Se muestra una sola vez, porque solo se guarda su hash."],
    ["Exportar", "Descargar en CSV los registros de un periodo, de toda la plantilla o de un empleado."],
    ["Corrección de un tramo (P2)", "Añadir la salida olvidada, cambiar una hora o anular un fichaje, con motivo obligatorio, y ver el historial de cambios."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Pantallas del panel de administración."),
  img("panel_fichajes_captura.png", 560),
  fcap("Pantalla «Fichajes» del panel, con el aviso de un tramo pendiente de salida de otra semana."),
  p("El tramo pendiente de salida lo marco con un fondo, un icono y un texto, no solo con un color, para que también lo vea bien alguien que no distingue los colores. Y si un administrador intenta abrir algo de otra empresa cambiando el número en la dirección, el panel responde igual que si no existiera (RN-11)."),
  p("El panel lo he hecho con Spring MVC y Thymeleaf, sin JavaScript. Todo pide haber iniciado sesión, salvo la propia página de entrada y la hoja de estilos, con las medidas del apartado 4.7."),
  p("Cada administrador lleva su empresa en la sesión, y todas las consultas la usan para filtrar. Si alguien cambia a mano el número de un empleado en la dirección y ese empleado es de otra empresa, la respuesta es la misma que si no existiera: un 404."),
  p("El código de vinculación solo se ve una vez, en la página que sale justo después de generarlo, porque en la base de datos solo guardo su hash. Junto al código sale un enlace directo al bot que lo lleva incluido, así el empleado solo tiene que pulsar «Iniciar»."),
  p("Las correcciones no tocan el fichaje original: se guardan aparte, con su autor, su motivo y el valor anterior y el nuevo, y la hora que cuenta se calcula a partir de ellas. Antes de guardar compruebo cómo quedarían los fichajes del empleado: si una corrección deja una salida sin entrada o dos tramos solapados, la rechazo y explico por qué. Solo rechazo la que añade un problema, no la que deja uno que ya estaba, porque del bot pueden venir varios tramos sin salida seguidos y hay que poder arreglarlos de uno en uno. Cuando la corrección se ha guardado, el bot avisa al empleado con la hora anterior, la nueva y el motivo."),
  p("La exportación a CSV sale de la misma consulta que el listado, así que los totales coinciden. La genero en UTF-8 con BOM y separada por punto y coma, porque así LibreOffice en español la abre bien a la primera (en Excel en la web hay que separar las columnas a mano, ver el apartado 5.5, y en Excel de escritorio no lo he podido probar). La duración de cada tramo va en horas, minutos y segundos, para que al sumarla en la hoja de cálculo dé lo mismo que el panel. Si un nombre empieza por =, +, - o @, le pongo un apóstrofo delante: si no, la hoja de cálculo podría tomarlo como una fórmula y ejecutarla."),
  p("Al final me dio tiempo a hacer también las tres funciones que había dejado como opcionales. Con /historial el empleado ve sus jornadas de los últimos 30 días, con las corregidas marcadas. Cuando un tramo pasa a pendiente de salida, el bot se lo avisa una sola vez, y solo si la entrada es de los dos últimos días, para que al poner el aviso en marcha no le lleguen de golpe los de tramos olvidados hace meses. Y el panel tiene un registro con cada acción del administrador (altas, ediciones, bajas, códigos, desvinculaciones y exportaciones), quién la hizo y cuándo."),
  p("En la figura siguiente se ve la página del código de vinculación tal como sale justo después de generarlo, con el aviso de que solo se muestra esa vez. La corrección de un tramo, con su historial, se ve a la derecha de la figura del ensayo de la demostración (apartado 2.1, fase 6)."),
  img("panel_codigo.png", 520),
  fcap("Código de vinculación de Carmen recién generado (01/12), con el enlace directo al bot. Ese código ya no vale."),
  h2("4.7. Seguridad y protección de datos"),
  p("Para entrar al panel hay que iniciar sesión, y cada administrador solo puede ver su empresa. Este aislamiento lo compruebo con una prueba de integración con dos empresas ficticias, y también lo he probado a mano (apartado 5.3)."),
  p("Estas son las medidas de seguridad:"),
  bullet("Panel: las contraseñas se guardan cifradas con un hash, la cuenta se bloquea 15 minutos tras 5 intentos fallidos, la sesión se cierra sola a los 30 minutos sin actividad y los formularios están protegidos contra CSRF."),
  bullet("Bot: el empleado se identifica por el número de su cuenta de Telegram, no por su alias. El código de vinculación es de un solo uso, caduca a las 24 horas y tiene un límite de intentos. Además, el administrador ve qué cuenta se vinculó y cuándo, por si alguien se vincula sin permiso."),
  bullet("Mensajes de Telegram: con long polling es mi aplicación la que pide los mensajes a Telegram, así que nadie le puede mandar mensajes falsos haciéndose pasar por Telegram, cosa que sí podría pasar con un webhook mal protegido."),
  bullet("Registro: los fichajes no se modifican ni se borran, las correcciones guardan quién las hizo y por qué, y las acciones del administrador quedan anotadas."),
  bullet("Código: las plantillas escapan siempre el texto, las consultas a la base de datos van con parámetros, la empresa se toma de la sesión y nunca del navegador, el token del bot no sale en los logs y la aplicación usa un usuario de MySQL con los permisos justos."),
  bullet("Exportación: en el CSV neutralizo los valores que una hoja de cálculo podría ejecutar como fórmulas."),
  h3("Limitaciones conocidas"),
  bullet("Sin HTTPS en la demostración: el panel funciona en local. Si lo publicara en Internet, tendría que usar HTTPS."),
  bullet("Telegram es un tercero: los chats con bots no tienen cifrado de extremo a extremo, así que Telegram puede leer los mensajes. Por eso el bot solo envía horas y totales."),
  bullet("Fichar por otro: un compañero podría fichar desde el móvil de otra persona. Evitarlo pediría geolocalización o biometría, que se salen del alcance de esta versión."),
  h3("Protección de datos personales"),
  p("Los fichajes son datos personales, así que he seguido el principio de minimización del RGPD: guardo solo lo necesario para llevar el registro de jornada. Del empleado guardo el nombre y los apellidos, el identificador numérico de su cuenta de Telegram, el nombre visible de esa cuenta en el momento de vincularse, para que el administrador la reconozca, y, si la empresa lo usa, un identificador interno. No pido DNI, teléfono ni ubicación. De cada fichaje guardo solo si es entrada o salida y la hora."),
  p("La responsable de estos datos es la empresa, que es quien tiene la obligación legal de llevar el registro, y la aplicación es la herramienta con la que lo hace. Por eso, al vincularse, el bot le explica al empleado qué se guarda con este mensaje:"),
  p("«Para registrar tu jornada, FichajeApp guarda tu nombre, el identificador de esta cuenta de Telegram y su nombre visible, y la hora de cada fichaje. No guarda tu teléfono ni tu ubicación. Tu empresa es la responsable de estos datos.»", { indent: { left: 567, right: 567 } }),
  p("Como el artículo 34.9 del Estatuto de los Trabajadores obliga a conservar los registros cuatro años, en esta versión no se borra nada (RN-15): un empleado que se va se da de baja, no se elimina. Si cambia de móvil o deja la empresa, el administrador desvincula su cuenta y desde ese momento el bot ya no lo reconoce. Además, el empleado puede consultar sus propios registros en cualquier momento con /hoy, /semana y /historial, también estando de baja mientras su cuenta siga vinculada."),

  // 5
  h1("5. Pruebas y resultados"),
  p("He probado la aplicación de dos maneras. Por un lado, con pruebas automáticas que se ejecutan con mvn verify: pruebas unitarias con JUnit 5 de las reglas de negocio y pruebas de integración con Spring Boot Test contra un MySQL real. Por otro, con pruebas a mano: el bot con dos cuentas de Telegram de verdad y el panel en el navegador."),
  h2("5.1. Pruebas automáticas"),
  p("Ejecuto todas las pruebas con la zona horaria del PC puesta en Europe/Madrid, para asegurarme de que lo que se guarda y se calcula no depende de ella. Las pruebas que fijan una hora (una medianoche, un cambio de hora, las 16 horas de un tramo olvidado) no esperan: le paso a la aplicación un reloj fijo. A 02/12/2026 llevo 210 pruebas (82 unitarias y 128 de integración), y todas pasan:"),
  table(["Nivel", "Clases de prueba", "Qué comprueban", "Pruebas"], [
    ["Reglas del dominio (unitarias)", "CalculadoraJornadasTest, ReglasFichajeTest, GeneradorCodigoTest, ReglasCodigoTest, HoraLocalAdminTest, ValidadorCorreccionTest, ExportacionServicioTest", "Las reglas de negocio sin base de datos: tramos, medianoche, cambios de hora, tramo olvidado, códigos, coherencia de las correcciones y formato del CSV.", "39"],
    ["Bot de Telegram (unitarias)", "ClienteTelegramTest, InterpreteMensajesTest, BucleSondeoTest, CanalTelegramTest", "Las llamadas a la API sin enseñar el token, qué orden es cada mensaje, que solo se confirma a Telegram lo guardado y los textos de los avisos.", "43"],
    ["Base de datos (integración)", "FichajeAppApplicationIT, PermisosBaseDatosIT, RepositoriosIT", "Que la aplicación arranca y aplica las migraciones, que el usuario de la aplicación no puede modificar fichajes ni borrar nada, y que las horas se guardan en UTC.", "21"],
    ["Servicios con MySQL (integración)", "FicharServicioIT, ConsultaHorasServicioIT, VinculacionServicioIT, CorreccionServicioIT, AvisosTramosTareaIT", "Fichar, consultar las horas, vincular la cuenta, corregir y avisar de los tramos pendientes, con los datos de verdad en MySQL.", "45"],
    ["Bot con MySQL (integración)", "BotTelegramIT", "Una prueba por cada respuesta del bot, con el texto exacto que recibiría el empleado.", "24"],
    ["Panel web (integración)", "InicioSesionIT, EmpleadosControladorIT, FichajesControladorIT, CorreccionesControladorIT, ExportacionControladorIT, RegistroAccionesIT, AislamientoIT", "Cada pantalla del panel: inicio de sesión y bloqueo, empleados y código, listado, correcciones, CSV, registro de acciones y aislamiento entre empresas.", "38"],
  ], [1700, 3200, CONTENT_W - 1700 - 3200 - 950, 950], { keepLast: true }),
  tcap("Pruebas automáticas a 02/12/2026."),
  p("El 26/11 tenía en la planificación un punto de control: si los fichajes no se guardaban ya en la base de datos con sus pruebas, recortaba el panel. Lo alcancé ese mismo día, así que mantengo el alcance previsto."),
  h2("5.2. Casos de prueba"),
  p("Para comprobar que no se me quedaba nada sin probar, hice un caso de prueba por cada regla de negocio y por cada historia de usuario de la especificación. En cada uno pongo qué se prueba, qué debe pasar y con qué prueba lo compruebo, automática o a mano. Todos los escenarios de aceptación tenían ya su prueba automática menos uno, que la sesión del panel se cierre sola a los 30 minutos sin actividad: ese lo probé a mano."),
  table(["Caso", "Req.", "Qué se prueba y qué debe pasar", "Cómo lo compruebo", "Resultado"], [
    ["CP-01", "RN-01", "Con un tramo abierto, pulsar «Entrada» otra vez: se rechaza y no se guarda nada.", "ReglasFichajeTest, FicharServicioIT; bot (26/11)", "Supera"],
    ["CP-02", "RN-02", "Sin tramo abierto, pulsar «Salida»: se rechaza.", "ReglasFichajeTest, FicharServicioIT", "Supera"],
    ["CP-03", "RN-03", "Telegram entrega dos veces el mismo mensaje: un solo fichaje y una sola respuesta.", "FicharServicioIT, BucleSondeoTest", "Supera"],
    ["CP-04", "RN-04", "Un tramo lleva más de 16 horas abierto: pasa a pendiente, no impide otra entrada y el bot no admite su salida.", "CalculadoraJornadasTest, ReglasFichajeTest; bot (01/12)", "Supera"],
    ["CP-05", "RN-05", "Turno de lunes 22:00 a martes 06:00: son 8 horas y cuentan en el lunes.", "CalculadoraJornadasTest, FichajesControladorIT", "Supera"],
    ["CP-06", "RN-06", "El mismo turno dura 7 horas en el cambio de hora de marzo y 9 en el de octubre; al corregir, una hora que no existe se rechaza.", "CalculadoraJornadasTest, HoraLocalAdminTest", "Supera"],
    ["CP-07", "RN-07", "Con la aplicación parada, la entrada se guarda con la hora en que se envió el mensaje.", "FicharServicioIT; bot (26/11)", "Supera"],
    ["CP-08", "RN-08", "Si MySQL falla, el mensaje no se confirma a Telegram y se vuelve a intentar.", "BucleSondeoTest", "Supera"],
    ["CP-09", "RN-09", "Una corrección no cambia el fichaje original, y el usuario de MySQL de la aplicación no puede modificar ni borrar fichajes.", "CorreccionServicioIT, PermisosBaseDatosIT", "Supera"],
    ["CP-10", "RN-10", "Una corrección sin motivo, en el futuro o que deja una salida sin entrada o dos tramos solapados se rechaza.", "ValidadorCorreccionTest, CorreccionServicioIT", "Supera"],
    ["CP-11", "RN-11", "El administrador de una empresa no ve nada de la otra, y las rutas con identificadores de la otra dan 404.", "AislamientoIT; panel (02/12)", "Supera"],
    ["CP-12", "RN-12", "El código tiene 8 caracteres, vale una vez y caduca a las 24 horas; generar otro anula el anterior; 5 fallos en 15 minutos bloquean la cuenta.", "ReglasCodigoTest, VinculacionServicioIT; bot (26/11)", "Supera"],
    ["CP-13", "RN-13", "Una cuenta de Telegram no puede estar vinculada a dos empleados.", "RepositoriosIT, VinculacionServicioIT", "Supera"],
    ["CP-14", "RN-14", "Un empleado de baja o desvinculado no puede fichar, y sus fichajes se conservan.", "FicharServicioIT, BotTelegramIT", "Supera"],
    ["CP-15", "RN-15", "El usuario de MySQL de la aplicación no puede borrar en ninguna tabla.", "PermisosBaseDatosIT", "Supera"],
    ["CP-16", "RN-16", "Con 5 contraseñas erróneas seguidas la cuenta se bloquea 15 minutos, y el mensaje no dice qué falla.", "InicioSesionIT", "Supera"],
    ["CP-17", "RN-17", "Un nombre que empieza por = sale en el CSV con un apóstrofo delante.", "ExportacionServicioTest", "Supera"],
    ["CP-18", "HU-01", "Vincular la cuenta: un código válido la vincula; uno caducado, usado o falso no; en un grupo el bot solo contesta que funciona en chat privado; sin vincular, explica cómo hacerlo.", "VinculacionServicioIT, BotTelegramIT; bot (26/11)", "Supera"],
    ["CP-19", "HU-02", "Fichar entrada y salida: el bot confirma la hora, el tramo y el total del día.", "FicharServicioIT, BotTelegramIT; bot (26/11)", "Supera"],
    ["CP-20", "HU-03", "/hoy y /semana: el tramo en curso cuenta como provisional y la semana va de lunes a domingo.", "ConsultaHorasServicioIT, BotTelegramIT; bot (26/11)", "Supera"],
    ["CP-21", "HU-04", "Gestionar empleados: inicio y cierre de sesión, alta, edición, baja, código, desvincular y registro de acciones; la sesión se cierra a los 30 minutos sin actividad.", "InicioSesionIT, EmpleadosControladorIT, RegistroAccionesIT; panel (01/12 y 02/12)", "Supera"],
    ["CP-22", "HU-05", "Listado de fichajes: semana actual, filtros, tramos pendientes destacados y aviso de los que quedan fuera de las fechas.", "FichajesControladorIT; panel (01/12)", "Supera"],
    ["CP-23", "HU-06", "Exportar a CSV: una fila por tramo, con tildes y columnas bien (en Excel en la web, separándolas a mano), y la suma de las duraciones igual al total del panel.", "ExportacionServicioTest, ExportacionControladorIT; Excel en la web (01/12)", "Supera"],
    ["CP-24", "HU-07", "Corregir: añadir una salida, cambiar una hora y anular una entrada, con su historial.", "CorreccionServicioIT, CorreccionesControladorIT; panel (01/12)", "Supera"],
    ["CP-25", "HU-08", "El empleado recibe el aviso de cada corrección y ve sus últimos 30 días con /historial.", "CorreccionServicioIT, CanalTelegramTest, BotTelegramIT; bot (01/12)", "Supera"],
    ["CP-26", "HU-09", "Un tramo olvidado pasa a pendiente a las 16 horas, el bot no deja cerrarlo y avisa una sola vez.", "CalculadoraJornadasTest, AvisosTramosTareaIT; bot (01/12)", "Supera"],
  ], [820, 820, 3100, 3180, CONTENT_W - 820 - 820 - 3100 - 3180]),
  tcap("Casos de prueba: uno por regla de negocio y por historia de usuario."),
  h2("5.3. Pruebas funcionales y evidencias"),
  p("Las pruebas automáticas no usan Telegram de verdad, así que el 26/11 probé el bot en mi PC con dos cuentas: una vinculada como Ana y otra como Luis, de la empresa de demostración Talleres Norte. Seguí una lista de nueve pruebas: escribir sin estar vinculado, un código falso, vincular las dos cuentas (una con un código ya usado), fichar y consultar las horas, fichar dos veces la entrada, fichar con la aplicación parada, añadir el bot a un grupo y arrancar con un token incorrecto. Pasaron las nueve, y lo comprobé también en la base de datos."),
  img("pruebas_bot.png", 600),
  fcap("Prueba del bot (26/11): vinculación de Ana, fichajes y consultas, y respuesta en un grupo."),
  p("El 01/12, con el panel ya terminado, probé los dos juntos. Corregí desde el panel el tramo de Ana que no tenía salida y le llegó el aviso. A Luis le añadí una entrada de madrugada que se le había olvidado: le llegó el aviso de la corrección y, al pasar las 16 horas, el de tramo pendiente. Cuando intentó cerrarlo con el bot, lo rechazó, como debe, y la salida se la puse yo desde el panel. También generé el código de un empleado nuevo y exporté el CSV para abrirlo en Excel."),
  img("pruebas_panel_bot.png", 600),
  fcap("Prueba del panel con el bot (01/12): corrección del tramo de Ana en el panel y, a la derecha, los avisos y el /historial de Luis."),
  p("El 02/12 comprobé a mano el aislamiento entre empresas. Con fichajes en las dos empresas de demostración, entré como Jorge, de Panadería Atlántica: en el listado, en los empleados y en el CSV solo salen los suyos. Después probé a abrir la ficha, la edición y el código de Ana y un tramo suyo cambiando el número en la dirección, y las cuatro dieron «No encontrado», igual que si no existieran. Con Marta, de Talleres Norte, pasó lo mismo al revés. En la captura también se ve que cada empresa tiene su zona horaria: Pedro fichó a las 05:00 de Canarias."),
  img("pruebas_aislamiento.png", 520),
  fcap("Panel de Jorge (Panadería Atlántica): no aparece nadie de Talleres Norte."),
  p("Ese mismo día probé que la sesión del panel se cierra sola: entré como Marta, dejé el navegador 31 minutos sin tocarlo y, al volver a abrir la lista de empleados, el panel me llevó a la página de inicio de sesión: la sesión se había cerrado sola, como pide la especificación."),
  h2("5.4. Resultados obtenidos"),
  p("Al terminar, pasan las 210 pruebas automáticas (82 unitarias y 128 de integración) y los 26 casos de prueba del apartado 5.2. Para saber si el proyecto estaba terminado, en la especificación me había puesto seis criterios de éxito, y este es el resultado:"),
  table(["Criterio de éxito", "Resultado"], [
    ["CE-01. La demostración completa funciona sin tocar la base de datos a mano.", "Cumplido. Lo comprobé en el ensayo del 02/12 (apartado 2.1, fase 6), incluida la parte P2: corrección, aviso al empleado y /historial."],
    ["CE-02. Fichar cuesta un toque y la confirmación llega en menos de 3 segundos.", "Cumplido. Los botones del teclado fijo fichan con un toque, y en las pruebas la confirmación llegó enseguida. No lo medí con cronómetro, pero en el ensayo del 02/12 cada fichaje quedó guardado en el mismo segundo del mensaje."],
    ["CE-03. Todas las reglas de negocio tienen pruebas automáticas y pasan, incluida la de aislamiento.", "Cumplido. Cada regla tiene su caso de prueba (CP-01 a CP-17) y AislamientoIT pasa."],
    ["CE-04. Los ejemplos de medianoche y de cambio de hora dan exactamente las horas indicadas.", "Cumplido. El turno de 22:00 a 06:00 da 8 horas en el lunes, y 7 y 9 horas en los cambios de hora de marzo y octubre (CP-05 y CP-06)."],
    ["CE-05. El CSV se abre en Excel y en LibreOffice y sus totales coinciden con los del panel.", "Cumplido, con una limitación. En LibreOffice se abre bien a la primera. En Excel en la web hay que separar las columnas a mano (apartado 5.5), y no lo he podido probar en Excel de escritorio porque no lo tengo. Los totales coinciden desde que la duración va en h:mm:ss."],
    ["CE-06. Ningún secreto aparece en el historial de git.", "Cumplido. El 03/12 revisé todo el historial: el archivo .env nunca se ha subido, y no aparece ni el token del bot ni ninguna contraseña."],
  ], [3600, CONTENT_W - 3600]),
  tcap("Criterios de éxito de la especificación y su resultado."),
  p("Las capturas de la aplicación funcionando están en el apartado 5.3, para el bot y el panel juntos, y en el 2.1, con el ensayo de la demostración."),
  h2("5.5. Errores encontrados y soluciones aplicadas"),
  p("Estos son los problemas que me encontré durante el desarrollo y las pruebas, y cómo los resolví:"),
  table(["Fecha", "Qué pasó", "Solución"], [
    ["25/11", "El PDF de la memoria salió con el código en una fuente que no era monoespaciada y el número de página resaltado en amarillo. El Word estaba bien: el fallo era de LibreOffice 26.8, una versión alfa.", "Generar el PDF con una versión estable de LibreOffice (24.2)."],
    ["26/11", "En mi PC (Fedora 44) no había Java 21, y el Java 25 que venía no traía el compilador: Maven fallaba con «release version 21 not supported».", "Instalar el JDK completo de Java 25. Compila para Java 21, así que el código sigue siendo Java 21."],
    ["26/11", "En mi PC ya tengo MariaDB en el puerto 3306 para otros proyectos, y no puede estar instalado a la vez que MySQL.", "Poner MySQL 8.4 en un contenedor de podman en el puerto 3307 y pasar esa dirección a las pruebas con una variable de entorno."],
    ["26/11", "Al vincularse, el saludo decía «Talleres Norte S.L..», con dos puntos, porque el nombre de la empresa ya acaba en punto.", "No añadir el punto si el nombre ya lo lleva, con una prueba nueva."],
    ["01/12", "En Excel en la web el CSV salía todo en la columna A: siempre separa por comas y no tiene en cuenta el idioma.", "No cambiar el CSV, porque LibreOffice en español lo abre bien con el punto y coma, que es lo que pedía la especificación. En Excel de escritorio no lo he podido probar. En Excel en la web se separa con «Dividir texto en columnas». Lo dejo como limitación."],
    ["01/12", "Al comparar el CSV con el panel, la suma de la duración de los tramos salía un minuto por debajo del total del panel.", "Cada tramo se cortaba a minutos y el panel suma los segundos. Ahora el CSV da la duración en horas, minutos y segundos, y la suma cuadra."],
  ], [800, 4300, CONTENT_W - 800 - 4300]),
  tcap("Errores encontrados y soluciones aplicadas."),

  // 6
  h1("6. Conclusiones y trabajos futuros"),
  h2("6.1. Conclusiones"),
  p("Estoy contento con el resultado. He cumplido el objetivo general: los empleados de varias empresas registran su jornada desde Telegram y cada empresa la gestiona desde su panel, con lo que pide el artículo 34.9 del Estatuto de los Trabajadores. En la tabla siguiente repaso los objetivos específicos del apartado 1.1:"),
  table(["Objetivo", "Cómo ha quedado"], [
    ["Vincular la cuenta de Telegram con un código de un solo uso", "Hecho, con caducidad a las 24 horas, límite de intentos y enlace directo al bot."],
    ["Fichar con un solo toque, con la hora del mensaje", "Hecho, con el teclado fijo del bot. La hora es la del envío, aunque la aplicación esté parada."],
    ["Consultar las horas desde el bot", "Hecho, con /hoy y /semana, y además /historial, que era opcional."],
    ["Panel web con inicio de sesión", "Hecho, con bloqueo tras cinco intentos y cierre de sesión a los 30 minutos."],
    ["Exportar a CSV", "Hecho. Se abre bien en LibreOffice; en Excel en la web hay que separar las columnas."],
    ["Cada administrador solo ve su empresa", "Hecho y comprobado con una prueba automática y a mano."],
    ["Corregir sin borrar el original, con motivo y aviso", "Hecho, con el historial de cada tramo. Era opcional y me dio tiempo."],
    ["Tratar los casos difíciles del registro", "Hecho: doble entrada, mensajes repetidos, salidas olvidadas, medianoche y cambios de hora, cada uno con sus pruebas."],
    ["Esquema versionado y una prueba por regla", "Hecho, con Flyway y 210 pruebas automáticas."],
  ], [3600, CONTENT_W - 3600]),
  tcap("Objetivos específicos y cómo han quedado."),
  p("Lo que más me ha costado ha sido todo lo relacionado con las horas. Parece fácil restar una salida menos una entrada, pero hay que decidir a qué día cuenta un turno que pasa de la medianoche, qué pasa la noche del cambio de hora y qué hacer cuando alguien se olvida de fichar la salida. Lo resolví guardando siempre las horas en UTC y pasándolas a la zona de la empresa solo para mostrarlas, y probando cada caso con un reloj fijo."),
  p("También me costó decidir cómo conectar con Telegram. Lo cómodo era usar la librería más conocida, pero al leer su código vi que podía perder un fichaje si la aplicación fallaba en el peor momento, así que hice yo las llamadas a la API. Me llevó más trabajo, pero aprendí que hay que entender bien lo que hace una librería antes de usarla."),
  p("El calendario era muy ajustado, unas dos semanas, y además perdí un día, el 29/11. Lo que me ha permitido terminar a tiempo ha sido Spec-Driven Development. Al principio me parecía que escribir la especificación y el plan antes de programar me iba a retrasar, pero fue al revés: cuando me puse a programar ya tenía resueltas las dudas importantes y cada tarea tenía su prueba, así que sabía exactamente cuándo estaba terminada. Los dos puntos de control, el del 26/11 y la congelación del código el 01/12, me ayudaron a no perder el rumbo."),
  p("Por último, he aprendido que las pruebas a mano siguen haciendo falta aunque haya muchas automáticas. Los dos problemas del CSV, las columnas en Excel en la web y los totales que no cuadraban por el redondeo, solo aparecieron al probar el archivo a mano: el primero al abrirlo en Excel y el segundo al comparar sus totales con los del panel."),
  h2("6.2. Trabajos futuros"),
  h3("Nuevos canales de fichaje"),
  p("Como ampliación, me gustaría que los empleados pudieran fichar también desde Slack, Microsoft Teams y WhatsApp, para que cada empresa use la aplicación de mensajería con la que ya trabaja. Como el canal está separado del resto (apartado 4.1), cada canal nuevo sería solo otra implementación, sin cambiar las reglas de negocio."),
  p("Antes de decidirlo revisé las condiciones de cada plataforma (lo consulté el 20/11/2026):"),
  table(["Canal", "Situación"], [
    ["Slack", "Su API se puede usar sin coste: los espacios de trabajo gratuitos admiten hasta 10 aplicaciones. Además, el modo **Socket Mode** permite recibir los mensajes sin publicar una URL, igual que el long polling de Telegram. Es el canal más sencillo de añadir."],
    ["Microsoft Teams", "La API en sí **no es de pago**: Teams es un canal estándar de Azure AI Bot Service, que no tiene coste. La barrera es el **acceso**: para probar el bot hace falta una organización de Microsoft 365 con Teams en la que un administrador permita subir aplicaciones propias, y el entorno de pruebas gratuito de Microsoft (Microsoft 365 Developer Program) solo está disponible para suscriptores de Visual Studio Professional o Enterprise y para socios de Microsoft. Además, Teams entrega los mensajes en una URL pública (HTTPS), por lo que la demostración no se podría hacer desde el PC como con Telegram."],
    ["WhatsApp", "El acceso a la API (WhatsApp Cloud API de Meta) es gratuito, pero **los mensajes se cobran por unidad**. Desde el 1 de octubre de 2026, Meta cobra también los mensajes de servicio (las respuestas a mensajes que envía el usuario) a partir de los 1.000 gratuitos al mes por número de teléfono, y las plantillas, que son los mensajes que inicia la empresa (por ejemplo, un recordatorio de fichar la salida), se cobran siempre. Las tarifas dependen del país."],
  ], [2000, CONTENT_W - 2000]),
  tcap("Condiciones de los canales de mensajería previstos."),
  p("Por eso en esta versión me quedo solo con Telegram: es gratis, no necesita licencias y puedo hacer la demostración sin publicar la aplicación en Internet."),
  h3("Escalabilidad: llevar la aplicación a la nube"),
  p("La demostración la hago en local, con la aplicación y la base de datos en el mismo PC. Para usarla de verdad con varias empresas haría falta:"),
  bullet("Base de datos en la nube: las contraseñas ya las leo de variables de entorno, así que bastaría con leer también la dirección y el usuario para conectarme a un MySQL alojado fuera, sin tocar las entidades ni las migraciones. Podría ser una base de datos gestionada (AWS RDS, Google Cloud SQL, Azure Database for MySQL), donde el proveedor se encarga de las copias y las actualizaciones, o un servidor propio con Docker, más barato pero con ese mantenimiento a mi cargo."),
  bullet("Webhook en vez de long polling: con long polling solo una copia de la aplicación puede leer los mensajes de Telegram. Para repartir la carga entre varias, Telegram tendría que enviar los mensajes a una URL pública con HTTPS. El cambio solo afectaría a la parte de Telegram."),
  bullet("Protección de datos: los fichajes son datos personales, así que el alojamiento tendría que estar en la Unión Europea, con un contrato de encargado del tratamiento con el proveedor (art. 28 del RGPD) y con los datos cifrados tanto al enviarlos como guardados."),
  bullet("Conservación: copias de seguridad automáticas que cubran los cuatro años que pide el art. 34.9 del Estatuto de los Trabajadores, comprobando de vez en cuando que se pueden restaurar."),
  bullet("Secretos: el token del bot y las contraseñas irían en un gestor de secretos del proveedor, nunca en el repositorio."),
  h3("Otras mejoras"),
  p("Mientras desarrollaba también apunté estas mejoras:"),
  bullet("Reenviar una confirmación que no llegó: si la aplicación se para justo entre guardar un fichaje y contestar al empleado, ahora mismo el fichaje queda guardado pero sin confirmación. Si guardara la respuesta junto al mensaje atendido, podría enviarla cuando Telegram volviera a entregar ese mensaje."),
  bullet("Borrar los registros pasados los cuatro años: ahora no se borra nada (RN-15). Habría que hacerlo con una tarea automática que solo pudiera borrar lo que ya no hay obligación de conservar."),
  bullet("Exportar también a Excel (.xlsx), para que el archivo se abra bien en cualquier versión de Excel, también en la web, sin separar las columnas a mano."),

  // Bibliografía (sin número y fuera del índice, como pide la plantilla)
  titulo("Bibliografía", { salto: true }),
  ...[
    "Agencia Estatal Boletín Oficial del Estado. (2015). Real Decreto Legislativo 2/2015, de 23 de octubre, por el que se aprueba el texto refundido de la Ley del Estatuto de los Trabajadores (art. 34.9). https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430#a34 [Consulta: 20/11/2026]",
    "Agencia Estatal Boletín Oficial del Estado. (2021). Ley 10/2021, de 9 de julio, de trabajo a distancia (art. 14). https://www.boe.es/buscar/act.php?id=BOE-A-2021-11472 [Consulta: 20/11/2026]",
    "Apache Software Foundation. (s. f.). Maven Central Repository. https://repo.maven.apache.org/maven2/ [Consulta: 20/11/2026]",
    "Campus Digitech. (s. f.). Plantilla de memoria del proyecto y memoria de ejemplo [Documentación interna].",
    "Control Laboral. (2026). Control horario digital para cumplir la ley de 2026. https://controllaboral.es/ [Consulta: 03/12/2026]",
    "IAB Spain. (2026). Estudio de Redes Sociales 2026. https://iabspain.es/iab-spain-presenta-estudio-rrss-2026/ [Consulta: 20/11/2026]",
    "Internal Comunicación Interna. (2024). ECIC 2024: Encuesta de Comunicaciones Internas (pp. 7 y 39). https://internal.cl/wp-content/uploads/2025/03/Encuesta-Comunicaciones-Internas-2024.pdf [Consulta: 03/12/2026]",
    "Lagus, R. (s. f.). TelegramBots [Repositorio de código]. GitHub. https://github.com/rubenlagus/TelegramBots [Consulta: 20/11/2026]",
    "Meta. (s. f.). Pricing on the WhatsApp Business Platform. Meta for Developers. https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing [Consulta: 20/11/2026]",
    "Meta. (s. f.). Upcoming pricing updates for Meta Business Agent, service and utility messages. Meta for Developers. https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages [Consulta: 20/11/2026]",
    "Microsoft. (s. f.). Azure AI Bot Service. https://azure.microsoft.com/en-us/products/ai-services/ai-bot-service [Consulta: 20/11/2026]",
    "Microsoft. (s. f.). Join the Microsoft 365 Developer Program with a Visual Studio Professional or Enterprise subscription. Microsoft Learn. https://learn.microsoft.com/office/developer-program/join-with-visual-studio [Consulta: 20/11/2026]",
    "Microsoft. (s. f.). Upload your custom app. Microsoft Learn. https://learn.microsoft.com/en-us/microsoftteams/platform/concepts/deploy-and-publish/apps-upload [Consulta: 20/11/2026]",
    "MuyPymes. (2026, 24 de septiembre). ¿Cómo de importante es el teletrabajo en España? [Datos de la VI Radiografía del Teletrabajo de InfoJobs]. https://www.muypymes.com/2026/09/24/importante-teletrabajo-espana [Consulta: 20/11/2026]",
    "Servimedia. (2024, 13 de octubre). El 79% de las empresas usan plataformas como Teams, según un estudio de IDC, Telefónica y Microsoft. https://www.servimedia.es/noticias/79-empresas-usan-plataformas-como-teams-estudio-idc-telefonica-microsoft/1410278158 [Consulta: 03/12/2026]",
    "Sesame HR. (s. f.). Precio y planes. https://www.sesamehr.es/precios/ [Consulta: 03/12/2026]",
    "Sesame HR. (2026, 4 de agosto). Ficha a tu manera, ficha con Sesame. https://www.sesamehr.es/blog/control-horario/ficha-sesame-hr/ [Consulta: 03/12/2026]",
    "Slack. (s. f.). Usage limits for free workspaces. Slack Help Center. https://slack.com/help/articles/115002422943 [Consulta: 20/11/2026]",
    "Spring. (s. f.). Spring Boot documentation. https://docs.spring.io/spring-boot/ [Consulta: 20/11/2026]",
    "Telegram. (s. f.). Telegram Bot API. https://core.telegram.org/bots/api [Consulta: 20/11/2026]",
  ].map((ref) => new Paragraph({ children: [new TextRun({ text: ref, color: "808080" })], spacing: { after: 160, line: 300 }, indent: { left: 567, hanging: 567 } })),

  // Anexos
  titulo("Anexo A. Código fuente", { salto: true }),
  p("Entrego el código completo en el archivo FichajeApp_codigo.zip. Al descomprimirlo sale la carpeta FichajeApp, con el proyecto, sus pruebas, la preparación de MySQL, la especificación y esta memoria. El archivo .env, con las contraseñas y el token del bot, no va dentro. El mismo código está también, con todo su historial, en el repositorio público de GitHub: https://github.com/Miguel-cor95/FichajeApp.", { alignment: AlignmentType.LEFT }),
  p("Estas son las partes principales (los paquetes están en src/main/java/es/fichajeapp):", { alignment: AlignmentType.LEFT }),
  table(["Dónde", "Qué contiene"], [
    ["dominio", "Las reglas, sin base de datos ni Telegram: CalculadoraJornadas, ReglasFichaje, ValidadorCorreccion y ReglasCodigo."],
    ["aplicacion", "Los casos de uso: FicharServicio, ConsultaHorasServicio, VinculacionServicio, EmpleadosServicio, CorreccionServicio, ExportacionServicio y AvisosTramosTarea."],
    ["infraestructura", "Telegram (BucleSondeo, BotTelegram y ClienteTelegram), el panel (controladores web), la seguridad y la persistencia."],
    ["src/main/resources", "La configuración, las plantillas del panel y las migraciones de la base de datos."],
    ["src/test", "Las 210 pruebas automáticas."],
    ["db, specs y docs", "La preparación de MySQL, la especificación con su plan y sus tareas, y esta memoria."],
  ], [2400, CONTENT_W - 2400]),
  tcap("Partes principales del código."),
  p("Para ejecutarlo hacen falta un JDK 21 o superior, Maven y MySQL 8:"),
  numbered("Descomprimir FichajeApp_codigo.zip y abrir una terminal en la carpeta FichajeApp.", "pasos-anexo"),
  numbered("Copiar .env.ejemplo como .env y poner las contraseñas, el token y el nombre del bot.", "pasos-anexo"),
  numbered("Crear las bases de datos y los usuarios con db/crear-usuarios.sql, como explica su cabecera.", "pasos-anexo"),
  numbered("Arrancar con los datos de demostración y el bot:", "pasos-anexo"),
  ...code("mvn spring-boot:run -Dspring-boot.run.profiles=demo"),
  numbered("Entrar en http://localhost:8080. El usuario de demostración está en el archivo V1000__datos_demo.sql.", "pasos-anexo"),
  p("Las 82 pruebas unitarias se pueden pasar sin MySQL con mvn test. Todas, también las de integración, se lanzan con mvn verify y usan la base de datos fichajeapp_test.", { spacing: { before: 120, after: 120, line: 300 } }),
];

// ---------- Documento ----------

const doc = new Document({
  creator: "Miguel Cortés Dos Santos",
  title: "Memoria del proyecto FichajeApp",
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 32, bold: true, color: ACCENT },
        paragraph: { spacing: { before: 480, after: 240 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 26, bold: true, color: ACCENT },
        paragraph: { spacing: { before: 300, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 23, bold: true, color: "404040" },
        paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 2 } },
      { id: "Heading4", name: "Heading 4", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 22, bold: true, italics: true, color: "404040" },
        paragraph: { spacing: { before: 160, after: 80 }, keepNext: true, outlineLevel: 3 } },
    ],
  },
  numbering: {
    config: [{
      reference: "bullets",
      levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } } }],
    }, {
      reference: "pasos",
      levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } } }],
    }, {
      reference: "pasos-anexo",
      levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } } }],
    }],
  },
  features: { updateFields: true },
  sections: [
    {
      properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } }, titlePage: true },
      headers: {
        default: new Header({ children: [new Paragraph({
          tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_W }],
          children: [
            new TextRun({ text: "FichajeApp – 2026/27", size: 18, color: "808080" }),
            new TextRun({ text: "\t" }),
            new ImageRun({ type: "png", data: LOGO, transformation: { width: 105, height: 35 } }),
          ],
        })] }),
        first: new Header({ children: [] }),
      },
      footers: {
        default: new Footer({ children: [new Paragraph({
          tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_W }],
          children: [
            new TextRun({ text: "Miguel Cortés Dos Santos", size: 18, color: "808080" }),
            new TextRun({ children: ["\t", PageNumber.CURRENT], size: 18, color: "808080" }),
          ],
        })] }),
        first: new Footer({ children: [] }),
      },
      children: [...portada, ...preliminares, ...indice, ...contenido],
    },
  ],
});

const out = path.join(__dirname, "Memoria_FichajeApp.docx");
Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(out, buf);
  console.log("Generado:", out);
});
