import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PeticionesService } from '../../constants/peticiones';

// ─────────────────────────────────────────────────────────
// INTERFACES DE ENTRADA
// ─────────────────────────────────────────────────────────

/**
 * Datos opcionales que TTHH puede enviar para enriquecer el análisis.
 * El backend Node.js calcula automáticamente los valores de asistencia
 * desde la BD; estos campos permiten sobreescribirlos si hace falta.
 */
export interface AnalizarPermisoRequest {
  saldo_vacaciones?: number;
  urgencia?: number;
  nombre_trabajador?: string;
  cargo?: string;
  // Sobreescrituras manuales opcionales
  asistencia_30dias?: number;
  atrasos_30dias?: number;
  faltas_injustificadas_30dias?: number;
  permisos_previos_90dias?: number;
  dias_solicitados?: number;
  anticipacion_dias?: number;
}

// ─────────────────────────────────────────────────────────
// INTERFACES DE RESPUESTA
// ─────────────────────────────────────────────────────────

export interface ClasificacionPermiso {
  sugerencia: string;
  etiqueta: string;
  nivel: number;      // 1=aprobar, 2=cargo_vac, 3=revision, 4=no_recomendable
  color: string;      // green | blue | yellow | red
  confianza: number;  // porcentaje (ej: 91.5)
  probabilidades: { [clave: string]: number };
  tipo_permiso: string;
  tiene_documento: boolean;
  urgencia: number;
}

export interface IndicadoresPermiso {
  indice_puntualidad: number;
  tasa_asistencia: number;
  frecuencia_atrasos: number;
  frecuencia_faltas: number;
  permisos_previos_90dias: number;
  saldo_vacaciones_disponible: number;
  cubre_dias_solicitados: boolean;
}

export interface ContextoPermiso {
  tipo_permiso: string;
  dias_solicitados: number;
  anticipacion_dias: number;
  tiene_documento: boolean;
  asistencia_30dias: number;
  atrasos_30dias: number;
  faltas_injustificadas_30dias: number;
  permisos_previos_90dias: number;
  saldo_vacaciones: number;
}

export interface AnalizarPermisoResponse {
  success: boolean;
  sugerencia: string;
  observacion: string;
  clasificacion: ClasificacionPermiso;
  normativa: string[];
  indicadores: IndicadoresPermiso;
  contexto: ContextoPermiso;
  metadata: {
    fecha_analisis: string;
    version: string;
    modelo_tipo: string;
    features_usadas: any;
    pipeline: string[];
    nota: string;
  };
}

export interface EstadoIAPermisosResponse {
  status: string;
  modelo_cargado: boolean;
  timestamp: string;
  version: string;
}

// ─────────────────────────────────────────────────────────
// SERVICIO
// ─────────────────────────────────────────────────────────

@Injectable({
  providedIn: 'root'
})
export class IAPermisosService {

  constructor(private _peticiones: PeticionesService) {}

  /**
   * Analiza una solicitud de permiso con el clasificador ML.
   *
   * POST /api/ia/permisos/analizar/:idPermiso  (Node.js → FastAPI v2)
   *
   * Pipeline interno:
   *   1. Node.js consulta la BD: contexto laboral del trabajador
   *   2. Envía features a FastAPI v2 /permisos/analizar-solicitud
   *   3. Clasificador ML (Decision Tree / Random Forest) → sugerencia
   *   4. Motor de redacción → observación formal
   *   5. Guarda en IA_PERMISO_SUGERENCIA y retorna al frontend
   *
   * @param idPermiso  ID del permiso a analizar
   * @param datos      Datos opcionales para enriquecer el análisis
   */
  analizarPermiso(
    idPermiso: number,
    datos?: AnalizarPermisoRequest
  ): Observable<AnalizarPermisoResponse> {
    return this._peticiones.ejecutarQueryPost<AnalizarPermisoResponse>(
      `ia/permisos/analizar/${idPermiso}`,
      datos || {}
    );
  }

  /**
   * Verifica que el servicio FastAPI para permisos esté activo.
   * GET /api/ia/permisos/estado
   */
  verificarEstadoIA(): Observable<EstadoIAPermisosResponse> {
    return this._peticiones.ejecutarQueryGet<EstadoIAPermisosResponse>(
      'ia/permisos/estado'
    );
  }

  /**
   * Registra el feedback de TTHH sobre la sugerencia emitida.
   * Permite retroalimentar el modelo con decisiones reales.
   *
   * POST /api/ia/permisos/feedback
   */
  registrarFeedback(datos: {
    idSugerencia: number;
    fueUtilizada: boolean;
    calificacion?: number;
    decisionTTHH?: string;
  }): Observable<any> {
    return this._peticiones.ejecutarQueryPost<any>(
      'ia/permisos/feedback',
      datos
    );
  }
}
