import { Injectable } from '@angular/core';
import { PeticionesService } from '../../constants/peticiones';
import { EntidadRespuesta } from '../../models/obtencion/EntidadRespuesta';

@Injectable({
  providedIn: 'root'
})
export class UbicacionService {

  constructor(public peticiones: PeticionesService) { }

  obtenerProvincias() {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>('obtenerProvincias')
  }

  obtenerCantones(idProvincia:number) {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerCantones/${idProvincia}`)
  }

}
