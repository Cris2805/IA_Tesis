import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { MatricesService } from 'src/app/core/services/matrices/matrices.service';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-matrices-rotacion',
  standalone: true,
  imports: [FormsModule, CommonModule, ButtonComponent, NgSelectModule],
  templateUrl: './matrices-rotacion.component.html',
  styles: ``
})
export class MatricesRotacionComponent implements OnInit {

  public loading = false;
  public data: any[] = [];
  public dataFiltrada: any[] = [];

  public tabActivo: 'dashboard' | 'detalle' = 'dashboard';

  // Paginación
  public currentPage = 1;
  public itemsPerPage = 15;
  public totalPages = 0;

  // Filtros
  public filtros = { anio: new Date().getFullYear(), mes: 0, area: '' };
  public aniosOpciones: number[] = [];
  public areasOpciones: string[] = [];
  public readonly mesesOpciones = [
    { label: 'Todos los meses', value: 0 },
    { label: 'Enero',      value: 1  }, { label: 'Febrero',    value: 2  },
    { label: 'Marzo',      value: 3  }, { label: 'Abril',      value: 4  },
    { label: 'Mayo',       value: 5  }, { label: 'Junio',      value: 6  },
    { label: 'Julio',      value: 7  }, { label: 'Agosto',     value: 8  },
    { label: 'Septiembre', value: 9  }, { label: 'Octubre',    value: 10 },
    { label: 'Noviembre',  value: 11 }, { label: 'Diciembre',  value: 12 }
  ];

  // KPIs (se llenan desde resumenAnual del backend)
  public irpPeriodo: number | null = null;
  public totalSalidas = 0;
  public totalIngresos = 0;
  public promedioEmpleados = 0;
  public salidasVoluntarias = 0;
  public salidasInvoluntarias = 0;
  public mesesConAdvertencia = 0;
  public maxIRP = 3;    // para normalizar barras (mínimo LCS)

  get cumpleMeta(): boolean { return this.irpPeriodo !== null && this.irpPeriodo <= 2; }
  get pctVoluntaria(): number {
    return this.totalSalidas > 0 ? Math.round((this.salidasVoluntarias / this.totalSalidas) * 100) : 0;
  }
  get pctInvoluntaria(): number {
    return this.totalSalidas > 0 ? Math.round((this.salidasInvoluntarias / this.totalSalidas) * 100) : 0;
  }

  constructor(
    private mensajes: Mensajes,
    private _servicioExcel: ExcelService,
    private _servicioMatrices: MatricesService
  ) {
    const anioActual = new Date().getFullYear();
    for (let i = anioActual + 1; i >= anioActual - 5; i--) {
      this.aniosOpciones.push(i);
    }
  }

  async ngOnInit() { await this.obtenerDatos(); }

  async obtenerDatos() {
    try {
      this.loading = true;
      this.data = [];

      const response = await lastValueFrom(
        this._servicioMatrices.obtenerMatrizRotacion({ anio: this.filtros.anio })
      );
      const raw: any[]     = (response as any).data        || [];
      const resumen: any   = (response as any).resumenAnual || {};

      this.data = raw.map((item: any, i: number) => ({
        numero:           i + 1,
        mes:              item.mes,
        periodo:          item.periodo          || '-',
        trimestre:        item.trimestre         || '-',
        nEmpleadosInicio: item.nEmpleadosInicio  ?? 0,
        nIngresos:        item.nIngresos         ?? 0,
        nSalidas:         item.nSalidas          ?? 0,
        nEmpleadosFinal:  item.nEmpleadosFinal   ?? 0,
        promedio:         item.promedio          ?? 0,
        indiceRotacion:   item.indiceRotacion    ?? 0,
        calificacion:     item.calificacion      ?? 0,
        tendencia:        item.tendencia         || '=',
        advertencia:      item.advertencia       ?? false,
        nVoluntarias:     item.nVoluntarias      ?? 0,
        nInvoluntarias:   item.nInvoluntarias    ?? 0,
        nSinClasificar:   item.nSinClasificar    ?? 0,
        motivoSalida:     item.motivoSalida      || '-',
        areaAfectada:     item.areaAfectada      || '-',
        detalleSalidas:   item.detalleSalidas    || [],
        lci:  item.lci  ?? 1,
        meta: item.meta ?? 2,
        lcs:  item.lcs  ?? 3,
      }));

      // KPIs: preferir resumenAnual del backend; fallback calculado desde data[]
      this.totalSalidas       = resumen.totalSalidas        ?? this.data.reduce((s, d) => s + (d.nSalidas    || 0), 0);
      this.totalIngresos      = resumen.totalIngresos       ?? this.data.reduce((s, d) => s + (d.nIngresos   || 0), 0);
      this.salidasVoluntarias   = resumen.salidasVoluntarias   ?? this.data.reduce((s, d) => s + (d.nVoluntarias   || 0), 0);
      this.salidasInvoluntarias = resumen.salidasInvoluntarias ?? this.data.reduce((s, d) => s + (d.nInvoluntarias || 0), 0);

      if (resumen.promedioEmpleados !== undefined) {
        this.promedioEmpleados = resumen.promedioEmpleados;
      } else {
        const mesesConData = this.data.filter(d => d.promedio > 0);
        this.promedioEmpleados = mesesConData.length > 0
          ? Math.round(mesesConData.reduce((s, d) => s + d.promedio, 0) / mesesConData.length)
          : 0;
      }

      if (resumen.irpAcumulado !== undefined) {
        this.irpPeriodo = resumen.irpAcumulado;
      } else {
        this.irpPeriodo = this.promedioEmpleados > 0
          ? Math.round((this.totalSalidas / this.promedioEmpleados) * 1000) / 10
          : (this.totalSalidas === 0 ? 0 : null);
      }

      // Áreas únicas para filtro local
      const areas = [...new Set(
        this.data.map(d => d.areaAfectada).filter(a => a && a !== '-')
      )].sort();
      this.areasOpciones = areas as string[];

      this.aplicarFiltros();
      this.loading = false;

    } catch (e: any) {
      this.loading = false;
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }

  aplicarFiltros() {
    let f = [...this.data];
    if (this.filtros.mes > 0) {
      f = f.filter(d => d.mes === this.filtros.mes);
    }
    if (this.filtros.area) {
      f = f.filter(d => d.areaAfectada === this.filtros.area);
    }
    this.dataFiltrada = f;

    this.mesesConAdvertencia = this.dataFiltrada.filter(d => d.advertencia).length;
    const maxVal = Math.max(...this.dataFiltrada.map(d => d.indiceRotacion ?? 0), 3);
    this.maxIRP  = maxVal;

    this.currentPage = 1;
    this.totalPages  = Math.ceil(this.dataFiltrada.length / this.itemsPerPage);
  }

  get datosPaginados(): any[] {
    const inicio = (this.currentPage - 1) * this.itemsPerPage;
    return this.dataFiltrada.slice(inicio, inicio + this.itemsPerPage);
  }

  ejecutarBusqueda() { this.obtenerDatos(); }

  limpiarFiltros() {
    this.filtros = { anio: new Date().getFullYear(), mes: 0, area: '' };
    this.obtenerDatos();
  }

  previousPage() { if (this.currentPage > 1) this.currentPage--; }
  nextPage()     { if (this.currentPage < this.totalPages) this.currentPage++; }

  // ── Helpers visuales ──────────────────────────────────────────────────────

  getIRPClass(valor: number | null): string {
    if (valor === null || valor === 0) return 'bg-green-100 text-green-800';
    if (valor <= 1) return 'bg-green-100 text-green-800';
    if (valor <= 2) return 'bg-yellow-100 text-yellow-800';
    if (valor <= 3) return 'bg-orange-100 text-orange-800';
    return 'bg-red-100 text-red-800';
  }

  // Rotación: + = MÁS rotación = MALO (rojo), - = MENOS = BUENO (verde)
  getTendenciaClass(t: string): string {
    if (t === '+') return 'text-red-600 font-bold';
    if (t === '-') return 'text-green-600 font-bold';
    return 'text-gray-400 font-bold';
  }

  getTendenciaIcon(t: string): string {
    if (t === '+') return '▲';
    if (t === '-') return '▼';
    return '→';
  }

  getBarColor(item: any): string {
    if (item.advertencia || item.nSalidas === 0) return 'bg-gray-300 dark:bg-gray-600';
    const v = item.indiceRotacion;
    if (v <= 1) return 'bg-emerald-500';
    if (v <= 2) return 'bg-yellow-400';
    if (v <= 3) return 'bg-orange-400';
    return 'bg-red-500';
  }

  getBarHeight(valor: number | null): number {
    if (!valor || this.maxIRP === 0) return 0;
    return Math.min(96, (valor / this.maxIRP) * 96);
  }

  async exportarCompleto() {
    if (this.data.length === 0) {
      this.mensajes.mensajeError('No hay datos para exportar');
      return;
    }
    this.loading = true;
    try {
      const f = new Date();
      await this._servicioExcel.exportarRotacionCompleto(
        {
          data: this.data,
          resumenAnual: {
            irpAcumulado:        this.irpPeriodo,
            totalSalidas:        this.totalSalidas,
            totalIngresos:       this.totalIngresos,
            promedioEmpleados:   this.promedioEmpleados,
            salidasVoluntarias:  this.salidasVoluntarias,
            salidasInvoluntarias: this.salidasInvoluntarias,
          },
          anio: this.filtros.anio
        },
        `Rotacion_Personal_${f.getDate()}-${f.getMonth() + 1}-${f.getFullYear()}`
      );
      this.mensajes.mensajeCorrecto('Reporte exportado exitosamente');
    } catch {
      this.mensajes.mensajeError('Error al exportar reporte');
    }
    this.loading = false;
  }
}
