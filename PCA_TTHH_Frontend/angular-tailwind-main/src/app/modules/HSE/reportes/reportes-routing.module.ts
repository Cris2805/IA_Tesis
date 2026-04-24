import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ResportesComponent} from './resportes.component';
import { ListadoLiberacionesComponent } from './listado-liberaciones/listado-liberaciones.component';
import { ListadoVacunasComponent } from './listado-vacunas/listado-vacunas.component';
import { ListadoEvaluacionComponent } from './listado-evaluacion/listado-evaluacion.component';
const routes: Routes = [{
  path: '',
  component: ResportesComponent,
  children: [
    { path: '', redirectTo: 'evaluaciones', pathMatch: 'full' },
    { path: 'evaluaciones', component: ListadoEvaluacionComponent },
    { path: 'liberaciones', component: ListadoLiberacionesComponent },
    { path: 'vacunas', component: ListadoVacunasComponent},

    { path: '**', redirectTo: 'errors/404' },
  ],
}];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ReportesRoutingModule { }