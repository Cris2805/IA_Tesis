import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { EntidadHorario } from 'src/app/core/models/obtencion/EntidadHorario';
import { EntidadRegistroHorario, EntidadTramoHorario, EntidadAsignacionHorario } from 'src/app/core/models/registro/EntidadRegistroHorario';
import { HorarioService } from 'src/app/core/services/horario/horario.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-gestionar-horarios',
  standalone: true,
  imports: [FormsModule, AngularSvgIconModule, CommonModule, BarraCargaComponent, RouterLink, TooltipComponent, ButtonComponent],
  templateUrl: './gestionar-horarios.component.html',
})
export class GestionarHorariosComponent {
  public loading: boolean = false;
  public busqueda: EntidadBusqueda = new EntidadBusqueda();
  public maximo = 0;
  public currentPage: number = 1;
  public totalPages: number = 0;
  public data: EntidadHorario[] = [];

  public mostrarModalCrear: boolean = false;
  public mostrarModalEditar: boolean = false;
  public mostrarModalAsignar: boolean = false;
  public mostrarModalUsuarios: boolean = false;

  public horarioActual: EntidadRegistroHorario = new EntidadRegistroHorario();
  public horarioEditando: EntidadHorario | null = null;
  public horarioAsignando: EntidadHorario | null = null;
  public tipoHorarioCrear: 'continuo' | 'partido' = 'continuo';
  public tipoHorarioEditar: 'continuo' | 'partido' = 'continuo';
  public usuariosDisponibles: any[] = [];
  public usuariosConHorario: any[] = [];
  public usuariosSeleccionados: number[] = [];

  public areaSeleccionada: string = '';
  public areasDisponibles: any[] = [];
  public busquedaUsuario: string = '';
  public usuariosFiltrados: any[] = [];

  constructor(
    private mensajes: Mensajes,
    private _servicioHorario: HorarioService,
    private _servicioUsuario: UsuarioService
  ) { }

  async ngOnInit() {
    this.busqueda.tamanioLote = 10;
    await this.obtenerHorarios();
  }

  async obtenerHorarios() {
    try {
      this.loading = true;
      this.data = [];
      let response = await lastValueFrom(this._servicioHorario.obtenerHorarios(this.busqueda));
      this.data = response.data;

      let response2 = await lastValueFrom(this._servicioHorario.contarTotalHorarios(this.busqueda));
      this.maximo = response2.data;

      this.updatePaginatedData();
      this.totalPages = Math.ceil(this.maximo / this.busqueda.tamanioLote);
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

  ejecutarBusqueda() {
    this.currentPage = 1;
    this.busqueda.numeroPagina = 0;
    this.obtenerHorarios();
  }

  updatePaginatedData() {
    const startIndex = (this.currentPage - 1) * this.busqueda.tamanioLote;
    const endIndex = startIndex + this.busqueda.tamanioLote;
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina--;
      this.obtenerHorarios();
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina++;
      this.obtenerHorarios();
    }
  }

  // MODO SOLO LECTURA: Métodos de creación/edición/eliminación deshabilitados
  /*
  abrirModalCrear() {
    // Deshabilitado en modo solo lectura
  }

  cambiarTipoHorarioCrear(tipo: 'continuo' | 'partido') {
    // Deshabilitado en modo solo lectura
  }

  cerrarModalCrear() {
    // Deshabilitado en modo solo lectura
  }

  abrirModalEditar(horario: EntidadHorario) {
    // Deshabilitado en modo solo lectura
  }

  cambiarTipoHorarioEditar(tipo: 'continuo' | 'partido') {
    // Deshabilitado en modo solo lectura
  }

  cerrarModalEditar() {
    // Deshabilitado en modo solo lectura
  }

  async registrarHorario() {
    // Deshabilitado en modo solo lectura
  }

  async actualizarHorario() {
    // Deshabilitado en modo solo lectura
  }

  async eliminarHorario(horario: EntidadHorario) {
    // Deshabilitado en modo solo lectura
  }

  async abrirModalAsignar(horario: EntidadHorario) {
    // Deshabilitado en modo solo lectura
  }

  cerrarModalAsignar() {
    // Deshabilitado en modo solo lectura
  }

  async cargarUsuariosDisponibles() {
    // Deshabilitado en modo solo lectura
  }

  async cargarAreas() {
    // Deshabilitado en modo solo lectura
  }

  filtrarUsuarios() {
    // Deshabilitado en modo solo lectura
  }

  filtrarPorArea() {
    // Deshabilitado en modo solo lectura
  }

  seleccionarTodos() {
    // Deshabilitado en modo solo lectura
  }

  limpiarSeleccion() {
    // Deshabilitado en modo solo lectura
  }

  deseleccionarAreaActual() {
    // Deshabilitado en modo solo lectura
  }

  toggleUsuario(idUsuario: number) {
    // Deshabilitado en modo solo lectura
  }

  toggleTodos(event: any) {
    // Deshabilitado en modo solo lectura
  }

  todosSeleccionados(): boolean {
    // Deshabilitado en modo solo lectura
    return false;
  }

  obtenerNombreArea(usuario: any): string {
    // Deshabilitado en modo solo lectura
    return '';
  }

  obtenerIdArea(usuario: any): number | null {
    // Deshabilitado en modo solo lectura
    return null;
  }

  async asignarHorarioUsuarios() {
    // Deshabilitado en modo solo lectura
  }
  */

  async verUsuariosConHorario(horario: EntidadHorario) {
    try {
      this.loading = true;
      const response = await lastValueFrom(
        this._servicioHorario.obtenerUsuariosConHorario(horario.ID_HORARIO)
      );
      this.usuariosConHorario = response.data;
      this.horarioAsignando = horario;
      this.mostrarModalUsuarios = true;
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

  cerrarModalUsuarios() {
    this.mostrarModalUsuarios = false;
    this.horarioAsignando = null;
    this.usuariosConHorario = [];
  }

  validarHorario(horario: any): boolean {
    if (!horario.NOMBRE_HORARIO || horario.NOMBRE_HORARIO.trim() === '') {
      this.mensajes.mensajeAdvertencia('Debe ingresar un nombre para el horario');
      return false;
    }

    if (!horario.FECHA_INICIO) {
      this.mensajes.mensajeAdvertencia('Debe ingresar una fecha de inicio');
      return false;
    }

    if (!horario.TRAMOS || horario.TRAMOS.length === 0) {
      this.mensajes.mensajeAdvertencia('Debe configurar el horario');
      return false;
    }

    if (horario.TRAMOS.length > 2) {
      this.mensajes.mensajeAdvertencia('Solo se permiten máximo 2 tramos por horario');
      return false;
    }

    const esPartido = horario.TRAMOS.length === 2;
    const nombreTramo = esPartido ? ['primer tramo (mañana)', 'segundo tramo (tarde)'] : ['horario'];

    for (let i = 0; i < horario.TRAMOS.length; i++) {
      const tramo = horario.TRAMOS[i];
      if (!tramo.HORA_INICIO || !tramo.HORA_FIN) {
        this.mensajes.mensajeAdvertencia(`El ${nombreTramo[i]} debe tener hora de inicio y fin`);
        return false;
      }

      if (tramo.HORA_INICIO >= tramo.HORA_FIN) {
        this.mensajes.mensajeAdvertencia(`En el ${nombreTramo[i]}, la hora de inicio debe ser menor a la hora de fin`);
        return false;
      }
    }

    return true;
  }

  formatearFecha(fecha: string | null): string {
    if (!fecha) return 'Sin fecha fin';
    return new Date(fecha).toLocaleDateString('es-EC');
  }
}
