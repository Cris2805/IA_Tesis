import { Component, OnInit, ViewChild } from '@angular/core';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { Router, RouterLink } from '@angular/router';
import { FormsModule, NgForm } from '@angular/forms';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { CommonModule } from '@angular/common';
import { EntidadActualizarContrasenia } from 'src/app/core/models/actualizar/EntidadActualizarContrasenia';
import { lastValueFrom } from 'rxjs';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { environment } from 'src/app/core/constants/global';

@Component({
  selector: 'app-new-password',
  templateUrl: './new-password.component.html',
  styleUrls: ['./new-password.component.scss'],
  standalone: true,
  imports: [FormsModule, RouterLink, AngularSvgIconModule, ButtonComponent, CommonModule],
})
export class NewPasswordComponent implements OnInit {

  public passwordTextType: boolean = false
  public isSubmitted: boolean = false;
  public entidadActualizarContrasenia = new EntidadActualizarContrasenia
  public loading: boolean = false

  @ViewChild('FormActualizarContrasenia') form!: NgForm;
  constructor(private _router: Router, private _servicioUsuario: UsuarioService, private mensajes: Mensajes) { }

  ngOnInit(): void {
    if (localStorage.getItem("codigo")) {
      if (localStorage.getItem("codigo2") != localStorage.getItem("codigo")) {
        this._router.navigate(['auth/forgot-password']);
      }
    } else {
      this._router.navigate(['auth/forgot-password']);
    }
  }


  togglePasswordTextType() {
    this.passwordTextType = !this.passwordTextType;
  }

  async recuperarContrasenia() {
    try {
      this.isSubmitted = true;
      if (this.form.valid) {
        if (this.entidadActualizarContrasenia.CONTRASENIA == this.entidadActualizarContrasenia.CONTRASENIA2) {
          this.loading = true;
          let response = await lastValueFrom(this._servicioUsuario.recuperarContrasenia(localStorage.getItem("idUsuario"), this.entidadActualizarContrasenia));
          this.mensajes.mensajeCorrecto(response.message)
          localStorage.removeItem("correo")
          localStorage.removeItem("codigo")
          localStorage.removeItem("codigo2")
          localStorage.removeItem("idUsuario")
          this._router.navigate(['auth/sign-in']);
          this.isSubmitted = false;
          this.loading = false;
        }else{
          this.mensajes.mensajeError("las contraseñas no coinciden, por favor verifica nuevamente")
          this.entidadActualizarContrasenia= new EntidadActualizarContrasenia
        }
      }
    } catch (e: any) {
      this.loading = false;
      if (e.error.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }


  }

}
