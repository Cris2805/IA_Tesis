import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PeticionesService } from '../../constants/peticiones';
import { EntidadRespuesta } from '../../models/obtencion/EntidadRespuesta';

@Injectable({
  providedIn: 'root'
})
export class MatricesService {

  constructor(private peticiones: PeticionesService) { }

  // Avisos de Entrada
  obtenerAvisosEntrada(busqueda: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('obtener-avisos-entrada', busqueda);
  }

  contarAvisosEntrada(busqueda: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('contar-avisos-entrada', busqueda);
  }

  // Avisos de Salida
  obtenerAvisosSalida(busqueda: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('obtener-avisos-salida', busqueda);
  }

  contarAvisosSalida(busqueda: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('contar-avisos-salida', busqueda);
  }

  // Listado de Contratos (usa el mismo endpoint que exportarUsuariosCompletos)
  obtenerListadoContratos(busqueda: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('exportar-usuarios-completos', busqueda);
  }
    // Historial Laboral
  obtenerReporteHistorialLaboral(busqueda: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('reporte-historial-laboral', busqueda);
  }

  contarReporteHistorialLaboral(busqueda: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('reporte-historial-laboral/contar', busqueda);
  }

  // Matriz Ausentismo
  obtenerMatrizAusentismo(busqueda: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('matrices-ausentismo', busqueda);
  }

  // Matriz Capacitacion
  obtenerMatrizCapacitacion(busqueda: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('matrices-capacitacion', busqueda);
  }

  // Matriz Rotacion
  obtenerMatrizRotacion(busqueda: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('matrices-rotacion', busqueda);
  }

  // Matriz Vacaciones
  obtenerMatrizVacaciones(busqueda: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('matrices-vacaciones', busqueda);
  }

  // Planilla Aportes
  obtenerPlanillaAportes(busqueda: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('planilla-aportes/listar', busqueda);
  }

  contarPlanillaAportes(busqueda: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('planilla-aportes/contar', busqueda);
  }

  obtenerResumenPlanillaAportes(busqueda: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('planilla-aportes/resumen', busqueda);
  }

  cargarPlanillaAportes(payload: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('planilla-aportes/cargar', payload);
  }

  crearPlanillaAporte(payload: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('planilla-aportes/crear', payload);
  }

  actualizarPlanillaAporte(id: number, payload: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`planilla-aportes/actualizar/${id}`, payload);
  }

  eliminarPlanillaAporte(id: number): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryDelete<EntidadRespuesta>(`planilla-aportes/eliminar/${id}`);
  }
}
