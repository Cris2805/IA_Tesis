"""
CRISP-DM — Fase 1: Business Understanding / Fase 2: Data Understanding
========================================================================
Normativas controladas para el módulo inteligente de PERMISOS.

El sistema consulta ESTA estructura fija — NO inventa artículos.
Cada sugerencia del clasificador ML mapea a artículos reales del:
  - Código del Trabajo del Ecuador (CT)
  - Reglamento Interno PCA — Proyectos y Construcciones Avanzadas

Principio: la IA sugiere, Talento Humano decide.
"""

from __future__ import annotations


# ─────────────────────────────────────────────────────────────────────────────
# NORMATIVA POR TIPO DE PERMISO
# (artículos que regulan cada categoría de ausencia)
# ─────────────────────────────────────────────────────────────────────────────

NORMATIVA_POR_TIPO: dict[str, list[str]] = {

    "medico": [
        "Art. 42 numeral 19 CT — Obligación del empleador de conceder permiso",
        "Art. 11 CT — Condiciones mínimas en caso de enfermedad o accidente",
        "Art. 33 Reglamento Interno PCA — Permisos por salud con certificado médico",
        "Art. 34 Reglamento Interno PCA — Presentación de certificado dentro de 24h",
        "Art. 37 Reglamento Interno PCA — Permiso máximo sin descuento con justificación médica",
        "IESS: Subsidio por enfermedad a partir del 4.° día (Art. 102 Ley de Seguridad Social)",
    ],

    "personal": [
        "Art. 42 numeral 19 CT — Facultad del empleador para conceder o negar permiso personal",
        "Art. 69 CT — Vacaciones anuales; posibilidad de adelanto",
        "Art. 21 Reglamento Interno PCA — Procedimiento para solicitud de permiso personal",
        "Art. 22 Reglamento Interno PCA — Anticipación mínima de 48 horas para permisos personales",
        "Art. 23 Reglamento Interno PCA — Cargo a vacaciones o descuento de remuneración",
    ],

    "familiar": [
        "Art. 153 CT — Licencia de paternidad (10 días calendario)",
        "Art. 154 CT — Licencia por fallecimiento de familiar hasta 2.° grado",
        "Art. 42 numeral 30 CT — Permiso por calamidad doméstica",
        "Art. 35 Reglamento Interno PCA — Permisos por eventos familiares con respaldo documental",
        "Art. 36 Reglamento Interno PCA — Plazo de presentación de documentos de respaldo",
    ],

    "calamidad": [
        "Art. 42 numeral 30 CT — Permiso por calamidad doméstica debidamente justificada",
        "Art. 154 CT — Fallecimiento de familiar en primer y segundo grado de consanguinidad",
        "Art. 38 Reglamento Interno PCA — Definición y alcance de calamidad doméstica",
        "Art. 39 Reglamento Interno PCA — Documentos que acreditan la calamidad",
        "Art. 40 Reglamento Interno PCA — Límite de días por calamidad: hasta 3 días hábiles",
    ],

    "vacaciones": [
        "Art. 69 CT — Derecho a 15 días de vacaciones anuales (sector privado)",
        "Art. 75 CT — Liquidación y acumulación de vacaciones no gozadas",
        "Art. 76 CT — Vacaciones no pueden compensarse en dinero (salvo excepciones)",
        "Art. 48 Reglamento Interno PCA — Procedimiento de solicitud de vacaciones (15 días anticipación)",
        "Art. 49 Reglamento Interno PCA — Calendario vacacional y aprobación por departamento",
        "Art. 50 Reglamento Interno PCA — Fraccionamiento de vacaciones previo acuerdo escrito",
    ],

    "otros": [
        "Art. 42 numeral 19 CT — Facultad general del empleador para permisos",
        "Art. 45 CT — Obligaciones del trabajador: puntualidad y comunicación oportuna",
        "Art. 25 Reglamento Interno PCA — Permisos no contemplados en categorías estándar",
        "Art. 26 Reglamento Interno PCA — Análisis caso a caso por parte de TTHH",
    ],
}


# ─────────────────────────────────────────────────────────────────────────────
# NORMATIVA ADICIONAL POR SUGERENCIA DEL CLASIFICADOR
# (artículos que justifican la recomendación del sistema)
# ─────────────────────────────────────────────────────────────────────────────

NORMATIVA_POR_SUGERENCIA: dict[str, list[str]] = {

    "aprobar": [
        "Art. 42 numeral 19 CT — El empleador está en condición de conceder el permiso",
        "Art. 45 literal g) CT — El trabajador cumplió con la comunicación oportuna",
        "Art. 27 Reglamento Interno PCA — Aprobación directa cuando se cumplen todos los requisitos",
    ],

    "aprobar_con_cargo_a_vacaciones": [
        "Art. 69 CT — Las vacaciones pueden anticiparse con acuerdo entre las partes",
        "Art. 75 CT — El saldo vacacional disponible cubre los días solicitados",
        "Art. 23 Reglamento Interno PCA — Cargo a vacaciones cuando no hay respaldo documental suficiente",
        "Art. 51 Reglamento Interno PCA — Descuento de días de vacaciones con autorización del trabajador",
    ],

    "revision_manual": [
        "Art. 45 CT — El trabajador debe justificar sus ausencias con documentos válidos",
        "Art. 172 numeral 1 CT — Inasistencia reiterada puede configurar causal de visto bueno",
        "Art. 28 Reglamento Interno PCA — TTHH puede solicitar información adicional antes de resolver",
        "Art. 29 Reglamento Interno PCA — Plazo de 48h para que el trabajador complete documentación",
    ],

    "no_recomendable_aprobacion_automatica": [
        "Art. 45 literal a) CT — Obligación del trabajador de cumplir puntualmente el horario",
        "Art. 172 numeral 1 CT — Faltas injustificadas reiteradas como causal de visto bueno",
        "Art. 54 CT — Descuento proporcional por ausencias injustificadas",
        "Art. 30 Reglamento Interno PCA — Historial de incumplimientos impide aprobación automática",
        "Art. 31 Reglamento Interno PCA — Caso debe ser revisado por Gerencia y TTHH conjuntamente",
    ],
}


# ─────────────────────────────────────────────────────────────────────────────
# FUNCIÓN PRINCIPAL
# ─────────────────────────────────────────────────────────────────────────────

def obtener_normativa(tipo_permiso: str, sugerencia: str) -> list[str]:
    """
    Retorna la lista unificada de artículos aplicables para una solicitud.

    Args:
        tipo_permiso: Categoría del permiso ('medico', 'personal', etc.)
        sugerencia:   Salida del clasificador ML

    Returns:
        Lista de artículos legales y reglamentarios aplicables (sin duplicados)
    """
    tipo_lower = tipo_permiso.lower().strip()
    sug_lower  = sugerencia.lower().strip()

    normas_tipo = NORMATIVA_POR_TIPO.get(tipo_lower, NORMATIVA_POR_TIPO["otros"])
    normas_sug  = NORMATIVA_POR_SUGERENCIA.get(sug_lower, [])

    # Combinar sin duplicados, manteniendo orden
    combinadas = list(normas_tipo)
    for n in normas_sug:
        if n not in combinadas:
            combinadas.append(n)

    return combinadas


def obtener_descripcion_sugerencia(sugerencia: str) -> dict:
    """Retorna metadata de la sugerencia para construir la respuesta JSON."""
    catalogo = {
        "aprobar": {
            "etiqueta":  "APROBACIÓN RECOMENDADA",
            "nivel":     1,
            "color":     "green",
            "icono":     "check-circle",
        },
        "aprobar_con_cargo_a_vacaciones": {
            "etiqueta":  "APROBACIÓN CON CARGO A VACACIONES",
            "nivel":     2,
            "color":     "blue",
            "icono":     "calendar",
        },
        "revision_manual": {
            "etiqueta":  "REQUIERE REVISIÓN MANUAL",
            "nivel":     3,
            "color":     "yellow",
            "icono":     "clock",
        },
        "no_recomendable_aprobacion_automatica": {
            "etiqueta":  "NO RECOMENDABLE PARA APROBACIÓN AUTOMÁTICA",
            "nivel":     4,
            "color":     "red",
            "icono":     "x-circle",
        },
    }
    return catalogo.get(sugerencia, catalogo["revision_manual"])
