import { Component, ElementRef, ViewChild } from '@angular/core';
import { EntidadRegistroUsuario, EntidadRegistrarUsuarioRol } from 'src/app/core/models/registro/EntidadRegistroUsuario';
import { FormsModule, NgForm } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { CommonModule } from '@angular/common';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';

@Component({
  selector: 'app-registro-nuevo-personal',
  standalone: true,
  imports: [FormsModule, AngularSvgIconModule, CommonModule, BarraCargaComponent, ButtonComponent, TooltipComponent],
  templateUrl: './registro-nuevo-personal.component.html',
})
export class RegistroNuevoPersonalComponent {

  public entidadRegistroUsuario = new EntidadRegistroUsuario;
  public url: any = "./assets/icons/heroicons/solid/user.svg";
  public foto: any;
  public loading: boolean = false
  public loadingInicio: boolean = false
  public passwordTextType: boolean = false

  public vAreas: any;
  public vCargos: any = [];
  public vSistemas: any = [];
  public vRoles: any = [];

  public isSubmitted: boolean = false;

  @ViewChild('FormRegistroNuevoUsuario') form!: NgForm;
  @ViewChild('fileInput') fileInput!: ElementRef;

  constructor(private mensajes: Mensajes, private _servicioUsuario: UsuarioService) { }

  async ngOnInit() {
    await this.obtenerAreas();
    await this.obtenerSistemas();
    await this.agregarRoles();
  }

  togglePasswordTextType() {
    this.passwordTextType = !this.passwordTextType;
  }

  async subirImagenes(eventEntrante: any) {
    var reader = new FileReader();
    if (eventEntrante.target.files.length > 0) {
      reader.onload = (event: any) => {
        this.url = event.target.result;
        this.foto = eventEntrante.target.files[0];
        var img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          console.log(img.height, img.width);
        };
      }
      await reader.readAsDataURL(eventEntrante.target.files[0]);
    } else {
      this.foto = null;
      this.url = "./assets/icons/heroicons/solid/user.svg";
    }
  }

  async obtenerAreas() {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerAreas());
      this.vAreas = response.data
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e)
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  async obtenerCargos(value: any) {
    try {
      this.loading = true;
      if (value != "") {
        this.vCargos = [];
        let response = await lastValueFrom(this._servicioUsuario.obtenerCargos(value));
        this.vCargos = response.data
      }
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e)
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  async obtenerSistemas() {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerSistemas());
      let ultimos = response.data
      let auxiliar = []
      debugger
      if (this.vSistemas.length > 0) {
        for (let ultimo of ultimos) {
          const foundSistema = this.entidadRegistroUsuario.USUARIO_ROL.find(sistema => {
            return sistema.ID_SISTEMA !== "" && String(sistema.ID_SISTEMA) === String(ultimo.ID_SISTEMA)
          });
          if (!foundSistema) {
            auxiliar.push(ultimo)
          }
        }
        this.vSistemas.push([])
        this.vSistemas[this.vSistemas.length - 1] = auxiliar
      } else {
        this.vSistemas.push([])
        this.vSistemas[this.vSistemas.length - 1] = ultimos
      }
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e)
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  async obtenerRoles(value: any, i: number) {
    try {
      this.loading = true;
      if (value != "") {
        this.vRoles[i] = [];
        let response = await lastValueFrom(this._servicioUsuario.obtenerRoles(value));
        this.vRoles[i] = response.data
      }
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e)
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  validarCambioSistema(nuevoSistema: string, indiceActual: number): boolean {
    const sistemaDuplicado = this.entidadRegistroUsuario.USUARIO_ROL.find((rol: any, index: number) => {
      return index !== indiceActual &&
             rol.ID_SISTEMA !== "" &&
             String(rol.ID_SISTEMA) === String(nuevoSistema);
    });

    if (sistemaDuplicado) {
      this.mensajes.mensajeError('Este sistema ya tiene un rol asignado. Solo se permite un rol por sistema.');
      this.entidadRegistroUsuario.USUARIO_ROL[indiceActual].ID_SISTEMA = "";
      this.entidadRegistroUsuario.USUARIO_ROL[indiceActual].ID_ROL = "";
      this.vRoles[indiceActual] = [];
      return false;
    }
    return true;
  }

  async onCambioSistema(nuevoSistema: string, indiceActual: number) {
    if (nuevoSistema === "") {
      this.vRoles[indiceActual] = [];
      return;
    }

    if (this.validarCambioSistema(nuevoSistema, indiceActual)) {
      this.entidadRegistroUsuario.USUARIO_ROL[indiceActual].ID_ROL = "";
      await this.obtenerRoles(nuevoSistema, indiceActual);
    }
  }

  agregarRoles() {
    this.entidadRegistroUsuario.USUARIO_ROL.push(new EntidadRegistrarUsuarioRol)
    this.vRoles.push([])
  }

  eliminarRol(i: number) {
    this.entidadRegistroUsuario.USUARIO_ROL.splice(i, 1)
    this.vRoles.splice(i, 1)
    this.vSistemas.splice(i, 1)
  }

  reiniciarFormulario() {
    this.entidadRegistroUsuario = new EntidadRegistroUsuario
    this.url = "./assets/icons/heroicons/solid/user.svg";
    this.foto=""
    this.form.reset()
    this.entidadRegistroUsuario.USUARIO_ROL = [];
    this.vRoles = []
    this.vSistemas = []
    this.obtenerSistemas()
    this.fileInput.nativeElement.value = '';
    this.agregarRoles();
  }

  async registrarNuevoUsuario() {
    this.isSubmitted = true;

    if (this.form.valid) {
      try {
        this.loading = true;
        let response = await lastValueFrom(this._servicioUsuario.registrarUsuario(this.entidadRegistroUsuario, this.foto));
        this.mensajes.mensajeCorrecto(response.message);
        this.reiniciarFormulario();
        this.isSubmitted = false;
        this.loading = false;
      } catch (e: any) {
        this.loading = false;
        console.log(e)
        if (e?.error?.message) {
          this.mensajes.mensajeError(e.error.message);
        } else {
          this.mensajes.mensajeError(environment.mensajeError);
        }
      }
    } else {
      this.mensajes.mensajeError("Revisa nuevamente el formulario.")
    }
  }
}
