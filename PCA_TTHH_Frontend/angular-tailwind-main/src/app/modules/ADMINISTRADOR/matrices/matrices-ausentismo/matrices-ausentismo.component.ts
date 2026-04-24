import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { NgApexchartsModule } from 'ng-apexcharts';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { MatricesService } from 'src/app/core/services/matrices/matrices.service';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

const MESES = [
  { key: 'enero',      label: 'ENERO',      color: '#4EAC9B', excelColor: '4EAC9B', startCol: 5,  endCol: 8  },
  { key: 'febrero',    label: 'FEBRERO',    color: '#4472C4', excelColor: '4472C4', startCol: 9,  endCol: 12 },
  { key: 'marzo',      label: 'MARZO',      color: '#4472C4', excelColor: '4472C4', startCol: 13, endCol: 16 },
  { key: 'abril',      label: 'ABRIL',      color: '#ED7D31', excelColor: 'ED7D31', startCol: 17, endCol: 20 },
  { key: 'mayo',       label: 'MAYO',       color: '#1AAC9B', excelColor: '1AAC9B', startCol: 21, endCol: 24 },
  { key: 'junio',      label: 'JUNIO',      color: '#2816B0', excelColor: '2816B0', startCol: 25, endCol: 28 },
  { key: 'julio',      label: 'JULIO',      color: '#B5117E', excelColor: 'B5117E', startCol: 29, endCol: 32 },
  { key: 'agosto',     label: 'AGOSTO',     color: '#00B0F0', excelColor: '00B0F0', startCol: 33, endCol: 36 },
  { key: 'septiembre', label: 'SEPTIEMBRE', color: '#7030A0', excelColor: '7030A0', startCol: 37, endCol: 40 },
  { key: 'octubre',    label: 'OCTUBRE',    color: '#19A0B7', excelColor: '19A0B7', startCol: 41, endCol: 44 },
  { key: 'noviembre',  label: 'NOVIEMBRE',  color: '#7E8947', excelColor: '7E8947', startCol: 45, endCol: 48 },
  { key: 'diciembre',  label: 'DICIEMBRE',  color: '#C00000', excelColor: 'C00000', startCol: 49, endCol: 52 },
];

@Component({
  selector: 'app-matrices-ausentismo',
  standalone: true,
  imports: [FormsModule, CommonModule, ButtonComponent, NgSelectModule, NgApexchartsModule],
  templateUrl: './matrices-ausentismo.component.html',
  styles: ``
})
export class MatricesAusentismoComponent implements OnInit {

  public loading = false;
  public dataEmpleados: any[] = [];
  public dataEmpleadosFiltrada: any[] = [];
  public resumenMensual: any[] = [];
  public readonly meses = MESES;

  // Tabs
  public tabActivo: 'dashboard' | 'detalle' = 'dashboard';

  // Paginación
  public currentPage = 1;
  public itemsPerPage = 10;
  public totalPages = 0;

  // Filtros
  public filtros: { empleado: string | null; anio: number; mes: number } = {
    empleado: null,
    anio: new Date().getFullYear(),
    mes: 0
  };
  public aniosOpciones: number[] = [];
  public readonly mesesOpciones = [
    { label: 'Todos los meses', value: 0 },
    { label: 'Enero',      value: 1  }, { label: 'Febrero',    value: 2  },
    { label: 'Marzo',      value: 3  }, { label: 'Abril',      value: 4  },
    { label: 'Mayo',       value: 5  }, { label: 'Junio',      value: 6  },
    { label: 'Julio',      value: 7  }, { label: 'Agosto',     value: 8  },
    { label: 'Septiembre', value: 9  }, { label: 'Octubre',    value: 10 },
    { label: 'Noviembre',  value: 11 }, { label: 'Diciembre',  value: 12 },
  ];

  // Stats resumen IAL
  public promedioIAL = 0;
  public totalHorasPerdidas = 0;
  public totalEmpleados = 0;
  public variacionMes = 0;

  // Dashboard
  public topAreas: { area: string; totalDias: number }[] = [];
  public topTipos: { tipo: string; count: number }[] = [];
  public chartIALOptions: any = null;
  public chartAreasOptions: any = null;

  constructor(
    private mensajes: Mensajes,
    private _servicioExcel: ExcelService,
    private _servicioMatrices: MatricesService
  ) {
    const anioActual = new Date().getFullYear();
    for (let i = anioActual; i >= anioActual - 5; i--) this.aniosOpciones.push(i);
  }

  async ngOnInit() { await this.obtenerDatos(); }

  async obtenerDatos() {
    try {
      this.loading = true;
      this.dataEmpleados = [];
      this.resumenMensual = [];

      const response = await lastValueFrom(
        this._servicioMatrices.obtenerMatrizAusentismo({ anio: this.filtros.anio })
      );
      const payload = (response as any).data || {};
      const rawEmpleados = payload.empleados    || [];
      const rawResumen   = payload.resumenMensual || [];

      this.dataEmpleados = rawEmpleados.map((item: any, index: number) => {
        const resultado: any = {
          numero: index + 1,
          cedula:  item.cedula  || '-',
          nombres: item.nombres || '-',
          area:    item.area    || '-',
          totalDias: 0,
          totalHoras: 0,
        };
        MESES.forEach(mes => {
          const dm = item[mes.key] || {};
          resultado[`${mes.key}_dias`]        = Number(dm.dias        ?? 0);
          resultado[`${mes.key}_motivo`]      = dm.motivo      ?? '-';
          resultado[`${mes.key}_horas`]       = Number(dm.horas       ?? 0);
          resultado[`${mes.key}_motivoHoras`] = dm.motivoHoras ?? '-';
          resultado.totalDias  += resultado[`${mes.key}_dias`];
          resultado.totalHoras += resultado[`${mes.key}_horas`];
        });
        return resultado;
      });

      this.resumenMensual = rawResumen.map((r: any) => ({
        mes:             r.mes,
        periodo:         r.periodo,
        horasLaborables: r.horasLaborables ?? 0,
        horasPerdidas:   r.horasPerdidas   ?? 0,
        ialPct:          r.ialPct          ?? 0,
        calificacion:    r.calificacion    ?? 0,
        tendencia:       r.tendencia       ?? '=',
        lci:             r.lci  ?? 1,
        meta:            r.meta ?? 3,
        lcs:             r.lcs  ?? 4,
      }));

      this.aplicarFiltrosLocales();
      this.calcularStatsIndicador();
      this.computarDashboard();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }

  aplicarFiltrosLocales() {
    this.dataEmpleadosFiltrada = this.dataEmpleados.filter(item => {
      if (this.filtros.empleado && item.cedula !== this.filtros.empleado) return false;
      if (this.filtros.mes) {
        const mesKey = MESES[this.filtros.mes - 1].key;
        return (item[`${mesKey}_dias`] || 0) > 0 || (item[`${mesKey}_horas`] || 0) > 0;
      }
      return true;
    });
    this.totalEmpleados = this.dataEmpleadosFiltrada.length;
    this.currentPage = 1;
    this.totalPages  = Math.ceil(this.dataEmpleadosFiltrada.length / this.itemsPerPage);
  }

  get resumenMensualFiltrado(): any[] {
    if (!this.filtros.mes) return this.resumenMensual;
    return this.resumenMensual.filter(r => r.mes === this.filtros.mes);
  }

  calcularStatsIndicador() {
    const conDatos = this.resumenMensual.filter(r => r.horasLaborables > 0);
    this.promedioIAL = conDatos.length
      ? parseFloat((conDatos.reduce((a, r) => a + r.ialPct, 0) / conDatos.length).toFixed(4))
      : 0;
    this.totalHorasPerdidas = this.resumenMensual.reduce((a, r) => a + r.horasPerdidas, 0);
  }

  computarDashboard() {
    // Top áreas por días de ausentismo
    const areaMap: Record<string, number> = {};
    this.dataEmpleadosFiltrada.forEach(emp => {
      const area = emp.area !== '-' ? emp.area : 'Sin Área';
      areaMap[area] = (areaMap[area] || 0) + emp.totalDias;
    });
    this.topAreas = Object.entries(areaMap)
      .map(([area, totalDias]) => ({ area, totalDias }))
      .sort((a, b) => b.totalDias - a.totalDias)
      .slice(0, 5);

    // Top tipos de permiso/motivo
    const tipoMap: Record<string, number> = {};
    this.dataEmpleadosFiltrada.forEach(emp => {
      MESES.forEach(mes => {
        const m = emp[`${mes.key}_motivo`];
        if (m && m !== '-') tipoMap[m] = (tipoMap[m] || 0) + 1;
        const mh = emp[`${mes.key}_motivoHoras`];
        if (mh && mh !== '-') tipoMap[mh] = (tipoMap[mh] || 0) + 1;
      });
    });
    this.topTipos = Object.entries(tipoMap)
      .map(([tipo, count]) => ({ tipo, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Variación último mes vs penúltimo
    const conDatos = this.resumenMensual.filter(r => r.horasLaborables > 0);
    if (conDatos.length >= 2) {
      const last = conDatos[conDatos.length - 1];
      const prev = conDatos[conDatos.length - 2];
      this.variacionMes = parseFloat((last.ialPct - prev.ialPct).toFixed(4));
    } else {
      this.variacionMes = 0;
    }

    this.buildCharts();
  }

  buildCharts() {
    const labels = this.resumenMensual.map(r =>
      r.periodo.substring(0, 3)
    );
    const ialData  = this.resumenMensual.map(r => parseFloat(r.ialPct.toFixed(4)));
    const metaData = this.resumenMensual.map(() => 3);

    this.chartIALOptions = {
      series: [
        { name: 'IAL (%)',  data: ialData  },
        { name: 'META 3%', data: metaData },
      ],
      chart: { type: 'line', height: 260, toolbar: { show: false }, fontFamily: 'inherit' },
      stroke: { curve: 'smooth', width: [3, 2], dashArray: [0, 8] },
      fill: {
        type: ['gradient', 'solid'],
        gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0.02, stops: [0, 95] },
        opacity: [1, 0],
      },
      xaxis: { categories: labels },
      yaxis: { labels: { formatter: (v: number) => v.toFixed(2) + '%' }, min: 0 },
      colors: ['#4472C4', '#ED7D31'],
      dataLabels: { enabled: false },
      legend: { position: 'top', fontSize: '12px' },
      tooltip: { y: { formatter: (v: number) => v.toFixed(4) + '%' } },
      grid: { borderColor: '#e5e7eb', strokeDashArray: 4 },
      markers: { size: 4 },
    };

    this.chartAreasOptions = this.topAreas.length > 0 ? {
      series: [{ name: 'Días', data: this.topAreas.map(a => a.totalDias) }],
      chart: { type: 'bar', height: 200, toolbar: { show: false }, fontFamily: 'inherit' },
      plotOptions: { bar: { horizontal: true, borderRadius: 3, barHeight: '55%' } },
      xaxis: { categories: this.topAreas.map(a => a.area) },
      colors: ['#4EAC9B'],
      dataLabels: { enabled: true, formatter: (v: number) => v + ' d' },
      tooltip: { y: { formatter: (v: number) => v + ' días' } },
      grid: { borderColor: '#e5e7eb', strokeDashArray: 4 },
    } : null;
  }

  get datosPaginados(): any[] {
    const inicio = (this.currentPage - 1) * this.itemsPerPage;
    return this.dataEmpleadosFiltrada.slice(inicio, inicio + this.itemsPerPage);
  }

  ejecutarBusqueda()  { this.obtenerDatos(); }
  filtrarLocal()      { this.aplicarFiltrosLocales(); this.computarDashboard(); }
  filtrarMes()        { this.aplicarFiltrosLocales(); this.computarDashboard(); }
  limpiarFiltros()    { this.filtros = { empleado: null, anio: new Date().getFullYear(), mes: 0 }; this.ejecutarBusqueda(); }
  previousPage()      { if (this.currentPage > 1) this.currentPage--; }
  nextPage()          { if (this.currentPage < this.totalPages) this.currentPage++; }

  getIALClass(ialPct: number, lci: number, meta: number, lcs: number): string {
    if (ialPct <= lci)  return 'bg-green-100  text-green-800';
    if (ialPct <= meta) return 'bg-yellow-100 text-yellow-800';
    if (ialPct <= lcs)  return 'bg-orange-100 text-orange-800';
    return 'bg-red-100 text-red-800';
  }

  getTendenciaIcon(t: string): string {
    if (t === '+') return '▲';
    if (t === '-') return '▼';
    return '▬';
  }

  getTendenciaClass(t: string): string {
    // IAL: más ausentismo (+) = MALO → rojo; menos (-) = BUENO → verde
    if (t === '+') return 'text-red-600 font-bold';
    if (t === '-') return 'text-green-600 font-bold';
    return 'text-gray-500 font-bold';
  }

  async exportarMatriz() {
    if (this.dataEmpleadosFiltrada.length === 0) {
      this.mensajes.mensajeError('No hay datos para exportar');
      return;
    }
    this.loading = true;
    try {
      const datosExcel = this.dataEmpleadosFiltrada.map((item: any, i: number) => {
        const fila: any = {
          'N°': i + 1,
          'Cedula': item.cedula,
          'Nombres': item.nombres,
          'Area': item.area,
        };
        MESES.forEach(mes => {
          fila[`${mes.label} - # Dias`]    = item[`${mes.key}_dias`]        || 0;
          fila[`${mes.label} - Motivo`]    = item[`${mes.key}_motivo`]      || '-';
          fila[`${mes.label} - # Horas`]   = item[`${mes.key}_horas`]       || 0;
          fila[`${mes.label} - Mot.Horas`] = item[`${mes.key}_motivoHoras`] || '-';
        });
        fila['TOTAL DIAS'] = item.totalDias || 0;
        return fila;
      });
      const sections = [
        { title: 'IDENTIFICACION', startCol: 1, endCol: 4, color: '002060' },
        ...MESES.map(m => ({ title: m.label, startCol: m.startCol, endCol: m.endCol, color: m.excelColor })),
        { title: 'TOTAL', startCol: 53, endCol: 53, color: '404040' }
      ];
      const f = new Date();
      await this._servicioExcel.exportAsExcelFileWithSections(
        datosExcel, sections,
        `Matriz_Ausentismo_${f.getDate()}-${f.getMonth() + 1}-${f.getFullYear()}`,
        'Matriz de Ausentismo'
      );
      this.mensajes.mensajeCorrecto('Excel exportado exitosamente');
    } catch {
      this.mensajes.mensajeError('Error al exportar Excel');
    }
    this.loading = false;
  }

  async exportarIndicador() {
    if (this.resumenMensual.length === 0) {
      this.mensajes.mensajeError('No hay datos del indicador');
      return;
    }
    this.loading = true;
    try {
      const datosExcel = this.resumenMensual.map((r: any, i: number) => ({
        'N': i + 1,
        'Periodo': r.periodo,
        'Horas Laborables': r.horasLaborables,
        'Horas Perdidas': r.horasPerdidas,
        'IAL (%)': parseFloat(r.ialPct.toFixed(4)),
        'LCI (%)': r.lci,
        'META (%)': r.meta,
        'LCS (%)': r.lcs,
        'Calificacion': r.calificacion,
        'Tendencia': r.tendencia,
      }));
      const sections = [
        { title: 'IDENTIFICACION', startCol: 1, endCol: 2,  color: '002060' },
        { title: 'AUSENTISMO (h)', startCol: 3, endCol: 4,  color: '1F4E78' },
        { title: 'INDICADOR IAL',  startCol: 5, endCol: 8,  color: '4472C4' },
        { title: 'CALIFICACION',   startCol: 9, endCol: 10, color: '70AD47' },
      ];
      const f = new Date();
      await this._servicioExcel.exportAsExcelFileWithSections(
        datosExcel, sections,
        `Indicador_Ausentismo_${f.getDate()}-${f.getMonth() + 1}-${f.getFullYear()}`,
        'Indicador Ausentismo'
      );
      this.mensajes.mensajeCorrecto('Excel exportado exitosamente');
    } catch {
      this.mensajes.mensajeError('Error al exportar Excel');
    }
    this.loading = false;
  }

  async exportarCompleto() {
    if (this.dataEmpleadosFiltrada.length === 0 && this.resumenMensual.length === 0) {
      this.mensajes.mensajeError('No hay datos para exportar');
      return;
    }
    this.loading = true;
    try {
      const f = new Date();
      await this._servicioExcel.exportarAusentismoCompleto(
        {
          anio:           this.filtros.anio,
          resumenMensual: this.resumenMensual,
          dataEmpleados:  this.dataEmpleadosFiltrada,
          topAreas:       this.topAreas,
          topTipos:       this.topTipos,
        },
        `Ausentismo_${this.filtros.anio}_${f.getDate()}-${f.getMonth() + 1}-${f.getFullYear()}`
      );
      this.mensajes.mensajeCorrecto('Reporte completo exportado exitosamente');
    } catch {
      this.mensajes.mensajeError('Error al exportar reporte completo');
    }
    this.loading = false;
  }
}
