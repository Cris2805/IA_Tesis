import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { environment } from 'src/app/core/constants/global';
import { AlimentacionService } from 'src/app/core/services/alimentacion/alimentacion.service';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-reporte-alimentacion',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AngularSvgIconModule,
    BarraCargaComponent,
    ButtonComponent
  ],
  templateUrl: './reporte-alimentacion.component.html'
})
export class ReporteAlimentacionComponent implements OnInit {

  loading = false;
  Math = Math;

  // Estadísticas para las tarjetas
  estadisticas = {
    total: 0,
    desayunos: 0,
    almuerzos: 0,
    meriendas: 0
  };

  // Filtros
  fechaInicio: string = '';
  fechaFin: string = '';
  tipoComidaFiltro: string = 'TODOS';
  localSeleccionado: number = 0;
  public identity = this._servicioUsuario.getIdentity();
  areasDisponibles: any[] = [];
  areaSeleccionada: number = 0;
  // Datos del reporte
  registros: any[] = [];
  registrosFiltrados: any[] = [];
  localesDisponibles: any[] = [];

  // Paginación
  currentPage = 1;
  pageSize = 10;
  totalPages = 0;

  get registrosPaginados(): any[] {
    const inicio = (this.currentPage - 1) * this.pageSize;
    const fin = inicio + this.pageSize;
    return this.registrosFiltrados.slice(inicio, fin);
  }

  constructor(
    private mensajes: Mensajes,
    private _servicioAlimentacion: AlimentacionService,
    private _servicioExcel: ExcelService,
    private _servicioUsuario: UsuarioService
  ) {}

  async ngOnInit() {
    // Establecer fecha de hoy por defecto
    const hoy = new Date();
    this.fechaInicio = this.formatearFechaInput(hoy);
    this.fechaFin = this.formatearFechaInput(hoy);
    this.areaSeleccionada = this.identity?.AREA?.ID_AREA || 0;
    await this.cargarLocales();
    await this.cargarAreas();
    await this.aplicarFiltros();
  }
async cargarAreas() {
  try {
    const response = await lastValueFrom(
      this._servicioAlimentacion.listarAreas()
    );

    this.areasDisponibles = response.data || [];

    // 👇 ASIGNAR AQUÍ, cuando ya existen opciones
    this.areaSeleccionada = this.identity?.AREA?.ID_AREA || 0;

  } catch (e) {
    console.log('Error al cargar áreas', e);
  }
}

  async cargarLocales() {
    try {
      const response = await lastValueFrom(this._servicioAlimentacion.listarLocales());
      this.localesDisponibles = response.data || [];
    } catch (e: any) {
      console.log('Error al cargar locales:', e);
    }
  }

  async aplicarFiltros() {
    try {
      this.loading = true;

      const response = await lastValueFrom(
          this._servicioAlimentacion.obtenerReporteAlimentacion(
          this.fechaInicio || undefined,
          this.fechaFin || undefined,
          this.tipoComidaFiltro,
          Number(this.localSeleccionado) || undefined,
          this.areaSeleccionada || undefined
        )

      );

      this.registros = response.data || [];
      this.registrosFiltrados = [...this.registros];

      // Actualizar estadísticas basadas en los registros filtrados
      this.actualizarEstadisticas();

      this.totalPages = Math.ceil(this.registrosFiltrados.length / this.pageSize);
      if (this.currentPage > this.totalPages && this.totalPages > 0) {
        this.currentPage = 1;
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

  actualizarEstadisticas() {
    this.estadisticas.total = this.registrosFiltrados.length;
    this.estadisticas.desayunos = this.registrosFiltrados.filter(r => r.TIPO_COMIDA === 'DESAYUNO').length;
    this.estadisticas.almuerzos = this.registrosFiltrados.filter(r => r.TIPO_COMIDA === 'ALMUERZO').length;
    this.estadisticas.meriendas = this.registrosFiltrados.filter(r => r.TIPO_COMIDA === 'MERIENDA').length;
  }

  limpiarFiltros() {
    const hoy = new Date();
    this.fechaInicio = this.formatearFechaInput(hoy);
    this.fechaFin = this.formatearFechaInput(hoy);
    this.tipoComidaFiltro = 'TODOS';
    this.localSeleccionado = 0;
    this.aplicarFiltros();
  }

  cambiarTipoComida(tipo: string) {
    this.tipoComidaFiltro = tipo;
    this.currentPage = 1;
    this.aplicarFiltros();
  }

  async exportarExcel() {
    try {
      this.loading = true;

      const datosExcel = this.registrosFiltrados.map((item: any, index: number) => ({
        'Nro': index + 1,
        'Fecha': this.formatearFecha(item.FECHA),
        'Hora': this.formatearHora(item.HORA),
        'Identificación': item.USUARIO?.IDENTIFICACION || '-',
        'Nombre Completo': `${item.USUARIO?.APELLIDOS || ''} ${item.USUARIO?.NOMBRES || ''}`,
        'Tipo de Comida': this.getNombreTipoComida(item.TIPO_COMIDA),
        'Local': item.LOCAL?.NOMBRE || '-',
        'Observación': item.OBSERVACION || '-'
      }));

      await this._servicioExcel.exportAsExcelFile(
        datosExcel,
        `Reporte_Alimentacion_${new Date().toISOString().split('T')[0]}`
      );

      this.mensajes.mensajeCorrecto('Excel exportado exitosamente');
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      this.mensajes.mensajeError('Error al exportar Excel');
    }
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  formatearFechaInput(fecha: Date): string {
    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, '0');
    const day = String(fecha.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  formatearFecha(fecha: string): string {
    if (!fecha) return '-';
    const [anio, mes, dia] = fecha.split('-');
    return `${dia}/${mes}/${anio}`;
  }

  formatearHora(hora: string): string {
    if (!hora) return '-';
    return hora.substring(0, 5); // HH:mm
  }

  getNombreTipoComida(tipo: string): string {
    const nombres: any = {
      'TODOS': 'Todos',
      'DESAYUNO': 'Desayuno',
      'ALMUERZO': 'Almuerzo',
      'MERIENDA': 'Merienda'
    };
    return nombres[tipo] || tipo;
  }

  getIconoComida(tipo: string): string {
    const iconos: any = {
      'DESAYUNO': 'icon-[tabler--coffee]',
      'ALMUERZO': 'icon-[tabler--tools-kitchen-2]',
      'MERIENDA': 'icon-[tabler--cup]'
    };
    return iconos[tipo] || 'icon-[tabler--bowl]';
  }

  getBadgeClass(tipo: string): string {
    const clases: any = {
      'DESAYUNO': 'badge-warning',
      'ALMUERZO': 'badge-success',
      'MERIENDA': 'badge-info'
    };
    return clases[tipo] || 'badge-secondary';
  }
}
