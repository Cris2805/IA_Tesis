import { CanActivate, CanActivateFn, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { UsuarioService } from '../services/usuario/usuario.service';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})

export class AuthGuardUsuario implements CanActivate {
  constructor(private router: Router, public _servicioUsuario: UsuarioService) { }

  canActivate(): boolean | Observable<boolean> | Promise<boolean> {
    try {
      let idendity = this._servicioUsuario.getIdentity()
      if (!idendity || !idendity.USUARIO_ROL || !Array.isArray(idendity.USUARIO_ROL)) {
        this._servicioUsuario.salir()
        this.router.navigate(['/auth/sign-in']);
        return false
      }
      let isadministrador = idendity.USUARIO_ROL.some((role: any) => role.ID_ROL === 1);
      let isUsuario = idendity.USUARIO_ROL.some((role: any) => role.ID_ROL === 2);
      let isJefe = idendity.USUARIO_ROL.some((role: any) => role.ID_ROL === 3);
      let isGerente = idendity.USUARIO_ROL.some((role: any) => role.ID_ROL === 4);
      let isHse = idendity.USUARIO_ROL.some((role: any) => role.ID_ROL === 12);

      if (isadministrador || isUsuario || isJefe || isGerente || isHse ) {
        return true
      } else {
        this._servicioUsuario.salir()
        this.router.navigate(['/auth/sign-in']);
        return false
      }
    } catch (error) {
      this._servicioUsuario.salir()
      this.router.navigate(['/auth/sign-in']);
      return false
    }
  }


}