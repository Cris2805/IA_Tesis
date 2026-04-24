import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { NgSelectModule } from '@ng-select/ng-select';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { AsistenciaService } from 'src/app/core/services/asistencia/asistencia.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-listado-marcaciones',
  standalone: true,
  imports: [FormsModule, AngularSvgIconModule, CommonModule, ButtonComponent, NgSelectModule],
  templateUrl: './listado-marcaciones.component.html',
  styles: ``
})
export class ListadoMarcacionesComponent implements OnInit {

  public loading = false;
  public busqueda: EntidadBusqueda = new EntidadBusqueda();
  public maximo = 0;
  public currentPage = 1;
  public totalPages = 0;
  public dataReporte: any[] = [];

  // Resumen
  public totalJornadas = 0;
  public jornadasCompletas = 0;
  public jornadasIncompletas = 0;

  public usuariosActivos: any[] = [];
  public areas: any[] = [];
  public filtros = {
    idUsuario: null as number | null,
    idArea: null as number | null,
    origen: '',
    fechaInicio: '',
    fechaFin: ''
  };

  constructor(
    private mensajes: Mensajes,
    private _servicioAsistencia: AsistenciaService,
    private _servicioUsuario: UsuarioService,
    private _servicioExcel: ExcelService
  ) { }

  async ngOnInit() {
    this.busqueda.tamanioLote = 10;
    const hoy = new Date();
    this.filtros.fechaInicio = this.fmtFecha(new Date(hoy.getFullYear(), hoy.getMonth(), 1));
    this.filtros.fechaFin = this.fmtFecha(hoy);
    await Promise.all([this.obtenerUsuariosActivos(), this.obtenerAreas(), this.obtenerReporte()]);
  }

  fmtFecha(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  async obtenerUsuariosActivos() {
    try {
      const r = await lastValueFrom(this._servicioUsuario.obtenerUsuariosActivos());
      this.usuariosActivos = r.data || [];
    } catch (e: any) {
      this.mensajes.mensajeError('Error al cargar usuarios');
    }
  }

  async obtenerAreas() {
    try {
      const r = await lastValueFrom(this._servicioUsuario.obtenerAreas());
      this.areas = r.data || [];
    } catch (e: any) {
      // No bloquear si falla
    }
  }

  async obtenerReporte() {
    try {
      this.loading = true;
      this.dataReporte = [];

      const params = {
        ...this.busqueda,
        idUsuario: this.filtros.idUsuario,
        idArea: this.filtros.idArea,
        origen: this.filtros.origen || null,
        fechaDesde: this.filtros.fechaInicio,
        fechaHasta: this.filtros.fechaFin
      };

      const resp = await lastValueFrom(this._servicioAsistencia.obtenerReporteAgrupado(params));
      const r = resp as any;

      this.dataReporte = r.data || [];
      this.maximo = r.total || 0;
      this.totalPages = Math.ceil(this.maximo / this.busqueda.tamanioLote);
      this.totalJornadas = r.total || 0;
      this.jornadasCompletas = r.completas || 0;
      this.jornadasIncompletas = r.incompletas || 0;

      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }

  get pctCompletas(): number {
    return this.totalJornadas > 0 ? Math.round((this.jornadasCompletas / this.totalJornadas) * 100) : 0;
  }

  get pctIncompletas(): number {
    return this.totalJornadas > 0 ? Math.round((this.jornadasIncompletas / this.totalJornadas) * 100) : 0;
  }

  toDisplayDate(val: string): string {
    if (!val || val.length < 10) return val;
    const [y, m, d] = val.split('-');
    return `${d}/${m}/${y}`;
  }

  onPickerChange(event: Event, campo: 'fechaInicio' | 'fechaFin') {
    const val = (event.target as HTMLInputElement).value;
    if (val) {
      this.filtros[campo] = val;
      this.ejecutarBusqueda();
    }
  }

  ejecutarBusqueda() {
    this.currentPage = 1;
    this.busqueda.numeroPagina = 0;
    this.obtenerReporte();
  }

  filtrarOrigen(origen: string) {
    this.filtros.origen = origen;
    this.ejecutarBusqueda();
  }

  limpiarFiltros() {
    this.filtros = {
      idUsuario: null,
      idArea: null,
      origen: '',
      fechaInicio: this.fmtFecha(new Date(new Date().getFullYear(), new Date().getMonth(), 1)),
      fechaFin: this.fmtFecha(new Date())
    };
    this.ejecutarBusqueda();
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina = this.currentPage - 1;
      this.obtenerReporte();
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina = this.currentPage - 1;
      this.obtenerReporte();
    }
  }

  async exportarExcel() {
    try {
      this.loading = true;

      const params = {
        numeroPagina: 0,
        tamanioLote: this.maximo > 0 ? this.maximo : 9999,
        palabra: '',
        idUsuario: this.filtros.idUsuario,
        idArea: this.filtros.idArea,
        origen: this.filtros.origen || null,
        fechaDesde: this.filtros.fechaInicio,
        fechaHasta: this.filtros.fechaFin
      };

      const resp = await lastValueFrom(this._servicioAsistencia.obtenerReporteAgrupado(params));
      const datos = (resp as any).data || [];

      const datosExcel = datos.map((item: any, i: number) => ({
        'Nro': i + 1,
        'Cédula': item.CEDULA,
        'Nombre Completo': item.NOMBRE_COMPLETO,
        'Área': item.AREA || '--',
        'Fecha': item.FECHA_DISPLAY,
        'Día': item.DIA,
        'Origen': item.ORIGEN,
        'Hora Entrada': item.HORA_ENTRADA || '--',
        'Salida Almuerzo': item.SALIDA_ALMUERZO || '--',
        'Entrada Almuerzo': item.ENTRADA_ALMUERZO || '--',
        'Hora Salida': item.HORA_SALIDA || '--',
        'Tiempo Total': item.TIEMPO_TOTAL || '--'
      }));

      await this._servicioExcel.exportAsExcelFileWithStyle(
        datosExcel,
        `Reporte_Marcaciones_${new Date().toISOString().split('T')[0]}`,
        'Marcaciones'
      );

      this.loading = false;
      this.mensajes.mensajeCorrecto('Excel exportado exitosamente');
    } catch (e: any) {
      this.loading = false;
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }
}
