import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadRegistroLocal } from 'src/app/core/models/registro/EntidadRegistroLocal';
import { EntidadActualizarLocal } from 'src/app/core/models/actualizar/EntidadActualizarLocal';
import { AlimentacionService } from 'src/app/core/services/alimentacion/alimentacion.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-gestionar-locales',
  standalone: true,
  imports: [FormsModule, AngularSvgIconModule, CommonModule, BarraCargaComponent, TooltipComponent, ButtonComponent],
  templateUrl: './gestionar-locales.component.html',
})
export class GestionarLocalesComponent {
  public loading: boolean = false;
  public locales: any[] = [];

  public mostrarModalCrear: boolean = false;
  public mostrarModalEditar: boolean = false;

  public nuevoLocal: EntidadRegistroLocal = new EntidadRegistroLocal();
  public localEditando: EntidadActualizarLocal = new EntidadActualizarLocal();

  constructor(
    private mensajes: Mensajes,
    private _servicioAlimentacion: AlimentacionService
  ) { }

  async ngOnInit() {
    await this.obtenerLocales();
  }

  async obtenerLocales() {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioAlimentacion.listarLocales());
      this.locales = response.data || [];
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      if (e.error && e.error.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  abrirModalCrear() {
    this.nuevoLocal = new EntidadRegistroLocal();
    this.mostrarModalCrear = true;
  }

  cerrarModalCrear() {
    this.mostrarModalCrear = false;
    this.nuevoLocal = new EntidadRegistroLocal();
  }

  async crearLocal() {
    if (!this.nuevoLocal.NOMBRE || this.nuevoLocal.NOMBRE.trim() === '') {
      this.mensajes.mensajeError('El nombre del local es obligatorio');
      return;
    }

    try {
      this.loading = true;
      await lastValueFrom(this._servicioAlimentacion.registrarLocal(this.nuevoLocal));
      this.mensajes.mensajeCorrecto('Local registrado exitosamente');
      this.cerrarModalCrear();
      await this.obtenerLocales();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      if (e.error && e.error.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError('No se pudo registrar el local');
      }
    }
  }

  abrirModalEditar(local: any) {
    this.localEditando = new EntidadActualizarLocal();
    this.localEditando.ID_LOCAL = local.ID_LOCAL;
    this.localEditando.NOMBRE = local.NOMBRE;
    this.localEditando.ACTIVO = local.ACTIVO;
    this.mostrarModalEditar = true;
  }

  cerrarModalEditar() {
    this.mostrarModalEditar = false;
    this.localEditando = new EntidadActualizarLocal();
  }

  async actualizarLocal() {
    if (!this.localEditando.NOMBRE || this.localEditando.NOMBRE.trim() === '') {
      this.mensajes.mensajeError('El nombre del local es obligatorio');
      return;
    }

    try {
      this.loading = true;
      await lastValueFrom(
        this._servicioAlimentacion.actualizarLocal(this.localEditando.ID_LOCAL, this.localEditando)
      );
      this.mensajes.mensajeCorrecto('Local actualizado exitosamente');
      this.cerrarModalEditar();
      await this.obtenerLocales();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      if (e.error && e.error.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError('No se pudo actualizar el local');
      }
    }
  }

  async eliminarLocal(local: any) {
    const confirmar = await this.mensajes.mensajeConfirmacion(
      'Eliminar Local',
      `¿Está seguro de eliminar el local "${local.NOMBRE}"?`
    );

    if (!confirmar) return;

    try {
      this.loading = true;
      await lastValueFrom(this._servicioAlimentacion.eliminarLocal(local.ID_LOCAL));
      this.mensajes.mensajeCorrecto('Local eliminado exitosamente');
      await this.obtenerLocales();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      if (e.error && e.error.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError('No se pudo eliminar el local');
      }
    }
  }
}
