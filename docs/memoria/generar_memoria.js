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
  p("En FichajeApp, estos puntos se traducen en tres decisiones de diseño: ningún fichaje se borra ni se sobrescribe (las correcciones se guardan aparte, con su motivo), el empleado puede consultar sus horas desde el propio bot y el administrador puede exportar los registros para entregarlos a quien los solicite."),
  p("La obligación alcanza también al **teletrabajo**. El **artículo 14 de la Ley 10/2021, de trabajo a distancia**, establece que el registro horario debe reflejar fielmente el tiempo que la persona que trabaja a distancia dedica a su actividad laboral, incluido el **inicio y la finalización de la jornada**."),
  p("Muchas pequeñas empresas siguen cumpliendo esta obligación con hojas en papel o de cálculo, que son fáciles de olvidar, de modificar sin dejar rastro y difíciles de consultar. En el teletrabajo el problema es mayor, porque no hay un terminal de fichaje en la oficina y el inicio de la jornada suele quedar reducido a un mensaje informal. FichajeApp busca ofrecer una alternativa sencilla para el empleado y con un registro fiable para la empresa."),
  pending("Añadir, si se quiere, una comparativa breve con soluciones existentes en el mercado."),

  // 3
  h1("3. Objetivos"),
  h2("3.1. Objetivo general"),
  p("Desarrollar una aplicación que permita a los empleados de varias empresas registrar su jornada desde Telegram y a cada empresa gestionar esos registros desde un panel web, teniendo en cuenta lo que exige el artículo 34.9 del Estatuto de los Trabajadores: el registro diario del inicio y el fin de la jornada, su conservación y su consulta."),
  h2("3.2. Objetivos específicos"),
  bullet("Permitir al empleado **vincular su cuenta de Telegram** de forma segura, con un código de un solo uso que le entrega su empresa."),
  bullet("Permitir al empleado **fichar la entrada y la salida** desde el bot con un solo toque, registrando la hora en que envía el mensaje."),
  bullet("Permitir al empleado **consultar sus horas** desde el propio bot, ya que no tiene acceso al panel."),
  bullet("Ofrecer un **panel web de administración** con inicio de sesión para gestionar los empleados y consultar los fichajes de la empresa."),
  bullet("**Exportar los registros** a CSV para entregarlos a los trabajadores, a sus representantes o a la Inspección de Trabajo."),
  bullet("Garantizar el **aislamiento entre empresas**: cada administrador solo accede a los datos de la suya."),
  bullet("Permitir la **corrección de fichajes** erróneos u olvidados sin borrar el original, dejando constancia del motivo y avisando al empleado."),
  bullet("Aplicar las **reglas de negocio** que evitan registros incorrectos: doble entrada, mensajes duplicados de Telegram, salidas olvidadas, jornadas que cruzan la medianoche y cambios de hora."),
  bullet("Mantener el esquema de la base de datos **versionado** y cubrir cada regla de negocio con **pruebas automáticas**."),

  // 4-7
  h1("4. Análisis de requisitos"),
  p("Los requisitos se han obtenido con la metodología **Spec-Driven Development** (apartado 8.1): antes de diseñar nada se redactó una especificación con los actores, las historias de usuario, los requisitos y las reglas de negocio; se resolvieron las trece dudas que dejaba abiertas y se aprobó el 21/11/2026. Este apartado resume esa especificación, que se conserva completa en la carpeta **specs/** del repositorio."),
  p("Cada historia y cada requisito tienen una **prioridad**:"),
  bullet("**P1:** imprescindible; forma la versión mínima que se presenta en cualquier caso."),
  bullet("**P2:** completa la versión mínima. Si el 26/11/2026 no se alcanza el punto de control de la planificación (apartado 8.1), estas funciones pasan a líneas futuras."),
  p("Para entender los requisitos conviene distinguir cuatro términos:"),
  bullet("**Fichaje:** cada evento de entrada o de salida de un empleado en un instante concreto."),
  bullet("**Tramo:** el periodo entre una entrada y su salida. Un mismo día puede tener varios, por ejemplo en una jornada partida."),
  bullet("**Jornada:** el conjunto de tramos de un empleado cuya entrada cae en una misma fecha."),
  bullet("**Pendiente de salida:** un tramo que lleva más de 16 horas abierto y que se da por olvidado."),

  h2("4.1. Actores"),
  table(["Actor", "Cómo usa la aplicación", "A qué datos accede"], [
    ["Empleado", "Bot de Telegram, solo en chat privado. No tiene acceso al panel.", "Sus propios fichajes."],
    ["Administrador de empresa", "Panel web, con usuario y contraseña.", "Todos los datos de su empresa y ninguno de las demás."],
    ["Sistema", "Tareas automáticas, como avisar de una salida olvidada.", "—"],
    ["Representantes e Inspección de Trabajo", "No usan la aplicación: reciben la exportación CSV que les entrega el administrador.", "Lo que se les exporte."],
  ], [2300, 4070, 2700]),
  tcap("Actores de la aplicación."),

  h2("4.2. Historias de usuario"),
  p("Cada funcionalidad se describe como una historia de usuario: quién la necesita, qué quiere hacer y con qué prioridad."),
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
  p("En la especificación, cada historia incluye sus **escenarios de aceptación**, escritos con el esquema «dado… cuando… entonces…». Estos escenarios son después los casos de prueba del apartado 7. Por ejemplo, para HU-02 (fichar entrada y salida):"),
  bullet("**Dado** que no tengo un tramo abierto, **cuando** pulso «Entrada», **entonces** se registra con la hora de envío y el bot confirma: «Entrada registrada a las 08:02»."),
  bullet("**Dado** un tramo abierto, **cuando** pulso otra vez «Entrada», **entonces** se rechaza y el bot me recuerda a qué hora fiché la entrada."),
  bullet("**Dado** que la aplicación estaba parada, **cuando** pulso «Entrada» a las 08:00 y, sin respuesta, otra vez a las 08:05, **entonces** al arrancar se registra la entrada de las 08:00 y la segunda se rechaza como doble entrada."),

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
    ["RF-13", "Destacar en el panel los tramos pendientes de salida.", "HU-05, HU-09", "P1"],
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
  p("Las reglas de negocio son los casos que la aplicación debe tratar correctamente para que el registro sea fiable. Cinco se identificaron al plantear el proyecto (doble entrada, mensaje duplicado, salida olvidada, medianoche y cambio de hora); el resto surgieron al redactar la especificación. Cada regla tendrá al menos una prueba automática (apartado 7)."),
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
  p("FichajeApp es una única aplicación Spring Boot (un monolito) que contiene el bot de Telegram y el panel web. Se eligió así por simplicidad: un solo proyecto que se construye, se prueba y se ejecuta en un PC. Dentro de ella, el código se organiza en tres capas, cada una en su propio paquete:"),
  bullet("**dominio:** las reglas de negocio del registro de jornada (doble entrada, tramo olvidado, medianoche, cambio de hora, coherencia de las correcciones…). Es Java puro: no depende de Spring, de la base de datos ni de Telegram, y por eso sus pruebas son rápidas y no necesitan nada más."),
  bullet("**aplicacion:** los casos de uso (fichar, consultar las horas, vincular una cuenta, gestionar empleados, corregir, exportar). Coordinan el dominio y la base de datos dentro de una transacción."),
  bullet("**infraestructura:** todo lo que habla con el exterior. Los adaptadores de entrada (el bot de Telegram y el panel web con su seguridad) y la persistencia (entidades JPA y repositorios sobre MySQL)."),
  img("arquitectura_capas.png", 600),
  fcap("Capas de la aplicación y sus dependencias."),
  p("Las dependencias solo van en un sentido: los adaptadores llaman a los casos de uso, y los casos de uso usan el dominio y la persistencia. Los casos de uso nunca conocen Telegram ni el panel. Cuando un caso de uso tiene que avisar al empleado, por ejemplo al corregir uno de sus fichajes, lo hace a través de una interfaz propia, **CanalMensajeria**, que el adaptador de Telegram implementa. Así, añadir Slack o Teams consistiría en escribir otro adaptador, sin tocar las reglas de negocio (apartado 12.2)."),
  p("No se ha seguido una arquitectura hexagonal completa, en la que cada tabla tendría una clase de dominio, una entidad JPA y un traductor entre ambas. Con nueve tablas y el plazo del proyecto, eso duplicaría código sin aportar nada: lo que puede cambiar en el futuro es el canal de mensajería, no la base de datos. Por eso el aislamiento se pone en las reglas y en el canal, que es donde la especificación lo pide."),
  h3("Recorrido de un fichaje"),
  p("Cuando el empleado pulsa «Entrada» en Telegram ocurre lo siguiente:"),
  numbered("La aplicación pide los mensajes nuevos a Telegram (long polling) y recibe el del empleado con la hora a la que lo envió."),
  numbered("Comprueba que ese mensaje no se haya procesado ya, por si Telegram lo entrega dos veces."),
  numbered("Busca al empleado a partir de su cuenta de Telegram y bloquea su fila en la base de datos, para que un fichaje y una corrección del panel no se crucen."),
  numbered("Las reglas del dominio deciden si la entrada se acepta o se rechaza, y por qué."),
  numbered("Si se acepta, guarda el fichaje y marca el mensaje como procesado en la misma transacción."),
  numbered("Responde al empleado («Entrada registrada a las 08:02») y solo entonces confirma a Telegram que el mensaje está atendido. Si la aplicación se cayera antes, Telegram lo volvería a entregar y no se perdería."),
  h2("5.2. Modelo de datos"),
  p("La base de datos es MySQL 8. El esquema se crea y se versiona con migraciones de Flyway, y todas las horas se guardan en UTC: solo se convierten a la zona horaria de la empresa para mostrarlas. La aplicación tiene nueve tablas:"),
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
  p("Además hay dos tablas técnicas sin relaciones: **mensaje_procesado**, que guarda el identificador de cada mensaje de Telegram ya atendido para no procesarlo dos veces, y **intento_vinculacion_fallido**, que permite limitar a cinco los intentos fallidos de vinculación cada quince minutos."),
  p("La figura 2 muestra las tablas con sus claves y las relaciones entre ellas."),
  img("modelo_datos.png", 600),
  fcap("Diagrama entidad-relación."),
  p("Algunas decisiones del modelo merecen explicación:"),
  bullet("**Los fichajes nunca se modifican.** Una corrección es una fila nueva en **correccion**, y la hora vigente de un fichaje se calcula a partir de sus correcciones. Para garantizarlo también desde la base de datos, el usuario de MySQL con el que trabaja la aplicación solo tiene permiso de lectura e inserción sobre **fichaje** y **correccion**, y no puede borrar en ninguna tabla."),
  bullet("**Una cuenta de Telegram, un empleado.** MySQL no permite índices únicos condicionales, así que la tabla **vinculacion** tiene una columna calculada que solo vale mientras la vinculación está activa, con un índice único sobre ella. Así una cuenta solo puede estar vinculada a un empleado a la vez, pero puede volver a vincularse si se desvincula."),
  bullet("**La vinculación no es exclusiva de Telegram:** guarda el canal y el identificador de la cuenta en ese canal, de modo que otros canales no obligarían a cambiar el esquema."),
  bullet("**El fichaje no guarda la empresa:** se obtiene a través del empleado, que no cambia de empresa. Así no hay dos datos que puedan contradecirse."),
  h2("5.3. Diseño de la interfaz"),
  p("La aplicación tiene dos interfaces, una para cada actor: el **bot de Telegram**, con el que el empleado ficha y consulta sus horas, y el **panel web**, con el que el administrador gestiona a los empleados y consulta, corrige y exporta los registros. El diseño detallado, con el texto exacto de cada respuesta del bot y el mapa de pantallas del panel, está en los apartados 7 y 8 del plan técnico (carpeta **specs/** del repositorio)."),
  h3("Conversación con el bot"),
  p("Fichar tiene que costar un solo toque. Por eso el bot muestra un **teclado fijo** con cuatro botones bajo el campo de texto: Entrada, Salida, Hoy y Semana. Se eligió este tipo de teclado, y no los botones que aparecen dentro de un mensaje, por un motivo técnico: al pulsarlo se envía un mensaje normal, que llega con la hora a la que el empleado lo envió. Esa es la hora que se registra (regla RN-07), de modo que un retraso de la aplicación no cambia la hora del fichaje y el empleado no puede alterarla."),
  table(["Comando", "Qué hace"], [
    ["/start", "Sin código, explica cómo vincularse. Con código (lo envía Telegram al abrir el enlace directo que genera el panel), vincula la cuenta."],
    ["/entrada, /salida", "Fichar la entrada o la salida. Equivalen a los botones y a las palabras «entrada» y «salida»."],
    ["/hoy, /semana", "Horas de hoy, con el tramo en curso, y total de cada día de la semana."],
    ["/historial", "Jornadas de los últimos 30 días (prioridad P2)."],
    ["/ayuda", "Qué puede hacer el bot y a quién acudir si hay un error."],
  ], [2400, CONTENT_W - 2400]),
  tcap("Comandos del bot."),
  p("Antes de responder, el bot hace siempre las mismas comprobaciones y en el mismo orden: descarta un mensaje que ya había atendido (Telegram puede entregarlo dos veces), solo atiende chats privados, distingue si la cuenta está vinculada y, por último, interpreta la orden. Los mensajes se envían en texto plano, sin formato, para que el nombre de un empleado o el motivo de una corrección no puedan romper el mensaje."),
  img("bot_conversacion.png", 280),
  fcap("Boceto de una conversación con el bot: vinculación, entrada, entrada repetida y salida."),
  p("Cada intento de fichaje recibe una respuesta, aunque sea un rechazo, y el rechazo explica el motivo:"),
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
  p("El panel se genera en el servidor con Thymeleaf y no usa JavaScript. Toda acción que cambia datos se envía con un formulario protegido frente a CSRF, y las que no se pueden deshacer, como dar de baja a un empleado o desvincular su cuenta, piden confirmación en una página propia."),
  table(["Pantalla", "Qué permite"], [
    ["Inicio de sesión", "Entrar con usuario y contraseña. Un único mensaje de error, que no dice si falla el usuario o la contraseña."],
    ["Fichajes", "Ver los tramos de la plantilla por empleado y por fechas, con sus totales. Los tramos pendientes de salida aparecen destacados. Es la pantalla de inicio."],
    ["Empleados y ficha del empleado", "Dar de alta, editar y dar de baja; ver la cuenta de Telegram vinculada y cuándo se vinculó; desvincularla."],
    ["Código de vinculación", "Generar el código de 8 caracteres y el enlace directo al bot. Se muestra una sola vez, porque solo se guarda su hash."],
    ["Exportar", "Descargar en CSV los registros de un periodo, de toda la plantilla o de un empleado."],
    ["Corrección de un tramo (P2)", "Añadir la salida olvidada, cambiar una hora o anular un fichaje, con motivo obligatorio, y ver el historial de cambios."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Pantallas del panel de administración."),
  img("panel_fichajes.png", 600),
  fcap("Boceto de la pantalla «Fichajes» del panel."),
  p("El tramo pendiente de salida se distingue con un fondo, un icono y un texto, no solo con el color, para que sea reconocible también por personas que no distinguen bien los colores. Si un administrador intenta abrir un recurso de otra empresa cambiando el identificador en la dirección, el panel responde lo mismo que si no existiera (RN-11)."),

  h1("6. Seguridad y protección de datos"),
  p("El acceso al panel requiere inicio de sesión y los permisos se limitan por empresa, de modo que un administrador no puede consultar datos de otra. Este aislamiento se comprobará con una prueba de integración específica entre dos empresas ficticias."),
  p("Las medidas de seguridad se recogen en los requisitos del apartado 4 y se resumen así:"),
  bullet("**Panel:** contraseñas guardadas con un hash, bloqueo de la cuenta durante 15 minutos tras 5 intentos fallidos, cierre automático de la sesión tras 30 minutos sin actividad y formularios protegidos frente a CSRF."),
  bullet("**Bot:** el empleado se identifica por el identificador numérico de su cuenta de Telegram; el código de vinculación es de un solo uso, caduca a las 24 horas y limita los intentos; y el administrador ve qué cuenta se vinculó y cuándo, para detectar una vinculación indebida."),
  bullet("**Mensajes de Telegram:** al usar long polling, es la aplicación la que pide los mensajes a Telegram, así que nadie puede enviarle mensajes falsos haciéndose pasar por Telegram, como sí podría ocurrir con un webhook sin proteger."),
  bullet("**Registro:** los fichajes no se modifican ni se borran, las correcciones guardan su autor y su motivo, y las acciones del administrador quedan anotadas."),
  bullet("**Código:** las plantillas escapan siempre el texto, las consultas a la base de datos usan parámetros, la empresa se toma de la sesión y nunca del navegador, el token del bot no aparece en los logs y la aplicación usa un usuario de MySQL con los permisos justos."),
  bullet("**Exportación:** el CSV neutraliza los valores que una hoja de cálculo ejecutaría como fórmulas."),
  h2("6.1. Limitaciones conocidas"),
  bullet("**Sin HTTPS en la demostración:** el panel se sirve en local. Publicarlo en Internet exigiría HTTPS."),
  bullet("**Telegram es un tercero:** los chats con bots no tienen cifrado de extremo a extremo, por lo que Telegram puede ver los mensajes. Por eso el bot solo intercambia horas y totales."),
  bullet("**Fichar por otra persona:** un compañero podría fichar desde el móvil de otro. Evitarlo exigiría geolocalización o biometría, que quedan fuera del alcance de esta versión."),
  p("En el diseño (apartado 5.2) estas medidas se concretan así: las contraseñas se guardan con **BCrypt**; los códigos de vinculación, con **SHA-256**, de modo que quien lea la base de datos no puede usarlos; y la conservación de los registros la garantiza también la base de datos, porque el usuario de MySQL de la aplicación no tiene permiso para borrar ni para modificar fichajes y correcciones."),
  pending("Completar: tratamiento de datos personales (RGPD)."),

  h1("7. Pruebas"),
  p("Se prevén dos niveles de pruebas:"),
  bullet("**Pruebas unitarias (JUnit 5)** de las reglas de negocio del apartado 4.5."),
  bullet("**Pruebas de integración (Spring Boot Test con MySQL real)**, incluida la prueba de aislamiento entre dos empresas ficticias."),
  p("Todas las pruebas se ejecutan con la zona horaria del PC configurada en Europe/Madrid, para comprobar que lo que se guarda y se calcula no depende de ella. A fecha de 24/11/2026 se han ejecutado las primeras pruebas de integración, que cubren la base del proyecto:"),
  table(["Prueba", "Qué comprueba", "Casos", "Resultado"], [
    ["FichajeAppApplicationIT", "La aplicación arranca con el perfil de pruebas, se conecta a MySQL y aplica las migraciones, sin necesitar el token de Telegram.", "1", "Supera"],
    ["PermisosBaseDatosIT", "El usuario de MySQL de la aplicación no puede modificar fichajes ni correcciones, no puede borrar en ninguna de las 11 tablas y no puede crear empresas ni cambiar la estructura de las tablas.", "16", "Supera"],
    ["RepositoriosIT", "Las entidades coinciden con las tablas; un fichaje de las 08:02 en Madrid se guarda como 07:02 UTC con sus microsegundos; un empleado de otra empresa no se encuentra; una cuenta de Telegram no puede estar vinculada a dos empleados a la vez.", "4", "Supera"],
  ], [2300, CONTENT_W - 2300 - 900 - 1100, 900, 1100]),
  tcap("Pruebas ejecutadas a 24/11/2026."),
  pending("Añadir las pruebas de las reglas de negocio (apartado 4.5), del bot y del panel a medida que se implementen."),

  // 8
  h1("8. Gestión del proyecto"),
  h2("8.1. Metodología"),
  p("El proyecto se organiza en **seis fases**: análisis, diseño, implementación, pruebas, documentación, y despliegue y evaluación. Las fases no son estrictamente secuenciales: las pruebas empiezan mientras todavía se está implementando, y la documentación se redacta en paralelo durante todo el proyecto, a medida que se completa cada fase."),
  p("Dentro de esas fases se sigue la metodología **Spec-Driven Development (SDD)**: antes de programar se escribe y se revisa una especificación con lo que debe hacer la aplicación y por qué (historias de usuario, requisitos y reglas de negocio); después, un plan técnico con cómo se construye; y solo entonces se implementa. El código y las pruebas se comprueban contra la especificación. Los documentos se guardan en la carpeta **specs/** del repositorio: una constitución con los principios fijos del proyecto, la especificación, el plan y la lista de tareas. La especificación se aprobó el 21/11/2026 y su contenido se resume en el apartado 4."),
  p("Cada fase se registra como una incidencia (issue) del repositorio de GitHub (de la #3 a la #8) y se sigue desde **GitHub Projects**, donde un campo **Fase** agrupa las tareas y les asigna un color."),
  p("Para controlar el riesgo de retraso se fijan dos puntos de control:"),
  bullet("**Punto de control (26/11/2026):** si para ese día los fichajes no se guardan en la base de datos con sus pruebas, se recorta el alcance: las funciones de prioridad P2 (apartado 4), como las correcciones, pasan a líneas futuras, y el panel queda en consulta y exportación."),
  bullet("**Congelación del código (01/12/2026):** a partir de ese día no se añaden funcionalidades nuevas; solo se corrigen errores."),
  h3("Fase 1. Análisis (21/11/2026)"),
  p("Se partió de la idea inicial y de las decisiones tomadas al preparar el entorno, y se redactaron dos documentos. La **constitución** fija los principios que no cambian: el registro no se reescribe, cada empresa es un compartimento estanco, el tiempo se guarda en UTC, el núcleo no conoce el canal de mensajería, toda regla tiene su prueba, etc. La **especificación** describe qué hace la aplicación: 9 historias de usuario, 22 requisitos funcionales, 17 reglas de negocio y 11 requisitos no funcionales (apartado 4)."),
  p("El primer borrador dejaba 13 preguntas abiertas, como qué hacer si el empleado olvida fichar la salida o a qué día cuenta un turno que cruza la medianoche. Se cerraron todas antes de aprobar la especificación, y cada decisión quedó anotada con su motivo. A continuación se hizo una revisión de seguridad, que añadió dos requisitos, dos reglas y las limitaciones del apartado 6.1. La especificación se aprobó el mismo día."),
  h3("Fase 2. Diseño (22/11/2026 – 24/11/2026)"),
  p("Se redactó el **plan técnico**, que explica cómo se construye cada parte: la arquitectura por capas y sus paquetes (apartado 5.1), el modelo de datos (apartado 5.2), dónde se cumple cada regla de negocio y con qué prueba se comprueba, cómo se tratan los fallos y la concurrencia, la configuración, la conversación del bot y las pantallas del panel (apartado 5.3). Recoge 22 decisiones técnicas, cada una con su motivo."),
  p("La decisión más importante fue cómo comunicarse con Telegram (apartado 9.4): se eligieron las llamadas directas a su API en lugar de una librería, para que ningún fichaje se pierda si la aplicación se detiene. Al diseñar el bot surgieron dos dudas que afectaban a la especificación, cómo consultar las horas con un toque y si un empleado de baja puede ver sus registros, y se anotaron en ella antes de seguir. La fase terminó con la **lista de tareas**: 39 pasos pequeños, cada uno con el requisito que cumple y la prueba que lo da por terminado."),
  h3("Seguimiento a 24/11/2026"),
  p("El diseño del bot y del panel, previsto para el 23/11, se hizo el 24/11. El retraso se recuperó ese mismo día: además del diseño, se completó la base del proyecto (estructura, configuración, base de datos, entidades y datos de demostración), con sus pruebas superadas (apartado 7). El punto de control del 26/11 se mantiene."),
  h2("8.2. Planificación"),
  p("La planificación y el seguimiento de las tareas se realizan con **GitHub Projects**, el tablero integrado en el propio repositorio del proyecto. Permite organizar las tareas por estado (pendiente, en curso, terminada) y visualizarlas en forma de cronograma. La tabla siguiente resume las fechas de cada fase."),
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
  p("La figura siguiente muestra la vista de tabla del proyecto en GitHub Projects, con cada fase agrupada y sus fechas de inicio y fin."),
  img("planificacion_tabla.png", 520),
  fcap("Vista de tabla de las fases en GitHub Projects."),
  p("A continuación, el cronograma (vista Roadmap), donde se aprecia la duración de cada fase y cómo se solapan la implementación, las pruebas y la documentación."),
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
    ["Telegram Bot API (long polling)", "Canal por el que el empleado ficha la entrada y la salida. El modo long polling permite que la aplicación consulte los mensajes a Telegram, lo que hace posible la demostración desde un PC sin publicar una URL en Internet."],
    ["RestClient (Spring)", "Cliente HTTP con el que la aplicación pide los mensajes a Telegram y envía las respuestas del bot, sin librerías adicionales."],
  ], [2800, CONTENT_W - 2800]),
  tcap("Canal de mensajería."),
  p("La comunicación con Telegram se hace con llamadas directas a su API HTTP, usando el cliente RestClient que ya incluye Spring. Se valoró la librería TelegramBots, pero se descartó por dos motivos: confirma a Telegram que ha recibido cada mensaje antes de que la aplicación lo haya guardado, de modo que un fallo en ese momento haría perder el fichaje, y añade tres dependencias más (OkHttp, Kotlin y una segunda versión de Jackson). Con las llamadas directas, la aplicación solo confirma un mensaje después de guardarlo y controla que el token del bot no aparezca nunca en los registros."),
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
  p("En este apartado se muestran las partes más relevantes del código junto con la explicación de su lógica. El código fuente completo se adjunta como anexo (ver apartado 14)."),
  h2("10.1. Estructura y configuración"),
  p("El proyecto es un único proyecto Maven con Spring Boot 4.1.3 y Java 21. El código está en el paquete **es.fichajeapp**, dividido en las tres capas del apartado 5.1: **dominio**, **aplicacion** e **infraestructura**."),
  p("La configuración está en **application.yml** y no contiene ningún secreto: las contraseñas de la base de datos y el token del bot se leen de un archivo **.env** que está excluido del repositorio. Spring Boot lo carga sin librerías adicionales:"),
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
  p("Hay dos perfiles: **demo**, que carga los datos de demostración y activa el bot, y **test**, que usa una base de datos propia para las pruebas y deja el bot apagado. Así las pruebas no necesitan el token de Telegram."),
  h2("10.2. Base de datos"),
  p("El esquema se versiona con Flyway en tres archivos SQL: **V1** crea las once tablas, **V2** reparte los permisos del usuario de la aplicación y **V1000** carga los datos de demostración, solo con el perfil demo."),
  p("Los permisos merecen explicación, porque son los que hacen que la base de datos garantice por sí misma que el registro no se reescribe. El usuario con el que trabaja la aplicación solo puede leer en toda la base, y la migración V2 le concede tabla a tabla lo justo para escribir. En **fichaje** y **correccion** solo puede insertar, y no tiene permiso para borrar en ninguna tabla:"),
  ...code(`GRANT INSERT, UPDATE ON empleado           TO 'fichajeapp'@'localhost';
GRANT INSERT, UPDATE ON vinculacion        TO 'fichajeapp'@'localhost';
GRANT INSERT         ON fichaje            TO 'fichajeapp'@'localhost';
GRANT INSERT         ON correccion         TO 'fichajeapp'@'localhost';
-- ... ninguna tabla tiene DELETE`),
  p("Estos permisos van en una migración y no en el script que crea los usuarios porque MySQL no permite conceder permisos sobre tablas que todavía no existen. La prueba **PermisosBaseDatosIT** (apartado 7) comprueba que cualquier intento de modificar un fichaje o de borrar datos es rechazado por MySQL."),
  p("En Java, cada tabla tiene una entidad JPA. Las entidades se relacionan por el identificador (por ejemplo, **empleadoId**) y no con relaciones de JPA, para que el filtro por empresa quede explícito en cada consulta. La entidad del fichaje no tiene ningún método para modificarla y lleva la anotación **@Immutable**, de modo que Hibernate nunca generará una sentencia UPDATE sobre ella:"),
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
  p("Las horas se guardan como **Instant** de Java en columnas DATETIME(6) de MySQL, siempre en UTC y con microsegundos. Solo se convierten a la zona horaria de la empresa para mostrarlas, y la duración de un tramo es siempre la diferencia entre dos instantes, lo que hace que los cambios de hora no la alteren."),
  pending("Lógica del núcleo (cálculo de jornadas y reglas), bot de Telegram y panel: se añadirán a medida que se desarrollen."),

  // 11-12
  h1("11. Resultados"),
  pending("Capturas de la aplicación funcionando: bot de Telegram y panel de administración."),

  h1("12. Conclusiones y líneas futuras"),
  h2("12.1. Conclusiones"),
  pending("Valoración final y dificultades encontradas."),
  h2("12.2. Líneas futuras"),
  h3("Nuevos canales de fichaje"),
  p("Como ampliación del proyecto se prevé que los empleados puedan fichar también desde **Slack**, **Microsoft Teams** y **WhatsApp**, de modo que cada empresa use la herramienta de mensajería con la que ya trabaja. Gracias al adaptador aislado descrito en el apartado 5.1, cada nuevo canal se añadiría como un adaptador más, sin cambiar las reglas de negocio."),
  p("Antes de incluirlos se revisaron las condiciones de uso de cada plataforma (consulta realizada el 20/11/2026):"),
  table(["Canal", "Situación"], [
    ["Slack", "Su API se puede usar sin coste: los espacios de trabajo gratuitos admiten hasta 10 aplicaciones. Además, el modo **Socket Mode** permite recibir los mensajes sin publicar una URL, igual que el long polling de Telegram. Es el canal más sencillo de añadir."],
    ["Microsoft Teams", "La API en sí **no es de pago**: Teams es un canal estándar de Azure AI Bot Service, que no tiene coste. La barrera es el **acceso**: para probar el bot hace falta una organización de Microsoft 365 con Teams en la que un administrador permita subir aplicaciones propias, y el entorno de pruebas gratuito de Microsoft (Microsoft 365 Developer Program) solo está disponible para suscriptores de Visual Studio Professional o Enterprise y para socios de Microsoft. Además, Teams entrega los mensajes en una URL pública (HTTPS), por lo que la demostración no se podría hacer desde el PC como con Telegram."],
    ["WhatsApp", "El acceso a la API (WhatsApp Cloud API de Meta) es gratuito, pero **los mensajes se cobran por unidad**. Desde el 1 de octubre de 2026, Meta cobra también los mensajes de servicio (las respuestas a mensajes que envía el usuario) a partir de los 1.000 gratuitos al mes por número de teléfono, y las plantillas, que son los mensajes que inicia la empresa (por ejemplo, un recordatorio de fichar la salida), se cobran siempre. Las tarifas dependen del país."],
  ], [2000, CONTENT_W - 2000]),
  tcap("Condiciones de los canales de mensajería previstos."),
  p("Por estos motivos, en esta versión se mantiene Telegram como único canal, al ser gratuito, no requerir licencias y permitir la demostración sin publicar la aplicación en Internet."),
  h3("Escalabilidad: llevar la aplicación a la nube"),
  p("La demostración se hace en local, con la aplicación y la base de datos en el mismo PC. Para usarla en producción con varias empresas haría falta:"),
  bullet("**Base de datos en la nube:** las contraseñas de la base de datos ya se leen de variables de entorno, así que bastaría con leer también la dirección y el usuario para conectarse a un MySQL alojado fuera, sin tocar las entidades ni las migraciones. Las opciones son una base de datos gestionada (AWS RDS, Google Cloud SQL, Azure Database for MySQL), en la que el proveedor se encarga de las copias de seguridad y las actualizaciones, o un servidor propio con Docker, más barato pero con ese mantenimiento a cargo de la empresa."),
  bullet("**Webhook en lugar de long polling:** con long polling solo una instancia de la aplicación puede leer los mensajes de Telegram. Para repartir la carga entre varias instancias, Telegram tendría que entregar los mensajes en una URL pública con HTTPS. El cambio quedaría limitado al adaptador de Telegram."),
  bullet("**Protección de datos:** los fichajes son datos personales, por lo que el alojamiento tendría que estar en la Unión Europea, con un contrato de encargado del tratamiento con el proveedor (art. 28 del RGPD) y con los datos cifrados en tránsito y en reposo."),
  bullet("**Conservación:** copias de seguridad automáticas que cubran los cuatro años que exige el art. 34.9 del Estatuto de los Trabajadores, con pruebas periódicas de restauración."),
  bullet("**Secretos:** el token del bot y las contraseñas se guardarían en un gestor de secretos del proveedor, nunca en el repositorio."),
  h3("Otras mejoras"),
  p("Durante el desarrollo se identificaron también estas mejoras:"),
  bullet("**Reenviar una confirmación perdida:** si la aplicación se detiene justo entre guardar un fichaje y responder al empleado, hoy el fichaje queda registrado sin confirmación. Guardando la respuesta junto al mensaje procesado, se podría enviar cuando Telegram vuelva a entregar el mensaje."),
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
