"""
API v2 — SISTEMA DE LLAMADOS DE ATENCIÓN BASADO EN CLASIFICACIÓN ML
=====================================================================
Arquitectura CRISP-DM — Fase: Deployment

PIPELINE DE LA SOLICITUD:
  Entrada estructurada
    → Clasificador ML (Decision Tree / Random Forest)
    → medida_disciplinaria
    → Motor de normativas (artículos fijos)
    → Motor de redacción (texto formal)
    → Plantilla maestra
    → Documento final

DIFERENCIAS CON LA API ORIGINAL (v1):
  ✗ Eliminado: GPT-2 como modelo principal
  ✗ Eliminado: BLEU/ROUGE como métricas
  ✗ Eliminado: texto libre como fuente directa de redacción
  ✓ Añadido:   clasificador ML (sklearn)
  ✓ Añadido:   entrada estructurada con variables tipadas
  ✓ Añadido:   endpoint /clasificar para solo clasificar
  ✓ Añadido:   endpoint /generar para documento completo
  ✓ Añadido:   endpoint /reentrenar para actualizar el modelo
"""

import os
import sys
import logging
from datetime import datetime
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

# ── Ajustar paths para imports relativos ─────────────────
BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR / "modelos"))
sys.path.insert(0, str(BASE_DIR / "motor"))
sys.path.insert(0, str(BASE_DIR / "datos"))

from clasificador import (
    cargar_modelo_entrenado,
    predecir,
    MODEL_PATH as MODELO_PKL,
)
from plantillas_v2 import construir_documento_v2, construir_resumen_clasificacion

# ── Router de PERMISOS (módulo IA v2 — nuevo) ─────────────────────────────────
sys.path.insert(0, str(BASE_DIR))
from router_permisos import router as router_permisos

# ── Logging ──────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
)
logger = logging.getLogger(__name__)

# ── Estado global del modelo ─────────────────────────────
_artefacto_modelo = None   # Cargado en startup


# ─────────────────────────────────────────────────────────
# TIPOS DE EVENTOS VÁLIDOS
# ─────────────────────────────────────────────────────────

TIPOS_EVENTO_VALIDOS = {
    "tardanza":       "Llegadas tardías reiteradas al puesto de trabajo",
    "ausencia":       "Ausencia injustificada al trabajo",
    "seguridad":      "Incumplimiento de normas de seguridad industrial",
    "actitud":        "Conducta inapropiada o irrespetuosa en el trabajo",
    "incumplimiento": "Incumplimiento general de obligaciones contractuales",
}


# ─────────────────────────────────────────────────────────
# SCHEMAS DE ENTRADA
# ─────────────────────────────────────────────────────────

class EntradaClasificacion(BaseModel):
    """Variables estructuradas para la clasificación ML."""

    tipo_evento: str = Field(
        ...,
        description=(
            "Tipo de evento: tardanza | ausencia | seguridad | "
            "actitud | incumplimiento"
        ),
        examples=["tardanza"],
    )
    frecuencia: int = Field(
        ..., ge=1, le=20,
        description="Número de veces que ocurrió el evento (1-20)",
        examples=[3],
    )
    reincidencia: bool = Field(
        False,
        description="¿Ya tuvo una sanción previa por el mismo tipo de falta?",
        examples=[False],
    )
    justificacion: bool = Field(
        False,
        description="¿El trabajador presentó justificación válida?",
        examples=[False],
    )
    impacto: int = Field(
        2, ge=1, le=3,
        description="Nivel de impacto operacional (1=bajo, 2=medio, 3=alto)",
        examples=[2],
    )
    evidencia: bool = Field(
        True,
        description="¿Existe evidencia documentada del hecho?",
        examples=[True],
    )
    historial_llamados: int = Field(
        0, ge=0, le=10,
        description="Número de llamados de atención previos en el expediente",
        examples=[0],
    )

    @field_validator("tipo_evento")
    @classmethod
    def validar_tipo_evento(cls, v: str) -> str:
        v_lower = v.lower().strip()
        if v_lower not in TIPOS_EVENTO_VALIDOS:
            validos = list(TIPOS_EVENTO_VALIDOS.keys())
            raise ValueError(
                f"tipo_evento '{v}' no válido. "
                f"Valores aceptados: {validos}"
            )
        return v_lower


class EntradaGenerarDocumento(EntradaClasificacion):
    """Extiende la entrada de clasificación con datos del trabajador."""

    nombre_trabajador: str = Field(
        "Trabajador",
        min_length=3, max_length=100,
        description="Nombre completo del trabajador",
        examples=["Juan Carlos Pérez González"],
    )
    cargo: str = Field(
        "Empleado",
        min_length=3, max_length=80,
        description="Cargo del trabajador en la empresa",
        examples=["Operario de Producción"],
    )
    ciudad: str = Field(
        "Quito",
        min_length=2, max_length=50,
        description="Ciudad donde se emite el documento",
        examples=["Quito"],
    )

    @field_validator("nombre_trabajador")
    @classmethod
    def validar_nombre(cls, v: str) -> str:
        if not any(c.isalpha() for c in v):
            raise ValueError("El nombre debe contener letras.")
        return v.strip()

    @field_validator("cargo")
    @classmethod
    def validar_cargo(cls, v: str) -> str:
        if not any(c.isalpha() for c in v):
            raise ValueError("El cargo debe contener letras.")
        return v.strip()


# ─────────────────────────────────────────────────────────
# SCHEMAS DE SALIDA
# ─────────────────────────────────────────────────────────

class ResultadoClasificacion(BaseModel):
    success:               bool
    tipo_evento:           Optional[str]   = None
    medida_disciplinaria:  Optional[str]   = None
    titulo_medida:         Optional[str]   = None
    gravedad:              Optional[int]   = None
    confianza_pct:         Optional[float] = None
    probabilidades_pct:    Optional[dict]  = None
    normativa:             Optional[list]  = None
    error:                 Optional[str]   = None


class ResultadoDocumento(BaseModel):
    success:               bool
    documento:             Optional[str]   = None
    clasificacion:         Optional[dict]  = None
    metadata:              Optional[dict]  = None
    error:                 Optional[str]   = None


# ── Schema: entrada desde texto libre (compatibilidad con frontend) ───────────
class EntradaDesdeTexto(BaseModel):
    """
    Schema de compatibilidad con el frontend Angular.
    Acepta texto libre ('hechos') y extrae features automáticamente
    para alimentar el clasificador ML.
    """
    hechos: str = Field(
        ..., min_length=10, max_length=2000,
        description="Descripción libre del incidente laboral",
        examples=["El trabajador llegó tarde 3 veces sin justificar"],
    )
    nombre_trabajador: str = Field(
        "Trabajador", min_length=2, max_length=100,
        description="Nombre completo del trabajador",
        examples=["Juan Carlos Pérez González"],
    )
    cargo: str = Field(
        "Empleado", min_length=2, max_length=80,
        description="Cargo del trabajador",
        examples=["Operario de Producción"],
    )
    reincidencia: bool = Field(
        False,
        description="¿Ya tiene llamados de atención previos?",
    )
    ciudad: str = Field(
        "Quito", min_length=2, max_length=50,
        description="Ciudad de emisión del documento",
    )


# ─────────────────────────────────────────────────────────
# APLICACIÓN FASTAPI
# ─────────────────────────────────────────────────────────

app = FastAPI(
    title="API Llamados de Atención v2 — PCA",
    version="2.0.0",
    description=(
        "Sistema de generación de llamados de atención basado en "
        "clasificación ML (Decision Tree / Random Forest). "
        "Arquitectura CRISP-DM. Sin GPT-2."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Montar router de PERMISOS ─────────────────────────────────────────────────
app.include_router(router_permisos)


# ─────────────────────────────────────────────────────────
# STARTUP / SHUTDOWN
# ─────────────────────────────────────────────────────────

@app.on_event("startup")
async def startup():
    global _artefacto_modelo
    logger.info("Iniciando API v2...")

    modelo_path = MODELO_PKL
    if not os.path.exists(modelo_path):
        logger.warning(
            f"Modelo no encontrado en '{modelo_path}'. "
            "Ejecuta: python modelos/clasificador.py"
        )
        return

    try:
        _artefacto_modelo = cargar_modelo_entrenado(modelo_path)
        clases = _artefacto_modelo.get("clases", [])
        logger.info(f"Modelo cargado: {_artefacto_modelo.get('version', '?')} | Clases: {clases}")
    except Exception as e:
        logger.error(f"Error al cargar modelo: {e}")


# ─────────────────────────────────────────────────────────
# ENDPOINTS
# ─────────────────────────────────────────────────────────

@app.get("/", tags=["Info"])
async def root():
    return {
        "api":       "Llamados de Atención PCA — v2",
        "version":   "2.0.0",
        "modelo":    "Árbol de Decisión / Random Forest (sklearn)",
        "arquitectura": "Clasificación ML → Normativa → Redacción → Plantilla",
        "status":    "online",
        "modelo_cargado": _artefacto_modelo is not None,
        "docs":      "/docs",
    }


@app.get("/health", tags=["Info"])
async def health():
    return {
        "status":         "healthy" if _artefacto_modelo else "degraded",
        "modelo_cargado": _artefacto_modelo is not None,
        "timestamp":      datetime.now().isoformat(),
        "version_api":    "2.0.0",
    }


@app.get("/tipos-evento", tags=["Info"])
async def tipos_evento():
    """Lista los tipos de evento válidos con su descripción."""
    return {
        "tipos_evento": [
            {"clave": k, "descripcion": v}
            for k, v in TIPOS_EVENTO_VALIDOS.items()
        ]
    }


@app.post("/clasificar", response_model=ResultadoClasificacion, tags=["Clasificación"])
async def clasificar(entrada: EntradaClasificacion):
    """
    Clasifica el tipo de medida disciplinaria usando el modelo ML.

    Retorna la medida, confianza, probabilidades por clase y normativa aplicable.
    NO genera el documento completo (usar /generar para eso).
    """
    if _artefacto_modelo is None:
        raise HTTPException(
            status_code=503,
            detail=(
                "El modelo de clasificación no está disponible. "
                "Ejecuta: python modelos/clasificador.py"
            ),
        )

    try:
        pred = predecir(_artefacto_modelo, {
            "tipo_evento":        entrada.tipo_evento,
            "frecuencia":         entrada.frecuencia,
            "reincidencia":       entrada.reincidencia,
            "justificacion":      entrada.justificacion,
            "impacto":            entrada.impacto,
            "evidencia":          entrada.evidencia,
            "historial_llamados": entrada.historial_llamados,
        })

        resumen = construir_resumen_clasificacion(
            tipo_evento          = entrada.tipo_evento,
            medida_disciplinaria = pred["medida_disciplinaria"],
            confianza            = pred["confianza"],
            probabilidades       = pred["probabilidades"],
        )

        logger.info(
            f"Clasificado: tipo={entrada.tipo_evento} | "
            f"medida={pred['medida_disciplinaria']} | "
            f"confianza={pred['confianza']:.2f}"
        )

        return ResultadoClasificacion(
            success               = True,
            tipo_evento           = resumen["tipo_evento"],
            medida_disciplinaria  = resumen["medida_disciplinaria"],
            titulo_medida         = resumen["titulo_medida"],
            gravedad              = resumen["gravedad"],
            confianza_pct         = resumen["confianza"],
            probabilidades_pct    = resumen["probabilidades"],
            normativa             = resumen["normativa"],
        )

    except Exception as e:
        logger.error(f"Error en clasificación: {e}")
        return ResultadoClasificacion(
            success=False,
            error=f"Error al clasificar: {str(e)}",
        )


@app.post("/generar", response_model=ResultadoDocumento, tags=["Documento"])
async def generar_documento(entrada: EntradaGenerarDocumento):
    """
    Genera el documento completo de llamado de atención.

    Pipeline:
      1. Clasificación ML → medida_disciplinaria
      2. Normativa controlada → artículos legales
      3. Motor de redacción → hechos formales
      4. Plantilla → documento final
    """
    if _artefacto_modelo is None:
        raise HTTPException(
            status_code=503,
            detail="El modelo no está disponible. Ejecuta: python modelos/clasificador.py",
        )

    try:
        # ── 1. Clasificar ─────────────────────────────────
        pred = predecir(_artefacto_modelo, {
            "tipo_evento":        entrada.tipo_evento,
            "frecuencia":         entrada.frecuencia,
            "reincidencia":       entrada.reincidencia,
            "justificacion":      entrada.justificacion,
            "impacto":            entrada.impacto,
            "evidencia":          entrada.evidencia,
            "historial_llamados": entrada.historial_llamados,
        })

        medida      = pred["medida_disciplinaria"]
        confianza   = pred["confianza"]
        probs       = pred["probabilidades"]

        logger.info(
            f"Generando documento: tipo={entrada.tipo_evento} | "
            f"medida={medida} | trabajador={entrada.nombre_trabajador}"
        )

        # ── 2. Construir documento ─────────────────────────
        documento = construir_documento_v2(
            tipo_evento          = entrada.tipo_evento,
            medida_disciplinaria = medida,
            confianza_modelo     = confianza,
            nombre_trabajador    = entrada.nombre_trabajador,
            cargo                = entrada.cargo,
            frecuencia           = entrada.frecuencia,
            reincidencia         = entrada.reincidencia,
            justificacion        = entrada.justificacion,
            impacto              = entrada.impacto,
            evidencia            = entrada.evidencia,
            historial_llamados   = entrada.historial_llamados,
            ciudad               = entrada.ciudad,
        )

        # ── 3. Resumen de clasificación ───────────────────
        clasificacion = construir_resumen_clasificacion(
            tipo_evento          = entrada.tipo_evento,
            medida_disciplinaria = medida,
            confianza            = confianza,
            probabilidades       = probs,
        )

        metadata = {
            "fecha_generacion":    datetime.now().isoformat(),
            "version_api":         "2.0.0",
            "modelo_tipo":         type(_artefacto_modelo["modelo"]).__name__,
            "longitud_documento":  len(documento),
            "pipeline":            [
                "clasificacion_ml",
                "normativa_controlada",
                "redaccion_semantica",
                "plantilla_maestra",
            ],
        }

        return ResultadoDocumento(
            success       = True,
            documento     = documento,
            clasificacion = clasificacion,
            metadata      = metadata,
        )

    except Exception as e:
        logger.error(f"Error al generar documento: {e}")
        return ResultadoDocumento(
            success=False,
            error=f"Error al generar el documento: {str(e)}",
        )


@app.post("/generar-desde-texto", tags=["Documento"])
async def generar_desde_texto(entrada: EntradaDesdeTexto):
    """
    **Endpoint de compatibilidad con el frontend Angular.**

    Acepta texto libre (`hechos`) e información básica del trabajador.
    Internamente extrae features, clasifica con el modelo ML y genera
    el documento formal completo.

    Pipeline interno:
      1. Extracción de features desde texto libre (tipo_evento, frecuencia, etc.)
      2. Clasificación ML → medida_disciplinaria
      3. Normativa controlada → artículos legales
      4. Motor de redacción → hechos formales
      5. Plantilla → documento final

    **Nota**: La sección HECHOS del documento se genera con el motor
    de redacción semántica, NO copiando el texto libre del usuario.
    """
    if _artefacto_modelo is None:
        raise HTTPException(
            status_code=503,
            detail="El modelo no está disponible. Ejecuta: python modelos/clasificador.py",
        )

    try:
        # ── 1. Extraer features desde el texto libre ──────
        features = _extraer_features_de_texto(entrada.hechos, entrada.reincidencia)
        tipo     = features["tipo_evento"]

        logger.info(
            f"[desde-texto] hechos='{entrada.hechos[:60]}...' → "
            f"tipo={tipo} | freq={features['frecuencia']} | "
            f"reincidencia={features['reincidencia']}"
        )

        # ── 2. Clasificar ─────────────────────────────────
        pred      = predecir(_artefacto_modelo, features)
        medida    = pred["medida_disciplinaria"]
        confianza = pred["confianza"]
        probs     = pred["probabilidades"]

        logger.info(
            f"[desde-texto] medida={medida} | confianza={confianza:.2f} | "
            f"trabajador={entrada.nombre_trabajador}"
        )

        # ── 3. Construir documento ─────────────────────────
        documento = construir_documento_v2(
            tipo_evento          = tipo,
            medida_disciplinaria = medida,
            confianza_modelo     = confianza,
            nombre_trabajador    = entrada.nombre_trabajador,
            cargo                = entrada.cargo,
            frecuencia           = features["frecuencia"],
            reincidencia         = features["reincidencia"],
            justificacion        = features["justificacion"],
            impacto              = features["impacto"],
            evidencia            = features["evidencia"],
            historial_llamados   = features["historial_llamados"],
            ciudad               = entrada.ciudad,
        )

        # ── 4. Resumen de clasificación ───────────────────
        clasificacion = construir_resumen_clasificacion(
            tipo_evento          = tipo,
            medida_disciplinaria = medida,
            confianza            = confianza,
            probabilidades       = probs,
        )

        metadata = {
            "fecha_generacion":    datetime.now().isoformat(),
            "version_api":         "2.0.0",
            "modelo_tipo":         type(_artefacto_modelo["modelo"]).__name__,
            "longitud_documento":  len(documento),
            "features_extraidas":  features,
            "pipeline":            [
                "extraccion_features_texto",
                "clasificacion_ml",
                "normativa_controlada",
                "redaccion_semantica",
                "plantilla_maestra",
            ],
        }

        return ResultadoDocumento(
            success       = True,
            documento     = documento,
            clasificacion = clasificacion,
            metadata      = metadata,
        )

    except Exception as e:
        logger.error(f"Error en /generar-desde-texto: {e}")
        return ResultadoDocumento(
            success=False,
            error=f"Error al generar el documento: {str(e)}",
        )


def _extraer_features_de_texto(hechos: str, reincidencia: bool = False) -> dict:
    """
    Extrae features estructuradas a partir de texto libre del incidente.

    No es NLP sofisticado: usa reglas léxicas robustas para determinar
    el tipo de evento, frecuencia y contexto. El resultado alimenta al
    clasificador ML que toma la decisión final.

    Args:
        hechos:      Descripción libre del incidente
        reincidencia: Si el trabajador ya tiene llamados previos

    Returns:
        Dict con las 7 features que espera el clasificador
    """
    import re

    h = hechos.lower()

    # ── Detectar tipo_evento ──────────────────────────────
    kw_tardanza      = ['tarde', 'tardanza', 'retraso', 'puntualidad',
                        'minutos de retraso', 'llegó tarde', 'llegadas tarde',
                        'ingreso tardío', 'horario de ingreso']
    kw_ausencia      = ['ausente', 'ausencia', 'falta injustificada',
                        'inasistencia', 'no asistió', 'no se presentó',
                        'no concurrió', 'no fue a trabajar', 'no laboró']
    kw_seguridad     = ['epp', 'casco', 'guantes', 'seguridad industrial',
                        'protección personal', 'accidente', 'norma de seguridad',
                        'equipo de protección', 'riesgo laboral']
    kw_actitud       = ['insulto', 'irrespeto', 'maltrato', 'actitud inapropiada',
                        'conducta inapropiada', 'agresivo', 'ofensa',
                        'falta de respeto', 'comportamiento inadecuado']

    if any(kw in h for kw in kw_tardanza):
        tipo = "tardanza"
    elif any(kw in h for kw in kw_ausencia):
        tipo = "ausencia"
    elif any(kw in h for kw in kw_seguridad):
        tipo = "seguridad"
    elif any(kw in h for kw in kw_actitud):
        tipo = "actitud"
    else:
        tipo = "incumplimiento"

    # ── Detectar frecuencia ───────────────────────────────
    # Busca el primer número válido entre 1 y 10
    numeros = re.findall(r'\b(\d{1,2})\b', h)
    numeros_validos = [int(n) for n in numeros if 1 <= int(n) <= 10]
    frecuencia = numeros_validos[0] if numeros_validos else 1

    # ── Detectar justificación ────────────────────────────
    # Las señales EXPLÍCITAS del texto tienen prioridad absoluta sobre el default.
    kw_sin_just = [
        'sin justificar', 'injustificada', 'sin justificación',
        'no justificó', 'sin comunicar', 'ausencia injustificada',
        'falta injustificada', 'no presentó justificación',
        'sin autorización', 'no tiene justificación',
    ]
    kw_con_just = [
        'justificó', 'justificada', 'debidamente justificada',
        'con permiso', 'certificado médico', 'autorizado', 'autorización',
        'licencia médica', 'consulta médica', 'cita médica',
        'atención médica', 'permiso aprobado', 'permiso médico',
        'presentó certificado', 'con certificado', 'con justificación',
        'documentación presentada', 'justificación presentada',
    ]

    if any(kw in h for kw in kw_sin_just):
        justificacion = False
    elif any(kw in h for kw in kw_con_just):
        justificacion = True
    else:
        justificacion = False  # Por defecto: sin justificación

    # ── Detectar reincidencia desde el texto ──────────────
    # El texto del usuario puede afirmar o negar reincidencia explícitamente;
    # esa señal textual tiene prioridad sobre el parámetro de la request.
    kw_sin_reinc = [
        'sin reincidencia', 'sin reincidencias', 'sin antecedentes',
        'no registra antecedentes', 'sin historial previo',
        'primera vez', 'primera falta', 'no tiene antecedentes',
        'sin infracciones previas', 'no tiene historial',
    ]
    kw_con_reinc = [
        'con reincidencia', 'antecedentes previos', 'registra faltas',
        'conducta reiterada', 'reincidente', 'faltas previas',
        'infracciones previas', 'historial previo', 'ya fue sancionado',
        'llamados anteriores', 'tiene antecedentes',
    ]

    if any(kw in h for kw in kw_sin_reinc):
        reincidencia_final = False
    elif any(kw in h for kw in kw_con_reinc):
        reincidencia_final = True
    else:
        reincidencia_final = reincidencia  # Usar el parámetro de la request si no hay señal textual

    # ── Detectar evidencia ────────────────────────────────
    kw_evidencia = ['registro', 'evidencia documentada', 'comprobante',
                    'reporte', 'control de asistencia', 'cámara', 'testigo',
                    'informe', 'acta']
    evidencia = any(kw in h for kw in kw_evidencia)

    # ── Detectar impacto ──────────────────────────────────
    kw_alto = [
        'grave', 'urgente', 'peligro', 'riesgo vital', 'crítico', 'grave riesgo',
        'afectación grave', 'afectó la productividad', 'afectación operativa',
        'incumplimiento reiterado', 'conducta grave', 'ausencia prolongada',
        'varios días', 'semana entera',
    ]
    kw_bajo = [
        'primera vez', 'primera falta', 'leve', 'menor', 'breve',
        'pocos minutos', 'consulta médica', 'cita médica', 'atención médica',
        'una hora', 'media hora', 'impacto mínimo', 'sin afectación operativa',
        'sin afectar', 'retraso breve', 'tardanza breve', 'minutos de retraso',
        'impacto bajo', 'no afectó',
    ]

    if any(kw in h for kw in kw_alto):
        impacto = 3
    elif any(kw in h for kw in kw_bajo):
        impacto = 1
    else:
        impacto = 2  # Impacto medio por defecto

    # ── Historial ─────────────────────────────────────────
    historial_llamados = 1 if reincidencia_final else 0

    return {
        "tipo_evento":        tipo,
        "frecuencia":         frecuencia,
        "reincidencia":       reincidencia_final,
        "justificacion":      justificacion,
        "impacto":            impacto,
        "evidencia":          evidencia,
        "historial_llamados": historial_llamados,
    }


@app.post("/reentrenar", tags=["Modelo"])
async def reentrenar():
    """
    Re-ejecuta el pipeline de entrenamiento con el dataset actual.
    Útil cuando se agrega nuevos datos al CSV.
    """
    global _artefacto_modelo
    try:
        import subprocess
        result = subprocess.run(
            [sys.executable, str(BASE_DIR / "modelos" / "clasificador.py")],
            capture_output=True, text=True, timeout=120,
        )

        if result.returncode != 0:
            return {
                "success": False,
                "error": result.stderr,
            }

        # Recargar modelo
        if os.path.exists(MODELO_PKL):
            _artefacto_modelo = cargar_modelo_entrenado(MODELO_PKL)
            logger.info("Modelo recargado tras reentrenamiento.")

        return {
            "success": True,
            "mensaje": "Modelo reentrenado y recargado correctamente.",
            "output": result.stdout[-2000:] if result.stdout else "",
        }

    except Exception as e:
        return {"success": False, "error": str(e)}


# ─────────────────────────────────────────────────────────
# PUNTO DE ENTRADA
# ─────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn

    print("\n" + "=" * 65)
    print("  API LLAMADOS DE ATENCIÓN v2 — PCA")
    print("  Arquitectura: Clasificación ML (sin GPT-2)")
    print("=" * 65)
    print("\n  Pipeline:")
    print("    Entrada estructurada")
    print("    → Árbol de Decisión / Random Forest")
    print("    → Normativa controlada (artículos fijos)")
    print("    → Motor de redacción semántica")
    print("    → Documento formal completo")
    print("\n  Endpoints:")
    print("    GET  /                          Info del sistema")
    print("    GET  /health                    Estado del servicio")
    print("    GET  /tipos-evento              Tipos de evento válidos")
    print("    POST /clasificar                Solo clasificar → medida")
    print("    POST /generar                   Generar documento completo")
    print("    POST /reentrenar                Reentrenar con nuevos datos")
    print("    --- MÓDULO PERMISOS ---")
    print("    POST /permisos/analizar-solicitud  Análisis IA de permiso")
    print("    GET  /permisos/health              Estado del servicio permisos")
    print("    GET  /permisos/tipos-permiso       Tipos de permiso válidos")
    print("\n  Documentación: http://localhost:8000/docs")
    print("=" * 65 + "\n")

    uvicorn.run(
        "app_v2:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info",
    )
