"""
Modelo de generación de llamados de atención usando Transformers
Implementa carga del modelo, fine-tuning y generación de texto
"""

import torch
from transformers import (
    AutoTokenizer,
    AutoModelForCausalLM,
    GPT2LMHeadModel,
    GPT2Tokenizer,
    TrainingArguments,
    Trainer,
    DataCollatorForLanguageModeling,
)
from typing import Dict, Any, List, Optional
import json
import logging
import os
from .config import (
    MODEL_NAME,
    FALLBACK_MODELS,
    GENERATION_CONFIG,
    DATASET_PATH,
    NORMATIVA_PATH,
    PROMPT_TEMPLATE,
    FEW_SHOT_TEMPLATE,
    get_generation_params,
)

# Configurar logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class LlamadoAtencionGenerator:
    """
    Generador de llamados de atención usando GPT-2 en español con transfer learning

    JUSTIFICACIÓN TÉCNICA:
    ---------------------
    1. Transfer Learning: Usamos un modelo GPT-2 preentrenado en español
       - Ya conoce gramática, sintaxis y semántica del español
       - Reduce drásticamente la necesidad de datos de entrenamiento
       - Permite fine-tuning efectivo con solo 5-10 ejemplos

    2. Few-Shot Prompting: Técnica que proporciona ejemplos en el prompt
       - Funciona incluso sin fine-tuning
       - El modelo aprende el patrón de los ejemplos proporcionados
       - Ideal para datos limitados (1-3 ejemplos reales)

    3. Arquitectura Transformer:
       - Attention mechanism captura relaciones de largo alcance
       - Mantiene coherencia en textos largos (500+ palabras)
       - Generación autorregresiva de alta calidad
    """

    def __init__(self, model_name: str = MODEL_NAME, use_gpu: bool = True):
        """
        Inicializa el generador

        Args:
            model_name: Nombre del modelo en HuggingFace
            use_gpu: Si usar GPU (si está disponible)
        """
        self.model_name = model_name
        self.device = "cuda" if use_gpu and torch.cuda.is_available() else "cpu"
        logger.info(f"Usando dispositivo: {self.device}")

        # Cargar modelo y tokenizer
        self.tokenizer = None
        self.model = None
        self._load_model()

        # Cargar datasets
        self.dataset = self._load_dataset()
        self.normativa = self._load_normativa()

        logger.info("Generador inicializado correctamente")

    def _load_model(self):
        """Carga el modelo y tokenizer con manejo de errores"""
        models_to_try = [self.model_name] + FALLBACK_MODELS

        for model_name in models_to_try:
            try:
                logger.info(f"Intentando cargar modelo: {model_name}")

                # Cargar tokenizer
                self.tokenizer = AutoTokenizer.from_pretrained(
                    model_name,
                    use_fast=True,
                )

                # Configurar pad token si no existe
                if self.tokenizer.pad_token is None:
                    self.tokenizer.pad_token = self.tokenizer.eos_token

                # Cargar modelo
                self.model = AutoModelForCausalLM.from_pretrained(
                    model_name,
                    torch_dtype=torch.float16 if self.device == "cuda" else torch.float32,
                    low_cpu_mem_usage=True,
                )

                # Mover a dispositivo
                self.model.to(self.device)
                self.model.eval()

                logger.info(f"Modelo cargado exitosamente: {model_name}")
                self.model_name = model_name
                return

            except Exception as e:
                logger.warning(f"Error al cargar {model_name}: {e}")
                continue

        raise RuntimeError("No se pudo cargar ningún modelo. Verifica la conexión a internet.")

    def _load_dataset(self) -> List[Dict[str, Any]]:
        """Carga el dataset sintético"""
        try:
            with open(DATASET_PATH, 'r', encoding='utf-8') as f:
                dataset = json.load(f)
            logger.info(f"Dataset cargado: {len(dataset)} ejemplos")
            return dataset
        except Exception as e:
            logger.error(f"Error al cargar dataset: {e}")
            return []

    def _load_normativa(self) -> Dict[str, Any]:
        """Carga la normativa laboral"""
        try:
            with open(NORMATIVA_PATH, 'r', encoding='utf-8') as f:
                normativa = json.load(f)
            logger.info("Normativa laboral cargada correctamente")
            return normativa
        except Exception as e:
            logger.error(f"Error al cargar normativa: {e}")
            return {}

    def _build_few_shot_prompt(
        self,
        tipo_falta: str,
        hechos: str,
        normativa: str,
        contexto: str,
        reincidencia: bool,
        sancion_sugerida: str,
        gravedad: str = "moderada",
        num_ejemplos: int = 2
    ) -> str:
        # Seleccionar ejemplos similares del dataset
        ejemplos = self._select_similar_examples(tipo_falta, gravedad, num_ejemplos)

        if len(ejemplos) < 2:
            # Si no hay suficientes ejemplos, usar template básico
            return self._build_basic_prompt(
                tipo_falta, hechos, normativa, contexto, reincidencia, sancion_sugerida, gravedad
            )

        # Construir prompt con ejemplos
        prompt = FEW_SHOT_TEMPLATE.format(
            ejemplo1_tipo=ejemplos[0].get("tipo_falta", ""),
            ejemplo1_hechos=ejemplos[0].get("hechos", ""),
            ejemplo1_sancion=ejemplos[0].get("sancion_sugerida", ""),
            ejemplo1_texto=ejemplos[0].get("texto_generado", ""),
            ejemplo2_tipo=ejemplos[1].get("tipo_falta", ""),
            ejemplo2_hechos=ejemplos[1].get("hechos", ""),
            ejemplo2_sancion=ejemplos[1].get("sancion_sugerida", ""),
            ejemplo2_texto=ejemplos[1].get("texto_generado", ""),
            tipo_falta=tipo_falta,
            hechos=hechos,
            normativa=normativa,
            reincidencia="Sí" if reincidencia else "No",
            sancion_sugerida=sancion_sugerida,
        )

        return prompt

    def _build_basic_prompt(
        self,
        tipo_falta: str,
        hechos: str,
        normativa: str,
        contexto: str,
        reincidencia: bool,
        sancion_sugerida: str,
        gravedad: str
    ) -> str:
        """Construye un prompt básico sin ejemplos"""
        return PROMPT_TEMPLATE.format(
            tipo_falta=tipo_falta,
            gravedad=gravedad,
            hechos=hechos,
            normativa=normativa,
            contexto=contexto,
            reincidencia="Sí" if reincidencia else "No",
            sancion_sugerida=sancion_sugerida,
        )

    def _select_similar_examples(
        self,
        tipo_falta: str,
        gravedad: str,
        num_ejemplos: int = 2
    ) -> List[Dict[str, Any]]:
        """
        Selecciona ejemplos similares del dataset

        Estrategia:
        1. Priorizar ejemplos del mismo tipo de falta
        2. Si no hay suficientes, usar ejemplos de gravedad similar
        3. Finalmente, usar cualquier ejemplo disponible
        """
        if not self.dataset:
            return []

        # Filtrar por tipo de falta
        ejemplos_mismo_tipo = [
            ej for ej in self.dataset
            if ej.get("tipo_falta", "").lower() == tipo_falta.lower()
        ]

        if len(ejemplos_mismo_tipo) >= num_ejemplos:
            return ejemplos_mismo_tipo[:num_ejemplos]

        # Filtrar por gravedad
        ejemplos_misma_gravedad = [
            ej for ej in self.dataset
            if ej.get("gravedad", "").lower() == gravedad.lower()
        ]

        # Combinar y retornar
        ejemplos = ejemplos_mismo_tipo + ejemplos_misma_gravedad
        ejemplos = list({ej["id"]: ej for ej in ejemplos}.values())  # Eliminar duplicados

        if len(ejemplos) >= num_ejemplos:
            return ejemplos[:num_ejemplos]

        # Si aún no hay suficientes, usar cualquier ejemplo
        return self.dataset[:num_ejemplos]

    def generar_llamado(
        self,
        tipo_falta: str,
        hechos: str,
        normativa: str,
        contexto: str = "",
        reincidencia: bool = False,
        sancion_sugerida: str = "Amonestación escrita",
        gravedad: str = "moderada",
        custom_params: Optional[Dict[str, Any]] = None,
        use_few_shot: bool = True
    ) -> str:
        """
        Genera un llamado de atención formal

        Args:
            tipo_falta: Tipo de falta cometida
            hechos: Descripción de los hechos
            normativa: Normativa aplicable
            contexto: Contexto adicional
            reincidencia: Si es reincidente
            sancion_sugerida: Tipo de sanción
            gravedad: Nivel de gravedad (leve, moderada, grave)
            custom_params: Parámetros personalizados de generación
            use_few_shot: Si usar few-shot learning

        Returns:
            Texto del llamado de atención generado
        """
        try:
            # Construir prompt
            if use_few_shot and self.dataset:
                prompt = self._build_few_shot_prompt(
                    tipo_falta, hechos, normativa, contexto,
                    reincidencia, sancion_sugerida, gravedad
                )
            else:
                prompt = self._build_basic_prompt(
                    tipo_falta, hechos, normativa, contexto,
                    reincidencia, sancion_sugerida, gravedad
                )

            # Tokenizar
            inputs = self.tokenizer(
                prompt,
                return_tensors="pt",
                truncation=True,
                max_length=512,  # Limitar prompt para dejar espacio a generación
            ).to(self.device)

            # Obtener parámetros de generación
            gen_params = get_generation_params(custom_params)

            # Generar texto
            logger.info("Generando texto...")
            with torch.no_grad():
                outputs = self.model.generate(
                    **inputs,
                    max_length=gen_params["max_length"],
                    min_length=gen_params["min_length"],
                    temperature=gen_params["temperature"],
                    top_p=gen_params["top_p"],
                    top_k=gen_params["top_k"],
                    repetition_penalty=gen_params["repetition_penalty"],
                    num_beams=gen_params["num_beams"],
                    no_repeat_ngram_size=gen_params["no_repeat_ngram_size"],
                    early_stopping=gen_params["early_stopping"],
                    length_penalty=gen_params["length_penalty"],
                    do_sample=gen_params["do_sample"],
                    pad_token_id=self.tokenizer.pad_token_id,
                    eos_token_id=self.tokenizer.eos_token_id,
                )

            # Decodificar
            texto_generado = self.tokenizer.decode(outputs[0], skip_special_tokens=True)

            # Extraer solo el documento generado (después del prompt)
            texto_final = self._extract_generated_document(texto_generado, prompt)

            logger.info("Texto generado exitosamente")
            return texto_final

        except Exception as e:
            logger.error(f"Error en generación: {e}")
            return f"Error al generar el documento: {str(e)}"

    def _extract_generated_document(self, full_text: str, prompt: str) -> str:
        """
        Extrae solo el documento generado, eliminando el prompt

        Args:
            full_text: Texto completo generado
            prompt: Prompt utilizado

        Returns:
            Solo el documento generado
        """
        # Buscar marcadores comunes de inicio de documento
        markers = [
            "DOCUMENTO GENERADO:",
            "Genera el documento formal:",
            "Santiago,",
            "Señor",
            "Señora"
        ]

        for marker in markers:
            if marker in full_text:
                idx = full_text.find(marker)
                if marker == "DOCUMENTO GENERADO:" or marker == "Genera el documento formal:":
                    # Saltar el marcador
                    idx = full_text.find("\n", idx) + 1
                return full_text[idx:].strip()

        # Si no encuentra marcadores, intentar eliminar el prompt
        if prompt in full_text:
            return full_text.replace(prompt, "").strip()

        # Si todo falla, retornar el texto completo
        return full_text.strip()

    def get_model_info(self) -> Dict[str, Any]:
        """Retorna información del modelo cargado"""
        return {
            "model_name": self.model_name,
            "device": self.device,
            "num_parameters": sum(p.numel() for p in self.model.parameters()),
            "dataset_size": len(self.dataset),
            "generation_config": GENERATION_CONFIG,
        }


# ==================== FUNCIONES AUXILIARES ====================

def load_generator(model_name: str = MODEL_NAME) -> LlamadoAtencionGenerator:
    """
    Función helper para cargar el generador

    Args:
        model_name: Nombre del modelo a cargar

    Returns:
        Instancia del generador
    """
    return LlamadoAtencionGenerator(model_name=model_name)


if __name__ == "__main__":
    # Test básico
    print("Inicializando generador...")
    generator = load_generator()

    print("\nInformación del modelo:")
    info = generator.get_model_info()
    for key, value in info.items():
        if key != "generation_config":
            print(f"  {key}: {value}")

    print("\nGenerando llamado de atención de prueba...")
    texto = generator.generar_llamado(
        tipo_falta="Ausencia Injustificada",
        hechos="El trabajador no asistió a su jornada laboral el día 10 de mayo de 2024.",
        normativa="Artículo 160 N°3 del Código del Trabajo",
        contexto="Primera inasistencia del año",
        reincidencia=False,
        sancion_sugerida="Amonestación verbal",
        gravedad="leve"
    )

    print("\n" + "="*80)
    print("TEXTO GENERADO:")
    print("="*80)
    print(texto)
