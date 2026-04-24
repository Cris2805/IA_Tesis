"""
CRISP-DM — Fases 3, 4 y 5: Data Preparation + Modeling + Evaluation
======================================================================
Módulo de clasificación ML para PERMISOS LABORALES — PCA

Pipeline completo:
  1. Generación de dataset sintético (reglas de negocio reales)
  2. Preparación de datos (one-hot, label encoding)
  3. Entrenamiento de dos modelos:
     a) Árbol de Decisión (modelo principal — interpretable)
     b) Random Forest    (modelo de comparación — robusto)
  4. Evaluación: accuracy, precision, recall, F1, matriz de confusión
  5. Selección del mejor modelo y persistencia en .pkl

Clases objetivo (sugerencias administrativas):
  - aprobar
  - aprobar_con_cargo_a_vacaciones
  - revision_manual
  - no_recomendable_aprobacion_automatica

Ejecución:
  python modelos/clasificador_permisos.py
"""

import os
import sys
import json
import pickle
import warnings
import random

import numpy as np
import pandas as pd

from sklearn.tree import DecisionTreeClassifier, export_text
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, confusion_matrix, classification_report,
)

warnings.filterwarnings("ignore")

# ── Rutas ──────────────────────────────────────────────────────────────────────
BASE_DIR     = os.path.dirname(os.path.abspath(__file__))
DATOS_DIR    = os.path.join(BASE_DIR, "..", "datos")
DATASET_PATH = os.path.join(DATOS_DIR, "dataset_permisos.csv")
MODEL_PATH   = os.path.join(BASE_DIR, "modelo_permisos.pkl")
RESULTS_PATH = os.path.join(BASE_DIR, "resultados_permisos.json")

# Orden fijo de clases (de más favorable a menos favorable para el trabajador)
CLASES_ORDEN = [
    "aprobar",
    "aprobar_con_cargo_a_vacaciones",
    "revision_manual",
    "no_recomendable_aprobacion_automatica",
]

TIPOS_PERMISO = ["personal", "medico", "familiar", "calamidad", "vacaciones", "otros"]


# ─────────────────────────────────────────────────────────────────────────────
# CRISP-DM FASE 3: DATA PREPARATION — Generación de dataset sintético
# ─────────────────────────────────────────────────────────────────────────────

def _determinar_target(row: dict) -> str:
    """
    Aplica las reglas de negocio del Reglamento Interno PCA para determinar
    la sugerencia administrativa correcta para cada solicitud.

    Estas reglas representan el conocimiento experto del área de TTHH —
    CRISP-DM Fase 1 (Business Understanding) materializado en código.
    """
    tipo    = row["tipo_permiso"]
    dias    = row["dias_solicitados"]
    antic   = row["anticipacion_dias"]
    doc     = row["tiene_documento"]
    urgencia = row["urgencia"]
    asist   = row["asistencia_30dias"]
    atrasos = row["atrasos_30dias"]
    faltas  = row["faltas_injustificadas_30dias"]
    prev    = row["permisos_previos_90dias"]
    saldo   = row["saldo_vacaciones"]

    # ── Regla 1: Historial grave → no recomendable ──────────────────────────
    if faltas >= 3 and atrasos >= 5:
        return "no_recomendable_aprobacion_automatica"
    if prev >= 6 and faltas >= 2:
        return "no_recomendable_aprobacion_automatica"
    if faltas >= 4:
        return "no_recomendable_aprobacion_automatica"
    if tipo == "personal" and not doc and antic == 0 and faltas >= 2 and atrasos >= 5:
        return "no_recomendable_aprobacion_automatica"

    # ── Regla 2: Médico o calamidad con documento → aprobar ─────────────────
    if tipo in ("medico", "calamidad") and doc and faltas <= 1 and atrasos <= 3:
        if urgencia >= 1 or antic >= 1:
            return "aprobar"
        if urgencia == 0 and antic == 0 and atrasos >= 2:
            return "revision_manual"
        return "aprobar"

    # ── Regla 3: Médico sin documento → revisión ────────────────────────────
    if tipo == "medico" and not doc and urgencia == 0:
        return "revision_manual"

    # ── Regla 4: Vacaciones planificadas con saldo → aprobar ────────────────
    if tipo == "vacaciones" and doc and antic >= 5 and saldo >= dias and atrasos <= 3 and faltas <= 1:
        return "aprobar"
    if tipo == "vacaciones" and saldo >= dias and antic >= 3 and faltas == 0:
        return "aprobar"

    # ── Regla 5: Familiar con documento y anticipación → aprobar ────────────
    if tipo == "familiar" and doc and antic >= 2 and atrasos <= 3 and faltas <= 1:
        return "aprobar"

    # ── Regla 6: Personal con saldo vacacional → cargo vacaciones ────────────
    if tipo == "personal" and not doc and saldo >= dias + 1 and atrasos <= 3 and faltas == 0:
        return "aprobar_con_cargo_a_vacaciones"
    if tipo == "personal" and doc and saldo >= dias and atrasos <= 4 and faltas <= 1:
        return "aprobar_con_cargo_a_vacaciones"
    if tipo == "personal" and not doc and saldo >= dias and atrasos <= 2 and faltas == 0 and prev <= 3:
        return "aprobar_con_cargo_a_vacaciones"

    # ── Regla 7: Sin anticipación + sin documento → revisión ────────────────
    if antic == 0 and not doc and urgencia == 0:
        return "revision_manual"

    # ── Regla 8: Muchos días sin documento → revisión ────────────────────────
    if dias >= 4 and not doc and atrasos >= 2:
        return "revision_manual"

    # ── Regla 9: Historial moderadamente malo → revisión ────────────────────
    if atrasos >= 4 and faltas >= 1:
        return "revision_manual"
    if prev >= 4 and atrasos >= 3:
        return "revision_manual"

    # ── Regla 10: Otros tipos sin documento suficiente → cargo vacaciones ────
    if not doc and saldo >= dias and faltas == 0 and atrasos <= 3:
        return "aprobar_con_cargo_a_vacaciones"

    # ── Regla 11: Buen historial con documento → aprobar ────────────────────
    indice_puntualidad = (asist / 30.0) - (atrasos * 0.1) - (faltas * 0.2)
    if doc and indice_puntualidad >= 0.7 and atrasos <= 2 and faltas == 0:
        return "aprobar"

    # ── Regla 12 (fallback): Revisión manual ─────────────────────────────────
    return "revision_manual"


def generar_dataset(n: int = 850, seed: int = 42) -> pd.DataFrame:
    """
    Genera un dataset sintético con n ejemplos usando las reglas de negocio.

    CRISP-DM Fase 3 — Data Preparation:
    - Distribución realista de tipos de permiso
    - Generación de features en rangos válidos
    - Aplicación de reglas de negocio para definir la etiqueta objetivo
    - Sin datos nulos (todos los campos son obligatorios)
    """
    random.seed(seed)
    np.random.seed(seed)

    registros = []

    for _ in range(n):
        tipo     = np.random.choice(
            TIPOS_PERMISO,
            p=[0.30, 0.25, 0.18, 0.10, 0.12, 0.05]
        )
        dias     = np.random.randint(1, 11)
        antic    = np.random.randint(0, 16)
        doc      = int(np.random.choice([0, 1], p=[0.38, 0.62]))
        urgencia = int(np.random.choice([0, 1, 2], p=[0.60, 0.30, 0.10]))
        asist    = np.random.randint(18, 31)
        atrasos  = int(np.random.choice(
            [0, 1, 2, 3, 4, 5, 6, 7, 8],
            p=[0.28, 0.22, 0.18, 0.12, 0.08, 0.05, 0.03, 0.02, 0.02]
        ))
        faltas   = int(np.random.choice(
            [0, 1, 2, 3, 4, 5],
            p=[0.52, 0.24, 0.12, 0.07, 0.03, 0.02]
        ))
        prev     = int(np.random.choice(
            [0, 1, 2, 3, 4, 5, 6, 7],
            p=[0.20, 0.25, 0.22, 0.15, 0.09, 0.05, 0.02, 0.02]
        ))
        saldo    = np.random.randint(0, 26)

        fila = {
            "tipo_permiso":                tipo,
            "dias_solicitados":            dias,
            "anticipacion_dias":           antic,
            "tiene_documento":             doc,
            "urgencia":                    urgencia,
            "asistencia_30dias":           asist,
            "atrasos_30dias":              atrasos,
            "faltas_injustificadas_30dias": faltas,
            "permisos_previos_90dias":     prev,
            "saldo_vacaciones":            saldo,
        }

        fila["salida_objetivo"] = _determinar_target(fila)
        registros.append(fila)

    df = pd.DataFrame(registros)

    # Mostrar distribución de clases
    print("\n[Dataset] Distribución de clases (salida_objetivo):")
    for clase, cnt in df["salida_objetivo"].value_counts().items():
        print(f"  {clase:46s}: {cnt:4d}  ({cnt/len(df)*100:.1f}%)")

    return df


# ─────────────────────────────────────────────────────────────────────────────
# CRISP-DM FASE 3: DATA PREPARATION — Codificación
# ─────────────────────────────────────────────────────────────────────────────

def preparar_datos(df: pd.DataFrame):
    """
    Codifica variables categóricas y separa features del target.

    - tipo_permiso → one-hot encoding (6 columnas binarias)
    - salida_objetivo → LabelEncoder con CLASES_ORDEN fijo
    """
    df_enc = pd.get_dummies(df, columns=["tipo_permiso"], prefix="tipo")

    feature_cols = [c for c in df_enc.columns if c != "salida_objetivo"]
    X = df_enc[feature_cols].values

    le = LabelEncoder()
    le.fit(CLASES_ORDEN)
    y = le.transform(df_enc["salida_objetivo"].values)

    print(f"\n[Datos] Features ({len(feature_cols)}): {feature_cols}")
    print(f"[Datos] Clases ({len(le.classes_)}): {list(le.classes_)}")

    return X, y, feature_cols, le


# ─────────────────────────────────────────────────────────────────────────────
# CRISP-DM FASE 4: MODELING — Entrenamiento de modelos
# ─────────────────────────────────────────────────────────────────────────────

def entrenar_arbol(X_train, y_train) -> DecisionTreeClassifier:
    """
    Árbol de Decisión — Modelo principal.

    Justificación CRISP-DM:
    - Interpretable: las reglas pueden explicarse al área de TTHH
    - Coherente con normativa: las ramas siguen la lógica reglamentaria
    - max_depth=7: equilibrio entre interpretabilidad y accuracy
    """
    modelo = DecisionTreeClassifier(
        max_depth=7,
        min_samples_split=8,
        min_samples_leaf=4,
        class_weight="balanced",
        random_state=42,
    )
    modelo.fit(X_train, y_train)
    return modelo


def entrenar_random_forest(X_train, y_train) -> RandomForestClassifier:
    """
    Random Forest — Modelo de comparación.

    Justificación CRISP-DM:
    - Mayor robustez y menor varianza que un árbol único
    - Útil para validar que el árbol no sobreajusta
    - Se mantiene como referencia de comparación
    """
    modelo = RandomForestClassifier(
        n_estimators=120,
        max_depth=9,
        min_samples_split=5,
        min_samples_leaf=2,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1,
    )
    modelo.fit(X_train, y_train)
    return modelo


# ─────────────────────────────────────────────────────────────────────────────
# CRISP-DM FASE 5: EVALUATION — Métricas
# ─────────────────────────────────────────────────────────────────────────────

def evaluar_modelo(nombre: str, modelo, X_test, y_test,
                   feature_names: list, le: LabelEncoder) -> dict:
    """Evalúa el modelo y retorna métricas completas."""
    y_pred    = modelo.predict(X_test)
    acc       = accuracy_score(y_test, y_pred)
    prec      = precision_score(y_test, y_pred, average="macro", zero_division=0)
    rec       = recall_score(y_test, y_pred, average="macro", zero_division=0)
    f1        = f1_score(y_test, y_pred, average="macro", zero_division=0)
    cm        = confusion_matrix(y_test, y_pred)
    cv_scores = cross_val_score(modelo, X_test, y_test, cv=5, scoring="f1_macro")
    report    = classification_report(
        y_test, y_pred,
        target_names=le.classes_,
        output_dict=True,
        zero_division=0,
    )
    feat_imp = {}
    if hasattr(modelo, "feature_importances_"):
        importancias = modelo.feature_importances_
        feat_imp = dict(sorted(
            zip(feature_names, importancias.tolist()),
            key=lambda x: x[1], reverse=True,
        ))

    return {
        "modelo":             nombre,
        "accuracy":           round(float(acc), 4),
        "precision_macro":    round(float(prec), 4),
        "recall_macro":       round(float(rec), 4),
        "f1_macro":           round(float(f1), 4),
        "cv_f1_mean":         round(float(cv_scores.mean()), 4),
        "cv_f1_std":          round(float(cv_scores.std()), 4),
        "matriz_confusion":   cm.tolist(),
        "reporte_clases":     {k: v for k, v in report.items() if k != "accuracy"},
        "feature_importance": feat_imp,
    }


def imprimir_reporte(resultado: dict, le: LabelEncoder):
    nombre = resultado["modelo"]
    print(f"\n{'='*62}")
    print(f"  MODELO: {nombre}")
    print(f"{'='*62}")
    print(f"  Accuracy:          {resultado['accuracy']:.4f}  ({resultado['accuracy']*100:.1f}%)")
    print(f"  Precision (macro): {resultado['precision_macro']:.4f}")
    print(f"  Recall (macro):    {resultado['recall_macro']:.4f}")
    print(f"  F1-Score (macro):  {resultado['f1_macro']:.4f}")
    print(f"  CV F1 (5-fold):    {resultado['cv_f1_mean']:.4f} ± {resultado['cv_f1_std']:.4f}")
    print(f"\n  Reporte por clase:")
    for clase in le.classes_:
        r = resultado["reporte_clases"].get(clase, {})
        if isinstance(r, dict):
            print(
                f"  {clase:46s} | "
                f"P={r.get('precision', 0):.3f} "
                f"R={r.get('recall', 0):.3f} "
                f"F1={r.get('f1-score', 0):.3f}"
            )
    print(f"\n  Matriz de Confusión:")
    for i, fila in enumerate(resultado["matriz_confusion"]):
        print(f"  [{le.classes_[i][:30]:30s}] {fila}")
    if resultado["feature_importance"]:
        print(f"\n  Top-5 Variables más importantes:")
        for i, (feat, imp) in enumerate(list(resultado["feature_importance"].items())[:5]):
            bar = "█" * int(imp * 40)
            print(f"  {i+1}. {feat:35s} {imp:.4f} {bar}")


# ─────────────────────────────────────────────────────────────────────────────
# PERSISTENCIA
# ─────────────────────────────────────────────────────────────────────────────

def guardar_modelo(modelo, feature_names: list, le: LabelEncoder, path: str):
    """Serializa el modelo con joblib compatible (pickle)."""
    artefacto = {
        "modelo":        modelo,
        "feature_names": feature_names,
        "label_encoder": le,
        "clases":        list(le.classes_),
        "tipos_permiso": TIPOS_PERMISO,
        "version":       "1.0-permisos",
    }
    with open(path, "wb") as f:
        pickle.dump(artefacto, f)
    print(f"\n[OK] Modelo permisos guardado en: {path}")


def cargar_modelo_permisos(path: str) -> dict:
    """Carga el artefacto guardado."""
    with open(path, "rb") as f:
        return pickle.load(f)


# ─────────────────────────────────────────────────────────────────────────────
# INFERENCIA
# ─────────────────────────────────────────────────────────────────────────────

def predecir_permiso(artefacto: dict, entrada: dict) -> dict:
    """
    Realiza una predicción sobre una solicitud de permiso.

    Args:
        artefacto: dict cargado del .pkl
        entrada: dict con las features de la solicitud

    Campos de entrada esperados:
        tipo_permiso, dias_solicitados, anticipacion_dias,
        tiene_documento, urgencia, asistencia_30dias,
        atrasos_30dias, faltas_injustificadas_30dias,
        permisos_previos_90dias, saldo_vacaciones

    Returns:
        dict con: sugerencia, probabilidades, confianza
    """
    modelo        = artefacto["modelo"]
    feature_names = artefacto["feature_names"]
    le            = artefacto["label_encoder"]
    tipos_permiso = artefacto.get("tipos_permiso", TIPOS_PERMISO)

    tipo = entrada["tipo_permiso"].lower().strip()

    fila = {
        "dias_solicitados":             entrada["dias_solicitados"],
        "anticipacion_dias":            entrada["anticipacion_dias"],
        "tiene_documento":              int(entrada["tiene_documento"]),
        "urgencia":                     entrada["urgencia"],
        "asistencia_30dias":            entrada["asistencia_30dias"],
        "atrasos_30dias":               entrada["atrasos_30dias"],
        "faltas_injustificadas_30dias": entrada["faltas_injustificadas_30dias"],
        "permisos_previos_90dias":      entrada["permisos_previos_90dias"],
        "saldo_vacaciones":             entrada["saldo_vacaciones"],
    }
    for t in tipos_permiso:
        fila[f"tipo_{t}"] = 1 if tipo == t else 0

    X      = np.array([[fila.get(col, 0) for col in feature_names]])
    y_pred = modelo.predict(X)[0]
    sug    = le.inverse_transform([y_pred])[0]

    if hasattr(modelo, "predict_proba"):
        probs      = modelo.predict_proba(X)[0]
        probs_dict = {le.classes_[i]: round(float(p), 4) for i, p in enumerate(probs)}
        confianza  = round(float(probs.max()), 4)
    else:
        probs_dict = {}
        confianza  = 1.0

    return {
        "sugerencia":     sug,
        "probabilidades": probs_dict,
        "confianza":      confianza,
    }


# ─────────────────────────────────────────────────────────────────────────────
# PIPELINE PRINCIPAL (CRISP-DM Completo)
# ─────────────────────────────────────────────────────────────────────────────

def main():
    print("\n" + "═" * 62)
    print("  CRISP-DM — Módulo de PERMISOS con IA")
    print("  Fases: Data Preparation + Modeling + Evaluation")
    print("═" * 62)

    # ── FASE 3: Generar dataset ────────────────────────────────────────────
    print("\n[FASE 3] Generando dataset sintético (850 registros)...")
    os.makedirs(DATOS_DIR, exist_ok=True)
    df = generar_dataset(n=850, seed=42)
    df.to_csv(DATASET_PATH, index=False, encoding="utf-8")
    print(f"[OK] Dataset guardado en: {DATASET_PATH}")

    # ── FASE 3: Preparar datos ────────────────────────────────────────────
    print("\n[FASE 3] Preparando datos (codificación one-hot y LabelEncoder)...")
    X, y, feature_names, le = preparar_datos(df)

    # División train/test 80/20 estratificada
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    print(f"\n[Split] Train: {len(X_train)} | Test: {len(X_test)}")
    labels, counts = np.unique(le.inverse_transform(y_test), return_counts=True)
    print(f"[Split] Distribución test: {dict(zip(labels, counts))}")

    # ── FASE 4: Entrenar modelos ──────────────────────────────────────────
    print("\n[FASE 4] Entrenando Árbol de Decisión...")
    arbol = entrenar_arbol(X_train, y_train)

    print("[FASE 4] Entrenando Random Forest...")
    rf    = entrenar_random_forest(X_train, y_train)

    # ── FASE 5: Evaluar ───────────────────────────────────────────────────
    print("\n[FASE 5] Evaluando modelos...")
    res_arbol = evaluar_modelo("Árbol de Decisión", arbol, X_test, y_test, feature_names, le)
    res_rf    = evaluar_modelo("Random Forest",     rf,    X_test, y_test, feature_names, le)

    imprimir_reporte(res_arbol, le)
    imprimir_reporte(res_rf,    le)

    # ── Selección del mejor modelo ────────────────────────────────────────
    print("\n" + "═" * 62)
    mejor_nombre = (
        "Árbol de Decisión"
        if res_arbol["f1_macro"] >= res_rf["f1_macro"]
        else "Random Forest"
    )
    mejor_modelo = arbol if mejor_nombre == "Árbol de Decisión" else rf
    print(f"  Mejor modelo: {mejor_nombre}")
    print(f"  F1 Árbol:     {res_arbol['f1_macro']:.4f}")
    print(f"  F1 Forest:    {res_rf['f1_macro']:.4f}")
    print("═" * 62)

    if mejor_nombre == "Árbol de Decisión":
        print("\n── Estructura del Árbol (primeros 5 niveles) ──")
        reglas = export_text(arbol, feature_names=feature_names, max_depth=5)
        print(reglas[:2000])

    # ── FASE 6: Persistencia ──────────────────────────────────────────────
    guardar_modelo(mejor_modelo, feature_names, le, MODEL_PATH)

    resultados = {
        "arbol_decision": res_arbol,
        "random_forest":  res_rf,
        "mejor_modelo":   mejor_nombre,
        "clases":         list(le.classes_),
        "features":       feature_names,
    }
    with open(RESULTS_PATH, "w", encoding="utf-8") as f:
        json.dump(resultados, f, ensure_ascii=False, indent=2)
    print(f"[OK] Resultados guardados en: {RESULTS_PATH}")

    # ── Test de predicción ────────────────────────────────────────────────
    print("\n── Test: permiso personal, 2 días, sin doc, con saldo ──")
    artefacto = cargar_modelo_permisos(MODEL_PATH)
    pred = predecir_permiso(artefacto, {
        "tipo_permiso":                "personal",
        "dias_solicitados":            2,
        "anticipacion_dias":           1,
        "tiene_documento":             False,
        "urgencia":                    0,
        "asistencia_30dias":           26,
        "atrasos_30dias":              2,
        "faltas_injustificadas_30dias": 0,
        "permisos_previos_90dias":     1,
        "saldo_vacaciones":            8,
    })
    print(f"  Sugerencia: {pred['sugerencia'].upper()}")
    print(f"  Confianza:  {pred['confianza']*100:.1f}%")
    print(f"  Probabilidades: {pred['probabilidades']}")

    print("\n── Test: permiso médico urgente con documento ──")
    pred2 = predecir_permiso(artefacto, {
        "tipo_permiso":                "medico",
        "dias_solicitados":            2,
        "anticipacion_dias":           0,
        "tiene_documento":             True,
        "urgencia":                    2,
        "asistencia_30dias":           28,
        "atrasos_30dias":              1,
        "faltas_injustificadas_30dias": 0,
        "permisos_previos_90dias":     0,
        "saldo_vacaciones":            15,
    })
    print(f"  Sugerencia: {pred2['sugerencia'].upper()}")
    print(f"  Confianza:  {pred2['confianza']*100:.1f}%")

    print("\n[COMPLETADO] Pipeline CRISP-DM para PERMISOS ejecutado correctamente.\n")


if __name__ == "__main__":
    main()
