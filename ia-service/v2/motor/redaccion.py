"""
MOTOR DE REDACCIÓN SEMÁNTICA FORMAL
=====================================
Genera texto administrativo formal a partir de DATOS ESTRUCTURADOS.

PRINCIPIOS DE DISEÑO:
  ✔ NUNCA copia texto libre del usuario
  ✔ Genera redacción a partir de variables tipadas (tipo_evento, frecuencia, etc.)
  ✔ Lenguaje administrativo formal y neutro
  ✔ Varía la redacción con múltiples plantillas por tipo de evento
  ✔ Considera nivel de gravedad para ajustar el tono

FLUJO:
  Datos estructurados → selección de plantilla → interpolación → texto formal

NO usa GPT-2 ni ningún modelo generativo como núcleo.
"""

import random
from typing import Optional


# ─────────────────────────────────────────────────────────
# PLANTILLAS DE REDACCIÓN POR TIPO DE EVENTO
# Variables disponibles en las plantillas:
#   {nombre}     - nombre del trabajador (apellido o nombre completo)
#   {cargo}      - cargo del trabajador
#   {frecuencia} - número de ocurrencias
#   {impacto_txt} - descripción del impacto
#   {periodo}    - período temporal
# ─────────────────────────────────────────────────────────

# Plantillas para casos SIN justificación (el trabajador no justificó la falta)
_PLANTILLAS_HECHOS: dict[str, list[str]] = {

    "tardanza": [
        (
            "Se ha verificado que {nombre}, en su calidad de {cargo}, "
            "ha incurrido en {frecuencia} llegada(s) tardía(s) durante el período "
            "de evaluación, sin que mediara comunicación previa a su jefatura "
            "ni justificación posterior documentada."
        ),
        (
            "Mediante los registros de control de asistencia del sistema interno, "
            "se ha constatado que {nombre}, quien desempeña el cargo de {cargo}, "
            "registró {frecuencia} ingreso(s) fuera del horario establecido, "
            "sin presentar justificación válida ante el Departamento de Recursos Humanos."
        ),
        (
            "Los registros de asistencia evidencian que {nombre}, {cargo} de esta empresa, "
            "incurrió en {frecuencia} tardanza(s) reiterada(s), "
            "incumpliendo el horario de trabajo establecido en el contrato laboral "
            "y en el Reglamento Interno de la empresa, sin haber comunicado ni justificado "
            "oportunamente dicho comportamiento."
        ),
    ],

    "ausencia": [
        (
            "Se ha constatado que {nombre}, quien desempeña el cargo de {cargo}, "
            "no se presentó a cumplir con su jornada laboral en {frecuencia} ocasión(es), "
            "sin que haya mediado comunicación previa, licencia médica "
            "ni documentación justificatoria ante la empresa."
        ),
        (
            "Mediante la verificación de los registros de asistencia, "
            "se evidencia que {nombre}, {cargo}, registró {frecuencia} ausencia(s) "
            "a su puesto de trabajo, sin haber notificado a su supervisor inmediato "
            "ni acreditado motivo válido alguno."
        ),
        (
            "Los controles de asistencia de la empresa confirman que {nombre}, "
            "en su cargo de {cargo}, no concurrió a laborar en {frecuencia} jornada(s) "
            "de trabajo, incumpliendo su obligación contractual de asistencia, "
            "sin presentar certificado médico ni justificación aceptable."
        ),
    ],

    "seguridad": [
        (
            "Se ha constatado que {nombre}, {cargo}, incurrió en {frecuencia} "
            "infracción(es) a las normas de seguridad industrial establecidas "
            "por la empresa, comprometiendo su integridad física y la de sus compañeros "
            "de trabajo mediante el incumplimiento de los procedimientos y protocolos "
            "de seguridad obligatorios."
        ),
        (
            "El Departamento de Prevención de Riesgos verificó que {nombre}, "
            "quien ocupa el cargo de {cargo}, incumplió en {frecuencia} oportunidad(es) "
            "las normas de seguridad y el uso obligatorio de equipos de protección personal (EPP), "
            "poniendo en riesgo la seguridad del entorno laboral."
        ),
        (
            "A través de la supervisión de campo, se determinó que {nombre}, {cargo}, "
            "en {frecuencia} ocasión(es) omitió el cumplimiento de los protocolos "
            "de seguridad laboral vigentes en la empresa, incluyendo el uso de elementos "
            "de protección personal y los procedimientos de trabajo seguro establecidos."
        ),
    ],

    "actitud": [
        (
            "Se ha verificado que {nombre}, {cargo}, mantuvo en {frecuencia} "
            "oportunidad(es) una conducta irrespetuosa e inapropiada en el entorno laboral, "
            "afectando el clima organizacional y vulnerando las normas de convivencia "
            "establecidas en el Reglamento Interno de la empresa."
        ),
        (
            "Luego de recibir el reporte correspondiente y verificar los hechos, "
            "se constató que {nombre}, quien ejerce el cargo de {cargo}, "
            "exhibió en {frecuencia} ocasión(es) un comportamiento que no se ajusta "
            "a los estándares de conducta profesional y respeto mutuo exigidos "
            "por la empresa en su Reglamento Interno."
        ),
        (
            "Los antecedentes recopilados por la jefatura directa confirman que {nombre}, "
            "{cargo}, protagonizó en {frecuencia} situación(es) conductas contrarias "
            "al buen trato, la colaboración y el respeto que deben regir las relaciones "
            "laborales dentro de las instalaciones de la empresa."
        ),
    ],

    "incumplimiento": [
        (
            "Se ha constatado que {nombre}, quien se desempeña como {cargo}, "
            "ha incumplido en {frecuencia} ocasión(es) las obligaciones establecidas "
            "en su contrato individual de trabajo y en el Reglamento Interno de la empresa, "
            "sin que medie justificación válida para dicho incumplimiento."
        ),
        (
            "Mediante la supervisión realizada por la jefatura correspondiente, "
            "se verificó que {nombre}, {cargo}, dejó de cumplir en {frecuencia} "
            "oportunidad(es) con las funciones y responsabilidades asignadas a su cargo, "
            "contraviniendo sus obligaciones contractuales."
        ),
        (
            "Los registros e informes de supervisión evidencian que {nombre}, "
            "en su calidad de {cargo}, incurrió en {frecuencia} incumplimiento(s) "
            "a sus obligaciones laborales, tanto contractuales como reglamentarias, "
            "sin presentar descargo ni justificación ante la empresa."
        ),
    ],
}

# Plantillas para casos CON justificación verificada.
# No contienen frases de "sin justificación" en el cuerpo principal.
_PLANTILLAS_HECHOS_JUSTIFICADA: dict[str, list[str]] = {

    "tardanza": [
        (
            "Se ha verificado que {nombre}, en su calidad de {cargo}, "
            "registró {frecuencia} llegada(s) tardía(s) durante el período de evaluación. "
            "El trabajador presentó documentación de respaldo ante el Departamento "
            "de Recursos Humanos; no obstante, la situación requiere ser formalizada "
            "conforme al procedimiento disciplinario interno."
        ),
        (
            "Mediante los registros de control de asistencia, se constató que {nombre}, "
            "quien desempeña el cargo de {cargo}, registró {frecuencia} ingreso(s) "
            "fuera del horario establecido. El trabajador acreditó justificación "
            "para el evento; sin embargo, el incumplimiento del horario debe quedar "
            "documentado formalmente según lo establece el Reglamento Interno."
        ),
        (
            "Los registros de asistencia evidencian que {nombre}, {cargo} de esta empresa, "
            "incurrió en {frecuencia} tardanza(s) durante el período evaluado. "
            "Si bien el trabajador presentó justificación ante su jefatura, "
            "el hecho debe registrarse conforme a los procedimientos internos "
            "establecidos por el Reglamento de la empresa."
        ),
    ],

    "ausencia": [
        (
            "Se ha constatado que {nombre}, quien desempeña el cargo de {cargo}, "
            "no se presentó a cumplir con su jornada laboral en {frecuencia} ocasión(es). "
            "El trabajador presentó la documentación correspondiente; sin embargo, "
            "la inasistencia debe quedar registrada formalmente en su expediente "
            "conforme a lo establecido en el Reglamento Interno."
        ),
        (
            "Mediante la verificación de los registros de asistencia, se evidencia que "
            "{nombre}, {cargo}, registró {frecuencia} ausencia(s) a su puesto de trabajo. "
            "El trabajador acreditó la causa mediante documentación de respaldo, "
            "la cual ha sido recibida y evaluada por el Departamento de Recursos Humanos."
        ),
        (
            "Los controles de asistencia de la empresa confirman que {nombre}, "
            "en su cargo de {cargo}, no concurrió a laborar en {frecuencia} jornada(s). "
            "El trabajador presentó certificación ante la empresa, "
            "la cual queda incorporada al expediente para los efectos correspondientes."
        ),
    ],

    "seguridad": [
        (
            "Se ha constatado que {nombre}, {cargo}, incurrió en {frecuencia} "
            "infracción(es) a las normas de seguridad industrial establecidas "
            "por la empresa. La situación ha sido reportada formalmente y debe "
            "documentarse en el expediente del trabajador como parte del "
            "seguimiento de cumplimiento de protocolos."
        ),
        (
            "El Departamento de Prevención de Riesgos verificó que {nombre}, "
            "quien ocupa el cargo de {cargo}, incumplió en {frecuencia} oportunidad(es) "
            "los procedimientos de seguridad vigentes. El trabajador tomó conocimiento "
            "de la situación y el hecho queda registrado conforme a los "
            "protocolos de seguridad industrial de la empresa."
        ),
    ],

    "actitud": [
        (
            "Se ha verificado que {nombre}, {cargo}, incurrió en {frecuencia} "
            "situación(es) de conducta que no se ajustan a los estándares "
            "de convivencia laboral establecidos en el Reglamento Interno. "
            "El trabajador ha sido notificado y la situación queda "
            "documentada formalmente en su expediente."
        ),
        (
            "Luego de verificar los antecedentes correspondientes, se constató "
            "que {nombre}, quien ejerce el cargo de {cargo}, protagonizó "
            "en {frecuencia} ocasión(es) una situación que requiere ser "
            "registrada formalmente conforme a los procedimientos internos."
        ),
    ],

    "incumplimiento": [
        (
            "Se ha constatado que {nombre}, quien se desempeña como {cargo}, "
            "ha incurrido en {frecuencia} ocasión(es) en situaciones que se "
            "apartan de las obligaciones establecidas en su contrato individual "
            "de trabajo. El trabajador ha presentado sus descargos, los cuales "
            "quedan incorporados al expediente para los efectos que correspondan."
        ),
        (
            "Mediante la supervisión correspondiente, se verificó que {nombre}, "
            "{cargo}, registró {frecuencia} situación(es) de incumplimiento "
            "a sus funciones asignadas. La situación debe documentarse conforme "
            "al procedimiento disciplinario establecido por la empresa."
        ),
    ],
}

# ─────────────────────────────────────────────────────────
# PÁRRAFOS DE CONTEXTO ADICIONAL
# Se añaden según las variables estructurales del caso
# ─────────────────────────────────────────────────────────

_PARRAFO_REINCIDENCIA = (
    "Es importante señalar que el trabajador registra antecedentes previos "
    "por infracciones similares, lo cual califica la presente situación "
    "como reincidencia, circunstancia que agrava la sanción aplicable."
)

_PARRAFO_SIN_JUSTIFICACION = (
    "A la fecha de emisión del presente documento, el trabajador "
    "no ha presentado justificación, descargo ni documentación alguna "
    "que explique o ampare la conducta objeto de sanción."
)

_PARRAFO_CON_JUSTIFICACION = (
    "El trabajador presentó documentación justificatoria, la cual ha sido "
    "recibida y evaluada por el Departamento de Recursos Humanos. "
    "La emisión del presente documento obedece al procedimiento formal "
    "de registro que debe seguirse independientemente de la justificación, "
    "a fin de mantener el expediente disciplinario completo y actualizado."
)

_PARRAFO_IMPACTO = {
    1: (
        "Si bien el impacto operacional inmediato ha sido reducido, "
        "la acumulación de este tipo de conductas genera perjuicio "
        "a la organización del trabajo y al equipo."
    ),
    2: (
        "La conducta descrita ha generado un impacto operacional "
        "de nivel moderado en el área de trabajo, afectando "
        "la productividad y la normal ejecución de las tareas asignadas."
    ),
    3: (
        "La conducta descrita ha generado un impacto operacional "
        "significativo, afectando directamente la continuidad "
        "y calidad del servicio prestado por el área respectiva."
    ),
}

_PARRAFO_CON_EVIDENCIA = (
    "Los hechos descritos se encuentran debidamente documentados "
    "mediante los registros internos de la empresa, los cuales "
    "obran en el expediente del trabajador."
)

_PARRAFO_HISTORIAL = {
    "bajo":  "",  # 0-1 llamados previos: no se menciona
    "medio": (
        "El expediente del trabajador registra antecedentes disciplinarios previos, "
        "lo que refleja una conducta que no ha mostrado corrección "
        "a pesar de las notificaciones anteriores."
    ),
    "alto": (
        "El historial disciplinario del trabajador muestra múltiples notificaciones "
        "previas sin que se haya producido una corrección efectiva de conducta, "
        "lo que refuerza la gravedad de la presente situación."
    ),
}


# ─────────────────────────────────────────────────────────
# FUNCIONES AUXILIARES
# ─────────────────────────────────────────────────────────

def _nivel_historial(historial: int) -> str:
    if historial <= 1:
        return "bajo"
    elif historial <= 3:
        return "medio"
    else:
        return "alto"


def _extraer_apellido(nombre_completo: str) -> str:
    """Extrae el primer apellido para el cuerpo del texto (más formal)."""
    partes = nombre_completo.strip().split()
    # Si tiene al menos 2 partes, el segundo elemento es el primer apellido
    if len(partes) >= 2:
        return partes[-1]
    return nombre_completo


def _nombre_referencia(nombre_completo: str, cargo: str) -> str:
    """
    Genera la referencia formal del trabajador.
    Formato: 'el señor/la señora [Apellido]' no se usa aquí;
    en el cuerpo se usa solo apellido para naturalidad.
    """
    return f"{nombre_completo}"


# ─────────────────────────────────────────────────────────
# FUNCIÓN PRINCIPAL DE REDACCIÓN
# ─────────────────────────────────────────────────────────

def redactar_hechos(
    tipo_evento: str,
    frecuencia: int,
    nombre_trabajador: str,
    cargo: str,
    reincidencia: bool = False,
    justificacion: bool = False,
    impacto: int = 2,
    evidencia: bool = False,
    historial_llamados: int = 0,
    seed: Optional[int] = None,
) -> str:
    """
    Genera la sección HECHOS del documento de llamado de atención
    a partir de datos estructurados.

    IMPORTANTE: No recibe ni usa el texto libre del usuario.
    Todo el texto generado proviene de plantillas controladas.

    Args:
        tipo_evento:       Tipo de falta (tardanza, ausencia, seguridad, actitud, incumplimiento)
        frecuencia:        Número de veces ocurrida la infracción
        nombre_trabajador: Nombre completo del trabajador
        cargo:             Cargo del trabajador
        reincidencia:      Si ya tuvo sanción previa
        justificacion:     Si presentó justificación válida
        impacto:           Nivel de impacto (1=bajo, 2=medio, 3=alto)
        evidencia:         Si existe evidencia documentada
        historial_llamados: Número de llamados previos en expediente
        seed:              Semilla opcional para reproducibilidad

    Returns:
        Texto formal de la sección HECHOS
    """
    if seed is not None:
        random.seed(seed)

    tipo = tipo_evento.lower().strip()

    # Seleccionar el conjunto de plantillas según si el trabajador justificó o no.
    # Esta es la corrección central: las plantillas SIN justificación contienen
    # frases como "sin presentar justificación"; las CON justificación no las tienen.
    if justificacion:
        banco = _PLANTILLAS_HECHOS_JUSTIFICADA
    else:
        banco = _PLANTILLAS_HECHOS

    plantillas = banco.get(tipo, banco.get("incumplimiento", _PLANTILLAS_HECHOS["incumplimiento"]))
    plantilla  = random.choice(plantillas)

    # Construir párrafo principal
    parrafo_principal = plantilla.format(
        nombre=nombre_trabajador,
        cargo=cargo,
        frecuencia=frecuencia,
        impacto_txt=_PARRAFO_IMPACTO.get(impacto, ""),
    )

    # Construir párrafos adicionales según contexto
    parrafos_adicionales = []

    # Evidencia documentada
    if evidencia:
        parrafos_adicionales.append(_PARRAFO_CON_EVIDENCIA)

    # Impacto operacional — solo se menciona si es medio o alto.
    # Para casos leves con justificación, omitir el párrafo de impacto
    # evita afirmar "impacto moderado" cuando el caso es menor.
    if impacto >= 2 or not justificacion:
        parrafo_impacto = _PARRAFO_IMPACTO.get(impacto, "")
        if parrafo_impacto:
            parrafos_adicionales.append(parrafo_impacto)

    # Justificación: agregar el párrafo correspondiente según la situación real.
    if justificacion:
        parrafos_adicionales.append(_PARRAFO_CON_JUSTIFICACION)
    else:
        parrafos_adicionales.append(_PARRAFO_SIN_JUSTIFICACION)

    # Historial — solo se menciona si hay antecedentes reales (medio o alto).
    # historial_llamados=0 → nivel "bajo" → parrafo vacío → no se añade nada.
    nivel_hist = _nivel_historial(historial_llamados)
    parrafo_hist = _PARRAFO_HISTORIAL.get(nivel_hist, "")
    if parrafo_hist:
        parrafos_adicionales.append(parrafo_hist)

    # Reincidencia — solo si fue detectada como verdadera.
    if reincidencia:
        parrafos_adicionales.append(_PARRAFO_REINCIDENCIA)

    # Unir todo
    partes = [parrafo_principal] + parrafos_adicionales
    texto_final = "\n\n".join(p for p in partes if p.strip())

    return texto_final


def redactar_instrucciones(tipo_evento: str, medida: str) -> str:
    """
    Genera el párrafo de instrucciones/exigencias al trabajador
    según el tipo de evento y la medida aplicada.
    """
    instrucciones = {
        "tardanza": (
            "Se exige al trabajador dar estricto cumplimiento al horario "
            "de trabajo establecido en su contrato laboral. Cualquier "
            "imprevisto que pudiera afectar su puntualidad deberá ser "
            "comunicado con anticipación a su jefatura directa."
        ),
        "ausencia": (
            "Se exige al trabajador comunicar oportunamente cualquier "
            "ausencia y acreditarla con la documentación correspondiente "
            "(certificado médico, permiso autorizado u otro medio idóneo). "
            "La ausencia no comunicada ni justificada se considera falta grave."
        ),
        "seguridad": (
            "Se exige el cumplimiento riguroso e irrestricto de todos "
            "los protocolos de seguridad industrial vigentes en la empresa, "
            "incluyendo el uso permanente de los equipos de protección "
            "personal asignados al cargo. La seguridad es responsabilidad "
            "compartida y su cumplimiento es innegociable."
        ),
        "actitud": (
            "Se exige mantener en todo momento un trato respetuoso y "
            "profesional hacia compañeros, supervisores y toda persona "
            "que forme parte del entorno laboral. La empresa garantiza "
            "un ambiente de trabajo libre de violencia, acoso y maltrato."
        ),
        "incumplimiento": (
            "Se exige dar cabal cumplimiento a todas las obligaciones "
            "establecidas en el contrato individual de trabajo, el "
            "Reglamento Interno de la empresa y las instrucciones "
            "impartidas por la jefatura respectiva."
        ),
    }
    tipo = tipo_evento.lower().strip()
    return instrucciones.get(tipo, instrucciones["incumplimiento"])


# ─────────────────────────────────────────────────────────
# EJEMPLO DE USO
# ─────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("═" * 70)
    print("  MOTOR DE REDACCIÓN SEMÁNTICA — PCA")
    print("  (Generación desde datos estructurados, sin copiar texto libre)")
    print("═" * 70)

    casos = [
        {
            "tipo_evento": "tardanza",
            "frecuencia": 3,
            "nombre_trabajador": "Juan Carlos Pérez González",
            "cargo": "Operario de Producción",
            "reincidencia": False,
            "justificacion": False,
            "impacto": 2,
            "evidencia": True,
            "historial_llamados": 0,
        },
        {
            "tipo_evento": "seguridad",
            "frecuencia": 1,
            "nombre_trabajador": "María José Muñoz Silva",
            "cargo": "Técnica en Construcción",
            "reincidencia": True,
            "justificacion": False,
            "impacto": 3,
            "evidencia": True,
            "historial_llamados": 2,
        },
        {
            "tipo_evento": "ausencia",
            "frecuencia": 2,
            "nombre_trabajador": "Pedro Luis Contreras Ramos",
            "cargo": "Bodeguero",
            "reincidencia": False,
            "justificacion": False,
            "impacto": 2,
            "evidencia": False,
            "historial_llamados": 1,
        },
    ]

    for i, caso in enumerate(casos, 1):
        print(f"\n{'─'*70}")
        print(f"  CASO {i}: {caso['tipo_evento'].upper()} — {caso['nombre_trabajador']}")
        print(f"{'─'*70}")
        texto = redactar_hechos(**caso, seed=i)
        print(texto)
        print(f"\n  [INSTRUCCIONES]")
        print(redactar_instrucciones(caso["tipo_evento"], "llamado_escrito"))
