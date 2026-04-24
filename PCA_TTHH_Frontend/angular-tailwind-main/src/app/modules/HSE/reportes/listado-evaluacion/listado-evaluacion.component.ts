import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { NgSelectModule } from '@ng-select/ng-select';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { EvaluacionService } from 'src/app/core/services/evaluacion/evaluacion.service';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-listado-evaluacion',
  standalone: true,
  imports: [FormsModule, AngularSvgIconModule, CommonModule, NgSelectModule, BarraCargaComponent, RouterLink, TooltipComponent, ButtonComponent],
  templateUrl: './listado-evaluacion.component.html',
})
export class ListadoEvaluacionComponent {

  public loading: boolean = false;
  public busqueda: EntidadBusqueda = new EntidadBusqueda();
  public maximo = 0;
  public currentPage: number = 1;
  public totalPages: number = 0;
  public data: any = [];
  public dataOriginal: any = [];

  // Usuarios activos para ng-select
  usuariosActivos: any[] = [];
  usuarioSeleccionado: number | null = null;

  // Filtros: 'todos', 'proximas', 'trimestral', 'anual', 'vencidas'
  filtroEstado: string = 'proximas';

  // Getter para datos paginados
  get dataPaginados(): any[] {
    const inicio = (this.currentPage - 1) * this.busqueda.tamanioLote;
    const fin = inicio + this.busqueda.tamanioLote;
    return this.data.slice(inicio, fin);
  }

  constructor(
    private mensajes: Mensajes,
    private _servicioEvaluacion: EvaluacionService,
    private _servicioExcel: ExcelService,
    private _servicioUsuario: UsuarioService
  ) { }

  async ngOnInit() {
    this.busqueda.tamanioLote = 10;
    await this.cargarUsuariosActivos();
    await this.obtenerProximasEvaluaciones();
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

    // Filtro por tipo de evaluación
    if (this.filtroEstado === 'proximas') {
      // Mostrar solo las que están próximas (0-30 días)
      dataFiltrada = dataFiltrada.filter(u => u.DIAS_HASTA_EVALUACION >= 0 && u.DIAS_HASTA_EVALUACION <= 30);
    } else if (this.filtroEstado === 'trimestral') {
      // Mostrar todas las trimestrales (próximas o vencidas)
      dataFiltrada = dataFiltrada.filter(u => u.TIPO_EVALUACION === 'TRIMESTRAL');
    } else if (this.filtroEstado === 'anual') {
      // Mostrar todas las anuales (próximas o vencidas)
      dataFiltrada = dataFiltrada.filter(u => u.TIPO_EVALUACION === 'ANUAL');
    } else if (this.filtroEstado === 'vencidas') {
      // Mostrar solo las vencidas (días < 0)
      dataFiltrada = dataFiltrada.filter(u => u.DIAS_HASTA_EVALUACION < 0);
    }
    // 'todos' no filtra nada

    this.data = dataFiltrada;
    this.maximo = this.data.length;
    this.totalPages = Math.ceil(this.maximo / this.busqueda.tamanioLote);
    if (this.currentPage > this.totalPages && this.totalPages > 0) {
      this.currentPage = this.totalPages;
    } else if (this.totalPages === 0) {
      this.currentPage = 1;
    }
  }


  async obtenerProximasEvaluaciones() {
    try {
      this.loading = true;
      this.data = [];

      // Crear búsqueda sin paginación para traer todos
      const busquedaTodos: EntidadBusqueda = {
        numeroPagina: 0,
        tamanioLote: 10000,
        palabra: ''
      };

      let response = await lastValueFrom(this._servicioEvaluacion.obtenerProximasEvaluaciones(busquedaTodos));
      this.dataOriginal = response.data || [];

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

  ejecutarBusqueda() {
    this.currentPage = 1;
    this.busqueda.numeroPagina = 0;
    this.obtenerProximasEvaluaciones();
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

  async exportarExcel() {
    try {
      this.loading = true;
      
      const datosExcel = this.data.map((item: any, index: number) => ({
        'Nro': index + 1,
        'Identificacion': item.IDENTIFICACION,
        'Nombres Completos': `${item.APELLIDOS} ${item.NOMBRES}`,
        'Tipo Evaluacion': item.TIPO_EVALUACION || '-',
        'Fecha Ingreso': this.formatearFecha(item.FECHA_INGRESO),
        'Proxima Evaluacion': this.formatearFecha(item.FECHA_PROXIMA_EVALUACION),
        'Dias Restantes': this.formatearDias(item.DIAS_HASTA_EVALUACION),
        'Estado': this.getEstadoTexto(item.DIAS_HASTA_EVALUACION)
      }));

      await this._servicioExcel.exportAsExcelFileWithStyle(
        datosExcel,
        `Proximas_Evaluaciones_${new Date().toISOString().split('T')[0]}`,
        'Evaluaciones'
      );

      this.mensajes.mensajeCorrecto('Excel exportado exitosamente');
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

  // Métodos de formateo
  formatearFecha(fecha: string): string {
    if (!fecha) return '-';
    const [anio, mes, dia] = fecha.split('-');
    return `${dia}/${mes}/${anio}`; 
  }

  formatearDias(dias: number): string {
    if (!dias && dias !== 0) return '-';
    if (dias < 0) {
      return `${Math.abs(dias)} días atrás`;
    } else if (dias === 0) {
      return 'Hoy';
    } else if (dias === 1) {
      return '1 día';
    } else {
      return `${dias} días`;
    }
  }

  getDiasColorClass(dias: number): string {
    if (!dias && dias !== 0) return 'text-gray-700';
    if (dias < 0) return 'text-error';        
    if (dias <= 15) return 'text-warning';     
    if (dias <= 60) return 'text-info';       
    return 'text-success';                     
  }

  getEstadoTexto(dias: number): string {
    if (!dias && dias !== 0) return '-';
    if (dias < 0) return 'Vencida';
    if (dias <= 15) return 'Urgente';
    if (dias <= 60) return 'Próxima';
    return 'Programada';
  }

  getEstadoBadgeClass(dias: number): string {
    if (!dias && dias !== 0) return 'badge-secondary';
    if (dias < 0) return 'badge-error';
    if (dias <= 15) return 'badge-warning';
    if (dias <= 60) return 'badge-info';
    return 'badge-success';
  }

  getRowClass(dias: number): string {
    if (!dias && dias !== 0) return '';
    if (dias < 0) return 'bg-red-50 dark:bg-red-900/10';
    if (dias <= 15) return 'bg-orange-50 dark:bg-orange-900/10';
    return '';
  }
}