"""
Configuración del modelo de generación de llamados de atención
Incluye hiperparámetros optimizados para generación de texto administrativo formal
"""

import os
from typing import Dict, Any

# ==================== CONFIGURACIÓN DEL MODELO ====================

# Modelo preentrenado base
# Usamos GPT-2 en español (DeepESP) que ha sido preentrenado en español
# Alternativa: "flax-community/gpt-2-spanish" o "mrm8488/spanish-gpt2"
MODEL_NAME = "DeepESP/gpt2-spanish"

# Fallback en caso de problemas de conectividad
FALLBACK_MODELS = [
    "flax-community/gpt-2-spanish",
    "mrm8488/spanish-gpt2",
    "datificate/gpt2-small-spanish"
]

# ==================== HIPERPARÁMETROS DE GENERACIÓN ====================

# Configuración para texto administrativo formal (baja creatividad, alta coherencia)
GENERATION_CONFIG = {
    # Temperature: controla la aleatoriedad/creatividad
    # Valores bajos (0.3-0.5) = más determinista y formal
    # Valores altos (0.8-1.0) = más creativo y variable
    "temperature": 0.4,

    # Top-p (nucleus sampling): controla la diversidad del vocabulario
    # 0.85 = usa las palabras más probables que suman 85% de probabilidad
    # Valor moderado para mantener formalidad pero permitir variación
    "top_p": 0.85,

    # Top-k: considera solo las k palabras más probables
    # 40-50 es adecuado para texto formal y coherente
    "top_k": 40,

    # Repetition penalty: penaliza la repetición de palabras
    # 1.2-1.3 es bueno para evitar redundancia en textos largos
    "repetition_penalty": 1.2,

    # Max length: longitud máxima del texto generado (en tokens)
    # ~800 tokens = ~600-700 palabras (suficiente para un llamado completo)
    "max_length": 800,

    # Min length: longitud mínima para evitar respuestas muy cortas
    "min_length": 200,

    # Num beams: búsqueda por haces (beam search)
    # 4-5 beams = mejor calidad pero más lento
    # 1 beam = más rápido (greedy decoding)
    "num_beams": 4,

    # No repeat ngram size: evita repetir secuencias de n palabras
    # 3 = no repite secuencias de 3 palabras
    "no_repeat_ngram_size": 3,

    # Early stopping: detiene cuando todos los beams terminan
    "early_stopping": True,

    # Length penalty: penaliza textos muy largos o muy cortos
    # 1.0 = neutral, >1.0 = prefiere textos más largos
    "length_penalty": 1.0,

    # Do sample: usar muestreo en lugar de greedy
    # True con temperature baja = buen balance
    "do_sample": True,
}

# ==================== CONFIGURACIÓN DE FINE-TUNING ====================

TRAINING_CONFIG = {
    # Épocas de entrenamiento
    "num_epochs": 10,

    # Batch size (ajustar según GPU disponible)
    "batch_size": 2,

    # Learning rate (baja para fine-tuning)
    "learning_rate": 2e-5,

    # Warmup steps
    "warmup_steps": 100,

    # Weight decay (regularización)
    "weight_decay": 0.01,

    # Gradient accumulation steps
    "gradient_accumulation_steps": 4,

    # Max sequence length
    "max_seq_length": 1024,

    # Save steps
    "save_steps": 200,

    # Evaluation steps
    "eval_steps": 100,

    # Logging steps
    "logging_steps": 50,
}

# ==================== PATHS ====================

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
MODELS_DIR = os.path.join(BASE_DIR, "models", "checkpoints")
DATASET_PATH = os.path.join(DATA_DIR, "dataset_sintetico.json")
NORMATIVA_PATH = os.path.join(DATA_DIR, "normativa_laboral.json")

# ==================== TEMPLATE DE PROMPT ====================

# Template optimizado para generación de llamados de atención
PROMPT_TEMPLATE = """Eres un asistente especializado en la redacción de documentos laborales formales para el Departamento de Recursos Humanos de una empresa chilena.

Tu tarea es generar un LLAMADO DE ATENCIÓN formal basado en la siguiente información:

TIPO DE FALTA: {tipo_falta}
GRAVEDAD: {gravedad}
HECHOS: {hechos}
NORMATIVA APLICABLE: {normativa}
CONTEXTO ADICIONAL: {contexto}
REINCIDENCIA: {reincidencia}
SANCIÓN SUGERIDA: {sancion_sugerida}

INSTRUCCIONES:
1. Redacta un documento formal que incluya:
   - Fecha y lugar
   - Encabezado con nombre del trabajador y cargo
   - Saludo formal
   - Descripción clara y objetiva de los hechos
   - Fundamentación normativa (citando artículos específicos)
   - Mención de antecedentes previos si existe reincidencia
   - Sanción aplicada (en MAYÚSCULAS)
   - Advertencia sobre consecuencias de reincidencia (si aplica)
   - Cierre formal
   - Líneas para firmas (RRHH y trabajador)

2. Usa un lenguaje:
   - Formal y administrativo
   - Objetivo y sin juicios de valor
   - Preciso en fechas y hechos
   - Respetuoso pero firme

3. La estructura debe seguir el formato estándar de documentos laborales chilenos.

DOCUMENTO GENERADO:

"""

# Template simplificado para generación rápida (few-shot)
FEW_SHOT_TEMPLATE = """A continuación se presentan ejemplos de llamados de atención formales:

EJEMPLO 1:
Tipo: {ejemplo1_tipo}
Hechos: {ejemplo1_hechos}
Sanción: {ejemplo1_sancion}

Documento:
{ejemplo1_texto}

---

EJEMPLO 2:
Tipo: {ejemplo2_tipo}
Hechos: {ejemplo2_hechos}
Sanción: {ejemplo2_sancion}

Documento:
{ejemplo2_texto}

---

NUEVO CASO:
Tipo: {tipo_falta}
Hechos: {hechos}
Normativa: {normativa}
Reincidencia: {reincidencia}
Sanción: {sancion_sugerida}

Genera el documento formal:

"""

# ==================== CONFIGURACIÓN DE API ====================

API_CONFIG = {
    "host": "0.0.0.0",
    "port": 8000,
    "reload": True,
    "workers": 1,
}

# ==================== CONFIGURACIÓN DE LOGGING ====================

LOG_CONFIG = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "default": {
            "format": "%(asctime)s - %(name)s - %(levelname)s - %(message)s",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "default",
        },
        "file": {
            "class": "logging.FileHandler",
            "filename": "ia_llamados.log",
            "formatter": "default",
        },
    },
    "root": {
        "level": "INFO",
        "handlers": ["console", "file"],
    },
}

# ==================== JUSTIFICACIÓN DE HIPERPARÁMETROS ====================

"""
JUSTIFICACIÓN TÉCNICA DE HIPERPARÁMETROS:

1. TEMPERATURE = 0.4 (baja)
   - Reduce la aleatoriedad en la selección de palabras
   - Genera texto más consistente y predecible
   - Ideal para documentos administrativos que requieren formalidad
   - Evita creatividad excesiva que podría generar contenido inapropiado

2. TOP_P = 0.85 (moderado-alto)
   - Nucleus sampling que considera las palabras más probables
   - Balance entre diversidad léxica y coherencia
   - Permite variación en la redacción sin perder formalidad

3. TOP_K = 40 (moderado)
   - Limita el vocabulario a las 40 palabras más probables
   - Previene selección de palabras poco comunes o inapropiadas
   - Mantiene el registro formal del lenguaje administrativo

4. REPETITION_PENALTY = 1.2
   - Penaliza la repetición de palabras y frases
   - Mejora la fluidez del texto largo
   - Evita redundancia común en generación automática

5. NUM_BEAMS = 4
   - Beam search con 4 candidatos paralelos
   - Mejora significativamente la calidad del texto generado
   - Encuentra secuencias más coherentes globalmente
   - Trade-off aceptable entre calidad y velocidad

6. MAX_LENGTH = 800 tokens
   - Suficiente para un llamado de atención completo (600-700 palabras)
   - Permite incluir todos los elementos requeridos
   - Evita truncamiento prematuro

7. NO_REPEAT_NGRAM_SIZE = 3
   - No repite secuencias de 3 palabras consecutivas
   - Previene bucles de repetición
   - Mantiene la naturalidad del texto

Estos hiperparámetros están optimizados específicamente para:
- Generación de texto administrativo formal
- Baja creatividad / alta coherencia
- Consistencia con normativa laboral
- Respeto a estructuras documentales establecidas
"""

def get_generation_params(custom_params: Dict[str, Any] = None) -> Dict[str, Any]:
    """
    Obtiene parámetros de generación, permitiendo override parcial

    Args:
        custom_params: Diccionario con parámetros personalizados

    Returns:
        Configuración completa de generación
    """
    params = GENERATION_CONFIG.copy()
    if custom_params:
        params.update(custom_params)
    return params
