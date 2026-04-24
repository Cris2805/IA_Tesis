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

  abrirModalCrear() {
    this.horarioActual = new EntidadRegistroHorario();
    this.tipoHorarioCrear = 'continuo';
    this.horarioActual.TRAMOS = [new EntidadTramoHorario()];
    this.mostrarModalCrear = true;
  }

  cambiarTipoHorarioCrear(tipo: 'continuo' | 'partido') {
    this.tipoHorarioCrear = tipo;
    if (tipo === 'continuo') {
      this.horarioActual.TRAMOS = [new EntidadTramoHorario()];
    } else {
      this.horarioActual.TRAMOS = [new EntidadTramoHorario(), new EntidadTramoHorario()];
    }
  }

  cerrarModalCrear() {
    this.mostrarModalCrear = false;
    this.horarioActual = new EntidadRegistroHorario();
  }

  abrirModalEditar(horario: EntidadHorario) {
    this.horarioEditando = { ...horario };
    if (!this.horarioEditando.TRAMOS || this.horarioEditando.TRAMOS.length === 0) {
      this.horarioEditando.TRAMOS = [new EntidadTramoHorario()];
    }
    this.tipoHorarioEditar = this.horarioEditando.TRAMOS.length === 1 ? 'continuo' : 'partido';
    this.mostrarModalEditar = true;
  }

  cambiarTipoHorarioEditar(tipo: 'continuo' | 'partido') {
    if (!this.horarioEditando) return;
    this.tipoHorarioEditar = tipo;
    if (tipo === 'continuo') {
      this.horarioEditando.TRAMOS = [this.horarioEditando.TRAMOS[0] || new EntidadTramoHorario()];
    } else {
      if (this.horarioEditando.TRAMOS.length === 1) {
        this.horarioEditando.TRAMOS.push(new EntidadTramoHorario());
      }
    }
  }

  cerrarModalEditar() {
    this.mostrarModalEditar = false;
    this.horarioEditando = null;
  }


  async registrarHorario() {
    try {
      if (!this.validarHorario(this.horarioActual)) {
        return;
      }

      this.loading = true;
      const response = await lastValueFrom(
        this._servicioHorario.registrarHorario(this.horarioActual)
      );

      this.mensajes.mensajeCorrecto('Horario registrado exitosamente');
      this.cerrarModalCrear();
      await this.obtenerHorarios();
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

  async actualizarHorario() {
    try {
      if (!this.horarioEditando || !this.validarHorario(this.horarioEditando)) {
        return;
      }

      this.loading = true;
      const response = await lastValueFrom(
        this._servicioHorario.actualizarHorario(this.horarioEditando.ID_HORARIO, this.horarioEditando)
      );

      this.mensajes.mensajeCorrecto('Horario actualizado exitosamente');
      this.cerrarModalEditar();
      await this.obtenerHorarios();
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

  async eliminarHorario(horario: EntidadHorario) {
    const confirmar = await this.mensajes.mensajeConfirmacion(
      '¿Está seguro de eliminar este horario?',
      'Esta acción no se puede deshacer'
    );

    if (!confirmar) return;

    try {
      this.loading = true;
      await lastValueFrom(this._servicioHorario.eliminarHorario(horario.ID_HORARIO));
      this.mensajes.mensajeCorrecto('Horario eliminado exitosamente');
      await this.obtenerHorarios();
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

  async abrirModalAsignar(horario: EntidadHorario) {
    this.horarioAsignando = horario;
    this.usuariosSeleccionados = [];
    this.areaSeleccionada = '';
    this.busquedaUsuario = '';
    await this.cargarUsuariosDisponibles();
    await this.cargarAreas();
    this.filtrarUsuarios();
    this.mostrarModalAsignar = true;
  }

  cerrarModalAsignar() {
    this.mostrarModalAsignar = false;
    this.horarioAsignando = null;
    this.usuariosDisponibles = [];
    this.usuariosFiltrados = [];
    this.usuariosSeleccionados = [];
    this.areaSeleccionada = '';
    this.busquedaUsuario = '';
  }

  async cargarUsuariosDisponibles() {
    try {
      const response = await lastValueFrom(
        this._servicioHorario.obtenerUsuariosConAreas()
      );
      this.usuariosDisponibles = response.data;
    } catch (e: any) {
      console.log(e);
      this.mensajes.mensajeError('Error al cargar usuarios');
    }
  }

  async cargarAreas() {
    try {
      const response = await lastValueFrom(
        this._servicioUsuario.obtenerAreas()
      );
      this.areasDisponibles = response.data || [];
    } catch (e: any) {
      console.log(e);
      this.mensajes.mensajeError('Error al cargar áreas');
    }
  }

  filtrarUsuarios() {
    let usuarios = [...this.usuariosDisponibles];

    // Filtrar por área
    if (this.areaSeleccionada) {
      usuarios = usuarios.filter((u: any) => {
        return u.ID_AREA && u.ID_AREA === parseInt(this.areaSeleccionada);
      });
    }

    // Filtrar por búsqueda
    if (this.busquedaUsuario) {
      const busqueda = this.busquedaUsuario.toLowerCase();
      usuarios = usuarios.filter((u: any) => {
        const nombreCompleto = `${u.NOMBRES} ${u.APELLIDOS}`.toLowerCase();
        const cedula = u.IDENTIFICACION?.toLowerCase() || '';
        return nombreCompleto.includes(busqueda) || cedula.includes(busqueda);
      });
    }

    this.usuariosFiltrados = usuarios;
  }

  filtrarPorArea() {
    this.filtrarUsuarios();
  }

  seleccionarTodos() {
    // Agregar usuarios filtrados actuales en lugar de reemplazar
    const nuevosFiltrados = this.usuariosFiltrados.map(u => u.ID_USUARIO);
    nuevosFiltrados.forEach(id => {
      if (!this.usuariosSeleccionados.includes(id)) {
        this.usuariosSeleccionados.push(id);
      }
    });
  }

  limpiarSeleccion() {
    this.usuariosSeleccionados = [];
  }

  deseleccionarAreaActual() {
    // Deseleccionar solo los usuarios del filtro actual
    const idsFiltrados = this.usuariosFiltrados.map(u => u.ID_USUARIO);
    this.usuariosSeleccionados = this.usuariosSeleccionados.filter(id => !idsFiltrados.includes(id));
  }

  toggleUsuario(idUsuario: number) {
    const index = this.usuariosSeleccionados.indexOf(idUsuario);
    if (index > -1) {
      this.usuariosSeleccionados.splice(index, 1);
    } else {
      this.usuariosSeleccionados.push(idUsuario);
    }
  }

  toggleTodos(event: any) {
    if (event.target.checked) {
      // Agregar usuarios filtrados actuales en lugar de reemplazar
      const nuevosFiltrados = this.usuariosFiltrados.map(u => u.ID_USUARIO);
      nuevosFiltrados.forEach(id => {
        if (!this.usuariosSeleccionados.includes(id)) {
          this.usuariosSeleccionados.push(id);
        }
      });
    } else {
      // Deseleccionar solo los usuarios del filtro actual
      const idsFiltrados = this.usuariosFiltrados.map(u => u.ID_USUARIO);
      this.usuariosSeleccionados = this.usuariosSeleccionados.filter(id => !idsFiltrados.includes(id));
    }
  }

  todosSeleccionados(): boolean {
    if (this.usuariosFiltrados.length === 0) {
      return false;
    }
    const idsFiltrados = this.usuariosFiltrados.map(u => u.ID_USUARIO);
    return idsFiltrados.every(id => this.usuariosSeleccionados.includes(id));
  }

  obtenerNombreArea(usuario: any): string {
    return usuario.NOMBRE_AREA || 'Sin área';
  }

  obtenerIdArea(usuario: any): number | null {
    return usuario.ID_AREA || null;
  }

  async asignarHorarioUsuarios() {
    try {
      if (this.usuariosSeleccionados.length === 0) {
        this.mensajes.mensajeAdvertencia('Debe seleccionar al menos un usuario');
        return;
      }

      if (!this.horarioAsignando) return;

      this.loading = true;
      const asignacion: EntidadAsignacionHorario = {
        ID_HORARIO: this.horarioAsignando.ID_HORARIO,
        IDS_USUARIOS: this.usuariosSeleccionados
      };

      await lastValueFrom(this._servicioHorario.asignarHorarioUsuarios(asignacion));
      this.mensajes.mensajeCorrecto('Horario asignado exitosamente');
      this.cerrarModalAsignar();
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
