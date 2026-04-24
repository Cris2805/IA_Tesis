import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ResportesComponent} from './resportes.component';
import { ListadoMarcacionesComponent } from './listado-marcaciones/listado-marcaciones.component';
import { ListadoLiberacionesComponent } from './listado-liberaciones/listado-liberaciones.component';
import { ListadoVacunasComponent } from './listado-vacunas/listado-vacunas.component';
import { ReporteAlimentacionComponent } from './reporte-alimentacion/reporte-alimentacion.component';
import { ListadoRiesgoComponent } from './listado-riesgo/listado-riesgo.component';
import { ListadoEvaluacionComponent } from './listado-evaluacion/listado-evaluacion.component';

const routes: Routes = [{
  path: '',
  component: ResportesComponent,
  children: [
    { path: '', redirectTo: 'marcaciones', pathMatch: 'full' },
    { path: 'marcaciones', component: ListadoMarcacionesComponent },
    { path: 'evaluaciones', component: ListadoEvaluacionComponent },
    { path: 'liberaciones', component: ListadoLiberacionesComponent },
    { path: 'vacunas', component: ListadoVacunasComponent },
    { path: 'alimentacion', component: ReporteAlimentacionComponent },
    { path: 'listado-riesgo', component: ListadoRiesgoComponent },

    { path: '**', redirectTo: 'errors/404' },
  ],
}];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ReportesRoutingModule { }
