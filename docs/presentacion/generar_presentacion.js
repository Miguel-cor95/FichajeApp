// Genera la presentación de la defensa (Presentacion_FichajeApp.pptx).
// Uso: node docs/presentacion/generar_presentacion.js   (necesita pptxgenjs)
// Ojo: si la presentación se retoca a mano, volver a generarla pisa esos cambios.

const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");
const JSZip = require(require.resolve("jszip", { paths: [require.resolve("pptxgenjs")] }));

const SALIDA = path.join(__dirname, "Presentacion_FichajeApp.pptx");
const img = (n) => path.join(__dirname, "img", n);
const imgMemoria = (n) => path.join(__dirname, "..", "memoria", "img", n);

// ---------- Tema ----------

const TEMA = {
  nombre: "FichajeApp",
  colores: {
    dk1: "0F2148", lt1: "FFFFFF", dk2: "16213A", lt2: "EDF3FA",
    accent1: "1F6FBF", accent2: "2DA3FF", accent3: "E08A1E", accent4: "1F8A5B",
    accent5: "51607A", accent6: "C9D8EA", hlink: "1F6FBF", folHlink: "1F6FBF",
  },
};
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13,33 x 7,5 pulgadas
pres.theme = { headFontFace: "Calibri", bodyFontFace: "Calibri" };
pres.title = "FichajeApp - Defensa del proyecto";
pres.author = "Miguel Cortés Dos Santos";
pres.lang = "es-ES";
const C = pres.SchemeColor;
const S = pres.ShapeType;
const NAVY = C.text1, BLANCO = C.background1, NOCHE = C.text2, CLARO = C.background2;
const AZUL = C.accent1, CIELO = C.accent2, AMBAR = C.accent3, VERDE = C.accent4, GRIS = C.accent5, LINEA = C.accent6;

// ---------- Plantillas ----------

const titulo = (color) => ({
  placeholder: {
    options: { name: "titulo", type: "title", x: 0.6, y: 0.4, w: 12.1, h: 0.9, margin: 0,
      fontSize: 36, bold: true, color, align: "left", valign: "middle" },
    text: "",
  },
});
pres.defineSlideMaster({
  title: "CLARA", background: { color: BLANCO },
  objects: [titulo(NAVY)],
  slideNumber: { x: 12.25, y: 6.98, w: 0.6, h: 0.3, fontSize: 12, color: GRIS, align: "right" },
});
pres.defineSlideMaster({
  title: "OSCURA", background: { color: NOCHE },
  objects: [titulo(BLANCO)],
  slideNumber: { x: 12.25, y: 6.98, w: 0.6, h: 0.3, fontSize: 12, color: LINEA, align: "right" },
});
pres.defineSlideMaster({
  title: "PORTADA", background: { color: BLANCO },
  objects: [{
    placeholder: {
      options: { name: "titulo", type: "title", x: 0.8, y: 2.35, w: 5.9, h: 1.1, margin: 0,
        fontSize: 60, bold: true, color: NAVY, align: "left", valign: "middle" },
      text: "",
    },
  }],
});

// ---------- Ayudas ----------

let n = 0;
const nombre = (base) => `${base} ${++n}`;
function texto(s, t, o) {
  s.addText(t, { isTextBox: true, margin: 0, fontSize: 18, color: NAVY, valign: "top", align: "left",
    objectName: nombre("Texto"), ...o });
}
function caja(s, x, y, w, h, fill, o = {}) {
  s.addShape(S.roundRect, { x, y, w, h, rectRadius: 0.12, fill: { color: fill },
    line: { color: o.borde || fill, width: 1 }, objectName: nombre("Caja") });
}
// Burbuja de chat: el motivo de toda la presentación
function burbuja(s, t, x, y, w, h, { fill = AZUL, color = BLANCO, size = 18, hora, bold = false } = {}) {
  s.addText(t, { shape: S.roundRect, rectRadius: 0.2, x, y, w, h, fill: { color: fill }, color, bold,
    fontSize: size, align: "left", valign: "middle", margin: [14, hora ? 48 : 12, 4, 4], objectName: nombre("Burbuja") });
  if (hora) texto(s, hora, { x: x + w - 0.75, y: y + h - 0.36, w: 0.62, h: 0.26, fontSize: 12, color, align: "right" });
}
function circulo(s, t, x, y, d, fill, color = BLANCO, size = 18) {
  s.addText(t, { shape: S.ellipse, x, y, w: d, h: d, fill: { color: fill }, color, bold: true, fontSize: size,
    align: "center", valign: "middle", margin: 0, objectName: nombre("Círculo") });
}
function linea(s, x1, y1, x2, y2, o = {}) {
  s.addShape(S.line, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
    line: { color: o.color || GRIS, width: 2, endArrowType: o.flecha === false ? undefined : "triangle", dashType: o.dash || "solid" },
    flipH: x2 < x1, flipV: y2 < y1, objectName: nombre("Línea") });
}
function foto(s, ruta, alt, x, y, w, h) {
  s.addImage({ path: ruta, x, y, w, h, altText: alt, objectName: nombre("Imagen") });
  s.addShape(S.rect, { x, y, w, h, fill: { color: BLANCO, transparency: 100 }, line: { color: LINEA, width: 1 }, objectName: nombre("Marco") });
}
// Código sobre fondo oscuro. Cada línea es texto o [texto, número de la explicación]
const PASO = 0.272;
function codigo(s, archivo, lineas, x, y, w, size = 14) {
  texto(s, archivo, { x, y, w, h: 0.32, fontSize: 14, bold: true, color: GRIS });
  const h = lineas.length * PASO + 0.36, y0 = y + 0.36;
  caja(s, x, y0, w, h, NOCHE);
  texto(s, lineas.map((l, i) => ({ text: (Array.isArray(l) ? l[0] : l) || " ", options: {
    breakLine: i < lineas.length - 1, bold: true,
    color: Array.isArray(l) ? CIELO : String(l).trim().startsWith("//") ? LINEA : BLANCO } })),
    { x: x + 0.5, y: y0 + 0.18, w: w - 0.55, h: h - 0.3, fontSize: size, fontFace: "Courier New", lineSpacing: PASO * 72 });
  lineas.forEach((l, i) => { if (Array.isArray(l)) circulo(s, String(l[1]), x + 0.12, y0 + 0.18 + i * PASO - 0.005, 0.28, AMBAR, NAVY, 14); });
  return y0 + h;
}
// Explicaciones numeradas que acompañan al código
function porques(s, lista, x, y, w, salto) {
  lista.forEach(([a, b], i) => {
    const yy = y + i * salto;
    circulo(s, String(i + 1), x, yy, 0.42, AMBAR, NAVY, 18);
    texto(s, a, { x: x + 0.58, y: yy + 0.01, w: w - 0.58, h: 0.4, fontSize: 20, bold: true, valign: "middle" });
    texto(s, b, { x: x + 0.58, y: yy + 0.44, w: w - 0.58, h: salto - 0.5, fontSize: 16, color: GRIS });
  });
}
function nueva(plantilla, seccion, t, notas) {
  const s = pres.addSlide({ masterName: plantilla, sectionTitle: seccion });
  s.addText(t, { placeholder: "titulo" });
  s.addNotes(notas);
  return s;
}

["Introducción", "Cómo está hecho", "El código", "Demo", "Resultados", "Reserva"].forEach((title) => pres.addSection({ title }));
let s;

// ---------- 1. Portada ----------

s = nueva("PORTADA", "Introducción", "FichajeApp",
`[0:20] Buenos días. Soy Miguel Cortés y te presento FichajeApp, mi proyecto de fin de ciclo.
Es una aplicación para registrar la jornada: los empleados fichan desde Telegram y la empresa lo gestiona desde una web.

(Antes de empezar: pantalla completa compartida y notificaciones silenciadas. Son 20 minutos en total con las preguntas, ante la tutora: la exposición dura unos 12 minutos. Lo que va entre paréntesis o tras «Si te pregunta» no se dice: es para las preguntas.)`);
s.addShape(S.rect, { x: 7.4, y: 0, w: 5.94, h: 7.5, fill: { color: NOCHE }, line: { color: NOCHE, width: 0 }, objectName: "Fondo chat" });
s.addImage({ path: imgMemoria("logo_digitech.png"), x: 0.62, y: 0.5, w: 2.7, h: 0.903, altText: "Logo de Digitech", objectName: "Logo" });
texto(s, "Registro de jornada laboral con un bot de Telegram y un panel web", { x: 0.8, y: 3.5, w: 5.9, h: 0.95, fontSize: 24, color: GRIS });
texto(s, [
  { text: "Miguel Cortés Dos Santos", options: { bold: true, breakLine: true } },
  { text: "Tutora: Arantxa Herrera", options: { breakLine: true } },
  { text: "CFGS Desarrollo de Aplicaciones Multiplataforma · 2026/27" },
], { x: 0.8, y: 5.5, w: 6.2, h: 1.1, fontSize: 18 });
burbuja(s, "Entrada", 10.6, 1.5, 2.1, 0.75, { size: 20, hora: "08:02" });
burbuja(s, "Entrada registrada a las 08:02.", 8.0, 2.5, 4.2, 0.85, { fill: GRIS, size: 20 });
burbuja(s, "Salida", 10.6, 3.75, 2.1, 0.75, { size: 20, hora: "14:00" });
burbuja(s, "Salida registrada a las 14:00. Tramo: 5\u00a0h\u00a058\u00a0min. Total de hoy: 5\u00a0h\u00a058\u00a0min.", 8.0, 4.75, 4.2, 1.3, { fill: GRIS, size: 20 });

// ---------- 2. Motivación ----------

s = nueva("CLARA", "Introducción", "Todo empezó con un «buenos días»",
`[0:25] En mis prácticas, cada día empieza con un «buenos días» en el chat del equipo.
Ese mensaje marca cuándo empiezo a trabajar, pero no queda registrado en ningún sitio.
Y pensé: ¿y si ese mismo gesto sirviera para fichar?
Así nació FichajeApp.`);
caja(s, 0.6, 1.65, 5.6, 4.95, NOCHE);
burbuja(s, "Buenos días", 3.1, 2.1, 2.7, 0.8, { size: 22, hora: "08:02" });
burbuja(s, "¡Buenos días!", 1.0, 3.15, 2.9, 0.8, { fill: GRIS, size: 22, hora: "08:03" });
texto(s, "La jornada ya ha empezado… pero no queda registrada", { x: 1.0, y: 4.6, w: 4.8, h: 1.4, fontSize: 24, bold: true, color: BLANCO, valign: "middle" });
[
  "En mis prácticas, cada día empieza con un «buenos días» en el chat",
  "Ese mensaje marca cuándo empiezo, pero no queda registrado",
  "Pensé: ¿y si ese mismo gesto sirviera para fichar?",
].forEach((t, i) => {
  const y = 1.9 + i * 1.5;
  circulo(s, String(i + 1), 6.9, y, 0.75, i === 2 ? AMBAR : AZUL, i === 2 ? NAVY : BLANCO, 24);
  texto(s, t, { x: 7.95, y: y - 0.2, w: 4.75, h: 1.15, fontSize: 22, bold: i === 2, valign: "middle" });
});

// ---------- 3. La ley ----------

s = nueva("CLARA", "Introducción", "Lo que pide la ley: artículo 34.9",
`[0:40] Además, fichar es obligatorio.
Desde mayo de 2019, el artículo 34.9 del Estatuto de los Trabajadores obliga a tres cosas.
Es obligatorio en todas las empresas, también en teletrabajo.
Uno: registrar cada día la hora de inicio y la de fin.
Dos: conservarlo durante cuatro años.
Tres: tenerlo disponible para el trabajador, sus representantes y la Inspección de Trabajo.
Muchas pequeñas empresas lo llevan en papel o en una hoja de cálculo. Eso se olvida, y se puede cambiar sin dejar rastro.

(Si te pregunta por el teletrabajo: la ley de trabajo a distancia de 2021 también obliga a registrarlo.)`);
caja(s, 0.6, 1.65, 5.6, 4.95, NOCHE);
texto(s, "Desde 2019", { x: 1.0, y: 2.2, w: 4.9, h: 1.1, fontSize: 60, bold: true, color: BLANCO, valign: "middle" });
texto(s, "el registro de jornada es obligatorio en todas las empresas, también en teletrabajo", { x: 1.0, y: 3.45, w: 4.8, h: 1.5, fontSize: 22, color: LINEA });
texto(s, "Estatuto de los Trabajadores, art. 34.9", { x: 1.0, y: 5.85, w: 4.8, h: 0.35, fontSize: 14, color: LINEA });
[
  ["1", "Registrar cada día", "La hora de inicio y la de fin"],
  ["2", "Conservarlo cuatro años", "Todos los registros de la jornada"],
  ["3", "Tenerlo siempre disponible", "Para el trabajador, sus representantes y la Inspección"],
].forEach(([num, a, b], i) => {
  const y = 1.9 + i * 1.5;
  circulo(s, num, 6.9, y, 0.75, AZUL, BLANCO, 24);
  texto(s, a, { x: 7.95, y: y - 0.05, w: 4.75, h: 0.45, fontSize: 24, bold: true });
  texto(s, b, { x: 7.95, y: y + 0.45, w: 4.75, h: 0.75, fontSize: 20, color: GRIS });
});

// ---------- 5. Método ----------

s = nueva("CLARA", "Introducción", "Cómo lo hice: primero especificar",
`[1:45] Para hacerlo seguí el desarrollo guiado por especificaciones: primero se escribe qué debe hacer el software y por qué, y después se implementa.
Es lo contrario de la programación por intuición, donde se le van pidiendo cosas a la IA sin ningún plan. Abajo tienes otras formas de trabajar.
Lo elegí porque Joan, el profesor de Android del curso pasado, nos enseñó a desarrollar así con la IA, y me gustó.
Empecé por la constitución, los principios que no cambian. Por ejemplo: «un fichaje nunca se borra ni se sobrescribe; una corrección crea un registro nuevo». Así el registro es fiable, como pide la ley.
Después, la especificación: qué tiene que hacer la aplicación y por qué.
Luego, el plan técnico, que es el cómo: razoné 22 decisiones. Java 21 con Spring Boot, que ya trabajamos el curso pasado; MySQL, Flyway para crear las tablas, y Thymeleaf y Spring Security para el panel. Y Telegram sin librería, para que el fichaje se guarde antes de confirmarlo.
Por último, 39 tareas, cada una con su prueba. Y solo entonces programé.
Me sirvió para resolver dudas antes de programar. Por ejemplo, a mí en el trabajo se me olvidaba alguna vez fichar la salida: si una entrada lleva más de 16 horas abierta, la app lo marca, al empleado le llega un aviso y al administrador le sale destacado en el panel.

(Si te pregunta por el número de decisiones: 22 en el plan aprobado el 24/11, y cuatro más (D-23 a D-26) que salieron al programar, el 29 y el 30/11.)`);
[["Constitución", "principios que no cambian"], ["Especificación", "9 historias · 33 requisitos · 17 reglas"], ["Plan técnico", "decisiones razonadas"], ["39 tareas", "cada una con su prueba"]].forEach(([a, b], i) => {
  const x = 0.6 + i * 3.1;
  caja(s, x, 1.55, 2.75, 1.45, i === 1 ? AZUL : CLARO);
  texto(s, a, { x: x + 0.2, y: 1.65, w: 2.4, h: 0.45, fontSize: 22, bold: true, color: i === 1 ? BLANCO : NAVY });
  texto(s, b, { x: x + 0.2, y: 2.12, w: 2.4, h: 0.8, fontSize: 16, color: i === 1 ? BLANCO : GRIS });
  if (i < 3) linea(s, x + 2.79, 2.28, x + 3.07, 2.28);
});
texto(s, "Formas de desarrollar software con IA", { x: 0.6, y: 3.35, w: 12.1, h: 0.45, fontSize: 22, bold: true });
[
  ["Programación por intuición", "vibe coding", "Se le piden cosas a la IA sobre la marcha, sin plan"],
  ["Asistente de código", "en pareja con la IA", "Tú escribes y la IA sugiere línea a línea"],
  ["Desarrollo guiado por pruebas", "TDD", "Primero la prueba, después el código"],
  ["Desarrollo guiado por especificaciones", "SDD · el que he seguido", "Primero qué debe hacer y por qué; después el código"],
].forEach(([a, b, c], i) => {
  const x = 0.6 + i * 3.1, mio = i === 3;
  caja(s, x, 3.9, 2.75, 2.85, mio ? NAVY : CLARO);
  texto(s, a, { x: x + 0.2, y: 4.02, w: 2.4, h: 0.9, fontSize: 19, bold: true, color: mio ? BLANCO : NAVY, valign: "middle" });
  texto(s, b, { x: x + 0.2, y: 4.95, w: 2.4, h: 0.4, fontSize: 14, italic: true, color: mio ? CIELO : AZUL });
  texto(s, c, { x: x + 0.2, y: 5.4, w: 2.4, h: 1.2, fontSize: 16, color: mio ? BLANCO : GRIS });
});

// ---------- 3. Qué es ----------

s = nueva("CLARA", "Introducción", "El objetivo: fichar con un mensaje",
`[1:05] El objetivo es que fichar sea tan fácil como escribir en el chat, y que el registro sea fiable.
La aplicación tiene dos partes.
El empleado pulsa Entrada en el bot de Telegram, y se registra la entrada con la fecha y la hora exacta. Igual con la salida. También puede consultar sus horas.
El administrador lo ve en el panel web: filtra los fichajes, los corrige (la corrección se guarda aparte y el original no se toca), los exporta a CSV para una auditoría y gestiona los empleados.
Y cada administrador solo ve los datos de su propia empresa. Es por privacidad: así los datos de una empresa nunca se mezclan con los de otra.
En el código lo hace la clase AdministradorDetalles, que guarda la empresa del administrador al iniciar sesión, y todas las consultas del panel filtran por esa empresa.

(No se dice, solo si te pregunta más por el aislamiento: la empresa nunca viene del navegador. Los controladores la sacan de la sesión con @AuthenticationPrincipal, los servicios como EmpleadosServicio buscan con findByIdAndEmpresaId, y AislamientoIT lo comprueba: un empleado de otra empresa da 404. Código en la diapositiva 21.)

(Si te pregunta por qué Telegram: «Su API es gratuita, el bot se crea en minutos y funciona en mi PC sin publicar nada en Internet. Además, ya lo conocía bien.» WhatsApp cobra por mensaje y necesita una dirección pública con HTTPS.)`);
texto(s, "Empleado: bot de Telegram", { x: 0.6, y: 1.5, w: 4.4, h: 0.45, fontSize: 22, bold: true, color: AZUL });
caja(s, 0.6, 2.05, 4.4, 4.75, NOCHE);
burbuja(s, "Entrada", 2.65, 2.3, 2.1, 0.6, { size: 18, hora: "08:02" });
burbuja(s, "Entrada registrada a las 08:02.", 0.85, 3.05, 3.8, 0.6, { fill: GRIS, size: 18 });
burbuja(s, "Hoy", 2.65, 3.8, 2.1, 0.6, { size: 18, hora: "10:15" });
burbuja(s, "Total: 2 h 13 min (provisional)", 0.85, 4.55, 3.5, 0.6, { fill: GRIS, size: 18 });
[["Entrada", 0.85, 5.45], ["Salida", 2.87, 5.45], ["Hoy", 0.85, 6.08], ["Semana", 2.87, 6.08]].forEach(([t, x, y]) =>
  s.addText(t, { shape: S.roundRect, rectRadius: 0.08, x, y, w: 1.88, h: 0.52, fill: { color: NAVY }, line: { color: GRIS, width: 1 }, color: BLANCO, bold: true,
    fontSize: 16, align: "center", valign: "middle", margin: 0, objectName: nombre("Botón") }));
texto(s, "Administrador: panel web", { x: 5.5, y: 1.5, w: 7.2, h: 0.45, fontSize: 22, bold: true, color: AZUL });
foto(s, img("panel_inicio.png"), "Pantalla Fichajes del panel web", 5.5, 2.05, 4.65, 3.297);
["Ver y filtrar fichajes", "Corregir con motivo", "Exportar a CSV", "Gestionar empleados"].forEach((l, i) => {
  circulo(s, "✓", 10.4, 2.2 + i * 0.88, 0.42, AZUL, BLANCO, 16);
  texto(s, l, { x: 10.95, y: 2.06 + i * 0.88, w: 1.85, h: 0.7, fontSize: 18, valign: "middle" });
});
caja(s, 5.5, 5.9, 7.2, 0.9, CLARO);
texto(s, "Multiempresa: cada administrador solo ve la suya", { x: 5.75, y: 5.9, w: 6.8, h: 0.9, fontSize: 20, bold: true, valign: "middle" });

// ---------- IA ----------

s = nueva("CLARA", "Cómo está hecho", "He usado IA, y sé explicar lo que entrego",
`[0:30] Para hacerlo he usado IA: Claude Code.
Me ayudó a debatir la arquitectura y las alternativas, a generar el código y a guiarme en las pruebas.
La idea, los requisitos y las decisiones son mías. Y probé la aplicación con cuentas reales, buscando fallos.
Todo lo que generó la IA lo he revisado, probado y sé explicarlo, como vas a ver ahora.`);
caja(s, 0.6, 1.6, 5.85, 3.75, CLARO);
texto(s, "Con ayuda de la IA (Claude Code)", { x: 0.9, y: 1.78, w: 5.3, h: 0.5, fontSize: 22, bold: true, color: AZUL });
["Debatir la arquitectura y las alternativas", "Generar el código", "Guiarme en las pruebas"].forEach((t, i) => {
  circulo(s, String(i + 1), 0.9, 2.6 + i * 0.88, 0.5, AZUL);
  texto(s, t, { x: 1.6, y: 2.5 + i * 0.88, w: 4.6, h: 0.7, fontSize: 20, valign: "middle" });
});
caja(s, 6.85, 1.6, 5.85, 3.75, CLARO);
texto(s, "Lo que he hecho yo", { x: 7.15, y: 1.78, w: 5.3, h: 0.5, fontSize: 22, bold: true, color: VERDE });
["La idea y los requisitos", "Guiar la especificación y decidir", "Probar con cuentas reales y buscar fallos"].forEach((t, i) => {
  circulo(s, String(i + 1), 7.15, 2.6 + i * 0.88, 0.5, VERDE);
  texto(s, t, { x: 7.85, y: 2.5 + i * 0.88, w: 4.6, h: 0.7, fontSize: 20, valign: "middle" });
});
burbuja(s, "Mi criterio: no entregar nada que no sepa explicar", 0.6, 5.75, 12.1, 0.95, { size: 24, bold: true });

// ---------- 6. Arquitectura ----------

s = nueva("CLARA", "Cómo está hecho", "Las reglas no saben que existe Telegram",
`[0:45] La aplicación está organizada en capas.
Abajo, el dominio: las reglas, en Java puro, sin Telegram ni base de datos.
En medio, los casos de uso: fichar, corregir, exportar.
Y arriba, lo que habla con el exterior: el bot, la web y MySQL.
Así, si mañana quiero usar WhatsApp en vez de Telegram, solo cambio esa parte, y las reglas no se tocan.
A la derecha está el recorrido de un mensaje: primero se guarda, y solo después se confirma a Telegram. Así no se pierde ningún fichaje.`);
const bloque = (x, y, w, h, a, b, fill, color, sub) => {
  caja(s, x, y, w, h, fill, { borde: LINEA });
  texto(s, a, { x, y: y + 0.13, w, h: 0.42, fontSize: 20, bold: true, color, align: "center" });
  texto(s, b, { x: x + 0.1, y: y + 0.56, w: w - 0.2, h: h - 0.62, fontSize: 16, color: sub, align: "center" });
};
bloque(0.6, 1.6, 3.7, 1.1, "Bot de Telegram", "long polling, RestClient", CLARO, NAVY, GRIS);
bloque(4.9, 1.6, 3.7, 1.1, "Panel web", "Thymeleaf, Spring Security", CLARO, NAVY, GRIS);
bloque(0.6, 3.5, 3.7, 1.1, "CanalMensajeria", "interfaz para avisar", BLANCO, NAVY, GRIS);
bloque(4.9, 3.5, 3.7, 1.1, "Casos de uso", "fichar, corregir, exportar…", AZUL, BLANCO, BLANCO);
bloque(0.6, 5.45, 3.7, 1.15, "Dominio", "reglas en Java puro", NAVY, BLANCO, BLANCO);
bloque(4.9, 5.45, 3.7, 1.15, "Persistencia", "JPA, Flyway, MySQL 8", CLARO, NAVY, GRIS);
linea(s, 2.45, 2.72, 2.45, 3.46, { dash: "dash" });
texto(s, "implementa", { x: 0.95, y: 2.93, w: 1.4, h: 0.3, fontSize: 14, italic: true, color: GRIS, align: "right" });
linea(s, 4.0, 2.72, 5.2, 3.46);
linea(s, 6.75, 2.72, 6.75, 3.46);
linea(s, 4.88, 4.05, 4.34, 4.05);
linea(s, 5.3, 4.62, 3.8, 5.41);
linea(s, 6.75, 4.62, 6.75, 5.41);
texto(s, "Un mensaje no se pierde", { x: 9.1, y: 1.6, w: 3.7, h: 0.45, fontSize: 22, bold: true });
["Llega el mensaje con su hora de envío", "Las reglas deciden si se acepta", "Se guarda en una sola transacción", "Se contesta al empleado", "Solo entonces se confirma a Telegram"].forEach((t, i) => {
  const y = 2.25 + i * 0.88;
  circulo(s, String(i + 1), 9.1, y, 0.5, i === 4 ? AMBAR : AZUL, i === 4 ? NAVY : BLANCO, 18);
  texto(s, t, { x: 9.8, y: y - 0.1, w: 3.0, h: 0.7, fontSize: 18, valign: "middle", bold: i === 4 });
});

// ---------- Código: reglas ----------

s = nueva("CLARA", "El código", "Las reglas: ¿se acepta esta entrada?",
`[0:40] Este es el árbitro: decide si se acepta cada fichaje.
Uno: juzga con la hora en que se envió el mensaje, no con la hora en que llega. Si la app estuvo parada, el fichaje cuenta igual.
Dos: si ya hay una entrada abierta, rechaza la segunda.
Tres: si una entrada lleva más de 16 horas abierta, deja fichar otra con aviso, para no bloquear al empleado.
Cuatro: no devuelve un sí o un no. Devuelve un motivo, y así el bot sabe qué contestar.

(Si te pregunta por qué no excepciones: rechazar una doble entrada es un caso normal, no un error.)`);
codigo(s, "dominio/fichaje/ReglasFichaje.java (resumido)", [
  "ResultadoFichaje decidir(TipoFichaje tipo, Instant instante,",
  "                         List<FichajeVigente> fichajes) {",
  ["  List<Tramo> tramos = CalculadoraJornadas", 1],
  "      .calcularTramos(fichajes, instante);",
  "  // entradaAbierta y entradaPendiente salen de los tramos",
  "  if (tipo == TipoFichaje.ENTRADA) {",
  ["    if (entradaAbierta.isPresent()) {", 2],
  "      return new ResultadoFichaje(",
  "          Motivo.DOBLE_ENTRADA, entradaAbierta);",
  "    }",
  ["    if (entradaPendiente.isPresent()) {", 3],
  "      return new ResultadoFichaje(",
  "          Motivo.ENTRADA_CON_TRAMO_PENDIENTE, entradaPendiente);",
  "    }",
  ["    return new ResultadoFichaje(", 4],
  "        Motivo.ENTRADA_ACEPTADA, Optional.empty());",
  "  }",
], 0.6, 1.4, 8.1);
porques(s, [["A la hora del mensaje", "No a la de proceso: un mensaje atrasado se juzga bien"], ["Doble entrada", "Con un tramo en curso, se rechaza"], ["Más de 16 horas", "Se acepta con aviso, sin bloquear"], ["Un motivo, no un sí/no", "El bot sabe qué contestar"]], 9.05, 1.8, 3.75, 1.22);

// ---------- 8. Horas ----------

s = nueva("CLARA", "El código", "Lo difícil son las horas",
`[0:45] Lo más difícil fueron las horas.
Un turno de 22:00 a 06:00 dura 8 horas. Pero la noche del cambio de hora de marzo dura 7, y la de octubre, 9.
Uno: el turno cuenta entero en el día en que se entró.
Dos: guardo el momento exacto en UTC, y así el cambio de hora sale bien solo.
Tres: si alguien lleva más de 16 horas sin fichar la salida, se da por olvidada. Suma cero, y la hora de salida la corrige el administrador.

(Si te pregunta por qué Instant y no LocalDateTime: LocalDateTime no tiene zona y daría siempre 8 horas.)`);
s.addChart(pres.charts.BAR, [{ name: "Horas", labels: ["Noche normal", "28 al 29/03/2026", "24 al 25/10/2026"], values: [8, 7, 9] }], {
  x: 0.4, y: 1.5, w: 5.4, h: 4.4, barDir: "col", barGapWidthPct: 55, chartColors: [TEMA.colores.accent1],
  showTitle: true, title: "Turno de 22:00 a 06:00, en horas", titleFontSize: 18, titleColor: C.text1, titleFontFace: "+mn-lt",
  showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 24, dataLabelFontBold: true, dataLabelColor: C.text1, dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "0",
  catAxisLabelFontSize: 14, catAxisLabelColor: C.text1, catAxisLabelFontFace: "+mn-lt",
  valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 10, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false,
  objectName: "Gráfico horas", altText: "8 horas una noche normal, 7 en marzo y 9 en octubre" });
texto(s, "Cuenta entero en el día de la entrada", { x: 0.5, y: 6.05, w: 5.2, h: 0.45, fontSize: 20, bold: true, color: AZUL, align: "center" });
codigo(s, "CalculadoraJornadas.java", [
  ["LocalDate fecha = tramo.entrada().instante()", 1],
  "    .atZone(zonaEmpresa).toLocalDate();",
], 6.0, 1.4, 6.75);
codigo(s, "Tramo.java (cerrado y sinSalida)", [
  ["Duration.between(entrada.instante(),", 2],
  "    salida.instante())",
  ["if (transcurrido.compareTo(UMBRAL_PENDIENTE) > 0) {", 3],
  "  // PENDIENTE_DE_SALIDA, con Duration.ZERO",
  "}",
], 6.0, 2.85, 6.75);
[["El día es el de la entrada, en la zona de la empresa"], ["Restar instantes: el cambio de hora sale solo"], ["Más de 16 h: pendiente, sin inventar la hora"]].forEach(([l], i) => {
  circulo(s, String(i + 1), 6.0, 5.15 + i * 0.6, 0.42, AMBAR, NAVY, 18);
  texto(s, l, { x: 6.6, y: 5.11 + i * 0.6, w: 6.15, h: 0.5, fontSize: 20, bold: true, valign: "middle" });
});

// ---------- Código: transacción ----------

s = nueva("CLARA", "El código", "Guardar: todo o nada, y una sola vez",
`[0:40] Este servicio guarda cada fichaje.
Uno: es una transacción. Todo o nada, como una transferencia bancaria: el fichaje y la marca de mensaje atendido se guardan juntos, o no se guarda nada.
Dos: Telegram puede reenviar el mismo mensaje por un fallo de red. Si ya está apuntado, se ignora.
Tres: se guarda con persist, que falla si ya existe. Así nunca hay duplicado.
Cuatro: mientras ficha, bloqueo al empleado, para que no se cruce con una corrección desde la web.

(Si te pregunta por qué bloquear al empleado y no el fichaje: el fichaje todavía no existe. Si te pregunta por los dos @Transactional: el segundo se une a la transacción del primero, que es la propagación por defecto.)`);
codigo(s, "aplicacion/FicharServicio.java", [
  ["@Transactional", 1],
  "public ResultadoFichar fichar(String canal, String idExterno,",
  "    TipoFichaje tipo, Instant instante, String idMensaje) {",
  ["  if (mensajes.yaProcesado(canal, idMensaje)) {", 2],
  "    return new ResultadoFichar.Duplicado();",
  "  }",
  "  ResultadoFichar resultado =",
  "      atender(canal, idExterno, tipo, instante);",
  ["  mensajes.anotar(canal, idMensaje);", 3],
  "  return resultado;",
  "}",
  "",
  "// dentro de atender(...)",
  ["EmpleadoEntidad empleado = empleados", 4],
  "    .bloquear(vinculacion.get().getEmpleadoId())",
  "    .orElseThrow();",
], 0.6, 1.4, 8.1);
porques(s, [["Todo o nada", "Fichaje y mensaje, en la misma transacción"], ["Mensaje repetido", "Se ignora si ya está anotado"], ["persist, no save", "Falla si la clave ya existe"], ["FOR UPDATE", "Un fichaje y una corrección no se cruzan"]], 9.05, 1.8, 3.75, 1.22);

// ---------- Código: bucle ----------

s = nueva("CLARA", "El código", "Confirmar a Telegram solo lo guardado",
`[0:40] Esta es la parte que habla con Telegram. Tenía dos maneras de conectarme: con una librería o directamente con su API. Elegí directamente.
Telegram guarda cada mensaje hasta que le confirmo que lo tengo.
Uno: primero lo guardo.
Dos: si falla algo pasajero, como MySQL parado, no confirmo, y Telegram lo reenvía.
Tres: solo cuando está guardado, confirmo.
Cuatro: al final, respondo al empleado.
No usé la librería más conocida porque confirma antes de guardar: si la app se cayera justo ahí, se perdería el fichaje.

(Si te pregunta qué pasa si se cae entre guardar y confirmar: Telegram lo reenvía y, como ya está apuntado, se ignora. El fichaje está; lo que se pierde es la confirmación al empleado.)`);
codigo(s, "infraestructura/telegram/BucleSondeo.java (resumido)", [
  "boolean atender(Update actualizacion) {",
  "  try {",
  ["    respuesta = bot.procesar(actualizacion);", 1],
  "  } catch (RuntimeException e) {",
  "    if (esPasajero(e)) {",
  "      esperarCadaVezMas();",
  ["      return false;", 2],
  "    }",
  "    // fallo del código: respuesta de error y se sigue",
  "  }",
  ["  offset = actualizacion.updateId() + 1;", 3],
  "  esperaSiguiente = ESPERA_MINIMA;",
  "  respuesta.ifPresent(mensaje ->",
  ["      enviar(actualizacion.updateId(), mensaje));", 4],
  "  return true;",
  "}",
], 0.6, 1.4, 8.1);
porques(s, [["Guardar primero", "En una transacción"], ["Fallo pasajero", "No avanza: el mensaje espera en Telegram"], ["Avanzar el offset", "Confirma en la siguiente petición"], ["Responder al final", "Si falla, el fichaje ya está guardado"]], 9.05, 1.8, 3.75, 1.22);

// ---------- 7. Inmutabilidad ----------

s = nueva("CLARA", "El código", "Un fichaje no se puede reescribir",
`[0:35] Un fichaje no se puede reescribir.
Si el administrador lo corrige, se crea una fila nueva, con quién lo cambió, cuándo y por qué.
Uno: no depende solo de mi código. El usuario de MySQL de la aplicación solo puede insertar fichajes, y no puede borrar nada. Es el principio de mínimo privilegio.
Dos: la hora que vale se calcula al leer, aplicando las correcciones sobre el original.

(Si te pregunta quién crea las tablas: otro usuario de MySQL, fichajeapp_migra, que solo lo usa Flyway para crear y actualizar las tablas al arrancar.)`);
caja(s, 0.6, 1.65, 3.3, 2.0, CLARO);
texto(s, "fichaje", { x: 0.85, y: 1.78, w: 2.8, h: 0.4, fontSize: 20, bold: true, color: AZUL });
texto(s, "Salida · 18:40", { x: 0.85, y: 2.3, w: 2.8, h: 0.5, fontSize: 24, bold: true });
texto(s, "original, intacto", { x: 0.85, y: 2.95, w: 2.8, h: 0.4, fontSize: 18, color: GRIS });
linea(s, 4.74, 2.65, 3.98, 2.65, { color: AMBAR });
caja(s, 4.8, 1.65, 7.9, 2.0, CLARO);
texto(s, "correccion", { x: 5.05, y: 1.78, w: 3, h: 0.4, fontSize: 20, bold: true, color: AZUL });
texto(s, "18:40 → 18:41", { x: 5.05, y: 2.3, w: 3.2, h: 0.5, fontSize: 24, bold: true });
texto(s, "quién, cuándo y por qué", { x: 5.05, y: 2.95, w: 3.2, h: 0.4, fontSize: 18, color: GRIS });
burbuja(s, "Tu responsable ha corregido un fichaje: salida del mié 02/12, antes 18:40, ahora 18:41.", 8.5, 1.95, 3.95, 1.4, { size: 18 });
codigo(s, "V2__permisos_aplicacion.sql", [
  ["GRANT INSERT ON fichaje", 1],
  "  TO 'fichajeapp'@'localhost';",
  "GRANT INSERT ON correccion",
  "  TO 'fichajeapp'@'localhost';",
  "-- ninguna tabla tiene DELETE",
], 0.6, 3.85, 5.3);
codigo(s, "FichajesVigentes.java (resumido)", [
  "Instant instante = fichaje.getInstante();",
  ["for (CorreccionEntidad correccion : suyas) {", 2],
  "  // ANULAR: deja de contar (Optional.empty)",
  "  // CAMBIAR_HORA:",
  "  instante = correccion.getInstanteNuevo();",
  "}",
], 6.2, 3.85, 6.5);
[["MySQL rechaza un UPDATE o un DELETE", 0.6, 5.2], ["La hora que vale se calcula al leer", 6.2, 6.4]].forEach(([l, x, w], i) => {
  circulo(s, String(i + 1), x, 6.38, 0.42, AMBAR, NAVY, 18);
  texto(s, l, { x: x + 0.6, y: 6.34, w: w - 0.6, h: 0.5, fontSize: 20, bold: true, valign: "middle" });
});

// ---------- La aplicación funcionando: capturas del ensayo del 02/12 ----------

s = nueva("CLARA", "Demo", "Funcionando (1/3): vincular la cuenta",
`[0:40] En vez de una demo en directo, que siempre es arriesgada, te enseño el ensayo que hice el 2 de diciembre con una cuenta real de Telegram.
Para usar la app, el empleado primero vincula su cuenta con un código que le da su empresa desde el panel, y que caduca a las 24 horas. Aquí lo tienes (señalar la captura).
Carmen abre el enlace y su cuenta queda vinculada; el bot le explica qué datos se guardan.`);
foto(s, img("panel_codigo.png"), "Página del código de vinculación en el panel", 0.6, 1.6, 6.4, 2.381);
texto(s, "El código se muestra una sola vez y caduca a las 24\u00a0horas", { x: 0.6, y: 4.3, w: 6.4, h: 0.9, fontSize: 22, bold: true });
foto(s, img("bot_vincular.png"), "Conversación: la cuenta queda vinculada como Carmen", 7.3, 1.6, 5.4, 3.777);

s = nueva("CLARA", "Demo", "Funcionando (2/3): fichar, consultar y exportar",
`[0:20] Carmen pulsa Entrada y el bot se lo confirma.
Con Hoy ve las horas que lleva.
Cuando pulsa Salida, le da el total del día.
Y la administradora ve ese tramo en el panel y lo exporta a CSV.`);
foto(s, img("bot_fichar.png"), "Conversación: entrada, hoy y salida", 0.6, 1.6, 4.9, 3.384);
foto(s, img("panel_fichajes.png"), "El tramo de Carmen en el panel", 5.9, 1.6, 6.8, 2.3);
caja(s, 0.6, 5.35, 12.1, 1.2, NOCHE);
texto(s, [
  { text: "Empleado;Fecha;Entrada;Salida;Duración;Estado;Corregido", options: { breakLine: true, color: CIELO } },
  { text: "Carmen Ruiz Navarro;02/12/2026;18:37;18:40;0:02:43;cerrado;no" },
], { x: 0.9, y: 5.4, w: 11.6, h: 1.1, fontSize: 18, bold: true, color: BLANCO, fontFace: "Courier New", valign: "middle" });

s = nueva("CLARA", "Demo", "Funcionando (3/3): corregir y avisar",
`[0:20] La administradora corrige una salida y tiene que escribir el motivo, que es obligatorio.
El original se queda, la corrección va debajo, y a Carmen le llega un aviso por Telegram.
(Señalar la captura sin repetirlo.)`);
foto(s, img("panel_correccion.png"), "Historial del tramo en el panel, con la corrección", 0.6, 1.6, 7.4, 3.641);
foto(s, img("bot_corregir.png"), "Aviso de la corrección y /historial en el bot", 8.35, 1.6, 4.35, 1.951);
texto(s, "El original sigue ahí, con quién lo cambió, cuándo y por qué", { x: 8.35, y: 3.85, w: 4.35, h: 1.1, fontSize: 22, bold: true });


// ---------- 10. Pruebas ----------

s = nueva("CLARA", "Resultados", "210 pruebas automáticas, todas en verde",
`[0:45] Tengo 210 pruebas automáticas, y todas pasan.
82 son unitarias: prueban las reglas solas, sin base de datos.
128 son de integración: arrancan la aplicación con un MySQL de verdad.
Además, lo probé a mano con Telegram, con dos cuentas que creé, y ahí encontré fallos que las automáticas no veían, como el del CSV.
Al sumar en la hoja de cálculo la duración de los tramos, salía un minuto menos que el total del panel, porque cada tramo se cortaba a minutos. Lo arreglé poniendo la duración en horas, minutos y segundos, y ahora cuadra.

(Si te pregunta por más: en Excel en la web el CSV salía todo en una columna, porque siempre separa por comas. Lo dejé así porque LibreOffice en español lo abre bien, y en Excel en la web se arregla con «Dividir texto en columnas».)

(Captura del aislamiento: diapositiva 22. Seguridad y RGPD: 23. Errores encontrados: 24.)`);
s.addChart(pres.charts.BAR, [{ name: "Pruebas", labels: ["Reglas del dominio", "Bot (unitarias)", "Base de datos", "Servicios con MySQL", "Bot con MySQL", "Panel web"], values: [39, 43, 21, 45, 24, 38] }], {
  x: 0.5, y: 1.45, w: 7.3, h: 5.3, barDir: "bar", catAxisOrientation: "maxMin", barGapWidthPct: 45, chartColors: [TEMA.colores.accent1],
  showTitle: true, title: "Pruebas por nivel", titleFontSize: 18, titleColor: C.text1, titleFontFace: "+mn-lt",
  showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 18, dataLabelFontBold: true, dataLabelColor: C.text1, dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "0",
  catAxisLabelFontSize: 16, catAxisLabelColor: C.text1, catAxisLabelFontFace: "+mn-lt",
  valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 50, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false,
  objectName: "Gráfico pruebas", altText: "Número de pruebas automáticas por nivel" });
[["82", "unitarias"], ["128", "de integración, con MySQL real"], ["26", "casos de prueba"]].forEach(([a, b], i) => {
  const y = 1.6 + i * 1.2;
  texto(s, a, { x: 8.2, y, w: 1.7, h: 1.0, fontSize: 54, bold: true, color: AZUL, valign: "middle" });
  texto(s, b, { x: 10.0, y, w: 2.7, h: 1.0, fontSize: 20, valign: "middle" });
});
burbuja(s, "Pedir un empleado de otra empresa da un 404, igual que si no existiera", 8.2, 5.35, 4.5, 1.25, { fill: VERDE, size: 20, bold: true });

// ---------- 11. Conclusiones ----------

s = nueva("CLARA", "Resultados", "Objetivos cumplidos, con límites conocidos",
`[0:55] He cumplido los objetivos.
Se puede fichar con un toque y vincular la cuenta con un código.
El panel tiene gestión, filtros y exportación para una auditoría.
Las correcciones no borran el original, para que el registro sea fiable, como pide la normativa de registro horario.
El aislamiento entre empresas está comprobado.
Y están hechas las tres funciones opcionales.
También tiene límites y prefiero contarlos yo.
Es un proyecto académico: funciona en local y sin HTTPS, porque no está publicado.
Telegram es un tercero: por eso solo se envían horas y totales.
Alguien podría fichar por otra persona. Como mejora futura, se podría pedir ubicación, biometría o una foto.
Y habría que pulir el formato del CSV para Excel en la web.`);
texto(s, "Lo que he conseguido", { x: 0.6, y: 1.5, w: 6.4, h: 0.45, fontSize: 24, bold: true, color: VERDE });
["Fichar con un toque y vincular con código", "Panel con gestión, filtros y exportación", "Correcciones sin borrar el original: registro fiable", "Aislamiento entre empresas comprobado", "Las tres funciones opcionales"].forEach((t, i) => {
  const y = 2.15 + i * 0.66;
  circulo(s, "✓", 0.6, y, 0.46, VERDE, BLANCO, 18);
  texto(s, t, { x: 1.25, y: y - 0.02, w: 5.7, h: 0.5, fontSize: 20, valign: "middle" });
});
caja(s, 7.3, 1.5, 5.4, 4.0, CLARO);
texto(s, "Lo que tiene límites", { x: 7.6, y: 1.65, w: 4.9, h: 0.45, fontSize: 24, bold: true });
[["Local y sin HTTPS", "proyecto académico, no está publicado"], ["Telegram es un tercero", "solo se envían horas y totales"], ["Fichar por otra persona", "mejora futura: ubicación, biometría o foto"], ["CSV en Excel web", "pulir el formato"]].forEach(([a, b], i) => {
  texto(s, a, { x: 7.6, y: 2.3 + i * 0.78, w: 4.9, h: 0.36, fontSize: 20, bold: true });
  texto(s, b, { x: 7.6, y: 2.65 + i * 0.78, w: 4.9, h: 0.34, fontSize: 16, color: GRIS });
});
burbuja(s, "Especificar primero me ayudó: cuando empecé a programar ya tenía resueltas las dudas", 0.6, 5.8, 12.1, 0.9, { size: 22, bold: true });

// ---------- 12. Futuro y preguntas ----------

s = nueva("OSCURA", "Resultados", "Lo siguiente: más canales y la nube",
`[0:40] Como siguiente paso, más canales. Como las reglas no saben que existe Telegram, añadir Slack, Teams o WhatsApp solo es cambiar la capa de fuera.
Slack tiene una API gratuita y es muy sencillo de integrar.
Teams no cobra por la API, pero pide una organización de Microsoft 365.
Y en WhatsApp los mensajes se cobran por unidad.
Para llevarla a la nube haría falta webhook y HTTPS, los datos en la Unión Europea y cifrados, y copias de seguridad durante cuatro años.
Muchas gracias. ¿Preguntas?

PREGUNTAS PROBABLES
- ¿Las decisiones del plan técnico? Diapositivas 25 a 28.
- ¿Modelo de datos? Diapositiva 20. ¿Cómo se aísla cada empresa en el código? Diapositiva 21.
- ¿En qué se diferencia de Control Laboral, que ya ficha por Telegram? Diapositiva 19. No compito en funciones. Guardo siempre el original con cada corrección y su motivo, lo garantiza la base de datos, y el canal está separado de las reglas.
- ¿Qué pasa si se cae la aplicación? Telegram guarda los mensajes y los vuelve a entregar; se registra la hora de envío. (Plazo exacto de Telegram: hasta 24 horas.)
- ¿Por qué no hay demo en directo? Preferí enseñar el ensayo completo del 02/12 con capturas reales: en una llamada de Teams una demo depende de la red, de Telegram y de tener todo arrancado, y así aprovecho el tiempo para explicar el código. El ensayo está contado en la memoria (Fase 6) con sus capturas.
- ¿Qué problemas has tenido? Diapositiva 24.
- ¿Y si ficha un compañero? Es una limitación conocida; pediría geolocalización o biometría.
- ¿Seguridad o RGPD? Diapositiva 23. Solo lo necesario, sin teléfono ni ubicación. La empresa es la responsable y el bot lo explica al vincularse.
- ¿Por qué no una hexagonal completa? Duplicaría clases sin ganar nada; lo que puede cambiar es el canal.
- ¿Por qué long polling y no webhook? Sin URL pública y nadie puede mandarme mensajes falsos. Para varias copias haría falta webhook.
- ¿Cómo has usado la IA? Diapositiva 6. Decir la verdad, tal como fue: en el historial público de GitHub se ve qué commits son de Claude.`);
[["Slack", "API gratuita y muy sencilla de integrar"], ["Teams", "Sin coste de API, pero pide una organización de Microsoft 365"], ["WhatsApp", "Los mensajes se cobran por unidad"]].forEach(([a, b], i) => {
  const x = 0.6 + i * 4.15;
  caja(s, x, 1.6, 3.8, 1.75, NAVY, { borde: AZUL });
  texto(s, a, { x: x + 0.25, y: 1.72, w: 3.3, h: 0.5, fontSize: 26, bold: true, color: BLANCO });
  texto(s, b, { x: x + 0.25, y: 2.27, w: 3.35, h: 1.0, fontSize: 18, color: LINEA });
});
texto(s, "Para llevarla a la nube", { x: 0.6, y: 3.7, w: 6, h: 0.45, fontSize: 22, bold: true, color: BLANCO });
["Webhook y HTTPS", "Datos en la UE y cifrados", "Copias de seguridad, cuatro años"].forEach((t, i) =>
  s.addText(t, { shape: S.roundRect, rectRadius: 0.12, x: 0.6 + i * 4.15, y: 4.3, w: 3.8, h: 0.7, fill: { color: GRIS }, color: BLANCO, fontSize: 18,
    bold: true, align: "center", valign: "middle", margin: 0, objectName: nombre("Etiqueta") }));
burbuja(s, "Gracias. ¿Preguntas?", 8.1, 5.6, 4.6, 0.95, { size: 28, bold: true });

// ---------- Comparativa ----------

s = nueva("CLARA", "Reserva", "Otras aplicaciones de fichaje",
`Solo si te pregunta en qué se diferencia de lo que ya existe. Ya hay aplicaciones de fichaje. Sesame HR es mucho más completa, pero pide contratar un mínimo de 15 empleados. Control Laboral también deja fichar por WhatsApp y por Telegram, así que la idea del chat no es nueva y no la presento como tal.

Mi proyecto no compite con ellas en funciones. Es más pequeño y se centra en dos cosas: guardar siempre el fichaje original junto con cada corrección y su motivo, y poder añadir otros canales sin cambiar las reglas.
Para rematar: «Son productos de pago. Sesame HR se usa con su propia app; la mía funciona desde un chat que el empleado ya usa.» (Ojo: no decir que Control Laboral necesita su propia app, porque también deja fichar por WhatsApp y Telegram.)

(Precios consultados en sus webs el 03/12/2026. Revisarlos antes de la defensa.)`);
const cab = (t) => ({ text: t, options: { bold: true, color: BLANCO, fill: { color: NAVY }, fontSize: 18 } });
const cel = (t, o = {}) => ({ text: t, options: { fontSize: 18, color: NAVY, ...o } });
const mia = { fill: { color: CLARO }, bold: true };
s.addTable([
  [cab(""), cab("Sesame HR"), cab("Control Laboral"), cab("FichajeApp")],
  [cel("Cómo se ficha", { bold: true }), cel("Web, móvil, QR; WhatsApp en planes superiores"), cel("Entre otros, WhatsApp y Telegram"), cel("Telegram, con un toque", mia)],
  [cel("Precio", { bold: true }), cel("71,25 €/mes (básico, mínimo 15 empleados)"), cel("Desde 19,90 €/mes el primer año"), cel("Proyecto académico, sin coste", mia)],
  [cel("Alcance", { bold: true }), cel("Más completo"), cel("Producto comercial"), cel("Más pequeño, solo registro de jornada", mia)],
], { x: 0.6, y: 1.6, w: 12.1, colW: [2.2, 3.5, 3.1, 3.3], rowH: [0.5, 0.8, 0.8, 0.8], border: { type: "solid", pt: 1, color: LINEA },
  valign: "middle", margin: [0.06, 0.12, 0.06, 0.12], objectName: "Comparativa" });
burbuja(s, "El fichaje original se guarda siempre, junto con cada corrección y su motivo", 0.6, 5.15, 5.85, 1.35, { size: 22, bold: true });
burbuja(s, "Se pueden añadir otros canales sin cambiar las reglas", 6.85, 5.15, 5.85, 1.35, { size: 22, bold: true });


s = nueva("CLARA", "Reserva", "Modelo de datos",
`Solo si te pregunta. Este es el modelo de datos. Todo cuelga de la empresa: sus empleados y sus administradores. Así es como se aísla cada empresa: cada consulta del panel lleva la empresa del administrador que ha iniciado sesión.

El empleado se vincula a una cuenta de Telegram con un código de un solo uso. Una vinculación no se borra: al desvincular se marca la fecha, y así se sabe qué cuenta fichó en cada momento.

El fichaje solo guarda si es entrada o salida, la hora en UTC y de quién es. El fichaje no guarda la empresa: se saca a través del empleado. Las correcciones van en su propia tabla, apuntando al fichaje, con quién la hizo, la hora de antes y la de después y el motivo. Eso está en la diapositiva 12.

Además hay dos tablas técnicas que no salen en el diagrama: mensaje_procesado, para no fichar dos veces el mismo mensaje, e intento_vinculacion_fallido, para limitar los intentos con códigos falsos.

Las tablas las crea Flyway con migraciones SQL versionadas.`);
s.addImage({ path: imgMemoria("modelo_datos.png"), x: 2.95, y: 1.3, w: 7.43, h: 5.57, altText: "Diagrama entidad-relación", objectName: "Modelo de datos" });



// ---------- Código: aislamiento ----------

s = nueva("CLARA", "Reserva", "Cada administrador, solo su empresa",
`Solo si te pregunta cómo se hace el aislamiento en el código.

1. El administrador sale de la sesión, con @AuthenticationPrincipal. La empresa nunca viene del navegador.
2. La consulta lleva siempre la empresa. Spring Data genera el SQL a partir del nombre del método: where id = ? and empresa_id = ?. Si el empleado es de otra empresa, el Optional viene vacío y se lanza NoEncontrado, que es un 404.
3. La prueba compara la respuesta de un empleado de otra empresa con la de uno que no existe: tienen que ser iguales. Así nadie puede averiguar qué identificadores existen.

Pregunta típica: ¿por qué 404 y no 403? Un 403 confirmaría que ese empleado existe.`);
codigo(s, "infraestructura/web/EmpleadosControlador.java", [
  '@GetMapping("/{id}")',
  "public String ficha(",
  ["    @AuthenticationPrincipal AdministradorDetalles admin,", 1],
  "    @PathVariable long id, Model model) {",
  '  model.addAttribute("ficha", buscar(admin, id));',
  '  return "empleados/ficha";',
  "}",
], 0.6, 1.35, 8.1);
codigo(s, "aplicacion/EmpleadosServicio.java", [
  ["return empleados.findByIdAndEmpresaId(empleadoId, empresaId)", 2],
  "    .map(this::ficha);",
], 0.6, 4.05, 8.1);
codigo(s, "AislamientoIT.java", [
  "// GET /empleados/{de otra empresa} y /empleados/999999",
  ["assertThat(deOtra).isEqualTo(inexistente);", 3],
], 0.6, 5.5, 8.1);
porques(s, [["La empresa, de la sesión", "Nunca del navegador"], ["La empresa, en la consulta", "De otra empresa es como si no existiera"], ["404, no 403", "Un 403 confirmaría que existe"]], 9.05, 1.8, 3.75, 1.55);

s = nueva("CLARA", "Reserva", "Aislamiento entre empresas",
"Solo por si te pregunta. Jorge, de Panadería Atlántica, intenta abrir un empleado de Talleres Norte cambiando el número en la dirección. También lo comprueba AislamientoIT.");
foto(s, img("aislamiento_404.png"), "Página No encontrado", 0.6, 1.6, 12.1, 2.593);
texto(s, "Jorge administra Panadería Atlántica y pide un empleado de Talleres Norte: la respuesta es la misma que si no existiera.", { x: 0.6, y: 4.6, w: 12.1, h: 1.0, fontSize: 24, bold: true });

// ---------- Reserva: seguridad y RGPD ----------

s = nueva("CLARA", "Reserva", "Seguridad y protección de datos",
`Solo por si te pregunta (apartado 4.7 de la memoria).

Panel: las contraseñas se guardan con un hash, la cuenta se bloquea 15 minutos tras 5 intentos fallidos, la sesión se cierra a los 30 minutos sin actividad y los formularios llevan protección CSRF, que Spring Security trae activa.

Bot: el empleado se identifica por el número de su cuenta de Telegram, no por el alias, que se puede cambiar. El código de vinculación es de un solo uso, caduca a las 24 horas, tiene límite de intentos y solo se guarda su hash. Con long polling nadie puede mandarme mensajes haciéndose pasar por Telegram.

Código: las plantillas escapan el texto, las consultas van con parámetros, la empresa sale de la sesión, el token no sale en los logs y MySQL tiene un usuario con los permisos justos. En el CSV, un valor que empieza por =, +, - o @ lleva un apóstrofo delante para que la hoja de cálculo no lo ejecute como fórmula.

RGPD: minimización. Guardo el nombre, el identificador de Telegram, el nombre visible de la cuenta y la hora de cada fichaje. Ni DNI, ni teléfono, ni ubicación. La responsable es la empresa, porque es quien tiene la obligación de llevar el registro, y el bot lo explica al vincularse. No se borra nada porque la ley obliga a conservarlo cuatro años: un empleado que se va se da de baja.`);
[["Panel web", ["Contraseñas con hash", "Bloqueo de 15 min tras 5 intentos", "Sesión de 30 min y CSRF"]],
 ["Bot de Telegram", ["Se identifica por el número de cuenta", "Código de un solo uso, 24 h, solo su hash", "Long polling: nadie se hace pasar por Telegram"]],
 ["Código", ["Consultas con parámetros", "Empresa de la sesión, token fuera de los logs", "CSV sin fórmulas ejecutables"]]].forEach(([a, lista], i) => {
  const y = 1.5 + i * 1.75;
  caja(s, 0.6, y, 6.6, 1.55, CLARO);
  texto(s, a, { x: 0.85, y: y + 0.12, w: 6.1, h: 0.4, fontSize: 20, bold: true, color: AZUL });
  texto(s, lista.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < lista.length - 1 } })),
    { x: 0.85, y: y + 0.55, w: 6.1, h: 0.95, fontSize: 16, paraSpaceAfter: 2 });
});
texto(s, "Datos personales (RGPD)", { x: 7.6, y: 1.5, w: 5.1, h: 0.45, fontSize: 22, bold: true });
[["✓", VERDE, "Nombre, número de cuenta de Telegram y su nombre visible"], ["✓", VERDE, "Si es entrada o salida, y la hora"], ["✕", AMBAR, "Ni DNI, ni teléfono, ni ubicación"]].forEach(([m, c, t], i) => {
  const y = 2.15 + i * 0.7;
  circulo(s, m, 7.6, y, 0.42, c, BLANCO, 16);
  texto(s, t, { x: 8.2, y: y - 0.08, w: 4.5, h: 0.6, fontSize: 17, valign: "middle" });
});
burbuja(s, "Para registrar tu jornada, FichajeApp guarda tu nombre, el identificador de esta cuenta de Telegram y su nombre visible, y la hora de cada fichaje. No guarda tu teléfono ni tu ubicación. Tu empresa es la responsable de estos datos.",
  7.6, 4.4, 5.1, 2.3, { fill: GRIS, size: 15 });

// ---------- Reserva: errores encontrados ----------

s = nueva("CLARA", "Reserva", "Errores encontrados y cómo los resolví",
`Solo por si te pregunta qué problemas he tenido (apartado 5.5 de la memoria). Cada uno, en una o dos frases:

1. PDF de la memoria (25/11): el PDF salía con el código en una letra que no era de ancho fijo y el número de página resaltado en amarillo. El Word estaba bien: el fallo era de LibreOffice 26.8, que era una versión de prueba. Lo arreglé generando el PDF con una versión estable, la 24.2.

2. Java en mi PC (26/11): en Fedora no tenía Java 21, y el Java 25 que venía no traía el compilador, así que Maven fallaba con «release version 21 not supported». Instalé el JDK completo de Java 25, que compila para Java 21, así que el código sigue siendo Java 21.

3. Puerto de MySQL (26/11): en mi PC ya tengo MariaDB en el puerto 3306 para otros proyectos, y no puede estar instalado a la vez que MySQL. Puse MySQL 8.4 en un contenedor de podman en el puerto 3307 y le paso esa dirección a las pruebas con una variable de entorno.

4. El doble punto (26/11): al vincularse, el bot decía «Talleres Norte S.L..», con dos puntos, porque el nombre de la empresa ya acaba en punto y la frase añadía otro. Lo encontré probando con una cuenta real. Ahora no se añade el punto si el nombre ya lo lleva, y hay una prueba para ello.

5. CSV en Excel en la web (01/12): todo salía en la columna A, porque Excel en la web siempre separa por comas y mi CSV usa punto y coma, que es lo que pide la especificación para Excel y LibreOffice en español. No lo cambié: LibreOffice lo abre bien, y en Excel en la web se arregla con «Dividir texto en columnas». Lo dejo como limitación.

6. Totales del CSV (01/12): al sumar la duración de los tramos en la hoja de cálculo salía un minuto menos que el total del panel, porque cada tramo se cortaba a minutos y el panel suma los segundos. Ahora el CSV da la duración en horas, minutos y segundos, y la suma cuadra.

Lo que me enseñaron: los dos del CSV no los vieron las pruebas automáticas; solo salieron al abrir el archivo en una hoja de cálculo.`);
const filas = [
  ["25/11", "El PDF de la memoria salía con otra fuente en el código", "Usar una versión estable de LibreOffice"],
  ["26/11", "El Java 25 del PC no traía el compilador", "Instalar el JDK completo; compila para Java 21"],
  ["26/11", "MariaDB ya ocupaba el puerto 3306", "MySQL 8.4 en un contenedor de podman, en el 3307"],
  ["26/11", "El bot decía «Talleres Norte S.L..»", "No añadir el punto si ya lo lleva, con su prueba"],
  ["01/12", "En Excel en la web el CSV salía en una columna", "Se deja: LibreOffice lo abre bien. Es una limitación"],
  ["01/12", "Los totales del CSV daban un minuto menos", "Duración en h:mm:ss: ahora cuadra con el panel"],
];
s.addTable([
  [cab("Fecha"), cab("Qué pasó"), cab("Cómo lo resolví")],
  ...filas.map(([a, b, c]) => [cel(a, { bold: true, fontSize: 16 }), cel(b, { fontSize: 16 }), cel(c, { fontSize: 16 })]),
], { x: 0.6, y: 1.5, w: 12.1, colW: [1.2, 5.3, 5.6], rowH: [0.5, 0.68, 0.68, 0.68, 0.68, 0.68, 0.68], border: { type: "solid", pt: 1, color: LINEA },
  valign: "middle", margin: [0.06, 0.12, 0.06, 0.12], objectName: "Errores" });

// ---------- Reserva: decisiones del plan técnico ----------

s = nueva("CLARA", "Reserva", "Decisiones (1/4): Telegram y el bot",
"Solo si te pregunta por las decisiones del plan técnico. Están en specs/001-fichaje-mvp/plan.md y en docs/presentacion/decisiones.md. Forman parte de las 22 del plan aprobado el 24/11.");
s.addTable([
  [cab(""), cab("Qué decidí"), cab("Por qué")],
  [cel("D-01", { bold: true, fontSize: 15 }), cel("Llamo a la API de Telegram directamente, sin librería", { fontSize: 15 }), cel("Así confirmo cada mensaje solo después de guardarlo", { fontSize: 15, color: GRIS })],
  [cel("D-02", { bold: true, fontSize: 15 }), cel("Botones fijos bajo el teclado, no dentro del mensaje", { fontSize: 15 }), cel("Pulsarlos envía un mensaje normal, que trae su hora de envío", { fontSize: 15, color: GRIS })],
  [cel("D-03", { bold: true, fontSize: 15 }), cel("El bot solo arranca si está activado en la configuración", { fontSize: 15 }), cel("En las pruebas y en la nube no hace falta el token", { fontSize: 15, color: GRIS })],
  [cel("D-14", { bold: true, fontSize: 15 }), cel("Los mensajes del bot van en texto plano", { fontSize: 15 }), cel("Un nombre o un motivo con símbolos no rompe el mensaje", { fontSize: 15, color: GRIS })],
  [cel("D-15", { bold: true, fontSize: 15 }), cel("Cuatro botones fijos: Entrada, Salida, Hoy y Semana", { fontSize: 15 }), cel("Fichar y consultar es un toque", { fontSize: 15, color: GRIS })],
  [cel("D-16", { bold: true, fontSize: 15 }), cel("Todo mensaje atendido se apunta en mensaje_procesado", { fontSize: 15 }), cel("Un mensaje repetido no da otro fichaje ni otra respuesta", { fontSize: 15, color: GRIS })],
  [cel("D-17", { bold: true, fontSize: 15 }), cel("Horas en formato 24 h en la zona de la empresa (08:02, 7 h 45 min)", { fontSize: 15 }), cel("Se entiende a la primera y no depende del móvil", { fontSize: 15, color: GRIS })],
], { x: 0.6, y: 1.45, w: 12.1, colW: [0.9, 5.4, 5.8], rowH: [0.45, 0.66, 0.66, 0.66, 0.66, 0.66, 0.66, 0.66], border: { type: "solid", pt: 1, color: LINEA },
  valign: "middle", margin: [0.04, 0.1, 0.04, 0.1], objectName: "Decisiones 1" });

s = nueva("CLARA", "Reserva", "Decisiones (2/4): datos, tiempo y seguridad",
"Solo si te pregunta por las decisiones del plan técnico. Están en specs/001-fichaje-mvp/plan.md y en docs/presentacion/decisiones.md. Forman parte de las 22 del plan aprobado el 24/11.");
s.addTable([
  [cab(""), cab("Qué decidí"), cab("Por qué")],
  [cel("D-04", { bold: true, fontSize: 15 }), cel("Los instantes se guardan en UTC (DATETIME(6))", { fontSize: 15 }), cel("No dependen de la zona y no caducan en 2038 como TIMESTAMP", { fontSize: 15, color: GRIS })],
  [cel("D-05", { bold: true, fontSize: 15 }), cel("La hora actual sale de un reloj (Clock) que se puede fijar", { fontSize: 15 }), cel("Las pruebas de medianoche o de 16 h no tienen que esperar", { fontSize: 15, color: GRIS })],
  [cel("D-06", { bold: true, fontSize: 15 }), cel("La hora vigente se calcula al leer; el fichaje nunca se actualiza", { fontSize: 15 }), cel("El registro no se reescribe", { fontSize: 15, color: GRIS })],
  [cel("D-07", { bold: true, fontSize: 15 }), cel("Dos usuarios de MySQL: uno para Flyway y otro, mínimo, para la app", { fontSize: 15 }), cel("La app no puede borrar ni modificar fichajes", { fontSize: 15, color: GRIS })],
  [cel("D-08", { bold: true, fontSize: 15 }), cel("La vinculación es genérica: canal + identificador", { fontSize: 15 }), cel("Añadir Slack o Teams no cambia las tablas", { fontSize: 15, color: GRIS })],
  [cel("D-09", { bold: true, fontSize: 15 }), cel("El código de vinculación se guarda con su hash (SHA-256)", { fontSize: 15 }), cel("Quien lea la base de datos no puede vincularse", { fontSize: 15, color: GRIS })],
  [cel("D-10", { bold: true, fontSize: 15 }), cel("El token y las contraseñas van en .env, fuera del repositorio", { fontSize: 15 }), cel("Nunca se suben secretos a GitHub", { fontSize: 15, color: GRIS })],
  [cel("D-22", { bold: true, fontSize: 15 }), cel("Las entidades se relacionan por id, sin @ManyToOne", { fontSize: 15 }), cel("El filtro por empresa queda a la vista en cada consulta", { fontSize: 15, color: GRIS })],
], { x: 0.6, y: 1.45, w: 12.1, colW: [0.9, 5.4, 5.8], rowH: [0.45, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 0.6], border: { type: "solid", pt: 1, color: LINEA },
  valign: "middle", margin: [0.04, 0.1, 0.04, 0.1], objectName: "Decisiones 2" });

s = nueva("CLARA", "Reserva", "Decisiones (3/4): panel, arquitectura y pruebas",
"Solo si te pregunta por las decisiones del plan técnico. Están en specs/001-fichaje-mvp/plan.md y en docs/presentacion/decisiones.md. Forman parte de las 22 del plan aprobado el 24/11.");
s.addTable([
  [cab(""), cab("Qué decidí"), cab("Por qué")],
  [cel("D-11", { bold: true, fontSize: 15 }), cel("Datos de demostración en un perfil aparte (demo)", { fontSize: 15 }), cel("El esquema no arrastra datos ficticios", { fontSize: 15, color: GRIS })],
  [cel("D-12", { bold: true, fontSize: 15 }), cel("Pruebas de integración con un MySQL real", { fontSize: 15 }), cel("Lo pide la constitución; sin Docker ni Testcontainers", { fontSize: 15, color: GRIS })],
  [cel("D-13", { bold: true, fontSize: 15 }), cel("Capas con el núcleo puro, sin duplicar entidades", { fontSize: 15 }), cel("Lo que puede cambiar es el canal, no la base de datos", { fontSize: 15, color: GRIS })],
  [cel("D-18", { bold: true, fontSize: 15 }), cel("Panel sin JavaScript: Thymeleaf y CSS", { fontSize: 15 }), cel("Más simple, y se prueba con MockMvc", { fontSize: 15, color: GRIS })],
  [cel("D-19", { bold: true, fontSize: 15 }), cel("Todo cambio es un POST con token CSRF y redirección", { fontSize: 15 }), cel("Al recargar la página no se repite la acción", { fontSize: 15, color: GRIS })],
  [cel("D-20", { bold: true, fontSize: 15 }), cel("El código de vinculación se enseña una sola vez", { fontSize: 15 }), cel("No se guarda en claro, así que no se puede volver a mostrar", { fontSize: 15, color: GRIS })],
  [cel("D-21", { bold: true, fontSize: 15 }), cel("Un id de otra empresa da 404, como si no existiera", { fontSize: 15 }), cel("Un 403 confirmaría que existe", { fontSize: 15, color: GRIS })],
], { x: 0.6, y: 1.45, w: 12.1, colW: [0.9, 5.4, 5.8], rowH: [0.45, 0.66, 0.66, 0.66, 0.66, 0.66, 0.66, 0.66], border: { type: "solid", pt: 1, color: LINEA },
  valign: "middle", margin: [0.04, 0.1, 0.04, 0.1], objectName: "Decisiones 3" });

s = nueva("CLARA", "Reserva", "Decisiones (4/4): las que salieron al programar",
"Solo si te pregunta por las decisiones del plan técnico. Están en specs/001-fichaje-mvp/plan.md y en docs/presentacion/decisiones.md. Estas cuatro no estaban en el plan aprobado el 24/11: salieron al programar.");
s.addTable([
  [cab(""), cab("Qué decidí"), cab("Por qué")],
  [cel("D-23", { bold: true, fontSize: 15 }), cel("Al fichar, las reglas miran el último medio año", { fontSize: 15 }), cel("No hace falta cargar todos los fichajes; lo antiguo se ve en el panel", { fontSize: 15, color: GRIS })],
  [cel("D-24", { bold: true, fontSize: 15 }), cel("El aviso de tramos pendientes del panel usa todos los fichajes", { fontSize: 15 }), cel("La hora vigente se calcula, así que no basta una consulta SQL", { fontSize: 15, color: GRIS })],
  [cel("D-25", { bold: true, fontSize: 15 }), cel("Se rechaza una corrección que añade un problema, no la que deja uno que ya había", { fontSize: 15 }), cel("Si no, no se podría corregir el primero de varios tramos pendientes", { fontSize: 15, color: GRIS })],
  [cel("D-26", { bold: true, fontSize: 15 }), cel("El aviso de tramo pendiente solo sale para entradas de las últimas 48 h", { fontSize: 15 }), cel("Tras tener el bot parado, no le llueven avisos antiguos al empleado", { fontSize: 15, color: GRIS })],
], { x: 0.6, y: 1.45, w: 12.1, colW: [0.9, 5.4, 5.8], rowH: [0.45, 0.66, 0.66, 0.66, 0.66], border: { type: "solid", pt: 1, color: LINEA },
  valign: "middle", margin: [0.04, 0.1, 0.04, 0.1], objectName: "Decisiones 4" });

// ---------- Guardar y poner los colores del tema ----------

async function ponerColores() {
  const zip = await JSZip.loadAsync(fs.readFileSync(SALIDA));
  const ruta = "ppt/theme/theme1.xml";
  const colores = Object.entries(TEMA.colores).map(([k, v]) => `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`).join("");
  const xml = (await zip.file(ruta).async("string"))
    .replace(/<a:clrScheme\b[\s\S]*?<\/a:clrScheme>/, `<a:clrScheme name="${TEMA.nombre}">${colores}</a:clrScheme>`)
    .replace(/(<a:(?:theme|fontScheme)\b[^>]*?\bname=")[^"]*"/g, `$1${TEMA.nombre}"`);
  zip.file(ruta, xml);
  for (const f of Object.keys(zip.files).filter((f) => /charts\/chart\d+\.xml$/.test(f))) {
    zip.file(f, (await zip.file(f).async("string")).replace(/<c:crossesAt val="autoZero"\/>/g, '<c:crosses val="autoZero"/>'));
  }
  // Sin entradas de carpeta: algunos servicios en la nube no abren el archivo si las lleva
  Object.keys(zip.files).filter((f) => zip.files[f].dir).forEach((f) => { delete zip.files[f]; });
  fs.writeFileSync(SALIDA, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}

pres.writeFile({ fileName: SALIDA }).then(ponerColores).then(() => console.log("Generado " + SALIDA));
