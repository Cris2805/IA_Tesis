"""
EJEMPLO COMPLETO END-TO-END
============================
Demuestra el pipeline completo del sistema v2:

  Entrada: "El trabajador llegó tarde 3 veces sin justificar"
           (interpretado como datos estructurados)

  Pipeline:
    1. Datos estructurados → Clasificador ML
    2. Clasificador → medida_disciplinaria
    3. medida + datos → Normativa controlada
    4. datos estructurados → Motor de redacción
    5. Todo → Plantilla → Documento final

  Salida:
    - Clasificación con confianza
    - Normativa aplicable
    - Documento formal completo

Ejecutar:
  cd v2/
  python ejemplo_completo.py

  (Requiere haber ejecutado primero el pipeline de entrenamiento)
"""

import os
import sys
from pathlib import Path

# ── Setup de paths ────────────────────────────────────────
BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR / "modelos"))
sys.path.insert(0, str(BASE_DIR / "motor"))
sys.path.insert(0, str(BASE_DIR / "datos"))


def separador(titulo: str = "", ancho: int = 68):
    if titulo:
        pad = (ancho - len(titulo) - 2) // 2
        print(f"{'═'*pad} {titulo} {'═'*pad}")
    else:
        print("═" * ancho)


def seccion(titulo: str):
    print(f"\n{'─'*68}")
    print(f"  {titulo}")
    print(f"{'─'*68}")


# ─────────────────────────────────────────────────────────
# PASO 0: VERIFICAR Y ENTRENAR SI NO HAY MODELO
# ─────────────────────────────────────────────────────────

def asegurar_modelo():
    """Verifica que el modelo exista; si no, ejecuta el pipeline completo."""
    from clasificador import MODEL_PATH, DATASET_PATH

    if not os.path.exists(DATASET_PATH):
        print("[SETUP] Generando dataset de clasificación...")
        from generar_dataset import generar_dataset
        import os as _os
        df = generar_dataset(n_por_tipo=100)
        out_path = DATASET_PATH
        _os.makedirs(os.path.dirname(out_path), exist_ok=True)
        df.to_csv(out_path, index=False, encoding="utf-8")
        print(f"[OK] Dataset guardado: {out_path}\n")

    if not os.path.exists(MODEL_PATH):
        print("[SETUP] Entrenando modelo de clasificación...")
        from clasificador import main as entrenar
        entrenar()
        print()


# ─────────────────────────────────────────────────────────
# PASO 1: DEFINIR EL CASO
# ─────────────────────────────────────────────────────────

# Entrada del usuario (texto libre, interpretado como datos estructurados)
# "El trabajador llegó tarde 3 veces sin justificar"
#
# La interpretación produce estas variables:
#
CASO = {
    # Variables para el clasificador
    "tipo_evento":        "tardanza",     # → llegadas tarde
    "frecuencia":         3,              # → 3 veces
    "reincidencia":       False,          # → primera sanción
    "justificacion":      False,          # → sin justificar
    "impacto":            2,              # → impacto moderado (asumido)
    "evidencia":          True,           # → registro de asistencia
    "historial_llamados": 0,              # → sin historial previo
    # Variables para el documento
    "nombre_trabajador":  "Juan Carlos Pérez González",
    "cargo":              "Operario de Producción",
    "ciudad":             "Quito",
}


# ─────────────────────────────────────────────────────────
# PIPELINE PRINCIPAL
# ─────────────────────────────────────────────────────────

def ejecutar_pipeline(caso: dict):
    """Ejecuta el pipeline completo y muestra los resultados."""

    from clasificador import cargar_modelo_entrenado, predecir, MODEL_PATH
    from normativas import (
        obtener_normativa,
        obtener_descripcion_medida,
        obtener_tipo_infraccion,
    )
    from plantillas_v2 import construir_documento_v2

    separador()
    print("  SISTEMA DE LLAMADOS DE ATENCIÓN — v2")
    print("  PCA – Proyectos y Construcciones Avanzadas")
    separador()

    # ════════════════════════════════════════════════════
    # ENTRADA
    # ════════════════════════════════════════════════════
    seccion("PASO 1 — ENTRADA ESTRUCTURADA")
    print(f"\n  Texto original del usuario:")
    print(f'  "El trabajador llegó tarde 3 veces sin justificar"\n')
    print(f"  Interpretado como datos estructurados:")
    print(f"  ┌─────────────────────────────────────────────┐")
    print(f"  │  tipo_evento:        {caso['tipo_evento']:<24}│")
    print(f"  │  frecuencia:         {caso['frecuencia']:<24}│")
    print(f"  │  reincidencia:       {str(caso['reincidencia']):<24}│")
    print(f"  │  justificacion:      {str(caso['justificacion']):<24}│")
    print(f"  │  impacto:            {caso['impacto']:<24}│")
    print(f"  │  evidencia:          {str(caso['evidencia']):<24}│")
    print(f"  │  historial_llamados: {caso['historial_llamados']:<24}│")
    print(f"  └─────────────────────────────────────────────┘")
    print(f"\n  Trabajador: {caso['nombre_trabajador']}")
    print(f"  Cargo:      {caso['cargo']}")
    print(f"  Ciudad:     {caso['ciudad']}")

    # ════════════════════════════════════════════════════
    # PASO 2: CLASIFICACIÓN ML
    # ════════════════════════════════════════════════════
    seccion("PASO 2 — CLASIFICACIÓN ML (Árbol de Decisión / Random Forest)")

    artefacto = cargar_modelo_entrenado(MODEL_PATH)
    tipo_modelo = type(artefacto["modelo"]).__name__

    pred = predecir(artefacto, {
        "tipo_evento":        caso["tipo_evento"],
        "frecuencia":         caso["frecuencia"],
        "reincidencia":       caso["reincidencia"],
        "justificacion":      caso["justificacion"],
        "impacto":            caso["impacto"],
        "evidencia":          caso["evidencia"],
        "historial_llamados": caso["historial_llamados"],
    })

    medida      = pred["medida_disciplinaria"]
    confianza   = pred["confianza"]
    probs       = pred["probabilidades"]

    print(f"\n  Modelo utilizado:     {tipo_modelo}")
    print(f"\n  ┌─────────────────────────────────────────────┐")
    print(f"  │  RESULTADO DE CLASIFICACIÓN                 │")
    print(f"  │                                             │")
    print(f"  │  Medida:    {medida:<34}│")
    print(f"  │  Confianza: {confianza*100:.1f}%{'':<33}│")
    print(f"  └─────────────────────────────────────────────┘")

    print(f"\n  Distribución de probabilidades:")
    clases_orden = ["advertencia", "llamado_escrito", "amonestacion", "amonestacion_grave"]
    for clase in clases_orden:
        pct = probs.get(clase, 0) * 100
        bar = "█" * int(pct / 5)
        marker = " ← SELECCIONADA" if clase == medida else ""
        print(f"  {clase:20s} {pct:5.1f}% {bar}{marker}")

    # ════════════════════════════════════════════════════
    # PASO 3: NORMATIVA APLICABLE
    # ════════════════════════════════════════════════════
    seccion("PASO 3 — NORMATIVA CONTROLADA (artículos fijos, no inventados)")

    articulos = obtener_normativa(caso["tipo_evento"])
    tipo_infraccion = obtener_tipo_infraccion(caso["tipo_evento"])

    print(f"\n  Tipo de infracción:")
    print(f"  → {tipo_infraccion}")
    print(f"\n  Artículos aplicables:")
    for i, art in enumerate(articulos, 1):
        print(f"\n  [{i}] {art}")

    # ════════════════════════════════════════════════════
    # PASO 4: MEDIDA DISCIPLINARIA
    # ════════════════════════════════════════════════════
    seccion("PASO 4 — DESCRIPCIÓN DE LA MEDIDA DISCIPLINARIA")

    desc_medida = obtener_descripcion_medida(medida)
    print(f"\n  Título:   {desc_medida['titulo']}")
    print(f"  Gravedad: {desc_medida['gravedad']}/4")
    print(f"\n  Texto de la medida:")
    print(f"  {desc_medida['texto']}")
    print(f"\n  Advertencia:")
    print(f"  {desc_medida['advertencia']}")

    # ════════════════════════════════════════════════════
    # PASO 5: DOCUMENTO FINAL
    # ════════════════════════════════════════════════════
    seccion("PASO 5 — DOCUMENTO FINAL GENERADO")

    documento = construir_documento_v2(
        tipo_evento          = caso["tipo_evento"],
        medida_disciplinaria = medida,
        confianza_modelo     = confianza,
        nombre_trabajador    = caso["nombre_trabajador"],
        cargo                = caso["cargo"],
        frecuencia           = caso["frecuencia"],
        reincidencia         = caso["reincidencia"],
        justificacion        = caso["justificacion"],
        impacto              = caso["impacto"],
        evidencia            = caso["evidencia"],
        historial_llamados   = caso["historial_llamados"],
        ciudad               = caso["ciudad"],
        seed                 = 42,
    )

    print()
    print(documento)

    # ════════════════════════════════════════════════════
    # RESUMEN CRISP-DM
    # ════════════════════════════════════════════════════
    seccion("RESUMEN — FASES CRISP-DM APLICADAS")
    print("""
  FASE 1 — Business Understanding
  ┌─────────────────────────────────────────────────────────────┐
  │ Problema:   Generar llamados de atención formales y         │
  │             legalmente válidos de forma automática.         │
  │ Solución:   Clasificación ML + plantillas normativas fijas. │
  │ Métricas:   Accuracy, F1-Score (clasificación correcta).    │
  └─────────────────────────────────────────────────────────────┘

  FASE 2 — Data Understanding
  ┌─────────────────────────────────────────────────────────────┐
  │ Dataset:    Tabular con 7 features + 1 target (4 clases).   │
  │ Features:   tipo_evento, frecuencia, reincidencia,          │
  │             justificacion, impacto, evidencia, historial.   │
  │ Target:     medida_disciplinaria (4 niveles de gravedad).   │
  └─────────────────────────────────────────────────────────────┘

  FASE 3 — Data Preparation
  ┌─────────────────────────────────────────────────────────────┐
  │ Codificación: one-hot para tipo_evento.                     │
  │ Balanceo:     mínimo 20 ejemplos por clase.                 │
  │ Split:        80% entrenamiento / 20% test (estratificado). │
  └─────────────────────────────────────────────────────────────┘

  FASE 4 — Modeling
  ┌─────────────────────────────────────────────────────────────┐
  │ Modelo 1: DecisionTreeClassifier (max_depth=6)              │
  │ Modelo 2: RandomForestClassifier (n_estimators=100)         │
  │ Selección: el de mayor F1-macro en test.                    │
  └─────────────────────────────────────────────────────────────┘

  FASE 5 — Evaluation
  ┌─────────────────────────────────────────────────────────────┐
  │ Métricas:   Accuracy, Precision, Recall, F1 (macro).        │
  │ Validación: Cross-validation 5-fold.                        │
  │ Reporte:    Por clase (soporte, P, R, F1).                  │
  │ Matriz:     Confusión para detectar errores graves.         │
  └─────────────────────────────────────────────────────────────┘

  FASE 6 — Deployment
  ┌─────────────────────────────────────────────────────────────┐
  │ API:        FastAPI en puerto 8001 (/generar, /clasificar)  │
  │ Modelo:     Persistido en modelos/modelo_entrenado.pkl      │
  │ Recarga:    Endpoint /reentrenar para actualizar el modelo  │
  └─────────────────────────────────────────────────────────────┘
""")

    separador()
    print(f"  Pipeline completado exitosamente.")
    print(f"  Medida clasificada: {medida.upper()}")
    print(f"  Confianza del modelo: {confianza*100:.1f}%")
    separador()


# ─────────────────────────────────────────────────────────
# CASOS ADICIONALES DE PRUEBA
# ─────────────────────────────────────────────────────────

CASOS_PRUEBA = [
    {
        "descripcion": "Trabajador ausente 2 días sin justificar (reincidente)",
        "datos": {
            "tipo_evento": "ausencia", "frecuencia": 2,
            "reincidencia": True, "justificacion": False,
            "impacto": 3, "evidencia": True, "historial_llamados": 2,
            "nombre_trabajador": "Patricia Andrea Muñoz Silva",
            "cargo": "Asistente Administrativa", "ciudad": "Guayaquil",
        }
    },
    {
        "descripcion": "Incumplimiento de normas de seguridad (EPP)",
        "datos": {
            "tipo_evento": "seguridad", "frecuencia": 1,
            "reincidencia": False, "justificacion": False,
            "impacto": 3, "evidencia": True, "historial_llamados": 0,
            "nombre_trabajador": "Carlos Eduardo Soto Núñez",
            "cargo": "Técnico en Construcción", "ciudad": "Cuenca",
        }
    },
    {
        "descripcion": "Actitud irrespetuosa hacia supervisor (primera vez)",
        "datos": {
            "tipo_evento": "actitud", "frecuencia": 1,
            "reincidencia": False, "justificacion": False,
            "impacto": 2, "evidencia": False, "historial_llamados": 0,
            "nombre_trabajador": "Jorge Alberto Lagos Ortiz",
            "cargo": "Supervisor de Obra", "ciudad": "Quito",
        }
    },
]


def ejecutar_casos_prueba():
    """Ejecuta y muestra los casos adicionales de prueba."""
    from clasificador import cargar_modelo_entrenado, predecir, MODEL_PATH
    from plantillas_v2 import construir_documento_v2

    artefacto = cargar_modelo_entrenado(MODEL_PATH)

    print("\n\n")
    separador("CASOS ADICIONALES DE PRUEBA")

    for i, caso in enumerate(CASOS_PRUEBA, 1):
        d = caso["datos"]
        pred = predecir(artefacto, {
            "tipo_evento": d["tipo_evento"], "frecuencia": d["frecuencia"],
            "reincidencia": d["reincidencia"], "justificacion": d["justificacion"],
            "impacto": d["impacto"], "evidencia": d["evidencia"],
            "historial_llamados": d["historial_llamados"],
        })
        print(f"\n  [{i}] {caso['descripcion']}")
        print(f"       Medida → {pred['medida_disciplinaria'].upper():<25} "
              f"(confianza: {pred['confianza']*100:.1f}%)")

    separador()


# ─────────────────────────────────────────────────────────
# MAIN
# ─────────────────────────────────────────────────────────

if __name__ == "__main__":
    print("\n[INICIO] Verificando entorno...\n")
    asegurar_modelo()

    # Pipeline principal con el caso ejemplo
    ejecutar_pipeline(CASO)

    # Casos adicionales
    ejecutar_casos_prueba()
