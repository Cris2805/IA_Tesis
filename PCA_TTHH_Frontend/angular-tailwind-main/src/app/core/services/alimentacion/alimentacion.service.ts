import { Injectable } from '@angular/core';
import { PeticionesService } from '../../constants/peticiones';
import { EntidadRespuesta } from '../../models/obtencion/EntidadRespuesta';
import { EntidadRegistroAlimentacion } from '../../models/registro/EntidadRegistroAlimentacion';
import { EntidadRegistroLocal } from '../../models/registro/EntidadRegistroLocal';
import { EntidadActualizarLocal } from '../../models/actualizar/EntidadActualizarLocal';

@Injectable({
  providedIn: 'root'
})
export class AlimentacionService {

  constructor(public peticiones: PeticionesService) { }

  registrarAlimentacion(entidad: EntidadRegistroAlimentacion) {
    let params = JSON.stringify(entidad);
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('registrar-alimentacion', params);
  }

  obtenerMisRegistrosHoy(idUsuario: number) {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`mis-registros-hoy/${idUsuario}`);
  }

  obtenerReporteAlimentacionDia(fecha?: string) {
    const data = { fecha: fecha || null };
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('reporte-alimentacion-dia', data);
  }

  obtenerReporteAlimentacion(fechaInicio?: string, fechaFin?: string, tipoComida?: string, idLocal?: number,idArea?: number) {
    const data = {
      fechaInicio: fechaInicio || null,
      fechaFin: fechaFin || null,
      tipoComida: tipoComida || 'TODOS',
      idLocal: idLocal || null,
      idArea: idArea || null
    };
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('reporte-alimentacion', data);
  }

  obtenerEstadisticasAlimentacion(fecha?: string) {
    const data = { fecha: fecha || null };
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('estadisticas-alimentacion', data);
  }

  // ============================================================================
  // MÉTODOS PARA GESTIÓN DE LOCALES
  // ============================================================================

  listarLocales() {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>('locales');
  }
  listarAreas() {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>('listar-areas');
  }
  obtenerLocal(id: number) {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`locales/${id}`);
  }

  registrarLocal(entidad: EntidadRegistroLocal) {
    let params = JSON.stringify(entidad);
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('locales', params);
  }

  actualizarLocal(id: number, entidad: EntidadActualizarLocal) {
    let params = JSON.stringify(entidad);
    return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`locales/${id}`, params);
  }

  eliminarLocal(id: number) {
    return this.peticiones.ejecutarQueryDelete<EntidadRespuesta>(`locales/${id}`);
  }
}
