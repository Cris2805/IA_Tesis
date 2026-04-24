import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ResportesComponent} from './resportes.component';  
import { ReporteAlimentacionComponent } from './reporte-alimentacion/reporte-alimentacion.component';
const routes: Routes = [{
  path: '',
  component: ResportesComponent,
  children: [
    { path: '', redirectTo: 'marcaciones', pathMatch: 'full' },
    { path: 'alimentacion', component: ReporteAlimentacionComponent },

    { path: '**', redirectTo: 'errors/404' },
  ],
}];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ReportesRoutingModule { }