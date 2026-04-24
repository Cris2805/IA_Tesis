import { CommonModule } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadObtenerMiUsuario } from 'src/app/core/models/obtencion/EntidadObtenerMiUsuario';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';

@Component({
  selector: 'app-general',
  standalone: true,
  imports: [FormsModule, BarraCargaComponent, AngularSvgIconModule, CommonModule],
  templateUrl: './general.component.html',
})
export class GeneralComponent {

 public isSubmitted:boolean = false;
 public identity: any;
 public loading: boolean = false;
 public entidadObtenerMiUsuario: EntidadObtenerMiUsuario = new EntidadObtenerMiUsuario;
 public url: any = "./assets/icons/heroicons/solid/user.svg";
 public foto: any;



 @ViewChild('FormEditarUsuario') form!: NgForm;
 constructor(private route: ActivatedRoute, private mensajes: Mensajes, private _servicioUsuario: UsuarioService) { }

 async ngOnInit() {
   this.identity = JSON.parse(localStorage.getItem("IdentityCOMPANYPCA")|| "null")
   await this.obtenerMiUsuario();

  if (this.entidadObtenerMiUsuario.FOTO) {
      this.url = environment.imagenUrl + this.entidadObtenerMiUsuario.FOTO;
      this.foto = this.entidadObtenerMiUsuario.FOTO;
  } else {
      this.url; 
      this.foto = null;
  }

 }


 async obtenerMiUsuario() {
   try {
     this.loading = true;
     console.log("Usuario", this.identity.ID_USUARIO)
     let response = await lastValueFrom(this._servicioUsuario.obtenerMiUsuario(this.identity.ID_USUARIO));
     this.entidadObtenerMiUsuario = response.data
     console.log("usuario recivido", response.data)
     this.loading = false;
   } catch (e: any) {
     this.loading = false;
     console.log(e)
     if (e.error.message) {
       this.mensajes.mensajeError(e.error.message);
     } else {
       this.mensajes.mensajeError(environment.mensajeError);
     }
   }
 }








}
