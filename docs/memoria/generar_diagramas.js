// Genera los PNG de los diagramas de la memoria a partir de sus fuentes en img/:
//   *.svg -> dibujados a mano (modelo_datos.svg sale de generar_modelo_datos.py)
//   *.mmd -> Mermaid
// Uso (Mermaid y Playwright instalados en cualquier carpeta incluida en NODE_PATH):
//   npm install --prefix <carpeta> mermaid@11.4.1
//   NODE_PATH=<carpeta>/node_modules:$(npm root -g) node docs/memoria/generar_diagramas.js
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const dir = path.join(__dirname, "img");
// Mermaid solo se carga si hay algún .mmd: los SVG no lo necesitan.
let mermaidJs;
const cargarMermaid = () => mermaidJs ??= fs.readFileSync(require.resolve("mermaid/dist/mermaid.min.js"), "utf8");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 1400, height: 900 } });
  for (const file of fs.readdirSync(dir).sort()) {
    const out = path.join(dir, file.replace(/\.(svg|mmd)$/, ".png"));
    if (file.endsWith(".svg")) {
      const svg = fs.readFileSync(path.join(dir, file), "utf8");
      const [, w, h] = svg.match(/width="(\d+)" height="(\d+)"/);
      await page.setViewportSize({ width: +w, height: +h });
      await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
      await page.screenshot({ path: out });
    } else if (file.endsWith(".mmd")) {
      await page.setViewportSize({ width: 1400, height: 900 });
      await page.setContent('<html><body style="margin:0;background:#fff"><div id="d" style="display:inline-block;padding:16px;background:#fff"></div></body></html>');
      await page.addScriptTag({ content: cargarMermaid() });
      await page.evaluate(async (src) => {
        mermaid.initialize({ startOnLoad: false, theme: "neutral", fontFamily: "Arial", er: { useMaxWidth: false } });
        document.getElementById("d").innerHTML = (await mermaid.render("g", src)).svg;
      }, fs.readFileSync(path.join(dir, file), "utf8"));
      await (await page.$("#d")).screenshot({ path: out });
    } else continue;
    console.log("Generado:", path.relative(process.cwd(), out));
  }
  await browser.close();
})();
