"""
SETUP COMPLETO + DEMO
======================
Ejecuta el pipeline completo desde cero:
  1. Genera el dataset de clasificación
  2. Entrena el modelo (Árbol + Random Forest)
  3. Ejecuta el ejemplo end-to-end

Uso:
  cd v2/
  python setup_y_demo.py

Requisito previo:
  pip install -r requirements_v2.txt
"""

import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR / "modelos"))
sys.path.insert(0, str(BASE_DIR / "motor"))
sys.path.insert(0, str(BASE_DIR / "datos"))

print("\n" + "═" * 68)
print("  SETUP — Sistema de Llamados de Atención v2 — PCA")
print("  Arquitectura CRISP-DM: Clasificación ML")
print("═" * 68)

# ─── PASO 1: Generar Dataset ──────────────────────────────────
print("\n[1/3] Generando dataset tabular de clasificación...\n")
from generar_dataset import generar_dataset

dataset_path = BASE_DIR / "datos" / "dataset_clasificacion.csv"
df = generar_dataset(n_por_tipo=100)
df.to_csv(dataset_path, index=False, encoding="utf-8")
print(f"\n  ✓ Dataset: {len(df)} filas guardadas en {dataset_path.name}")

# ─── PASO 2: Entrenar Modelos ─────────────────────────────────
print("\n[2/3] Entrenando clasificadores...\n")
from clasificador import main as entrenar
entrenar()

# ─── PASO 3: Demo End-to-End ──────────────────────────────────
print("\n[3/3] Ejecutando demo completo...\n")
from ejemplo_completo import ejecutar_pipeline, ejecutar_casos_prueba, CASO, asegurar_modelo

asegurar_modelo()
ejecutar_pipeline(CASO)
ejecutar_casos_prueba()

print("\n" + "═" * 68)
print("  SETUP COMPLETADO")
print("  Para iniciar la API:  python app_v2.py")
print("  Documentación:        http://localhost:8001/docs")
print("═" * 68 + "\n")
