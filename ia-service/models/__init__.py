"""
Módulo de modelos de IA para generación de llamados de atención
"""

from .model import LlamadoAtencionGenerator, load_generator
from .config import (
    MODEL_NAME,
    GENERATION_CONFIG,
    TRAINING_CONFIG,
    get_generation_params
)

__all__ = [
    "LlamadoAtencionGenerator",
    "load_generator",
    "MODEL_NAME",
    "GENERATION_CONFIG",
    "TRAINING_CONFIG",
    "get_generation_params",
]
