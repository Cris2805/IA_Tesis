import { Component, OnInit, ViewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule, NgForm } from '@angular/forms';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { EntidadRecuperarContrasenia } from 'src/app/core/models/registro/EntidadRecuperarContrasenia';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { environment } from 'src/app/core/constants/global';
import { CommonModule, NgClass, NgIf } from '@angular/common';
import { lastValueFrom } from 'rxjs';
import { CorreoService } from 'src/app/core/services/correo/correo.service';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss'],
  standalone: true,
  imports: [FormsModule, RouterLink, ButtonComponent, AngularSvgIconModule,NgClass,CommonModule],
})
export class ForgotPasswordComponent implements OnInit {
  public isSubmitted:boolean = false;
  public loading:boolean=false
  public entidadRecuperarContrasenia:EntidadRecuperarContrasenia = new EntidadRecuperarContrasenia;

  @ViewChild('FormRecuperarContrasenia') form!: NgForm;
  constructor(private _servicioCorreo:CorreoService, private _servicioUsuario:UsuarioService,  private mensajes:Mensajes, private _router: Router) {}

  ngOnInit(): void {

    localStorage.removeItem("correo")
    localStorage.removeItem("codigo")
    localStorage.removeItem("codigo2")
    localStorage.removeItem("idUsuario")
  }




  async enviarCodigoRecuperarContrasenia() {
    this.isSubmitted = true;
    if (this.form.valid) {
      try {
        this.loading = true;
        this.entidadRecuperarContrasenia.CODIGO= this.generarCodigo();
        localStorage.setItem("codigo",this.entidadRecuperarContrasenia.CODIGO)
        localStorage.setItem("correo",this.entidadRecuperarContrasenia.CORREO)
        let response =  await lastValueFrom(this._servicioCorreo.enviarCodigoRecuperarContrasenia(this.entidadRecuperarContrasenia));
        localStorage.setItem("idUsuario",response.data.ID_USUARIO)
        this.mensajes.mensajeCorrecto(response.message)
        this.isSubmitted = false;
        this._router.navigate(['auth/two-steps']);
        this.loading = false;
      } catch (e: any) {
        this.loading = false;
        localStorage.removeItem("codigo")
        localStorage.removeItem("correo")
        console.log(e)
        if (e?.error?.message) {
          this.mensajes.mensajeError(e.error.message);
        } else {
          this.mensajes.mensajeError(environment.mensajeError);
        }
      }
   
    }
    

  }

    generarCodigo(): string {
    // Genera un número aleatorio de 6 dígitos y lo convierte a string
    const codigo = Math.floor(100000 + Math.random() * 900000).toString();
    return codigo;
}
}
