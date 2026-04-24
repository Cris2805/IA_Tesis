import { CanActivate, CanActivateFn, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { UsuarioService } from '../services/usuario/usuario.service';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})

export class AuthGuard implements CanActivate {
  constructor(private router: Router,public _servicioUsuario:UsuarioService) {}

  canActivate(): boolean | Observable<boolean> | Promise<boolean> {
    const identity = this._servicioUsuario.getIdentity();

    if (identity) {
      return true
    }else{
      this.router.navigate(['/auth/sign-in']);
      return false
    }

  }


}