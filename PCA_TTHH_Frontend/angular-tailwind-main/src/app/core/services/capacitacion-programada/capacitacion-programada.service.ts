import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PeticionesService } from '../../constants/peticiones';
import { EntidadRespuesta } from '../../models/obtencion/EntidadRespuesta';

@Injectable({
  providedIn: 'root'
})
export class CapacitacionProgramadaService {

  constructor(private peticiones: PeticionesService) { }

  listar(filtros: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('cap-programada/listar', filtros);
  }

  crear(payload: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('cap-programada/crear', payload);
  }

  actualizar(id: number, payload: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`cap-programada/actualizar/${id}`, payload);
  }

  eliminar(id: number): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`cap-programada/eliminar/${id}`, {});
  }

  importarMasivo(registros: any[]): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('cap-programada/importar', { registros });
  }

  listarCumplimiento(filtros: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('cumplimiento-legal/listar', filtros);
  }

  crearCumplimiento(payload: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('cumplimiento-legal/crear', payload);
  }

  actualizarCumplimiento(id: number, payload: any): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`cumplimiento-legal/actualizar/${id}`, payload);
  }

  eliminarCumplimiento(id: number): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`cumplimiento-legal/eliminar/${id}`, {});
  }

  importarCumplimiento(registros: any[]): Observable<EntidadRespuesta> {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>('cumplimiento-legal/importar', { registros });
  }
}
