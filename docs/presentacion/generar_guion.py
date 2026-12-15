# Genera guion.md y guion.pdf a partir de las notas de Presentacion_FichajeApp.pptx.
# Uso: python3 docs/presentacion/generar_guion.py   (necesita python-pptx y, para el PDF, playwright de Node)
import html, os, re, subprocess
from pptx import Presentation

DIR = os.path.dirname(os.path.abspath(__file__))
p = Presentation(os.path.join(DIR, "Presentacion_FichajeApp.pptx"))
md = ["# Guion de la defensa", "",
      "Lo que se dice en cada diapositiva (20 minutos en total con las preguntas). Se genera a partir de las notas "
      "de la presentación con generar_guion.py. Lo que va entre paréntesis no se dice: es para las preguntas o son "
      "correcciones del ensayo.", ""]
for i, sl in enumerate(p.slides, 1):
    n = sl.notes_slide.notes_text_frame.text if sl.has_notes_slide else ""
    m = re.match(r"\[(\d:\d\d)\]\s*", n)
    if not m:
        continue
    titulo = [sh.text_frame.text for sh in sl.shapes if sh.is_placeholder and sh.has_text_frame][0]
    cuerpo = n[m.end():].split("\n\nPREGUNTAS PROBABLES")[0].strip()
    md += [f"## {i}. {titulo} ({m.group(1)})", "", cuerpo, ""]
open(os.path.join(DIR, "guion.md"), "w", encoding="utf-8").write("\n".join(md))

partes = []
for linea in md:
    if linea.startswith("## "):
        partes.append("<h2>" + html.escape(linea[3:]) + "</h2>")
    elif linea.startswith("# "):
        partes.append("<h1>" + html.escape(linea[2:]) + "</h1>")
    elif linea.strip():
        for l in linea.split("\n"):
            if l.strip():
                partes.append(("<p class=q>" if l.startswith("(") else "<p>") + html.escape(l) + "</p>")
estilo = ("body{font-family:Carlito,Calibri,sans-serif;font-size:15pt;line-height:1.45;color:#16213A}h1{color:#0F2148}"
          "h2{color:#1F6FBF;font-size:17pt;margin:1.1em 0 .3em;break-after:avoid}p{margin:.25em 0}"
          "p.q{color:#51607A;font-size:12pt;font-style:italic}")
ruta_html = "/tmp/guion_defensa.html"
open(ruta_html, "w", encoding="utf-8").write(f"<html><head><meta charset=utf-8><style>{estilo}</style></head><body>{''.join(partes)}</body></html>")
js = ("const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();"
      f"await p.goto('file://{ruta_html}');await p.pdf({{path:'{os.path.join(DIR, 'guion.pdf')}',format:'A4',"
      "margin:{top:'1.5cm',bottom:'1.5cm',left:'2cm',right:'2cm'}});await b.close();})()")
subprocess.run(["node", "-e", js], check=True, cwd="/tmp")
print("Generados guion.md y guion.pdf")
