"""
Evaluacion del modelo GPT-2 con metricas reales
"""
import json
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM
from evaluate import load
import numpy as np

# Cargar metricas
bleu = load("bleu")
rouge = load("rouge")

# Cargar modelo
MODEL_PATH = "./models/checkpoints/modelo-pca-limpio"
tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH)
model = AutoModelForCausalLM.from_pretrained(MODEL_PATH)
model.eval()

# Cargar test set (20% del dataset)
with open('./datos/completo/dataset_limpio.json', 'r', encoding='utf-8') as f:
    datos = json.load(f)

# Split: 80% train, 20% test
split = int(len(datos) * 0.8)
test_data = datos[split:]

print(f"Evaluando en {len(test_data)} ejemplos...")

predictions = []
references = []

for ejemplo in test_data:
    prompt = ejemplo['texto_generado'][:100]  # Primeros 100 chars como prompt

    inputs = tokenizer(prompt, return_tensors="pt", max_length=128, truncation=True)

    with torch.no_grad():
        outputs = model.generate(
            inputs["input_ids"],
            max_new_tokens=200,
            temperature=0.7,
            do_sample=True
        )

    pred = tokenizer.decode(outputs[0], skip_special_tokens=True)
    ref = ejemplo['texto_generado']

    predictions.append(pred)
    references.append([ref])  # BLEU necesita lista de referencias

# Calcular metricas
bleu_score = bleu.compute(predictions=predictions, references=references)
rouge_scores = rouge.compute(predictions=predictions, references=references)

print("\n=== METRICAS ===")
print(f"BLEU-4: {bleu_score['bleu']:.4f}")
print(f"ROUGE-1: {rouge_scores['rouge1']:.4f}")
print(f"ROUGE-L: {rouge_scores['rougeL']:.4f}")

# Perplexity
total_loss = 0
for ejemplo in test_data:
    inputs = tokenizer(ejemplo['texto_generado'], return_tensors="pt", max_length=512, truncation=True)
    with torch.no_grad():
        outputs = model(**inputs, labels=inputs["input_ids"])
        total_loss += outputs.loss.item()

perplexity = np.exp(total_loss / len(test_data))
print(f"Perplexity: {perplexity:.2f}")

print("\n=== INTERPRETACION ===")
print("BLEU > 0.3 = Bueno")
print("ROUGE > 0.4 = Bueno")
print("Perplexity < 50 = Bueno")
