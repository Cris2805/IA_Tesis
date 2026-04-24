import { Injectable } from '@angular/core';
import { PeticionesService } from '../../constants/peticiones';
import { EntidadRespuesta } from '../../models/obtencion/EntidadRespuesta';

@Injectable({
  providedIn: 'root'
})
export class CargoService {

  constructor(public peticiones: PeticionesService) { }

  listarCargos() {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>('cargos');
  }

  listarAreas() {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>('areas');
  }

  registrarArea(entidad: any) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('areas', JSON.stringify(entidad));
  }

  actualizarArea(id: number, entidad: any) {
    return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`areas/${id}`, JSON.stringify(entidad));
  }

  cambiarEstadoArea(id: number) {
    return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`areas/${id}/estado`, {});
  }

  registrarCargo(entidad: any) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('cargos', JSON.stringify(entidad));
  }

  actualizarCargo(id: number, entidad: any) {
    return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`cargos/${id}`, JSON.stringify(entidad));
  }

  cambiarEstadoCargo(id: number) {
    return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`cargos/${id}/estado`, {});
  }
}
