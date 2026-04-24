import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PeticionesService } from '../../constants/peticiones';

// ─────────────────────────────────────────────────────────
// INTERFACES DE ENTRADA
// ─────────────────────────────────────────────────────────

/**
 * Datos que el frontend envía al endpoint /api/ia/generarTexto (Node.js).
 * Node.js reenvía a /generar-desde-texto de la API FastAPI v2.
 */
export interface GenerarTextoIARequest {
  hechos: string;
  nombre_trabajador?: string;
  cargo?: string;
  reincidencia?: boolean;
  ciudad?: string;
}

// ─────────────────────────────────────────────────────────
// INTERFACES DE RESPUESTA
// ─────────────────────────────────────────────────────────

/** Clasificación ML retornada por el backend v2. */
export interface ClasificacionIA {
  tipo_evento: string;
  medida_disciplinaria: string;
  titulo_medida: string;
  gravedad: number;            // 1=advertencia, 2=llamado, 3=amonestacion, 4=amonestacion_grave
  confianza: number;           // porcentaje (ej: 91.5)
  probabilidades: { [clave: string]: number };
  normativa: string[];
  firma_responsable: string;
}

/** Respuesta completa de /api/ia/generarTexto. */
export interface GenerarTextoIAResponse {
  success: boolean;
  documento: string;
  clasificacion: ClasificacionIA;
  metadata: {
    fecha_generacion: string;
    version_api: string;
    modelo_tipo: string;
    longitud_documento: number;
    features_extraidas: {
      tipo_evento: string;
      frecuencia: number;
      reincidencia: boolean;
      justificacion: boolean;
      impacto: number;
      evidencia: boolean;
      historial_llamados: number;
    };
    pipeline: string[];
    piiDetectado: boolean;
    tiposPII: string[];
  };
  error?: string;
}

/** Respuesta del endpoint de health-check /api/ia/estado. */
export interface EstadoIAResponse {
  status: string;
  modelo_cargado: boolean;
  timestamp: string;
  version_api: string;
}

// ─────────────────────────────────────────────────────────
// SERVICIO
// ─────────────────────────────────────────────────────────

@Injectable({
  providedIn: 'root'
})
export class IALlamadosService {

  constructor(private _peticiones: PeticionesService) {}

  /**
   * Genera el documento formal de llamado de atención.
   *
   * POST /api/ia/generarTexto  (Node.js → FastAPI v2 /generar-desde-texto)
   *
   * Pipeline interno:
   *   texto libre → extracción features → clasificador ML
   *   → normativa → redacción semántica → documento formal
   *
   * @param datos  Hechos del incidente + datos del trabajador
   */
  generarTextoLlamado(datos: GenerarTextoIARequest): Observable<GenerarTextoIAResponse> {
    return this._peticiones.ejecutarQueryPost<GenerarTextoIAResponse>(
      'ia/generarTexto',
      datos
    );
  }

  /**
   * Verifica que el servicio FastAPI esté activo y con el modelo cargado.
   * GET /api/ia/estado
   */
  verificarEstadoIA(): Observable<EstadoIAResponse> {
    return this._peticiones.ejecutarQueryGet<EstadoIAResponse>('ia/estado');
  }
}
