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

const ANIO_COLORS = ['1F4E78', 'ED7D31', '70AD47', '4472C4', '7030A0', 'C00000', '19A0B7', '4EAC9B'];

@Component({
  selector: 'app-matrices-vacaciones',
  standalone: true,
  imports: [FormsModule, CommonModule, ButtonComponent, NgSelectModule],
  templateUrl: './matrices-vacaciones.component.html',
  styles: ``
})
export class MatricesVacacionesComponent implements OnInit {

  public loading = false;
  public dataActivos:   any[] = [];
  public dataInactivos: any[] = [];
  public dataFiltrada:  any[] = [];

  public readonly anioColors = ANIO_COLORS;
  public maxAnios = 0;
  public aniosServicio: number[] = [];

  public tabActivo: 'dashboard' | 'detalle' = 'dashboard';

  public currentPage = 1;
  public itemsPerPage = 10;
  public totalPages = 0;

  public filtros = {
    fechaConciliacion: `${new Date().getFullYear()}-12-31`,
    estado: 'ACTIVO',
    area: null as string | null,
    empleado: null as string | null,
  };

  public areasOpciones: string[] = [];

  // KPIs
  public totalDiasPendientes = 0;
  public empleadosConPendiente = 0;
  public promedioDiasPendientes = 0;
  public topPendientes: { nombres: string; area: string; diasPendientes: number }[] = [];
  public alertaVencidos: { nombres: string; area: string; diasPendientes: number }[] = [];
  public alertaVencidosPorArea: { area: string; empleados: number; diasPendientes: number }[] = [];
  public rankingAreas: { area: string; empleados: number; diasPendientes: number }[] = [];

  constructor(
    private mensajes: Mensajes,
    private _servicioExcel: ExcelService,
    private _servicioMatrices: MatricesService
  ) {}

  async ngOnInit() { await this.obtenerDatos(); }

  async obtenerDatos() {
    try {
      this.loading = true;
      this.dataActivos = [];
      this.dataInactivos = [];

      const response = await lastValueFrom(
        this._servicioMatrices.obtenerMatrizVacaciones({
          fechaConciliacion: this.filtros.fechaConciliacion,
        })
      );
      const payload = (response as any).data || {};
      const rawActivos   = payload.activos   || [];
      const rawInactivos = payload.inactivos || [];

      const mapear = (arr: any[]) => arr.map((item: any, i: number) => {
        const anios = item.aniosVacaciones || [];
        const res: any = {
          numero: i + 1,
          cedula: item.cedula || '-',
          nombres: item.nombres || '-',
          area: item.area || '-',
          cargo: item.cargo || '-',
          estado: item.estado || '-',
          fechaIngreso: item.fechaIngreso ? new Date(item.fechaIngreso).toLocaleDateString('es-EC') : '-',
          totalDiasCausados:   item.totalDiasCausados   || 0,
          totalDiasTomados:    item.totalDiasTomados    || 0,
          totalDiasPendientes: item.totalDiasPendientes || 0,
          totalValor:          item.totalValor          ?? null,
        };
        anios.forEach((a: any, idx: number) => {
          res[`anio${idx + 1}_corte`]      = a.corte      ?? '-';
          res[`anio${idx + 1}_dias`]       = a.dias       ?? 0;
          res[`anio${idx + 1}_tomado`]     = a.tomado     ?? 0;
          res[`anio${idx + 1}_pendientes`] = a.pendientes ?? 0;
          res[`anio${idx + 1}_valor`]      = a.valor      ?? null;
        });
        return res;
      });

      this.dataActivos   = mapear(rawActivos);
      this.dataInactivos = mapear(rawInactivos);

      this.maxAnios = 0;
      [...rawActivos, ...rawInactivos].forEach((item: any) => {
        const n = (item.aniosVacaciones || []).length;
        if (n > this.maxAnios) this.maxAnios = n;
      });
      this.aniosServicio = Array.from({ length: this.maxAnios }, (_, i) => i + 1);

      const areas = [...new Set([...this.dataActivos, ...this.dataInactivos].map(e => e.area).filter(a => a !== '-'))];
      this.areasOpciones = (areas as string[]).sort();

      this.aplicarFiltros();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }

  aplicarFiltros() {
    const base = this.filtros.estado === 'INACTIVO' ? this.dataInactivos : this.dataActivos;
    this.dataFiltrada = base.filter(item => {
      if (this.filtros.area     && item.area    !== this.filtros.area)     return false;
      if (this.filtros.empleado && item.cedula  !== this.filtros.empleado) return false;
      return true;
    });
    this.currentPage  = 1;
    this.totalPages   = Math.ceil(this.dataFiltrada.length / this.itemsPerPage);
    this.calcularKPIs();
  }

  calcularKPIs() {
    this.totalDiasPendientes   = this.dataFiltrada.reduce((s, e) => s + (e.totalDiasPendientes || 0), 0);
    this.empleadosConPendiente = this.dataFiltrada.filter(e => e.totalDiasPendientes > 0).length;
    this.promedioDiasPendientes = this.dataFiltrada.length
      ? parseFloat((this.totalDiasPendientes / this.dataFiltrada.length).toFixed(1))
      : 0;

    // Top 10 con más días pendientes
    this.topPendientes = [...this.dataFiltrada]
      .filter(e => e.totalDiasPendientes > 0)
      .sort((a, b) => b.totalDiasPendientes - a.totalDiasPendientes)
      .slice(0, 10)
      .map(e => ({ nombres: e.nombres, area: e.area, diasPendientes: e.totalDiasPendientes }));

    // Empleados con períodos de años ANTERIORES sin goce (anio_pendientes > 0 en años != último)
    // = riesgo legal porque la ley obliga a goce en máximo 1 año siguiente al causado
    this.alertaVencidos = this.dataFiltrada.filter(e => {
      for (let a = 1; a < this.maxAnios; a++) {
        if ((e[`anio${a}_pendientes`] || 0) > 0) return true;
      }
      return false;
    }).map(e => ({ nombres: e.nombres, area: e.area, diasPendientes: e.totalDiasPendientes }));

    const alertaAreaMap: Record<string, { empleados: number; diasPendientes: number }> = {};
    this.alertaVencidos.forEach(e => {
      const a = e.area || 'Sin Área';
      if (!alertaAreaMap[a]) alertaAreaMap[a] = { empleados: 0, diasPendientes: 0 };
      alertaAreaMap[a].empleados++;
      alertaAreaMap[a].diasPendientes += e.diasPendientes || 0;
    });
    this.alertaVencidosPorArea = Object.entries(alertaAreaMap)
      .map(([area, v]) => ({ area, ...v }))
      .sort((a, b) => b.diasPendientes - a.diasPendientes);

    const areaMap: Record<string, { empleados: number; diasPendientes: number }> = {};
    this.dataFiltrada.forEach(e => {
      const a = e.area || 'Sin Área';
      if (!areaMap[a]) areaMap[a] = { empleados: 0, diasPendientes: 0 };
      areaMap[a].empleados++;
      areaMap[a].diasPendientes += e.totalDiasPendientes || 0;
    });
    this.rankingAreas = Object.entries(areaMap)
      .map(([area, v]) => ({ area, ...v }))
      .sort((a, b) => b.diasPendientes - a.diasPendientes);
  }

  get maxAlertaDias(): number {
    return this.alertaVencidosPorArea[0]?.diasPendientes ?? 0;
  }

  get datosPaginados(): any[] {
    const inicio = (this.currentPage - 1) * this.itemsPerPage;
    return this.dataFiltrada.slice(inicio, inicio + this.itemsPerPage);
  }

  get todosEmpleados(): any[] {
    return [...this.dataActivos, ...this.dataInactivos];
  }

  ejecutarBusqueda() { this.obtenerDatos(); }
  filtrarLocal()     { this.aplicarFiltros(); }
  limpiarFiltros()   {
    this.filtros = { fechaConciliacion: `${new Date().getFullYear()}-12-31`, estado: 'ACTIVO', area: null, empleado: null };
    this.aplicarFiltros();
  }
  previousPage() { if (this.currentPage > 1) this.currentPage--; }
  nextPage()     { if (this.currentPage < this.totalPages) this.currentPage++; }

  getAnioColor(idx: number): string { return `#${ANIO_COLORS[idx % ANIO_COLORS.length]}`; }

  async exportarCompleto() {
    if (this.dataActivos.length === 0 && this.dataInactivos.length === 0) {
      this.mensajes.mensajeError('No hay datos para exportar');
      return;
    }
    this.loading = true;
    try {
      const f = new Date();
      await this._servicioExcel.exportarVacacionesCompleto(
        {
          activos:   this.dataActivos,
          inactivos: this.dataInactivos,
          maxAnios:  this.maxAnios,
          rankingAreas: this.rankingAreas,
          topPendientes: this.topPendientes,
          alertaVencidosPorArea: this.alertaVencidosPorArea,
          fechaConciliacion: this.filtros.fechaConciliacion,
        },
        `Vacaciones_${f.getDate()}-${f.getMonth() + 1}-${f.getFullYear()}`
      );
      this.mensajes.mensajeCorrecto('Reporte exportado exitosamente');
    } catch {
      this.mensajes.mensajeError('Error al exportar reporte');
    }
    this.loading = false;
  }
}
