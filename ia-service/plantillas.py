"""
Sistema de Plantillas y Reglas de Dominio
Versión Híbrida: Plantillas Fijas + GPT-2 para Hechos

ARQUITECTURA:
- Plantillas fijas definen estructura, normativa y sanciones
- GPT-2 SOLO se usa para redactar la sección de HECHOS
- Esto elimina alucinaciones normativas y mantiene formato exacto PCA
"""

from datetime import datetime
from typing import Dict, List

# ==============================================================================
# CONFIGURACIÓN DE NORMATIVAS POR TIPO DE FALTA
# ==============================================================================

NORMATIVAS = {
    "Llegadas tarde reiteradas": [
        "Artículo 47 del Código del Trabajo (Jornada máxima de trabajo)",
        "Artículo 24 del Reglamento Interno de Trabajo de PCA (Jornada Ordinaria)",
        "Contrato individual de trabajo, cláusula sobre jornada laboral y puntualidad"
    ],

    "Ausencia injustificada": [
        "Artículo 54 del Código del Trabajo (Pérdida de la remuneración por faltas injustificadas)",
        "Artículo 49 del Reglamento Interno de Trabajo de PCA (Faltas)",
        "Artículo 190 del Código del Trabajo (Falta de desahucio)",
        "Contrato individual de trabajo sobre obligación de asistencia"
    ],

    "Incumplimiento de normas de seguridad": [
        "Artículo 38 del Código del Trabajo (Riesgos provenientes del trabajo)",
        "Artículo 55 del Reglamento Interno de Trabajo de PCA (Medidas de Seguridad Industrial, Salud Ocupacional y Protección Ambiental)",
        "Artículo 56 del Reglamento Interno de Trabajo de PCA (Normas y órdenes de Seguridad Industrial)",
        "Obligaciones de uso de Equipos de Protección Personal (EPP)"
    ],

    "Actitud irrespetuosa": [
        "Artículo 8 del Código del Trabajo (Contrato individual de trabajo)",
        "Artículo 19 del Reglamento Interno de Trabajo de PCA (Contrato de Trabajo)",
        "Obligaciones de respeto y conducta profesional establecidas en el Reglamento Interno"
    ],

    "Incumplimiento de normas laborales": [
        "Artículo 2 del Código del Trabajo (Obligatoriedad del trabajo)",
        "Artículo 8 del Código del Trabajo (Contrato individual de trabajo)",
        "Artículo 43 del Reglamento Interno de Trabajo de PCA (Obligaciones del trabajador)",
        "Reglamento Interno de Trabajo de PCA"
    ]
}

# ==============================================================================
# TIPO DE INFRACCIÓN POR FALTA
# ==============================================================================

TIPO_INFRACCION = {
    "Llegadas tarde reiteradas": "constituye infracción a",
    "Ausencia injustificada": "configura infracción a",
    "Incumplimiento de normas de seguridad": "constituye infracción gravísima a",
    "Actitud irrespetuosa": "configura infracción grave a",
    "Incumplimiento de normas laborales": "constituye incumplimiento a"
}

# ==============================================================================
# MEDIDAS DISCIPLINARIAS
# ==============================================================================

MEDIDAS = {
    "Llegadas tarde reiteradas": {
        False: "LLAMADO DE ATENCIÓN POR ESCRITO",
        True: "AMONESTACIÓN ESCRITA CON ADVERTENCIA DE MEDIDAS MAYORES"
    },

    "Ausencia injustificada": {
        False: "LLAMADO DE ATENCIÓN POR ESCRITO",
        True: "AMONESTACIÓN GRAVE POR REINCIDENCIA"
    },

    "Incumplimiento de normas de seguridad": {
        False: "LLAMADO DE ATENCIÓN ESCRITO CON AMONESTACIÓN GRAVE",
        True: "AMONESTACIÓN GRAVÍSIMA POR REINCIDENCIA EN SEGURIDAD"
    },

    "Actitud irrespetuosa": {
        False: "LLAMADO DE ATENCIÓN POR ESCRITO",
        True: "AMONESTACIÓN POR CONDUCTA REITERADAMENTE INAPROPIADA"
    },

    "Incumplimiento de normas laborales": {
        False: "LLAMADO DE ATENCIÓN POR ESCRITO",
        True: "AMONESTACIÓN ESCRITA POR REINCIDENCIA"
    }
}

# ==============================================================================
# TEXTOS ADICIONALES POR TIPO DE FALTA
# ==============================================================================

TEXTO_MEDIDA = {
    "Llegadas tarde reiteradas": {
        False: """Se le notifica el presente {medida}, que quedará registrado en su expediente personal.

Le recordamos que la puntualidad es obligación contractual fundamental. La reiteración podrá ser sancionada con medidas de mayor gravedad.""",

        True: """Se le notifica el presente {medida}.

Esta es su SEGUNDA (o superior) notificación por el mismo motivo. La reiteración de este comportamiento podrá derivar en sanciones de mayor gravedad, incluyendo eventual término de contrato según lo establecido en el artículo 160 N°3 del Código del Trabajo."""
    },

    "Ausencia injustificada": {
        False: """Se le notifica el presente {medida}.

Según el artículo 160 N°3 del Código del Trabajo, el empleador puede terminar el contrato por inasistencias injustificadas de dos días seguidos, dos lunes en el mes, o tres días en igual período.""",

        True: """Se le notifica el presente {medida}.

Esta es su REINCIDENCIA en ausencias injustificadas. Le advertimos formalmente que la continuidad de esta conducta faculta a la empresa para aplicar las sanciones contempladas en el artículo 160 N°3 del Código del Trabajo, incluyendo el término de la relación laboral."""
    },

    "Incumplimiento de normas de seguridad": {
        False: """Se le notifica el presente {medida}.

Las normas de seguridad existen para proteger su vida e integridad física. Su incumplimiento pone en riesgo no solo su seguridad, sino también la de sus compañeros. Esta falta se considera de extrema gravedad.""",

        True: """Se le notifica el presente {medida}.

Esta es su REINCIDENCIA en incumplimiento de normas de seguridad. Dado el riesgo vital que esto implica, cualquier nueva infracción podrá ser sancionada con el término inmediato del contrato laboral conforme a la legislación vigente."""
    },

    "Actitud irrespetuosa": {
        False: """Se le notifica el presente {medida}.

La empresa exige un ambiente laboral basado en el respeto mutuo. Conductas irrespetuosas hacia compañeros o superiores no serán toleradas y podrán derivar en sanciones mayores.""",

        True: """Se le notifica el presente {medida}.

Esta es su REINCIDENCIA en conductas inapropiadas. La empresa no tolerará nuevas faltas de respeto. La continuidad de este comportamiento podrá ser causal de término de contrato según el artículo 160 N°1 letra b) del Código del Trabajo."""
    },

    "Incumplimiento de normas laborales": {
        False: """Se le notifica el presente {medida}, que quedará registrado en su expediente personal.

Se le exige cumplir estrictamente con las obligaciones establecidas en su contrato de trabajo y el Reglamento Interno.""",

        True: """Se le notifica el presente {medida}.

Esta es su REINCIDENCIA en incumplimiento de obligaciones contractuales. La empresa advierte que la continuidad de esta conducta podrá derivar en la aplicación de sanciones de mayor gravedad."""
    }
}

INSTRUCCIONES_ADICIONALES = {
    "Llegadas tarde reiteradas": "Se exige cumplir estrictamente con el horario establecido. Cualquier imprevisto debe comunicarse previamente.",

    "Ausencia injustificada": "Cualquier ausencia debe comunicarse oportunamente y justificarse con documentación correspondiente.",

    "Incumplimiento de normas de seguridad": "Se exige el cumplimiento estricto de todos los procedimientos de seguridad y uso obligatorio de elementos de protección personal.",

    "Actitud irrespetuosa": "Se exige mantener en todo momento un trato respetuoso hacia compañeros, superiores y subordinados.",

    "Incumplimiento de normas laborales": "Se exige cumplir con todas las obligaciones contractuales y reglamentarias establecidas."
}

FIRMA = {
    "Llegadas tarde reiteradas": "Departamento de Recursos Humanos",
    "Ausencia injustificada": "Recursos Humanos",
    "Incumplimiento de normas de seguridad": "Departamento de Prevención de Riesgos y Recursos Humanos",
    "Actitud irrespetuosa": "Gerencia de Recursos Humanos",
    "Incumplimiento de normas laborales": "Jefatura de Recursos Humanos"
}

# ==============================================================================
# PLANTILLA BASE
# ==============================================================================

PLANTILLA_BASE = """{ciudad}, {fecha}

{tratamiento} {nombre_trabajador}
Cargo: {cargo}

Presente

De nuestra consideración:

Por medio de la presente, nos dirigimos a usted para notificarle formalmente {motivo_inicial}.

HECHOS:
{hechos_redactados}

NORMATIVA APLICABLE:
Su conducta {tipo_infraccion}:
{normativa_listado}

MEDIDA DISCIPLINARIA:
{texto_medida}

{instrucciones_adicionales}

Tiene un plazo de 5 días hábiles para presentar descargos por escrito si lo estima conveniente.

Atentamente,

_______________________
{firma}
PCA - Proyectos y Construcciones Avanzadas"""

# ==============================================================================
# FUNCIÓN PRINCIPAL
# ==============================================================================

def construir_documento(
    tipo_falta: str,
    hechos_redactados: str,  # <- ESTO viene del modelo GPT-2
    nombre_trabajador: str,
    cargo: str,
    reincidencia: bool = False,
    ciudad: str = "Santiago"  # <- Configurable
) -> str:
    """
    Construye el documento completo usando plantilla fija + hechos generados por GPT-2

    Args:
        tipo_falta: Tipo de falta según catálogo
        hechos_redactados: Descripción de hechos GENERADA POR GPT-2
        nombre_trabajador: Nombre completo del trabajador
        cargo: Cargo del trabajador
        reincidencia: Si es reincidente o no
        ciudad: Ciudad donde se emite el documento (default: Santiago)

    Returns:
        Documento completo con formato PCA
    """

    # Fecha actual en español
    import locale
    try:
        locale.setlocale(locale.LC_TIME, 'es_ES.UTF-8')
    except:
        try:
            locale.setlocale(locale.LC_TIME, 'Spanish_Spain.1252')
        except:
            pass  # Si no puede setear español, usa default

    fecha_actual = datetime.now().strftime("%d de %B de %Y")

    # Tratamiento (Sr/Sra basado en nombre)
    tratamiento = "Señor" if determinar_genero(nombre_trabajador) == "M" else "Señora"

    # Obtener configuración según tipo de falta
    normativa = NORMATIVAS.get(tipo_falta, NORMATIVAS["Incumplimiento de normas laborales"])
    tipo_infr = TIPO_INFRACCION.get(tipo_falta, "constituye incumplimiento a")
    medida = MEDIDAS.get(tipo_falta, MEDIDAS["Incumplimiento de normas laborales"])[reincidencia]
    texto_med = TEXTO_MEDIDA.get(tipo_falta, TEXTO_MEDIDA["Incumplimiento de normas laborales"])[reincidencia]
    instrucciones = INSTRUCCIONES_ADICIONALES.get(tipo_falta, INSTRUCCIONES_ADICIONALES["Incumplimiento de normas laborales"])
    firma = FIRMA.get(tipo_falta, FIRMA["Incumplimiento de normas laborales"])

    # Motivo inicial
    motivo_inicial = obtener_motivo_inicial(tipo_falta)

    # Formatear texto de medida
    texto_med = texto_med.format(medida=medida)

    # Construir lista de normativa
    normativa_listado = "\n".join(f"- {norma}" for norma in normativa)

    # Construir documento completo
    documento = PLANTILLA_BASE.format(
        ciudad=ciudad,
        fecha=fecha_actual,
        tratamiento=tratamiento,
        nombre_trabajador=nombre_trabajador,
        cargo=cargo,
        motivo_inicial=motivo_inicial,
        hechos_redactados=hechos_redactados,
        tipo_infraccion=tipo_infr,
        normativa_listado=normativa_listado,
        texto_medida=texto_med,
        instrucciones_adicionales=instrucciones,
        firma=firma
    )

    return documento


def determinar_genero(nombre: str) -> str:
    """Intenta determinar género por nombre (simplificado)"""
    nombres_masculinos = ["juan", "carlos", "pedro", "jorge", "miguel", "diego", "sergio", "roberto", "francisco", "rodrigo"]
    nombres_femeninos = ["maría", "ana", "patricia", "carmen", "claudia", "mónica", "valeria", "lorena", "gabriela", "carolina"]

    primer_nombre = nombre.split()[0].lower()

    if any(nom in primer_nombre for nom in nombres_masculinos):
        return "M"
    elif any(nom in primer_nombre for nom in nombres_femeninos):
        return "F"

    # Por defecto
    return "M"


def obtener_motivo_inicial(tipo_falta: str) -> str:
    """Retorna el motivo inicial según tipo de falta"""
    motivos = {
        "Llegadas tarde reiteradas": "respecto a su incumplimiento reiterado del horario de trabajo establecido",
        "Ausencia injustificada": "respecto a su ausencia injustificada del trabajo",
        "Incumplimiento de normas de seguridad": "respecto a una situación de extrema gravedad relacionada con seguridad laboral",
        "Actitud irrespetuosa": "respecto a su conducta inapropiada en el ambiente laboral",
        "Incumplimiento de normas laborales": "respecto al incumplimiento de sus obligaciones contractuales"
    }

    return motivos.get(tipo_falta, "respecto a los hechos que se detallan a continuación")


# ==============================================================================
# EJEMPLO DE USO
# ==============================================================================

if __name__ == "__main__":
    # Ejemplo: GPT-2 genera SOLO los hechos
    hechos_del_modelo = """Durante el período del 3 al 10 de enero de 2026, se registraron 3 llegadas tarde:
- Día 03/01/2026: 39 minutos de retraso
- Día 04/01/2026: 28 minutos de retraso
- Día 05/01/2026: 19 minutos de retraso

Estas llegadas tardías no fueron comunicadas previamente ni justificadas posteriormente."""

    # Construir documento completo
    documento = construir_documento(
        tipo_falta="Llegadas tarde reiteradas",
        hechos_redactados=hechos_del_modelo,
        nombre_trabajador="Juan Pérez González",
        cargo="Operario",
        reincidencia=False
    )

    print(documento)
