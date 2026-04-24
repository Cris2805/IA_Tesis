import { Injectable } from '@angular/core';
import { CanActivate, CanActivateFn, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { UsuarioService } from '../services/usuario/usuario.service';

@Injectable({
  providedIn: 'root',
})


export class UnAuthGuard implements CanActivate {
  constructor(private router: Router,public _servicioUsuario:UsuarioService) {}

  canActivate(): boolean | Observable<boolean> | Promise<boolean> {
    if (this._servicioUsuario.getIdentity()) {
      this.router.navigate(['/personal']);
      return false
    }else{
      return true
    }
  }
};
