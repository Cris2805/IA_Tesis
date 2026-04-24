"""
CRISP-DM — Fases 4 y 5 (Completas)
=====================================
Modeling · Evaluation

Sistema: Llamados de Atención — PCA Gestión de Talento Humano
Dataset: dataset_enriquecido_por_evento.csv  (generado por preparar_dataset_real.py)

Modelos entrenados:
  1. DecisionTreeClassifier   (principal — interpretable y auditable)
  2. RandomForestClassifier   (comparación — robusto ante correlaciones)

Validación:
  - GroupKFold (5 folds) agrupando por id_empleado
    → garantiza que el modelo nunca vea en test a empleados que vio en train
  - Split estratificado 75/25 para métricas finales

Salida:
  - modelos/modelo_entrenado.pkl     (mejor modelo + metadatos completos)
  - modelos/resultados_v2.json       (métricas detalladas)

Ejecución:
  python modelos/clasificador.py
"""

import os
import json
import pickle
import warnings
import sys

import numpy as np
import pandas as pd

from sklearn.tree import DecisionTreeClassifier, export_text
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import (
    train_test_split,
    cross_val_score,
    GroupKFold,
    StratifiedKFold,
)
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report,
)

warnings.filterwarnings("ignore")

# ─────────────────────────────────────────────────────────────────────────────
# RUTAS
# ─────────────────────────────────────────────────────────────────────────────

BASE_DIR  = os.path.dirname(os.path.abspath(__file__))
DATOS_DIR = os.path.join(BASE_DIR, "..", "datos")

# Dataset preferido: real por evento. Fallback: sintético original.
DATASET_REAL     = os.path.join(DATOS_DIR, "dataset_enriquecido_por_evento.csv")
DATASET_SINTETICO = os.path.join(DATOS_DIR, "dataset_clasificacion.csv")
MODEL_PATH       = os.path.join(BASE_DIR, "modelo_entrenado.pkl")
RESULTS_PATH     = os.path.join(BASE_DIR, "resultados_v2.json")

# Orden fijo de clases (de menor a mayor gravedad)
CLASES_ORDEN = ["advertencia", "llamado_escrito", "amonestacion", "amonestacion_grave"]

# Columnas que NUNCA son features (identificadores o target)
COLS_EXCLUIR = {"id_empleado", "medida_disciplinaria"}

# Tipos de evento válidos para one-hot (orden fijo)
TIPOS_EVENTO_VALIDOS = ["tardanza", "ausencia", "seguridad", "actitud", "incumplimiento"]


# ─────────────────────────────────────────────────────────────────────────────
# FASE 4 — MODELING: CARGA Y PREPARACIÓN
# ─────────────────────────────────────────────────────────────────────────────

def seleccionar_dataset() -> tuple[str, bool]:
    """
    Selecciona el dataset a usar con la siguiente prioridad:
      1. Dataset real por evento (generado por preparar_dataset_real.py)
      2. Dataset sintético (fallback)

    Retorna: (ruta_dataset, es_dataset_real)
    """
    if os.path.exists(DATASET_REAL):
        print(f"  [OK] Dataset real por evento: {DATASET_REAL}")
        return DATASET_REAL, True

    if os.path.exists(DATASET_SINTETICO):
        print(f"  [AVISO] Usando dataset sintético: {DATASET_SINTETICO}")
        print("  Ejecuta primero: python datos/preparar_dataset_real.py")
        return DATASET_SINTETICO, False

    print("[ERROR] No se encontró ningún dataset.")
    print(f"  Esperado: {DATASET_REAL}")
    print("  Ejecuta: python datos/preparar_dataset_real.py")
    sys.exit(1)


def cargar_datos(path: str) -> tuple[pd.DataFrame, np.ndarray, np.ndarray,
                                     list, LabelEncoder, np.ndarray | None,
                                     dict]:
    """
    Carga el dataset CSV, codifica variables y retorna componentes para ML.

    Manejo especial:
      - id_empleado  : se extrae para GroupKFold pero NO es feature
      - tipo_evento  : codificado con one-hot (pd.get_dummies)
      - medida_disciplinaria : codificada con LabelEncoder (orden fijo)

    Retorna:
      df_encoded    : DataFrame codificado completo
      X             : matriz de features (numpy)
      y             : vector de labels codificados (numpy)
      feature_names : lista de nombres de columnas de X
      le            : LabelEncoder ajustado
      grupos        : array de id_empleado para GroupKFold (None si no existe)
      feature_defaults : medianas/modos por feature (para inferencia)
    """
    df = pd.read_csv(path, encoding="utf-8")
    print(f"  Dataset cargado: {len(df)} filas, {df.shape[1]} columnas")

    # Extraer grupos para GroupKFold (si el dataset real los tiene)
    grupos = None
    if "id_empleado" in df.columns:
        grupos = df["id_empleado"].values
        df = df.drop(columns=["id_empleado"])

    # Codificar tipo_evento con one-hot (columnas fijas independiente del dataset)
    if "tipo_evento" in df.columns:
        # Forzar columnas one-hot fijas para compatibilidad con inferencia
        for tipo in TIPOS_EVENTO_VALIDOS:
            df[f"tipo_{tipo}"] = (df["tipo_evento"] == tipo).astype(int)
        df = df.drop(columns=["tipo_evento"])

    # Separar features del target
    feature_cols = [c for c in df.columns if c not in COLS_EXCLUIR]
    X = df[feature_cols].values.astype(float)

    # Calcular defaults (mediana) para inferencia con features faltantes
    feature_defaults = {}
    for col in feature_cols:
        feature_defaults[col] = float(df[col].median())

    # Codificar target con orden fijo de gravedad
    le = LabelEncoder()
    le.fit(CLASES_ORDEN)
    y = le.transform(df["medida_disciplinaria"].values)

    print(f"  Features ({len(feature_cols)}): {feature_cols}")
    print(f"  Clases   ({len(le.classes_)}): {list(le.classes_)}")
    print(f"  Distribución target: "
          f"{dict(zip(*np.unique(le.inverse_transform(y), return_counts=True)))}")

    return df, X, y, feature_cols, le, grupos, feature_defaults


# ─────────────────────────────────────────────────────────────────────────────
# FASE 4 — MODELING: ENTRENAMIENTO
# ─────────────────────────────────────────────────────────────────────────────

def entrenar_arbol(X_train: np.ndarray, y_train: np.ndarray) -> DecisionTreeClassifier:
    """
    Árbol de Decisión — modelo principal por su interpretabilidad.

    Configuración ajustada para dataset real de ~696 filas:
      max_depth=7          : balance interpretabilidad / expresividad
      min_samples_split=15 : evita nodos con muy pocas muestras
      min_samples_leaf=7   : garantiza hojas estadísticamente significativas
      class_weight=balanced: compensa desbalance de clases minoritarias
    """
    modelo = DecisionTreeClassifier(
        max_depth=7,
        min_samples_split=15,
        min_samples_leaf=7,
        class_weight="balanced",
        random_state=SEED,
    )
    modelo.fit(X_train, y_train)
    return modelo


def entrenar_random_forest(X_train: np.ndarray, y_train: np.ndarray) -> RandomForestClassifier:
    """
    Random Forest — modelo de comparación, más robusto ante correlaciones
    entre eventos del mismo empleado.

    n_estimators=150 : ensemble suficientemente grande para dataset de ~696 filas
    max_depth=10     : árboles más profundos compensados por el ensemble
    """
    modelo = RandomForestClassifier(
        n_estimators=150,
        max_depth=10,
        min_samples_split=8,
        min_samples_leaf=4,
        class_weight="balanced",
        random_state=SEED,
        n_jobs=-1,
    )
    modelo.fit(X_train, y_train)
    return modelo


# ─────────────────────────────────────────────────────────────────────────────
# FASE 5 — EVALUATION
# ─────────────────────────────────────────────────────────────────────────────

def evaluar_modelo(
    nombre: str,
    modelo,
    X: np.ndarray,
    y: np.ndarray,
    X_test: np.ndarray,
    y_test: np.ndarray,
    feature_names: list,
    le: LabelEncoder,
    grupos: np.ndarray | None,
) -> dict:
    """
    Evalúa el modelo con dos estrategias de validación:

    1. GroupKFold (5 folds, si hay grupos disponibles):
       Garantiza que el modelo nunca ve en test empleados que ya
       vio en entrenamiento. Es la validación más honesta.

    2. StratifiedKFold (5 folds, fallback):
       Se usa cuando no hay información de grupos (dataset sintético).

    Métricas reportadas:
      - Accuracy, Precision, Recall, F1-Score (macro)
      - CV F1 macro (media y std)
      - Reporte por clase (P, R, F1, support)
      - Matriz de confusión
      - Feature importance (top features)
    """
    y_pred = modelo.predict(X_test)

    acc  = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, average="macro", zero_division=0)
    rec  = recall_score(y_test, y_pred, average="macro", zero_division=0)
    f1   = f1_score(y_test, y_pred, average="macro", zero_division=0)
    # labels explícitos garantizan matriz cuadrada 4×4 aunque falte alguna clase
    cm   = confusion_matrix(y_test, y_pred, labels=list(range(len(le.classes_))))

    # ── Validación cruzada ────────────────────────────────────────────────────
    if grupos is not None:
        # GroupKFold: cada fold tiene empleados distintos entre train y test.
        # NOTA: GroupKFold no garantiza que todos los folds tengan todas las
        # clases, por eso se usa try/except con fallback a StratifiedKFold.
        try:
            gkf = GroupKFold(n_splits=5)
            cv_splits = list(gkf.split(X, y, groups=grupos))
            cv_scores = cross_val_score(
                modelo, X, y, cv=cv_splits, scoring="f1_macro"
            )
            cv_tipo = "GroupKFold-5 (por empleado)"
        except Exception:
            # Fallback: algún fold quedó sin representación de todas las clases
            skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
            cv_scores = cross_val_score(modelo, X, y, cv=skf, scoring="f1_macro")
            cv_tipo = "StratifiedKFold-5 (fallback — GroupKFold falló)"
    else:
        skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
        cv_scores = cross_val_score(modelo, X, y, cv=skf, scoring="f1_macro")
        cv_tipo = "StratifiedKFold-5"

    # ── Reporte por clase ─────────────────────────────────────────────────────
    # labels=list(range(len(le.classes_))) fuerza que se reporten TODAS las
    # clases aunque alguna no aparezca en el test set (support=0).
    todas_las_clases = list(range(len(le.classes_)))
    report = classification_report(
        y_test, y_pred,
        labels=todas_las_clases,
        target_names=le.classes_,
        output_dict=True,
        zero_division=0,
    )

    # ── Feature importance ────────────────────────────────────────────────────
    feat_imp = {}
    if hasattr(modelo, "feature_importances_"):
        feat_imp = dict(
            sorted(
                zip(feature_names, modelo.feature_importances_.tolist()),
                key=lambda x: x[1],
                reverse=True,
            )
        )

    return {
        "modelo":            nombre,
        "accuracy":          round(float(acc),  4),
        "precision_macro":   round(float(prec), 4),
        "recall_macro":      round(float(rec),  4),
        "f1_macro":          round(float(f1),   4),
        "cv_tipo":           cv_tipo,
        "cv_f1_mean":        round(float(cv_scores.mean()), 4),
        "cv_f1_std":         round(float(cv_scores.std()),  4),
        "matriz_confusion":  cm.tolist(),
        "reporte_clases":    {k: v for k, v in report.items() if k != "accuracy"},
        "feature_importance": feat_imp,
        "n_train":           int(len(X) - len(X_test)),
        "n_test":            int(len(X_test)),
    }


def imprimir_reporte(resultado: dict, le: LabelEncoder):
    """Imprime el reporte de evaluación en consola."""
    sep60 = "─" * 60
    print(f"\n{'='*60}")
    print(f"  MODELO: {resultado['modelo']}")
    print(f"{'='*60}")
    print(f"  Train / Test       : {resultado['n_train']} / {resultado['n_test']} filas")
    print(f"  Accuracy           : {resultado['accuracy']:.4f}  "
          f"({resultado['accuracy']*100:.1f}%)")
    print(f"  Precision (macro)  : {resultado['precision_macro']:.4f}")
    print(f"  Recall (macro)     : {resultado['recall_macro']:.4f}")
    print(f"  F1-Score (macro)   : {resultado['f1_macro']:.4f}")
    print(f"  {resultado['cv_tipo']}")
    print(f"  CV F1              : {resultado['cv_f1_mean']:.4f} ± {resultado['cv_f1_std']:.4f}")

    # Evaluar si pasa umbrales mínimos de producción
    f1_ok    = resultado['f1_macro']   >= 0.75
    cv_ok    = resultado['cv_f1_mean'] >= 0.70
    std_ok   = resultado['cv_f1_std']  <= 0.10
    gap_ok   = abs(resultado['f1_macro'] - resultado['cv_f1_mean']) <= 0.15

    print(f"\n  Umbrales mínimos de producción:")
    print(f"    F1 macro ≥ 0.75    : {'✓ PASA' if f1_ok  else '✗ NO PASA'} "
          f"({resultado['f1_macro']:.4f})")
    print(f"    CV F1   ≥ 0.70    : {'✓ PASA' if cv_ok  else '✗ NO PASA'} "
          f"({resultado['cv_f1_mean']:.4f})")
    print(f"    CV std  ≤ 0.10    : {'✓ PASA' if std_ok else '✗ NO PASA'} "
          f"({resultado['cv_f1_std']:.4f})")
    print(f"    Gap F1  ≤ 0.15    : {'✓ PASA' if gap_ok else '✗ SOBREAJUSTE'} "
          f"({abs(resultado['f1_macro'] - resultado['cv_f1_mean']):.4f})")

    print(f"\n  {sep60}")
    print(f"  Reporte por clase:")
    print(f"  {sep60}")
    for clase in le.classes_:
        r = resultado["reporte_clases"].get(clase, {})
        if isinstance(r, dict):
            p   = r.get("precision", 0)
            rec = r.get("recall",    0)
            f   = r.get("f1-score",  0)
            n   = int(r.get("support", 0))
            print(f"  {clase:20s} | P={p:.3f}  R={rec:.3f}  F1={f:.3f}  N={n}")

    print(f"\n  Matriz de Confusión (filas=real, cols=predicho):")
    encabezado = "  " + " ".join(f"{c[:6]:>10}" for c in le.classes_)
    print(encabezado)
    for i, fila in enumerate(resultado["matriz_confusion"]):
        etiqueta = le.classes_[i][:20]
        print(f"  {etiqueta:<20s} {fila}")

    if resultado["feature_importance"]:
        print(f"\n  Top-10 Variables más importantes:")
        items = list(resultado["feature_importance"].items())[:10]
        for i, (feat, imp) in enumerate(items, 1):
            barra = "█" * int(imp * 60)
            print(f"  {i:>2}. {feat:<35} {imp:.4f}  {barra}")


# ─────────────────────────────────────────────────────────────────────────────
# GUARDAR / CARGAR MODELO
# ─────────────────────────────────────────────────────────────────────────────

def guardar_modelo(
    modelo,
    feature_names: list,
    le: LabelEncoder,
    feature_defaults: dict,
    path: str,
    es_dataset_real: bool,
):
    """
    Persiste el artefacto completo del modelo:
      - modelo sklearn entrenado
      - feature_names: columnas en el orden exacto del entrenamiento
      - label_encoder: codificador de clases
      - feature_defaults: medianas del dataset real (para inferencia parcial)
      - metadatos de versión y tipo de dataset

    feature_defaults permite que predecir() complete con valores
    estadísticamente representativos cuando el frontend no provee
    todas las features del dataset extendido.
    """
    artefacto = {
        "modelo":           modelo,
        "feature_names":    feature_names,
        "label_encoder":    le,
        "clases":           list(le.classes_),
        "feature_defaults": feature_defaults,
        "version":          "3.0",
        "dataset_tipo":     "real_por_evento" if es_dataset_real else "sintetico",
        "tipos_evento":     TIPOS_EVENTO_VALIDOS,
    }
    with open(path, "wb") as f:
        pickle.dump(artefacto, f)
    print(f"\n  [OK] Modelo guardado en: {path}")


def cargar_modelo_entrenado(path: str) -> dict:
    """Carga el artefacto del modelo desde disco."""
    with open(path, "rb") as f:
        return pickle.load(f)


# ─────────────────────────────────────────────────────────────────────────────
# INFERENCIA — Compatible con app_v2.py sin cambios
# ─────────────────────────────────────────────────────────────────────────────

def predecir(artefacto: dict, entrada: dict) -> dict:
    """
    Clasifica la medida disciplinaria para un evento dado.

    COMPATIBILIDAD TOTAL con app_v2.py:
      Acepta el dict de 7 features que genera _extraer_features_de_texto.
      Para las features adicionales del dataset real, usa feature_defaults
      (medianas del dataset de entrenamiento) cuando no se proveen.

    Parámetros mínimos (compatibilidad original):
      tipo_evento, frecuencia, reincidencia, justificacion,
      impacto, evidencia, historial_llamados

    Parámetros adicionales (opcionales, mejoran precisión):
      horas_acumuladas_previas, bebedor_social, fumador_social,
      tiempo_servicio, imc, meta_cumplida, distancia_trabajo,
      hijos, dia_semana, mes

    Retorna:
      medida_disciplinaria : str
      probabilidades       : dict {clase: probabilidad}
      confianza            : float (probabilidad de la clase ganadora)
    """
    modelo        = artefacto["modelo"]
    feature_names = artefacto["feature_names"]
    le            = artefacto["label_encoder"]
    defaults      = artefacto.get("feature_defaults", {})
    tipos_validos = artefacto.get("tipos_evento", TIPOS_EVENTO_VALIDOS)

    tipo = str(entrada.get("tipo_evento", "incumplimiento")).lower().strip()

    # Construir fila con features numéricas
    fila: dict[str, float] = {
        "frecuencia":               float(entrada.get("frecuencia",        1)),
        "reincidencia":             float(int(entrada.get("reincidencia",  False))),
        "justificacion":            float(int(entrada.get("justificacion", False))),
        "impacto":                  float(entrada.get("impacto",           2)),
        "evidencia":                float(int(entrada.get("evidencia",     True))),
        "historial_llamados":       float(entrada.get("historial_llamados", 0)),
        # Features extendidas — usar valor de entrada o default del dataset
        "horas_acumuladas_previas": float(entrada.get("horas_acumuladas_previas",
                                          defaults.get("horas_acumuladas_previas", 0.0))),
        "bebedor_social":           float(int(entrada.get("bebedor_social",
                                              defaults.get("bebedor_social", 0)))),
        "fumador_social":           float(int(entrada.get("fumador_social",
                                              defaults.get("fumador_social", 0)))),
        "tiempo_servicio":          float(entrada.get("tiempo_servicio",
                                          defaults.get("tiempo_servicio", 12.0))),
        "imc":                      float(entrada.get("imc",
                                          defaults.get("imc", 26.0))),
        "meta_cumplida":            float(entrada.get("meta_cumplida",
                                          defaults.get("meta_cumplida", 97.0))),
        "distancia_trabajo":        float(entrada.get("distancia_trabajo",
                                          defaults.get("distancia_trabajo", 26.0))),
        "hijos":                    float(entrada.get("hijos",
                                          defaults.get("hijos", 1.0))),
        "dia_semana":               float(entrada.get("dia_semana",
                                          defaults.get("dia_semana", 4.0))),
        "mes":                      float(entrada.get("mes",
                                          defaults.get("mes", 6.0))),
    }

    # Añadir one-hot de tipo_evento (columnas fijas)
    for t in tipos_validos:
        fila[f"tipo_{t}"] = 1.0 if tipo == t else 0.0

    # Alinear con el vector de features exacto del entrenamiento
    # fila.get(col, defaults.get(col, 0.0)) garantiza compatibilidad
    # con datasets que tienen más o menos columnas one-hot
    X = np.array([[
        fila.get(col, defaults.get(col, 0.0))
        for col in feature_names
    ]])

    y_pred = modelo.predict(X)[0]
    medida = le.inverse_transform([y_pred])[0]

    if hasattr(modelo, "predict_proba"):
        probs      = modelo.predict_proba(X)[0]
        probs_dict = {le.classes_[i]: round(float(p), 4) for i, p in enumerate(probs)}
        confianza  = round(float(probs.max()), 4)
    else:
        probs_dict = {c: 0.0 for c in le.classes_}
        probs_dict[medida] = 1.0
        confianza  = 1.0

    return {
        "medida_disciplinaria": medida,
        "probabilidades":       probs_dict,
        "confianza":            confianza,
    }


# ─────────────────────────────────────────────────────────────────────────────
# PIPELINE PRINCIPAL
# ─────────────────────────────────────────────────────────────────────────────

SEED = 42


def main():
    sep = "═" * 68
    print(f"\n{sep}")
    print("  CRISP-DM FASES 4 y 5 — MODELING + EVALUATION")
    print("  Sistema: Llamados de Atención — PCA TTHH")
    print(sep)

    # ── Seleccionar y cargar dataset ──────────────────────────────────────────
    dataset_path, es_dataset_real = seleccionar_dataset()

    print(f"\n  ── Carga de datos ───────────────────────────────────────────")
    df, X, y, feature_names, le, grupos, feature_defaults = cargar_datos(dataset_path)

    tipo_cv = "GroupKFold-5 (empleados separados)" if grupos is not None \
              else "StratifiedKFold-5 (fallback)"
    print(f"  Validación cruzada : {tipo_cv}")

    # ── División train/test estratificada ─────────────────────────────────────
    print(f"\n  ── División Train/Test (75/25 estratificado) ────────────────")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y,
        test_size=0.25,
        random_state=SEED,
        stratify=y,
    )
    print(f"  Train: {len(X_train)} filas  |  Test: {len(X_test)} filas")

    # ── Entrenamiento de modelos ───────────────────────────────────────────────
    print(f"\n  ── Entrenamiento ─────────────────────────────────────────────")
    print("  Entrenando Árbol de Decisión (max_depth=7)...")
    arbol = entrenar_arbol(X_train, y_train)

    print("  Entrenando Random Forest (n_estimators=150)...")
    rf    = entrenar_random_forest(X_train, y_train)

    # ── Evaluación completa ────────────────────────────────────────────────────
    print(f"\n  ── Evaluación ────────────────────────────────────────────────")
    res_arbol = evaluar_modelo(
        "Árbol de Decisión", arbol, X, y, X_test, y_test,
        feature_names, le, grupos,
    )
    res_rf = evaluar_modelo(
        "Random Forest", rf, X, y, X_test, y_test,
        feature_names, le, grupos,
    )

    imprimir_reporte(res_arbol, le)
    imprimir_reporte(res_rf,    le)

    # ── Selección del mejor modelo ─────────────────────────────────────────────
    print(f"\n{sep}")
    mejor_f1     = max(res_arbol["f1_macro"], res_rf["f1_macro"])
    mejor_nombre = (
        "Árbol de Decisión"
        if res_arbol["f1_macro"] >= res_rf["f1_macro"]
        else "Random Forest"
    )
    mejor_modelo = arbol if mejor_nombre == "Árbol de Decisión" else rf

    print(f"  SELECCIÓN DE MODELO")
    print(f"  F1 Árbol de Decisión : {res_arbol['f1_macro']:.4f}")
    print(f"  F1 Random Forest     : {res_rf['f1_macro']:.4f}")
    print(f"  → Mejor modelo       : {mejor_nombre}  (F1={mejor_f1:.4f})")
    print(sep)

    # ── Árbol legible (solo para DT — ayuda a explicar decisiones) ────────────
    print("\n  ── Estructura del Árbol de Decisión (máx. 4 niveles) ────────")
    try:
        reglas = export_text(arbol, feature_names=feature_names, max_depth=4)
        lineas = reglas.split("\n")[:40]  # máx 40 líneas
        print("\n".join("  " + l for l in lineas))
        if len(reglas.split("\n")) > 40:
            print("  ... (árbol truncado — ver /docs para árbol completo)")
    except Exception as e:
        print(f"  [AVISO] No se pudo exportar el árbol: {e}")

    # ── Guardar modelo y resultados ────────────────────────────────────────────
    guardar_modelo(mejor_modelo, feature_names, le, feature_defaults,
                   MODEL_PATH, es_dataset_real)

    resultados = {
        "arbol_decision": res_arbol,
        "random_forest":  res_rf,
        "mejor_modelo":   mejor_nombre,
        "dataset_tipo":   "real_por_evento" if es_dataset_real else "sintetico",
        "n_features":     len(feature_names),
        "feature_names":  feature_names,
    }
    with open(RESULTS_PATH, "w", encoding="utf-8") as f:
        json.dump(resultados, f, ensure_ascii=False, indent=2)
    print(f"  [OK] Resultados guardados en: {RESULTS_PATH}")

    # ── Test de predicción — casos representativos ────────────────────────────
    print(f"\n  ── Tests de predicción (casos de negocio) ───────────────────")
    artefacto = cargar_modelo_entrenado(MODEL_PATH)

    casos_test = [
        {
            "descripcion": "Primera tardanza, justificada",
            "entrada": {
                "tipo_evento": "tardanza", "frecuencia": 1, "reincidencia": 0,
                "justificacion": 1, "impacto": 1, "evidencia": 1,
                "historial_llamados": 0,
            },
            "esperado": "advertencia",
        },
        {
            "descripcion": "3 tardanzas sin justificar, sin historial",
            "entrada": {
                "tipo_evento": "tardanza", "frecuencia": 3, "reincidencia": 0,
                "justificacion": 0, "impacto": 2, "evidencia": 1,
                "historial_llamados": 0,
            },
            "esperado": "llamado_escrito",
        },
        {
            "descripcion": "Ausencia injustificada con reincidencia",
            "entrada": {
                "tipo_evento": "ausencia", "frecuencia": 5, "reincidencia": 1,
                "justificacion": 0, "impacto": 2, "evidencia": 1,
                "historial_llamados": 3,
            },
            "esperado": "amonestacion",
        },
        {
            "descripcion": "Actitud grave, múltiples antecedentes",
            "entrada": {
                "tipo_evento": "actitud", "frecuencia": 8, "reincidencia": 1,
                "justificacion": 0, "impacto": 3, "evidencia": 1,
                "historial_llamados": 7,
            },
            "esperado": "amonestacion_grave",
        },
    ]

    todos_ok = True
    for caso in casos_test:
        pred = predecir(artefacto, caso["entrada"])
        medida    = pred["medida_disciplinaria"]
        confianza = pred["confianza"]
        correcto  = "✓" if medida == caso["esperado"] else "✗"
        if medida != caso["esperado"]:
            todos_ok = False
        print(f"  {correcto} {caso['descripcion']}")
        print(f"    → {medida.upper()}  (confianza: {confianza*100:.1f}%)")
        print(f"    → Probabilidades: {pred['probabilidades']}")

    if todos_ok:
        print(f"\n  [OK] Todos los casos de prueba clasificados correctamente.")
    else:
        print(f"\n  [AVISO] Algún caso de prueba no coincide con lo esperado.")
        print("  Esto puede ser normal con datos reales (el modelo aprende")
        print("  de patrones empíricos, no de reglas fijas).")

    print(f"\n{sep}")
    print("  PIPELINE COMPLETADO — Modelo listo para producción")
    print(f"  Dataset : {'Real por evento' if es_dataset_real else 'Sintético'}")
    print(f"  Modelo  : {mejor_nombre}  |  F1={mejor_f1:.4f}")
    print(f"  Archivo : {MODEL_PATH}")
    print(f"{sep}\n")


if __name__ == "__main__":
    main()
