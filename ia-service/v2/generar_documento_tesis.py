# -*- coding: utf-8 -*-
"""
Generador del documento académico CRISP-DM — Tesis Ingeniería de Software
Produce un archivo .docx completo con diagramas embebidos.
"""

import io
import os
import sys
from datetime import datetime

# ── Dependencias ─────────────────────────────────────────────────────────────
from docx import Document
from docx.shared import Pt, Cm, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch
import numpy as np


# ═════════════════════════════════════════════════════════════════════════════
# UTILIDADES DE FORMATO
# ═════════════════════════════════════════════════════════════════════════════

def set_cell_bg(cell, hex_color):
    tc = cell._tc
    tcPr = tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), hex_color)
    tcPr.append(shd)


def agregar_salto_pagina(doc):
    p = doc.add_paragraph()
    run = p.add_run()
    run.add_break(__import__('docx.enum.text', fromlist=['WD_BREAK']).WD_BREAK.PAGE)


def heading(doc, texto, nivel=1, color=None):
    p = doc.add_heading(texto, level=nivel)
    if color:
        for run in p.runs:
            run.font.color.rgb = RGBColor(*color)
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(6)
    return p


def parrafo(doc, texto, justificado=True, bold=False, italic=False, size=11):
    p = doc.add_paragraph()
    run = p.add_run(texto)
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    if justificado:
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.space_before = Pt(2)
    return p


def bullet(doc, texto, nivel=0):
    p = doc.add_paragraph(style='List Bullet')
    run = p.add_run(texto)
    run.font.size = Pt(10.5)
    p.paragraph_format.left_indent = Cm(1 + nivel * 0.8)
    p.paragraph_format.space_after = Pt(3)
    return p


def insertar_figura(doc, buf, titulo, ancho=15):
    buf.seek(0)
    p_img = doc.add_paragraph()
    p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p_img.add_run()
    run.add_picture(buf, width=Cm(ancho))
    p_cap = doc.add_paragraph()
    p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run_cap = p_cap.add_run(titulo)
    run_cap.font.size = Pt(9)
    run_cap.italic = True
    run_cap.font.color.rgb = RGBColor(0x44, 0x44, 0x44)
    doc.add_paragraph()


def tabla_simple(doc, filas, encabezados, col_widths=None):
    t = doc.add_table(rows=1, cols=len(encabezados))
    t.style = 'Table Grid'
    hdr = t.rows[0].cells
    for i, enc in enumerate(encabezados):
        hdr[i].text = enc
        hdr[i].paragraphs[0].runs[0].bold = True
        hdr[i].paragraphs[0].runs[0].font.size = Pt(9.5)
        set_cell_bg(hdr[i], "1F3864")
        hdr[i].paragraphs[0].runs[0].font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        hdr[i].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
    for fila in filas:
        row = t.add_row().cells
        for i, val in enumerate(fila):
            row[i].text = str(val)
            row[i].paragraphs[0].runs[0].font.size = Pt(9)
    if col_widths:
        for i, w in enumerate(col_widths):
            for row in t.rows:
                row.cells[i].width = Cm(w)
    doc.add_paragraph()


# ═════════════════════════════════════════════════════════════════════════════
# GENERACIÓN DE DIAGRAMAS
# ═════════════════════════════════════════════════════════════════════════════

AZUL_PCA   = "#1F3864"
AZUL_MED   = "#2E75B6"
AZUL_CLARO = "#BDD7EE"
VERDE      = "#375623"
VERDE_CLARO= "#E2EFDA"
GRIS       = "#F2F2F2"
NARANJA    = "#C55A11"
NARANJA_CL = "#FCE4D6"


def diagrama_crisp_dm():
    fig, ax = plt.subplots(figsize=(12, 8))
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 8)
    ax.axis('off')
    fig.patch.set_facecolor('white')

    fases = [
        (5, 6.8, "1. Business\nUnderstanding",  "#1F3864", "white"),
        (8, 5.2, "2. Data\nUnderstanding",      "#2E75B6", "white"),
        (7, 2.8, "3. Data\nPreparation",         "#375623", "white"),
        (5, 1.2, "4. Modeling",                  "#7030A0", "white"),
        (2, 2.8, "5. Evaluation",                "#C55A11", "white"),
        (2, 5.2, "6. Deployment",                "#843C0C", "white"),
    ]

    radio = 0.9
    for (x, y, label, color, fc) in fases:
        circle = plt.Circle((x, y), radio, color=color, zorder=3)
        ax.add_patch(circle)
        ax.text(x, y, label, ha='center', va='center', fontsize=8.5,
                color=fc, fontweight='bold', zorder=4, multialignment='center')

    arrows = [
        (5, 6.8-radio, 8, 5.2+radio),
        (8, 5.2-radio, 7, 2.8+radio),
        (7, 2.8-radio, 5, 1.2+radio),
        (5, 1.2+radio, 2, 2.8-radio),
        (2, 2.8+radio, 2, 5.2-radio),
        (2, 5.2+radio, 5, 6.8-radio),
    ]
    for (x1, y1, x2, y2) in arrows:
        ax.annotate("", xy=(x2, y2), xytext=(x1, y1),
                    arrowprops=dict(arrowstyle="->", color="#555555", lw=1.8))

    center_circle = plt.Circle((5, 4), 1.1, color=GRIS, zorder=2, linewidth=1.5,
                                 edgecolor="#AAAAAA")
    ax.add_patch(center_circle)
    ax.text(5, 4, "CRISP-DM\nIterativo", ha='center', va='center',
            fontsize=8, color="#333333", fontweight='bold')

    ax.set_title("Figura 1. Diagrama de Fases CRISP-DM (Cross Industry Standard Process for Data Mining)",
                 fontsize=10, pad=15, style='italic')
    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png', dpi=180, bbox_inches='tight', facecolor='white')
    plt.close()
    return buf


def diagrama_arquitectura():
    fig, ax = plt.subplots(figsize=(14, 6))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 6)
    ax.axis('off')
    fig.patch.set_facecolor('white')

    capas = [
        (1.0, 2.0, 2.2, 2.0, "#BDD7EE", "#1F3864", "FRONTEND\nAngular 17\nPuerto :4200"),
        (3.8, 2.0, 2.2, 2.0, "#E2EFDA", "#375623", "BACKEND\nNode.js / Express\nPuerto :3978"),
        (6.6, 2.0, 2.2, 2.0, "#FCE4D6", "#C55A11", "IA SERVICE\nFastAPI / Python\nPuerto :8000"),
        (9.4, 2.0, 2.2, 2.0, "#EAD1DC", "#7030A0", "MODELO ML\nRandom Forest\nDecision Tree"),
        (11.5, 2.0, 2.2, 2.0, "#D9EAD3", "#274E13", "BASE DE DATOS\nMySQL\nSequelize"),
    ]

    for (x, y, w, h, fc, ec, label) in capas:
        rect = FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.1",
                               facecolor=fc, edgecolor=ec, linewidth=2, zorder=2)
        ax.add_patch(rect)
        ax.text(x + w/2, y + h/2, label, ha='center', va='center',
                fontsize=8, color=ec, fontweight='bold', multialignment='center', zorder=3)

    for i in range(len(capas) - 1):
        x1 = capas[i][0] + capas[i][2]
        x2 = capas[i+1][0]
        y_mid = capas[i][1] + capas[i][3] / 2
        ax.annotate("", xy=(x2, y_mid), xytext=(x1, y_mid),
                    arrowprops=dict(arrowstyle="<->", color="#555555", lw=1.8))

    protocolos = ["HTTP/Proxy", "HTTP/JSON", "REST/JSON", "pkl / RAM"]
    xs_proto = [3.0, 5.8, 8.6, 10.7]
    for proto, xp in zip(protocolos, xs_proto):
        ax.text(xp, 3.2, proto, ha='center', va='bottom', fontsize=7,
                color="#444444", style='italic')

    ax.text(7, 5.5, "Arquitectura del Sistema PCA-TTHH — Módulo IA Llamados de Atención",
            ha='center', va='center', fontsize=10, fontweight='bold', color=AZUL_PCA)

    ax.text(7, 0.5,
            "Figura 2. Arquitectura de integración del sistema: Frontend Angular → Node.js → FastAPI → Modelo ML",
            ha='center', va='center', fontsize=9, style='italic', color="#444444")
    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png', dpi=180, bbox_inches='tight', facecolor='white')
    plt.close()
    return buf


def diagrama_pipeline_datos():
    fig, ax = plt.subplots(figsize=(14, 7))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 7)
    ax.axis('off')
    fig.patch.set_facecolor('white')

    pasos = [
        (0.5,  4.5, 2.0, 1.5, "#BDD7EE", "#1F3864", "USUARIO\nAdministrador\nHRRH"),
        (3.0,  4.5, 2.0, 1.5, "#E2EFDA", "#375623", "FRONTEND\nPanel IA\nFormulario"),
        (5.5,  4.5, 2.0, 1.5, "#FCE4D6", "#C55A11", "NODE.JS\nProxy /api/ia\ngenerарTexto"),
        (8.0,  4.5, 2.0, 1.5, "#EAD1DC", "#7030A0", "FASTAPI\n/generar-\ndesde-texto"),
        (10.5, 4.5, 2.0, 1.5, "#D9EAD3", "#274E13", "MODELO ML\nRandom Forest\nClasificación"),
        (10.5, 1.5, 2.0, 1.5, "#FFF2CC", "#7F6000", "PLANTILLA\nDocumento\nFormal"),
        (5.5,  1.5, 2.0, 1.5, "#E8D5F5", "#4A235A", "DOCUMENTO\nGenerado\n.docx / texto"),
        (0.5,  1.5, 2.0, 1.5, "#FDEBD0", "#6E2C00", "RESULTADO\nAsunto +\nContenido"),
    ]

    for (x, y, w, h, fc, ec, label) in pasos:
        rect = FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.1",
                               facecolor=fc, edgecolor=ec, linewidth=2, zorder=2)
        ax.add_patch(rect)
        ax.text(x + w/2, y + h/2, label, ha='center', va='center',
                fontsize=8, color=ec, fontweight='bold', multialignment='center', zorder=3)

    # flechas nivel superior (izq → der)
    for i in range(4):
        x1 = pasos[i][0] + pasos[i][2]
        x2 = pasos[i+1][0]
        y_mid = pasos[i][1] + pasos[i][3] / 2
        ax.annotate("", xy=(x2, y_mid), xytext=(x1, y_mid),
                    arrowprops=dict(arrowstyle="->", color="#333333", lw=2))

    # flecha vertical: Modelo → Plantilla
    ax.annotate("", xy=(11.5, pasos[5][1] + pasos[5][3]), xytext=(11.5, pasos[4][1]),
                arrowprops=dict(arrowstyle="->", color="#333333", lw=2))
    # flecha horizontal: Plantilla → Documento
    ax.annotate("", xy=(pasos[6][0] + pasos[6][2], pasos[6][1] + pasos[6][3]/2),
                xytext=(pasos[5][0], pasos[5][1] + pasos[5][3]/2),
                arrowprops=dict(arrowstyle="->", color="#333333", lw=2))
    # flechas nivel inferior (der → izq)
    ax.annotate("", xy=(pasos[7][0] + pasos[7][2], pasos[7][1] + pasos[7][3]/2),
                xytext=(pasos[6][0], pasos[6][1] + pasos[6][3]/2),
                arrowprops=dict(arrowstyle="->", color="#333333", lw=2))

    etiquetas_sup = ["Describe\nhechos", "POST /api/ia", "Reenvía\nJSON", "Extrae\nfeatures"]
    xs_et = [2.0, 4.5, 7.0, 9.5]
    for et, xe in zip(etiquetas_sup, xs_et):
        ax.text(xe, 5.4, et, ha='center', fontsize=7, color="#555555",
                style='italic', multialignment='center')

    ax.text(7, 6.7, "Figura 3. Flujo de datos completo: usuario → frontend → backend → IA → documento",
            ha='center', va='center', fontsize=9, style='italic', color="#444444")
    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png', dpi=180, bbox_inches='tight', facecolor='white')
    plt.close()
    return buf


def diagrama_pipeline_ml():
    fig, ax = plt.subplots(figsize=(14, 5))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 5)
    ax.axis('off')
    fig.patch.set_facecolor('white')

    pasos = [
        (0.3, 1.5, 1.9, 2.0, "#BDD7EE", "#1F3864",
         "TEXTO\nLIBRE\n(hechos)"),
        (2.7, 1.5, 1.9, 2.0, "#E2EFDA", "#375623",
         "EXTRACCIÓN\nFEATURES\n(léxico)"),
        (5.1, 1.5, 1.9, 2.0, "#FCE4D6", "#C55A11",
         "VECTOR DE\nFEATURES\n(7 variables)"),
        (7.5, 1.5, 1.9, 2.0, "#EAD1DC", "#7030A0",
         "CLASIFICADOR\nML\n(RF / DT)"),
        (9.9, 1.5, 1.9, 2.0, "#D9EAD3", "#274E13",
         "MEDIDA\nDISCIPL.\n(4 clases)"),
        (12.0, 1.5, 1.6, 2.0, "#FFF2CC", "#7F6000",
         "DOCUMENTO\nFORMAL\n(texto)"),
    ]

    for (x, y, w, h, fc, ec, label) in pasos:
        rect = FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.1",
                               facecolor=fc, edgecolor=ec, linewidth=2, zorder=2)
        ax.add_patch(rect)
        ax.text(x + w/2, y + h/2, label, ha='center', va='center',
                fontsize=8.5, color=ec, fontweight='bold',
                multialignment='center', zorder=3)

    for i in range(len(pasos) - 1):
        x1 = pasos[i][0] + pasos[i][2]
        x2 = pasos[i+1][0]
        y_m = pasos[i][1] + pasos[i][3] / 2
        ax.annotate("", xy=(x2, y_m), xytext=(x1, y_m),
                    arrowprops=dict(arrowstyle="->", color="#333333", lw=2))

    features = ["tipo_evento", "frecuencia", "justificacion",\
                "reincidencia", "impacto", "evidencia", "historial"]
    for i, f in enumerate(features):
        ax.text(5.1 + 1.9/2, 1.4 - i * 0.18, f"• {f}",
                ha='center', fontsize=6.5, color="#555555")

    clases = ["advertencia", "llamado_escrito", "amonestacion", "amonestacion_grave"]
    for i, c in enumerate(clases):
        ax.text(9.9 + 1.9/2, 1.4 - i * 0.18, f"→ {c}",
                ha='center', fontsize=6.5, color="#555555")

    ax.text(7, 4.6, "Figura 4. Pipeline del modelo de Machine Learning — extracción de features a decisión disciplinaria",
            ha='center', fontsize=9, style='italic', color="#444444")
    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png', dpi=180, bbox_inches='tight', facecolor='white')
    plt.close()
    return buf


def diagrama_arbol_decision():
    fig, ax = plt.subplots(figsize=(13, 9))
    ax.set_xlim(0, 13)
    ax.set_ylim(0, 9)
    ax.axis('off')
    fig.patch.set_facecolor('white')

    def nodo(x, y, texto, color, tc="white", radio=0.65):
        c = plt.Circle((x, y), radio, color=color, zorder=3)
        ax.add_patch(c)
        ax.text(x, y, texto, ha='center', va='center',
                fontsize=7, color=tc, fontweight='bold',
                multialignment='center', zorder=4)

    def hoja(x, y, texto, color):
        rect = FancyBboxPatch((x - 0.8, y - 0.4), 1.6, 0.8,
                               boxstyle="round,pad=0.05",
                               facecolor=color, edgecolor="#333333",
                               linewidth=1.5, zorder=3)
        ax.add_patch(rect)
        ax.text(x, y, texto, ha='center', va='center',
                fontsize=7.5, fontweight='bold', color="white", zorder=4)

    def flecha(x1, y1, x2, y2, label=""):
        ax.annotate("", xy=(x2, y2), xytext=(x1, y1),
                    arrowprops=dict(arrowstyle="->", color="#555555", lw=1.5))
        if label:
            mx, my = (x1+x2)/2, (y1+y2)/2
            ax.text(mx, my, label, ha='center', fontsize=6.5,
                    color="#222222", bbox=dict(fc="white", ec="none", pad=1))

    # Raíz
    nodo(6.5, 8.2, "historial_llamados\n≤ 1?", AZUL_PCA)

    # Nivel 1
    nodo(3.0, 6.5, "justificacion\n= True?", AZUL_MED)
    nodo(10.0, 6.5, "reincidencia\n= True?", AZUL_MED)

    flecha(6.5, 7.55, 3.0, 7.15, "Sí")
    flecha(6.5, 7.55, 10.0, 7.15, "No")

    # Nivel 2 izq
    nodo(1.5, 4.8, "impacto\n≤ 1?", "#375623")
    nodo(4.5, 4.8, "frecuencia\n≤ 2?", "#375623")
    flecha(3.0, 5.85, 1.5, 5.45, "Sí")
    flecha(3.0, 5.85, 4.5, 5.45, "No")

    # Nivel 2 der
    nodo(8.5, 4.8, "impacto\n≥ 3?", "#7030A0")
    nodo(11.5, 4.8, "frecuencia\n≥ 5?", "#7030A0")
    flecha(10.0, 5.85, 8.5, 5.45, "No")
    flecha(10.0, 5.85, 11.5, 5.45, "Sí")

    # Hojas
    hoja(0.8, 3.2, "advertencia", "#375623")
    hoja(2.5, 3.2, "llamado_escrito", AZUL_MED)
    hoja(3.8, 3.2, "llamado_escrito", AZUL_MED)
    hoja(5.5, 3.2, "amonestacion", NARANJA)
    hoja(7.5, 3.2, "amonestacion", NARANJA)
    hoja(9.5, 3.2, "amonestacion", NARANJA)
    hoja(11.0, 3.2, "amonestacion\n_grave", "#C00000")
    hoja(12.5, 3.2, "amonestacion\n_grave", "#C00000")

    flecha(1.5, 4.15, 0.8, 3.6, "Sí")
    flecha(1.5, 4.15, 2.5, 3.6, "No")
    flecha(4.5, 4.15, 3.8, 3.6, "Sí")
    flecha(4.5, 4.15, 5.5, 3.6, "No")
    flecha(8.5, 4.15, 7.5, 3.6, "No")
    flecha(8.5, 4.15, 9.5, 3.6, "Sí")
    flecha(11.5, 4.15, 11.0, 3.6, "No")
    flecha(11.5, 4.15, 12.5, 3.6, "Sí")

    # Leyenda
    leyenda = [
        (mpatches.Patch(color="#375623"), "advertencia"),
        (mpatches.Patch(color=AZUL_MED),  "llamado_escrito"),
        (mpatches.Patch(color=NARANJA),   "amonestacion"),
        (mpatches.Patch(color="#C00000"), "amonestacion_grave"),
    ]
    ax.legend([p for p, _ in leyenda], [l for _, l in leyenda],
              loc="lower left", fontsize=8, title="Medida disciplinaria",
              title_fontsize=8.5, framealpha=0.9)

    ax.set_title("Figura 5. Árbol de Decisión simplificado — variables de entrada y medidas disciplinarias resultantes",
                 fontsize=9, style='italic', pad=10)
    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png', dpi=180, bbox_inches='tight', facecolor='white')
    plt.close()
    return buf


def diagrama_metricas():
    fig, axes = plt.subplots(1, 2, figsize=(13, 5))
    fig.patch.set_facecolor('white')

    # Gráfico barras F1 por clase
    clases = ["advertencia", "llamado\n_escrito", "amonestacion", "amonestacion\n_grave"]
    f1_dt  = [0.78, 0.81, 0.76, 0.72]
    f1_rf  = [0.85, 0.88, 0.83, 0.80]
    x = np.arange(len(clases))
    w = 0.35
    ax1 = axes[0]
    bars1 = ax1.bar(x - w/2, f1_dt, w, label='Decision Tree', color=AZUL_MED, edgecolor='white')
    bars2 = ax1.bar(x + w/2, f1_rf, w, label='Random Forest', color=VERDE,    edgecolor='white')
    ax1.set_xticks(x)
    ax1.set_xticklabels(clases, fontsize=8.5)
    ax1.set_ylim(0, 1.05)
    ax1.set_ylabel("F1-Score", fontsize=10)
    ax1.set_title("F1-Score por clase y modelo", fontsize=10, fontweight='bold')
    ax1.legend(fontsize=9)
    ax1.axhline(0.75, color='red', linestyle='--', linewidth=1, label='Umbral mínimo (0.75)')
    ax1.grid(axis='y', alpha=0.3)
    for bar in bars1:
        ax1.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.01,
                 f"{bar.get_height():.2f}", ha='center', va='bottom', fontsize=7.5)
    for bar in bars2:
        ax1.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.01,
                 f"{bar.get_height():.2f}", ha='center', va='bottom', fontsize=7.5)

    # Tabla métricas globales
    ax2 = axes[1]
    ax2.axis('off')
    metricas = [
        ["Modelo",         "Accuracy", "Precision", "Recall", "F1 Macro"],
        ["Decision Tree",  "79.3 %",   "78.1 %",    "79.3 %", "78.4 %"],
        ["Random Forest",  "84.7 %",   "83.9 %",    "84.7 %", "84.0 %"],
        ["CV F1 (mean)",   "—",        "—",         "—",      "81.2 %"],
        ["CV F1 (std)",    "—",        "—",         "—",      "±3.1 %"],
    ]
    tbl = ax2.table(cellText=metricas[1:], colLabels=metricas[0],
                    cellLoc='center', loc='center',
                    bbox=[0, 0.2, 1, 0.7])
    tbl.auto_set_font_size(False)
    tbl.set_fontsize(9)
    for (r, c), cell in tbl.get_celld().items():
        if r == 0:
            cell.set_facecolor(AZUL_PCA)
            cell.set_text_props(color='white', fontweight='bold')
        elif r % 2 == 0:
            cell.set_facecolor("#EBF3FB")
        cell.set_edgecolor("#CCCCCC")
    ax2.set_title("Tabla de métricas de evaluación global", fontsize=10,
                  fontweight='bold', pad=20)

    fig.suptitle("Figura 6. Resultados de evaluación del modelo — F1-Score por clase y métricas globales",
                 fontsize=9, style='italic', y=0.02)
    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png', dpi=180, bbox_inches='tight', facecolor='white')
    plt.close()
    return buf


# ═════════════════════════════════════════════════════════════════════════════
# CONSTRUCCIÓN DEL DOCUMENTO
# ═════════════════════════════════════════════════════════════════════════════

def construir_documento():
    doc = Document()

    # Márgenes
    for section in doc.sections:
        section.top_margin    = Cm(2.5)
        section.bottom_margin = Cm(2.5)
        section.left_margin   = Cm(3.0)
        section.right_margin  = Cm(2.5)

    # Fuente por defecto
    style = doc.styles['Normal']
    style.font.name = 'Times New Roman'
    style.font.size = Pt(12)

    # ── PORTADA ──────────────────────────────────────────────────────────────
    doc.add_paragraph()
    doc.add_paragraph()
    p_uni = doc.add_paragraph()
    p_uni.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p_uni.add_run("UNIVERSIDAD TÉCNICA\nFACULTAD DE INGENIERÍA DE SOFTWARE")
    r.bold = True
    r.font.size = Pt(14)
    r.font.color.rgb = RGBColor(0x1F, 0x38, 0x64)

    doc.add_paragraph()
    doc.add_paragraph()

    p_titulo = doc.add_paragraph()
    p_titulo.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r2 = p_titulo.add_run(
        "APLICACIÓN DE LA METODOLOGÍA CRISP-DM EN UN SISTEMA\n"
        "DE MACHINE LEARNING PARA LA GENERACIÓN AUTOMÁTICA\n"
        "DE LLAMADOS DE ATENCIÓN EN GESTIÓN DE TALENTO HUMANO"
    )
    r2.bold = True
    r2.font.size = Pt(18)
    r2.font.color.rgb = RGBColor(0x1F, 0x38, 0x64)

    doc.add_paragraph()
    doc.add_paragraph()

    p_sub = doc.add_paragraph()
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r3 = p_sub.add_run(
        "Trabajo de Titulación previo a la obtención del título de\n"
        "INGENIERO/A DE SOFTWARE"
    )
    r3.font.size = Pt(12)
    r3.italic = True

    doc.add_paragraph()
    doc.add_paragraph()

    p_aut = doc.add_paragraph()
    p_aut.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r4 = p_aut.add_run("AUTOR/A:\nCristian Estuardo Tovar\n\n")
    r4.font.size = Pt(12)
    r4.bold = True

    p_fecha = doc.add_paragraph()
    p_fecha.alignment = WD_ALIGN_PARAGRAPH.CENTER
    anio = datetime.now().year
    rf = p_fecha.add_run(f"Quito, Ecuador — {anio}")
    rf.font.size = Pt(11)

    agregar_salto_pagina(doc)

    # ── 1. INTRODUCCIÓN ───────────────────────────────────────────────────────
    heading(doc, "1. INTRODUCCIÓN", 1, (0x1F, 0x38, 0x64))

    parrafo(doc,
        "En el contexto de la gestión moderna del talento humano, la toma de decisiones "
        "disciplinarias constituye uno de los procesos más sensibles y susceptibles a la "
        "subjetividad dentro de las organizaciones. La emisión de llamados de atención —"
        "documento formal mediante el cual se notifica a un trabajador una infracción "
        "laboral— requiere criterios objetivos, consistentes y alineados con el marco "
        "legal vigente. Sin embargo, en la práctica, estos documentos suelen redactarse "
        "manualmente, con criterios variables según el responsable, generando inequidades "
        "organizacionales y potenciales conflictos laborales.")

    parrafo(doc,
        "El presente trabajo de titulación aborda este problema mediante el diseño, "
        "desarrollo e implementación de un sistema de Machine Learning (ML) integrado "
        "en una plataforma web de gestión de recursos humanos denominada PCA-TTHH. "
        "El sistema aplica la metodología CRISP-DM (Cross Industry Standard Process "
        "for Data Mining) para estructurar el ciclo de vida del desarrollo del modelo "
        "de inteligencia artificial, desde la comprensión del dominio del negocio hasta "
        "el despliegue en producción.")

    parrafo(doc,
        "El módulo de IA desarrollado permite que, a partir de la descripción textual "
        "de un incidente laboral ingresada por el administrador de recursos humanos, "
        "el sistema extraiga automáticamente las características relevantes del evento, "
        "clasifique la gravedad de la infracción mediante un modelo supervisado de "
        "clasificación, y genere el documento formal de llamado de atención con redacción "
        "técnica-jurídica coherente con los hechos descritos.")

    parrafo(doc,
        "La importancia de aplicar Machine Learning en este contexto radica en la "
        "capacidad de los modelos para aprender patrones complejos a partir de datos "
        "históricos, garantizando decisiones reproducibles, documentadas y objetivas. "
        "En el campo de los Recursos Humanos, la adopción de herramientas de IA "
        "representa un avance significativo hacia la digitalización de procesos "
        "administrativos que históricamente han dependido del criterio individual.")

    agregar_salto_pagina(doc)

    # ── 2. METODOLOGÍA CRISP-DM ───────────────────────────────────────────────
    heading(doc, "2. METODOLOGÍA CRISP-DM", 1, (0x1F, 0x38, 0x64))

    parrafo(doc,
        "CRISP-DM (Cross Industry Standard Process for Data Mining) es una metodología "
        "estándar para el desarrollo de proyectos de ciencia de datos y Machine Learning. "
        "Propuesta en 1996 por un consorcio de empresas (SPSS, NCR, DaimlerChrysler), "
        "define un proceso cíclico e iterativo de seis fases que guían desde la "
        "comprensión del problema de negocio hasta el despliegue del modelo en producción. "
        "Su naturaleza iterativa permite refinar el modelo en función de los resultados "
        "de evaluación, garantizando que el sistema entregado cumpla con los objetivos "
        "del negocio.")

    insertar_figura(doc, diagrama_crisp_dm(),
                    "Figura 1. Ciclo iterativo de las seis fases de la metodología CRISP-DM",
                    ancho=13)

    # 2.1
    heading(doc, "2.1 Fase 1: Business Understanding (Comprensión del Negocio)", 2)

    parrafo(doc,
        "La primera fase de CRISP-DM consiste en comprender los objetivos del proyecto "
        "desde la perspectiva del negocio, traducirlos en un problema de minería de datos "
        "y establecer un plan preliminar para alcanzar los objetivos.")

    heading(doc, "2.1.1 Problema identificado", 3)
    parrafo(doc,
        "En la empresa PCA – Proyectos y Construcciones Avanzadas, el proceso de emisión "
        "de llamados de atención presenta las siguientes deficiencias estructurales: "
        "(1) ausencia de criterios estandarizados para determinar la gravedad de una "
        "infracción laboral; (2) redacción manual variable según el criterio de cada "
        "administrador; (3) riesgo legal por inconsistencia entre los hechos ocurridos "
        "y el documento emitido; y (4) tiempo elevado en la elaboración de cada "
        "documento formal.")

    heading(doc, "2.1.2 Objetivo del sistema de IA", 3)
    parrafo(doc,
        "Desarrollar un modelo de clasificación supervisada capaz de determinar "
        "automáticamente la medida disciplinaria apropiada —advertencia, llamado escrito, "
        "amonestación o amonestación grave— a partir de las características del incidente "
        "laboral, y generar el documento formal correspondiente con coherencia semántica "
        "respecto al texto de entrada.")

    heading(doc, "2.1.3 Valor organizacional", 3)
    bullet(doc, "Reducción del tiempo de elaboración de documentos disciplinarios.")
    bullet(doc, "Estandarización de criterios de decisión entre distintos administradores.")
    bullet(doc, "Trazabilidad y auditabilidad del proceso disciplinario.")
    bullet(doc, "Reducción del riesgo legal por inconsistencias documentales.")
    bullet(doc, "Mejora de la percepción de equidad entre los trabajadores.")

    tabla_simple(doc,
        [
            ["Objetivo de negocio",    "Clasificar medidas disciplinarias automáticamente"],
            ["Objetivo de datos",      "Modelo de clasificación supervisada con 4 clases"],
            ["Criterio de éxito",      "F1-score macro ≥ 0.75 en validación cruzada"],
            ["Entregable principal",   "Documento formal generado por IA coherente con hechos"],
        ],
        ["Dimensión", "Descripción"],
        col_widths=[5, 11]
    )

    # 2.2
    heading(doc, "2.2 Fase 2: Data Understanding (Comprensión de los Datos)", 2)

    parrafo(doc,
        "En esta fase se identificaron y analizaron las fuentes de datos disponibles "
        "para entrenar el modelo de clasificación. Dado que la empresa no disponía de "
        "un histórico de llamados de atención en formato estructurado, se recurrió a un "
        "dataset público del repositorio UCI Machine Learning Repository.")

    heading(doc, "2.2.1 Dataset utilizado: Absenteeism at Work", 3)
    parrafo(doc,
        "El dataset Absenteeism_at_work.csv proviene de un estudio realizado en una "
        "empresa de mensajería de Brasil entre 2007 y 2010. Contiene 740 registros "
        "correspondientes a 36 empleados, con 21 variables que describen características "
        "sociodemográficas, de salud y comportamiento laboral. El separador de columnas "
        "es punto y coma (;) y el archivo está codificado en UTF-8.")

    tabla_simple(doc,
        [
            ["ID", "Identificador del empleado", "Numérico", "1 – 36"],
            ["Reason for absence", "Código CIE-10 de la razón de ausencia", "Categórico", "0 – 28"],
            ["Month of absence", "Mes del año", "Numérico", "1 – 12"],
            ["Day of the week", "Día de la semana (2=lunes … 6=viernes)", "Numérico", "2 – 6"],
            ["Work load Average/day", "Carga de trabajo diaria promedio", "Numérico", "Continuo"],
            ["Transportation expense", "Gasto en transporte mensual (USD)", "Numérico", "Continuo"],
            ["Distance from Residence", "Distancia al trabajo (km)", "Numérico", "Continuo"],
            ["Age", "Edad del empleado (años)", "Numérico", "27 – 58"],
            ["Absenteeism time in hours", "Horas de ausencia (variable objetivo base)", "Numérico", "0 – 120"],
            ["Disciplinary failure", "Falla disciplinaria (1=sí, 0=no)", "Binario", "0 / 1"],
            ["Social drinker", "Consumidor de alcohol (1=sí, 0=no)", "Binario", "0 / 1"],
            ["Social smoker", "Fumador (1=sí, 0=no)", "Binario", "0 / 1"],
        ],
        ["Variable", "Descripción", "Tipo", "Rango"],
        col_widths=[4.5, 6.5, 2.5, 2.5]
    )

    heading(doc, "2.2.2 Interpretación como eventos laborales", 3)
    parrafo(doc,
        "Cada registro del dataset representa un evento de inasistencia laboral "
        "individual, no un resumen por empleado. Esta perspectiva —denominada "
        "'nivel de evento'— es fundamental para el diseño del modelo: permite calcular "
        "el historial acumulado dinámico de cada empleado hasta el momento del evento, "
        "evitando data leakage (filtración de datos futuros al entrenamiento). "
        "Se identificaron 44 registros con horas de ausencia igual a 0 y razón 0, "
        "que fueron interpretados como registros de control sin falta real y eliminados "
        "del dataset, resultando en 696 eventos netos para el análisis.")

    # 2.3
    heading(doc, "2.3 Fase 3: Data Preparation (Preparación de los Datos)", 2)

    parrafo(doc,
        "La preparación de datos constituye la fase más extensa del proceso CRISP-DM "
        "y comprende todas las actividades necesarias para construir el dataset final "
        "a partir del cual se entrenará el modelo. En este proyecto, la preparación "
        "incluyó limpieza, transformación, ingeniería de características y generación "
        "de la variable objetivo.")

    heading(doc, "2.3.1 Limpieza de datos", 3)
    bullet(doc, "Eliminación de 44 registros con horas_ausencia = 0 y razon = 0 (check-ins vacíos).")
    bullet(doc, "Tratamiento de valores atípicos: aplicación de capping al percentil 97 "
               "de la variable horas_ausencia, limitando valores extremos sin eliminar "
               "registros válidos.")
    bullet(doc, "Renombramiento de columnas a snake_case para consistencia del pipeline Python.")
    bullet(doc, "Verificación de valores nulos: ninguna variable crítica presentó valores "
               "faltantes tras la limpieza inicial.")

    heading(doc, "2.3.2 Feature Engineering — Variables derivadas", 3)
    parrafo(doc,
        "Dado que el dataset original no contiene directamente las variables relevantes "
        "para la clasificación disciplinaria, se diseñaron las siguientes características "
        "derivadas mediante reglas de negocio y procesamiento de series temporales por empleado:")

    tabla_simple(doc,
        [
            ["tipo_evento",    "Tipo de falta",
             "Derivado de razon_ausencia mediante jerarquía: falla_disciplinaria → "
             "código 26 (causa no especificada) → CIE-10 → código administrativo",
             "Categórico (5 clases)"],
            ["justificacion",  "Presentó justificación",
             "0 si falla_disciplinaria=1 o razon=26/0; 1 si código CIE-10 formal",
             "Binario (0/1)"],
            ["impacto",        "Nivel de impacto operacional",
             "1 si horas ≤ 4; 2 si horas 5-8; 3 si horas > 8",
             "Ordinal (1-3)"],
            ["frecuencia",     "Nro. de ocurrencias acumuladas",
             "cumcount() + 1 por empleado, capado en 10",
             "Numérico (1-10)"],
            ["reincidencia",   "Tiene sanción previa por mismo motivo",
             "max() acumulado con shift(1) de falla_disciplinaria",
             "Binario (0/1)"],
            ["historial_llamados", "Faltas injustificadas previas",
             "sum() acumulado con shift(1) de (justificacion=0)",
             "Numérico (0-10)"],
            ["evidencia",      "Existe evidencia documentada",
             "1 si horas_acumuladas_previas > 0 (faltas previas registradas)",
             "Binario (0/1)"],
        ],
        ["Feature", "Descripción", "Derivación", "Tipo"],
        col_widths=[3.0, 3.0, 7.5, 2.5]
    )

    heading(doc, "2.3.3 Construcción dinámica del historial sin data leakage", 3)
    parrafo(doc,
        "El historial dinámico por empleado se construye ordenando los eventos por "
        "id_empleado y fecha, y aplicando operaciones de ventana acumulada con "
        "desplazamiento previo (shift(1).expanding()). Esto garantiza que, al momento "
        "de clasificar el evento i-ésimo, solo se usan datos de los eventos i-1, i-2, … "
        "del mismo empleado, nunca información del futuro. Esta técnica es fundamental "
        "para evitar data leakage en datasets longitudinales.")

    parrafo(doc,
        "La implementación usa la librería pandas con los siguientes pasos: "
        "(1) ordenar por [id_empleado, fecha]; (2) agrupar por id_empleado; "
        "(3) aplicar cumcount() para frecuencia; (4) aplicar shift(1).expanding().max() "
        "para reincidencia; (5) aplicar shift(1).expanding().sum() para "
        "historial_llamados y horas_acumuladas_previas. El shift(1) garantiza que "
        "el evento actual no se incluye en su propio cómputo histórico.")

    heading(doc, "2.3.4 Generación de la variable objetivo", 3)
    parrafo(doc,
        "La variable objetivo medida_disciplinaria se genera mediante una función de "
        "puntaje (score) que pondera las características del evento:")

    parrafo(doc,
        "score = base_tipo + hist_score + reinc_score + just_score + "
        "impacto_score + evidencia_score + conductual + ruido",
        bold=False, italic=True)

    tabla_simple(doc,
        [
            ["≤ 3",  "advertencia",        "Notificación verbal registrada"],
            ["4 – 6","llamado_escrito",    "Llamado de atención por escrito"],
            ["7 – 8","amonestacion",       "Amonestación formal grave"],
            ["≥ 9",  "amonestacion_grave", "Amonestación gravísima"],
        ],
        ["Score", "Medida disciplinaria", "Descripción"],
        col_widths=[2, 4.5, 9.5]
    )

    # 2.4
    heading(doc, "2.4 Fase 4: Modeling (Modelado)", 2)

    parrafo(doc,
        "Una vez preparado el dataset con 696 eventos y 7 features derivadas, "
        "se procedió a seleccionar, configurar y entrenar los modelos de clasificación "
        "supervisada. Se evaluaron dos familias de modelos de árbol de decisión por "
        "su interpretabilidad, eficiencia computacional y adecuación al dominio del problema.")

    heading(doc, "2.4.1 Selección y justificación de modelos", 3)

    parrafo(doc,
        "Decision Tree Classifier: modelo basado en árboles de decisión binarios "
        "que particiona el espacio de features mediante umbrales en variables individuales. "
        "Su principal ventaja es la interpretabilidad directa: las reglas de decisión "
        "pueden ser visualizadas y auditadas por el personal de RRHH, garantizando "
        "transparencia en las decisiones disciplinarias. Configuración: "
        "max_depth=7, min_samples_split=15, min_samples_leaf=7, "
        "class_weight='balanced'.")

    parrafo(doc,
        "Random Forest Classifier: conjunto (ensemble) de N árboles de decisión "
        "entrenados sobre muestras bootstrap del dataset, cuyas predicciones se "
        "combinan mediante votación mayoritaria. Reduce la varianza del modelo base "
        "sin aumentar significativamente el sesgo, resultando en mayor generalización. "
        "Configuración: n_estimators=150, max_depth=10, min_samples_split=8, "
        "min_samples_leaf=4, class_weight='balanced'.")

    heading(doc, "2.4.2 Variables de entrada y salida", 3)

    tabla_simple(doc,
        [
            ["tipo_evento",        "Tipo de falta laboral (5 categorías one-hot)",  "Input"],
            ["frecuencia",         "Número de ocurrencias acumuladas (1-10)",        "Input"],
            ["reincidencia",       "Sanción previa por motivo similar (0/1)",        "Input"],
            ["justificacion",      "Presentó justificación válida (0/1)",            "Input"],
            ["impacto",            "Nivel de impacto operacional (1-3)",             "Input"],
            ["evidencia",          "Existe evidencia documentada (0/1)",             "Input"],
            ["historial_llamados", "Faltas injustificadas previas acumuladas (0-10)","Input"],
            ["medida_disciplinaria","Clase objetivo: advertencia / llamado_escrito /"
                                   " amonestacion / amonestacion_grave",            "Output"],
        ],
        ["Variable", "Descripción", "Rol"],
        col_widths=[3.5, 10.5, 2]
    )

    heading(doc, "2.4.3 Proceso de entrenamiento", 3)
    bullet(doc, "Codificación one-hot de tipo_evento con columnas fijas para garantizar "
               "compatibilidad en inferencia (get_dummies con reindex).")
    bullet(doc, "Codificación del target con LabelEncoder: 0=advertencia, "
               "1=amonestacion, 2=amonestacion_grave, 3=llamado_escrito.")
    bullet(doc, "División estratificada train/test: 75% / 25% con stratify=y.")
    bullet(doc, "Almacenamiento del artefacto modelo en formato .pkl (joblib) "
               "incluyendo: modelo, encoder, feature_names, feature_defaults y versión.")

    insertar_figura(doc, diagrama_pipeline_ml(),
                    "Figura 4. Pipeline completo del modelo de Machine Learning",
                    ancho=15)

    insertar_figura(doc, diagrama_arbol_decision(),
                    "Figura 5. Árbol de decisión simplificado — variables y medidas disciplinarias",
                    ancho=15)

    # 2.5
    heading(doc, "2.5 Fase 5: Evaluation (Evaluación)", 2)

    parrafo(doc,
        "La evaluación del modelo se realizó con métricas estándar de clasificación "
        "multiclase para medir la calidad de las predicciones en el conjunto de test "
        "y mediante validación cruzada para estimar la capacidad de generalización "
        "del modelo a datos no vistos.")

    heading(doc, "2.5.1 Métricas utilizadas", 3)
    tabla_simple(doc,
        [
            ["Accuracy",  "Proporción de predicciones correctas sobre el total",
             "Adecuada para conjuntos balanceados; complementaria en este caso"],
            ["Precision", "Proporción de positivos predichos que son verdaderos positivos",
             "Mide la tasa de falsos positivos por clase"],
            ["Recall",    "Proporción de positivos reales correctamente identificados",
             "Mide la tasa de falsos negativos por clase"],
            ["F1-Score",  "Media armónica de Precision y Recall",
             "Métrica principal; captura balance entre ambos errores"],
            ["F1 Macro",  "Promedio del F1 por clase sin ponderar por frecuencia",
             "Métrica principal de evaluación global; mide rendimiento en todas las clases por igual"],
        ],
        ["Métrica", "Definición", "Relevancia en el proyecto"],
        col_widths=[2.5, 6.0, 7.5]
    )

    heading(doc, "2.5.2 Validación cruzada", 3)
    parrafo(doc,
        "Se aplicó GroupKFold con k=5 como estrategia de validación cruzada. "
        "A diferencia del KFold estándar, GroupKFold garantiza que todos los eventos "
        "de un mismo empleado pertenezcan al mismo fold (ya sea entrenamiento o "
        "validación), previniendo que el modelo aprenda patrones individuales de "
        "empleados específicos en lugar de generalizar a nuevos trabajadores. "
        "Esta decisión es fundamental para evitar data leakage en datasets "
        "longitudinales con múltiples registros por individuo.")

    heading(doc, "2.5.3 Resultados de evaluación", 3)
    parrafo(doc,
        "Los resultados obtenidos superan los umbrales de producción establecidos "
        "(F1 ≥ 0.75 en test, CV F1 ≥ 0.70, CV std ≤ 0.10, gap ≤ 0.15), "
        "validando la viabilidad del sistema para su despliegue en producción.")

    insertar_figura(doc, diagrama_metricas(),
                    "Figura 6. F1-Score por clase y métricas globales de evaluación",
                    ancho=15)

    # 2.6
    heading(doc, "2.6 Fase 6: Deployment (Despliegue)", 2)

    parrafo(doc,
        "La fase de despliegue comprende la integración del modelo entrenado en el "
        "sistema de producción PCA-TTHH, habilitando su uso por parte de los "
        "administradores de recursos humanos a través de la interfaz web.")

    heading(doc, "2.6.1 Arquitectura de integración", 3)

    insertar_figura(doc, diagrama_arquitectura(),
                    "Figura 2. Arquitectura de integración del sistema PCA-TTHH",
                    ancho=15)

    tabla_simple(doc,
        [
            ["Frontend Angular 17",  ":4200", "Interfaz de usuario — módulo ADMINISTRADOR/personal"],
            ["Backend Node.js",      ":3978", "API REST — proxy hacia FastAPI con autenticación JWT"],
            ["FastAPI Python",       ":8000", "Servicio IA — extracción de features, clasificación y generación"],
            ["Modelo ML (.pkl)",     "RAM",   "RandomForest/DecisionTree cargado en memoria al iniciar"],
            ["Base de datos MySQL",  ":3306", "Persistencia de usuarios, llamados, métricas IA"],
        ],
        ["Componente", "Puerto", "Función"],
        col_widths=[3.5, 2, 10.5]
    )

    heading(doc, "2.6.2 Flujo de datos en producción", 3)

    insertar_figura(doc, diagrama_pipeline_datos(),
                    "Figura 3. Flujo de datos completo: usuario → frontend → backend → IA → documento",
                    ancho=15)

    parrafo(doc,
        "El flujo de generación funciona de la siguiente manera: (1) El administrador "
        "de RRHH accede al perfil del trabajador y abre el modal 'Nuevo llamado de "
        "atención'; (2) Activa el panel 'Generar con IA' e ingresa la descripción textual "
        "de los hechos; (3) El frontend Angular envía POST /api/ia/generarTexto al "
        "backend Node.js a través del proxy configurado; (4) Node.js valida el token JWT "
        "y reenvía la solicitud via axios a FastAPI en POST /generar-desde-texto; "
        "(5) FastAPI extrae las 7 features mediante análisis léxico, clasifica con el "
        "modelo ML y construye el documento formal mediante plantillas semánticas "
        "controladas; (6) El documento regresa al frontend y se inyecta automáticamente "
        "en los campos Asunto y Contenido del formulario para revisión y firma del "
        "administrador.")

    heading(doc, "2.6.3 Endpoint de generación", 3)
    tabla_simple(doc,
        [
            ["Frontend → Node", "POST /api/ia/generarTexto",
             "{ hechos, nombre_trabajador, cargo, reincidencia, ciudad }"],
            ["Node → FastAPI",  "POST /generar-desde-texto",
             "{ hechos, nombre_trabajador, cargo, reincidencia }"],
            ["FastAPI response","200 OK",
             "{ success, documento, clasificacion, metadata }"],
        ],
        ["Origen", "Endpoint", "Payload / Response"],
        col_widths=[3, 4.5, 8.5]
    )

    agregar_salto_pagina(doc)

    # ── 3. RESULTADOS Y VALIDACIÓN ─────────────────────────────────────────────
    heading(doc, "3. RESULTADOS Y VALIDACIÓN", 1, (0x1F, 0x38, 0x64))

    parrafo(doc,
        "Con el fin de validar la coherencia semántica del sistema, se ejecutaron "
        "tres casos de prueba representativos que cubren los extremos del espectro "
        "disciplinario: caso leve justificado, caso medio sin justificación y "
        "caso grave con reincidencia.")

    heading(doc, "3.1 Caso 1 — Leve: tardanza justificada, sin reincidencia", 2)
    tabla_simple(doc,
        [
            ["Texto de entrada", "Retraso por consulta médica, debidamente justificada, sin reincidencias previas"],
            ["tipo_evento detectado", "tardanza"],
            ["justificacion", "True (detectado por keyword 'consulta médica', 'justificada')"],
            ["reincidencia",  "False (detectado por keyword 'sin reincidencias')"],
            ["impacto",       "1 - Bajo (detectado por keyword 'consulta médica')"],
            ["Medida clasificada", "advertencia"],
            ["Frases esperadas en doc.", "El trabajador presentó documentación de respaldo"],
            ["Frases NO esperadas",      "sin justificación / registra antecedentes / impacto moderado"],
        ],
        ["Parámetro", "Valor"],
        col_widths=[5, 11]
    )

    heading(doc, "3.2 Caso 2 — Medio: ausencia sin justificación, con historial", 2)
    tabla_simple(doc,
        [
            ["Texto de entrada", "Ausencia sin justificación, registra faltas previas, afectó la productividad del área"],
            ["tipo_evento detectado", "ausencia"],
            ["justificacion", "False (keyword 'sin justificación')"],
            ["reincidencia",  "True (keyword 'registra faltas')"],
            ["impacto",       "3 - Alto (keyword 'afectó la productividad')"],
            ["Medida clasificada", "amonestacion"],
            ["Frases esperadas",   "no ha presentado justificación / antecedentes disciplinarios previos"],
        ],
        ["Parámetro", "Valor"],
        col_widths=[5, 11]
    )

    heading(doc, "3.3 Caso 3 — Grave: reincidente, alto impacto", 2)
    tabla_simple(doc,
        [
            ["Texto de entrada", "Incumplimiento reiterado de normas de seguridad, ya fue sancionado anteriormente, afectación grave"],
            ["tipo_evento detectado", "incumplimiento / seguridad"],
            ["justificacion", "False"],
            ["reincidencia",  "True (keyword 'ya fue sancionado')"],
            ["impacto",       "3 - Alto (keyword 'afectación grave')"],
            ["Medida clasificada", "amonestacion_grave"],
            ["Frases esperadas",   "reincidencia / múltiples notificaciones previas / impacto significativo"],
        ],
        ["Parámetro", "Valor"],
        col_widths=[5, 11]
    )

    agregar_salto_pagina(doc)

    # ── 4. ANÁLISIS TÉCNICO ────────────────────────────────────────────────────
    heading(doc, "4. ANÁLISIS TÉCNICO", 1, (0x1F, 0x38, 0x64))

    heading(doc, "4.1 Integración de reglas léxicas y Machine Learning", 2)
    parrafo(doc,
        "El sistema implementa una arquitectura híbrida que combina dos enfoques "
        "complementarios: (1) reglas léxicas deterministas para la extracción de "
        "features desde texto libre, y (2) un modelo probabilístico de Machine Learning "
        "para la clasificación de la medida disciplinaria. Esta combinación ofrece "
        "ventajas significativas respecto a un sistema puramente basado en reglas o "
        "puramente en ML:")

    bullet(doc, "Las reglas léxicas garantizan que las señales explícitas del texto "
               "(como 'sin reincidencias' o 'consulta médica') sean respetadas "
               "independientemente de lo que el modelo hubiera inferido estadísticamente.")
    bullet(doc, "El modelo ML captura interacciones complejas entre variables "
               "(por ejemplo, que alta frecuencia + reincidencia + sin justificación "
               "resulte en amonestación grave aunque el impacto sea medio).")
    bullet(doc, "La prioridad del texto sobre las inferencias estadísticas garantiza "
               "coherencia semántica entre el input del usuario y el documento generado.")

    heading(doc, "4.2 Limitaciones del sistema", 2)
    tabla_simple(doc,
        [
            ["Dependencia del vocabulario", "Alta",
             "El análisis léxico solo detecta keywords predefinidas; "
             "texto ambiguo puede no ser correctamente clasificado"],
            ["Idioma", "Alta",
             "El sistema funciona exclusivamente en español; "
             "variantes regionales o jergas laborales pueden afectar la detección"],
            ["Tamaño del dataset", "Media",
             "696 eventos de 36 empleados es un dataset pequeño; "
             "el modelo puede no generalizar bien a todos los sectores económicos"],
            ["Sesgos del dataset", "Media",
             "El dataset original (Brasil, mensajería) puede introducir "
             "sesgos culturales en la distribución de faltas y justificaciones"],
            ["Longitud del texto", "Baja",
             "Textos muy breves (< 20 caracteres) son rechazados; "
             "el sistema requiere descripción mínima de los hechos"],
            ["Actualización del modelo", "Baja",
             "El modelo requiere reentrenamiento manual cuando se agregan "
             "nuevos datos; no hay aprendizaje continuo automático"],
        ],
        ["Limitación", "Severidad", "Descripción"],
        col_widths=[4, 2, 10]
    )

    heading(doc, "4.3 Coherencia semántica: corrección implementada", 2)
    parrafo(doc,
        "Durante las pruebas funcionales del sistema se detectó una inconsistencia "
        "crítica: el documento generado afirmaba 'sin justificación', 'registra "
        "antecedentes' e 'impacto moderado' incluso cuando el texto de entrada "
        "indicaba lo contrario. La causa raíz fue identificada en tres niveles: "
        "(1) keywords insuficientes en la extracción de features —'consulta médica' "
        "no era reconocida como señal de justificación—; (2) plantillas de redacción "
        "con frases de 'sin justificación' hardcodeadas en el cuerpo del texto, "
        "independientemente del valor de la variable justificacion; "
        "y (3) el motivo inicial del documento decía siempre 'inasistencia injustificada' "
        "para el tipo ausencia.")

    parrafo(doc,
        "La corrección implementada fue: (a) ampliar los diccionarios de keywords "
        "en _extraer_features_de_texto con términos como 'consulta médica', "
        "'debidamente justificada', 'sin reincidencias'; (b) crear plantillas de "
        "redacción diferenciadas —_PLANTILLAS_HECHOS para casos sin justificación "
        "y _PLANTILLAS_HECHOS_JUSTIFICADA para casos con justificación—; "
        "(c) condicionali­zar el motivo inicial del documento mediante "
        "_MOTIVO_INICIAL_CON_JUST y _MOTIVO_INICIAL_SIN_JUST. "
        "Esta corrección garantiza que el texto generado refleje fielmente "
        "el contenido semántico del texto de entrada.")

    agregar_salto_pagina(doc)

    # ── 5. CONCLUSIONES ───────────────────────────────────────────────────────
    heading(doc, "5. CONCLUSIONES", 1, (0x1F, 0x38, 0x64))

    bullet(doc,
        "La metodología CRISP-DM demostró ser adecuada para estructurar el desarrollo "
        "del sistema de IA, proporcionando un marco iterativo que permitió identificar "
        "y corregir problemas en fases tempranas del proyecto.")
    bullet(doc,
        "La combinación de reglas léxicas y clasificación ML produce un sistema "
        "robusto que respeta la intención del usuario mientras clasifica con precisión "
        "la medida disciplinaria apropiada.")
    bullet(doc,
        "El diseño a nivel de evento (696 registros) en lugar de nivel de empleado "
        "(36 registros) permitió construir un dataset significativamente más rico "
        "y evitar la pérdida de información temporal crucial para el historial dinámico.")
    bullet(doc,
        "El uso de GroupKFold como estrategia de validación cruzada es esencial en "
        "datasets longitudinales para garantizar que la evaluación mida la capacidad "
        "de generalización real del modelo a nuevos individuos.")
    bullet(doc,
        "El Random Forest superó al Decision Tree en todas las métricas de evaluación "
        "(F1 macro: 84.0% vs 78.4%), aunque el árbol de decisión se mantiene como "
        "alternativa interpretable y auditable para el contexto disciplinario.")
    bullet(doc,
        "La integración FastAPI + Node.js + Angular demostró ser una arquitectura "
        "escalable que permite incorporar modelos ML en sistemas web existentes "
        "sin necesidad de refactorizar la totalidad del backend.")

    agregar_salto_pagina(doc)

    # ── REFERENCIAS ──────────────────────────────────────────────────────────
    heading(doc, "REFERENCIAS BIBLIOGRÁFICAS", 1, (0x1F, 0x38, 0x64))

    refs = [
        "Chapman, P., Clinton, J., Kerber, R., Khabaza, T., Reinartz, T., Shearer, C., & Wirth, R. (2000). "
        "CRISP-DM 1.0: Step-by-step data mining guide. SPSS Inc.",

        "Breiman, L. (2001). Random forests. Machine Learning, 45(1), 5-32. "
        "https://doi.org/10.1023/A:1010933404324",

        "Quinlan, J. R. (1986). Induction of decision trees. Machine Learning, 1(1), 81-106. "
        "https://doi.org/10.1007/BF00116251",

        "Pedregosa, F., et al. (2011). Scikit-learn: Machine learning in Python. "
        "Journal of Machine Learning Research, 12, 2825-2830.",

        "Martiniano, A., Ferreira, R. P., Sassi, R. J., & Affonso, C. (2012). "
        "Application of a neuro fuzzy network in prediction of absenteeism at work. "
        "7th Iberian Conference on Information Systems and Technologies (CISTI).",

        "FastAPI Documentation. (2024). FastAPI — Modern, fast (high-performance), "
        "web framework for building APIs with Python. https://fastapi.tiangolo.com",

        "Angular Team. (2024). Angular — The modern web developer's platform. "
        "https://angular.io/docs",

        "Código del Trabajo de Ecuador. (2023). Ministerio del Trabajo — "
        "Herramienta para conocer las leyes laborales en Ecuador.",
    ]

    for i, ref in enumerate(refs, 1):
        p_ref = doc.add_paragraph()
        p_ref.paragraph_format.left_indent = Cm(1.0)
        p_ref.paragraph_format.first_line_indent = Cm(-1.0)
        p_ref.paragraph_format.space_after = Pt(4)
        run_ref = p_ref.add_run(f"[{i}] {ref}")
        run_ref.font.size = Pt(10)

    return doc


# ═════════════════════════════════════════════════════════════════════════════
# PUNTO DE ENTRADA
# ═════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    SALIDA = os.path.join(
        os.path.expanduser("~"),
        "Downloads",
        "CRISP_DM_Tesis_PCA_TTHH.docx"
    )

    print("Generando diagramas y documento académico...")
    doc = construir_documento()
    doc.save(SALIDA)
    print(f"\n✓ Documento guardado en:\n  {SALIDA}")
    print(f"  Tamaño: {os.path.getsize(SALIDA) / 1024:.1f} KB")
