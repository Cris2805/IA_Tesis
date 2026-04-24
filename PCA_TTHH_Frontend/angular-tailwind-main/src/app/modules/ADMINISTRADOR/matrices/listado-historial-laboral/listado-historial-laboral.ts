import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { MatricesService } from 'src/app/core/services/matrices/matrices.service';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-listado-historial-laboral',
  standalone: true,
  imports: [FormsModule, CommonModule, ButtonComponent, NgSelectModule],
  templateUrl: './listado-historial-laboral.html',
  styles: ``
})
export class ListadoHistorialLaboralComponent implements OnInit {

  // Propiedades principales
  public loading: boolean = false;
  public busqueda: EntidadBusqueda = new EntidadBusqueda();
  public maximo = 0;
  public currentPage: number = 1;
  public totalPages: number = 0;
  public dataHistorial: any[] = [];

  // Filtros
  public filtros = {
    palabra: null as string | null,
    estado: null as number | null
  };

  // Estadísticas
  public totalEmpleados = 0;
  public totalActivos = 0;
  public totalPasivos = 0;
  public totalCumplenAnio = 0;

  // Usuarios para ng-select
  public usuariosActivos: any[] = [];

  // Filas expandidas
  public expandedRows: Set<number> = new Set();

  constructor(
    private mensajes: Mensajes,
    private _servicioMatrices: MatricesService,
    private _servicioExcel: ExcelService,
    private _servicioUsuario: UsuarioService
  ) { }

  async ngOnInit() {
    this.busqueda.tamanioLote = 10;
    await this.cargarUsuariosActivos();
    await this.obtenerHistorialLaboral();
  }

  async cargarUsuariosActivos() {
    try {
      const response = await lastValueFrom(this._servicioUsuario.obtenerUsuariosActivos());
      this.usuariosActivos = response.data || [];
    } catch (e) {
      console.error('Error cargando usuarios activos', e);
    }
  }

  toggleRow(index: number) {
    if (this.expandedRows.has(index)) {
      this.expandedRows.delete(index);
    } else {
      this.expandedRows.add(index);
    }
  }

  async obtenerHistorialLaboral() {
    try {
      this.loading = true;
      this.dataHistorial = [];

      // Parámetros de búsqueda para la tabla (paginados)
      const parametrosBusqueda = {
        ...this.busqueda,
        palabra: this.filtros.palabra || '',
        estado: this.filtros.estado
      };

      // 1) Datos paginados para la tabla
      const response = await lastValueFrom(
        this._servicioMatrices.obtenerReporteHistorialLaboral(parametrosBusqueda)
      );
      this.dataHistorial = response.data || [];

      // 2) Total de registros (para paginación)
      const response2 = await lastValueFrom(
        this._servicioMatrices.contarReporteHistorialLaboral(parametrosBusqueda)
      );
      this.maximo = response2.data || 0;
      this.totalPages = Math.ceil(this.maximo / this.busqueda.tamanioLote);

      // 3) Datos completos para resumen
      if (this.maximo > 0) {
        const busquedaResumen: EntidadBusqueda = {
          ...this.busqueda,
          numeroPagina: 0,
          tamanioLote: this.maximo
        };

        const parametrosResumen = {
          ...busquedaResumen,
          palabra: this.filtros.palabra || '',
          estado: this.filtros.estado
        };

        const respResumen = await lastValueFrom(
          this._servicioMatrices.obtenerReporteHistorialLaboral(parametrosResumen)
        );
        const dataResumen = respResumen.data || [];

        this.calcularResumen(dataResumen);
      } else {
        this.calcularResumen([]);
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

  calcularResumen(data: any[]) {
    this.totalEmpleados = data.length;
    this.totalActivos = data.filter((e: any) => e.ESTADO_USUARIO === 'ACTIVO').length;
    this.totalPasivos = data.filter((e: any) => e.ESTADO_USUARIO === 'PASIVO').length;
    this.totalCumplenAnio = data.filter((e: any) => e.CUMPLE_ANIO === 'si cumple').length;
  }

  ejecutarBusqueda() {
    this.currentPage = 1;
    this.busqueda.numeroPagina = 0;
    this.obtenerHistorialLaboral();
  }

  filtrarEstado(estado: number | null) {
    this.filtros.estado = estado;
    this.ejecutarBusqueda();
  }

  limpiarFiltros() {
    this.filtros.palabra = null;
    this.filtros.estado = null;
    this.busqueda.palabra = '';
    this.expandedRows.clear();
    this.ejecutarBusqueda();
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina = this.currentPage - 1;
      this.expandedRows.clear();
      this.obtenerHistorialLaboral();
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina = this.currentPage - 1;
      this.expandedRows.clear();
      this.obtenerHistorialLaboral();
    }
  }

  async exportarExcel() {
    try {
      this.loading = true;
      
      // Traer todos los datos sin paginación
      const tamanioLoteExcel = this.maximo > 0 ? this.maximo : this.busqueda.tamanioLote;

      const busquedaExcel: EntidadBusqueda = {
        numeroPagina: 0,
        tamanioLote: tamanioLoteExcel,
        palabra: this.filtros.palabra || ''
      };

      const parametrosBusqueda = {
        ...busquedaExcel,
        palabra: this.filtros.palabra || '',
        estado: this.filtros.estado
      };

      const response = await lastValueFrom(
        this._servicioMatrices.obtenerReporteHistorialLaboral(parametrosBusqueda)
      );
      const todosLosRegistros = response.data || [];

      // Preparar datos para Excel con estructura expandida
      const datosExcel = todosLosRegistros.map((item: any, index: number) => {
        const registro: any = {
          'Nro': index + 1,
          'Identificación': item.IDENTIFICACION,
          'Estado': item.ESTADO_USUARIO,
          'Nombres y Apellidos': item.NOMBRES_APELLIDOS,
          'Área': item.AREA,
          'Fecha Primer Ingreso': item.FECHA_PRIMER_INGRESO,
          'Total Días': item.TOTAL_DIAS,
          'Cumple Año': item.CUMPLE_ANIO
        };

        // Agregar hasta 8 períodos dinámicamente
        for (let i = 1; i <= 8; i++) {
          if (item[`FECHA_INGRESO_${i}`]) {
            registro[`Fecha Ingreso ${i}`] = item[`FECHA_INGRESO_${i}`];
            registro[`Fecha Salida ${i}`] = item[`FECHA_SALIDA_${i}`] || '';
            registro[`Días Laborados ${i}`] = item[`DIAS_LABORADOS_${i}`] || 0;
          }
        }

        return registro;
      });

      await this._servicioExcel.exportAsExcelFileWithStyle(
        datosExcel,
        `Reporte_Historial_Laboral_${new Date().toISOString().split('T')[0]}`,
        'Historial Laboral'
      );

      this.loading = false;
      this.mensajes.mensajeCorrecto('Excel exportado exitosamente');
      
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

  // Método auxiliar para mostrar periodos en tarjeta de empleado
  obtenerPeriodosEmpleado(empleado: any): any[] {
    const periodos = [];
    for (let i = 1; i <= 8; i++) {
      if (empleado[`FECHA_INGRESO_${i}`]) {
        periodos.push({
          numero: i,
          fechaIngreso: empleado[`FECHA_INGRESO_${i}`],
          fechaSalida: empleado[`FECHA_SALIDA_${i}`] || 'Actual',
          diasLaborados: empleado[`DIAS_LABORADOS_${i}`] || 0
        });
      }
    }
    return periodos;
  }
}