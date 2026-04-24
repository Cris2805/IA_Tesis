import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { lastValueFrom } from 'rxjs';
import * as XLSX from 'xlsx';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { MatricesService } from 'src/app/core/services/matrices/matrices.service';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-planilla-aportes',
  standalone: true,
  imports: [CommonModule, FormsModule, NgSelectModule, ButtonComponent],
  templateUrl: './planilla-aportes.component.html',
  styles: ``
})
export class PlanillaAportesComponent implements OnInit {
  public loading = false;
  public cargandoExcel = false;
  public isModalOpen = false;
  public isEditing = false;

  public data: any[] = [];
  public totalRegistros = 0;
  public currentPage = 1;
  public itemsPerPage = 100;
  public totalPages = 0;
  public readonly pageSizeOptions = [50, 100, 200, 500];

  public periodosOpciones: string[] = [];
  public estadosOpciones: string[] = [];
  public hojasOpciones: string[] = [];
  public empleadosOpciones: any[] = [];

  public filtros = {
    palabra: null as string | null,
    periodo: null as string | null,
    estadoPlanilla: null as string | null,
    hoja: null as string | null
  };

  public resumen = {
    totalRegistros: 0,
    totalAporte: 0,
    totalPatronal: 0,
    totalIndividual: 0,
    totalEmpleados: 0,
    ultimaCarga: null as string | null
  };

  public archivoNombre = '';
  public registrosImportacion: any[] = [];
  public hojasDetectadas: string[] = [];
  public periodosDetectados: string[] = [];
  public hojasPlanillaEncontradas: string[] = [];
  public formManual: any = this.obtenerFormularioBase();

  constructor(
    private mensajes: Mensajes,
    private matricesService: MatricesService,
    private excelService: ExcelService
  ) {}

  async ngOnInit() {
    await this.obtenerResumen();
    await this.cargarOpcionesEmpleados();
    await this.obtenerDatos();
  }

  async obtenerDatos() {
    try {
      this.loading = true;
      const payload = this.obtenerPayloadBusqueda();
      const [response, responseCount] = await Promise.all([
        lastValueFrom(this.matricesService.obtenerPlanillaAportes(payload)),
        lastValueFrom(this.matricesService.contarPlanillaAportes(payload))
      ]);

      this.data = (response as any).data || [];
      this.totalRegistros = (responseCount as any).data || 0;
      this.totalPages = Math.max(1, Math.ceil(this.totalRegistros / this.itemsPerPage));
    } catch (e: any) {
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    } finally {
      this.loading = false;
    }
  }

  async obtenerResumen() {
    try {
      const response = await lastValueFrom(
        this.matricesService.obtenerResumenPlanillaAportes(this.obtenerPayloadBusqueda())
      );
      const data = (response as any).data || {};
      this.periodosOpciones = data.periodos || [];
      this.estadosOpciones = data.estadosPlanilla || [];
      this.hojasOpciones = data.hojas || [];
      this.resumen = {
        totalRegistros: data.totalRegistros || 0,
        totalAporte: data.totalAporte || 0,
        totalPatronal: data.totalPatronal || 0,
        totalIndividual: data.totalIndividual || 0,
        totalEmpleados: data.totalEmpleados || 0,
        ultimaCarga: data.ultimaCarga || null
      };
    } catch (e: any) {
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }

  async cargarOpcionesEmpleados() {
    try {
      const payload = {
        palabra: '',
        periodo: this.filtros.periodo,
        estadoPlanilla: this.filtros.estadoPlanilla,
        hoja: this.filtros.hoja,
        numeroPagina: 0,
        tamanioLote: Math.max(this.resumen.totalRegistros || this.totalRegistros || 1, 1)
      };

      const response = await lastValueFrom(this.matricesService.obtenerPlanillaAportes(payload));
      const rows = (response as any).data || [];
      const mapa = new Map<string, any>();

      rows.forEach((item: any) => {
        const cedula = String(item.CEDULA || '').trim();
        const nombre = String(item.NOMBRE || '').trim();
        if (!cedula) {
          return;
        }

        if (!mapa.has(cedula)) {
          mapa.set(cedula, {
            value: cedula,
            label: nombre ? `${nombre} - ${cedula}` : cedula
          });
        }
      });

      this.empleadosOpciones = Array.from(mapa.values()).sort((a, b) => a.label.localeCompare(b.label));
    } catch {
      this.empleadosOpciones = [];
    }
  }

  async onExcelSeleccionado(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    try {
      this.cargandoExcel = true;
      this.archivoNombre = file.name;
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, {
        type: 'array',
        cellDates: false,
        cellNF: false,
        cellText: true
      });
      const hojasPlanilla = workbook.SheetNames.filter((sheetName) =>
        this.normalizarTexto(sheetName).includes('planilla')
      );

      this.hojasPlanillaEncontradas = hojasPlanilla;
      if (!hojasPlanilla.length) {
        this.reiniciarCargaTemporal();
        this.archivoNombre = file.name;
        this.mensajes.mensajeError('El archivo no contiene una hoja llamada Planilla o Planillas.');
        return;
      }

      const hojasAProcesar = hojasPlanilla;

      const filas = hojasAProcesar.flatMap((sheetName) => {
        const sheet = workbook.Sheets[sheetName];
        return this.extraerFilasPlanilla(sheet, sheetName);
      });

      if (!filas.length) {
        this.reiniciarCargaTemporal();
        this.mensajes.mensajeError('No se encontraron filas validas en la hoja Planilla.');
        return;
      }

      this.registrosImportacion = filas;
      this.hojasDetectadas = [...new Set(filas.map((row) => row.hojaOrigen))].sort();
      this.periodosDetectados = [...new Set(filas.map((row) => row.periodo).filter(Boolean))].sort((a, b) =>
        this.ordenarPeriodos(b, a)
      );
      this.mensajes.mensajeCorrecto(`Archivo leido correctamente. ${filas.length} filas listas para cargar.`);
    } catch (e) {
      console.error(e);
      this.reiniciarCargaTemporal();
      this.mensajes.mensajeError('No se pudo leer el archivo Excel.');
    } finally {
      this.cargandoExcel = false;
      input.value = '';
    }
  }

  async cargarPlanilla() {
    if (!this.registrosImportacion.length) {
      this.mensajes.mensajeError('Primero debe seleccionar un archivo Excel valido.');
      return;
    }

    try {
      this.loading = true;
      const response = await lastValueFrom(
        this.matricesService.cargarPlanillaAportes({
          rows: this.registrosImportacion,
          hojas: this.hojasDetectadas,
          periodos: this.periodosDetectados
        })
      );

      this.mensajes.mensajeCorrecto((response as any).message || 'Planilla cargada correctamente');
      this.reiniciarCargaTemporal();
      await this.obtenerResumen();
      await this.obtenerDatos();
    } catch (e: any) {
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    } finally {
      this.loading = false;
    }
  }

  async exportarActual() {
    if (!this.totalRegistros) {
      this.mensajes.mensajeError('No hay registros para exportar.');
      return;
    }

    try {
      this.loading = true;
      const payloadExportacion = {
        ...this.obtenerPayloadBusqueda(),
        numeroPagina: 0,
        tamanioLote: Math.max(this.totalRegistros, 1)
      };

      const response = await lastValueFrom(this.matricesService.obtenerPlanillaAportes(payloadExportacion));
      const registros = (response as any).data || [];

      const exportData = registros.map((item: any) => this.mapearFilaExportacion(item));

      await this.excelService.exportAsExcelFileWithStyle(exportData, 'Planilla_Aportes', 'PLANILLA');
      this.mensajes.mensajeCorrecto('Exportacion generada correctamente.');
    } catch {
      this.mensajes.mensajeError('No se pudo exportar la informacion.');
    } finally {
      this.loading = false;
    }
  }

  abrirModalNuevo() {
    this.isEditing = false;
    this.formManual = this.obtenerFormularioBase();
    this.isModalOpen = true;
  }

  abrirModalEditar(item: any) {
    this.isEditing = true;
    this.formManual = {
      id: item.ID_PLANILLA_APORTE,
      periodo: item.PERIODO || '',
      estadoPlanilla: item.ESTADO_PLANILLA || '',
      subTipo: item.SUB_TIPO || '',
      cedula: item.CEDULA || '',
      nombre: item.NOMBRE || '',
      regimenTrabajo: item.REGIMEN_TRABAJO || '',
      novedad: item.NOVEDAD || '',
      sueldo: item.SUELDO,
      dias: item.DIAS,
      patronal: item.PATRONAL,
      individual: item.INDIVIDUAL,
      aporteAdicional: item.APORTE_ADICIONAL,
      cesantia: item.CESANTIA,
      porcentajeCcc: item.PORCENTAJE_CCC,
      valorCcc: item.VALOR_CCC,
      totalAporte: item.TOTAL_APORTE,
      adicionalTiempoParcial: item.ADICIONAL_TIEMPO_PARCIAL,
      justificacionPago: item.JUSTIFICACION_PAGO || '',
      marcadoPlanilla: item.MARCADO_PLANILLA || '',
      hojaOrigen: item.HOJA_ORIGEN || 'MANUAL'
    };
    this.isModalOpen = true;
  }

  cerrarModal() {
    this.isModalOpen = false;
    this.isEditing = false;
    this.formManual = this.obtenerFormularioBase();
  }

  async guardarManual() {
    if (!this.formManual.periodo || !this.formManual.nombre) {
      this.mensajes.mensajeError('Periodo y nombre son obligatorios.');
      return;
    }

    const payload = {
      periodo: this.formManual.periodo,
      estadoPlanilla: this.formManual.estadoPlanilla,
      subTipo: this.formManual.subTipo,
      cedula: this.formManual.cedula,
      nombre: this.formManual.nombre,
      regimenTrabajo: this.formManual.regimenTrabajo,
      novedad: this.formManual.novedad,
      sueldo: this.formManual.sueldo,
      dias: this.formManual.dias,
      patronal: this.formManual.patronal,
      individual: this.formManual.individual,
      aporteAdicional: this.formManual.aporteAdicional,
      cesantia: this.formManual.cesantia,
      porcentajeCcc: this.formManual.porcentajeCcc,
      valorCcc: this.formManual.valorCcc,
      totalAporte: this.formManual.totalAporte,
      adicionalTiempoParcial: this.formManual.adicionalTiempoParcial,
      justificacionPago: this.formManual.justificacionPago,
      marcadoPlanilla: this.formManual.marcadoPlanilla,
      hojaOrigen: this.formManual.hojaOrigen || 'MANUAL'
    };

    try {
      this.loading = true;
      if (this.isEditing && this.formManual.id) {
        await lastValueFrom(this.matricesService.actualizarPlanillaAporte(this.formManual.id, payload));
        this.mensajes.mensajeCorrecto('Registro actualizado correctamente.');
      } else {
        await lastValueFrom(this.matricesService.crearPlanillaAporte(payload));
        this.mensajes.mensajeCorrecto('Registro creado correctamente.');
      }
      this.cerrarModal();
      await this.obtenerResumen();
      await this.obtenerDatos();
    } catch (e: any) {
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    } finally {
      this.loading = false;
    }
  }

  async eliminarRegistro(item: any) {
    if (!item?.ID_PLANILLA_APORTE) {
      return;
    }

    try {
      this.loading = true;
      await lastValueFrom(this.matricesService.eliminarPlanillaAporte(item.ID_PLANILLA_APORTE));
      this.mensajes.mensajeCorrecto('Registro eliminado correctamente.');
      await this.obtenerResumen();
      await this.obtenerDatos();
    } catch (e: any) {
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    } finally {
      this.loading = false;
    }
  }

  async ejecutarBusqueda() {
    this.currentPage = 1;
    await this.obtenerResumen();
    await this.cargarOpcionesEmpleados();
    await this.obtenerDatos();
  }

  async limpiarFiltros() {
    this.filtros = {
      palabra: null,
      periodo: null,
      estadoPlanilla: null,
      hoja: null
    };
    this.currentPage = 1;
    await this.obtenerResumen();
    await this.cargarOpcionesEmpleados();
    await this.obtenerDatos();
  }

  async previousPage() {
    if (this.currentPage <= 1) {
      return;
    }
    this.currentPage--;
    await this.obtenerDatos();
  }

  async nextPage() {
    if (this.currentPage >= this.totalPages) {
      return;
    }
    this.currentPage++;
    await this.obtenerDatos();
  }

  async cambiarTamanioPagina() {
    this.currentPage = 1;
    await this.obtenerDatos();
  }

  private obtenerPayloadBusqueda() {
    return {
      palabra: this.filtros.palabra?.trim() || '',
      periodo: this.filtros.periodo,
      estadoPlanilla: this.filtros.estadoPlanilla,
      hoja: this.filtros.hoja,
      numeroPagina: this.currentPage - 1,
      tamanioLote: this.itemsPerPage
    };
  }

  private mapearFilaExportacion(item: any) {
    return {
      Periodo: item.PERIODO ?? '',
      Estado: item.ESTADO_PLANILLA ?? '',
      'Sub Tipo': item.SUB_TIPO ?? '',
      'Cédula': item.CEDULA ?? '',
      Nombre: item.NOMBRE ?? '',
      'R. Trabajo': item.REGIMEN_TRABAJO ?? '',
      Novedad: item.NOVEDAD ?? '',
      Sueldo: item.SUELDO ?? '',
      'Días': item.DIAS ?? '',
      Patronal: item.PATRONAL ?? '',
      Individual: item.INDIVIDUAL ?? '',
      'Aporte Adicional': item.APORTE_ADICIONAL ?? '',
      'Cesantía': item.CESANTIA ?? '',
      '% CCC': item.PORCENTAJE_CCC ?? '',
      'Valor CCC': item.VALOR_CCC ?? '',
      'Total Aporte': item.TOTAL_APORTE ?? '',
      'Adicional Tiempo Parcial': item.ADICIONAL_TIEMPO_PARCIAL ?? '',
      'Justificación Pago': item.JUSTIFICACION_PAGO ?? '',
      'Marcado Planilla': item.MARCADO_PLANILLA ?? ''
    };
  }

  private extraerFilasPlanilla(sheet: XLSX.WorkSheet, sheetName: string): any[] {
    const matriz = XLSX.utils.sheet_to_json<any[]>(sheet, {
      header: 1,
      defval: '',
      raw: false,
      blankrows: false
    });

    const headerIndex = this.detectarFilaEncabezado(matriz);
    if (headerIndex < 0) {
      return [];
    }

    const headers = (matriz[headerIndex] || []).map((cell) => this.normalizarTexto(cell));
    const dataRows = matriz.slice(headerIndex + 1);
    const filas: any[] = [];
    let ultimoPeriodo = '';
    let ultimoEstado = '';
    let ultimoSubTipo = '';

    for (const cells of dataRows) {
      const fila = this.convertirFilaDesdeMatriz(headers, cells || [], sheetName);
      if (!fila) {
        continue;
      }

      if (!fila.periodo && ultimoPeriodo) {
        fila.periodo = ultimoPeriodo;
      }
      if (!fila.estadoPlanilla && ultimoEstado) {
        fila.estadoPlanilla = ultimoEstado;
      }
      if (!fila.subTipo && ultimoSubTipo) {
        fila.subTipo = ultimoSubTipo;
      }

      if (fila.periodo) {
        ultimoPeriodo = fila.periodo;
      }
      if (fila.estadoPlanilla) {
        ultimoEstado = fila.estadoPlanilla;
      }
      if (fila.subTipo) {
        ultimoSubTipo = fila.subTipo;
      }

      filas.push(fila);
    }

    return filas;
  }

  private detectarFilaEncabezado(matriz: any[][]): number {
    const encabezadosEsperados = ['periodo', 'estado', 'cedula', 'nombre'];

    return matriz.findIndex((fila) => {
      const valores = (fila || []).map((cell) => this.normalizarTexto(cell));
      return encabezadosEsperados.every((campo) =>
        valores.some((valor) => valor.includes(campo))
      );
    });
  }

  private ordenarPeriodos(a: string, b: string): number {
    const valorA = this.periodoParaFecha(a);
    const valorB = this.periodoParaFecha(b);

    if (valorA !== null && valorB !== null) {
      return valorA - valorB;
    }

    return String(a || '').localeCompare(String(b || ''));
  }

  private periodoParaFecha(periodo: string): number | null {
    const texto = this.normalizarTexto(periodo);
    const match = texto.match(/^([a-z]{3})[-/ ]?(\d{2,4})$/);
    if (!match) {
      return null;
    }

    const meses: Record<string, number> = {
      ene: 0, jan: 0,
      feb: 1,
      mar: 2,
      abr: 3, apr: 3,
      may: 4,
      jun: 5,
      jul: 6,
      ago: 7, aug: 7,
      sep: 8,
      oct: 9,
      nov: 10,
      dic: 11, dec: 11
    };

    const mes = meses[match[1]];
    if (mes === undefined) {
      return null;
    }

    let anio = Number(match[2]);
    if (!Number.isFinite(anio)) {
      return null;
    }

    if (anio < 100) {
      anio += 2000;
    }

    return new Date(anio, mes, 1).getTime();
  }

  private convertirFilaDesdeMatriz(headers: string[], cells: any[], sheetName: string): any | null {
    const rowObject = headers.reduce((acc, header, index) => {
      if (!header) {
        return acc;
      }
      acc[header] = cells[index] ?? '';
      return acc;
    }, {} as Record<string, any>);

    return this.normalizarFilaExcel(rowObject, sheetName);
  }

  private normalizarFilaExcel(row: Record<string, any>, sheetName: string): any | null {
    const normalizedRow = Object.entries(row).reduce((acc, [key, value]) => {
      acc[this.normalizarTexto(key)] = value;
      return acc;
    }, {} as Record<string, any>);

    const fila: any = {
      periodo: this.toText(this.obtenerValor(normalizedRow, ['periodo'])),
      estadoPlanilla: this.toText(this.obtenerValor(normalizedRow, ['estado'])),
      subTipo: this.toText(this.obtenerValor(normalizedRow, ['sub tipo', 'subtipo'])),
      cedula: this.toText(this.obtenerValor(normalizedRow, ['cedula'])),
      nombre: this.toText(this.obtenerValor(normalizedRow, ['nombre'])),
      regimenTrabajo: this.toText(this.obtenerValor(normalizedRow, ['r trabajo', 'r trabajo ', 'rtrabajo'])),
      novedad: this.toText(this.obtenerValor(normalizedRow, ['novedad'])),
      sueldo: this.toNumber(this.obtenerValor(normalizedRow, ['sueldo'])),
      dias: this.toNumber(this.obtenerValor(normalizedRow, ['dias'])),
      patronal: this.toNumber(this.obtenerValor(normalizedRow, ['patronal'])),
      individual: this.toNumber(this.obtenerValor(normalizedRow, ['individual'])),
      aporteAdicional: this.toNumber(this.obtenerValor(normalizedRow, ['aporte adicional', 'aporte adicional adic'])),
      cesantia: this.toNumber(this.obtenerValor(normalizedRow, ['cesantia'])),
      porcentajeCcc: this.toNumber(this.obtenerValor(normalizedRow, ['% ccc', 'ccc'])),
      valorCcc: this.toNumber(this.obtenerValor(normalizedRow, ['valor ccc'])),
      totalAporte: this.toNumber(this.obtenerValor(normalizedRow, ['total aporte'])),
      adicionalTiempoParcial: this.toNumber(this.obtenerValor(normalizedRow, ['adicional tiempo parcial', 'adicional tiempo parcial tiempo parcial'])),
      justificacionPago: this.toText(this.obtenerValor(normalizedRow, ['justificacion pago'])),
      marcadoPlanilla: this.toText(this.obtenerValor(normalizedRow, ['marcado planilla'])),
      hojaOrigen: sheetName
    };

    if (!fila.periodo && !fila.cedula && !fila.nombre) {
      return null;
    }

    if (
      this.normalizarTexto(fila.periodo) === 'periodo' &&
      this.normalizarTexto(fila.estadoPlanilla) === 'estado' &&
      this.normalizarTexto(fila.cedula) === 'cedula'
    ) {
      return null;
    }

    const tieneValoresPlanilla = [
      fila.sueldo,
      fila.patronal,
      fila.individual,
      fila.totalAporte,
      fila.valorCcc
    ].some((value) => value !== null);

    if (!fila.cedula && !fila.nombre && !tieneValoresPlanilla) {
      return null;
    }

    return fila;
  }

  private obtenerValor(row: Record<string, any>, aliases: string[]) {
    const keys = aliases.map((alias) => this.normalizarTexto(alias));
    for (const key of keys) {
      if (Object.prototype.hasOwnProperty.call(row, key)) {
        return row[key];
      }
    }
    return '';
  }

  private normalizarTexto(value: any): string {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\./g, '')
      .replace(/\n/g, ' ')
      .replace(/\r/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  private toText(value: any): string {
    if (value === null || value === undefined) {
      return '';
    }

    if (typeof value === 'number') {
      return value.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 10 }).trim();
    }

    return String(value).trim();
  }

  private toNumber(value: any): number | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }

    if (typeof value === 'number') {
      return Number.isFinite(value) ? value : null;
    }

    const cleaned = String(value)
      .replace(/\s/g, '')
      .replace(/,/g, '');

    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private reiniciarCargaTemporal() {
    this.archivoNombre = '';
    this.registrosImportacion = [];
    this.hojasDetectadas = [];
    this.periodosDetectados = [];
    this.hojasPlanillaEncontradas = [];
  }

  private obtenerFormularioBase() {
    return {
      id: null,
      periodo: '',
      estadoPlanilla: '',
      subTipo: '',
      cedula: '',
      nombre: '',
      regimenTrabajo: '',
      novedad: '',
      sueldo: null,
      dias: null,
      patronal: null,
      individual: null,
      aporteAdicional: null,
      cesantia: null,
      porcentajeCcc: null,
      valorCcc: null,
      totalAporte: null,
      adicionalTiempoParcial: null,
      justificacionPago: '',
      marcadoPlanilla: '',
      hojaOrigen: 'MANUAL'
    };
  }
}
