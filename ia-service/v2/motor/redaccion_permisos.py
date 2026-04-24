"""
CRISP-DM — Fase 6: Deployment (Motor de redacción)
====================================================
Motor de generación de OBSERVACIONES FORMALES para el módulo de permisos.

No usa GPT-2 ni modelos generativos.
Usa plantillas semánticas parametrizadas con los datos del trabajador y
el resultado del clasificador ML.

Principio: texto controlado, coherente con normativa y con el contexto real.
"""

from __future__ import annotations
import random
from typing import Optional


# ─────────────────────────────────────────────────────────────────────────────
# PLANTILLAS POR SUGERENCIA
# ─────────────────────────────────────────────────────────────────────────────

_PLANTILLAS: dict[str, list[str]] = {

    "aprobar": [
        (
            "Se recomienda la APROBACIÓN de la solicitud de permiso presentada por {nombre} "
            "({cargo}), correspondiente a {dias} día(s) por concepto de {tipo_permiso}. "
            "La solicitud cuenta con respaldo documental {doc_status} y fue presentada con "
            "una anticipación de {anticipacion} día(s), cumpliendo con los requisitos "
            "establecidos en el Reglamento Interno. {analisis_mes} "
            "El comportamiento observado en el mes actual se considera dentro de los "
            "parámetros aceptables para la aprobación directa."
        ),
        (
            "El análisis del historial laboral de {nombre} ({cargo}) permite recomendar la "
            "APROBACIÓN de su solicitud de permiso por {tipo_permiso} durante {dias} día(s). "
            "Se verifica documentación de respaldo {doc_status} y anticipación adecuada "
            "({anticipacion} día(s)). {analisis_mes} "
            "No existen impedimentos administrativos que obstaculicen la aprobación "
            "ordinaria de esta solicitud."
        ),
        (
            "Revisada la solicitud de {nombre} en su cargo de {cargo}, correspondiente "
            "a un permiso por {tipo_permiso} de {dias} día(s) con documentación {doc_status} "
            "y tramitada con {anticipacion} día(s) de anticipación, el sistema recomienda "
            "su APROBACIÓN. {analisis_mes}"
        ),
    ],

    "aprobar_con_cargo_a_vacaciones": [
        (
            "Se recomienda el tratamiento de la solicitud de {nombre} ({cargo}) CON "
            "CARGO A VACACIONES, por {dias} día(s) correspondientes a permiso por "
            "{tipo_permiso}. La solicitud {doc_nota}. El trabajador dispone de un "
            "saldo vacacional de {saldo_vac} día(s), suficiente para cubrir los días "
            "solicitados. {analisis_mes} "
            "La modalidad de cargo a vacaciones se aplica conforme al Art. 23 del "
            "Reglamento Interno."
        ),
        (
            "Analizada la solicitud de permiso por {tipo_permiso} de {dias} día(s) "
            "presentada por {nombre} ({cargo}), se recomienda su aprobación CON CARGO "
            "A VACACIONES. {doc_nota}. Saldo vacacional disponible: {saldo_vac} día(s). "
            "{analisis_mes} "
            "Esta modalidad permite regularizar la ausencia sin afectar la remuneración "
            "ni generar descuentos disciplinarios."
        ),
        (
            "La solicitud de {nombre} para {dias} día(s) de permiso por {tipo_permiso} "
            "se recomienda aprobar en modalidad CON CARGO A VACACIONES. {doc_nota}. "
            "El saldo de {saldo_vac} día(s) de vacaciones disponibles cubre la "
            "solicitud según el Art. 69 CT y el Art. 51 del Reglamento PCA. "
            "{analisis_mes}"
        ),
    ],

    "revision_manual": [
        (
            "Se recomienda REVISIÓN MANUAL de la solicitud de {nombre} ({cargo}) "
            "por permiso de {dias} día(s) por {tipo_permiso}. {doc_nota}. "
            "{analisis_mes} "
            "Se recomienda que el responsable de TTHH evalúe el caso considerando "
            "el contexto específico del trabajador conforme al Art. 28 del Reglamento Interno."
        ),
        (
            "El sistema sugiere que la solicitud de {nombre} ({cargo}) pase a "
            "REVISIÓN MANUAL. {doc_nota}. {analisis_mes} "
            "Adicionalmente, se registran {permisos_previos} permiso(s) previo(s) en "
            "los últimos 90 días. Estos indicadores requieren evaluación directa por "
            "parte del Departamento de Talento Humano antes de emitir una resolución."
        ),
        (
            "La solicitud de {nombre} ({tipo_permiso}, {dias} día(s)) no permite una "
            "recomendación automática definitiva. {analisis_mes} "
            "Se registran además {permisos_previos} permiso(s) en 90 días. "
            "Se RECOMIENDA REVISIÓN MANUAL para que el área de TTHH valide la "
            "documentación presentada {doc_nota} y determine el tratamiento más "
            "adecuado según el Reglamento Interno PCA."
        ),
    ],

    "no_recomendable_aprobacion_automatica": [
        (
            "El sistema NO RECOMIENDA la aprobación automática de la solicitud de "
            "{nombre} ({cargo}) por permiso de {dias} día(s) por {tipo_permiso}. "
            "{analisis_mes} "
            "Se registran además {faltas} falta(s) injustificada(s) y {permisos_previos} "
            "permiso(s) en los últimos 90 días, indicadores que superan los umbrales "
            "de alerta definidos en el Reglamento Interno (Art. 30 y 31). {doc_nota}. "
            "Se recomienda revisión conjunta de TTHH y Gerencia antes de emitir resolución."
        ),
        (
            "{analisis_mes} "
            "Adicionalmente, se registran {faltas} falta(s) injustificada(s) y "
            "{permisos_previos} permiso(s) en 90 días, por lo que el sistema indica "
            "que la solicitud de {nombre} ({cargo}) por {tipo_permiso} NO ES APTA "
            "para aprobación automática. {doc_nota}. El caso debe derivarse a análisis "
            "por parte de TTHH conforme al Art. 172 numeral 1 CT y al Reglamento Interno PCA."
        ),
        (
            "El perfil de {nombre} ({cargo}) en el mes actual no permite recomendar "
            "la aprobación automática del permiso solicitado ({dias} día(s) por "
            "{tipo_permiso}). {analisis_mes} "
            "Con {faltas} falta(s) injustificada(s) y {permisos_previos} permisos "
            "previos en 90 días, se sugiere revisión obligatoria por Talento Humano "
            "y Gerencia antes de cualquier resolución administrativa. {doc_nota}."
        ),
    ],
}


# ─────────────────────────────────────────────────────────────────────────────
# GENERADOR DE OBSERVACIÓN
# ─────────────────────────────────────────────────────────────────────────────

def generar_observacion(
    sugerencia:             str,
    tipo_permiso:           str,
    nombre_trabajador:      str,
    cargo:                  str,
    dias_solicitados:       int,
    anticipacion_dias:      int,
    tiene_documento:        bool,
    asistencia_30dias:      int,
    atrasos_30dias:         int,
    faltas_injustificadas:  int,
    permisos_previos_90dias: int,
    saldo_vacaciones:       int,
    analisis_asistencia_mes: Optional[str] = None,
    seed:                   Optional[int] = None,
) -> str:
    """
    Genera una observación formal basada en el resultado del clasificador ML
    y los datos del trabajador.

    La observación se construye con plantillas parametrizadas — no hay
    generación libre de texto ni uso de modelos de lenguaje generativos.

    El campo `analisis_asistencia_mes` contiene el análisis de patrón de
    asistencia del mes actual, generado por Node.js con lógica prudente:
      - Si hay pocos datos: indica que no se puede establecer una tendencia.
      - Si hay suficientes datos: describe cronológicamente el patrón de atrasos.
    Esto evita conclusiones exageradas en fase inicial con pocos registros.

    Args:
        sugerencia: Resultado del clasificador ML
        tipo_permiso: Tipo de permiso solicitado
        nombre_trabajador: Nombre completo del trabajador
        cargo: Cargo del trabajador
        dias_solicitados: Días de permiso solicitados
        anticipacion_dias: Días de anticipación de la solicitud
        tiene_documento: Si el trabajador presentó respaldo documental
        asistencia_30dias: Días asistidos en el mes actual
        atrasos_30dias: Atrasos en el mes actual (entrada > 08:00)
        faltas_injustificadas: Faltas injustificadas en el mes actual
        permisos_previos_90dias: Permisos previos en los últimos 90 días
        saldo_vacaciones: Saldo de vacaciones disponible
        analisis_asistencia_mes: Análisis de patrón del mes actual (texto prudente)
        seed: Semilla para reproducibilidad (opcional)

    Returns:
        Texto de observación formal listo para mostrar
    """
    if seed is not None:
        random.seed(seed)

    plantillas = _PLANTILLAS.get(sugerencia, _PLANTILLAS["revision_manual"])
    plantilla  = random.choice(plantillas)

    # ── Construir frases de contexto ─────────────────────────────────────────
    doc_status = "suficiente" if tiene_documento else "pendiente o incompleta"
    doc_nota   = (
        "La documentación presentada es suficiente"
        if tiene_documento
        else "no se ha presentado respaldo documental completo"
    )

    # Análisis de patrón del mes actual.
    # Si viene desde Node.js se usa directamente (texto prudente).
    # Si no viene, se construye un texto de fallback con los datos numéricos.
    if analisis_asistencia_mes:
        analisis_mes = analisis_asistencia_mes.strip()
    elif asistencia_30dias < 3:
        analisis_mes = (
            f"En el mes actual se cuenta con {asistencia_30dias} registro(s) de asistencia, "
            f"lo cual no es suficiente para establecer un patrón de comportamiento consistente."
        )
    elif atrasos_30dias == 0:
        analisis_mes = (
            f"En el mes actual se registran {asistencia_30dias} día(s) de asistencia "
            f"sin atrasos detectados (hora base de referencia: 08:00)."
        )
    else:
        analisis_mes = (
            f"En el mes actual se registran {asistencia_30dias} día(s) de asistencia "
            f"con {atrasos_30dias} atraso(s) detectado(s) posterior a las 08:00."
        )

    observacion = plantilla.format(
        nombre           = nombre_trabajador,
        cargo            = cargo,
        dias             = dias_solicitados,
        tipo_permiso     = tipo_permiso.lower(),
        anticipacion     = anticipacion_dias,
        doc_status       = doc_status,
        doc_nota         = doc_nota,
        asistencia_30dias = asistencia_30dias,
        atrasos          = atrasos_30dias,
        faltas           = faltas_injustificadas,
        permisos_previos = permisos_previos_90dias,
        saldo_vac        = saldo_vacaciones,
        analisis_mes     = analisis_mes,
    )

    return observacion
