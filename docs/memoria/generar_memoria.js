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
    children: [new TextRun({ text: `[Por completar] ${text}`, shading: { type: ShadingType.CLEAR, fill: "FFFF00", color: "auto" }, italics: true })],
    spacing: { after: 120, line: 300 },
  });

const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)], pageBreakBefore: true });
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] });
const h3 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(text)] });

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
function table(headers, rows, widths, { keep = false } = {}) {
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, widths[i], { header: true, keep })) }),
      ...rows.map((r, ri) =>
        new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i], { shade: ri % 2 ? "F2F2F2" : undefined, keep })) })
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
    ["Alumno/a", "Miguel Cortés Dos Santos"],
    ["Ciclo formativo", "Desarrollo de Aplicaciones Multiplataforma"],
    ["Centro", "Campus Digitech"],
    ["Tutor/a", "Arantxa Herrera"],
    ["Fecha de entrega", "[Por completar: fecha] (límite: 14/01/2027)"],
  ].map(([k, v]) =>
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [
        new TextRun({ text: `${k}: `, bold: true }),
        new TextRun(v.includes("[Por completar") ? { text: v, shading: { type: ShadingType.CLEAR, fill: "FFFF00", color: "auto" } } : { text: v }),
      ],
    })
  ),
];

// ---------- Índice ----------

const indice = [
  new Paragraph({ children: [new PageBreak()] }),
  new Paragraph({ children: [new TextRun({ text: "Índice", bold: true, size: 32, color: ACCENT })], spacing: { after: 240 } }),
  new TableOfContents("Índice", { hyperlink: true, headingStyleRange: "1-3" }),
];

// ---------- Contenido ----------

const contenido = [
  // 1
  h1("1. Introducción"),
  p("FichajeApp es una aplicación para registrar la jornada laboral, pensada para pequeñas y medianas empresas. Los empleados fichan la entrada y la salida desde **Telegram**, que ya tienen en el móvil, así que no hace falta instalar nada ni tener un terminal de fichaje en la oficina. Cada empresa tiene además un **panel web** desde el que consulta y gestiona los fichajes de su plantilla."),
  p("La he planteado como una aplicación multiempresa: varias empresas pueden usar la misma instalación, pero cada administrador solo ve los datos de la suya."),
  h2("1.1. Origen de la idea"),
  p("La idea me surgió pensando en el teletrabajo. Cuando se trabaja desde casa, lo normal es empezar el día con un mensaje al equipo por Teams o por WhatsApp, un «buenos días, empiezo». Ese mensaje marca de hecho el inicio de la jornada, pero no queda guardado en ningún registro horario. Lo que propongo con FichajeApp es aprovechar ese mismo gesto: que fichar sea tan fácil como mandar un mensaje desde la aplicación que el trabajador ya tiene abierta."),
  p("El teletrabajo no es algo minoritario. Según la VI Radiografía del Teletrabajo de InfoJobs (2026), uno de cada cuatro ocupados en España teletrabaja: un 19 % de forma híbrida y un 6 % en remoto total."),
  p("En cuanto a las aplicaciones de mensajería, WhatsApp es la más usada: según el Estudio de Redes Sociales 2026 de IAB Spain, la usa cada mes el 94 % de los internautas. En las empresas también se usa mucho Microsoft Teams, que viene con Microsoft 365, y en menor medida Telegram y Slack."),
  pending("Si encuentro un dato fiable sobre el uso de Teams y Slack en empresas españolas, lo añado aquí con su fuente."),
  h2("1.2. Alcance de esta versión"),
  p("Mi idea a largo plazo es que se pueda fichar desde cualquiera de estas aplicaciones. Para esta primera versión he empezado por Telegram porque su API es gratuita y me permite hacer la demostración desde mi PC sin publicar nada en Internet. Slack, Teams y WhatsApp los dejo como líneas futuras: WhatsApp cobra por mensaje y para probar un bot de Teams hace falta una organización de Microsoft 365 (apartado 12.2)."),

  // 2
  h1("2. Justificación y marco legal"),
  p("Desde mayo de 2019, el artículo 34.9 del Estatuto de los Trabajadores obliga a todas las empresas a llevar un registro diario de la jornada de sus trabajadores. De esa norma, lo que más ha influido en cómo he diseñado la aplicación es lo siguiente:"),
  bullet("El registro tiene que recoger la hora concreta de inicio y de fin de la jornada de cada trabajador."),
  bullet("La empresa tiene que conservar los registros durante cuatro años."),
  bullet("Los registros tienen que estar a disposición de los trabajadores, de sus representantes legales y de la Inspección de Trabajo y Seguridad Social."),
  p("Esto me llevó a tres decisiones de diseño: ningún fichaje se borra ni se sobrescribe (las correcciones se guardan aparte y con su motivo), el empleado puede consultar sus horas desde el propio bot y el administrador puede exportar los registros para entregárselos a quien los pida."),
  p("La obligación también se aplica al teletrabajo. El artículo 14 de la Ley 10/2021, de trabajo a distancia, dice que el registro horario tiene que reflejar fielmente el tiempo que la persona dedica a su trabajo, incluido el inicio y el final de la jornada."),
  p("Muchas pequeñas empresas siguen llevando este registro en papel o en una hoja de cálculo. Es fácil olvidarse, se puede cambiar sin que quede rastro y cuesta consultarlo. En teletrabajo es todavía peor, porque no hay un terminal de fichaje y el inicio de la jornada se queda en un mensaje informal. Con FichajeApp quiero ofrecer algo que al empleado le cueste lo mínimo y que a la empresa le dé un registro fiable."),
  pending("Opcional: añadir una comparativa breve con alguna aplicación de fichaje que ya exista en el mercado."),

  // 3
  h1("3. Objetivos"),
  h2("3.1. Objetivo general"),
  p("Mi objetivo es desarrollar una aplicación con la que los empleados de varias empresas puedan registrar su jornada desde Telegram y cada empresa pueda gestionar esos registros desde un panel web, teniendo en cuenta lo que pide el artículo 34.9 del Estatuto de los Trabajadores: registrar cada día el inicio y el fin de la jornada, conservar los registros y poder consultarlos."),
  h2("3.2. Objetivos específicos"),
  bullet("Que el empleado pueda vincular su cuenta de Telegram de forma segura, con un código de un solo uso que le da su empresa."),
  bullet("Que pueda fichar la entrada y la salida con un solo toque, guardando la hora a la que envía el mensaje."),
  bullet("Que pueda consultar sus horas desde el propio bot, ya que no tiene acceso al panel."),
  bullet("Crear un panel web con inicio de sesión para que el administrador gestione a los empleados y consulte los fichajes."),
  bullet("Poder exportar los registros a CSV para entregarlos a los trabajadores, a sus representantes o a la Inspección de Trabajo."),
  bullet("Asegurar que cada administrador solo accede a los datos de su empresa."),
  bullet("Poder corregir fichajes erróneos u olvidados sin borrar el original, dejando el motivo y avisando al empleado."),
  bullet("Tratar bien los casos que pueden estropear el registro: doble entrada, mensajes repetidos de Telegram, salidas olvidadas, turnos que cruzan la medianoche y cambios de hora."),
  bullet("Tener el esquema de la base de datos versionado y una prueba automática para cada regla de negocio."),

  // 4-7
  h1("4. Análisis de requisitos"),
  p("Para sacar los requisitos he seguido Spec-Driven Development (apartado 8.1). Antes de diseñar nada escribí una especificación con los actores, las historias de usuario, los requisitos y las reglas de negocio. Cuando resolví las trece dudas que me quedaban abiertas, la di por aprobada el 21/11/2026. En este apartado resumo esa especificación; la versión completa está en la carpeta specs/ del repositorio."),
  p("A cada historia y a cada requisito le he puesto una prioridad:"),
  bullet("P1: imprescindible. Es la versión mínima que presento pase lo que pase."),
  bullet("P2: completa la versión mínima. Si el 26/11/2026 no llego al punto de control de la planificación (apartado 8.1), estas funciones pasan a líneas futuras."),
  p("Para entender los requisitos hay cuatro términos que uso todo el rato:"),
  bullet("Fichaje: cada entrada o salida de un empleado en un momento concreto."),
  bullet("Tramo: el tiempo entre una entrada y su salida. Un día puede tener varios, por ejemplo en una jornada partida."),
  bullet("Jornada: todos los tramos de un empleado cuya entrada cae en el mismo día."),
  bullet("Pendiente de salida: un tramo que lleva más de 16 horas abierto y que doy por olvidado."),

  h2("4.1. Actores"),
  table(["Actor", "Cómo usa la aplicación", "A qué datos accede"], [
    ["Empleado", "Bot de Telegram, solo en chat privado. No tiene acceso al panel.", "Sus propios fichajes."],
    ["Administrador de empresa", "Panel web, con usuario y contraseña.", "Todos los datos de su empresa y ninguno de las demás."],
    ["Sistema", "Tareas automáticas, como avisar de una salida olvidada.", "—"],
    ["Representantes e Inspección de Trabajo", "No usan la aplicación: reciben la exportación CSV que les entrega el administrador.", "Lo que se les exporte."],
  ], [2300, 4070, 2700]),
  tcap("Actores de la aplicación."),

  h2("4.2. Historias de usuario"),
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
  p("En la especificación, cada historia tiene sus escenarios de aceptación, con el esquema «dado… cuando… entonces…». Luego me sirven como casos de prueba (apartado 7). Por ejemplo, para HU-02 (fichar entrada y salida):"),
  bullet("Dado que no tengo un tramo abierto, cuando pulso «Entrada», entonces se registra con la hora de envío y el bot confirma: «Entrada registrada a las 08:02»."),
  bullet("Dado un tramo abierto, cuando pulso otra vez «Entrada», entonces se rechaza y el bot me recuerda a qué hora fiché la entrada."),
  bullet("Dado que la aplicación estaba parada, cuando pulso «Entrada» a las 08:00 y, como no contesta, otra vez a las 08:05, entonces al arrancar se registra la de las 08:00 y la segunda se rechaza por doble entrada."),

  h2("4.3. Requisitos funcionales"),
  table(["ID", "Requisito", "Historia", "Prioridad"], [
    ["RF-01", "Vincular una cuenta de Telegram a un empleado con un código de un solo uso y con caducidad.", "HU-01", "P1"],
    ["RF-02", "Atender solo chats privados; en grupos, no vincular ni fichar.", "HU-01", "P1"],
    ["RF-03", "Explicar cómo vincularse a quien escribe sin estar vinculado, y ofrecer una ayuda (/ayuda).", "HU-01", "P1"],
    ["RF-04", "Fichar la entrada.", "HU-02", "P1"],
    ["RF-05", "Fichar la salida.", "HU-02", "P1"],
    ["RF-06", "Responder a cada intento de fichaje con una confirmación, que incluye la hora registrada, o con el motivo del rechazo.", "HU-02", "P1"],
    ["RF-07", "Consultar las horas de hoy (/hoy).", "HU-03", "P1"],
    ["RF-08", "Consultar las horas de la semana (/semana).", "HU-03", "P1"],
    ["RF-09", "Inicio y cierre de sesión del administrador.", "HU-04", "P1"],
    ["RF-10", "Alta, edición y baja de empleados, sin borrado.", "HU-04", "P1"],
    ["RF-11", "Generar el código de vinculación (anulando el anterior) y desvincular una cuenta.", "HU-04", "P1"],
    ["RF-12", "Listar los tramos por empleado y por rango de fechas, con totales.", "HU-05", "P1"],
    ["RF-13", "Destacar en el panel los tramos pendientes de salida, también los que quedan fuera de las fechas del listado.", "HU-05, HU-09", "P1"],
    ["RF-14", "Exportar a CSV por rango de fechas y, opcionalmente, por empleado.", "HU-06", "P1"],
    ["RF-15", "Cargar datos iniciales de demostración: dos empresas ficticias, cada una con un administrador y varios empleados. Las empresas no se dan de alta desde la aplicación.", "—", "P1"],
    ["RF-16", "Corregir fichajes: añadir uno omitido, cambiar su hora o anularlo, siempre con motivo.", "HU-07", "P2"],
    ["RF-17", "Mostrar el historial de correcciones de cada tramo.", "HU-07", "P2"],
    ["RF-18", "Avisar al empleado por el bot cuando se corrige uno de sus fichajes.", "HU-08", "P2"],
    ["RF-19", "Consultar el historial de los últimos 30 días (/historial).", "HU-08", "P2"],
    ["RF-20", "Avisar al empleado cuando uno de sus tramos pasa a pendiente de salida.", "HU-09", "P2"],
    ["RF-21", "Mostrar en la ficha del empleado la cuenta de Telegram vinculada (su nombre visible) y la fecha y hora de la vinculación.", "HU-04", "P1"],
    ["RF-22", "Registrar las acciones del administrador (altas, ediciones, bajas, códigos generados, desvinculaciones y exportaciones) con su autor y su fecha.", "HU-04", "P2"],
  ], [900, 5470, 1600, 1100]),
  tcap("Requisitos funcionales."),

  h2("4.4. Requisitos no funcionales"),
  table(["ID", "Tipo", "Requisito"], [
    ["RNF-01", "Aislamiento", "Una prueba de integración con dos empresas ficticias comprueba todas las pantallas del panel, incluido el acceso con identificadores de la otra empresa."],
    ["RNF-02", "Horas correctas", "Las horas se muestran siempre en la hora local de la empresa y las duraciones son correctas a medianoche y en los cambios de hora."],
    ["RNF-03", "Trazabilidad", "A partir del historial se puede reconstruir cada fichaje y todas sus correcciones."],
    ["RNF-04", "Seguridad del panel", "Contraseñas guardadas con un hash, nunca en claro; formularios protegidos frente a CSRF; cierre de sesión, y cierre automático tras 30 minutos de inactividad."],
    ["RNF-05", "Secretos", "El token del bot y las credenciales de la base de datos no se guardan en el repositorio."],
    ["RNF-06", "Privacidad (RGPD)", "Del empleado solo se guardan los datos necesarios: nombre, apellidos, el identificador de su cuenta de Telegram, el nombre visible de esa cuenta al vincularse (para que el administrador la reconozca) y, si la empresa lo usa, un identificador interno. Ni teléfono ni ubicación. Al vincularse recibe un aviso breve de privacidad."],
    ["RNF-07", "Usabilidad del bot", "Fichar es un toque; la respuesta llega en menos de 3 segundos en condiciones normales; textos en español y horas en formato de 24 horas."],
    ["RNF-08", "Demostración local", "El bot funciona sin publicar ninguna URL en Internet y el panel se sirve desde el propio PC."],
    ["RNF-09", "Calidad", "Cada regla de negocio tiene al menos una prueba automática y el esquema de la base de datos está versionado."],
    ["RNF-10", "Extensibilidad", "Añadir otro canal de mensajería no obliga a cambiar las reglas de negocio."],
    ["RNF-11", "Compatibilidad del CSV", "El CSV se abre correctamente en Excel y en LibreOffice con configuración española (tildes y separador)."],
  ], [1000, 2000, 6070]),
  tcap("Requisitos no funcionales."),

  h2("4.5. Reglas de negocio"),
  p("Las reglas de negocio son los casos que la aplicación tiene que resolver bien para que el registro sea fiable. Cinco los tenía claros desde que planteé el proyecto (doble entrada, mensaje duplicado, salida olvidada, medianoche y cambio de hora); el resto me fueron saliendo al escribir la especificación. Cada regla va a tener al menos una prueba automática (apartado 7)."),
  table(["ID", "Regla", "Comportamiento esperado"], [
    ["RN-01", "Doble entrada", "Con un tramo abierto (que no esté pendiente de salida), una entrada nueva se rechaza y no se registra nada."],
    ["RN-02", "Salida sin entrada", "Sin un tramo abierto, una salida se rechaza y no se registra nada."],
    ["RN-03", "Mensaje duplicado", "Telegram puede entregar el mismo mensaje más de una vez. Cada mensaje se procesa como mucho una vez: el duplicado no genera otro fichaje ni otra respuesta."],
    ["RN-04", "Salida olvidada", "Un tramo abierto desde hace más de 16 horas pasa a «pendiente de salida». No bloquea una entrada nueva, no admite la salida por el bot y nunca se cierra solo: solo lo cierra una corrección del administrador. El margen de 16 horas permite turnos de 12 horas y detecta cualquier olvido de un día para otro."],
    ["RN-05", "Medianoche", "Un tramo pertenece a la jornada del día de su entrada y cuenta entero en ese día. Por ejemplo, de lunes a las 22:00 a martes a las 06:00 son 8 horas del lunes."],
    ["RN-06", "Cambio de hora", "La duración es el tiempo real transcurrido: de 22:00 a 06:00 son **7 horas** la noche del 28 al 29/03/2026 y **9 horas** la del 24 al 25/10/2026. Al corregir, una hora que no existe ese día se rechaza y una que existe dos veces se toma como la primera."],
    ["RN-07", "Hora del fichaje", "Se registra la hora en que Telegram recibió el mensaje, no la hora en que la aplicación lo procesa. Así, si la aplicación estaba parada, los fichajes se registran con su hora real, y el empleado no puede alterarla."],
    ["RN-08", "Solo cuenta lo confirmado", "Un fichaje solo está hecho cuando el bot lo confirma. Telegram guarda los mensajes pendientes 24 horas; si la aplicación está parada más tiempo, se pierden y el empleado no recibe confirmación. Excepción: si la aplicación se detiene justo después de guardar un fichaje y antes de responder, el fichaje queda registrado sin confirmación; si el empleado repite el gesto, el bot le indica que ya estaba hecho."],
    ["RN-09", "Inmutabilidad", "Los fichajes no se modifican ni se borran. Las correcciones se guardan aparte con su autor, su fecha, su motivo y el valor anterior y el nuevo."],
    ["RN-10", "Coherencia de las correcciones", "Tras una corrección, cada salida es posterior a su entrada, no hay tramos solapados, no hay nada en el futuro y hay como mucho un tramo abierto. El motivo es obligatorio."],
    ["RN-11", "Aislamiento entre empresas", "Un administrador solo ve y modifica datos de su empresa. Pedir un recurso de otra empresa responde igual que si no existiera."],
    ["RN-12", "Código de vinculación", "8 caracteres, de un solo uso y válido 24 horas. Generar uno nuevo anula el anterior. Máximo 5 intentos fallidos por cuenta cada 15 minutos."],
    ["RN-13", "Una cuenta, un empleado", "Una cuenta de Telegram se vincula a un solo empleado en toda la instalación. La cuenta se identifica por su identificador numérico de usuario, nunca por su alias, que el usuario puede cambiar."],
    ["RN-14", "Baja y desvinculación", "Un empleado dado de baja o desvinculado no puede fichar, pero sus registros se conservan."],
    ["RN-15", "Conservación", "En esta versión no se borra ningún registro, para respetar el plazo de cuatro años. La eliminación de los registros antiguos queda como línea futura."],
    ["RN-16", "Bloqueo del inicio de sesión", "5 intentos fallidos seguidos sobre una misma cuenta de administrador la bloquean 15 minutos. El mensaje de error sigue siendo genérico."],
    ["RN-17", "Fórmulas en el CSV (P2)", "Un valor que empiece por =, +, - o @ se exporta precedido de un apóstrofo, para que la hoja de cálculo no lo ejecute como fórmula."],
  ], [1000, 2200, 5870]),
  tcap("Reglas de negocio."),

  h1("5. Diseño de la aplicación"),
  h2("5.1. Arquitectura"),
  p("FichajeApp es una sola aplicación Spring Boot que contiene tanto el bot como el panel web. Lo hice así por simplicidad: un único proyecto que construyo, pruebo y ejecuto en mi PC. Dentro, he organizado el código en tres capas, cada una en su paquete:"),
  bullet("dominio: las reglas del registro de jornada (doble entrada, tramo olvidado, medianoche, cambio de hora, coherencia de las correcciones…). Es Java sin nada más: no depende de Spring, ni de la base de datos, ni de Telegram, así que sus pruebas son rápidas y sencillas."),
  bullet("aplicacion: los casos de uso (fichar, consultar las horas, vincular una cuenta, gestionar empleados, corregir, exportar). Coordinan el dominio y la base de datos dentro de una transacción."),
  bullet("infraestructura: todo lo que habla con el exterior, es decir, el bot de Telegram, el panel web con su seguridad y el acceso a MySQL con las entidades JPA y los repositorios."),
  img("arquitectura_capas.png", 600),
  fcap("Capas de la aplicación y sus dependencias."),
  p("Las dependencias van siempre en el mismo sentido: el bot y el panel llaman a los casos de uso, y estos usan el dominio y la base de datos. Los casos de uso no saben que existe Telegram. Cuando uno de ellos tiene que avisar al empleado, por ejemplo al corregirle un fichaje, lo hace a través de una interfaz mía, CanalMensajeria, que implementa la parte de Telegram. Así, si algún día añado Slack o Teams, solo tendría que escribir otra implementación, sin tocar las reglas (apartado 12.2)."),
  p("No he hecho una arquitectura hexagonal completa, en la que cada tabla tendría una clase de dominio, una entidad JPA y un conversor entre las dos. Con el plazo que tengo, eso sería duplicar código sin ganar nada, porque lo que de verdad puede cambiar en el futuro es el canal de mensajería, no la base de datos. Por eso he separado las reglas y el canal, que es donde la especificación lo pide, y nada más."),
  h3("Recorrido de un fichaje"),
  p("Esto es lo que pasa cuando el empleado pulsa «Entrada» en Telegram:"),
  numbered("La aplicación pide a Telegram los mensajes nuevos (long polling) y recibe el del empleado con la hora a la que lo envió."),
  numbered("Comprueba que ese mensaje no se haya atendido ya, por si Telegram lo entrega dos veces."),
  numbered("Busca al empleado por su cuenta de Telegram y bloquea su fila en la base de datos, para que no se cruce con una corrección que se esté haciendo desde el panel."),
  numbered("Las reglas del dominio deciden si la entrada se acepta o se rechaza, y por qué."),
  numbered("Si se acepta, guarda el fichaje y marca el mensaje como atendido en la misma transacción."),
  numbered("Contesta al empleado («Entrada registrada a las 08:02») y solo después le confirma a Telegram que el mensaje está atendido. Si la aplicación se cayera antes, Telegram lo volvería a mandar y el fichaje no se perdería."),
  h2("5.2. Modelo de datos"),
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
  p("En la figura 2 se ven las tablas con sus claves y cómo se relacionan."),
  img("modelo_datos.png", 600),
  fcap("Diagrama entidad-relación."),
  p("Hay algunas decisiones del modelo que quiero explicar:"),
  bullet("Los fichajes no se modifican nunca. Una corrección es una fila nueva en la tabla correccion, y la hora que vale en cada momento la calculo a partir de las correcciones. Para que no dependa solo de mi código, el usuario de MySQL con el que trabaja la aplicación solo puede leer e insertar en fichaje y correccion, y no puede borrar en ninguna tabla."),
  bullet("Una cuenta de Telegram solo puede estar vinculada a un empleado. MySQL no tiene índices únicos condicionales, así que en la tabla vinculacion he puesto una columna calculada que solo tiene valor mientras la vinculación está activa, con un índice único encima. Así la misma cuenta no puede estar vinculada a dos empleados a la vez, pero sí volver a vincularse si antes se desvinculó."),
  bullet("La vinculación no está atada a Telegram: guardo el canal y el identificador de la cuenta en ese canal, así que añadir otro canal no obliga a cambiar las tablas."),
  bullet("El fichaje no guarda la empresa: la saco a través del empleado, que nunca cambia de empresa. Así no tengo el mismo dato en dos sitios con el riesgo de que no coincidan."),
  h2("5.3. Diseño de la interfaz"),
  p("La aplicación tiene dos interfaces, una para cada tipo de usuario: el bot de Telegram, con el que el empleado ficha y consulta sus horas, y el panel web, con el que el administrador gestiona a los empleados y consulta, corrige y exporta los registros. El diseño completo, con el texto exacto de cada respuesta del bot y todas las pantallas, está en los apartados 7 y 8 del plan técnico (carpeta specs/)."),
  h3("Conversación con el bot"),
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
  img("bot_conversacion.png", 280),
  fcap("Boceto de una conversación con el bot: vinculación, entrada, entrada repetida y salida."),
  p("Cada intento de fichaje recibe respuesta, aunque sea un rechazo, y en ese caso el bot explica el motivo:"),
  table(["Situación", "Respuesta del bot"], [
    ["Entrada sin tramo abierto", "«Entrada registrada a las 08:02.»"],
    ["Entrada con un tramo abierto (RN-01)", "«Ya tienes una entrada registrada a las 08:02. No se ha registrado otra.»"],
    ["Salida con tramo abierto", "«Salida registrada a las 14:00. Tramo: 5 h 58 min. Total de hoy: 5 h 58 min.»"],
    ["Salida sin tramo abierto (RN-02)", "«No tienes ninguna entrada abierta. Tu última salida fue a las 14:00.»"],
    ["Salida de una entrada de hace más de 16 horas (RN-04)", "«Tu entrada del lun 23/11 a las 08:05 lleva más de 16 horas abierta. Esa salida la tiene que corregir tu responsable.»"],
    ["Empleado de baja (RN-14)", "«Estás de baja y no puedes fichar. Si es un error, habla con tu responsable.»"],
  ], [3400, CONTENT_W - 3400]),
  tcap("Respuestas del bot al fichar."),
  h3("Pantallas del panel"),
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
  img("panel_fichajes.png", 600),
  fcap("Boceto de la pantalla «Fichajes» del panel."),
  p("El tramo pendiente de salida lo marco con un fondo, un icono y un texto, no solo con un color, para que también lo vea bien alguien que no distingue los colores. Y si un administrador intenta abrir algo de otra empresa cambiando el número en la dirección, el panel responde igual que si no existiera (RN-11)."),

  h1("6. Seguridad y protección de datos"),
  p("Para entrar al panel hay que iniciar sesión, y cada administrador solo puede ver su empresa. Este aislamiento lo voy a comprobar con una prueba de integración con dos empresas ficticias."),
  p("Las medidas de seguridad están en los requisitos del apartado 4. En resumen:"),
  bullet("Panel: las contraseñas se guardan cifradas con un hash, la cuenta se bloquea 15 minutos tras 5 intentos fallidos, la sesión se cierra sola a los 30 minutos sin actividad y los formularios están protegidos contra CSRF."),
  bullet("Bot: el empleado se identifica por el número de su cuenta de Telegram, no por su alias. El código de vinculación es de un solo uso, caduca a las 24 horas y tiene un límite de intentos. Además, el administrador ve qué cuenta se vinculó y cuándo, por si alguien se vincula sin permiso."),
  bullet("Mensajes de Telegram: con long polling es mi aplicación la que pide los mensajes a Telegram, así que nadie le puede mandar mensajes falsos haciéndose pasar por Telegram, cosa que sí podría pasar con un webhook mal protegido."),
  bullet("Registro: los fichajes no se modifican ni se borran, las correcciones guardan quién las hizo y por qué, y las acciones del administrador quedan anotadas."),
  bullet("Código: las plantillas escapan siempre el texto, las consultas a la base de datos van con parámetros, la empresa se toma de la sesión y nunca del navegador, el token del bot no sale en los logs y la aplicación usa un usuario de MySQL con los permisos justos."),
  bullet("Exportación: en el CSV neutralizo los valores que una hoja de cálculo podría ejecutar como fórmulas."),
  h2("6.1. Limitaciones conocidas"),
  bullet("Sin HTTPS en la demostración: el panel funciona en local. Si lo publicara en Internet, tendría que usar HTTPS."),
  bullet("Telegram es un tercero: los chats con bots no tienen cifrado de extremo a extremo, así que Telegram puede leer los mensajes. Por eso el bot solo envía horas y totales."),
  bullet("Fichar por otro: un compañero podría fichar desde el móvil de otra persona. Evitarlo pediría geolocalización o biometría, que se salen del alcance de esta versión."),
  p("En el diseño (apartado 5.2) todo esto se concreta así: las contraseñas las guardo con BCrypt; los códigos de vinculación, con SHA-256, de modo que aunque alguien leyera la base de datos no podría usarlos; y la conservación de los registros también la garantiza MySQL, porque el usuario de la aplicación no tiene permiso para borrar ni para modificar fichajes y correcciones."),
  pending("Escribir aquí cómo trato los datos personales (RGPD): qué datos guardo, para qué y qué se le explica al empleado al vincularse."),

  h1("7. Pruebas"),
  p("He probado la aplicación de dos maneras. Por un lado, con pruebas automáticas que se ejecutan con mvn verify: pruebas unitarias con JUnit 5 de las reglas de negocio y pruebas de integración con Spring Boot Test contra un MySQL real. Por otro, con pruebas a mano: el bot con dos cuentas de Telegram de verdad y el panel en el navegador."),

  h2("7.1. Pruebas automáticas"),
  p("Ejecuto todas las pruebas con la zona horaria del PC puesta en Europe/Madrid, para asegurarme de que lo que se guarda y se calcula no depende de ella. Las pruebas que fijan una hora (una medianoche, un cambio de hora, las 16 horas de un tramo olvidado) no esperan: le paso a la aplicación un reloj fijo. A 02/12/2026 llevo 210 pruebas, y todas pasan:"),
  table(["Prueba", "Qué comprueba", "Casos", "Resultado"], [
    ["FichajeAppApplicationIT", "La aplicación arranca con el perfil de pruebas, se conecta a MySQL y aplica las migraciones, sin necesitar el token de Telegram.", "1", "Supera"],
    ["PermisosBaseDatosIT", "El usuario de MySQL de la aplicación no puede modificar fichajes ni correcciones, no puede borrar en ninguna de las 11 tablas y no puede crear empresas ni cambiar la estructura de las tablas.", "16", "Supera"],
    ["RepositoriosIT", "Las entidades coinciden con las tablas; un fichaje de las 08:02 en Madrid se guarda como 07:02 UTC con sus microsegundos; un empleado de otra empresa no se encuentra; una cuenta de Telegram no puede estar vinculada a dos empleados a la vez.", "4", "Supera"],
    ["CalculadoraJornadasTest", "Un turno de lunes a las 22:00 a martes a las 06:00 son 8 horas del lunes; el mismo turno dura 7 horas en el cambio de hora de marzo y 9 en el de octubre; un tramo sin salida sigue en curso con 16 horas justas y queda pendiente un segundo después.", "7", "Supera"],
    ["ReglasFichajeTest", "Doble entrada, salida sin entrada, entrada con un tramo pendiente (se acepta con aviso) y salida con solo un tramo pendiente (se rechaza). Las reglas se aplican a la hora del mensaje aunque se procese más tarde.", "9", "Supera"],
    ["FicharServicioIT", "Los fichajes se guardan en MySQL con la hora del mensaje y no la de proceso; el mismo mensaje dos veces deja un solo fichaje; con la aplicación parada, de dos entradas seguidas se guarda la primera; la salida devuelve el tramo y el total del día; un empleado de baja o desvinculado no puede fichar; un tramo sin salida se recuerda durante medio año.", "14", "Supera"],
    ["ConsultaHorasServicioIT", "Las horas de hoy incluyen el tramo en curso como provisional; la semana va de lunes a domingo, con los días sin fichajes a cero; un tramo pendiente no suma; el día de hoy es el de la zona de la empresa (una de Canarias).", "7", "Supera"],
    ["GeneradorCodigoTest y ReglasCodigoTest", "Los códigos tienen 8 caracteres sin 0, O, 1 ni I y se aceptan con espacios, guiones o minúsculas; se guarda su hash SHA-256; caducan a las 24 horas; un código usado o anulado no vale; con 5 fallos en 15 minutos la cuenta queda bloqueada.", "7", "Supera"],
    ["VinculacionServicioIT", "Con un código válido la cuenta queda vinculada y el código usado; un código caducado, usado, anulado o inexistente no vale; una cuenta ya vinculada no gasta otro código; el quinto fallo bloquea y el sexto no se comprueba aunque sea válido; un empleado de baja no se vincula.", "10", "Supera"],
    ["ClienteTelegramTest", "Lee las actualizaciones de un JSON real de Telegram; envía los mensajes en texto plano con el teclado fijo; ni un fallo de red ni un error de Telegram enseñan el token; en un 429 trae la espera que pide Telegram.", "7", "Supera"],
    ["InterpreteMensajesTest", "Los comandos, las palabras de los botones (con mayúsculas o espacios) y los códigos se entienden; cualquier otra frase no, porque no hay lenguaje natural.", "21", "Supera"],
    ["BotTelegramIT", "Una prueba por cada respuesta del bot: vincular, código no válido, demasiados intentos, cuenta desvinculada, grupo, cada caso de fichar, /hoy, /semana y la ayuda. Comprueba el texto exacto que recibiría el empleado.", "21", "Supera"],
    ["BucleSondeoTest", "Confirma a Telegram solo lo que se ha guardado; si MySQL falla, no se salta el mensaje y espera cada vez más (de 1 a 30 segundos); ante un fallo del código responde al empleado y sigue; si no puede responder, lo intenta tres veces sin deshacer el fichaje; con un token incorrecto el bot se para.", "11", "Supera"],
    ["InicioSesionIT", "Sin sesión todo lleva al inicio de sesión; el error no dice si falla el usuario o la contraseña; con 5 fallos seguidos la cuenta queda bloqueada 15 minutos, aunque luego se ponga la contraseña buena; un formulario sin token CSRF se rechaza; cerrar sesión es un POST.", "7", "Supera"],
    ["EmpleadosControladorIT", "Alta, edición y baja de empleados (sin borrado); el código de vinculación se ve una sola vez, con su caducidad y el enlace al bot, y generar otro anula el anterior; desvincular pide confirmación; un empleado de otra empresa da 404.", "9", "Supera"],
    ["FichajesControladorIT", "El listado abre en la semana actual con el total de cada empleado; filtra por empleado y fechas; un turno de noche sale en el día de entrada; un tramo pendiente sale destacado, y si es de otras fechas, en el aviso de arriba.", "8", "Supera"],
    ["HoraLocalAdminTest y ValidadorCorreccionTest", "Al corregir, las 02:30 del 29/03 no existen y se rechazan, y las del 25/10 se toman como la primera con un aviso; una corrección sin motivo, en el futuro o que deja una salida sin entrada o dos tramos solapados se rechaza.", "12", "Supera"],
    ["CorreccionServicioIT y CorreccionesControladorIT", "Añadir la salida a un tramo pendiente, cambiar una hora y anular una entrada, con su historial (autor, antes, después y motivo); el fichaje original no cambia; el empleado recibe el aviso; el bot ya tiene en cuenta las correcciones.", "13", "Supera"],
    ["ExportacionServicioTest y ExportacionControladorIT", "El CSV lleva una fila por tramo con empleado, fecha, entrada, salida, duración (en h:mm:ss), estado y si está corregido; va en UTF-8 con BOM y separado por punto y coma; un valor que empieza por = se exporta con un apóstrofo delante para que la hoja de cálculo no lo ejecute.", "8", "Supera"],
    ["AislamientoIT", "Con dos empresas, el administrador de una no ve nada de la otra en ninguna pantalla ni en el CSV, y las 15 rutas del panel con identificadores de la otra empresa dan 404 sin cambiar nada.", "3", "Supera"],
    ["AvisosTramosTareaIT y RegistroAccionesIT", "El aviso de tramo pendiente sale una sola vez, al pasar las 16 horas y no antes, y no sale sin cuenta vinculada; cada acción del administrador queda anotada con su autor y su fecha, y cada uno solo ve las de su empresa.", "8", "Supera"],
  ], [2300, CONTENT_W - 2300 - 900 - 1100, 900, 1100]),
  tcap("Pruebas automáticas a 02/12/2026."),
  p("El 26/11 tenía en la planificación un punto de control: si los fichajes no se guardaban ya en la base de datos con sus pruebas, recortaba el panel. Lo alcancé ese mismo día, así que mantengo el alcance previsto."),

  h2("7.2. Casos de prueba"),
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
    ["CP-21", "HU-04", "Gestionar empleados: inicio y cierre de sesión, alta, edición, baja, código, desvincular y registro de acciones; la sesión se cierra a los 30 minutos sin actividad.", "InicioSesionIT, EmpleadosControladorIT, RegistroAccionesIT; panel (01/12 y 02/12)", "__CP21__"],
    ["CP-22", "HU-05", "Listado de fichajes: semana actual, filtros, tramos pendientes destacados y aviso de los que quedan fuera de las fechas.", "FichajesControladorIT; panel (01/12)", "Supera"],
    ["CP-23", "HU-06", "Exportar a CSV: una fila por tramo, con tildes y columnas bien en Excel, y la suma de las duraciones igual al total del panel.", "ExportacionServicioTest, ExportacionControladorIT; Excel en la web (01/12)", "Supera"],
    ["CP-24", "HU-07", "Corregir: añadir una salida, cambiar una hora y anular una entrada, con su historial.", "CorreccionServicioIT, CorreccionesControladorIT; panel (01/12)", "Supera"],
    ["CP-25", "HU-08", "El empleado recibe el aviso de cada corrección y ve sus últimos 30 días con /historial.", "CorreccionServicioIT, CanalTelegramTest, BotTelegramIT; bot (01/12)", "Supera"],
    ["CP-26", "HU-09", "Un tramo olvidado pasa a pendiente a las 16 horas, el bot no deja cerrarlo y avisa una sola vez.", "CalculadoraJornadasTest, AvisosTramosTareaIT; bot (01/12)", "Supera"],
  ], [700, 750, 3820, 2700, CONTENT_W - 700 - 750 - 3820 - 2700]),
  tcap("Casos de prueba: uno por regla de negocio y por historia de usuario."),

  h2("7.3. Pruebas funcionales"),
  p("Las pruebas automáticas no usan Telegram de verdad, así que el 26/11 probé el bot en mi PC con dos cuentas: una vinculada como Ana y otra como Luis, de la empresa de demostración Talleres Norte. Seguí una lista de nueve pruebas: escribir sin estar vinculado, un código falso, vincular las dos cuentas (una con un código ya usado), fichar y consultar las horas, fichar dos veces la entrada, fichar con la aplicación parada, añadir el bot a un grupo y arrancar con un token incorrecto. Pasaron las nueve, y lo comprobé también en la base de datos."),
  img("pruebas_bot.png", 600),
  fcap("Prueba del bot (26/11): vinculación de Ana, fichajes y consultas, y respuesta en un grupo."),
  p("El 01/12, con el panel ya terminado, probé los dos juntos. Corregí desde el panel el tramo de Ana que no tenía salida y le llegó el aviso. A Luis le añadí una entrada de madrugada que se le había olvidado: le llegó el aviso de la corrección y, al pasar las 16 horas, el de tramo pendiente. Cuando intentó cerrarlo con el bot, lo rechazó, como debe, y la salida se la puse yo desde el panel. También generé el código de un empleado nuevo y exporté el CSV para abrirlo en Excel."),
  img("pruebas_panel_bot.png", 600),
  fcap("Prueba del panel con el bot (01/12): corrección del tramo de Ana en el panel y, a la derecha, los avisos y el /historial de Luis."),
  p("El 02/12 comprobé a mano el aislamiento entre empresas. Con fichajes en las dos empresas de demostración, entré como Jorge, de Panadería Atlántica: en el listado, en los empleados y en el CSV solo salen los suyos. Después probé a abrir la ficha, la edición y el código de Ana y un tramo suyo cambiando el número en la dirección, y las cuatro dieron «No encontrado», igual que si no existieran. Con Marta, de Talleres Norte, pasó lo mismo al revés. En la captura también se ve que cada empresa tiene su zona horaria: Pedro fichó a las 05:00 de Canarias."),
  img("pruebas_aislamiento.png", 520),
  fcap("Panel de Jorge (Panadería Atlántica): no aparece nadie de Talleres Norte."),
  p("Ese mismo día probé que la sesión del panel se cierra sola: entré como Marta, dejé el navegador 31 minutos sin tocarlo y, al volver a abrir la lista de empleados, __SESION__"),

  h2("7.4. Errores encontrados y soluciones"),
  p("Estos son los problemas que me encontré durante el desarrollo y las pruebas, y cómo los resolví:"),
  table(["Fecha", "Qué pasó", "Solución"], [
    ["24/11", "MySQL no dejaba dar al usuario de la aplicación permiso de escritura sobre tablas que todavía no existían.", "Dar esos permisos en una segunda migración de Flyway, que se ejecuta después de crear las tablas."],
    ["25/11", "El PDF de la memoria salió con el código en una fuente que no era monoespaciada y el número de página resaltado en amarillo. El Word estaba bien: el fallo era de LibreOffice 26.8, una versión alfa.", "Generar el PDF con una versión estable de LibreOffice (24.2)."],
    ["26/11", "En mi PC (Fedora 44) no había Java 21, y el Java 25 que venía no traía el compilador: Maven fallaba con «release version 21 not supported».", "Instalar el JDK completo de Java 25. Compila para Java 21, así que el código sigue siendo Java 21."],
    ["26/11", "En mi PC ya tengo MariaDB en el puerto 3306 para otros proyectos, y no puede estar instalado a la vez que MySQL.", "Poner MySQL 8.4 en un contenedor de podman en el puerto 3307 y pasar esa dirección a las pruebas con una variable de entorno."],
    ["26/11", "Al vincularse, el saludo decía «Talleres Norte S.L..», con dos puntos, porque el nombre de la empresa ya acaba en punto.", "No añadir el punto si el nombre ya lo lleva, con una prueba nueva."],
    ["01/12", "En Excel en la web el CSV salía todo en la columna A: siempre separa por comas y no tiene en cuenta el idioma.", "No cambiar el CSV, porque Excel de escritorio y LibreOffice en español usan el punto y coma. En Excel en la web se separa con «Dividir texto en columnas». Lo dejo como limitación."],
    ["01/12", "Al sumar en Excel la duración de los tramos del CSV, el total salía uno o dos minutos por debajo del total del panel.", "Cada tramo se redondeaba a minutos y el panel suma los segundos. Ahora el CSV da la duración en horas, minutos y segundos, y la suma cuadra."],
  ], [800, 4300, CONTENT_W - 800 - 4300]),
  tcap("Errores encontrados y soluciones aplicadas."),

  // 8
  h1("8. Gestión del proyecto"),
  h2("8.1. Metodología"),
  p("He dividido el proyecto en seis fases: análisis, diseño, implementación, pruebas, documentación, y despliegue y evaluación. No van una detrás de otra de forma estricta: las pruebas empiezan mientras todavía estoy programando, y la documentación la voy escribiendo a la vez durante todo el proyecto."),
  p("Dentro de esas fases sigo Spec-Driven Development (SDD). Primero escribo y reviso una especificación con lo que tiene que hacer la aplicación y por qué (historias de usuario, requisitos y reglas de negocio); después, un plan técnico con cómo lo voy a construir; y solo entonces programo. El código y las pruebas los compruebo contra la especificación. Todos estos documentos están en la carpeta specs/ del repositorio: una constitución con los principios que no cambian, la especificación, el plan y la lista de tareas."),
  p("Cada fase es una incidencia (issue) del repositorio de GitHub (de la #3 a la #8), y las sigo desde GitHub Projects, donde un campo Fase las agrupa y les da un color."),
  p("Para no quedarme sin tiempo me puse dos puntos de control:"),
  bullet("Punto de control (26/11/2026): si ese día los fichajes no se guardan en la base de datos con sus pruebas, recorto el alcance. Las funciones P2 (apartado 4), como las correcciones, pasan a líneas futuras, y el panel se queda en consulta y exportación."),
  bullet("Congelación del código (01/12/2026): desde ese día no añado nada nuevo, solo corrijo errores."),
  h3("Fase 1. Análisis (21/11/2026)"),
  p("Partí de la idea inicial y de lo que había decidido al preparar el entorno, y escribí dos documentos. La constitución recoge los principios que no cambian: el registro no se reescribe, cada empresa está aislada de las demás, el tiempo se guarda en UTC, el núcleo no sabe qué canal de mensajería se usa y toda regla tiene su prueba, entre otros. La especificación describe qué hace la aplicación: 9 historias de usuario, 22 requisitos funcionales, 17 reglas de negocio y 11 requisitos no funcionales (apartado 4)."),
  p("En el primer borrador me quedaron 13 preguntas abiertas, por ejemplo qué hacer si el empleado se olvida de fichar la salida o a qué día cuenta un turno que pasa de la medianoche. Las cerré todas antes de aprobar la especificación y anoté cada decisión con su motivo. Después hice una revisión de seguridad, de la que salieron dos requisitos, dos reglas y las limitaciones del apartado 6.1. La especificación quedó aprobada ese mismo día."),
  h3("Fase 2. Diseño (22/11/2026 – 24/11/2026)"),
  p("En esta fase escribí el plan técnico, donde explico cómo construyo cada parte: la arquitectura por capas y sus paquetes (apartado 5.1), el modelo de datos (apartado 5.2), dónde se cumple cada regla de negocio y con qué prueba la compruebo, qué hago ante fallos o accesos a la vez, la configuración, la conversación del bot y las pantallas del panel (apartado 5.3). En total son 22 decisiones técnicas, cada una con su motivo."),
  p("La decisión que más me costó fue cómo comunicarme con Telegram (apartado 9.4). Al final elegí llamar directamente a su API en lugar de usar una librería, para que no se pierda ningún fichaje si la aplicación se para. Al diseñar el bot me surgieron dos dudas que tocaban la especificación: cómo consultar las horas con un solo toque y si un empleado de baja puede ver sus registros. Las resolví y las anoté en la especificación antes de seguir. Terminé la fase con la lista de tareas: 39 pasos pequeños, cada uno con el requisito que cumple y la prueba con la que lo doy por terminado."),
  h3("Seguimiento a 24/11/2026"),
  p("El diseño del bot y del panel lo tenía previsto para el 23/11 y lo hice el 24/11. Ese mismo día recuperé el retraso: además del diseño, terminé la base del proyecto (estructura, configuración, base de datos, entidades y datos de demostración) con sus pruebas pasadas (apartado 7). El punto de control del 26/11 se mantiene."),
  h2("8.2. Planificación"),
  p("Para planificar y seguir las tareas uso GitHub Projects, el tablero que viene integrado en el propio repositorio. Con él organizo las tareas por estado (pendiente, en curso, terminada) y las veo como un cronograma. En esta tabla resumo las fechas de cada fase:"),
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
  p("En la siguiente figura se ve la vista de tabla del proyecto en GitHub Projects, con las fases agrupadas y sus fechas de inicio y fin."),
  img("planificacion_tabla.png", 520),
  fcap("Vista de tabla de las fases en GitHub Projects."),
  p("Y este es el cronograma (vista Roadmap), donde se ve lo que dura cada fase y cómo se solapan la implementación, las pruebas y la documentación."),
  img("planificacion_cronograma.png", 600),
  fcap("Cronograma del proyecto en GitHub Projects."),

  // 9
  h1("9. Herramientas y Tecnologías Utilizadas"),
  p("Estas son las herramientas y tecnologías que he usado, agrupadas por tipo, con lo que hace cada una en el proyecto."),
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
    ["Mermaid, SVG y Playwright", "Diagramas. Mermaid permite escribir diagramas como texto dentro de la documentación técnica, y GitHub los muestra dibujados. Las figuras de esta memoria se dibujan en SVG y se convierten a imagen con Playwright para que se lean bien en una página A4."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Herramientas de asistencia y entorno de desarrollo."),
  h2("9.3. Lenguajes y frameworks"),
  table(["Herramienta", "Función en el proyecto"], [
    ["Java 21 (OpenJDK)", "Lenguaje principal de toda la aplicación: núcleo, bot y panel."],
    ["Maven 3.9", "Gestión de dependencias y construcción del proyecto."],
    ["Spring Boot 4.1.3", "Framework base: configuración, inyección de dependencias y servidor web integrado. Se elige la versión 4.1.3, estable, en lugar de la 4.2.0, publicada muy recientemente."],
    ["Spring Data JPA (Hibernate)", "Acceso a la base de datos mediante entidades y repositorios. Al arrancar, Hibernate comprueba que las entidades coinciden con las tablas creadas por Flyway."],
    ["Spring Security", "Inicio de sesión del administrador y control de permisos, de forma que cada administrador solo ve su empresa."],
    ["Thymeleaf", "Plantillas HTML del panel de administración, renderizadas en el servidor."],
    ["Flyway", "Migraciones de la base de datos: el esquema queda versionado en archivos SQL."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Lenguajes y frameworks."),
  h2("9.4. Canal de mensajería"),
  table(["Herramienta", "Función en el proyecto"], [
    ["Telegram Bot API (long polling)", "Es el canal por el que el empleado ficha. Uso el modo long polling: es mi aplicación la que pregunta a Telegram si hay mensajes nuevos, así que puedo hacer la demostración desde mi PC sin publicar ninguna URL en Internet. De la API solo uso tres funciones: getUpdates para recibir los mensajes, sendMessage para contestar y setMyCommands para el menú de comandos del bot."],
    ["RestClient (Spring)", "El cliente HTTP que ya trae Spring. Con él pido los mensajes a Telegram y envío las respuestas del bot, sin añadir ninguna librería."],
    ["@BotFather", "El bot oficial de Telegram para crear bots. Con él creo el bot de FichajeApp, le pongo nombre y obtengo su token, que guardo en el archivo .env y nunca en el repositorio."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Canal de mensajería."),
  p("Para hablar con Telegram llamo directamente a su API HTTP con RestClient. Miré la librería TelegramBots, que es la más conocida para Java, pero la descarté por tres motivos. El primero, que confirma a Telegram que ha recibido un mensaje antes de que mi aplicación lo haya guardado, así que si fallara justo en ese momento se perdería el fichaje. El segundo, que añade tres dependencias más (OkHttp, Kotlin y otra versión de Jackson). Y el tercero, que su integración con Spring está preparada para Spring Boot 3.5.5, y yo uso la versión 4.1.3. Con las llamadas directas solo confirmo un mensaje después de guardarlo, no dependo de nadie para actualizar Spring y controlo que el token del bot no aparezca nunca en los logs."),
  h2("9.5. Base de datos"),
  table(["Herramienta", "Función en el proyecto"], [
    ["MySQL 8", "Base de datos relacional que almacena empresas, empleados, fichajes y correcciones (versión 8.0.46). Se usan dos usuarios: uno que solo utiliza Flyway para crear las tablas y otro, con los permisos mínimos, con el que trabaja la aplicación."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Base de datos."),
  h2("9.6. Pruebas"),
  table(["Herramienta", "Función en el proyecto"], [
    ["JUnit 5", "Pruebas automáticas de las reglas de negocio: doble entrada, actualización duplicada de Telegram, jornada abierta, medianoche y cambio de hora."],
    ["Spring Boot Test + MySQL", "Pruebas de integración contra una base de datos real, incluida la prueba de aislamiento entre dos empresas ficticias. Usan una base de datos propia (fichajeapp_test)."],
    ["AssertJ", "Comprobaciones legibles en las pruebas, por ejemplo que un error de MySQL sea el de «permiso denegado»."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Herramientas de pruebas."),

  // 10
  h1("10. Desarrollo del Proyecto"),
  p("En este apartado enseño las partes más importantes del código y explico cómo funcionan. El código completo va como anexo (apartado 14)."),
  h2("10.1. Estructura y configuración"),
  p("Es un único proyecto Maven con Spring Boot 4.1.3 y Java 21. El código está en el paquete es.fichajeapp, dividido en las tres capas del apartado 5.1: dominio, aplicacion e infraestructura."),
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
  h2("10.2. Base de datos"),
  p("El esquema lo versiono con Flyway en tres archivos SQL: V1 crea las once tablas, V2 da los permisos al usuario de la aplicación y V1000 carga los datos de demostración, solo con el perfil demo."),
  p("Los permisos son una parte que quiero destacar, porque hacen que sea la propia base de datos la que impide reescribir el registro. El usuario con el que trabaja la aplicación solo puede leer, y en la migración V2 le doy, tabla por tabla, lo justo para escribir. En fichaje y correccion solo puede insertar, y no puede borrar en ninguna tabla:"),
  ...code(`GRANT INSERT, UPDATE ON empleado           TO 'fichajeapp'@'localhost';
GRANT INSERT, UPDATE ON vinculacion        TO 'fichajeapp'@'localhost';
GRANT INSERT         ON fichaje            TO 'fichajeapp'@'localhost';
GRANT INSERT         ON correccion         TO 'fichajeapp'@'localhost';
-- ... ninguna tabla tiene DELETE`),
  p("Puse estos permisos en una migración, y no en el script que crea los usuarios, porque MySQL no deja dar permisos sobre tablas que todavía no existen. La prueba PermisosBaseDatosIT (apartado 7) comprueba que MySQL rechaza cualquier intento de modificar un fichaje o de borrar datos."),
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
  h2("10.3. Cálculo de jornadas y reglas de fichaje"),
  p("En CalculadoraJornadas ordeno las entradas y salidas de un empleado y las emparejo. Si encuentro dos entradas seguidas, dejo la primera sin salida y abro otro tramo con la segunda."),
  p("Agrupo los tramos por la fecha local de la entrada, en la zona de la empresa. De lunes a las 22:00 a martes a las 06:00, las ocho horas cuentan en el lunes. Calculo la duración con Duration.between sobre los dos instantes. En el cambio de hora, ese turno dura siete horas en marzo y nueve en octubre."),
  ...code(`LocalDate fecha = tramo.entrada().instante().atZone(zonaEmpresa).toLocalDate();
porFecha.computeIfAbsent(fecha, clave -> new ArrayList<>()).add(tramo);`),
  p("Un tramo sin salida suma horas al total provisional hasta las 16 horas exactas. Pasado ese límite, lo marco como pendiente de salida. Deja de sumar horas y queda pendiente de corrección."),
  p("En ReglasFichaje compruebo los tramos a la hora del mensaje, aunque se procese más tarde. Rechazo una segunda entrada si hay un tramo en curso y una salida si no hay un tramo que cerrar. Si solo queda un tramo pendiente, acepto otra entrada y devuelvo un aviso para pedir la corrección."),
  p("FicharServicio une todo esto con la base de datos, y lo hace en una sola transacción. Primero mira si el mensaje ya se había atendido, porque Telegram puede entregar el mismo dos veces. Después comprueba que la cuenta está vinculada y que el empleado no está de baja, y bloquea su fila en MySQL para que un fichaje y una corrección del panel no se crucen. Con los fichajes del último medio año aplica las reglas y, si las supera, guarda el fichaje. Al final anota el mensaje como atendido. Si algo falla por el camino, no se guarda nada."),
  p("Lo de medio año lo decidí pensando en el registro de jornada. Un tramo sin salida es un día con el registro incompleto, así que prefiero que el bot se lo recuerde al empleado durante mucho tiempo, también después de unas vacaciones o una baja larga. Pasado ese plazo no se pierde nada: el fichaje sigue en la base de datos y el administrador lo ve en el panel."),
  p("Para anotar el mensaje no uso el save de Spring Data. Con una clave que ya existe, save no da error: intenta actualizar la fila. Uso persist, que sí falla, y así la clave primaria de la tabla es la última barrera contra un mensaje repetido."),
  pending("Añadir las capturas del código de esta sección y explicar el panel cuando lo termine."),

  h2("10.4. Bot de Telegram"),
  p("El bot lo he separado en piezas pequeñas. ClienteTelegram hace las tres llamadas a la API de Telegram que necesito: pedir los mensajes, enviar una respuesta y registrar los comandos del menú. InterpreteMensajes convierte el texto en una orden (fichar la entrada, la salida, consultar hoy o la semana, un código de vinculación o algo que no entiende). BotTelegram decide qué hacer con cada orden y prepara el texto de la respuesta, pero las reglas no están ahí: llama a los servicios de la aplicación."),
  p("El token del bot va dentro de la URL de cada llamada, y los errores de red de Spring incluyen la URL en su mensaje. Si dejara pasar esos errores tal cual, el token acabaría en el log. Por eso ClienteTelegram captura cualquier error y lo vuelve a lanzar con el token cambiado por tres asteriscos, y una prueba comprueba que no aparece."),
  p("Para vincular la cuenta, el empleado envía el código que le da su responsable, escrito o desde el enlace directo. Solo guardo el hash del código, así que ni yo puedo verlo en la base de datos. Si una cuenta falla cinco veces en quince minutos, el bot deja de comprobar los códigos que envía durante ese tiempo, aunque alguno sea bueno: así no se pueden probar códigos al azar."),
  p("BotTelegram no envía la respuesta: la devuelve. Primero se guarda todo en una transacción (el fichaje y el mensaje como atendido) y después se envía. Si el envío falla, el fichaje ya está guardado y no se pierde."),
  p("De pedir los mensajes y enviar las respuestas se encarga BucleSondeo, un hilo que arranca con la aplicación. Pide los mensajes a Telegram, los atiende de uno en uno y en orden, y solo le confirma a Telegram un mensaje cuando ya está guardado. Si MySQL está parado, no avanza: espera, cada vez un poco más, y lo vuelve a intentar, y mientras tanto el mensaje sigue guardado en Telegram. Si el fallo es del propio código, reintentar no serviría, así que responde al empleado que no se ha podido registrar y pasa al siguiente."),
  pending("Añadir capturas del bot en el móvil cuando haga la prueba con el token real (T-22)."),

  h2("10.5. Panel del administrador"),
  p("El panel lo he hecho con Spring MVC y Thymeleaf, sin JavaScript. Todo pide haber iniciado sesión, salvo la propia página de entrada y la hoja de estilos. Los formularios llevan el token CSRF de Spring Security y la sesión caduca a los 30 minutos sin actividad. Si alguien falla la contraseña cinco veces seguidas, la cuenta queda bloqueada quince minutos, y el mensaje de error es siempre el mismo, para no dar pistas de qué ha fallado."),
  p("Cada administrador lleva su empresa en la sesión, y todas las consultas la usan para filtrar. Si alguien cambia a mano el número de un empleado en la dirección y ese empleado es de otra empresa, la respuesta es la misma que si no existiera: un 404."),
  p("El código de vinculación solo se ve una vez, en la página que sale justo después de generarlo, porque en la base de datos solo guardo su hash. Junto al código sale un enlace directo al bot que lo lleva incluido, así el empleado solo tiene que pulsar «Iniciar»."),
  p("Las correcciones no tocan el fichaje original: se guardan aparte, con su autor, su motivo y el valor anterior y el nuevo, y la hora que cuenta se calcula a partir de ellas. Antes de guardar compruebo cómo quedarían los fichajes del empleado: si una corrección deja una salida sin entrada o dos tramos solapados, la rechazo y explico por qué. Solo rechazo la que añade un problema, no la que deja uno que ya estaba, porque del bot pueden venir varios tramos sin salida seguidos y hay que poder arreglarlos de uno en uno. Cuando la corrección se ha guardado, el bot avisa al empleado con la hora anterior, la nueva y el motivo."),
  p("La exportación a CSV sale de la misma consulta que el listado, así que los totales coinciden. La genero en UTF-8 con BOM y separada por punto y coma, porque es lo que necesitan Excel de escritorio y LibreOffice en español para abrirla bien a la primera (en Excel en la web hay que separar las columnas a mano, ver el apartado 7.4). La duración de cada tramo va en horas, minutos y segundos, para que al sumarla en la hoja de cálculo dé lo mismo que el panel. Si un nombre empieza por =, +, - o @, le pongo un apóstrofo delante: si no, la hoja de cálculo podría tomarlo como una fórmula y ejecutarla."),
  p("Al final me dio tiempo a hacer también las tres funciones que había dejado como opcionales. Con /historial el empleado ve sus jornadas de los últimos 30 días, con las corregidas marcadas. Cuando un tramo pasa a pendiente de salida, el bot se lo avisa una sola vez, y solo si la entrada es de los dos últimos días, para que al poner el aviso en marcha no le lleguen de golpe los de tramos olvidados hace meses. Y el panel tiene un registro con cada acción del administrador (altas, ediciones, bajas, códigos, desvinculaciones y exportaciones), quién la hizo y cuándo."),
  pending("Añadir capturas del panel: listado de fichajes con el aviso de tramos pendientes, ficha del empleado con el código y la corrección de un tramo."),

  // 11-12
  h1("11. Resultados"),
  pending("Poner capturas de la aplicación funcionando: el bot en el móvil y el panel de administración."),

  h1("12. Conclusiones y líneas futuras"),
  h2("12.1. Conclusiones"),
  pending("Escribir mi valoración final: si he cumplido los objetivos, qué me ha costado más y qué he aprendido."),
  h2("12.2. Líneas futuras"),
  h3("Nuevos canales de fichaje"),
  p("Como ampliación, me gustaría que los empleados pudieran fichar también desde Slack, Microsoft Teams y WhatsApp, para que cada empresa use la aplicación de mensajería con la que ya trabaja. Como el canal está separado del resto (apartado 5.1), cada canal nuevo sería solo otra implementación, sin cambiar las reglas de negocio."),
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
  pending("Añadir otras mejoras que se me ocurran durante el desarrollo."),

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
  p("No incluyo todo el código en el cuerpo de la memoria; lo entrego como anexo o como archivo aparte."),
  pending("Poner aquí cómo entrego el código cuando me lo confirme la tutora: ZIP, enlace al repositorio de GitHub o anexo dentro del PDF."),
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
    }, {
      reference: "pasos",
      levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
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
