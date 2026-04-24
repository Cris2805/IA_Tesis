import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { PeticionesService } from '../../constants/peticiones';
import { EntidadRespuesta } from '../../models/obtencion/EntidadRespuesta';
import { EntidadBusqueda } from '../../models/obtencion/EntidadBusqueda';

@Injectable({
  providedIn: 'root'
})
export class EvaluacionService {

  constructor(
    public router: Router,
    public peticiones: PeticionesService
  ) { }

  obtenerProximasEvaluaciones(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('obtenerProximasEvaluaciones', busqueda);
  }

  contarTotalProximasEvaluaciones(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('contarTotalProximasEvaluaciones', busqueda);
  }

  obtenerUltimaEvaluacionUsuario(idUsuario: number) {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(
      `obtenerUltimaEvaluacionUsuario/${idUsuario}`
    );
  }

  obtenerEvaluacionesUsuario(idUsuario: number, busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(
      `obtenerEvaluacionesUsuario/${idUsuario}`,
      busqueda
    );
  }

  contarTotalEvaluacionesUsuario(idUsuario: number, busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(
      `contarTotalEvaluacionesUsuario/${idUsuario}`,
      busqueda
    );
  }

  registrarEvaluacionUsuario(idUsuario: number, formData: FormData) {
    return this.peticiones.ejecutarQueryPostsArchivos<EntidadRespuesta>(
      `registrarEvaluacionUsuario/${idUsuario}`,
      formData
    );
  }

  obtenerEvaluacionUsuario(idEvaluacion: number) {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(
      `obtenerEvaluacionUsuario/${idEvaluacion}`
    );
  }

  eliminarEvaluacionUsuario(idEvaluacion: number) {
    return this.peticiones.ejecutarQueryDelete<EntidadRespuesta>(
      `eliminarEvaluacionUsuario/${idEvaluacion}`
    );
  }

  obtenerUsuariosEnRiesgo(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(
      'obtenerUsuariosEnRiesgo',
      busqueda
    );
  }

  contarTotalUsuariosEnRiesgo(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(
      'contarTotalUsuariosEnRiesgo',
      busqueda
    );
  }
}
