import { CommonModule } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadActualizarPermiso } from 'src/app/core/models/actualizar/EntidadActualizarPermiso';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { PermisoService } from 'src/app/core/services/permiso/permiso.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';

@Component({
  selector: 'app-permisos',
  standalone: true,
  imports: [CommonModule, FormsModule, BarraCargaComponent, ButtonComponent, TooltipComponent],
  templateUrl: './permisos.component.html',
})
export class PermisosComponent {

  public loading: boolean = false;
  public data: any[] = [];
  public busqueda: EntidadBusqueda = new EntidadBusqueda();
  public currentPage: number = 1;
  public totalPages: number = 0;
  public maximo: number = 0;
  public estado: number = 0; // 0 = pendientes, 1 = revisados
  public identity: any;

  public isOpenEditar: boolean = false;
  public isOpenVer: boolean = false;
  public entidadActualizarPermiso: any = { TIPO_PERMISO: { DETALLE_TIPO_PERMISO: '' } };

  @ViewChild('FormActualizarPermiso') formEditar!: NgForm;

  constructor(
    private mensajes: Mensajes,
    private _servicioPermiso: PermisoService
  ) {}

  async ngOnInit() {
    this.identity = JSON.parse(localStorage.getItem('IdentityCOMPANYPCA') || 'null');
    await this.obtenerPermisosPendientesParaGerente();
  }

  async obtenerPermisosPendientesParaGerente() {
    try {
      this.loading = true;
      this.data = [];
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermisosParaGerente(this.busqueda));
      this.data = response.data;
      let response2 = await lastValueFrom(this._servicioPermiso.contarTotalPermisosParaGerente(this.busqueda));
      this.maximo = response2.data;
      this.totalPages = Math.ceil(this.maximo / (this.busqueda.tamanioLote || 10));
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  async obtenerPermisosRevisadosParaGerente() {
    try {
      this.loading = true;
      this.data = [];
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermisosRevisadosParaGerente(this.busqueda));
      this.data = response.data;
      let response2 = await lastValueFrom(this._servicioPermiso.contarTotalPermisosRevisadosParaGerente(this.busqueda));
      this.maximo = response2.data;
      this.totalPages = Math.ceil(this.maximo / (this.busqueda.tamanioLote || 10));
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  async openModalEditar(idPermiso: number) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermiso(idPermiso));
      this.entidadActualizarPermiso = response.data;
      if (!this.entidadActualizarPermiso.TIPO_PERMISO) {
        this.entidadActualizarPermiso.TIPO_PERMISO = { DETALLE_TIPO_PERMISO: '' };
      }
      this.isOpenEditar = true;
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  closeModalEditar() {
    this.isOpenEditar = false;
  }

  async openModalVer(idPermiso: number) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermiso(idPermiso));
      this.entidadActualizarPermiso = response.data;
      if (!this.entidadActualizarPermiso.TIPO_PERMISO) {
        this.entidadActualizarPermiso.TIPO_PERMISO = { DETALLE_TIPO_PERMISO: '' };
      }
      this.isOpenVer = true;
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  closeModalVer() {
    this.isOpenVer = false;
  }

  async actualizarPermisoParaGerente(idPermiso: number, estadoNuevo: number) {
    try {
      this.loading = true;
      const permiso = new EntidadActualizarPermiso();
      permiso.ESTADO = estadoNuevo;
      permiso.APROBADO_POR_GERENTE = `${this.identity?.NOMBRES || ''} ${this.identity?.APELLIDOS || ''}`.trim();

      await lastValueFrom(this._servicioPermiso.actualizarPermisoParaGerente(idPermiso, permiso));
      this.mensajes.mensajeCorrecto('Permiso actualizado correctamente');
      this.closeModalEditar();
      this.estado === 0
        ? await this.obtenerPermisosPendientesParaGerente()
        : await this.obtenerPermisosRevisadosParaGerente();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  async finalizarPermisoParaGerente(idPermiso: number, estadoNuevo: number, idUsuario: number) {
    await this.actualizarPermisoParaGerente(idPermiso, estadoNuevo);
  }

  ejecutarBusqueda() {
    this.currentPage = 1;
    this.busqueda.numeroPagina = 0;
    this.estado === 0
      ? this.obtenerPermisosPendientesParaGerente()
      : this.obtenerPermisosRevisadosParaGerente();
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina--;
      this.estado === 0
        ? this.obtenerPermisosPendientesParaGerente()
        : this.obtenerPermisosRevisadosParaGerente();
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina++;
      this.estado === 0
        ? this.obtenerPermisosPendientesParaGerente()
        : this.obtenerPermisosRevisadosParaGerente();
    }
  }

  redirectToExternalLink(evidencia: any) {
    const url = environment.imagenUrl + evidencia;
    window.open(url, '_blank');
  }
}
