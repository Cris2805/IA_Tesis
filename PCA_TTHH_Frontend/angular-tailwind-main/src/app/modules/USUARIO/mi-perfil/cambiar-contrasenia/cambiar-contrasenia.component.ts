import { CommonModule, JsonPipe } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadActualizarContrasenia } from 'src/app/core/models/actualizar/EntidadActualizarContrasenia';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-cambiar-contrasenia',
  standalone: true,
  imports: [FormsModule, AngularSvgIconModule, CommonModule, ButtonComponent],
  templateUrl: './cambiar-contrasenia.component.html',
})
export class CambiarContraseniaComponent {

  public passwordTextType: boolean = false
  public isSubmitted: boolean = false;
  public loading: boolean = false
  public entidadActualizarContrasenia = new EntidadActualizarContrasenia
  public identity:any;


  @ViewChild('FormActualizarContrasenia') form!: NgForm;
  constructor(private _router: Router, private _servicioUsuario: UsuarioService, private mensajes: Mensajes) { }


  ngOnInit(): void {
    
   this.identity = localStorage.getItem("IdentityCOMPANYPCA")
   this.identity = JSON.parse(this.identity)
    
  }


  togglePasswordTextType() {
    this.passwordTextType = !this.passwordTextType;
  }

  async actualizarContrasenia() {
    try {
      this.isSubmitted = true;
      if (this.form.valid) {
        if (this.entidadActualizarContrasenia.CONTRASENIA == this.entidadActualizarContrasenia.CONTRASENIA2) {
          this.loading = true;
          console.log(this.identity)
          let response = await lastValueFrom(this._servicioUsuario.actualizarContrasenia(this.identity.ID_USUARIO, this.entidadActualizarContrasenia));
          this.mensajes.mensajeCorrecto(response.message)
          this.form.reset();
          this.isSubmitted = false;
          this.loading = false;
        }else{
          this.mensajes.mensajeError("las contraseñas no coinciden, por favor verifica nuevamente")
          this.entidadActualizarContrasenia= new EntidadActualizarContrasenia
        }
      }
    } catch (e: any) {
      console.log(e)
      this.loading = false;
      if (e.error.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }


  }


  reiniciarFormulario() {
    this.entidadActualizarContrasenia= new EntidadActualizarContrasenia
  }
}
