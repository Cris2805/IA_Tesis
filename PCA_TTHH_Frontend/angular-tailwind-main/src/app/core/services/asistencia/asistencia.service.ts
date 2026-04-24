import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { PeticionesService } from '../../constants/peticiones';
import { EntidadRespuesta } from '../../models/obtencion/EntidadRespuesta';
import { EntidadBusqueda } from '../../models/obtencion/EntidadBusqueda';
import { EntidadRegistroAsistencia } from '../../models/registro/EntidadRegistroAsistencia';

@Injectable({
  providedIn: 'root'
})
export class AsistenciaService {

  constructor(
    public router: Router,
    public peticiones: PeticionesService
  ) { }

  verificarContrasenia(idUsuario: string, contrasenia: string) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('verificarContrasenia', { ID_USUARIO: idUsuario, CONTRASENIA: contrasenia });
  }

  registrarAsistencia(entidad: EntidadRegistroAsistencia) {
    let params = JSON.stringify(entidad);
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('registrarAsistencia', params);
  }

  obtenerAsistencias(idUsuario: string, busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerAsistencias/${idUsuario}`, busqueda);
  }

  contarTotalAsistencias(idUsuario: string, busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalAsistencias/${idUsuario}`, busqueda);
  }

  obtenerMarcaciones(idUsuario: string) {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerMarcaciones/${idUsuario}`);
  }

  obtenerIPPublica() {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>('obtenerIPPublica');
  }

  obtenerReporteMarcaciones(busqueda: any) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('obtenerReporteMarcaciones', busqueda);
  }

  contarTotalMarcacionesReporte(busqueda: any) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('contarTotalMarcacionesReporte', busqueda);
  }

  obtenerMarcacionesReporte(busqueda: any) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('obtenerReporteMarcaciones', busqueda);
  }

  obtenerReporteAgrupado(busqueda: any) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('obtenerReporteAgrupado', busqueda);
  }

  contarTotalReporteAgrupado(busqueda: any) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('contarTotalReporteAgrupado', busqueda);
  }

  obtenerReporteEstadistico(params: any) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('obtenerReporteEstadistico', params);
  }

}