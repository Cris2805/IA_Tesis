"""
SISTEMA DE PLANTILLAS v2 — CONECTADO AL CLASIFICADOR
======================================================
Genera el documento FINAL de llamado de atención integrando:
  1. Resultado del clasificador ML (medida_disciplinaria)
  2. Normativa controlada (normativas.py)
  3. Redacción semántica formal (redaccion.py)

CAMBIOS RESPECTO A plantillas.py ORIGINAL:
  ✔ No depende de texto libre del usuario
  ✔ Recibe resultado estructurado del clasificador
  ✔ Llama a redaccion.py para generar hechos
  ✔ Llama a normativas.py para artículos legales
  ✔ Añade nivel de gravedad y confianza del modelo
"""

import sys
import os
from datetime import datetime
from typing import Optional

# Importar módulos del motor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from normativas import (
    obtener_normativa,
    obtener_descripcion_medida,
    obtener_tipo_infraccion,
    obtener_firma,
    obtener_plazo_descargos,
)
from redaccion import redactar_hechos, redactar_instrucciones


# ─────────────────────────────────────────────────────────
# PLANTILLA MAESTRA DEL DOCUMENTO
# ─────────────────────────────────────────────────────────

PLANTILLA_DOCUMENTO = """\
{ciudad}, {fecha}

{tratamiento} {nombre_trabajador}
Cargo: {cargo}
Empresa: PCA – Proyectos y Construcciones Avanzadas

Presente.-

De nuestra consideración:

Por medio de la presente comunicación, el Departamento de Recursos Humanos de
PCA – Proyectos y Construcciones Avanzadas, se dirige a usted con el objeto de
notificarle formalmente {motivo_inicial}.

─────────────────────────────────────────────────────────────────
HECHOS CONSTATADOS:
─────────────────────────────────────────────────────────────────
{hechos_redactados}

─────────────────────────────────────────────────────────────────
NORMATIVA APLICABLE:
─────────────────────────────────────────────────────────────────
La conducta descrita {tipo_infraccion}:

{normativa_listado}

─────────────────────────────────────────────────────────────────
MEDIDA DISCIPLINARIA:
─────────────────────────────────────────────────────────────────
{titulo_medida}

{texto_medida}

{advertencia_medida}

─────────────────────────────────────────────────────────────────
INSTRUCCIONES:
─────────────────────────────────────────────────────────────────
{instrucciones}

Tiene un plazo de {plazo_descargos} días hábiles, contados desde la
recepción de este documento, para presentar descargos por escrito
ante el Departamento de Recursos Humanos si lo estima conveniente.

La recepción y firma de este documento no implica aceptación de los
hechos, sino únicamente acuse de recibo de la notificación.

Atentamente,


_________________________________
{firma}
PCA – Proyectos y Construcciones Avanzadas


─────────────────────────────────────────────────────────────────
ACUSE DE RECIBO:

Yo, {nombre_trabajador}, Cédula N° ______________, declaro haber
recibido el presente documento en {ciudad}, el día {fecha}.

Firma del Trabajador: _____________________________

Firma Testigo:        _____________________________
─────────────────────────────────────────────────────────────────
"""

# ─────────────────────────────────────────────────────────
# MOTIVOS INICIALES POR TIPO DE EVENTO
# ─────────────────────────────────────────────────────────

_MOTIVO_INICIAL_SIN_JUST: dict[str, str] = {
    "tardanza": (
        "respecto a las llegadas tardías a su puesto de trabajo, "
        "en incumplimiento del horario laboral establecido"
    ),
    "ausencia": (
        "respecto a su inasistencia al trabajo sin la debida justificación, "
        "en contravención a sus obligaciones contractuales"
    ),
    "seguridad": (
        "respecto a una situación de incumplimiento de las normas "
        "de seguridad industrial establecidas por la empresa"
    ),
    "actitud": (
        "respecto a una conducta inapropiada e irrespetuosa "
        "verificada en el entorno laboral"
    ),
    "incumplimiento": (
        "respecto al incumplimiento de las obligaciones laborales "
        "derivadas de su contrato de trabajo y del Reglamento Interno"
    ),
}

_MOTIVO_INICIAL_CON_JUST: dict[str, str] = {
    "tardanza": (
        "respecto a una llegada tardía a su puesto de trabajo "
        "registrada durante el período de evaluación"
    ),
    "ausencia": (
        "respecto a su inasistencia al trabajo, "
        "la cual ha sido documentada conforme al procedimiento interno"
    ),
    "seguridad": (
        "respecto a una situación relacionada con los protocolos "
        "de seguridad industrial establecidos por la empresa"
    ),
    "actitud": (
        "respecto a una situación de conducta registrada "
        "en el entorno laboral de la empresa"
    ),
    "incumplimiento": (
        "respecto a una situación de incumplimiento de obligaciones laborales "
        "que requiere ser formalizada según el procedimiento interno"
    ),
}

# ─────────────────────────────────────────────────────────
# DETERMINACIÓN DE TRATAMIENTO (Sr. / Sra.)
# ─────────────────────────────────────────────────────────

_NOMBRES_FEMENINOS = {
    "maria", "ana", "carmen", "patricia", "claudia", "monica",
    "valeria", "lorena", "gabriela", "carolina", "alexandra",
    "diana", "fernanda", "lucia", "isabel", "rosa", "elena",
    "sofia", "natalia", "andrea", "jessica", "paola", "daniela",
    "catalina", "margarita", "rocio", "silvia", "teresa", "beatriz",
}

_NOMBRES_MASCULINOS = {
    "juan", "carlos", "pedro", "jorge", "miguel", "diego", "sergio",
    "roberto", "francisco", "rodrigo", "andres", "jose", "luis",
    "manuel", "antonio", "gabriel", "alejandro", "pablo", "hugo",
    "cristian", "mario", "rafael", "ernesto", "gustavo", "hector",
    "richard", "jaime", "cesar", "victor", "enrique", "daniel",
}


def _determinar_tratamiento(nombre: str) -> str:
    """
    Determina el tratamiento (Señor/Señora) por el primer nombre.
    En caso de ambigüedad, usa 'Señor/a' como neutro.
    """
    primer_nombre = nombre.strip().split()[0].lower()
    # Quitar tildes básicos
    primer_nombre = (primer_nombre
                     .replace("á", "a").replace("é", "e")
                     .replace("í", "i").replace("ó", "o").replace("ú", "u"))

    if primer_nombre in _NOMBRES_FEMENINOS:
        return "Señora"
    elif primer_nombre in _NOMBRES_MASCULINOS:
        return "Señor"
    return "Señor/a"


# ─────────────────────────────────────────────────────────
# FUNCIÓN PRINCIPAL
# ─────────────────────────────────────────────────────────

def construir_documento_v2(
    # — Del clasificador ML —
    tipo_evento:          str,
    medida_disciplinaria: str,
    confianza_modelo:     float = 1.0,
    # — Del usuario (datos estructurados) —
    nombre_trabajador:    str   = "Trabajador",
    cargo:                str   = "Empleado",
    frecuencia:           int   = 1,
    reincidencia:         bool  = False,
    justificacion:        bool  = False,
    impacto:              int   = 2,
    evidencia:            bool  = False,
    historial_llamados:   int   = 0,
    ciudad:               str   = "Quito",
    seed:                 Optional[int] = None,
) -> str:
    """
    Construye el documento completo de llamado de atención.

    Integra:
      1. Clasificación ML → determina la medida disciplinaria
      2. Normativa controlada → artículos legales fijos
      3. Redacción semántica → hechos generados de forma formal
      4. Plantilla maestra → estructura del documento

    Args:
        tipo_evento:          Tipo de falta clasificado
        medida_disciplinaria: Resultado del modelo ML
        confianza_modelo:     Confianza del clasificador (0-1)
        nombre_trabajador:    Nombre completo
        cargo:                Cargo en la empresa
        frecuencia:           Número de ocurrencias
        reincidencia:         Reincidencia en el mismo tipo de falta
        justificacion:        Presentó justificación
        impacto:              Nivel de impacto (1-3)
        evidencia:            Evidencia documentada existe
        historial_llamados:   Llamados previos en expediente
        ciudad:               Ciudad de emisión del documento
        seed:                 Semilla para reproducibilidad

    Returns:
        Texto completo del documento formal
    """

    # ── 1. Fecha actual formateada ────────────────────────
    meses = {
        1: "enero", 2: "febrero", 3: "marzo", 4: "abril",
        5: "mayo", 6: "junio", 7: "julio", 8: "agosto",
        9: "septiembre", 10: "octubre", 11: "noviembre", 12: "diciembre",
    }
    hoy = datetime.now()
    fecha = f"{hoy.day} de {meses[hoy.month]} de {hoy.year}"

    # ── 2. Tratamiento (Sr./Sra.) ─────────────────────────
    tratamiento = _determinar_tratamiento(nombre_trabajador)

    # ── 3. Motivo inicial — condicional según justificación ──
    tipo  = tipo_evento.lower().strip()
    if justificacion:
        motivo_inicial = _MOTIVO_INICIAL_CON_JUST.get(tipo, _MOTIVO_INICIAL_CON_JUST["incumplimiento"])
    else:
        motivo_inicial = _MOTIVO_INICIAL_SIN_JUST.get(tipo, _MOTIVO_INICIAL_SIN_JUST["incumplimiento"])

    # ── 4. Hechos redactados (motor de redacción) ─────────
    hechos = redactar_hechos(
        tipo_evento       = tipo,
        frecuencia        = frecuencia,
        nombre_trabajador = nombre_trabajador,
        cargo             = cargo,
        reincidencia      = reincidencia,
        justificacion     = justificacion,
        impacto           = impacto,
        evidencia         = evidencia,
        historial_llamados = historial_llamados,
        seed              = seed,
    )

    # ── 5. Normativa controlada ───────────────────────────
    articulos         = obtener_normativa(tipo)
    normativa_listado = "\n".join(f"  • {art}" for art in articulos)
    tipo_infraccion   = obtener_tipo_infraccion(tipo)

    # ── 6. Medida disciplinaria ───────────────────────────
    medida_lower = medida_disciplinaria.lower().strip()
    desc_medida  = obtener_descripcion_medida(medida_lower)
    titulo_medida    = desc_medida["titulo"]
    texto_medida     = desc_medida["texto"]
    advertencia_med  = desc_medida["advertencia"]

    # ── 7. Instrucciones ──────────────────────────────────
    instrucciones = redactar_instrucciones(tipo, medida_lower)

    # ── 8. Firma y plazo ──────────────────────────────────
    firma            = obtener_firma(tipo)
    plazo_descargos  = obtener_plazo_descargos(medida_lower)

    # ── 9. Ensamblar documento ────────────────────────────
    documento = PLANTILLA_DOCUMENTO.format(
        ciudad            = ciudad,
        fecha             = fecha,
        tratamiento       = tratamiento,
        nombre_trabajador = nombre_trabajador,
        cargo             = cargo,
        motivo_inicial    = motivo_inicial,
        hechos_redactados = hechos,
        tipo_infraccion   = tipo_infraccion,
        normativa_listado = normativa_listado,
        titulo_medida     = titulo_medida,
        texto_medida      = texto_medida,
        advertencia_medida = advertencia_med,
        instrucciones     = instrucciones,
        plazo_descargos   = plazo_descargos,
        firma             = firma,
    )

    return documento


def construir_resumen_clasificacion(
    tipo_evento:          str,
    medida_disciplinaria: str,
    confianza:            float,
    probabilidades:       dict,
) -> dict:
    """
    Construye un resumen estructurado de la clasificación
    para retornar en la respuesta de la API.
    """
    desc = obtener_descripcion_medida(medida_disciplinaria.lower())
    return {
        "tipo_evento":          tipo_evento,
        "medida_disciplinaria": medida_disciplinaria,
        "titulo_medida":        desc["titulo"],
        "gravedad":             desc["gravedad"],
        "confianza":            round(confianza * 100, 1),
        "probabilidades":       {k: round(v * 100, 1) for k, v in probabilidades.items()},
        "normativa":            obtener_normativa(tipo_evento),
        "firma_responsable":    obtener_firma(tipo_evento),
    }


# ─────────────────────────────────────────────────────────
# EJEMPLO DE USO
# ─────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("═" * 70)
    print("  PLANTILLAS v2 — Documento integrado con clasificador")
    print("═" * 70)

    doc = construir_documento_v2(
        tipo_evento          = "tardanza",
        medida_disciplinaria = "llamado_escrito",
        confianza_modelo     = 0.92,
        nombre_trabajador    = "Juan Carlos Pérez González",
        cargo                = "Operario de Producción",
        frecuencia           = 3,
        reincidencia         = False,
        justificacion        = False,
        impacto              = 2,
        evidencia            = True,
        historial_llamados   = 0,
        ciudad               = "Quito",
        seed                 = 42,
    )

    print(doc)
