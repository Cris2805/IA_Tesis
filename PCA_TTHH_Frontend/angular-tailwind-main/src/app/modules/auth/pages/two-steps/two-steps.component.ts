import { Component, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule, NgModel } from '@angular/forms';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { CommonModule, NgClass } from '@angular/common';
import { EntidadCodigo } from 'src/app/core/models/registro/EntidadCodigo';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadRecuperarContrasenia } from 'src/app/core/models/registro/EntidadRecuperarContrasenia';
import { lastValueFrom } from 'rxjs';
import { CorreoService } from 'src/app/core/services/correo/correo.service';
import { environment } from 'src/app/core/constants/global';

@Component({
  selector: 'app-two-steps',
  templateUrl: './two-steps.component.html',
  styleUrls: ['./two-steps.component.scss'],
  standalone: true,
  imports: [FormsModule, RouterLink, ButtonComponent,AngularSvgIconModule, NgClass,CommonModule],

})
export class TwoStepsComponent implements OnInit {

  public loading:boolean=false;
  public entidadCodigo:EntidadCodigo = new EntidadCodigo
  public entidadRecuperarContrasenia:EntidadRecuperarContrasenia = new EntidadRecuperarContrasenia

  constructor(private _servicioCorreo:CorreoService,private _router: Router, private mensajes:Mensajes) {}


  ngOnInit(): void {

    
    if(!localStorage.getItem("codigo")){
      this._router.navigate(['auth/forgot-password']);
    }

  }

  async comprobarCodigo(){
   
   let codigo= this.entidadCodigo.COD1+this.entidadCodigo.COD2+this.entidadCodigo.COD3+this.entidadCodigo.COD4+this.entidadCodigo.COD5+this.entidadCodigo.COD6
   
   if(codigo==localStorage.getItem("codigo")){
    localStorage.setItem("codigo2",codigo);
    this._router.navigate(['auth/new-password']);
   }else{
    this.entidadCodigo= new EntidadCodigo
    this.mensajes.mensajeError("El código ingresado no es el correcto")
   }

  }


  async enviarCodigoRecuperarContrasenia() {
  
      try {
        this.loading = true;
        this.entidadCodigo= new EntidadCodigo
        this.entidadRecuperarContrasenia.CODIGO= this.generarCodigo();
        this.entidadRecuperarContrasenia.CORREO=localStorage.getItem("correo") || ""
        localStorage.setItem("codigo",this.entidadRecuperarContrasenia.CODIGO)
        let response =  await lastValueFrom(this._servicioCorreo.enviarCodigoRecuperarContrasenia(this.entidadRecuperarContrasenia));
        this.mensajes.mensajeCorrecto(response.message)
        this._router.navigate(['auth/two-steps']);
        this.loading = false;
      } catch (e: any) {
        console.log(e)
        this.loading = false;
        localStorage.removeItem("codigo")
        this.entidadCodigo= new EntidadCodigo
        if (e?.error?.message) {
          this.mensajes.mensajeError(e.error.message);
        } else {
          this.mensajes.mensajeError(environment.mensajeError);
        }
      }
   

    


  }

    generarCodigo(): string {
    // Genera un número aleatorio de 6 dígitos y lo convierte a string
    const codigo = Math.floor(100000 + Math.random() * 900000).toString();
    return codigo;
}



}
