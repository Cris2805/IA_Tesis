import { CommonModule } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadActualizarPermiso } from 'src/app/core/models/actualizar/EntidadActualizarPermiso';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { EntidadRegistroPermiso } from 'src/app/core/models/registro/EntidadRegistroPermiso';
import { CorreoService } from 'src/app/core/services/correo/correo.service';
import { NotificacionService } from 'src/app/core/services/notificacion/notificacion.service';
import { PermisoService } from 'src/app/core/services/permiso/permiso.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';

@Component({
  selector: 'app-permisos',
  standalone: true,
  imports: [FormsModule, BarraCargaComponent, AngularSvgIconModule, CommonModule, ButtonComponent, TooltipComponent],
  templateUrl: './permisos.component.html',

})
export class PermisosComponent {
  public loading: boolean = false;
  public isOpen: boolean = false;
  public isOpenEditar: boolean = false;
  public isOpenVer: boolean = false;
  public busqueda: EntidadBusqueda = new EntidadBusqueda
  public maximo = 0;
  public currentPage: number = 1;
  public totalPages: number = 0;
  public data: any = [];
  public identity: any;
  public vTiposPermiso: any = [];


  public entidadRegistrarPermiso: EntidadRegistroPermiso = new EntidadRegistroPermiso
  public entidadActualizarPermiso: any;
  public isSubmitted: boolean = false;


  public isOpenCargaEvidencia: boolean = false;
  public archivo: any;
  public idPermiso: any;
  public hoy: any;
  public manana: any

  public restriccionFechaActualizar: any = null;
  public restriccionFechaRegistro: any = null
  public banderaErrorFechaRegistro: boolean = false

  public banderaErrorFechaActualizar: boolean = false

  public directoTTHH: any;

  // Control de fechas fijas por tipo de permiso
  public fechaFinBloqueadaRegistro: boolean = false;
  public fechaFinBloqueadaActualizar: boolean = false;
  public tipoPermisoSeleccionadoNombre: string = '';
  public diasFijosTipo: number = 0;

  @ViewChild('FormRegistroPermiso') formRegistro!: NgForm;
  @ViewChild('FormActualizarPermiso') formActualizar!: NgForm;

  constructor(private _servicioPermiso: PermisoService, private _servicioUsuario: UsuarioService, private mensajes: Mensajes, public _servicioCorreo: CorreoService, private _servicioNotificacion: NotificacionService) {
    const ahora = new Date();
    const offsetMs = ahora.getTimezoneOffset() * 60 * 1000;
    const localDate = new Date(ahora.getTime() - offsetMs);
    this.hoy = localDate.toISOString().split('T')[0];

    const mañanaMs = localDate.getTime() + 24 * 60 * 60 * 1000;
    const mañanaDate = new Date(mañanaMs);
    this.manana = mañanaDate.toISOString().split('T')[0];
  }

  async ngOnInit() {
    this.identity = this._servicioUsuario.getIdentity()
    await this.obtenerPermisos();
    this.directoTTHH = this.identity.USUARIO_ROL.some((role: any) => role.ID_ROL === 1);
  }


  async obtenerTiposPermiso() {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioPermiso.obtenerTiposPermiso());
      this.vTiposPermiso = response.data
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

  // Obtener dias fijos segun nombre del tipo de permiso
  obtenerDiasFijosPorTipo(nombreTipo: string): number {
    const nombre = nombreTipo.toUpperCase().trim();
    if (nombre === 'ENFERMEDAD') return 3;
    if (nombre === 'PATERNIDAD') return 15;
    if (nombre === 'MATERNIDAD') return 84;
    if (nombre === 'LACTANCIA') return 450;
    if (nombre === 'MATRIMONIO') return 20;
    return 0;
  }

  // Obtener nombre del tipo por ID
  obtenerNombreTipoPorId(idTipo: any): string {
    const tipo = this.vTiposPermiso.find((t: any) => t.ID_TIPO_PERMISO == idTipo);
    return tipo ? tipo.DETALLE_TIPO_PERMISO : '';
  }

  // Calcular fecha fin automaticamente
  calcularFechaFin(fechaInicio: string, dias: number): string {
    if (!fechaInicio || dias <= 0) return '';
    const fecha = new Date(fechaInicio + 'T00:00:00');
    fecha.setDate(fecha.getDate() + dias - 1);
    return fecha.toISOString().split('T')[0];
  }

  // Calcular horas entre dos horarios
  calcularHorasEntreTiempos(horaInicio: string, horaFin: string): number {
    if (!horaInicio || !horaFin) return 0;
    const [h1, m1] = horaInicio.split(':').map(Number);
    const [h2, m2] = horaFin.split(':').map(Number);
    const minutos = (h2 * 60 + m2) - (h1 * 60 + m1);
    return Math.max(0, Math.round((minutos / 60) * 100) / 100);
  }

  // Calcular dias entre dos fechas
  calcularDiasEntreFechas(fechaInicio: string, fechaFin: string): number {
    if (!fechaInicio || !fechaFin) return 0;
    const inicio = new Date(fechaInicio + 'T00:00:00');
    const fin = new Date(fechaFin + 'T00:00:00');
    const diff = fin.getTime() - inicio.getTime();
    return Math.max(1, Math.floor(diff / (1000 * 60 * 60 * 24)) + 1);
  }

  // Auto-calcular tiempo solicitado para registro
  calcularTiempoRegistro() {
    const fi = this.entidadRegistrarPermiso.FECHA_INICIO_PERMISO;
    const ff = this.entidadRegistrarPermiso.FECHA_FIN_PERMISO;
    const hi = this.entidadRegistrarPermiso.HORA_INICIO_PERMISO;
    const hf = this.entidadRegistrarPermiso.HORA_FIN_PERMISO;

    // Solo auto-calcula cuando los 4 campos están completos
    if (fi && ff && hi && hf) {
      const horasPorDia = this.calcularHorasEntreTiempos(hi, hf);
      const dias = this.calcularDiasEntreFechas(fi, ff);
      const total = Math.round(horasPorDia * dias * 100) / 100;
      if (total > 0) {
        this.entidadRegistrarPermiso.TIEMPO_SOLICITADO_HORAS = String(total);
      } else {
        // Hora fin <= hora inicio: limpiar para que el usuario corrija o ingrese manualmente
        this.entidadRegistrarPermiso.TIEMPO_SOLICITADO_HORAS = '';
      }
    }
    // Si faltan campos, no tocar el valor actual (permite entrada manual previa)
  }

  // Auto-calcular tiempo solicitado para actualizar
  calcularTiempoActualizar() {
    const fi = this.entidadActualizarPermiso.FECHA_INICIO_PERMISO;
    const ff = this.entidadActualizarPermiso.FECHA_FIN_PERMISO;
    const hi = this.entidadActualizarPermiso.HORA_INICIO_PERMISO;
    const hf = this.entidadActualizarPermiso.HORA_FIN_PERMISO;

    if (fi && ff && hi && hf) {
      const horasPorDia = this.calcularHorasEntreTiempos(hi, hf);
      const dias = this.calcularDiasEntreFechas(fi, ff);
      const total = Math.round(horasPorDia * dias * 100) / 100;
      if (total > 0) {
        this.entidadActualizarPermiso.TIEMPO_SOLICITADO_HORAS = String(total);
      } else {
        this.entidadActualizarPermiso.TIEMPO_SOLICITADO_HORAS = '';
      }
    }
  }

  // Cuando cambia fecha inicio en registro (auto-completa fecha fin si tiene dias fijos)
  onFechaInicioRegistroChange() {
    if (this.diasFijosTipo > 0 && this.entidadRegistrarPermiso.FECHA_INICIO_PERMISO) {
      this.entidadRegistrarPermiso.FECHA_FIN_PERMISO = this.calcularFechaFin(
        this.entidadRegistrarPermiso.FECHA_INICIO_PERMISO,
        this.diasFijosTipo
      );
    }
    this.calcularTiempoRegistro();
  }

  // Cuando cambia hora en registro
  onHoraRegistroChange() {
    // Para LACTANCIA, forzar hora de salida 2h antes (6h jornada)
    const nombre = this.tipoPermisoSeleccionadoNombre.toUpperCase();
    if (nombre === 'LACTANCIA' && this.entidadRegistrarPermiso.HORA_INICIO_PERMISO) {
      // Si empieza a las 8:00, sale a las 14:00 (6 horas)
      const [h, m] = this.entidadRegistrarPermiso.HORA_INICIO_PERMISO.split(':').map(Number);
      const finH = h + 6;
      this.entidadRegistrarPermiso.HORA_FIN_PERMISO = `${String(finH).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
    this.calcularTiempoRegistro();
  }

  // Cuando cambia fecha inicio en actualizar
  onFechaInicioActualizarChange() {
    const nombre = this.obtenerNombreTipoPorId(this.entidadActualizarPermiso.ID_TIPO_PERMISO).toUpperCase().trim();
    const dias = this.obtenerDiasFijosPorTipo(nombre);
    if (dias > 0 && this.entidadActualizarPermiso.FECHA_INICIO_PERMISO) {
      this.entidadActualizarPermiso.FECHA_FIN_PERMISO = this.calcularFechaFin(
        this.entidadActualizarPermiso.FECHA_INICIO_PERMISO,
        dias
      );
    }
    this.calcularTiempoActualizar();
  }

  onHoraActualizarChange() {
    const nombre = this.obtenerNombreTipoPorId(this.entidadActualizarPermiso.ID_TIPO_PERMISO).toUpperCase().trim();
    if (nombre === 'LACTANCIA' && this.entidadActualizarPermiso.HORA_INICIO_PERMISO) {
      const [h, m] = this.entidadActualizarPermiso.HORA_INICIO_PERMISO.split(':').map(Number);
      const finH = h + 6;
      this.entidadActualizarPermiso.HORA_FIN_PERMISO = `${String(finH).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
    this.calcularTiempoActualizar();
  }


  async registrarPermiso() {
    this.isSubmitted = true;
    if (this.formRegistro.valid && this.validarFechaRegistro()
      && this.validarFechaMin(this.restriccionFechaRegistro, this.entidadRegistrarPermiso.FECHA_INICIO_PERMISO)
      && this.validarFechaMin(this.restriccionFechaRegistro, this.entidadRegistrarPermiso.FECHA_FIN_PERMISO)
    ) {
      try {
        this.loading = true;
        this.entidadRegistrarPermiso.ID_USUARIO = this.identity.ID_USUARIO
        this.entidadRegistrarPermiso.APROBACION_JEFE = true;
        this.entidadRegistrarPermiso.APROBACION_TTHH = false;
        this.entidadRegistrarPermiso.APROBACION_GERENTE = false;
        this.entidadRegistrarPermiso.ESTADO = 0;

        // Si el usuario tiene rol TTHH, salta directamente al Gerente (estado 10)
        if (this.directoTTHH) {
          this.entidadRegistrarPermiso.APROBACION_JEFE = false;
          this.entidadRegistrarPermiso.APROBACION_TTHH = false;
          this.entidadRegistrarPermiso.ESTADO = 10;
        }

        let response = await lastValueFrom(this._servicioPermiso.registrarPermiso(this.entidadRegistrarPermiso));

        if (this.directoTTHH) {
          await lastValueFrom(this._servicioCorreo.enviarNotificacionSolicitudPermisoGerente());
          await lastValueFrom(this._servicioNotificacion.notificarGerente({
            nombre: `${this.identity.NOMBRES} ${this.identity.APELLIDOS}`,
            tipoPermiso: this.obtenerNombreTipoPorId(this.entidadRegistrarPermiso.ID_TIPO_PERMISO)
          }));
        } else {
          // Notificar al Jefe del area
          if (this.identity?.HISTORIAL_EMPRESA && this.identity.HISTORIAL_EMPRESA.length > 0) {
            await lastValueFrom(this._servicioCorreo.enviarNotificacionSolicitudPermisoJefe(this.identity.HISTORIAL_EMPRESA[0].CARGO.ID_AREA));
          } else {
            console.warn('No se pudo enviar notificacion al jefe: usuario sin historial de empresa');
          }
        }

        this.mensajes.mensajeCorrecto(response.message);
        this.entidadRegistrarPermiso = new EntidadRegistroPermiso
        this.closeModal();
        await this.obtenerPermisos();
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



  async obtenerPermisos() {
    try {
      this.loading = true;
      this.data = [];
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermisos(this.identity.ID_USUARIO, this.busqueda));
      this.data = response.data
      let response2 = await lastValueFrom(this._servicioPermiso.contarTotalPermisos(this.identity.ID_USUARIO, this.busqueda));
      this.maximo = response2.data
      this.updatePaginatedData();
      this.totalPages = Math.ceil(this.maximo / this.busqueda.tamanioLote);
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

  async obtenerPermiso(idPermiso: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermiso(idPermiso));
      this.entidadActualizarPermiso = response.data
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


  async openModal() {
    this.obtenerTiposPermiso();
    this.fechaFinBloqueadaRegistro = false;
    this.diasFijosTipo = 0;
    this.tipoPermisoSeleccionadoNombre = '';
    this.isOpen = true;
  }

  closeModal() {
    this.isOpen = false;
    this.entidadRegistrarPermiso = new EntidadRegistroPermiso
    this.fechaFinBloqueadaRegistro = false;
    this.diasFijosTipo = 0;
    this.tipoPermisoSeleccionadoNombre = '';
  }


  async openModalEditar(idPermiso: any) {
    await this.obtenerTiposPermiso();
    await this.obtenerPermiso(idPermiso);
    await this.establecerPeriodoTiempoActualizar(this.entidadActualizarPermiso.ID_TIPO_PERMISO)
    const nombre = this.obtenerNombreTipoPorId(this.entidadActualizarPermiso.ID_TIPO_PERMISO);
    const dias = this.obtenerDiasFijosPorTipo(nombre);
    this.fechaFinBloqueadaActualizar = dias > 0;
    this.isOpenEditar = true;
  }

  closeModalEditar() {
    this.isOpenEditar = false;
    this.entidadActualizarPermiso = new EntidadActualizarPermiso
    this.fechaFinBloqueadaActualizar = false;
  }

  async openModalVer(idPermiso: any) {
    await this.obtenerPermiso(idPermiso);
    this.isOpenVer = true;
  }

  closeModalVer() {
    this.isOpenVer = false;
    this.entidadActualizarPermiso = new EntidadActualizarPermiso
  }



  toDisplayDate(val: string): string {
    if (!val || val.length < 10) return '';
    const [y, m, d] = val.split('-');
    return `${d}/${m}/${y}`;
  }

  ejecutarBusqueda() {
    this.currentPage = 1
    this.busqueda.numeroPagina = 0
    this.obtenerPermisos()
  }

  updatePaginatedData() {
    const startIndex = (this.currentPage - 1) * this.busqueda.tamanioLote;
    const endIndex = startIndex + this.busqueda.tamanioLote;
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina--
      this.obtenerPermisos()
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina++
      this.obtenerPermisos()
    }
  }


  async eliminarPermiso(idPermiso: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioPermiso.eliminarPermiso(idPermiso));
      this.data = response.data
      this.mensajes.mensajeCorrecto(response.message);
      this.loading = false;
      await this.obtenerPermisos()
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

  async actualizarPermiso(idPermiso: any) {
    this.isSubmitted = true;
    if (this.formActualizar.valid &&
      this.validarFechaActualizar() &&
      this.validarFechaMin(this.restriccionFechaActualizar, this.entidadActualizarPermiso.FECHA_INICIO_PERMISO)
      && this.validarFechaMin(this.restriccionFechaActualizar, this.entidadActualizarPermiso.FECHA_FIN_PERMISO)) {
      try {
        this.loading = true;
        let response = await lastValueFrom(this._servicioPermiso.actualizarPermiso(idPermiso, this.entidadActualizarPermiso));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadActualizarPermiso = new EntidadActualizarPermiso
        this.closeModalEditar();
        await this.obtenerPermisos();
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

  async openModalCargarEvidencia(idPermiso: any) {
    this.idPermiso = idPermiso
    this.isOpenCargaEvidencia = true;
  }

  closeModalCargaEvidencia() {
    this.archivo = null;
    this.idPermiso = null
    this.isOpenCargaEvidencia = false;
  }



  async subirArchivo(eventEntrante: any) {
    var reader = new FileReader();
    if (eventEntrante.target.files.length > 0) {
      reader.onload = (event: any) => {
        this.archivo = eventEntrante.target.files[0];
      }
      await reader.readAsDataURL(eventEntrante.target.files[0]);
    }
  }



  async registrarEvidencia() {
    this.isSubmitted = true;
    if (this.archivo) {
      try {
        this.loading = true;
        let response = await lastValueFrom(this._servicioPermiso.registrarEvidencia(this.idPermiso, this.archivo));

        // Al subir evidencia, ESTADO pasa a 2 (backend lo hace), notificar TTHH por correo
        await lastValueFrom(this._servicioCorreo.enviarNotificacionSolicitudPermisoTTHH());

        this.mensajes.mensajeCorrecto(response.message);
        this.archivo = null
        this.isOpenCargaEvidencia = false;
        this.isSubmitted = false;
        await this.obtenerPermisos();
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


  redirectToExternalLink(archivo: any): void {
    const url = environment.imagenUrl + archivo
    window.open(url, '_blank');
  }


  establecerPeriodoTiempoRegistro(event: any) {
    this.entidadRegistrarPermiso.FECHA_INICIO_PERMISO = ""
    this.entidadRegistrarPermiso.FECHA_FIN_PERMISO = ""
    this.entidadRegistrarPermiso.HORA_INICIO_PERMISO = ""
    this.entidadRegistrarPermiso.HORA_FIN_PERMISO = ""
    this.entidadRegistrarPermiso.TIEMPO_SOLICITADO_HORAS = ""

    const idTipo = event.target.value;
    this.tipoPermisoSeleccionadoNombre = this.obtenerNombreTipoPorId(idTipo);
    this.diasFijosTipo = this.obtenerDiasFijosPorTipo(this.tipoPermisoSeleccionadoNombre);
    this.fechaFinBloqueadaRegistro = this.diasFijosTipo > 0;

    if (idTipo == 1 || idTipo == 3 || idTipo == 5 || idTipo == 6 || idTipo == 9 || idTipo == 7 || idTipo == 8 || this.diasFijosTipo > 0) {
      this.restriccionFechaRegistro = this.manana;
    } else {
      this.restriccionFechaRegistro = null
    }
  }

  establecerPeriodoTiempoActualizar(tipo: any) {
    if (tipo == 1 || tipo == 3 || tipo == 5 || tipo == 6 || tipo == 9 || tipo == 7 || tipo == 8) {
      this.restriccionFechaActualizar = this.manana;
    } else {
      this.restriccionFechaActualizar = null
    }
    const nombre = this.obtenerNombreTipoPorId(tipo);
    const dias = this.obtenerDiasFijosPorTipo(nombre);
    this.fechaFinBloqueadaActualizar = dias > 0;
  }


  validarFechaRegistro(): boolean | undefined {
    if (this.entidadRegistrarPermiso.FECHA_FIN_PERMISO && this.entidadRegistrarPermiso.FECHA_INICIO_PERMISO) {
      if (this.entidadRegistrarPermiso.FECHA_FIN_PERMISO < this.entidadRegistrarPermiso.FECHA_INICIO_PERMISO) {
        this.banderaErrorFechaRegistro = true
        return false
      } else {
        this.banderaErrorFechaRegistro = false
        return true
      }
    }
    return false
  }


  validarFechaActualizar(): boolean | undefined {
    if (this.entidadActualizarPermiso.FECHA_FIN_PERMISO && this.entidadActualizarPermiso.FECHA_INICIO_PERMISO) {
      if (this.entidadActualizarPermiso.FECHA_FIN_PERMISO < this.entidadActualizarPermiso.FECHA_INICIO_PERMISO) {
        this.banderaErrorFechaActualizar = true
        return false
      } else {
        this.banderaErrorFechaActualizar = false
        return true
      }
    }
    return false
  }


  validarFechaMin(restricion: any, fecha: any): boolean {
    if (restricion) {
      if (restricion <= fecha) {
        return true
      }
    }
    return true
  }

}
