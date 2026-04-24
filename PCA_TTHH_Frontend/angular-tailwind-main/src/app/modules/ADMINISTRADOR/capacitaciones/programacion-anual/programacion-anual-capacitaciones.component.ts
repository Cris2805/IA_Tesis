import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { CapacitacionProgramadaService } from 'src/app/core/services/capacitacion-programada/capacitacion-programada.service';
import { DatosService } from 'src/app/core/services/datos/datos.service';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-programacion-anual-capacitaciones',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonComponent, BarraCargaComponent, AngularSvgIconModule, TooltipComponent],
  templateUrl: './programacion-anual-capacitaciones.component.html',
})
export class ProgramacionAnualCapacitacionesComponent implements OnInit {

  @ViewChild('fileInputPAC') fileInputPAC!: ElementRef<HTMLInputElement>;
  @ViewChild('fileInputCL') fileInputCL!: ElementRef<HTMLInputElement>;

  // ── Tabs ──────────────────────────────────────────────────────────────────
  public tabActiva: 'pac' | 'cumplimiento' = 'pac';

  // ── PAC ───────────────────────────────────────────────────────────────────
  public loading = false;
  public registros: any[] = [];
  public mostrarModal = false;
  public modoFormulario: 'crear' | 'editar' = 'crear';
  public idEditando: number | null = null;

  public currentPage = 1;
  public itemsPerPage = 10;
  public totalPages = 0;

  public filtros: any = {
    anio: new Date().getFullYear(),
    mes: null,
    estado: null,
    palabra: ''
  };

  public formulario: any = this.crearFormulario();
  public aniosOpciones: number[] = [];

  public readonly mesesOpciones = [
    { value: 1,  label: 'Enero' },     { value: 2,  label: 'Febrero' },
    { value: 3,  label: 'Marzo' },     { value: 4,  label: 'Abril' },
    { value: 5,  label: 'Mayo' },      { value: 6,  label: 'Junio' },
    { value: 7,  label: 'Julio' },     { value: 8,  label: 'Agosto' },
    { value: 9,  label: 'Septiembre'}, { value: 10, label: 'Octubre' },
    { value: 11, label: 'Noviembre' }, { value: 12, label: 'Diciembre' }
  ];

  public areas: string[] = [];
  public readonly estadosOpciones       = ['Programada', 'Reprogramada', 'Ejecutada', 'Cancelada'];
  public readonly modalidadesOpciones   = ['Presencial', 'Virtual', 'Mixta'];
  public readonly tiposOpciones         = ['Obligatoria', 'Tecnica', 'Desarrollo', 'Induccion', 'Seguridad'];
  public readonly tipoCapacitaciones    = ['Interna', 'Externa'];
  public readonly cumplimientosOpciones = ['Cumplido', 'Pendiente', 'En proceso'];

  public totalPlanificadas = 0;
  public totalEjecutadas   = 0;
  public totalPendientes   = 0;
  public presupuestoTotal  = 0;

  get porcentajeCumplimiento(): number {
    if (this.totalPlanificadas === 0) return 0;
    return (this.totalEjecutadas / this.totalPlanificadas) * 100;
  }

  // ── Cumplimiento Legal ────────────────────────────────────────────────────
  public loadingCL = false;
  public registrosCL: any[] = [];
  public mostrarModalCL = false;
  public modoFormularioCL: 'crear' | 'editar' = 'crear';
  public idEditandoCL: number | null = null;
  public formularioCL: any = this.crearFormularioCL();
  public readonly estadosCL = ['Pendiente', 'En proceso', 'Completado', 'Cancelado'];

  constructor(
    private mensajes: Mensajes,
    private _servicio: CapacitacionProgramadaService,
    private _datos: DatosService,
    private _excel: ExcelService
  ) {
    const anioActual = new Date().getFullYear();
    for (let a = anioActual + 1; a >= anioActual - 3; a--) this.aniosOpciones.push(a);
  }

  ngOnInit(): void {
    this.areas = this._datos.getAreas();
    this.cargar();
    this.cargarCumplimiento();
  }

  // ══════════════════════════════════════════════════════════════════
  // PAC — Plan Anual de Capacitaciones
  // ══════════════════════════════════════════════════════════════════

  cargar(): void {
    this.loading = true;
    this._servicio.listar(this.filtros).subscribe({
      next: (resp: any) => {
        this.registros = resp.data || [];
        this.totalPages = Math.ceil(this.registros.length / this.itemsPerPage);
        this.currentPage = 1;
        this.calcularTotales();
        this.loading = false;
      },
      error: (e: any) => {
        this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
        this.loading = false;
      }
    });
  }

  toDisplayDate(val: string): string {
    if (!val || val.length < 10) return '';
    const [y, m, d] = val.split('-');
    return `${d}/${m}/${y}`;
  }

  ejecutarBusqueda(): void { this.cargar(); }

  limpiarFiltros(): void {
    this.filtros = { anio: new Date().getFullYear(), mes: null, estado: null, palabra: '' };
    this.cargar();
  }

  // Agrupar por AREA_RESPONSABLE para mostrar como Excel
  get registrosAgrupados(): { area: string; rows: any[] }[] {
    const paginados = this.datosPaginados;
    const mapa = new Map<string, any[]>();
    for (const r of paginados) {
      const area = r.AREA_RESPONSABLE || 'Sin área';
      if (!mapa.has(area)) mapa.set(area, []);
      mapa.get(area)!.push(r);
    }
    return Array.from(mapa.entries()).map(([area, rows]) => ({ area, rows }));
  }

  get datosPaginados(): any[] {
    const inicio = (this.currentPage - 1) * this.itemsPerPage;
    return this.registros.slice(inicio, inicio + this.itemsPerPage);
  }
  previousPage(): void { if (this.currentPage > 1) this.currentPage--; }
  nextPage(): void     { if (this.currentPage < this.totalPages) this.currentPage++; }

  abrirCrear(): void {
    this.modoFormulario = 'crear';
    this.idEditando = null;
    this.formulario = this.crearFormulario();
    this.formulario.ANIO = this.filtros.anio;
    this.mostrarModal = true;
  }

  abrirEditar(registro: any): void {
    this.modoFormulario = 'editar';
    this.idEditando = registro.ID_CAPACITACION_PROGRAMADA;
    this.formulario = { ...registro };
    this.mostrarModal = true;
  }

  cerrarModal(): void {
    this.mostrarModal = false;
    this.idEditando = null;
    this.formulario = this.crearFormulario();
  }

  guardar(): void {
    if (!this.validar()) return;
    const payload = {
      ...this.formulario,
      ANIO:           Number(this.formulario.ANIO),
      MES:            Number(this.formulario.MES),
      DURACION_HORAS: Number(this.formulario.DURACION_HORAS),
      CUPO:           Number(this.formulario.CUPO),
      PRESUPUESTO:    Number(this.formulario.PRESUPUESTO || 0),
      COSTO_UNITARIO: Number(this.formulario.COSTO_UNITARIO || 0)
    };

    this.loading = true;
    if (this.modoFormulario === 'crear') {
      this._servicio.crear(payload).subscribe({
        next: () => { this.mensajes.mensajeCorrecto('Capacitacion registrada'); this.cerrarModal(); this.cargar(); },
        error: (e: any) => { this.mensajes.mensajeError(e?.error?.message || 'No se pudo guardar'); this.loading = false; }
      });
    } else if (this.idEditando !== null) {
      this._servicio.actualizar(this.idEditando, payload).subscribe({
        next: () => { this.mensajes.mensajeCorrecto('Capacitacion actualizada'); this.cerrarModal(); this.cargar(); },
        error: (e: any) => { this.mensajes.mensajeError(e?.error?.message || 'No se pudo actualizar'); this.loading = false; }
      });
    }
  }

  async eliminar(registro: any): Promise<void> {
    const ok = await this.mensajes.mensajeConfirmacion('Eliminar capacitacion', `Se eliminara "${registro.TEMA}"`);
    if (!ok) return;
    this._servicio.eliminar(registro.ID_CAPACITACION_PROGRAMADA).subscribe({
      next: () => { this.mensajes.mensajeCorrecto('Eliminado'); this.cargar(); },
      error: (e: any) => this.mensajes.mensajeError(e?.error?.message || 'No se pudo eliminar')
    });
  }

  cambiarEstado(registro: any, estado: string): void {
    this._servicio.actualizar(registro.ID_CAPACITACION_PROGRAMADA, { ESTADO: estado }).subscribe({
      next: () => this.cargar(),
      error: (e: any) => this.mensajes.mensajeError(e?.error?.message || 'No se pudo cambiar estado')
    });
  }

  onFechaCambio(): void {
    if (this.formulario.FECHA_PROGRAMADA) {
      const d = new Date(this.formulario.FECHA_PROGRAMADA + 'T00:00:00');
      this.formulario.MES  = d.getMonth() + 1;
      this.formulario.ANIO = d.getFullYear();
    }
  }

  // ── Importar Excel PAC ────────────────────────────────────────────
  abrirImportarPAC(): void { this.fileInputPAC.nativeElement.click(); }

  async onArchivoExcelPAC(event: any): Promise<void> {
    const file = event.target.files[0];
    if (!file) return;
    try {
      this.loading = true;
      const datos = await this._excel.leerExcel(event) as any[][];
      // Detectar fila de encabezados (fila 3 del Excel = índice 2)
      const filas = datos.slice(3).filter((f: any[]) => f[2] && String(f[2]).trim());
      let areaActual = '';
      const registros = filas.map((fila: any[]) => {
        if (fila[0]) areaActual = String(fila[0]).trim();
        const fechaTentativa = this.excelFechaToISO(fila[4]);
        const fechaEjecucion = this.excelFechaToISO(fila[5]);
        const horas = this.extraerHoras(fila[6]);
        return {
          AREA_RESPONSABLE: areaActual,
          DEPARTAMENTO: fila[1] ? String(fila[1]).trim() : null,
          TEMA: String(fila[2]).trim(),
          TIPO_CAPACITACION: fila[3] ? String(fila[3]).trim() : null,
          FECHA_PROGRAMADA: fechaTentativa,
          FECHA_EJECUCION: fechaEjecucion,
          DURACION_HORAS: horas,
          MODALIDAD: fila[8] ? String(fila[8]).trim() : null,
          RESPONSABLE: fila[9] ? String(fila[9]).trim() : '',
          CUPO: fila[10] ? Number(fila[10]) : 1,
          COSTO_UNITARIO: fila[11] ? Number(fila[11]) : 0,
          PRESUPUESTO: fila[12] ? Number(fila[12]) : 0,
          CUMPLIMIENTO: fila[13] ? String(fila[13]).trim() : null,
          ANIO: this.filtros.anio,
          MES: fechaTentativa ? new Date(fechaTentativa + 'T00:00:00').getMonth() + 1 : 1,
          ESTADO: 'Programada'
        };
      }).filter(r => r.TEMA);

      if (registros.length === 0) {
        this.mensajes.mensajeAdvertencia('No se encontraron filas válidas en el archivo');
        this.loading = false;
        return;
      }

      await lastValueFrom(this._servicio.importarMasivo(registros));
      this.mensajes.mensajeCorrecto(`${registros.length} capacitaciones importadas correctamente`);
      this.cargar();
    } catch (e: any) {
      this.mensajes.mensajeError(e?.error?.message || 'Error al importar el archivo');
      this.loading = false;
    }
    event.target.value = '';
  }

  // ── Exportar Excel PAC ────────────────────────────────────────────
  exportarPAC(): void {
    if (this.registros.length === 0) {
      this.mensajes.mensajeAdvertencia('No hay datos para exportar');
      return;
    }

    const wb = XLSX.utils.book_new();

    // Encabezado empresa
    const cabecera = [
      ['', '', 'COMPANY PCA MANTENIMIENTO INDUSTRIAL S.A', '', '', '', '', '', '', '', '', 'F-PC-PCA-003'],
      ['', '', `PLAN DE CAPACITACIÓN PRESUPUESTADO ${this.filtros.anio}`],
      ['ÁREA', 'DEPARTAMENTO', 'TEMA DE CAPACITACIÓN', 'INTERNA/EXTERNA/MIXTA', 'FECHA TENTATIVA', 'FECHA EJECUCIÓN', 'HORAS', 'DURACIÓN', 'MODALIDAD', 'RESPONSABLE', 'PARTICIPANTES', 'UNIDAD', 'TOTAL', 'CUMPLIMIENTO']
    ];

    let areaAnterior = '';
    const filas = this.registros.map(r => {
      const area = r.AREA_RESPONSABLE !== areaAnterior ? r.AREA_RESPONSABLE : '';
      areaAnterior = r.AREA_RESPONSABLE;
      return [
        area,
        r.DEPARTAMENTO || '',
        r.TEMA,
        r.TIPO_CAPACITACION || '',
        r.FECHA_PROGRAMADA || '',
        r.FECHA_EJECUCION || '',
        r.DURACION_HORAS ? `${r.DURACION_HORAS} HORAS` : '',
        '',
        r.MODALIDAD || '',
        r.RESPONSABLE,
        r.CUPO || '',
        r.COSTO_UNITARIO || 0,
        r.PRESUPUESTO || 0,
        r.CUMPLIMIENTO || ''
      ];
    });

    const wsData = [...cabecera, ...filas];
    const ws = XLSX.utils.aoa_to_sheet(wsData);

    ws['!cols'] = [
      { wch: 20 }, { wch: 18 }, { wch: 45 }, { wch: 20 },
      { wch: 15 }, { wch: 15 }, { wch: 12 }, { wch: 12 },
      { wch: 12 }, { wch: 18 }, { wch: 12 }, { wch: 10 },
      { wch: 10 }, { wch: 14 }
    ];

    XLSX.utils.book_append_sheet(wb, ws, `PAC ${this.filtros.anio}`);

    // Hoja Cumplimiento Legal si hay datos
    if (this.registrosCL.length > 0) {
      const encCL = [['Objetivo', 'Meta', 'PRIORIZACIÓN', 'ACTIVIDAD', 'PRESUPUESTO', 'RESPONSABLE', 'FECHA DE INICIO', 'FECHA DE TERMINO', 'INDICADORES DE MEDICIÓN', 'EVIDENCIA DE LA ACTIVIDAD']];
      const filasCL = this.registrosCL.map(r => [
        r.OBJETIVO, r.META || '', r.PRIORIZACION || '', r.ACTIVIDAD,
        r.PRESUPUESTO || 0, r.RESPONSABLE || '',
        r.FECHA_INICIO || '', r.FECHA_TERMINO || '',
        r.INDICADORES || '', r.EVIDENCIA || ''
      ]);
      const wsCL = XLSX.utils.aoa_to_sheet([...encCL, ...filasCL]);
      wsCL['!cols'] = [
        { wch: 40 }, { wch: 40 }, { wch: 12 }, { wch: 60 },
        { wch: 12 }, { wch: 30 }, { wch: 15 }, { wch: 15 },
        { wch: 40 }, { wch: 40 }
      ];
      XLSX.utils.book_append_sheet(wb, wsCL, 'CUMPLIMIENTO LEGAL');
    }

    XLSX.writeFile(wb, `PLAN_CAPACITACION_${this.filtros.anio}.xlsx`);
  }

  // ══════════════════════════════════════════════════════════════════
  // CUMPLIMIENTO LEGAL
  // ══════════════════════════════════════════════════════════════════

  cargarCumplimiento(): void {
    this.loadingCL = true;
    this._servicio.listarCumplimiento({ anio: this.filtros.anio }).subscribe({
      next: (resp: any) => { this.registrosCL = resp.data || []; this.loadingCL = false; },
      error: (e: any) => { this.mensajes.mensajeError(e?.error?.message || environment.mensajeError); this.loadingCL = false; }
    });
  }

  abrirCrearCL(): void {
    this.modoFormularioCL = 'crear';
    this.idEditandoCL = null;
    this.formularioCL = this.crearFormularioCL();
    this.formularioCL.ANIO = this.filtros.anio;
    this.mostrarModalCL = true;
  }

  abrirEditarCL(registro: any): void {
    this.modoFormularioCL = 'editar';
    this.idEditandoCL = registro.ID_CUMPLIMIENTO_LEGAL;
    this.formularioCL = { ...registro };
    this.mostrarModalCL = true;
  }

  cerrarModalCL(): void {
    this.mostrarModalCL = false;
    this.idEditandoCL = null;
    this.formularioCL = this.crearFormularioCL();
  }

  guardarCL(): void {
    if (!this.formularioCL.OBJETIVO?.trim()) { this.mensajes.mensajeAdvertencia('Ingrese el objetivo'); return; }
    if (!this.formularioCL.ACTIVIDAD?.trim()) { this.mensajes.mensajeAdvertencia('Ingrese la actividad'); return; }

    const payload = { ...this.formularioCL, PRESUPUESTO: Number(this.formularioCL.PRESUPUESTO || 0) };

    this.loadingCL = true;
    if (this.modoFormularioCL === 'crear') {
      this._servicio.crearCumplimiento(payload).subscribe({
        next: () => { this.mensajes.mensajeCorrecto('Actividad registrada'); this.cerrarModalCL(); this.cargarCumplimiento(); },
        error: (e: any) => { this.mensajes.mensajeError(e?.error?.message || 'No se pudo guardar'); this.loadingCL = false; }
      });
    } else if (this.idEditandoCL !== null) {
      this._servicio.actualizarCumplimiento(this.idEditandoCL, payload).subscribe({
        next: () => { this.mensajes.mensajeCorrecto('Actividad actualizada'); this.cerrarModalCL(); this.cargarCumplimiento(); },
        error: (e: any) => { this.mensajes.mensajeError(e?.error?.message || 'No se pudo actualizar'); this.loadingCL = false; }
      });
    }
  }

  async eliminarCL(registro: any): Promise<void> {
    const ok = await this.mensajes.mensajeConfirmacion('Eliminar actividad', `Se eliminara la actividad seleccionada`);
    if (!ok) return;
    this._servicio.eliminarCumplimiento(registro.ID_CUMPLIMIENTO_LEGAL).subscribe({
      next: () => { this.mensajes.mensajeCorrecto('Eliminado'); this.cargarCumplimiento(); },
      error: (e: any) => this.mensajes.mensajeError(e?.error?.message || 'No se pudo eliminar')
    });
  }

  // ── Importar Excel Cumplimiento Legal ────────────────────────────
  abrirImportarCL(): void { this.fileInputCL.nativeElement.click(); }

  async onArchivoExcelCL(event: any): Promise<void> {
    const file = event.target.files[0];
    if (!file) return;
    try {
      this.loadingCL = true;
      // Leer el archivo directamente con XLSX para acceder a la hoja correcta
      const datos: any[][] = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsBinaryString(file);
        reader.onload = () => {
          const wb = XLSX.read(reader.result, { type: 'binary' });
          // Buscar hoja "CUMPLIMIENTO LEGAL", si no existe usar la segunda o la primera
          const nombre = wb.SheetNames.find(n => n.toUpperCase().includes('CUMPLIMIENTO'))
            ?? wb.SheetNames[1]
            ?? wb.SheetNames[0];
          const rows = XLSX.utils.sheet_to_json<any[]>(wb.Sheets[nombre], { header: 1, defval: '' });
          resolve(rows as any[][]);
        };
        reader.onerror = reject;
      });

      // Buscar fila de encabezado (la que contiene "ACTIVIDAD" en alguna celda)
      let headerIdx = 0;
      for (let i = 0; i < Math.min(datos.length, 15); i++) {
        if ((datos[i] as any[]).some(c => String(c ?? '').toUpperCase().trim() === 'ACTIVIDAD')) {
          headerIdx = i;
          break;
        }
      }

      // Palabras reservadas que indican fila de encabezado o plantilla
      const RESERVADAS = new Set(['ACTIVIDAD', 'RESPONSABLE', 'OBJETIVO', 'META', 'PRESUPUESTO', 'INDICADORES', 'EVIDENCIA']);

      const filas = datos.slice(headerIdx + 1).filter((f: any[]) => {
        const objetivo  = String(f[0] ?? '').trim();
        const actividad = String(f[3] ?? '').trim();
        if (!objetivo || !actividad) return false;
        // Descartar filas plantilla donde la celda de actividad es el nombre de la columna
        if (RESERVADAS.has(actividad.toUpperCase())) return false;
        return true;
      });

      const registros = filas.map((fila: any[]) => ({
        ANIO: this.filtros.anio,
        OBJETIVO: String(fila[0] || '').trim(),
        META: fila[1] ? String(fila[1]).trim() : null,
        PRIORIZACION: fila[2] ? Number(fila[2]) : null,
        ACTIVIDAD: String(fila[3] || '').trim(),
        PRESUPUESTO: fila[4] ? Number(fila[4]) : 0,
        RESPONSABLE: fila[5] ? String(fila[5]).trim() : null,
        FECHA_INICIO: this.excelFechaToISO(fila[6]),
        FECHA_TERMINO: this.excelFechaToISO(fila[7]),
        INDICADORES: fila[8] ? String(fila[8]).trim() : null,
        EVIDENCIA: fila[9] ? String(fila[9]).trim() : null
      }));

      if (registros.length === 0) {
        this.mensajes.mensajeAdvertencia('No se encontraron filas válidas en la hoja de Cumplimiento Legal');
        this.loadingCL = false;
        event.target.value = '';
        return;
      }
      const resp: any = await lastValueFrom(this._servicio.importarCumplimiento(registros));
      const creados     = resp?.creados     ?? registros.length;
      const actualizados = resp?.actualizados ?? 0;
      this.mensajes.mensajeCorrecto(
        actualizados > 0
          ? `${creados} nuevas, ${actualizados} actualizadas`
          : `${creados} actividades importadas`
      );
      this.cargarCumplimiento();
    } catch (e: any) {
      this.mensajes.mensajeError(e?.error?.message || 'Error al importar');
      this.loadingCL = false;
    }
    event.target.value = '';
  }

  // ══════════════════════════════════════════════════════════════════
  // Helpers compartidos
  // ══════════════════════════════════════════════════════════════════

  nombreMes(mes: number): string {
    return this.mesesOpciones.find(m => m.value === Number(mes))?.label || '-';
  }

  claseEstado(estado: string): string {
    const map: Record<string, string> = {
      'Ejecutada':    'bg-emerald-100 text-emerald-700 border border-emerald-200',
      'Reprogramada': 'bg-amber-100 text-amber-700 border border-amber-200',
      'Cancelada':    'bg-red-100 text-red-700 border border-red-200',
    };
    return map[estado] ?? 'bg-blue-100 text-blue-700 border border-blue-200';
  }

  claseEstadoCL(estado: string): string {
    const map: Record<string, string> = {
      'Completado': 'bg-emerald-100 text-emerald-700',
      'En proceso': 'bg-amber-100 text-amber-700',
      'Cancelado':  'bg-red-100 text-red-700',
    };
    return map[estado] ?? 'bg-gray-100 text-gray-600';
  }

  private excelFechaToISO(valor: any): string | null {
    if (!valor) return null;
    if (typeof valor === 'number') {
      const date = new Date((valor - 25569) * 86400 * 1000);
      return date.toISOString().substring(0, 10);
    }
    const s = String(valor).trim();
    if (s.match(/^\d{4}-\d{2}-\d{2}$/)) return s;
    return null;
  }

  private extraerHoras(valor: any): number {
    if (!valor) return 1;
    const s = String(valor);
    const match = s.match(/\d+/);
    return match ? Number(match[0]) : 1;
  }

  private calcularTotales(): void {
    this._servicio.listar({ anio: this.filtros.anio }).subscribe({
      next: (resp: any) => {
        const todos = resp.data || [];
        this.totalPlanificadas = todos.length;
        this.totalEjecutadas   = todos.filter((i: any) => i.ESTADO === 'Ejecutada').length;
        this.totalPendientes   = todos.filter((i: any) => i.ESTADO === 'Programada' || i.ESTADO === 'Reprogramada').length;
        this.presupuestoTotal  = todos.reduce((s: number, i: any) => s + Number(i.PRESUPUESTO || 0), 0);
      }
    });
  }

  private validar(): boolean {
    if (!this.formulario.TEMA?.trim())            { this.mensajes.mensajeAdvertencia('Ingrese el tema'); return false; }
    if (!this.formulario.AREA_RESPONSABLE?.trim()) { this.mensajes.mensajeAdvertencia('Ingrese el área'); return false; }
    if (!this.formulario.RESPONSABLE?.trim())      { this.mensajes.mensajeAdvertencia('Ingrese el responsable'); return false; }
    if (!this.formulario.FECHA_PROGRAMADA)         { this.mensajes.mensajeAdvertencia('Ingrese la fecha programada'); return false; }
    return true;
  }

  private crearFormulario(): any {
    return {
      ANIO: new Date().getFullYear(), MES: new Date().getMonth() + 1,
      TEMA: '', OBJETIVO: '',
      AREA_RESPONSABLE: '', DEPARTAMENTO: '', RESPONSABLE: '',
      MODALIDAD: 'Presencial', TIPO: 'Obligatoria',
      TIPO_CAPACITACION: 'Externa',
      FECHA_PROGRAMADA: '', FECHA_EJECUCION: '',
      DURACION_HORAS: 1, CUPO: 1,
      PRESUPUESTO: 0, COSTO_UNITARIO: 0,
      ESTADO: 'Programada', CUMPLIMIENTO: '', OBSERVACION: ''
    };
  }

  private crearFormularioCL(): any {
    return {
      ANIO: new Date().getFullYear(),
      OBJETIVO: '', META: '', PRIORIZACION: null,
      ACTIVIDAD: '', PRESUPUESTO: 0, RESPONSABLE: '',
      FECHA_INICIO: '', FECHA_TERMINO: '',
      INDICADORES: '', EVIDENCIA: '', ESTADO: 'Pendiente'
    };
  }
}
