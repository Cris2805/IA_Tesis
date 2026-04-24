import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadRegistroIdioma } from 'src/app/core/models/registro/EntidadRegistroIdioma';
import { EntidadActualizarIdioma } from 'src/app/core/models/actualizar/EntidadActualizarIdioma';
import { DatosService } from 'src/app/core/services/datos/datos.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';

@Component({
  selector: 'app-idiomas',
  standalone: true,
  imports: [FormsModule, BarraCargaComponent, CommonModule, ButtonComponent, TooltipComponent],
  templateUrl: './idiomas.component.html',
})
export class IdiomasComponent {
  public loading: boolean = false;

  // Un solo modal con modoEdicion (como ya tenías)
  public isOpenModal: boolean = false;
  public modoEdicion: boolean = false;

  public data: any[] = [];
  public entidadRegistroIdioma: EntidadRegistroIdioma = new EntidadRegistroIdioma();
  public entidadActualizarIdioma: EntidadActualizarIdioma = new EntidadActualizarIdioma();
  public identity: any;
  public idUsuario: any;
  public vIdiomas: string[] = [];

  // Para mostrar validaciones en el form
  public isSubmitted: boolean = false;

  constructor(
    private mensajes: Mensajes,
    private _servicioUsuario: UsuarioService,
    private _servicioDatos: DatosService
  ) {}

  async ngOnInit() {
    this.identity = this._servicioUsuario.getIdentity();
    this.idUsuario = this.identity.ID_USUARIO;
    this.vIdiomas = this._servicioDatos.getIdiomas();
    await this.obtenerIdiomasUsuario();
  }

  async obtenerIdiomasUsuario() {
    try {
      this.loading = true;
      this.data = [];

      const response = await lastValueFrom(
        this._servicioUsuario.obtenerIdiomasUsuario(this.idUsuario)
      );

      this.data = response.data;
      console.log('Idiomas del usuario:', this.data);
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  async obtenerIdiomaUsuario(idIdioma: any) {
    try {
      this.loading = true;
      const response = await lastValueFrom(
        this._servicioUsuario.obtenerIdiomaUsuario(idIdioma)
      );

      // Mapear a entidad de actualización
      this.entidadActualizarIdioma.ID_IDIOMA = response.data.ID_IDIOMA;
      this.entidadActualizarIdioma.NIVEL_COMPRENDE = response.data.NIVEL_COMPRENDE || '';
      this.entidadActualizarIdioma.NIVEL_LEE = response.data.NIVEL_LEE || '';
      this.entidadActualizarIdioma.NIVEL_HABLA = response.data.NIVEL_HABLA || '';
      this.entidadActualizarIdioma.NIVEL_ESCRIBE = response.data.NIVEL_ESCRIBE || '';

      // Guardar el nombre del idioma para mostrarlo (no se puede editar)
      this.entidadRegistroIdioma.NOMBRE = response.data.NOMBRE;

      console.log('Idioma obtenido:', this.entidadActualizarIdioma);
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  abrirModalNuevo() {
    this.modoEdicion = false;
    this.isSubmitted = false;
    this.entidadRegistroIdioma = new EntidadRegistroIdioma();
    this.entidadActualizarIdioma = new EntidadActualizarIdioma();
    this.isOpenModal = true;
  }

  async abrirModalEditar(idIdioma: any) {
    this.modoEdicion = true;
    this.isSubmitted = false;
    this.entidadRegistroIdioma = new EntidadRegistroIdioma();
    this.entidadActualizarIdioma = new EntidadActualizarIdioma();
    await this.obtenerIdiomaUsuario(idIdioma);
    this.isOpenModal = true;
  }

  cerrarModal() {
    this.isOpenModal = false;
    this.isSubmitted = false;
    this.entidadRegistroIdioma = new EntidadRegistroIdioma();
    this.entidadActualizarIdioma = new EntidadActualizarIdioma();
    this.modoEdicion = false;
  }

  async registrarIdioma(form: NgForm) {
    this.isSubmitted = true;

    if (form.invalid) {
      this.mensajes.mensajeError('Revisa nuevamente el formulario.');
      return;
    }

    // Validar que al menos una habilidad tenga un nivel
    if (
      !this.entidadRegistroIdioma.NIVEL_COMPRENDE &&
      !this.entidadRegistroIdioma.NIVEL_LEE &&
      !this.entidadRegistroIdioma.NIVEL_HABLA &&
      !this.entidadRegistroIdioma.NIVEL_ESCRIBE
    ) {
      this.mensajes.mensajeError('Debe seleccionar al menos un nivel de habilidad');
      return;
    }

    try {
      this.loading = true;
      this.entidadRegistroIdioma.ID_USUARIO = this.idUsuario;

      const response = await lastValueFrom(
        this._servicioUsuario.registrarIdiomaUsuario(this.entidadRegistroIdioma)
      );

      this.mensajes.mensajeCorrecto(response.message);
      this.cerrarModal();
      await this.obtenerIdiomasUsuario();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  async actualizarIdioma(form: NgForm) {
    this.isSubmitted = true;

    if (form.invalid) {
      this.mensajes.mensajeError('Revisa nuevamente el formulario.');
      return;
    }

    // Validar que al menos una habilidad tenga un nivel
    if (
      !this.entidadActualizarIdioma.NIVEL_COMPRENDE &&
      !this.entidadActualizarIdioma.NIVEL_LEE &&
      !this.entidadActualizarIdioma.NIVEL_HABLA &&
      !this.entidadActualizarIdioma.NIVEL_ESCRIBE
    ) {
      this.mensajes.mensajeError('Debe seleccionar al menos un nivel de habilidad');
      return;
    }

    try {
      this.loading = true;

      const response = await lastValueFrom(
        this._servicioUsuario.actualizarIdiomaUsuario(
          this.entidadActualizarIdioma.ID_IDIOMA,
          this.entidadActualizarIdioma
        )
      );

      this.mensajes.mensajeCorrecto(response.message);
      this.cerrarModal();
      await this.obtenerIdiomasUsuario();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  async eliminarIdioma(idIdioma: any) {
    try {
      this.loading = true;

      const response = await lastValueFrom(
        this._servicioUsuario.eliminarIdiomaUsuario(idIdioma)
      );

      this.mensajes.mensajeCorrecto(response.message);
      await this.obtenerIdiomasUsuario();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  // Métodos para badges de niveles
  getNivelBadgeClass(nivel: string): string {
    if (!nivel) return 'badge-secondary';
    if (nivel === 'Avanzado') return 'badge-success';
    if (nivel === 'Intermedio') return 'badge-info';
    if (nivel === 'Básico') return 'badge-warning';
    return 'badge-secondary';
  }
}
