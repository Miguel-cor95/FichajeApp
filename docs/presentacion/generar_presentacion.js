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
`[0:20] Buenos días. Soy Miguel Cortés y voy a presentar FichajeApp, mi proyecto de fin de ciclo. Es una aplicación para registrar la jornada laboral: los empleados fichan desde Telegram y la empresa lo gestiona desde un panel web.

(Antes de empezar: pantalla completa compartida, notificaciones silenciadas, MySQL y la aplicación arrancados, sesión del panel iniciada, Telegram abierto solo en el chat del bot.)`);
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

// ---------- 2. Problema ----------

s = nueva("CLARA", "Introducción", "Un «buenos días, empiezo» no es un registro",
`[0:45] La idea me surgió pensando en el teletrabajo. Cuando trabajas desde casa, empiezas el día con un mensaje al equipo. Ese mensaje marca de hecho el inicio de la jornada, pero no queda en ningún registro.

Y el registro es obligatorio: desde mayo de 2019, el artículo 34.9 del Estatuto de los Trabajadores pide tres cosas: la hora de inicio y de fin, conservarlo cuatro años y tenerlo a disposición de los trabajadores, de sus representantes y de la Inspección. La ley de trabajo a distancia lo aplica también al teletrabajo.

Muchas pequeñas empresas lo llevan en papel o en una hoja de cálculo: se olvida y se puede cambiar sin dejar rastro. Mi idea fue aprovechar ese mensaje de buenos días: que fichar sea tan fácil como escribir en el chat, y que lo que quede guardado no se pueda reescribir.

Dato: InfoJobs, VI Radiografía del Teletrabajo, 2026: 19 % híbrido y 6 % en remoto total.`);
caja(s, 0.6, 1.65, 5.6, 4.95, NOCHE);
burbuja(s, "Buenos días, empiezo", 1.9, 2.05, 3.9, 0.8, { size: 20, hora: "08:02" });
texto(s, "1 de cada 4", { x: 1.0, y: 3.3, w: 4.9, h: 1.0, fontSize: 60, bold: true, color: BLANCO, valign: "middle" });
texto(s, "ocupados en España teletrabaja, la mayoría de forma híbrida", { x: 1.0, y: 4.4, w: 4.8, h: 0.9, fontSize: 20, color: LINEA });
texto(s, "InfoJobs, 2026", { x: 1.0, y: 5.95, w: 4.8, h: 0.3, fontSize: 14, color: LINEA });
texto(s, "Lo que pide el artículo 34.9", { x: 6.9, y: 1.65, w: 5.8, h: 0.5, fontSize: 24, bold: true });
[
  ["1", "Registrar cada día", "La hora concreta de inicio y de fin de la jornada"],
  ["2", "Conservar cuatro años", "Todos los registros de la jornada"],
  ["3", "Tenerlo disponible", "Para el trabajador, sus representantes y la Inspección"],
].forEach(([num, a, b], i) => {
  const y = 2.5 + i * 1.42;
  circulo(s, num, 6.9, y, 0.75, AZUL, BLANCO, 24);
  texto(s, a, { x: 7.95, y: y - 0.05, w: 4.75, h: 0.42, fontSize: 22, bold: true });
  texto(s, b, { x: 7.95, y: y + 0.4, w: 4.75, h: 0.75, fontSize: 18, color: GRIS });
});

// ---------- Comparativa ----------

s = nueva("CLARA", "Introducción", "Otras aplicaciones de fichaje",
`[0:45] Antes de empezar miré lo que ya existe. Ya hay aplicaciones de fichaje. Sesame HR es mucho más completa, pero pide contratar un mínimo de 15 empleados. Control Laboral también deja fichar por WhatsApp y por Telegram, así que la idea del chat no es nueva y no la presento como tal.

Mi proyecto no compite con ellas en funciones. Es más pequeño y se centra en dos cosas: guardar siempre el fichaje original junto con cada corrección y su motivo, y poder añadir otros canales sin cambiar las reglas.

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


// ---------- 3. Qué es ----------

s = nueva("CLARA", "Introducción", "Fichar con un mensaje, gestionar desde la web",
`[0:30] FichajeApp tiene dos partes. El empleado solo usa el bot de Telegram: vincula su cuenta con un código que le da la empresa y ficha con un botón. También ve sus horas, porque no tiene acceso al panel. El administrador usa el panel web: empleados, fichajes, correcciones y exportación a CSV.

Es multiempresa: varias empresas usan la misma instalación y cada administrador solo ve la suya.

¿Por qué Telegram? Porque su API es gratuita y puedo hacer la demostración desde mi PC sin publicar nada en Internet.`);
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

// ---------- 5. Método ----------

s = nueva("CLARA", "Cómo está hecho", "Primero especificar, después programar",
`[0:45] He seguido Spec-Driven Development: primero la especificación, con lo que tiene que hacer la aplicación y por qué; después el plan técnico; luego la lista de tareas, y solo entonces el código. Al principio pensaba que me iba a retrasar y fue al revés: cuando me puse a programar ya tenía resueltas las dudas importantes y cada tarea tenía su prueba.

Las seis fases se solapan: las pruebas empiezan mientras programo y la documentación va en paralelo. Me puse dos puntos de control: el 26/11, los fichajes tenían que guardarse con sus pruebas o recortaba alcance, y el 01/12 congelé el código. El 29/11 no pude trabajar y lo recuperé el 30/11.`);
[["Constitución", "principios que no cambian"], ["Especificación", "9 historias · 33 requisitos · 17 reglas"], ["Plan técnico", "decisiones razonadas"], ["39 tareas", "cada una con su prueba"]].forEach(([a, b], i) => {
  const x = 0.6 + i * 3.1;
  caja(s, x, 1.55, 2.75, 1.45, i === 1 ? AZUL : CLARO);
  texto(s, a, { x: x + 0.2, y: 1.65, w: 2.4, h: 0.45, fontSize: 22, bold: true, color: i === 1 ? BLANCO : NAVY });
  texto(s, b, { x: x + 0.2, y: 2.12, w: 2.4, h: 0.8, fontSize: 16, color: i === 1 ? BLANCO : GRIS });
  if (i < 3) linea(s, x + 2.79, 2.28, x + 3.07, 2.28);
});
const x0 = 3.2, dia = 0.73; // del 21/11 al 03/12 son 13 días
const etiquetas = ["21/11", "22", "23", "24", "25", "26", "27", "28", "29", "30", "01/12", "02", "03"];
etiquetas.forEach((d, i) => texto(s, d, { x: x0 + i * dia, y: 3.4, w: dia, h: 0.3, fontSize: 14, color: GRIS, align: "center" }));
[["Análisis", 0, 0], ["Diseño", 1, 4], ["Implementación", 3, 10], ["Pruebas", 5, 11], ["Documentación", 0, 12], ["Evaluación", 11, 12]].forEach(([f, a, b], i) => {
  const y = 3.78 + i * 0.44;
  texto(s, f, { x: 0.6, y, w: 2.5, h: 0.36, fontSize: 16, bold: true, valign: "middle" });
  s.addShape(S.roundRect, { x: x0 + a * dia + 0.04, y: y + 0.03, w: (b - a + 1) * dia - 0.08, h: 0.3, rectRadius: 0.08,
    fill: { color: [GRIS, AZUL, NAVY, VERDE, CIELO, GRIS][i] }, line: { color: BLANCO, width: 0 }, objectName: `Fase ${f}` });
});
[[5, "26/11 punto de control"], [10, "01/12 código congelado"]].forEach(([d, t]) => {
  const x = x0 + (d + 1) * dia;
  linea(s, x, 3.72, x, 6.5, { color: AMBAR, flecha: false, dash: "dash" });
  texto(s, t, { x: x - 2.7, y: 6.53, w: 2.75, h: 0.3, fontSize: 14, bold: true, color: NAVY, align: "right" });
});

// ---------- IA ----------

s = nueva("CLARA", "Cómo está hecho", "He usado IA, y sé explicar lo que entrego",
`[0:45] BORRADOR: Miguel, confirma que cada punto es cierto y cámbialo si no lo es. Cuéntalo con tus palabras.

He usado Claude Code durante todo el proyecto: para debatir la arquitectura y las alternativas, y para escribir gran parte del código, de las pruebas y de la documentación a partir de la especificación. Se ve en el historial de GitHub, donde sus commits salen con su nombre.

Lo que hice yo: la idea, los requisitos y las decisiones; revisar y aprobar la especificación, el plan y las tareas antes de programar; y probar la aplicación con cuentas reales. Así encontré el doble punto del saludo y que Excel en la web no separaba las columnas del CSV. Que los totales del CSV no cuadraban con el panel salió después, al comparar los dos con ayuda de Claude Code.

Ahora voy a enseñar seis partes del código y por qué están hechas así.`);
caja(s, 0.6, 1.6, 5.85, 3.75, CLARO);
texto(s, "Con ayuda de la IA (Claude Code)", { x: 0.9, y: 1.78, w: 5.3, h: 0.5, fontSize: 22, bold: true, color: AZUL });
["Debatir la arquitectura y las alternativas", "Gran parte del código y de las pruebas", "Gran parte de la documentación"].forEach((t, i) => {
  circulo(s, String(i + 1), 0.9, 2.6 + i * 0.88, 0.5, AZUL);
  texto(s, t, { x: 1.6, y: 2.5 + i * 0.88, w: 4.6, h: 0.7, fontSize: 20, valign: "middle" });
});
caja(s, 6.85, 1.6, 5.85, 3.75, CLARO);
texto(s, "Lo que he hecho yo", { x: 7.15, y: 1.78, w: 5.3, h: 0.5, fontSize: 22, bold: true, color: VERDE });
["La idea, los requisitos y las decisiones", "Aprobar especificación, plan y tareas", "Probar con cuentas reales y hallar fallos"].forEach((t, i) => {
  circulo(s, String(i + 1), 7.15, 2.6 + i * 0.88, 0.5, VERDE);
  texto(s, t, { x: 7.85, y: 2.5 + i * 0.88, w: 4.6, h: 0.7, fontSize: 20, valign: "middle" });
});
burbuja(s, "Mi criterio: no entregar nada que no sepa explicar", 0.6, 5.75, 12.1, 0.95, { size: 24, bold: true });

// ---------- 6. Arquitectura ----------

s = nueva("CLARA", "Cómo está hecho", "Las reglas no saben que existe Telegram",
`[1:00] Es una sola aplicación Spring Boot, con el bot y el panel dentro, organizada en tres capas. El dominio son las reglas, en Java sin dependencias, así que se prueban sin base de datos. La aplicación son los casos de uso: fichar, consultar, vincular, corregir, exportar. La infraestructura es lo que habla con el exterior: Telegram, la web y MySQL.

Los casos de uso no saben que existe Telegram: cuando hay que avisar al empleado usan una interfaz mía, CanalMensajeria. Para añadir Slack escribiría otra implementación, sin tocar las reglas.

No es una hexagonal completa: lo que puede cambiar es el canal, no la base de datos.

No uso una librería para Telegram: la más conocida confirma el mensaje antes de que mi aplicación lo guarde, y si fallara justo entonces se perdería el fichaje. Aquí se confirma después de guardar.`);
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

s = nueva("CLARA", "Cómo está hecho", "Modelo de datos",
`[1:00] Este es el modelo de datos. Todo cuelga de la empresa: sus empleados y sus administradores. Así es como se aísla cada empresa: cada consulta del panel lleva la empresa del administrador que ha iniciado sesión.

El empleado se vincula a una cuenta de Telegram con un código de un solo uso. Una vinculación no se borra: al desvincular se marca la fecha, y así se sabe qué cuenta fichó en cada momento.

El fichaje solo guarda si es entrada o salida, la hora en UTC y de quién es. El fichaje no guarda la empresa: se saca a través del empleado. Las correcciones van en su propia tabla, apuntando al fichaje, con quién la hizo, la hora de antes y la de después y el motivo. Eso lo enseño con el código más adelante.

Además hay dos tablas técnicas que no salen en el diagrama: mensaje_procesado, para no fichar dos veces el mismo mensaje, e intento_vinculacion_fallido, para limitar los intentos con códigos falsos.

Las tablas las crea Flyway con migraciones SQL versionadas.`);
s.addImage({ path: imgMemoria("modelo_datos.png"), x: 2.95, y: 1.3, w: 7.43, h: 5.57, altText: "Diagrama entidad-relación", objectName: "Modelo de datos" });


// ---------- Código: reglas ----------

s = nueva("CLARA", "El código", "Las reglas: ¿se acepta esta entrada?",
`[1:15] Este método decide qué pasa con cada fichaje. Es Java sin nada más: ni Spring ni base de datos. Recibe los fichajes anteriores y la hora del mensaje.

1. Reconstruye los tramos a la hora del mensaje, no a la hora actual. Si la aplicación estuvo parada y el mensaje llega tarde, se juzga como si hubiera llegado a tiempo (RN-07).
2. Si hay un tramo en curso, es una doble entrada y se rechaza (RN-01).
3. Si el tramo abierto lleva más de 16 horas, se acepta con aviso, para no bloquear al empleado (RN-04).
4. No devuelve un booleano: devuelve un motivo y la hora que afecta. Así el bot sabe qué contestar.

Pregunta típica: ¿por qué un enum y no excepciones? Rechazar una doble entrada es un caso normal, no un error.`);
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
`[1:00] Lo que más me costó son las horas. El mismo turno, de 22:00 a 06:00, dura 8 horas una noche normal, 7 la del cambio de hora de marzo y 9 la de octubre.

1. El día del tramo es el de la entrada, en la zona de la empresa: por eso el turno de noche cuenta entero en un día.
2. La duración es la resta entre dos Instant, que son UTC. Como no se restan horas locales, el cambio de hora sale solo.
3. El umbral son 16 horas, con mayor estricto: a las 16 exactas todavía se puede fichar la salida. Pasado ese tiempo queda pendiente y suma cero; la hora la pone el administrador.

Pregunta típica: ¿por qué Instant y no LocalDateTime? LocalDateTime no tiene zona y daría siempre 8 horas.`);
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
`[1:15] Este es el servicio que atiende cada fichaje.

1. @Transactional: el fichaje y la marca de mensaje atendido se guardan juntos o no se guarda nada. BotTelegram ya abre una transacción y esta se une a ella (propagación REQUIRED, la de por defecto).
2. Telegram puede entregar dos veces el mismo mensaje. Si ya está anotado, no se hace nada (RN-03).
3. Se anota con persist y no con save. Con una clave que ya existe, save haría un merge y no fallaría; persist sí falla, y la clave primaria es la última barrera.
4. Bloquea la fila del empleado con SELECT ... FOR UPDATE, para que un fichaje del bot y una corrección del panel no se crucen.

Pregunta típica: ¿por qué bloquear al empleado y no el fichaje? Porque el fichaje todavía no existe: no hay fila que bloquear.`);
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
`[1:15] Un hilo pide los mensajes a Telegram con long polling y los atiende de uno en uno. La clave es el offset: pedir con un offset le dice a Telegram que puede olvidar los anteriores.

1. Primero se procesa y se guarda, en una transacción.
2. Si el fallo es pasajero, por ejemplo MySQL parado, no se avanza: espera cada vez más, de 1 a 30 segundos, y vuelve a pedir el mismo mensaje.
3. Solo si se ha guardado avanza el offset. La confirmación real llega en el siguiente getUpdates.
4. La respuesta se envía después, con tres intentos. Si falla, el fichaje ya está guardado.

Si el fallo es del propio código, reintentar no sirve: se responde que no se ha podido registrar y se pasa al siguiente.

Pregunta típica: ¿y si se cae entre guardar y avanzar? Telegram lo vuelve a mandar y mensaje_procesado lo descarta. Se pierde la confirmación al empleado, no el fichaje: es una limitación que cuento en trabajos futuros.`);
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

// ---------- Código: aislamiento ----------

s = nueva("CLARA", "El código", "Cada administrador, solo su empresa",
`[1:00] El aislamiento se ve en el código.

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

// ---------- 7. Inmutabilidad ----------

s = nueva("CLARA", "El código", "Un fichaje no se puede reescribir",
`[1:00] Los fichajes no se modifican nunca. Una corrección es una fila nueva, con su autor, su motivo, la hora de antes y la de después.

1. No depende solo de mi código: el usuario de MySQL con el que trabaja la aplicación solo puede insertar en fichaje y en correccion, y no puede borrar en ninguna tabla. PermisosBaseDatosIT comprueba que MySQL rechaza cualquier intento. Además, la entidad lleva @Immutable.
2. La hora que vale se calcula al leer: se parte del instante original y se aplican las correcciones en orden. Si hay una anulación, el fichaje deja de contar.

Pregunta típica: ¿quién crea las tablas entonces? Otro usuario, fichajeapp_migra, que solo usa Flyway.`);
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

// ---------- 9. Demo ----------

s = nueva("OSCURA", "Demo", "Demo en directo",
`[3:30] Cambiar con Alt+Tab al panel y a Telegram en el PC. Ir despacio y contar lo que pasa en cada paso. Orden:
1. Panel (Marta): Empleados, ficha, generar código. Enseñar que el código solo se ve una vez y caduca a las 24 horas.
2. Telegram: abrir el enlace y pulsar Iniciar. Enseñar el mensaje de protección de datos.
3. Entrada. Enseñar la respuesta. Pulsar Entrada otra vez: se rechaza (doble entrada).
4. Hoy y Semana: el total sale provisional mientras el tramo está abierto.
5. Salida, con el tramo y el total del día.
6. Panel: Fichajes, filtrar por Carmen y hoy, ver el tramo. Exportar el CSV y abrirlo en LibreOffice: las tildes y las columnas salen bien.
7. Corregir la salida con un motivo: llega el aviso al empleado. En el panel, el historial del tramo enseña el original y la corrección. En el bot, /historial lo marca como corregido.
Si sobra tiempo: Registro del panel, donde queda anotado lo que ha hecho la administradora (código generado y corrección).
Y, también si sobra: en una ventana privada, entrar como Jorge (Panadería Atlántica) y abrir la dirección de la ficha de Carmen: «No encontrado».

Si algo falla: no más de 20 segundos intentándolo. Pulsar «Plan B» y seguir con las capturas del ensayo del 02/12 (diapositivas 19 a 21).

Antes: la cuenta de Telegram tiene que estar desvinculada para poder enseñar el paso 2.`);
const pasos = [["Vincular", "código de un solo uso"], ["Entrada", "un toque"], ["Hoy", "consulta sus horas"], ["Salida", "con el total"], ["Exportar", "CSV del periodo"], ["Corregir", "con motivo y aviso"]];
pasos.forEach(([a, b], i) => {
  const x = 0.6 + (i % 3) * 4.15, y = 1.8 + Math.floor(i / 3) * 2.05;
  const bot = i >= 1 && i <= 3;
  caja(s, x, y, 3.8, 1.7, bot ? AZUL : NAVY, { borde: AZUL });
  texto(s, `${i + 1}`, { x: x + 0.25, y: y + 0.2, w: 0.8, h: 1.3, fontSize: 48, bold: true, color: BLANCO, valign: "middle" });
  texto(s, a, { x: x + 1.1, y: y + 0.3, w: 2.6, h: 0.55, fontSize: 28, bold: true, color: BLANCO });
  texto(s, b, { x: x + 1.1, y: y + 0.9, w: 2.6, h: 0.5, fontSize: 18, color: BLANCO });
});
texto(s, "Azul claro: bot de Telegram. Azul oscuro: panel web.", { x: 0.6, y: 6.15, w: 7.5, h: 0.45, fontSize: 18, color: LINEA, valign: "middle" });
s.addText([{ text: "Plan B: capturas", options: { hyperlink: { slide: 19, tooltip: "Ir a las capturas del ensayo" }, color: BLANCO } }], { shape: S.roundRect, rectRadius: 0.15, x: 9.9, y: 6.1, w: 2.8, h: 0.6,
  fill: { color: GRIS }, color: BLANCO, fontSize: 18, align: "center", valign: "middle", margin: 0, objectName: "Plan B" });

// ---------- 10. Pruebas ----------

s = nueva("CLARA", "Resultados", "210 pruebas automáticas, todas en verde",
`[0:45] Tengo 210 pruebas automáticas, 82 unitarias y 128 de integración contra un MySQL real, y todas pasan. Cada regla de negocio tiene al menos una. Las que dependen de la hora no esperan: le paso a la aplicación un reloj fijo.

Además hay 26 casos de prueba y tres rondas a mano con Telegram de verdad. El aislamiento entre empresas está probado de las dos formas: si un administrador cambia el número en la dirección, sale un 404, igual que si no existiera.

Las pruebas a mano siguen haciendo falta: los dos problemas del CSV solo aparecieron al abrirlo en una hoja de cálculo.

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
`[0:45] He cumplido el objetivo general y los nueve específicos, también las funciones opcionales. De los seis criterios de éxito, dos los matizo: el de los 3 segundos no lo medí con cronómetro, aunque en el ensayo cada fichaje se guardó en el mismo segundo del mensaje; y el CSV se abre bien en LibreOffice, pero en Excel en la web hay que separar las columnas a mano.

Límites: el panel va en local y sin HTTPS; Telegram es un tercero y puede leer los chats con bots, por eso solo se envían horas y totales; y alguien podría fichar desde el móvil de un compañero.

Lo que me llevo: entender bien lo que hace una librería antes de usarla, y que especificar primero me hizo ir más rápido.`);
texto(s, "Lo que he conseguido", { x: 0.6, y: 1.5, w: 6.4, h: 0.45, fontSize: 24, bold: true, color: VERDE });
["Fichar con un toque y vincular con código", "Panel con gestión, filtros y exportación", "Correcciones sin borrar el original", "Aislamiento entre empresas comprobado", "Las tres funciones opcionales"].forEach((t, i) => {
  const y = 2.15 + i * 0.66;
  circulo(s, "✓", 0.6, y, 0.46, VERDE, BLANCO, 18);
  texto(s, t, { x: 1.25, y: y - 0.02, w: 5.7, h: 0.5, fontSize: 20, valign: "middle" });
});
caja(s, 7.3, 1.5, 5.4, 4.0, CLARO);
texto(s, "Lo que tiene límites", { x: 7.6, y: 1.65, w: 4.9, h: 0.45, fontSize: 24, bold: true });
[["Local y sin HTTPS", "por ahora no está publicado"], ["Telegram es un tercero", "solo se envían horas y totales"], ["Fichar por otro", "haría falta ubicación o biometría"], ["CSV en Excel web", "hay que separar columnas"]].forEach(([a, b], i) => {
  texto(s, a, { x: 7.6, y: 2.3 + i * 0.78, w: 4.9, h: 0.36, fontSize: 20, bold: true });
  texto(s, b, { x: 7.6, y: 2.65 + i * 0.78, w: 4.9, h: 0.34, fontSize: 16, color: GRIS });
});
burbuja(s, "Especificar primero no me retrasó: cuando empecé a programar ya tenía resueltas las dudas", 0.6, 5.8, 12.1, 0.9, { size: 22, bold: true });

// ---------- 12. Futuro y preguntas ----------

s = nueva("OSCURA", "Resultados", "Lo siguiente: más canales y la nube",
`[0:30] Como continuación, más canales. Slack es el más sencillo: API gratuita y Socket Mode, sin publicar una URL. Teams no cobra por la API, pero para probar hace falta una organización de Microsoft 365 y una URL pública. WhatsApp cobra por mensaje. Y llevarla a la nube, con webhook, HTTPS, copias para los cuatro años y las garantías del RGPD. También exportar a .xlsx. Muchas gracias. ¿Preguntas?

PREGUNTAS PROBABLES
- ¿En qué se diferencia de Control Laboral, que ya ficha por Telegram? No compito en funciones. Guardo siempre el original con cada corrección y su motivo, lo garantiza la base de datos, y el canal está separado de las reglas.
- ¿Qué pasa si se cae la aplicación? Telegram guarda los mensajes y los vuelve a entregar; se registra la hora de envío. (Plazo exacto de Telegram: hasta 24 horas.)
- ¿Qué problemas has tenido? Diapositiva 24.
- ¿Y si ficha un compañero? Es una limitación conocida; pediría geolocalización o biometría.
- ¿Seguridad o RGPD? Diapositiva 23. Solo lo necesario, sin teléfono ni ubicación. La empresa es la responsable y el bot lo explica al vincularse.
- ¿Por qué no una hexagonal completa? Duplicaría clases sin ganar nada; lo que puede cambiar es el canal.
- ¿Por qué long polling y no webhook? Sin URL pública y nadie puede mandarme mensajes falsos. Para varias copias haría falta webhook.
- ¿Cómo has usado la IA? Diapositiva 6. Decir la verdad, tal como fue: en el historial público de GitHub se ve qué commits son de Claude.`);
[["Slack", "API gratuita y sin URL pública: el más sencillo"], ["Teams", "Sin coste de API, pero pide una organización de Microsoft 365"], ["WhatsApp", "Los mensajes se cobran por unidad"]].forEach(([a, b], i) => {
  const x = 0.6 + i * 4.15;
  caja(s, x, 1.6, 3.8, 1.75, NAVY, { borde: AZUL });
  texto(s, a, { x: x + 0.25, y: 1.72, w: 3.3, h: 0.5, fontSize: 26, bold: true, color: BLANCO });
  texto(s, b, { x: x + 0.25, y: 2.27, w: 3.35, h: 1.0, fontSize: 18, color: LINEA });
});
texto(s, "Para llevarla a la nube", { x: 0.6, y: 3.7, w: 6, h: 0.45, fontSize: 22, bold: true, color: BLANCO });
["Webhook y HTTPS", "Datos en la UE y cifrados", "Copias durante cuatro años"].forEach((t, i) =>
  s.addText(t, { shape: S.roundRect, rectRadius: 0.12, x: 0.6 + i * 4.15, y: 4.3, w: 3.8, h: 0.7, fill: { color: GRIS }, color: BLANCO, fontSize: 18,
    bold: true, align: "center", valign: "middle", margin: 0, objectName: nombre("Etiqueta") }));
burbuja(s, "Gracias. ¿Preguntas?", 8.1, 5.6, 4.6, 0.95, { size: 28, bold: true });

// ---------- Reserva: capturas del ensayo del 02/12 ----------

s = nueva("CLARA", "Reserva", "Plan B (1/3): vincular la cuenta",
"Reserva de la demo. La administradora genera el código (tapado en la captura) y el empleado se vincula con el enlace. El bot explica qué datos se guardan.");
foto(s, img("panel_codigo.png"), "Página del código de vinculación en el panel", 0.6, 1.6, 6.4, 2.381);
texto(s, "El código se muestra una sola vez y caduca a las 24\u00a0horas", { x: 0.6, y: 4.3, w: 6.4, h: 0.9, fontSize: 22, bold: true });
foto(s, img("bot_vincular.png"), "Conversación: la cuenta queda vinculada como Carmen", 7.3, 1.6, 5.4, 3.777);

s = nueva("CLARA", "Reserva", "Plan B (2/3): fichar, consultar y exportar",
"Reserva de la demo. Entrada a las 18:37, consulta de hoy y salida a las 18:40. En el CSV salen los segundos (0:02:43) y en el panel solo los minutos.");
foto(s, img("bot_fichar.png"), "Conversación: entrada, hoy y salida", 0.6, 1.6, 4.9, 3.384);
foto(s, img("panel_fichajes.png"), "El tramo de Carmen en el panel", 5.9, 1.6, 6.8, 2.3);
caja(s, 0.6, 5.35, 12.1, 1.2, NOCHE);
texto(s, [
  { text: "Empleado;Fecha;Entrada;Salida;Duración;Estado;Corregido", options: { breakLine: true, color: CIELO } },
  { text: "Carmen Ruiz Navarro;02/12/2026;18:37;18:40;0:02:43;cerrado;no" },
], { x: 0.9, y: 5.4, w: 11.6, h: 1.1, fontSize: 18, bold: true, color: BLANCO, fontFace: "Courier New", valign: "middle" });

s = nueva("CLARA", "Reserva", "Plan B (3/3): corregir y avisar",
"Reserva de la demo. La salida pasa de 18:40 a 18:41 con su motivo. El original sigue en el historial y al empleado le llega el aviso. Al terminar, pulsar «Volver» para seguir en la diapositiva 16.");
foto(s, img("panel_correccion.png"), "Historial del tramo en el panel, con la corrección", 0.6, 1.6, 7.4, 3.641);
foto(s, img("bot_corregir.png"), "Aviso de la corrección y /historial en el bot", 8.35, 1.6, 4.35, 1.951);
texto(s, "El original sigue ahí, con quién lo cambió, cuándo y por qué", { x: 8.35, y: 3.85, w: 4.35, h: 1.1, fontSize: 22, bold: true });
s.addText([{ text: "Volver", options: { hyperlink: { slide: 16, tooltip: "Seguir con las pruebas" }, color: BLANCO } }], { shape: S.roundRect, rectRadius: 0.15, x: 0.6, y: 5.75, w: 2.2, h: 0.6,
  fill: { color: GRIS }, color: BLANCO, fontSize: 18, align: "center", valign: "middle", margin: 0, objectName: "Volver" });

s = nueva("CLARA", "Reserva", "Aislamiento entre empresas",
"Solo por si preguntan. Jorge, de Panadería Atlántica, intenta abrir un empleado de Talleres Norte cambiando el número en la dirección. También lo comprueba AislamientoIT.");
foto(s, img("aislamiento_404.png"), "Página No encontrado", 0.6, 1.6, 12.1, 2.593);
texto(s, "Jorge administra Panadería Atlántica y pide un empleado de Talleres Norte: la respuesta es la misma que si no existiera.", { x: 0.6, y: 4.6, w: 12.1, h: 1.0, fontSize: 24, bold: true });

// ---------- Reserva: seguridad y RGPD ----------

s = nueva("CLARA", "Reserva", "Seguridad y protección de datos",
`Solo por si preguntan (apartado 4.7 de la memoria).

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
`Solo por si preguntan qué problemas he tenido (apartado 5.5 de la memoria). Los dos del CSV son los que más me enseñaron: solo salieron al abrir el archivo en una hoja de cálculo, no en las pruebas automáticas.`);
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
