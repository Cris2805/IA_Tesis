"""
CRISP-DM — Fase 6: Deployment
================================
Router FastAPI para el módulo inteligente de PERMISOS LABORALES.

Se monta en la aplicación principal (app_v2.py) con prefijo /permisos.
Expone endpoints para:
  - Analizar una solicitud de permiso con su contexto laboral
  - Verificar el estado del servicio de permisos
  - Listar tipos de permiso válidos

Endpoint principal:
  POST /permisos/analizar-solicitud
  → Recibe datos de la solicitud + contexto del trabajador
  → Clasifica con Decision Tree / Random Forest
  → Genera observación formal
  → Retorna sugerencia + observación + normativa + metadata
"""

import os
import sys
import logging
from datetime import datetime
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, field_validator

# ── Ajustar paths para imports del módulo ────────────────────────────────────
BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR / "modelos"))
sys.path.insert(0, str(BASE_DIR / "motor"))

from clasificador_permisos import (
    cargar_modelo_permisos,
    predecir_permiso,
    MODEL_PATH as MODELO_PERMISOS_PKL,
    TIPOS_PERMISO,
)
from normativas_permisos import (
    obtener_normativa,
    obtener_descripcion_sugerencia,
)
from redaccion_permisos import generar_observacion

# ── Logging ──────────────────────────────────────────────────────────────────
logger = logging.getLogger(__name__)

# ── Estado global del modelo de permisos ─────────────────────────────────────
_artefacto_permisos = None  # Cargado en startup por app_v2.py


# ─────────────────────────────────────────────────────────────────────────────
# SCHEMAS PYDANTIC
# ─────────────────────────────────────────────────────────────────────────────

class EntradaAnalizarPermiso(BaseModel):
    """
    CRISP-DM Fase 2 — Data Understanding:
    Variables que el sistema necesita para analizar una solicitud.

    Bloque A: Datos de la solicitud
    Bloque B: Contexto laboral del trabajador (últimos 30/90 días)
    """
    # ── Bloque A: Datos de la solicitud ──────────────────────────────────────
    tipo_permiso: str = Field(
        ...,
        description="Tipo: personal | medico | familiar | calamidad | vacaciones | otros",
        examples=["personal"],
    )
    dias_solicitados: int = Field(
        ..., ge=1, le=30,
        description="Días hábiles de permiso solicitados",
        examples=[2],
    )
    anticipacion_dias: int = Field(
        0, ge=0, le=60,
        description="Días de anticipación con que se presentó la solicitud",
        examples=[2],
    )
    tiene_documento: bool = Field(
        False,
        description="¿El trabajador adjuntó respaldo documental?",
        examples=[False],
    )
    urgencia: int = Field(
        0, ge=0, le=2,
        description="Nivel de urgencia: 0=normal, 1=urgente, 2=emergencia",
        examples=[0],
    )
    motivo: Optional[str] = Field(
        None, max_length=500,
        description="Descripción del motivo (texto libre, opcional)",
    )

    # ── Bloque B: Contexto laboral del trabajador ─────────────────────────────
    asistencia_30dias: int = Field(
        ..., ge=0, le=31,
        description="Días asistidos en los últimos 30 días",
        examples=[26],
    )
    atrasos_30dias: int = Field(
        0, ge=0, le=31,
        description="Atrasos registrados en los últimos 30 días",
        examples=[2],
    )
    faltas_injustificadas_30dias: int = Field(
        0, ge=0, le=31,
        description="Faltas injustificadas en los últimos 30 días",
        examples=[0],
    )
    permisos_previos_90dias: int = Field(
        0, ge=0, le=30,
        description="Permisos tomados en los últimos 90 días",
        examples=[1],
    )
    dias_habiles_referencia: int = Field(
        30, ge=0, le=31,
        description="Días hábiles usados como denominador para tasa/índice",
        examples=[22],
    )
    saldo_vacaciones: int = Field(
        0, ge=0, le=60,
        description="Días de vacaciones disponibles",
        examples=[8],
    )

    # ── Datos del trabajador (para la observación) ────────────────────────────
    nombre_trabajador: str = Field(
        "Trabajador", min_length=2, max_length=100,
        description="Nombre completo del trabajador",
        examples=["María Fernanda López"],
    )
    cargo: str = Field(
        "Empleado", min_length=2, max_length=80,
        description="Cargo del trabajador",
        examples=["Asistente Administrativa"],
    )
    id_permiso: Optional[int] = Field(
        None,
        description="ID del permiso en la BD (para registro)",
    )
    id_usuario: Optional[int] = Field(
        None,
        description="ID del usuario en la BD (para registro)",
    )
    # Análisis de patrón de asistencia del mes actual generado por Node.js.
    # Texto prudente que describe si hay suficientes datos y qué patrón se observa.
    analisis_asistencia_mes: Optional[str] = Field(
        None,
        max_length=800,
        description=(
            "Análisis de patrón de asistencia del mes actual. "
            "Texto generado por Node.js con lógica prudente: "
            "pocos datos → sin conclusión, datos suficientes → patrón cronológico."
        ),
    )

    @field_validator("tipo_permiso")
    @classmethod
    def validar_tipo(cls, v: str) -> str:
        v_lower = v.lower().strip()
        if v_lower not in TIPOS_PERMISO:
            raise ValueError(
                f"tipo_permiso '{v}' no válido. "
                f"Valores aceptados: {TIPOS_PERMISO}"
            )
        return v_lower


class ResultadoAnalisisPermiso(BaseModel):
    """Respuesta del análisis de permiso con IA."""
    success:          bool
    sugerencia:       Optional[str]  = None
    observacion:      Optional[str]  = None
    clasificacion:    Optional[dict] = None
    normativa:        Optional[list] = None
    indicadores:      Optional[dict] = None
    metadata:         Optional[dict] = None
    error:            Optional[str]  = None


# ─────────────────────────────────────────────────────────────────────────────
# ROUTER
# ─────────────────────────────────────────────────────────────────────────────

router = APIRouter(
    prefix="/permisos",
    tags=["Permisos IA"],
)


def _cargar_modelo_si_necesario():
    """Carga el modelo de permisos de forma lazy si no está en memoria."""
    global _artefacto_permisos
    if _artefacto_permisos is not None:
        return True
    if os.path.exists(MODELO_PERMISOS_PKL):
        try:
            _artefacto_permisos = cargar_modelo_permisos(MODELO_PERMISOS_PKL)
            logger.info(f"[Permisos] Modelo cargado: {_artefacto_permisos.get('version', '?')}")
            return True
        except Exception as e:
            logger.error(f"[Permisos] Error al cargar modelo: {e}")
            return False
    return False


@router.get("/health", summary="Estado del servicio de permisos")
async def health_permisos():
    """Verifica si el modelo de permisos está disponible."""
    cargado = _cargar_modelo_si_necesario()
    return {
        "status":          "healthy" if cargado else "degraded",
        "modelo_cargado":  cargado,
        "modelo_path":     MODELO_PERMISOS_PKL,
        "timestamp":       datetime.now().isoformat(),
        "version":         "1.0-permisos",
        "instrucciones":   (
            "Ejecuta: python modelos/clasificador_permisos.py"
            if not cargado else None
        ),
    }


@router.get("/tipos-permiso", summary="Lista tipos de permiso válidos")
async def tipos_permiso():
    """Retorna los tipos de permiso aceptados por el clasificador."""
    return {
        "tipos_permiso": TIPOS_PERMISO,
        "descripcion": {
            "personal":    "Permiso personal sin categoría específica",
            "medico":      "Permiso por enfermedad o consulta médica",
            "familiar":    "Permiso por evento familiar (nacimiento, fallecimiento, etc.)",
            "calamidad":   "Permiso por calamidad doméstica",
            "vacaciones":  "Solicitud de vacaciones programadas",
            "otros":       "Otros tipos no contemplados en las categorías anteriores",
        },
    }


@router.post(
    "/analizar-solicitud",
    response_model=ResultadoAnalisisPermiso,
    summary="Analizar solicitud de permiso con IA",
)
async def analizar_solicitud(entrada: EntradaAnalizarPermiso):
    """
    **Endpoint principal del módulo de permisos inteligente.**

    Analiza una solicitud de permiso considerando:
    - Datos de la solicitud (tipo, días, documento, urgencia)
    - Contexto laboral reciente (asistencias, atrasos, faltas, vacaciones)

    Pipeline interno (CRISP-DM Fase 6 — Deployment):
      1. Clasificación ML → sugerencia administrativa
      2. Generación de observación formal (plantillas parametrizadas)
      3. Normativa controlada → artículos legales aplicables
      4. Construcción de respuesta estructurada

    La sugerencia es un apoyo a la toma de decisiones de TTHH.
    No reemplaza la resolución administrativa formal.
    """
    if not _cargar_modelo_si_necesario():
        raise HTTPException(
            status_code=503,
            detail=(
                "El modelo de permisos no está disponible. "
                "Ejecuta: python modelos/clasificador_permisos.py"
            ),
        )

    try:
        # ── 1. Preparar features para el clasificador ─────────────────────
        features = {
            "tipo_permiso":                entrada.tipo_permiso,
            "dias_solicitados":            entrada.dias_solicitados,
            "anticipacion_dias":           entrada.anticipacion_dias,
            "tiene_documento":             entrada.tiene_documento,
            "urgencia":                    entrada.urgencia,
            "asistencia_30dias":           entrada.asistencia_30dias,
            "atrasos_30dias":              entrada.atrasos_30dias,
            "faltas_injustificadas_30dias": entrada.faltas_injustificadas_30dias,
            "permisos_previos_90dias":     entrada.permisos_previos_90dias,
            "saldo_vacaciones":            entrada.saldo_vacaciones,
        }

        # ── 2. Clasificar con el modelo ML ────────────────────────────────
        pred      = predecir_permiso(_artefacto_permisos, features)
        sugerencia = pred["sugerencia"]
        confianza  = pred["confianza"]
        probs      = pred["probabilidades"]

        logger.info(
            f"[Permisos] tipo={entrada.tipo_permiso} | "
            f"sugerencia={sugerencia} | confianza={confianza:.2f} | "
            f"trabajador={entrada.nombre_trabajador}"
        )

        # ── 3. Generar observación formal ─────────────────────────────────
        observacion = generar_observacion(
            sugerencia              = sugerencia,
            tipo_permiso            = entrada.tipo_permiso,
            nombre_trabajador       = entrada.nombre_trabajador,
            cargo                   = entrada.cargo,
            dias_solicitados        = entrada.dias_solicitados,
            anticipacion_dias       = entrada.anticipacion_dias,
            tiene_documento         = entrada.tiene_documento,
            asistencia_30dias       = entrada.asistencia_30dias,
            atrasos_30dias          = entrada.atrasos_30dias,
            faltas_injustificadas   = entrada.faltas_injustificadas_30dias,
            permisos_previos_90dias = entrada.permisos_previos_90dias,
            saldo_vacaciones        = entrada.saldo_vacaciones,
            analisis_asistencia_mes = entrada.analisis_asistencia_mes,
        )

        # ── 4. Obtener normativa controlada ───────────────────────────────
        normativa = obtener_normativa(entrada.tipo_permiso, sugerencia)

        # ── 5. Metadata de la sugerencia ──────────────────────────────────
        desc_sugerencia = obtener_descripcion_sugerencia(sugerencia)

        # ── 6. Indicadores calculados ─────────────────────────────────────
        denominador_asistencia = float(max(1, entrada.dias_habiles_referencia))

        # Índice de puntualidad:
        #   (días con entrada - días con atraso) / días con entrada
        #   0 atrasos y 6 entradas → (6-0)/6 = 1.0 → 100%
        #   No depende de faltas (las faltas no son "impuntualidad")
        if entrada.asistencia_30dias > 0:
            indice_puntualidad = round(
                (entrada.asistencia_30dias - entrada.atrasos_30dias)
                / entrada.asistencia_30dias,
                3,
            )
        else:
            indice_puntualidad = 0.0

        # Tasa de asistencia:
        #   días con asistencia / días laborables del mes actual
        tasa_asistencia = round(
            min(1.0, entrada.asistencia_30dias / denominador_asistencia),
            3,
        )

        indicadores = {
            "indice_puntualidad":           max(0.0, min(1.0, indice_puntualidad)),
            "tasa_asistencia":              tasa_asistencia,
            "dias_habiles_referencia":      int(denominador_asistencia),
            "frecuencia_atrasos":           entrada.atrasos_30dias,
            "frecuencia_faltas":            entrada.faltas_injustificadas_30dias,
            "permisos_previos_90dias":      entrada.permisos_previos_90dias,
            "saldo_vacaciones_disponible":  entrada.saldo_vacaciones,
            "cubre_dias_solicitados":       entrada.saldo_vacaciones >= entrada.dias_solicitados,
        }

        # ── 7. Clasificación estructurada ─────────────────────────────────
        clasificacion = {
            "sugerencia":          sugerencia,
            "etiqueta":            desc_sugerencia["etiqueta"],
            "nivel":               desc_sugerencia["nivel"],
            "color":               desc_sugerencia["color"],
            "confianza":           round(confianza * 100, 2),
            "probabilidades":      {k: round(v * 100, 2) for k, v in probs.items()},
            "tipo_permiso":        entrada.tipo_permiso,
            "tiene_documento":     entrada.tiene_documento,
            "urgencia":            entrada.urgencia,
        }

        metadata = {
            "fecha_analisis":    datetime.now().isoformat(),
            "version":           "1.0-permisos",
            "modelo_tipo":       type(_artefacto_permisos["modelo"]).__name__,
            "features_usadas":   features,
            "pipeline": [
                "extraccion_contexto_laboral",
                "clasificacion_ml_permisos",
                "normativa_controlada_permisos",
                "redaccion_observacion_formal",
            ],
            "nota": (
                "Esta sugerencia es un apoyo a la toma de decisiones de TTHH. "
                "No reemplaza la resolución administrativa formal."
            ),
        }

        return ResultadoAnalisisPermiso(
            success       = True,
            sugerencia    = sugerencia,
            observacion   = observacion,
            clasificacion = clasificacion,
            normativa     = normativa,
            indicadores   = indicadores,
            metadata      = metadata,
        )

    except Exception as e:
        logger.error(f"[Permisos] Error en /analizar-solicitud: {e}")
        return ResultadoAnalisisPermiso(
            success=False,
            error=f"Error al analizar la solicitud: {str(e)}",
        )
