"""
Script para extraer normativas relevantes de PDFs y actualizar plantillas.py
"""

import PyPDF2
import re
from docx import Document

# Tipos de faltas que manejamos
TIPOS_FALTA = {
    "Llegadas tarde reiteradas": [
        "puntualidad", "horario", "jornada", "retraso", "tardanza", "asistencia"
    ],
    "Ausencia injustificada": [
        "inasistencia", "ausencia", "falta", "no presentarse", "abandono"
    ],
    "Incumplimiento de normas de seguridad": [
        "seguridad", "EPP", "equipo de protección", "riesgo", "accidente", "salud ocupacional"
    ],
    "Actitud irrespetuosa": [
        "respeto", "conducta", "comportamiento", "trato", "insubordinación", "falta de respeto"
    ],
    "Incumplimiento de normas laborales": [
        "obligación", "deber", "responsabilidad", "norma", "reglamento", "contrato"
    ]
}

def extraer_texto_pdf(ruta_pdf):
    """Extrae texto de un PDF"""
    texto = ""
    try:
        with open(ruta_pdf, 'rb') as archivo:
            lector = PyPDF2.PdfReader(archivo)
            for pagina in lector.pages:
                texto += pagina.extract_text() + "\n"
    except Exception as e:
        print(f"Error al leer PDF {ruta_pdf}: {e}")
    return texto

def extraer_texto_docx(ruta_docx):
    """Extrae texto de un DOCX"""
    texto = ""
    try:
        doc = Document(ruta_docx)
        for parrafo in doc.paragraphs:
            texto += parrafo.text + "\n"
    except Exception as e:
        print(f"Error al leer DOCX {ruta_docx}: {e}")
    return texto

def buscar_articulos(texto, palabras_clave):
    """Busca artículos relacionados con palabras clave"""
    articulos = []
    lineas = texto.split('\n')

    for i, linea in enumerate(lineas):
        # Buscar líneas que contengan "Artículo" o "Art."
        if re.search(r'(Artículo|Art\.|ARTÍCULO)\s*\d+', linea, re.IGNORECASE):
            # Verificar si contiene alguna palabra clave
            linea_lower = linea.lower()
            if any(palabra in linea_lower for palabra in palabras_clave):
                # Extraer el artículo completo (línea actual + siguientes 3 líneas)
                articulo = linea
                for j in range(1, 4):
                    if i + j < len(lineas):
                        articulo += " " + lineas[i + j]

                articulos.append(articulo.strip())

    return articulos

def generar_plantillas_normativas():
    """Genera el código de Python para plantillas.py"""

    print("Extrayendo normativas de PDFs...")

    # Leer documentos
    codigo_trabajo = extraer_texto_pdf("./datos/CODIGO_DEL_TRABAJO (1).pdf")
    rit_pca = extraer_texto_pdf("./datos/RIT aprobado - PCA (Proyecto - MDT) 11-02-2025 (1).pdf")
    ejemplo_llamado = extraer_texto_docx("./datos/REVELO GERMAN-LLAMADO DE ATENCION CONSUMO DE ALCOHOL (1).docx")

    print("\n" + "="*80)
    print("NORMATIVAS EXTRAÍDAS POR TIPO DE FALTA")
    print("="*80)

    normativas_dict = {}

    for tipo_falta, palabras_clave in TIPOS_FALTA.items():
        print(f"\n\n### {tipo_falta}")
        print("-" * 80)

        normativas = []

        # Buscar en Código del Trabajo
        arts_codigo = buscar_articulos(codigo_trabajo, palabras_clave)
        if arts_codigo:
            print("\nCódigo del Trabajo:")
            for art in arts_codigo[:2]:  # Máximo 2 artículos
                print(f"  - {art[:150]}...")
                normativas.append(art)

        # Buscar en RIT de PCA
        arts_rit = buscar_articulos(rit_pca, palabras_clave)
        if arts_rit:
            print("\nReglamento Interno de Trabajo (PCA):")
            for art in arts_rit[:2]:  # Máximo 2 artículos
                print(f"  - {art[:150]}...")
                normativas.append(art)

        # Si no encontró nada, usar normativas genéricas
        if not normativas:
            normativas = [
                "Contrato individual de trabajo",
                "Reglamento Interno de Trabajo de PCA",
                "Código del Trabajo de Chile"
            ]

        normativas_dict[tipo_falta] = normativas

    # Generar código Python
    print("\n\n" + "="*80)
    print("CÓDIGO PARA ACTUALIZAR plantillas.py")
    print("="*80)
    print("\nNORMATIVAS = {")

    for tipo_falta, normativas in normativas_dict.items():
        print(f'    "{tipo_falta}": [')
        for normativa in normativas[:3]:  # Máximo 3 por tipo
            # Limpiar y acortar
            norm_limpia = normativa.replace('"', '\\"').strip()
            if len(norm_limpia) > 100:
                norm_limpia = norm_limpia[:97] + "..."
            print(f'        "{norm_limpia}",')
        print('    ],')

    print("}")

    return normativas_dict

if __name__ == "__main__":
    print("="*80)
    print("EXTRACTOR DE NORMATIVAS PARA LLAMADOS DE ATENCIÓN")
    print("="*80)

    try:
        normativas = generar_plantillas_normativas()

        print("\n\n" + "="*80)
        print("COMPLETADO")
        print("="*80)
        print("\nCopia el código NORMATIVAS = {...} y pégalo en plantillas.py")

    except Exception as e:
        print(f"\n❌ Error: {e}")
        print("\nPara usar este script, instala las dependencias:")
        print("  pip install PyPDF2 python-docx")
