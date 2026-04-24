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
  selector: 'app-matrices-capacitacion',
  standalone: true,
  imports: [FormsModule, CommonModule, ButtonComponent, NgSelectModule],
  templateUrl: './matrices-capacitacion.component.html',
  styles: ``
})
export class MatricesCapacitacionComponent implements OnInit {

  public loading = false;
  public data: any[] = [];

  public tabActivo: 'dashboard' | 'detalle' = 'dashboard';

  public currentPage = 1;
  public itemsPerPage = 15;
  public totalPages = 0;

  public filtros = { anio: new Date().getFullYear() };
  public aniosOpciones: number[] = [];

  // KPIs
  public totalProgramadas = 0;
  public totalRealizadas = 0;
  public cumplimientoAnual: number | null = null;     // realizadas / programadas del período
  public promedioParticipacion: number | null = null;
  public mesesSinPlanificacion = 0;
  public maxCumplimiento = 100;

  get cumpleMeta(): boolean { return this.cumplimientoAnual !== null && this.cumplimientoAnual >= 80; }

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
        this._servicioMatrices.obtenerMatrizCapacitacion({ anio: this.filtros.anio })
      );
      const raw: any[] = (response as any).data || [];

      this.data = raw.map((item: any, i: number) => ({
        numero:          i + 1,
        mes:             item.mes,
        periodo:         item.periodo || '-',
        capProgramadas:  item.capProgramadas  ?? 0,
        capRealizadas:   item.capRealizadas   ?? 0,
        partEsperados:   item.partEsperados   ?? 0,
        partAsistentes:  item.partAsistentes  ?? 0,
        cumplimiento:    item.cumplimiento    ?? null,
        participacion:   item.participacion   ?? null,
        icp:             item.icp             ?? null,
        calificacion:    item.calificacion    ?? null,
        tendencia:       item.tendencia       || '=',
        sinPlanificacion: item.sinPlanificacion ?? false,
        lci: item.lci ?? 60,
        meta: item.meta ?? 80,
        lcs: item.lcs ?? 100,
      }));

      this.calcularKPIs();
      this.currentPage = 1;
      this.totalPages  = Math.ceil(this.data.length / this.itemsPerPage);
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }

  calcularKPIs() {
    this.totalProgramadas = this.data.reduce((s, e) => s + (e.capProgramadas || 0), 0);
    this.totalRealizadas  = this.data.reduce((s, e) => s + (e.capRealizadas  || 0), 0);
    this.mesesSinPlanificacion = this.data.filter(e => e.sinPlanificacion).length;

    // Cumplimiento correcto: realizadas / programadas del período total (no promedio mensual)
    this.cumplimientoAnual = this.totalProgramadas > 0
      ? Math.round((this.totalRealizadas / this.totalProgramadas) * 100)
      : null;

    // Participación: promedio solo de meses con datos reales
    const conPart = this.data.filter(e => !e.sinPlanificacion && e.participacion !== null);
    this.promedioParticipacion = conPart.length > 0
      ? Math.round(conPart.reduce((s, e) => s + e.participacion, 0) / conPart.length)
      : null;

    const mesesConDatos = this.data.filter(e => !e.sinPlanificacion && e.cumplimiento !== null);
    const maxVal = mesesConDatos.length > 0 ? Math.max(...mesesConDatos.map(e => e.cumplimiento), 1) : 100;
    this.maxCumplimiento = maxVal;
  }

  get datosPaginados(): any[] {
    const inicio = (this.currentPage - 1) * this.itemsPerPage;
    return this.data.slice(inicio, inicio + this.itemsPerPage);
  }

  ejecutarBusqueda() { this.obtenerDatos(); }
  limpiarFiltros()   { this.filtros = { anio: new Date().getFullYear() }; this.obtenerDatos(); }
  previousPage() { if (this.currentPage > 1) this.currentPage--; }
  nextPage()     { if (this.currentPage < this.totalPages) this.currentPage++; }

  getCumplimientoClass(valor: number | null): string {
    if (valor === null) return 'bg-gray-100 text-gray-500';
    if (valor >= 80) return 'bg-green-100 text-green-800';
    if (valor >= 60) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  }

  getBarColor(valor: number | null, sinPlan: boolean): string {
    if (sinPlan || valor === null) return 'bg-gray-300 dark:bg-gray-600';
    if (valor >= 80) return 'bg-emerald-500';
    if (valor >= 60) return 'bg-yellow-400';
    return 'bg-red-500';
  }

  getBarHeight(valor: number | null): number {
    if (!valor || this.maxCumplimiento === 0) return 0;
    return Math.min(100, (valor / Math.max(this.maxCumplimiento, 100)) * 100);
  }

  async exportarCompleto() {
    if (this.data.length === 0) {
      this.mensajes.mensajeError('No hay datos para exportar');
      return;
    }
    this.loading = true;
    try {
      const f = new Date();
      await this._servicioExcel.exportarCapacitacionCompleto(
        { data: this.data, anio: this.filtros.anio },
        `Capacitacion_${f.getDate()}-${f.getMonth() + 1}-${f.getFullYear()}`
      );
      this.mensajes.mensajeCorrecto('Reporte exportado exitosamente');
    } catch {
      this.mensajes.mensajeError('Error al exportar reporte');
    }
    this.loading = false;
  }
}
