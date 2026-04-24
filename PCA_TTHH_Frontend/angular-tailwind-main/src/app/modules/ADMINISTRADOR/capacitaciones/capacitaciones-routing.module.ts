import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CapacitacionesComponent } from './capacitaciones.component';
import { ProgramacionAnualCapacitacionesComponent } from './programacion-anual/programacion-anual-capacitaciones.component';

const routes: Routes = [{
  path: '',
  component: CapacitacionesComponent,
  children: [
    { path: '', redirectTo: 'programacion-anual', pathMatch: 'full' },
    { path: 'programacion-anual', component: ProgramacionAnualCapacitacionesComponent },
    { path: '**', redirectTo: 'errors/404' },
  ],
}];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CapacitacionesRoutingModule { }
