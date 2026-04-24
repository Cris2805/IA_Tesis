import { Injectable } from '@angular/core';
import { EntidadBusqueda } from '../../models/obtencion/EntidadBusqueda';
import { EntidadRespuesta } from '../../models/obtencion/EntidadRespuesta';
import { MenuService } from 'src/app/modules/layout/services/menu.service';
import { PeticionesService } from '../../constants/peticiones';
import { Router } from '@angular/router';
import { EntidadRegistroPermiso } from '../../models/registro/EntidadRegistroPermiso';
import { EntidadActualizarPermiso } from '../../models/actualizar/EntidadActualizarPermiso';

@Injectable({
  providedIn: 'root'
})
export class PermisoService {

  constructor(public router: Router, public peticiones: PeticionesService, public _servicioMenu: MenuService) { }


  obtenerPermisos(id: any, busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerPermisos/${id}`, busqueda)
  }

  contarTotalPermisos(id: any, busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalPermisos/${id}`, busqueda)
  }


  registrarPermiso(permiso: EntidadRegistroPermiso) {
    let params = JSON.stringify(permiso)
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`registrarPermiso`, params);
  }



  obtenerPermiso(idPermiso: number) {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`obtenerPermiso/${idPermiso}`)
  }


  actualizarPermiso(idPermiso: number, permiso: EntidadActualizarPermiso) {
    let params = JSON.stringify(permiso)
    return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`actualizarPermiso/${idPermiso}`, params);
  }




  eliminarPermiso(idPermiso: any) {
    return this.peticiones.ejecutarQueryDelete<EntidadRespuesta>(`eliminarPermiso/${idPermiso}`)
  }


  obtenerTiposPermiso() {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>('obtenerTiposPermiso')
  }

  registrarEvidencia(id: any, archivo: any) {
    const fd = new FormData();
    fd.append('archivo', archivo);
    return this.peticiones.ejecutarQueryPostsArchivos<EntidadRespuesta>(`registrarEvidencia/${id}`, fd);
  }


  // jefe

  obtenerPermisosPendientesParaJefe(idArea: any, busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerPermisosPendientesParaJefe/${idArea}`, busqueda)
  }

  contarTotalPermisosPendientesParaJefe(idArea: any, busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalPermisosPendientesParaJefe/${idArea}`, busqueda)
  }


  obtenerPermisosRevisadosParaJefe(idArea: any, busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerPermisosRevisadosParaJefe/${idArea}`, busqueda)
  }
  contarTotalPermisosRevisadosParaJefe(idArea: any, busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalPermisosRevisadosParaJefe/${idArea}`, busqueda)
  }


  actualizarPermisoParaJefe(idPermiso: number, permiso: EntidadActualizarPermiso) {
    let params = JSON.stringify(permiso)
    return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`actualizarPermisoParaJefe/${idPermiso}`, params);
  }


  // administrador


  obtenerPermisosPendientesParaTTHH(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerPermisosPendientesParaTTHH`, busqueda)
  }

  contarTotalPermisosPendientesParaTTHH(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalPermisosPendientesParaTTHH`, busqueda)
  }


  obtenerPermisosRevisadosParaTTHH(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerPermisosRevisadosParaTTHH`, busqueda)
  }
  contarTotalPermisosRevisadosParaTTHH(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalPermisosRevisadosParaTTHH`, busqueda)
  }


  actualizarPermisoParaTTHH(idPermiso: number, permiso: EntidadActualizarPermiso) {
    let params = JSON.stringify(permiso)
    return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`actualizarPermisoParaTTHH/${idPermiso}`, params);
  }


  // gerente

  obtenerPermisosParaGerente(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerPermisosParaGerente`, busqueda)
  }

  contarTotalPermisosParaGerente(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalPermisosParaGerente`, busqueda)
  }

  obtenerPermisosRevisadosParaGerente(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`obtenerPermisosRevisadosParaGerente`, busqueda)
  }

  contarTotalPermisosRevisadosParaGerente(busqueda: EntidadBusqueda) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`contarTotalPermisosRevisadosParaGerente`, busqueda)
  }

  actualizarPermisoParaGerente(idPermiso: number, permiso: EntidadActualizarPermiso) {
    let params = JSON.stringify(permiso)
    return this.peticiones.ejecutarQueryPut<EntidadRespuesta>(`actualizarPermisoParaGerente/${idPermiso}`, params);
  }


}
