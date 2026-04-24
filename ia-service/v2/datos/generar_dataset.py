"""
CRISP-DM — Fase: Data Understanding + Data Preparation
=======================================================
Genera un dataset TABULAR para clasificación de medidas disciplinarias.

Variables de entrada (features):
  - tipo_evento     : tipo de falta (tardanza, ausencia, seguridad, actitud, incumplimiento)
  - frecuencia      : número de veces ocurrida en el período (1–10)
  - reincidencia    : ya tuvo sanción previa por el mismo motivo (0/1)
  - justificacion   : presentó justificación válida (0/1)
  - impacto         : nivel de impacto operacional (1=bajo, 2=medio, 3=alto)
  - evidencia       : existe evidencia documentada (0/1)
  - historial_llamados : número de llamados previos en el expediente (0–5)

Variable objetivo:
  - medida_disciplinaria:
      'advertencia'        → notificación verbal registrada (menor gravedad)
      'llamado_escrito'    → llamado de atención por escrito
      'amonestacion'       → amonestación formal grave
      'amonestacion_grave' → amonestación gravísima (puede derivar en despido)

Regla de negocio para el etiquetado (coherente y determinista):
  score = base_tipo + freq_score + reincidencia*2 - justificacion
          + impacto + evidencia + historial_score + ruido
  advertencia      → score <= 3
  llamado_escrito  → 4 <= score <= 6
  amonestacion     → 7 <= score <= 9
  amonestacion_grave → score >= 10
"""

import pandas as pd
import numpy as np
import os
import random

# Semilla para reproducibilidad
SEED = 42
np.random.seed(SEED)
random.seed(SEED)

# ─────────────────────────────────────────────────────────
# 1. PARÁMETROS DE NEGOCIO
# ─────────────────────────────────────────────────────────

TIPOS_EVENTO = ["tardanza", "ausencia", "seguridad", "actitud", "incumplimiento"]

# Peso base por tipo de falta (refleja gravedad intrínseca)
GRAVEDAD_BASE = {
    "tardanza":       1,
    "ausencia":       2,
    "incumplimiento": 2,
    "actitud":        3,
    "seguridad":      4,
}

# Etiquetas de medida (ordenadas de menor a mayor)
CLASES = ["advertencia", "llamado_escrito", "amonestacion", "amonestacion_grave"]


def calcular_score(tipo: str, frecuencia: int, reincidencia: int,
                   justificacion: int, impacto: int,
                   evidencia: int, historial: int,
                   ruido: float = 0.0) -> float:
    """
    Calcula el score de gravedad con ruido controlado para variabilidad realista.
    El ruido simula factores contextuales no capturados por las variables.
    """
    base       = GRAVEDAD_BASE[tipo]
    freq_score = min(frecuencia // 2, 3)          # 0 a 3
    hist_score = min(historial // 2, 2)           # 0 a 2

    score = (base
             + freq_score
             + reincidencia * 2
             - justificacion
             + impacto
             + evidencia
             + hist_score
             + ruido)
    return score


def etiquetar(score: float) -> str:
    """Convierte score numérico en clase de medida disciplinaria."""
    if score <= 3:
        return "advertencia"
    elif score <= 6:
        return "llamado_escrito"
    elif score <= 9:
        return "amonestacion"
    else:
        return "amonestacion_grave"


# ─────────────────────────────────────────────────────────
# 2. GENERACIÓN DE FILAS SINTÉTICAS
# ─────────────────────────────────────────────────────────

def generar_fila(tipo: str) -> dict:
    """Genera una fila sintética coherente con reglas de negocio."""

    frecuencia   = np.random.randint(1, 11)       # 1-10
    reincidencia = np.random.randint(0, 2)         # 0 o 1
    justificacion = np.random.randint(0, 2)        # 0 o 1
    impacto      = np.random.randint(1, 4)         # 1-3
    evidencia    = np.random.randint(0, 2)         # 0 o 1
    historial    = np.random.randint(0, 6)         # 0-5

    # Ruido: simula variabilidad contextual real (±1)
    ruido = np.random.uniform(-1.0, 1.0)

    score = calcular_score(
        tipo, frecuencia, reincidencia,
        justificacion, impacto, evidencia, historial, ruido
    )
    medida = etiquetar(score)

    return {
        "tipo_evento":          tipo,
        "frecuencia":           frecuencia,
        "reincidencia":         reincidencia,
        "justificacion":        justificacion,
        "impacto":              impacto,
        "evidencia":            evidencia,
        "historial_llamados":   historial,
        "medida_disciplinaria": medida,
    }


# ─────────────────────────────────────────────────────────
# 3. GENERAR DATASET BALANCEADO
# ─────────────────────────────────────────────────────────

def generar_dataset(n_por_tipo: int = 100) -> pd.DataFrame:
    """
    Genera n_por_tipo filas por cada tipo de evento → 500 filas total.
    Después de generar, fuerza un mínimo de ejemplos por clase para
    garantizar que el clasificador aprenda todas las clases.
    """
    filas = []

    print(f"Generando dataset: {n_por_tipo} filas × {len(TIPOS_EVENTO)} tipos...\n")

    for tipo in TIPOS_EVENTO:
        tipo_filas = [generar_fila(tipo) for _ in range(n_por_tipo)]
        filas.extend(tipo_filas)
        dist = {}
        for f in tipo_filas:
            m = f["medida_disciplinaria"]
            dist[m] = dist.get(m, 0) + 1
        print(f"  {tipo:15s}: {dist}")

    df = pd.DataFrame(filas)

    # ── Forzar mínimo 20 ejemplos por clase para clases raras ──────────────
    min_por_clase = 20
    for clase in CLASES:
        df_clase = df[df["medida_disciplinaria"] == clase]
        faltantes = min_por_clase - len(df_clase)
        if faltantes > 0:
            extras = _generar_ejemplos_forzados(clase, faltantes)
            df = pd.concat([df, pd.DataFrame(extras)], ignore_index=True)
            print(f"  [ajuste] clase '{clase}': +{faltantes} filas añadidas")

    # Mezclar aleatoriamente
    df = df.sample(frac=1, random_state=SEED).reset_index(drop=True)

    print(f"\nDistribución final de clases:")
    print(df["medida_disciplinaria"].value_counts().to_string())
    print(f"\nTotal filas: {len(df)}")

    return df


def _generar_ejemplos_forzados(clase: str, n: int) -> list:
    """
    Genera filas que con alta probabilidad caen en la clase objetivo.
    Se usa solo para balancear clases raras.
    """
    filas = []
    intentos = 0
    while len(filas) < n and intentos < n * 50:
        intentos += 1
        tipo = random.choice(TIPOS_EVENTO)
        f = generar_fila(tipo)

        # Ajustar features para forzar la clase deseada
        if clase == "advertencia":
            f["frecuencia"]          = random.randint(1, 2)
            f["reincidencia"]        = 0
            f["justificacion"]       = 1
            f["impacto"]             = 1
            f["evidencia"]           = 0
            f["historial_llamados"]  = 0
            f["tipo_evento"]         = "tardanza"
        elif clase == "amonestacion_grave":
            f["frecuencia"]          = random.randint(6, 10)
            f["reincidencia"]        = 1
            f["justificacion"]       = 0
            f["impacto"]             = 3
            f["evidencia"]           = 1
            f["historial_llamados"]  = random.randint(3, 5)
            f["tipo_evento"]         = random.choice(["seguridad", "actitud"])

        score = calcular_score(
            f["tipo_evento"], f["frecuencia"], f["reincidencia"],
            f["justificacion"], f["impacto"], f["evidencia"],
            f["historial_llamados"], 0.0
        )
        f["medida_disciplinaria"] = etiquetar(score)

        if f["medida_disciplinaria"] == clase:
            filas.append(f)

    return filas


# ─────────────────────────────────────────────────────────
# 4. PUNTO DE ENTRADA
# ─────────────────────────────────────────────────────────

if __name__ == "__main__":
    df = generar_dataset(n_por_tipo=100)

    # Guardar
    out_dir = os.path.dirname(os.path.abspath(__file__))
    out_path = os.path.join(out_dir, "dataset_clasificacion.csv")
    df.to_csv(out_path, index=False, encoding="utf-8")
    print(f"\n[OK] Dataset guardado en: {out_path}")

    # Vista previa
    print("\n── Primeras 5 filas ──────────────────────────────────────────────")
    print(df.head(5).to_string(index=False))
    print("\n── Tipos de datos ───────────────────────────────────────────────")
    print(df.dtypes.to_string())
