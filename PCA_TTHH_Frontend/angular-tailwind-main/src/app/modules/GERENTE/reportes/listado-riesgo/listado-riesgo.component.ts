import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { NgSelectModule } from '@ng-select/ng-select';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { EvaluacionService } from 'src/app/core/services/evaluacion/evaluacion.service';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-listado-riesgo',
  standalone: true,
  imports: [FormsModule, AngularSvgIconModule, CommonModule, ButtonComponent, NgSelectModule],
  templateUrl: './listado-riesgo.component.html',
  styles: ``
})
export class ListadoRiesgoComponent implements OnInit {

  // Propiedades
  public loading: boolean = false;
  public busqueda: EntidadBusqueda = new EntidadBusqueda();
  public maximo = 0;
  public currentPage: number = 1;
  public totalPages: number = 0;
  public dataUsuariosRiesgo: any[] = [];

  // Estadísticas
  public totalUsuariosRiesgo = 0;

  constructor(
    private mensajes: Mensajes,
    private _servicioEvaluacion: EvaluacionService,
    private _servicioExcel: ExcelService,
    private router: Router
  ) { }

  async ngOnInit() {
    this.busqueda.tamanioLote = 10;
    await this.obtenerUsuariosRiesgo();
  }

  async obtenerUsuariosRiesgo() {
    try {
      this.loading = true;
      this.dataUsuariosRiesgo = [];

      // Datos paginados para la tabla
      const response = await lastValueFrom(
        this._servicioEvaluacion.obtenerUsuariosEnRiesgo(this.busqueda)
      );
      this.dataUsuariosRiesgo = response.data || [];

      // Total de registros (para paginación)
      const response2 = await lastValueFrom(
        this._servicioEvaluacion.contarTotalUsuariosEnRiesgo(this.busqueda)
      );
      this.maximo = response2.data || 0;
      this.totalPages = Math.ceil(this.maximo / this.busqueda.tamanioLote);

      // Calcular estadísticas
      this.totalUsuariosRiesgo = this.maximo;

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

  ejecutarBusqueda() {
    this.currentPage = 1;
    this.busqueda.numeroPagina = 0;
    this.obtenerUsuariosRiesgo();
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina = this.currentPage - 1;
      this.obtenerUsuariosRiesgo();
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina = this.currentPage - 1;
      this.obtenerUsuariosRiesgo();
    }
  }

  redirectToEvaluacion(idUsuario: number) {
    // Navegar a editar personal con el tab de evaluaciones
    this.router.navigate(['/personal/editar-personal', idUsuario], {
      queryParams: { tab: 'evaluaciones' }
    });
  }

  async exportarExcel() {
    try {
      this.loading = true;

      // Traer todos los registros
      const tamanioLoteExcel = this.maximo > 0 ? this.maximo : this.busqueda.tamanioLote;

      const busquedaExcel: EntidadBusqueda = {
        numeroPagina: 0,
        tamanioLote: tamanioLoteExcel,
        palabra: this.busqueda.palabra
      };

      let response = await lastValueFrom(
        this._servicioEvaluacion.obtenerUsuariosEnRiesgo(busquedaExcel)
      );
      let todosLosUsuarios = response.data || [];

      const datosExcel = todosLosUsuarios.map((item: any, index: number) => ({
        'Nro': index + 1,
        'Identificacion': item.IDENTIFICACION,
        'Nombre Completo': item.NOMBRE_COMPLETO,
        'Calificacion': item.CALIFICACION,
        'Tipo Evaluacion': item.TIPO_EVALUACION,
        'Fecha Evaluacion': item.FECHA_EVALUACION,
        'Estado': 'CRITICO'
      }));

      await this._servicioExcel.exportAsExcelFileWithStyle(
        datosExcel,
        `Reporte_Personal_Riesgo_${new Date().toISOString().split('T')[0]}`,
        'Personal en Riesgo'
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
}
