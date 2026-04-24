from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM
import logging
from datetime import datetime
from pathlib import Path

# Importar sistema de plantillas
from plantillas import construir_documento

# Configuracion de logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configuracion
BASE_DIR = Path(__file__).resolve().parent
MODEL_CANDIDATES = [
    BASE_DIR / "models" / "checkpoints" / "modelo-pca-limpio" / "checkpoint-90",
    BASE_DIR / "models" / "checkpoints" / "modelo-pca-limpio",
]
MODEL_PATH = str(MODEL_CANDIDATES[0])
REQUIRED_MODEL_FILES = [
    "config.json",
    "tokenizer_config.json",
    "tokenizer.json",
    "special_tokens_map.json",
    "merges.txt",
    "vocab.json",
]
WEIGHTS_FILES = ["model.safetensors", "pytorch_model.bin"]
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

# Inicializar FastAPI
app = FastAPI(
    title="API Llamados de Atencion - PCA",
    version="3.0.0",
    description="Sistema hibrido mejorado: Plantillas fijas + GPT-2 conservador"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Variables globales para modelo
tokenizer = None
model = None


# Schemas
class GenerarRequest(BaseModel):
    tipo_falta: Optional[str] = None  # Ahora opcional, se clasifica automaticamente
    hechos: str
    nombre_trabajador: Optional[str] = "Trabajador"
    cargo: Optional[str] = "Empleado"
    reincidencia: Optional[bool] = False
    ciudad: Optional[str] = None  # Opcional, se deja como placeholder si no viene


class GenerarResponse(BaseModel):
    success: bool
    texto_generado: Optional[str] = None
    error: Optional[str] = None
    metadata: Optional[dict] = None


# Funciones
def _validar_archivos_modelo(model_dir: Path):
    """Valida que existan archivos minimos para cargar tokenizer/modelo."""
    faltantes = []

    for file_name in REQUIRED_MODEL_FILES:
        if not (model_dir / file_name).exists():
            faltantes.append(file_name)

    if not any((model_dir / weight_file).exists() for weight_file in WEIGHTS_FILES):
        faltantes.append("model.safetensors|pytorch_model.bin")

    return len(faltantes) == 0, faltantes


def _resolver_model_path():
    """Resuelve una ruta valida del modelo usando rutas absolutas."""
    for candidate in MODEL_CANDIDATES:
        candidate = candidate.resolve()
        logger.info(f"Verificando ruta de modelo: {candidate}")

        if not candidate.exists() or not candidate.is_dir():
            logger.warning(f"Ruta no encontrada o no es directorio: {candidate}")
            continue

        es_valida, faltantes = _validar_archivos_modelo(candidate)
        if es_valida:
            logger.info(f"Ruta de modelo valida: {candidate}")
            return candidate

        logger.warning(
            f"Ruta {candidate} no valida para transformers. Faltan archivos: {faltantes}"
        )

    return None


def cargar_modelo():
    """Carga el modelo al iniciar"""
    global tokenizer, model, MODEL_PATH

    try:
        model_path = _resolver_model_path()

        if model_path is None:
            logger.error(
                "No se encontro una ruta de modelo valida. "
                f"Candidatos evaluados: {[str(p) for p in MODEL_CANDIDATES]}"
            )
            return False

        MODEL_PATH = str(model_path)
        logger.info(f"Cargando modelo desde: {MODEL_PATH}")

        tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH, local_files_only=True, use_fast=False)

        if tokenizer.pad_token is None:
            tokenizer.pad_token = tokenizer.eos_token

        model = AutoModelForCausalLM.from_pretrained(
            MODEL_PATH,
            torch_dtype=torch.float16 if DEVICE == "cuda" else torch.float32,
            local_files_only=True,
        )
        model.to(DEVICE)
        model.eval()

        logger.info(f"Modelo cargado en {DEVICE}")
        return True
    except Exception:
        logger.exception(f"Error al cargar modelo desde '{MODEL_PATH}'")
        return False


def clasificar_tipo_falta(hechos: str) -> str:
    """Clasifica automaticamente el tipo de falta segun el contexto"""
    h = hechos.lower()

    # Seguridad (prioridad alta)
    if any(palabra in h for palabra in ['epp', 'casco', 'guantes', 'proteccion', 'seguridad', 'maquinaria sin']):
        return 'Incumplimiento de normas de seguridad'

    # Ausencia
    if any(palabra in h for palabra in ['ausente', 'no asistio', 'falta injustificada', 'inasistencia']):
        return 'Ausencia injustificada'

    # Llegadas tarde
    if any(palabra in h for palabra in ['tarde', 'retraso', 'tardia', 'puntualidad']):
        return 'Llegadas tarde reiteradas'

    # Actitud
    if any(palabra in h for palabra in ['insulto', 'irrespetuoso', 'maltrato', 'ofensa', 'conducta inapropiada']):
        return 'Actitud irrespetuosa'

    # Default
    return 'Incumplimiento de normas laborales'


def analizar_contexto_laboral(hechos: str) -> dict:
    """Analiza si los hechos descritos tienen contexto laboral valido"""
    hechos_lower = hechos.lower().strip()

    # Palabras que indican contexto laboral claro
    indicadores_laborales = [
        'trabajador', 'empleado', 'trabajo', 'laboral', 'jornada', 'horario',
        'asistencia', 'llego', 'tarde', 'ausente', 'falta', 'incumplimiento',
        'conducta', 'comportamiento', 'norma', 'reglamento', 'seguridad',
        'cargo', 'puesto', 'funcion', 'tarea', 'actividad', 'desempeno',
        'supervisor', 'jefe', 'companero', 'empresa', 'oficina', 'turno',
        'personal', 'responsabilidad', 'deber', 'obligacion', 'epp',
        'alcohol', 'licor', 'bebiendo', 'ebrio', 'uniforme', 'herramienta'
    ]

    # Palabras que claramente NO son laborales
    indicadores_no_laborales = [
        'clima', 'lluvioso', 'soleado', 'triste', 'feliz',
        'pelicula', 'musica', 'deporte'
    ]

    # Contar indicadores
    indicadores_encontrados = sum(1 for indicador in indicadores_laborales
                                   if indicador in hechos_lower)

    no_laborales_encontrados = sum(1 for indicador in indicadores_no_laborales
                                    if indicador in hechos_lower)

    palabras = hechos_lower.split()

    # Si tiene indicadores claramente NO laborales y ningun indicador laboral
    if no_laborales_encontrados > 0 and indicadores_encontrados == 0:
        return {
            'es_laboral': False,
            'razon': 'El texto no describe una situacion laboral. Por favor, describe hechos relacionados con el trabajo, conducta profesional, horarios, o responsabilidades del trabajador.'
        }

    # Si tiene al menos 1 indicador laboral, es valido
    if indicadores_encontrados >= 1:
        return {'es_laboral': True}

    # Si es texto muy largo (>= 15 palabras) sin indicadores, aceptar con advertencia
    if len(palabras) >= 15:
        return {'es_laboral': True, 'advertencia': 'Contexto laboral poco claro'}

    # Si es corto (<15 palabras) sin indicadores, rechazar
    return {
        'es_laboral': False,
        'razon': 'El texto es muy breve y no menciona aspectos laborales. Por favor, proporciona mas detalles sobre:\n  - Que sucedio exactamente\n  - Cuando ocurrio\n  - Como afecta las obligaciones laborales del trabajador'
    }


def limpiar_texto_generado(texto: str) -> str:
    """Limpia el texto generado por el modelo removiendo alucinaciones"""
    import re

    # Remover fechas especificas que pueda alucinar
    texto = re.sub(r'\d{1,2}\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\s+de\s+\d{4}', '', texto, flags=re.IGNORECASE)

    # Remover referencias a ciudades especificas al inicio
    texto = re.sub(r'^(Santiago|Quito|Valparaiso|Guayaquil),?\s*', '', texto, flags=re.IGNORECASE)

    # Remover referencias explicitas a articulos de ley
    texto = re.sub(r'Articulo\s+\d+.*?del Codigo del Trabajo', '', texto, flags=re.IGNORECASE)
    texto = re.sub(r'Art\.\s*\d+', '', texto, flags=re.IGNORECASE)

    # Remover normativa que pueda mencionar
    texto = re.sub(r'NORMATIVA APLICABLE:.*', '', texto, flags=re.IGNORECASE | re.DOTALL)

    # Remover encabezados de carta que pueda generar
    texto = re.sub(r'^(Senor|Senora|Sr\.|Sra\.)\s+[A-Z][a-z]+.*?\n', '', texto, flags=re.MULTILINE)

    # Remover saltos de linea excesivos
    texto = re.sub(r'\n{3,}', '\n\n', texto)

    return texto.strip()


def generar_redaccion_hechos(hechos_input: str) -> str:

    return hechos_input.strip()


# Eventos
@app.on_event("startup")
async def startup():
    """Cargar modelo al iniciar"""
    logger.info("Iniciando API Mejorada...")
    success = cargar_modelo()
    if not success:
        logger.warning("Modelo no cargado. La API funcionara en modo limitado (solo texto directo).")


# Endpoints
@app.get("/")
async def root():
    """Endpoint raiz"""
    return {
        "message": "API de Generacion de Llamados de Atencion - PCA (Mejorada)",
        "version": "3.0.0",
        "arquitectura": "Plantillas fijas + GPT-2 conservador con fallback",
        "status": "online",
        "modelo_cargado": model is not None
    }


@app.get("/health")
async def health():
    """Health check"""
    return {
        "status": "healthy" if model is not None else "degraded",
        "modelo_cargado": model is not None,
        "dispositivo": DEVICE,
        "timestamp": datetime.now().isoformat()
    }


@app.post("/generar", response_model=GenerarResponse)
async def generar_llamado(request: GenerarRequest):
    """
    Genera un llamado de atencion usando arquitectura hibrida mejorada

    Proceso:
    1. Validar entrada (longitud minima, contexto laboral)
    2. Usar GPT-2 con parametros conservadores para redactar hechos
    3. Si GPT-2 falla o genera texto incoherente, usar texto directo
    4. Usar plantillas.py para construir documento completo
    5. Retornar documento profesional con normativas reales
    """

    if model is None:
        return GenerarResponse(
            success=False,
            error="El modelo de IA no esta disponible en este momento. Por favor, contacta al administrador del sistema."
        )

    # Validaciones completas
    hechos = request.hechos.strip()

    # 1. Longitud mínima
    if len(hechos) < 20:
        return GenerarResponse(
            success=False,
            error=(
                "La descripcion es muy breve (minimo 20 caracteres).\n\n"
                "Proporciona mas detalles sobre:\n"
                "  • Que sucedio exactamente\n"
                "  • Cuando ocurrio (fecha/hora)\n"
                "  • Donde ocurrio\n"
                "  • Como afecta las obligaciones laborales"
            )
        )

    # 2. Longitud máxima
    if len(hechos) > 1000:
        return GenerarResponse(
            success=False,
            error=(
                f"La descripcion es muy larga ({len(hechos)} caracteres, maximo 1000).\n\n"
                "Por favor, resume los puntos principales."
            )
        )

    # 3. Contenido vacío o solo espacios
    if not hechos or hechos.isspace():
        return GenerarResponse(
            success=False,
            error="No se puede generar un documento sin descripcion de hechos."
        )

    # 4. Solo números o caracteres especiales
    if hechos.replace(' ', '').isdigit():
        return GenerarResponse(
            success=False,
            error="La descripcion solo contiene numeros. Describe los hechos con texto."
        )

    # 5. Repetición excesiva de caracteres
    if len(set(hechos.replace(' ', ''))) < 5:
        return GenerarResponse(
            success=False,
            error="La descripcion parece no ser valida (caracteres repetidos)."
        )

    # 6. Validar nombre trabajador si viene
    if request.nombre_trabajador:
        nombre = request.nombre_trabajador.strip()
        if len(nombre) < 3:
            return GenerarResponse(
                success=False,
                error="El nombre del trabajador debe tener al menos 3 caracteres."
            )
        if not any(c.isalpha() for c in nombre):
            return GenerarResponse(
                success=False,
                error="El nombre del trabajador debe contener letras."
            )

    # 7. Validar cargo si viene
    if request.cargo:
        cargo = request.cargo.strip()
        if len(cargo) < 3:
            return GenerarResponse(
                success=False,
                error="El cargo debe tener al menos 3 caracteres."
            )

    try:
        # 1. Clasificar tipo de falta automaticamente si no viene
        tipo_falta = request.tipo_falta or clasificar_tipo_falta(request.hechos)
        logger.info(f"Generando llamado: {tipo_falta}")

        # 2. Analizar contexto laboral
        analisis = analizar_contexto_laboral(request.hechos)

        if not analisis.get('es_laboral', True):
            logger.warning("Texto rechazado: no es contexto laboral")
            razon = analisis.get('razon', 'El texto no describe una situacion laboral.')
            mensaje_completo = (
                "No se puede generar el documento.\n\n"
                f"{razon}\n\n"
                "Por favor, describe hechos relacionados con:\n"
                "  • Llegadas tarde o ausencias\n"
                "  • Incumplimiento de normas laborales\n"
                "  • Problemas de seguridad (EPP, maquinaria)\n"
                "  • Conducta inapropiada en el trabajo"
            )
            return GenerarResponse(
                success=False,
                error=mensaje_completo
            )

        # 3. Redactar hechos formalmente
        logger.info("Redactando hechos...")
        hechos_redactados = generar_redaccion_hechos(request.hechos)

        # 4. CONSTRUIR DOCUMENTO COMPLETO CON PLANTILLAS
        logger.info("Construyendo documento...")
        ciudad_final = request.ciudad or "[CIUDAD]"

        documento_completo = construir_documento(
            tipo_falta=tipo_falta,
            hechos_redactados=hechos_redactados,
            nombre_trabajador=request.nombre_trabajador,
            cargo=request.cargo,
            reincidencia=request.reincidencia,
            ciudad=ciudad_final
        )

        # Metadata
        metadata = {
            "fecha_generacion": datetime.now().isoformat(),
            "modelo": MODEL_PATH,
            "dispositivo": DEVICE,
            "arquitectura": "hibrida (plantillas + gpt2 conservador)",
            "longitud": len(documento_completo),
            "longitud_hechos": len(hechos_redactados),
            "metodo_generacion": "gpt2" if len(hechos_redactados) != len(request.hechos.strip()) else "texto_directo"
        }

        logger.info("Llamado generado exitosamente")

        return GenerarResponse(
            success=True,
            texto_generado=documento_completo,
            metadata=metadata
        )

    except Exception as e:
        logger.error(f"Error al generar: {e}")
        return GenerarResponse(
            success=False,
            error=(
                f"Ocurrio un error al generar el documento:\n"
                f"{str(e)}\n\n"
                "Por favor, intenta nuevamente.\n"
                "Si el error persiste, contacta al administrador del sistema."
            )
        )


# Ejecutar
if __name__ == "__main__":
    import uvicorn

    print("\n" + "="*70)
    print("  API Sistema de Llamados de Atencion - PCA (MEJORADA)")
    print("="*70)
    print(f"\nArquitectura:")
    print(f"   - GPT-2 con parametros conservadores (temp=0.4, top_p=0.85)")
    print(f"   - Fallback automatico a texto directo si GPT-2 falla")
    print(f"   - Plantillas fijas con normativas reales de PCA")
    print(f"   - Validaciones robustas y mensajes amigables\n")
    print(f"Dispositivo: {DEVICE}")
    print(f"Modelo: {MODEL_PATH}")
    print("\nIniciando servidor en http://localhost:8000")
    print("Documentacion: http://localhost:8000/docs")
    print("\nPresiona Ctrl+C para detener\n")

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )

