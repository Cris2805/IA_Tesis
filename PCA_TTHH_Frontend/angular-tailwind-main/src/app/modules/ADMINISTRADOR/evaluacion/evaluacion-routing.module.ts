import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { EvaluacionComponent } from './evaluacion.component';
import { ListadoEvaluacionComponent } from './listado-evaluacion/listado-evaluacion.component';

const routes: Routes = [{
  path: '',
  component: EvaluacionComponent,
  children: [
    { path: '', redirectTo: 'listado-evaluaciones', pathMatch: 'full' },
    { path: 'listado-evaluaciones', component: ListadoEvaluacionComponent },
    // Aquí agregarás más rutas después:
    // { path: 'registrar-evaluacion/:id', component: RegistrarEvaluacionComponent },
    // { path: 'historial-evaluaciones', component: HistorialEvaluacionesComponent },
    { path: '**', redirectTo: 'errors/404' },
  ],
}];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class EvaluacionRoutingModule { }