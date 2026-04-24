from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM
import logging
from datetime import datetime

# Importar sistema de plantillas
from plantillas import construir_documento

# Configuración de logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configuración
MODEL_PATH = "./models/checkpoints/modelo-pca-50ejemplos"  # Modelo entrenado
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

# Inicializar FastAPI
app = FastAPI(
    title="API Llamados de Atención - PCA (Híbrida)",
    version="2.0.0",
    description="Sistema híbrido: Plantillas fijas + GPT-2 para hechos"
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
    hechos: str
    nombre_trabajador: Optional[str] = "Trabajador"
    cargo: Optional[str] = "Empleado"
    reincidencia: Optional[bool] = False


class GenerarResponse(BaseModel):
    success: bool
    texto_generado: Optional[str] = None
    error: Optional[str] = None
    metadata: Optional[dict] = None


# Funciones
def cargar_modelo():
    """Carga el modelo al iniciar"""
    global tokenizer, model

    try:
        logger.info(f"Cargando modelo: {MODEL_PATH}")
        tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH)

        if tokenizer.pad_token is None:
            tokenizer.pad_token = tokenizer.eos_token

        model = AutoModelForCausalLM.from_pretrained(
            MODEL_PATH,
            torch_dtype=torch.float16 if DEVICE == "cuda" else torch.float32
        )
        model.to(DEVICE)
        model.eval()

        logger.info(f"Modelo cargado en {DEVICE}")
        return True
    except Exception as e:
        logger.error(f"Error al cargar modelo: {e}")
        return False


def analizar_contexto_laboral(hechos: str) -> dict:
    """Analiza si los hechos descritos tienen contexto laboral válido"""
    hechos_lower = hechos.lower().strip()

    # Palabras que indican contexto laboral claro
    indicadores_laborales = [
        'trabajador', 'empleado', 'trabajo', 'laboral', 'jornada', 'horario',
        'asistencia', 'llegó', 'tarde', 'ausente', 'falta', 'incumplimiento',
        'conducta', 'comportamiento', 'norma', 'reglamento', 'seguridad',
        'cargo', 'puesto', 'función', 'tarea', 'actividad', 'desempeño',
        'supervisor', 'jefe', 'compañero', 'empresa', 'oficina', 'turno',
        'personal', 'responsabilidad', 'deber', 'obligación'
    ]

    # Palabras que claramente NO son laborales
    indicadores_no_laborales = [
        'clima', 'lluvioso', 'soleado', 'triste', 'feliz', 'comida',
        'almuerzo', 'cena', 'película', 'música', 'deporte', 'vacaciones'
    ]

    # Contar indicadores
    indicadores_encontrados = sum(1 for indicador in indicadores_laborales
                                   if indicador in hechos_lower)

    no_laborales_encontrados = sum(1 for indicador in indicadores_no_laborales
                                    if indicador in hechos_lower)

    palabras = hechos_lower.split()

    # Si tiene indicadores claramente NO laborales y ningún indicador laboral
    if no_laborales_encontrados > 0 and indicadores_encontrados == 0:
        return {
            'es_laboral': False,
            'razon': 'La descripción no parece relacionarse con situaciones laborales'
        }

    # Si tiene al menos 1 indicador laboral, es válido
    if indicadores_encontrados >= 1:
        return {'es_laboral': True}

    # Si es texto muy largo (>= 15 palabras) sin indicadores, aceptar con advertencia
    if len(palabras) >= 15:
        return {'es_laboral': True, 'advertencia': 'Contexto laboral poco claro'}

    # Si es corto (<15 palabras) sin indicadores, rechazar
    return {
        'es_laboral': False,
        'razon': 'La descripción es breve y no menciona aspectos laborales específicos. Por favor, incluye detalles sobre el trabajo, conducta, horarios, o responsabilidades.'
    }


def inferir_tipo_falta(hechos: str) -> str:
    """
    Infiere el tipo de falta basándose en palabras clave en los hechos

    Returns:
        Tipo de falta inferido o genérico si no se puede determinar
    """
    hechos_lower = hechos.lower()

    # Indicadores de llegadas tarde
    if any(palabra in hechos_lower for palabra in ['tarde', 'retraso', 'puntualidad', 'horario', 'llegada', 'impuntual']):
        return "Llegadas tarde reiteradas"

    # Indicadores de ausencia
    if any(palabra in hechos_lower for palabra in ['ausencia', 'inasistencia', 'falta', 'no asistió', 'no se presentó', 'faltó']):
        return "Ausencia injustificada"

    # Indicadores de seguridad
    if any(palabra in hechos_lower for palabra in ['seguridad', 'epp', 'casco', 'protección', 'riesgo', 'accidente', 'peligro']):
        return "Incumplimiento de normas de seguridad"

    # Indicadores de conducta irrespetuosa
    if any(palabra in hechos_lower for palabra in ['irrespetuoso', 'grosero', 'insulto', 'maltrato', 'agresivo', 'altercado', 'falta de respeto']):
        return "Actitud irrespetuosa"

    # Default genérico
    return "Incumplimiento de normas laborales"


def generar_redaccion_hechos(hechos_input: str) -> str:
    """
    USA GPT-2 ÚNICAMENTE para redactar/expandir los HECHOS
    NO genera fechas, ciudades, ni normativa
    DEBE reescribir formalmente sin copiar textualmente

    Args:
        hechos_input: Descripción breve de hechos del usuario

    Returns:
        Redacción formal y expandida de los hechos
    """

    # Prompt MEJORADO: instrucciones más claras para evitar copias
    prompt = f"""Eres un redactor profesional de documentos de recursos humanos. Tu tarea es reescribir los siguientes hechos de manera formal, profesional y objetiva. NO copies el texto tal cual, reformúlalo con lenguaje técnico-administrativo.

Descripción del usuario: {hechos_input}

Redacción profesional y formal (sin copiar textualmente):
"""

    # Tokenizar
    inputs = tokenizer(prompt, return_tensors="pt", truncation=True, max_length=200).to(DEVICE)

    # Generar con parámetros conservadores
    with torch.no_grad():
        outputs = model.generate(
            **inputs,
            max_length=350,         # Más corto (solo hechos, no documento completo)
            min_length=100,
            temperature=0.4,        # MUY conservador
            top_p=0.8,
            top_k=30,
            repetition_penalty=2.2,
            no_repeat_ngram_size=5,
            num_beams=1,
            do_sample=True,
            pad_token_id=tokenizer.pad_token_id,
            eos_token_id=tokenizer.eos_token_id
        )

    # Decodificar
    texto = tokenizer.decode(outputs[0], skip_special_tokens=True)

    # Extraer solo la redacción generada (después del prompt)
    if "Redacción formal:" in texto:
        texto = texto.split("Redacción formal:")[1].strip()
    elif "Hechos:" in texto and texto.count("Hechos:") > 1:
        partes = texto.split("Hechos:")
        texto = partes[-1].strip()

    # Limpiar repeticiones
    lines = texto.split('\n')
    clean_lines = []
    prev_line = ""
    for line in lines:
        if line.strip() != prev_line.strip() and line.strip():
            clean_lines.append(line)
            prev_line = line

    texto = '\n'.join(clean_lines)

    # Limitar longitud (solo hechos, no debe ser muy largo)
    if len(texto) > 500:
        texto = texto[:500] + "..."

    return texto


# Eventos
@app.on_event("startup")
async def startup():
    """Cargar modelo al iniciar"""
    logger.info("Iniciando API Híbrida...")
    success = cargar_modelo()
    if not success:
        logger.warning("Modelo no cargado. La API funcionará en modo limitado.")


# Endpoints
@app.get("/")
async def root():
    """Endpoint raíz"""
    return {
        "message": "API de Generación de Llamados de Atención - PCA (Híbrida)",
        "version": "2.0.0",
        "arquitectura": "Plantillas fijas + GPT-2 solo para hechos",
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
    Genera un llamado de atención usando arquitectura híbrida

    Proceso:
    1. Validar contexto laboral
    2. Usar GPT-2 para redactar SOLO los hechos
    3. Usar plantillas.py para construir documento completo
    """

    if model is None:
        raise HTTPException(
            status_code=503,
            detail="Modelo no disponible. Intente nuevamente."
        )

    # Validaciones básicas
    if len(request.hechos) < 20:
        raise HTTPException(
            status_code=400,
            detail="Los hechos deben tener al menos 20 caracteres"
        )

    try:
        # 1. INFERIR TIPO DE FALTA AUTOMÁTICAMENTE
        tipo_falta_inferido = inferir_tipo_falta(request.hechos)
        logger.info(f"Tipo de falta inferido: {tipo_falta_inferido}")

        # 2. Analizar contexto laboral
        analisis = analizar_contexto_laboral(request.hechos)

        if not analisis.get('es_laboral', True):
            logger.warning("Texto rechazado: no es contexto laboral")
            return GenerarResponse(
                success=False,
                error=f"⚠️ No puedo generar el documento. {analisis.get('razon', 'El texto no describe una situación laboral')}\\n\\n"
                      f"Por favor, describe hechos relacionados con el trabajo, como:\\n"
                      f"- Llegadas tarde o ausencias\\n"
                      f"- Incumplimiento de normas\\n"
                      f"- Problemas de conducta laboral\\n"
                      f"- Situaciones de seguridad\\n"
                      f"- Desempeño o responsabilidades"
            )

        # 3. USAR GPT-2 SOLO PARA REDACTAR HECHOS
        logger.info("Generando redacción de hechos con GPT-2...")
        hechos_redactados = generar_redaccion_hechos(request.hechos)

        # 4. CONSTRUIR DOCUMENTO COMPLETO CON PLANTILLAS
        logger.info("Construyendo documento con plantillas fijas...")
        documento_completo = construir_documento(
            tipo_falta=tipo_falta_inferido,
            hechos_redactados=hechos_redactados,
            nombre_trabajador=request.nombre_trabajador,
            cargo=request.cargo,
            reincidencia=request.reincidencia,
            ciudad="Quito"  # Ciudad por defecto
        )

        # Metadata
        metadata = {
            "fecha_generacion": datetime.now().isoformat(),
            "modelo": MODEL_PATH,
            "dispositivo": DEVICE,
            "arquitectura": "híbrida (plantillas + gpt2)",
            "tipo_falta_inferido": tipo_falta_inferido,
            "longitud": len(documento_completo),
            "longitud_hechos": len(hechos_redactados)
        }

        logger.info("Llamado generado exitosamente (arquitectura híbrida)")

        return GenerarResponse(
            success=True,
            texto_generado=documento_completo,
            metadata=metadata
        )

    except Exception as e:
        logger.error(f"Error al generar: {e}")
        return GenerarResponse(
            success=False,
            error=str(e)
        )


# Ejecutar
if __name__ == "__main__":
    import uvicorn

    print("\n" + "="*70)
    print("  API HÍBRIDA de Generación de Llamados de Atención - PCA")
    print("="*70)
    print(f"\n✅ Nueva arquitectura:")
    print(f"   - Plantillas fijas para estructura, normativa y sanciones")
    print(f"   - GPT-2 SOLO para redactar hechos")
    print(f"   - Elimina alucinaciones normativas\n")
    print(f"Dispositivo: {DEVICE}")
    print(f"Modelo: {MODEL_PATH}")
    print("\nIniciando servidor en http://localhost:8000")
    print("Documentación: http://localhost:8000/docs")
    print("\nPresiona Ctrl+C para detener\n")

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )
