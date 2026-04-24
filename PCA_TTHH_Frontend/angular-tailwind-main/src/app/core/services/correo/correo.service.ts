import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { PeticionesService } from '../../constants/peticiones';
import { EntidadRespuesta } from '../../models/obtencion/EntidadRespuesta';
import { EntidadRecuperarContrasenia } from '../../models/registro/EntidadRecuperarContrasenia';

@Injectable({
  providedIn: 'root'
})
export class CorreoService {
  constructor(public router: Router, public peticiones: PeticionesService) { }

  enviarCodigoRecuperarContrasenia(entidadRecuperarContrasenia:EntidadRecuperarContrasenia) {
    return this.peticiones.ejecutarQueryPost<EntidadRespuesta>(`enviarCodigoRecuperarContrasenia`,entidadRecuperarContrasenia)
  }

  enviarNotificacionSolicitudPermisoJefe(idArea:any) {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`enviarNotificacionSolicitudPermisoJefe/${idArea}`)
  }

  enviarNotificacionSolicitudPermisoUsuario(idUsuario:any) {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`enviarNotificacionSolicitudPermisoUsuario/${idUsuario}`)
  }

  enviarNotificacionSolicitudPermisoTTHH() {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`enviarNotificacionSolicitudPermisoTTHH`)
  }

  enviarNotificacionSolicitudPermisoGerente() {
    return this.peticiones.ejecutarQueryGet<EntidadRespuesta>(`enviarNotificacionSolicitudPermisoGerente`)
  }
}
