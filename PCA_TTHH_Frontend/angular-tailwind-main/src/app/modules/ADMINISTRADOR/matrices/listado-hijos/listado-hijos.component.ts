import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';

@Component({
  selector: 'app-listado-hijos',
  standalone: true,
  imports: [FormsModule, CommonModule, ButtonComponent, BarraCargaComponent],
  templateUrl: './listado-hijos.component.html',
  styles: ``
})
export class ListadoHijosComponent implements OnInit {

  public loading: boolean = false;
  public data: any[] = [];
  public palabra: string = '';
  public filtroEdad: string = 'todos';
  public edadLimite: number = 18;

  // Paginacion
  public currentPage: number = 1;
  public itemsPerPage: number = 10;
  public totalPages: number = 0;
  public totalRegistros: number = 0;

  constructor(
    private _servicioUsuario: UsuarioService,
    private _servicioExcel: ExcelService,
    private mensajes: Mensajes
  ) {}

  ngOnInit(): void {
    this.obtenerHijos();
  }

  async obtenerHijos() {
    try {
      this.loading = true;
      this.data = [];
      const offset = (this.currentPage - 1);
      const busqueda = {
        palabra: this.palabra,
        tamanioLote: this.itemsPerPage,
        numeroPagina: offset,
        filtroEdad: this.filtroEdad,
        edadLimite: this.edadLimite
      };

      let response = await lastValueFrom(this._servicioUsuario.obtenerHijosFamiliares(busqueda));
      this.data = response.data;

      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalHijosFamiliares(busqueda));
      this.totalRegistros = response2.data;
      this.totalPages = Math.ceil(this.totalRegistros / this.itemsPerPage);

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

  calcularEdad(fechaNacimiento: string): string {
    if (!fechaNacimiento) return '-';
    const hoy = new Date();
    const nacimiento = new Date(fechaNacimiento);
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const m = hoy.getMonth() - nacimiento.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) edad--;
    return edad + ' años';
  }

  ejecutarBusqueda() {
    this.currentPage = 1;
    this.obtenerHijos();
  }

  cambiarFiltroEdad() {
    this.currentPage = 1;
    this.obtenerHijos();
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.obtenerHijos();
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.obtenerHijos();
    }
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages || page === this.currentPage) return;
    this.currentPage = page;
    this.obtenerHijos();
  }

  getPageRange(): number[] {
    const delta = 2;
    const range: number[] = [];
    const left = Math.max(2, this.currentPage - delta);
    const right = Math.min(this.totalPages - 1, this.currentPage + delta);
    range.push(1);
    if (left > 2) range.push(-1);
    for (let i = left; i <= right; i++) range.push(i);
    if (right < this.totalPages - 1) range.push(-1);
    if (this.totalPages > 1) range.push(this.totalPages);
    return range;
  }

  esMayorDeEdad(fechaNacimiento: string): boolean {
    if (!fechaNacimiento) return false;
    const hoy = new Date();
    const nacimiento = new Date(fechaNacimiento);
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const m = hoy.getMonth() - nacimiento.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) edad--;
    return edad >= 18;
  }

  getEdadNumerica(fechaNacimiento: string): number {
    if (!fechaNacimiento) return 0;
    const hoy = new Date();
    const nacimiento = new Date(fechaNacimiento);
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const m = hoy.getMonth() - nacimiento.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) edad--;
    return edad;
  }

  async exportarExcel() {
    try {
      this.loading = true;

      // Traer todos los registros sin paginación
      const busqueda = {
        palabra: this.palabra,
        tamanioLote: 9999,
        numeroPagina: 0,
        filtroEdad: this.filtroEdad,
        edadLimite: this.edadLimite
      };
      const response = await lastValueFrom(this._servicioUsuario.obtenerHijosFamiliares(busqueda));
      const todos: any[] = response.data || [];

      if (todos.length === 0) {
        this.mensajes.mensajeError('No hay datos para exportar');
        this.loading = false;
        return;
      }

      const datosExcel = todos.map((item: any, index: number) => ({
        'Nro': index + 1,
        'Cédula Empleado': item.USUARIO?.IDENTIFICACION || '-',
        'Apellidos y Nombres': `${item.USUARIO?.APELLIDOS || ''} ${item.USUARIO?.NOMBRES || ''}`.trim().toUpperCase(),
        'Nombre Carga Familiar': (item.NOMBRE_CARGA_FAMILIAR || '-').toUpperCase(),
        'Identificación Carga': item.IDENTIFICACION_CARGA_FAMILIAR || '-',
        'Fecha Nacimiento': item.FECHA_NACIMIENTO ? new Date(item.FECHA_NACIMIENTO).toLocaleDateString('es-EC') : '-',
        'Edad': this.getEdadNumerica(item.FECHA_NACIMIENTO),
        'Parentesco': (item.TIPO_PARENTESCO || '-').toUpperCase(),
        'Estado': this.esMayorDeEdad(item.FECHA_NACIMIENTO) ? 'MAYOR DE 18' : 'MENOR DE 18'
      }));

      const sections = [
        { title: 'DATOS DEL EMPLEADO', startCol: 1, endCol: 3, color: '1e2a4f' },
        { title: 'DATOS DE LA CARGA FAMILIAR', startCol: 4, endCol: 9, color: '2e7d32' }
      ];

      const fecha = new Date();
      const nombreArchivo = `Matriz_Cargas_Familiares_${fecha.getDate()}-${fecha.getMonth() + 1}-${fecha.getFullYear()}`;

      await this._servicioExcel.exportAsExcelFileWithSections(
        datosExcel,
        sections,
        nombreArchivo,
        'Cargas Familiares'
      );

      this.loading = false;
      this.mensajes.mensajeCorrecto('Excel exportado exitosamente');

    } catch (e: any) {
      this.loading = false;
      console.log(e);
      this.mensajes.mensajeError('Error al exportar Excel');
    }
  }
}
