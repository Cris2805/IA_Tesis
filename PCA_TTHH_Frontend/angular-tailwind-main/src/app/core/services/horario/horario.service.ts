import { Injectable } from '@angular/core';
import { PeticionesService } from '../../constants/peticiones';
import { EntidadRespuesta } from '../../models/obtencion/EntidadRespuesta';
import { EntidadBusqueda } from '../../models/obtencion/EntidadBusqueda';

@Injectable({
  providedIn: 'root'
})
export class HorarioService {

  constructor(
    public peticiones: PeticionesService
  ) { }

  obtenerHorarios(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('obtenerHorarios', busqueda);
  }

  contarTotalHorarios(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('contarTotalHorarios', busqueda);
  }

  registrarHorario(entidad: any) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('registrarHorario', entidad);
  }

  actualizarHorario(idHorario: number, entidad: any) {
    return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`actualizarHorario/${idHorario}`, entidad);
  }

  eliminarHorario(idHorario: number) {
    return this.peticiones.ejecutarQueryDelete<EntidadRespuesta>(`eliminarHorario/${idHorario}`);
  }

  asignarHorarioUsuarios(entidad: any) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('asignarHorarioUsuarios', entidad);
  }

  obtenerUsuariosConHorario(idHorario: number) {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerUsuariosConHorario/${idHorario}`);
  }

  obtenerHorarioUsuario(idUsuario: number) {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerHorarioUsuario/${idUsuario}`);
  }

  obtenerUsuariosConAreas() {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>('obtenerUsuariosConAreas');
  }
}
