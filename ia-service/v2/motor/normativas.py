"""
SISTEMA NORMATIVO CONTROLADO
=============================
Mapeo FIJO y controlado entre:
  tipo_evento + medida_disciplinaria → artículos legales aplicables

PRINCIPIOS:
  ✔ No se inventan artículos: solo correspondencias verificadas
  ✔ Cada tipo de falta tiene sus artículos específicos
  ✔ La medida modula el texto de la sanción, no los artículos base
  ✔ Los artículos del Código del Trabajo Ecuador (CTE) son los vigentes

Fuentes normativas usadas:
  - Código del Trabajo del Ecuador (CTE)
  - Reglamento Interno de Trabajo de PCA
"""

from typing import Optional

# ─────────────────────────────────────────────────────────
# TABLA NORMATIVA POR TIPO DE EVENTO
# Estructura: tipo_evento → lista de artículos aplicables
# ─────────────────────────────────────────────────────────

NORMATIVA_POR_TIPO: dict[str, list[str]] = {

    "tardanza": [
        "Artículo 45 literal a) del Código del Trabajo: obligación del trabajador "
        "de ejecutar el trabajo en los términos del contrato y del reglamento interno.",
        "Artículo 24 del Reglamento Interno de Trabajo de PCA: "
        "Jornada Ordinaria y obligatoriedad de puntualidad.",
        "Artículo 47 del Código del Trabajo: jornada máxima de trabajo; "
        "el incumplimiento del horario constituye violación contractual.",
        "Contrato Individual de Trabajo, cláusula sobre jornada laboral y puntualidad.",
    ],

    "ausencia": [
        "Artículo 45 literal a) del Código del Trabajo: obligación de ejecutar "
        "el trabajo en los términos del contrato.",
        "Artículo 54 del Código del Trabajo: pérdida de la remuneración "
        "por faltas injustificadas.",
        "Artículo 49 del Reglamento Interno de Trabajo de PCA: Faltas "
        "y consecuencias de inasistencias sin justificación.",
        "Artículo 172 numeral 1 del Código del Trabajo: causales de visto bueno "
        "por inasistencias injustificadas de tres días en un mes.",
        "Contrato Individual de Trabajo, cláusula sobre obligación de asistencia.",
    ],

    "seguridad": [
        "Artículo 38 del Código del Trabajo: obligaciones del empleador "
        "y derechos del trabajador en materia de seguridad.",
        "Artículo 45 literal b) del Código del Trabajo: obligación de observar "
        "buena conducta y acatar las disposiciones del reglamento interno.",
        "Artículo 55 del Reglamento Interno de Trabajo de PCA: "
        "Medidas de Seguridad Industrial, Salud Ocupacional y Protección Ambiental.",
        "Artículo 56 del Reglamento Interno de Trabajo de PCA: "
        "Normas y órdenes de Seguridad Industrial de cumplimiento obligatorio.",
        "Obligaciones de uso de Equipos de Protección Personal (EPP) "
        "establecidas en el Sistema de Gestión de Seguridad y Salud Ocupacional de PCA.",
    ],

    "actitud": [
        "Artículo 45 literal b) del Código del Trabajo: obligación de observar "
        "buena conducta durante el trabajo.",
        "Artículo 19 del Reglamento Interno de Trabajo de PCA: "
        "Obligaciones de respeto y conducta profesional.",
        "Artículo 172 numeral 2 del Código del Trabajo: causales de visto bueno "
        "por injurias graves al empleador, sus representantes, familiares o compañeros.",
        "Artículo 46 literal f) del Código del Trabajo: "
        "prohibición de ejercer actividades distintas al trabajo durante la jornada.",
    ],

    "incumplimiento": [
        "Artículo 45 del Código del Trabajo: obligaciones del trabajador "
        "derivadas del contrato y del reglamento interno.",
        "Artículo 43 del Reglamento Interno de Trabajo de PCA: "
        "Obligaciones generales del trabajador.",
        "Artículo 8 del Código del Trabajo: el contrato individual de trabajo "
        "establece obligaciones de fiel cumplimiento.",
        "Artículo 46 del Código del Trabajo: prohibiciones al trabajador "
        "que constituyen causales de sanción disciplinaria.",
    ],
}

# ─────────────────────────────────────────────────────────
# DESCRIPCIÓN DE MEDIDAS DISCIPLINARIAS
# Textos estandarizados por nivel de gravedad
# ─────────────────────────────────────────────────────────

DESCRIPCION_MEDIDA: dict[str, dict] = {

    "advertencia": {
        "titulo":   "ADVERTENCIA VERBAL REGISTRADA",
        "texto":    (
            "Se le comunica la presente advertencia verbal, la cual quedará "
            "registrada en su expediente personal como primera notificación. "
            "Se le exige corregir de inmediato el comportamiento señalado."
        ),
        "advertencia": (
            "La reiteración de esta conducta derivará en medidas disciplinarias "
            "de mayor gravedad, de conformidad con el Reglamento Interno de PCA."
        ),
        "gravedad":  1,
    },

    "llamado_escrito": {
        "titulo":   "LLAMADO DE ATENCIÓN POR ESCRITO",
        "texto":    (
            "Se le notifica el presente LLAMADO DE ATENCIÓN POR ESCRITO, "
            "el cual quedará registrado en su expediente personal de manera permanente. "
            "Este documento constituye una medida disciplinaria formal conforme "
            "al Reglamento Interno de Trabajo de PCA."
        ),
        "advertencia": (
            "Se advierte que la reincidencia en este tipo de conducta facultará "
            "a la empresa para aplicar sanciones de mayor gravedad, incluyendo "
            "amonestaciones o la terminación del contrato laboral."
        ),
        "gravedad":  2,
    },

    "amonestacion": {
        "titulo":   "AMONESTACIÓN ESCRITA GRAVE",
        "texto":    (
            "Se le notifica la presente AMONESTACIÓN ESCRITA GRAVE, "
            "que quedará registrada en su expediente personal. "
            "Esta medida disciplinaria refleja la seriedad del incumplimiento "
            "verificado y la necesidad imperativa de su corrección inmediata."
        ),
        "advertencia": (
            "Se advierte formalmente que la continuación o reincidencia en "
            "este comportamiento habilitará a la empresa para iniciar el proceso "
            "de visto bueno o terminación del contrato laboral, de conformidad "
            "con el artículo 172 del Código del Trabajo."
        ),
        "gravedad":  3,
    },

    "amonestacion_grave": {
        "titulo":   "AMONESTACIÓN GRAVÍSIMA CON ADVERTENCIA DE DESVINCULACIÓN",
        "texto":    (
            "Se le notifica la presente AMONESTACIÓN GRAVÍSIMA, la cual quedará "
            "registrada en su expediente personal como antecedente disciplinario "
            "de máxima gravedad. Este documento constituye la última notificación "
            "formal antes de iniciar acciones legales de desvinculación."
        ),
        "advertencia": (
            "Se advierte de manera categórica que cualquier nueva infracción, "
            "independientemente de su naturaleza, dará lugar al inicio inmediato "
            "del trámite de visto bueno ante el Inspector de Trabajo competente, "
            "conforme a los artículos 172 y siguientes del Código del Trabajo."
        ),
        "gravedad":  4,
    },
}

# ─────────────────────────────────────────────────────────
# TIPO DE INFRACCIÓN POR EVENTO (lenguaje formal)
# ─────────────────────────────────────────────────────────

TIPO_INFRACCION: dict[str, str] = {
    "tardanza":       "constituye incumplimiento de la jornada laboral establecida en",
    "ausencia":       "configura inasistencia injustificada al trabajo, en contravención a",
    "seguridad":      "constituye infracción gravísima a las normas de seguridad industrial establecidas en",
    "actitud":        "configura conducta inapropiada e irrespetuosa en el entorno laboral, vulnerando",
    "incumplimiento": "constituye incumplimiento de las obligaciones contractuales y reglamentarias establecidas en",
}

# ─────────────────────────────────────────────────────────
# FIRMA POR TIPO (área responsable de la notificación)
# ─────────────────────────────────────────────────────────

FIRMA_RESPONSABLE: dict[str, str] = {
    "tardanza":       "Departamento de Recursos Humanos",
    "ausencia":       "Departamento de Recursos Humanos",
    "seguridad":      "Departamento de Prevención de Riesgos y Recursos Humanos",
    "actitud":        "Gerencia de Recursos Humanos",
    "incumplimiento": "Jefatura de Recursos Humanos",
}

# ─────────────────────────────────────────────────────────
# PLAZO DE DESCARGOS POR MEDIDA (en días hábiles)
# ─────────────────────────────────────────────────────────

PLAZO_DESCARGOS: dict[str, int] = {
    "advertencia":        3,
    "llamado_escrito":    5,
    "amonestacion":       5,
    "amonestacion_grave": 3,   # Menor plazo por urgencia
}

# ─────────────────────────────────────────────────────────
# FUNCIONES DE CONSULTA
# ─────────────────────────────────────────────────────────

def obtener_normativa(tipo_evento: str) -> list[str]:
    """
    Retorna la lista de artículos aplicables para el tipo de evento.
    Si el tipo no está en el catálogo, usa 'incumplimiento' como fallback seguro.
    """
    tipo = tipo_evento.lower().strip()
    return NORMATIVA_POR_TIPO.get(tipo, NORMATIVA_POR_TIPO["incumplimiento"])


def obtener_descripcion_medida(medida: str) -> dict:
    """Retorna el diccionario de descripción de la medida disciplinaria."""
    medida = medida.lower().strip()
    return DESCRIPCION_MEDIDA.get(medida, DESCRIPCION_MEDIDA["llamado_escrito"])


def obtener_tipo_infraccion(tipo_evento: str) -> str:
    """Retorna el texto formal de tipo de infracción."""
    tipo = tipo_evento.lower().strip()
    return TIPO_INFRACCION.get(tipo, TIPO_INFRACCION["incumplimiento"])


def obtener_firma(tipo_evento: str) -> str:
    """Retorna el área responsable de firmar el documento."""
    tipo = tipo_evento.lower().strip()
    return FIRMA_RESPONSABLE.get(tipo, FIRMA_RESPONSABLE["incumplimiento"])


def obtener_plazo_descargos(medida: str) -> int:
    """Retorna el plazo en días hábiles para presentar descargos."""
    medida = medida.lower().strip()
    return PLAZO_DESCARGOS.get(medida, 5)


def construir_normativa_listado(tipo_evento: str) -> str:
    """
    Construye el bloque de texto de normativa para insertar en el documento.
    Retorna string formateado con viñetas.
    """
    articulos = obtener_normativa(tipo_evento)
    return "\n".join(f"  • {art}" for art in articulos)


# ─────────────────────────────────────────────────────────
# EJEMPLO DE USO
# ─────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("═" * 65)
    print("  SISTEMA NORMATIVO CONTROLADO — PCA")
    print("═" * 65)

    for tipo in ["tardanza", "ausencia", "seguridad", "actitud", "incumplimiento"]:
        print(f"\n{'─'*65}")
        print(f"  TIPO: {tipo.upper()}")
        print(f"{'─'*65}")
        print(f"  Tipo infracción: {obtener_tipo_infraccion(tipo)}")
        print(f"  Firma:           {obtener_firma(tipo)}")
        print(f"  Normativa:")
        for art in obtener_normativa(tipo):
            print(f"    → {art[:80]}...")

    print(f"\n{'─'*65}")
    print("  MEDIDAS DISCIPLINARIAS:")
    print(f"{'─'*65}")
    for medida, datos in DESCRIPCION_MEDIDA.items():
        print(f"\n  [{datos['gravedad']}] {medida.upper()}")
        print(f"      Título: {datos['titulo']}")
        print(f"      Plazo:  {obtener_plazo_descargos(medida)} días hábiles")
