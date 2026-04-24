import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { NgSelectModule } from '@ng-select/ng-select';
import { RouterLink } from '@angular/router';
import { lastValueFrom } from 'rxjs';

import { Mensajes } from 'src/app/core/constants/mensajes';
import { environment } from 'src/app/core/constants/global';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-listado-liberaciones',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AngularSvgIconModule,
    NgSelectModule,
    RouterLink,
    BarraCargaComponent,
    TooltipComponent,
    ButtonComponent
  ],
  templateUrl: './listado-liberaciones.component.html',
  styles: ``
})
export class ListadoLiberacionesComponent implements OnInit {

  loading = false;

  // listado de usuarios
  data: any[] = [];
  dataOriginal: any[] = [];
  liberacionesPorUsuario: { [idUsuario: number]: any[] } = {};
  busqueda: EntidadBusqueda = new EntidadBusqueda();
  maximo = 0;
  currentPage = 1;
  totalPages = 0;

  // Usuarios activos para ng-select
  usuariosActivos: any[] = [];
  usuarioSeleccionado: number | null = null;

  // Filtros
  filtroEstado: string = 'por-expirar'; // 'todos', 'por-expirar'

  // rol por usuario (si viene desde obtenerUsuarios)
  rolesPorUsuario: { [idUsuario: number]: string } = {};

  // usuario expandido (flecha)
  expandedUsuarioId: number | null = null;

  // Getter para datos paginados
  get dataPaginados(): any[] {
    const inicio = (this.currentPage - 1) * this.busqueda.tamanioLote;
    const fin = inicio + this.busqueda.tamanioLote;
    return this.data.slice(inicio, fin);
  }

  constructor(
    private mensajes: Mensajes,
    private _servicioUsuario: UsuarioService,
    private _servicioExcel: ExcelService
  ) {}

  async ngOnInit() {
    this.busqueda.tamanioLote = 10;
    await this.cargarUsuariosActivos();
    await this.obtenerUsuariosBase();
  }

  async cargarUsuariosActivos() {
    try {
      const response = await lastValueFrom(this._servicioUsuario.obtenerUsuariosActivos());
      this.usuariosActivos = response.data || [];
    } catch (e: any) {
      console.log(e);
      this.mensajes.mensajeError('Error al cargar usuarios');
    }
  }

  filtrarPorEstado(estado: string) {
    this.filtroEstado = estado;
    this.aplicarFiltros();
  }

  onUsuarioChange() {
    this.aplicarFiltros();
  }

  aplicarFiltros() {
    let dataFiltrada = [...this.dataOriginal];

    // Filtro por usuario
    if (this.usuarioSeleccionado) {
      dataFiltrada = dataFiltrada.filter(u => u.ID_USUARIO === this.usuarioSeleccionado);
    }

    // Filtro por estado
    if (this.filtroEstado === 'por-expirar') {
      dataFiltrada = dataFiltrada.filter(u => {
        const liberaciones = this.liberacionesPorUsuario[u.ID_USUARIO] || [];
        return liberaciones.some(lib => lib.DIAS_RESTANTES <= 30 && lib.DIAS_RESTANTES >= 0);
      });
    } else if (this.filtroEstado === 'vencidas') {
      dataFiltrada = dataFiltrada.filter(u => {
        const liberaciones = this.liberacionesPorUsuario[u.ID_USUARIO] || [];
        return liberaciones.some(lib => lib.DIAS_RESTANTES < 0);
      });
    }

    this.data = dataFiltrada;
    this.maximo = this.data.length;
    this.totalPages = Math.ceil(this.maximo / this.busqueda.tamanioLote);
    if (this.currentPage > this.totalPages && this.totalPages > 0) {
      this.currentPage = this.totalPages;
    } else if (this.totalPages === 0) {
      this.currentPage = 1;
    }
  }

  // ========== LISTADO BÁSICO DE USUARIOS (igual que vacunas) ==========

  async obtenerUsuariosBase() {
    try {
      this.loading = true;
      this.data = [];
      this.liberacionesPorUsuario = {};

      // traes los usuarios como en vacunas
      const resp = await lastValueFrom(
        this._servicioUsuario.obtenerUsuarios(this.busqueda)
      );

      const usuarios = resp.data || [];
      const usuariosConLiberaciones: any[] = [];

      // por cada usuario traes su info completa y filtras los que sí tienen liberaciones
      for (const u of usuarios) {
        const respInfo = await lastValueFrom(
          this._servicioUsuario.obtenerTodaInformacionUsuario(u.ID_USUARIO)
        );

        const entidad = respInfo.data || {};
        const liberacionesCrudas = (entidad.LIBERACIONES_HSE || [])
          .filter((l: any) => l.ESTADO); // por si acaso

        if (liberacionesCrudas.length > 0) {
          // procesamos liberaciones (cálculo de días, estado, etc.)
          const liberacionesProcesadas = liberacionesCrudas.map((lib: any) => {
            const dias = this.diasHasta(lib.FECHA_EXPIRACION);
            return {
              ...lib,
              DIAS_RESTANTES: dias
            };
          });

          this.liberacionesPorUsuario[u.ID_USUARIO] = liberacionesProcesadas;
          usuariosConLiberaciones.push(u);
        }
      }

      this.dataOriginal = usuariosConLiberaciones;

      // Cargar roles desde el listado
      this.cargarRolesDesdeListado(usuariosConLiberaciones);

      // Aplicar filtros después de cargar
      this.aplicarFiltros();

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
  private diasHasta(fechaStr: string): number {
    if (!fechaStr) return 0;
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const f = new Date(fechaStr);
    f.setHours(0, 0, 0, 0);

    const diff = f.getTime() - hoy.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  // para la búsqueda
  ejecutarBusqueda() {
    this.currentPage = 1;
    this.busqueda.numeroPagina = 0;
    this.obtenerUsuariosBase();
  }

  // paginación - solo cambia de página, no vuelve a cargar datos
  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina = this.currentPage - 1;
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina = this.currentPage - 1;
    }
  }

  private cargarRolesDesdeListado(usuarios: any[]) {
    this.rolesPorUsuario = {};

    usuarios.forEach((u: any) => {
      const roles = u.USUARIO_ROL || u.Usuario_Rols || [];
      if (Array.isArray(roles)) {
        const rolSistema1 = roles.find((ur: any) =>
          ur.ROL && ur.ROL.ID_SISTEMA === 1
        );
        if (rolSistema1) {
          this.rolesPorUsuario[u.ID_USUARIO] = rolSistema1.ROL.DESCRIPCION;
        }
      }
    });
  }

  // ========== FLECHA / DETALLE LIBERACIONES ==========

  async toggleDetalle(usuario: any) {
    if (this.expandedUsuarioId === usuario.ID_USUARIO) {
      this.expandedUsuarioId = null;
      return;
    }

    this.expandedUsuarioId = usuario.ID_USUARIO;

    // si ya cargamos las liberaciones de este usuario, no volvemos a llamar
    if (this.liberacionesPorUsuario[usuario.ID_USUARIO]) {
      return;
    }

    await this.cargarLiberacionesUsuario(usuario.ID_USUARIO);
  }

  isExpanded(usuario: any): boolean {
    return this.expandedUsuarioId === usuario.ID_USUARIO;
  }

  // ========== CARGAR HSE DEL USUARIO Y CALCULAR LIBERACIONES ==========

  async cargarLiberacionesUsuario(idUsuario: number) {
    try {
      this.loading = true;

      const resp: any = await lastValueFrom(
        this._servicioUsuario.obtenerTodaInformacionUsuario(idUsuario)
      );
      const entidadUsuario = resp.data || {};

      const liberaciones = entidadUsuario.LIBERACIONES_HSE || [];

      this.liberacionesPorUsuario[idUsuario] = liberaciones.map((lib: any) => ({
        ...lib,
        DIAS_RESTANTES: this.calcularDiasHasta(lib.FECHA_EXPIRACION)
      }));

      // si no se pudo obtener rol en el listado, intentamos llenarlo desde aquí
      if (!this.rolesPorUsuario[idUsuario]) {
        const roles = entidadUsuario.USUARIO_ROL || entidadUsuario.Usuario_Rols || [];
        if (Array.isArray(roles)) {
          const rolSistema1 = roles.find((ur: any) =>
            ur.ROL && ur.ROL.ID_SISTEMA === 1
          );
          if (rolSistema1) {
            this.rolesPorUsuario[idUsuario] = rolSistema1.ROL.DESCRIPCION;
          }
        }
      }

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

  // ========== UTILIDADES FECHAS / ESTADOS (tal como pusiste) ==========

  calcularDiasHasta(fecha: string): number {
    if (!fecha) return null as any;
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const f = new Date(fecha);
    f.setHours(0, 0, 0, 0);

    const diff = f.getTime() - hoy.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  // colores de texto según días
  getDiasColorClass(dias: number): string {
    if (dias === null || dias === undefined) return 'text-gray-700';
    if (dias < 0)  return 'text-error';      // vencida
    if (dias <= 15) return 'text-warning';   // urgente
    if (dias <= 60) return 'text-info';      // próxima
    return 'text-success';                   // programada / lejos
  }

  // texto del estado según días
  getEstadoTexto(dias: number): string {
    if (dias === null || dias === undefined) return '-';
    if (dias < 0)  return 'Vencida';
    if (dias <= 15) return 'Urgente';
    if (dias <= 60) return 'Próxima';
    return 'Programada';
  }

  // badge (clases) según días
  getEstadoBadgeClass(dias: number): string {
    if (dias === null || dias === undefined) return 'badge-secondary';
    if (dias < 0)  return 'badge-error';
    if (dias <= 15) return 'badge-warning';
    if (dias <= 60) return 'badge-info';
    return 'badge-success';
  }

  // fila con fondo según días (opcional)
  getRowClass(dias: number): string {
    if (dias === null || dias === undefined) return '';
    if (dias < 0)  return 'bg-red-50 dark:bg-red-900/10';
    if (dias <= 15) return 'bg-orange-50 dark:bg-orange-900/10';
    return '';
  }

  formatearDias(dias: number): string {
    if (dias === null || dias === undefined) return '-';
    if (dias < 0) {
      const n = Math.abs(dias);
      return n === 1 ? '1 día vencida' : `${n} días vencida`;
    }
    if (dias === 0) return 'Hoy';
    if (dias === 1) return '1 día';
    return `${dias} días`;
  }
  formatearFecha(fecha: string): string {
    if (!fecha) return '';
    const d = new Date(fecha);
    const dia   = String(d.getDate()).padStart(2, '0');
    const mes   = String(d.getMonth() + 1).padStart(2, '0');
    const anio  = d.getFullYear();
    return `${dia}/${mes}/${anio}`;
  }

  // Metodo para exportar liberaciones a Excel con formato profesional
  async exportarExcel() {
    try {
      this.loading = true;

      const datosExcel: any[] = [];
      let contador = 1;

      // Recorrer usuarios y sus liberaciones
      for (const usuario of this.data) {
        const liberaciones = this.liberacionesPorUsuario[usuario.ID_USUARIO] || [];

        for (const lib of liberaciones) {
          datosExcel.push({
            'Nro': contador++,
            'Cedula': usuario.IDENTIFICACION || '-',
            'Nombre Completo': `${usuario.APELLIDOS || ''} ${usuario.NOMBRES || ''}`.trim(),
            'Cargo': this.rolesPorUsuario[usuario.ID_USUARIO] || '-',
            'Tipo Liberacion': lib.TIPO_LIBERACION || '-',
            'Descripcion': lib.DESCRIPCION || '-',
            'Fecha Emision': this.formatearFecha(lib.FECHA_EMISION),
            'Fecha Expiracion': this.formatearFecha(lib.FECHA_EXPIRACION),
            'Dias Restantes': lib.DIAS_RESTANTES ?? '-',
            'Estado': this.getEstadoTexto(lib.DIAS_RESTANTES)
          });
        }
      }

      if (datosExcel.length === 0) {
        this.mensajes.mensajeError('No hay datos para exportar');
        this.loading = false;
        return;
      }

      await this._servicioExcel.exportAsExcelFileWithStyle(
        datosExcel,
        `Reporte_Liberaciones_HSE_${new Date().toISOString().split('T')[0]}`,
        'Liberaciones HSE'
      );

      this.mensajes.mensajeCorrecto('Excel exportado exitosamente');
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      this.mensajes.mensajeError('Error al exportar Excel');
    }
  }
}
