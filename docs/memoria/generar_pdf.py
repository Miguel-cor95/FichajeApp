"""Convierte la memoria a PDF con el índice relleno.

Word rellena el índice al abrir el .docx, pero una conversión directa a PDF lo deja
vacío. Este script abre el documento con LibreOffice, actualiza el índice (con los
números de página) y lo exporta a PDF.

Uso (desde la raíz del repositorio, con LibreOffice instalado):
    python3 docs/memoria/generar_pdf.py
"""
import os
import subprocess
import sys
import time

import uno
from com.sun.star.beans import PropertyValue

CARPETA = os.path.dirname(os.path.abspath(__file__))
DOCX = os.path.join(CARPETA, "Memoria_FichajeApp.docx")
PDF = os.path.join(CARPETA, "Memoria_FichajeApp.pdf")
PUERTO = 2002


def propiedad(nombre, valor):
    p = PropertyValue()
    p.Name, p.Value = nombre, valor
    return p


def conectar():
    contexto = uno.getComponentContext()
    resolver = contexto.ServiceManager.createInstanceWithContext(
        "com.sun.star.bridge.UnoUrlResolver", contexto)
    for _ in range(60):
        try:
            return resolver.resolve(
                f"uno:socket,host=localhost,port={PUERTO};urp;StarOffice.ComponentContext")
        except Exception:
            time.sleep(0.5)
    sys.exit("No se pudo conectar con LibreOffice.")


def arreglar_formato(doc):
    """Corrige dos fallos de LibreOffice 26 al abrir el .docx (solo afecta al PDF).

    - El número de página hereda el amarillo y la cursiva de los recuadros.
    - Sin Consolas instalada, el código sale con una letra que no es monoespaciada.
    """
    campos = doc.getTextFields().createEnumeration()
    while campos.hasMoreElements():
        campo = campos.nextElement()
        if campo.supportsService("com.sun.star.text.TextField.PageNumber"):
            ancla = campo.getAnchor()
            ancla.CharBackColor = -1
            ancla.CharPosture = uno.Enum("com.sun.star.awt.FontSlant", "NONE")
            ancla.CharColor = 0x808080
            ancla.CharHeight = 9
    parrafos = doc.getText().createEnumeration()
    while parrafos.hasMoreElements():
        parrafo = parrafos.nextElement()
        if not parrafo.supportsService("com.sun.star.text.Paragraph"):
            continue
        trozos = parrafo.createEnumeration()
        while trozos.hasMoreElements():
            trozo = trozos.nextElement()
            if trozo.CharFontName == "Consolas":
                trozo.CharFontName = "Liberation Mono"


def main():
    oficina = subprocess.Popen([
        "soffice", "--headless", "--invisible", "--norestore",
        f"--accept=socket,host=localhost,port={PUERTO};urp;"])
    try:
        ctx = conectar()
        escritorio = ctx.ServiceManager.createInstanceWithContext(
            "com.sun.star.frame.Desktop", ctx)
        doc = escritorio.loadComponentFromURL(
            uno.systemPathToFileUrl(DOCX), "_blank", 0, (propiedad("Hidden", True),))
        arreglar_formato(doc)
        # Dos pasadas: la primera crea las entradas y la segunda ajusta los números
        # de página, que pueden moverse al ocupar el índice más espacio.
        for _ in range(2):
            indices = doc.getDocumentIndexes()
            for i in range(indices.getCount()):
                indices.getByIndex(i).update()
        doc.storeToURL(uno.systemPathToFileUrl(PDF), (propiedad("FilterName", "writer_pdf_Export"),))
        doc.close(True)
        print("Generado:", PDF)
    finally:
        oficina.terminate()
        oficina.wait(timeout=30)


if __name__ == "__main__":
    main()
