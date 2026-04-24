import { CommonModule } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadActualizarPermiso } from 'src/app/core/models/actualizar/EntidadActualizarPermiso';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { CorreoService } from 'src/app/core/services/correo/correo.service';
import { IAPermisosService, AnalizarPermisoResponse } from 'src/app/core/services/ia-permisos/ia-permisos.service';
import { PermisoService } from 'src/app/core/services/permiso/permiso.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';

@Component({
  selector: 'app-permisos',
  standalone: true,
  imports: [BarraCargaComponent, ButtonComponent, FormsModule, CommonModule, TooltipComponent],
  templateUrl: './permisos.component.html',

})
export class PermisosComponent {

  public loading: boolean = false;
  public busqueda: EntidadBusqueda = new EntidadBusqueda
  public maximo = 0;
  public currentPage: number = 1;
  public totalPages: number = 0;
  public data: any = [];
  public identity: any;
  public estado: number = 0

  public isOpenEditar: boolean = false;
  public entidadActualizarPermiso: any;
  public isSubmitted: boolean = false;
  public isOpenVer: boolean = false;
  public diasCargoVacacionesCalculado: number = 0;

  // ── IA Permisos ──────────────────────────────────────────────────────────────
  public resultadoIA: AnalizarPermisoResponse | null = null;
  public loadingIA: boolean = false;
  public isOpenIA: boolean = false;

  @ViewChild('FormActualizarPermiso') formActualizar!: NgForm;
  constructor(
    private _servicioCorreo: CorreoService,
    private _servicioUsuario: UsuarioService,
    private _servicioPermiso: PermisoService,
    private _servicioIA: IAPermisosService,
    private mensajes: Mensajes
  ) { }

  async ngOnInit() {
    this.identity = this._servicioUsuario.getIdentity()
    await this.obtenerPermisosPendientesParaJefe();
  }


  async obtenerPermisosPendientesParaJefe() {
    try {

      this.loading = true;
      this.data = [];
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermisosPendientesParaJefe(this.identity.HISTORIAL_EMPRESA[0].CARGO.AREA.ID_AREA, this.busqueda));
      this.data = response.data
      console.log("permisos", this.data)
      let response2 = await lastValueFrom(this._servicioPermiso.contarTotalPermisosPendientesParaJefe(this.identity.HISTORIAL_EMPRESA[0].CARGO.AREA.ID_AREA, this.busqueda));
      this.maximo = response2.data
      console.log("total", this.maximo)
      this.updatePaginatedData();
      this.totalPages = Math.ceil(this.maximo / this.busqueda.tamanioLote);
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



  async obtenerPermisosRevisadosParaJefe() {
    try {

      this.loading = true;
      this.data = [];
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermisosRevisadosParaJefe(this.identity.HISTORIAL_EMPRESA[0].CARGO.AREA.ID_AREA, this.busqueda));
      this.data = response.data
      console.log("permisos", this.data)
      let response2 = await lastValueFrom(this._servicioPermiso.contarTotalPermisosRevisadosParaJefe(this.identity.HISTORIAL_EMPRESA[0].CARGO.AREA.ID_AREA, this.busqueda));
      this.maximo = response2.data
      console.log("total", this.maximo)
      this.updatePaginatedData();
      this.totalPages = Math.ceil(this.maximo / this.busqueda.tamanioLote);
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

  async obtenerPermiso(idPermiso: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermiso(idPermiso));
      this.entidadActualizarPermiso = response.data

      console.log("permiso", this.entidadActualizarPermiso)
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

  calcularDiasCargoVacaciones(): number {
    const p = this.entidadActualizarPermiso;
    if (!p?.FECHA_INICIO_PERMISO || !p?.FECHA_FIN_PERMISO) return 0;
    const inicio = new Date(p.FECHA_INICIO_PERMISO + 'T00:00:00');
    const fin = new Date(p.FECHA_FIN_PERMISO + 'T00:00:00');
    const diffDias = Math.floor((fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24));
    let diasExtra = 0;
    if (p.HORA_INICIO_PERMISO && p.HORA_FIN_PERMISO) {
      const [hI, mI] = p.HORA_INICIO_PERMISO.split(':').map(Number);
      const [hF, mF] = p.HORA_FIN_PERMISO.split(':').map(Number);
      diasExtra = (hF * 60 + mF) > (hI * 60 + mI) ? 1 : 0;
    } else {
      diasExtra = 1;
    }
    return Math.max(1, diffDias + diasExtra);
  }

  esPermisoParticular(): boolean {
    const tipo = this.entidadActualizarPermiso?.TIPO_PERMISO?.DETALLE_TIPO_PERMISO || '';
    return tipo.toUpperCase().includes('PARTICULAR');
  }

  async actualizarPermisoParaJefe(idPermiso: any, estado: any) {
    this.isSubmitted = true;
    if (this.formActualizar.valid) {
      try {
        this.loading = true;
        this.entidadActualizarPermiso.APROBADO_POR_JEFE = this.identity.NOMBRES + " " + this.identity.APELLIDOS;
        this.entidadActualizarPermiso.APROBACION_JEFE = false;

        // Si es permiso PARTICULAR y se aprueba, va directo a cargo a vacaciones
        if (estado === 1 && this.esPermisoParticular()) {
          this.entidadActualizarPermiso.ESTADO = 6;
          this.entidadActualizarPermiso.CARGO_VACACIONES = true;
          this.entidadActualizarPermiso.DIAS_CARGO_VACACIONES = this.diasCargoVacacionesCalculado;
        } else {
          this.entidadActualizarPermiso.ESTADO = estado;
        }

        let response = await lastValueFrom(this._servicioPermiso.actualizarPermisoParaJefe(idPermiso, this.entidadActualizarPermiso));
        await lastValueFrom(this._servicioCorreo.enviarNotificacionSolicitudPermisoUsuario(this.entidadActualizarPermiso.USUARIO.ID_USUARIO));

        this.mensajes.mensajeCorrecto(response.message);
        this.closeModalEditar();
        this.estado === 0
          ? await this.obtenerPermisosPendientesParaJefe()
          : await this.obtenerPermisosRevisadosParaJefe();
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

  ejecutarBusqueda() {
    this.currentPage = 1
    this.busqueda.numeroPagina = 0
    if (this.estado == 0) {
      this.obtenerPermisosPendientesParaJefe()
    } else if (this.estado == 1) {
      this.obtenerPermisosRevisadosParaJefe()
    }
  
  }

  updatePaginatedData() {
    const startIndex = (this.currentPage - 1) * this.busqueda.tamanioLote;
    const endIndex = startIndex + this.busqueda.tamanioLote;
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina--;
      this.estado === 0
        ? this.obtenerPermisosPendientesParaJefe()
        : this.obtenerPermisosRevisadosParaJefe();
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina++;
      this.estado === 0
        ? this.obtenerPermisosPendientesParaJefe()
        : this.obtenerPermisosRevisadosParaJefe();
    }
  }

  private _resetearEstadoIA() {
    this.resultadoIA = null;
    this.isOpenIA = false;
    this.loadingIA = false;
  }

  async openModalEditar(idPermiso: any) {
    this._resetearEstadoIA();
    await this.obtenerPermiso(idPermiso);
    this.diasCargoVacacionesCalculado = this.calcularDiasCargoVacaciones();
    this.isOpenEditar = true;
  }

  closeModalEditar() {
    this._resetearEstadoIA();
    this.isOpenEditar = false;
    this.entidadActualizarPermiso = new EntidadActualizarPermiso
  }

  // ── IA: Analizar permiso con clasificador ML ─────────────────────────────────

  async analizarConIA(idPermiso: number) {
    try {
      this.loadingIA = true;
      this.resultadoIA = null;
      this.isOpenIA = true;

      console.log('[PERMISOS][JEFE][IA] Analizando permiso', idPermiso);
      const response = await lastValueFrom(this._servicioIA.analizarPermiso(idPermiso));
      this.resultadoIA = response;
      console.log('[PERMISOS][JEFE][IA] Resultado:', response.sugerencia, '| Confianza:', response.clasificacion?.confianza);
      this.loadingIA = false;
    } catch (e: any) {
      this.loadingIA = false;
      console.error('[PERMISOS][JEFE][IA] Error:', e);
      const mensajeReal =
        e?.error?.message ||
        e?.message ||
        (typeof e?.error === 'string' ? e.error : null) ||
        'Error al consultar el servicio de IA. Verifique que FastAPI esté activo en http://localhost:8000.';
      this.mensajes.mensajeError(mensajeReal);
    }
  }

  cerrarPanelIA() {
    this.isOpenIA = false;
    this.resultadoIA = null;
  }

  badgeClassIA(color: string): string {
    const map: Record<string, string> = {
      green:  'badge badge-soft badge-success rounded-full',
      blue:   'badge badge-soft badge-info rounded-full',
      yellow: 'badge badge-soft badge-warning rounded-full',
      red:    'badge badge-soft badge-error rounded-full',
    };
    return map[color] ?? 'badge badge-soft badge-neutral rounded-full';
  }

  pct(valor: number, maximo: number = 1): number {
    return Math.min(100, Math.round((valor / maximo) * 100));
  }


  async openModalVer(idPermiso: any) {
    await this.obtenerPermiso(idPermiso);
    this.isOpenVer = true;
  }

  closeModalVer() {
    this.isOpenVer = false;
    this.entidadActualizarPermiso = new EntidadActualizarPermiso
  }
}
