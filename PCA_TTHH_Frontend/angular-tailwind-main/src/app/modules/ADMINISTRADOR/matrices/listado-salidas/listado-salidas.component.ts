import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { MatricesService } from 'src/app/core/services/matrices/matrices.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-listado-salidas',
  standalone: true,
  imports: [FormsModule, CommonModule, ButtonComponent, NgSelectModule],
  templateUrl: './listado-salidas.component.html',
  styles: ``
})
export class ListadoSalidasComponent implements OnInit {

  public loading: boolean = false;
  public dataSalidas: any[] = [];

  // Paginación
  public currentPage: number = 1;
  public itemsPerPage: number = 10;
  public totalPages: number = 0;
  public totalRegistrosBackend: number = 0;

  // Filtros
  public filtros = {
    palabra: null as string | null,
    estado: null as string | null,
    procedencia: null as string | null,
    novedad: null as string | null,
    anio: new Date().getFullYear(),
    mes: null as number | null
  };

  // Estadísticas
  public totalRegistros = 0;
  public totalOk = 0;
  public totalPendiente = 0;

  // Opciones para filtros
  public estadosOpciones = [
    { value: 'OK', label: 'OK' },
    { value: 'PENDIENTE', label: 'PENDIENTE' }
  ];

  public mesesOpciones = [
    { value: 1, label: 'Enero' },
    { value: 2, label: 'Febrero' },
    { value: 3, label: 'Marzo' },
    { value: 4, label: 'Abril' },
    { value: 5, label: 'Mayo' },
    { value: 6, label: 'Junio' },
    { value: 7, label: 'Julio' },
    { value: 8, label: 'Agosto' },
    { value: 9, label: 'Septiembre' },
    { value: 10, label: 'Octubre' },
    { value: 11, label: 'Noviembre' },
    { value: 12, label: 'Diciembre' }
  ];

  public novedadesOpciones = [
    { value: 'RENUNCIA VOLUNTARIA', label: 'Renuncia Voluntaria' },
    { value: 'MUTUO ACUERDO', label: 'Mutuo Acuerdo' },
    { value: 'DESAHUCIO', label: 'Desahucio' },
    { value: 'TERMINACION CONTRATO', label: 'Terminación Contrato' },
    { value: 'DESPIDO', label: 'Despido' }
  ];

  public aniosOpciones: number[] = [];
  public procedenciasUnicas: string[] = [];
  public usuariosActivos: any[] = [];

  constructor(
    private mensajes: Mensajes,
    private _servicioExcel: ExcelService,
    private _servicioMatrices: MatricesService,
    private _servicioUsuario: UsuarioService
  ) { }

  async ngOnInit() {
    this.generarAnios();
    await this.cargarUsuariosActivos();
    await this.obtenerDatos();
    await this.cargarProcedencias();
  }

  async cargarUsuariosActivos() {
    try {
      const response = await lastValueFrom(this._servicioUsuario.obtenerUsuariosActivos());
      this.usuariosActivos = response.data || [];
    } catch (e) {
      console.error('Error cargando usuarios activos', e);
    }
  }

  async cargarProcedencias() {
    try {
      const busqueda = {
        palabra: '',
        estado: null,
        procedencia: null,
        novedad: null,
        anio: this.filtros.anio,
        mes: null,
        numeroPagina: 0,
        tamanioLote: 5000
      };
      const resp = await lastValueFrom(this._servicioMatrices.obtenerAvisosSalida(busqueda));
      const data = resp.data || [];
      const procedencias: string[] = data.map((e: any) => e.procedencia).filter((p: string) => !!p);
      this.procedenciasUnicas = [...new Set<string>(procedencias)].sort();
    } catch (e) {
      console.error('Error cargando procedencias', e);
    }
  }
  generarAnios() {
    const anioActual = new Date().getFullYear();
    for (let i = anioActual; i >= anioActual - 5; i--) {
      this.aniosOpciones.push(i);
    }
  }

  async obtenerDatos() {
    try {
      this.loading = true;
      this.dataSalidas = [];

      const busqueda = {
        palabra: this.filtros.palabra || '',
        estado: this.filtros.estado,
        procedencia: this.filtros.procedencia,
        novedad: this.filtros.novedad,
        anio: this.filtros.anio,
        mes: this.filtros.mes,
        numeroPagina: this.currentPage - 1,
        tamanioLote: this.itemsPerPage
      };

      // Obtener datos
      const response = await lastValueFrom(this._servicioMatrices.obtenerAvisosSalida(busqueda));
      this.dataSalidas = response.data || [];

      // Contar total
      const responseCount = await lastValueFrom(this._servicioMatrices.contarAvisosSalida(busqueda));
      this.totalRegistrosBackend = responseCount.data || 0;
      this.totalPages = Math.ceil(this.totalRegistrosBackend / this.itemsPerPage);

      this.calcularEstadisticas();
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

  calcularEstadisticas() {
    this.totalRegistros = this.totalRegistrosBackend;
    this.totalOk = this.dataSalidas.filter(e => e.estado === 'OK').length;
    this.totalPendiente = this.dataSalidas.filter(e => e.estado === 'PENDIENTE').length;
  }

  ejecutarBusqueda() {
    this.currentPage = 1;
    this.obtenerDatos();
  }

  limpiarFiltros() {
    this.filtros = {
      palabra: null,
      estado: null,
      procedencia: null,
      novedad: null,
      anio: new Date().getFullYear(),
      mes: null
    };
    this.ejecutarBusqueda();
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.obtenerDatos();
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.obtenerDatos();
    }
  }

  getEstadoClass(estado: string): string {
    switch (estado?.toUpperCase()) {
      case 'OK':
        return 'badge-success';
      case 'PENDIENTE':
        return 'badge-warning';
      default:
        return 'badge-info';
    }
  }

  getNovedadClass(novedad: string): string {
    switch (novedad?.toUpperCase()) {
      case 'RENUNCIA VOLUNTARIA':
        return 'text-blue-600';
      case 'MUTUO ACUERDO':
        return 'text-emerald-600';
      case 'DESAHUCIO':
        return 'text-rose-600';
      case 'TERMINACION CONTRATO':
        return 'text-amber-600';
      case 'DESPIDO':
        return 'text-red-700';
      default:
        return 'text-gray-600';
    }
  }

  private formatearDatosExcel(datos: any[]): any[] {
    return datos.map((item: any, index: number) => ({
      'N°': index + 1,
      'CEDULA': item.cedula,
      'NOMBRE - APELLIDO': item.nombreApellido,
      'PROCEDENCIA': item.procedencia,
      'CARGO': item.cargo,
      'FECHA DE SALIDA': item.fechaSalida,
      'ESTADO': item.estado,
      'REALIZADO': item.realizado,
      'ACTA DE FINIQUITO': item.actaFiniquito,
      'NOVEDAD': item.novedad
    }));
  }

  async exportarExcel() {
    try {
      this.loading = true;
      const nombresMeses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

      if (this.filtros.mes) {
        // Exportar solo el mes seleccionado
        const busqueda = {
          palabra: this.filtros.palabra || '',
          estado: this.filtros.estado,
          procedencia: this.filtros.procedencia,
          novedad: this.filtros.novedad,
          anio: this.filtros.anio,
          mes: this.filtros.mes,
          numeroPagina: 0,
          tamanioLote: 5000
        };

        const response = await lastValueFrom(this._servicioMatrices.obtenerAvisosSalida(busqueda));
        const datos = response.data || [];

        if (datos.length === 0) {
          this.mensajes.mensajeError('No hay datos para exportar');
          this.loading = false;
          return;
        }

        await this._servicioExcel.exportAsExcelFileWithStyle(
          this.formatearDatosExcel(datos),
          `STATUS_AVISOS_SALIDA_IESS_${this.filtros.anio}_${nombresMeses[this.filtros.mes - 1]}_${new Date().toISOString().split('T')[0]}`,
          nombresMeses[this.filtros.mes - 1]
        );
      } else {
        // Exportar año completo con una pestaña por cada mes que tenga datos
        const sheets: { name: string, data: any[] }[] = [];

        for (let mes = 1; mes <= 12; mes++) {
          const busqueda = {
            palabra: this.filtros.palabra || '',
            estado: this.filtros.estado,
            procedencia: this.filtros.procedencia,
            novedad: this.filtros.novedad,
            anio: this.filtros.anio,
            mes: mes,
            numeroPagina: 0,
            tamanioLote: 5000
          };

          const response = await lastValueFrom(this._servicioMatrices.obtenerAvisosSalida(busqueda));
          const datos = response.data || [];

          if (datos.length > 0) {
            sheets.push({
              name: nombresMeses[mes - 1],
              data: this.formatearDatosExcel(datos)
            });
          }
        }

        if (sheets.length === 0) {
          this.mensajes.mensajeError('No hay datos para exportar');
          this.loading = false;
          return;
        }

        await this._servicioExcel.exportMultiSheetExcel(
          sheets,
          `STATUS_AVISOS_SALIDA_IESS_${this.filtros.anio}_${new Date().toISOString().split('T')[0]}`
        );
      }

      this.loading = false;
      this.mensajes.mensajeCorrecto('Excel exportado exitosamente');

    } catch (e: any) {
      this.loading = false;
      console.log(e);
      this.mensajes.mensajeError('Error al exportar Excel');
    }
  }
}
