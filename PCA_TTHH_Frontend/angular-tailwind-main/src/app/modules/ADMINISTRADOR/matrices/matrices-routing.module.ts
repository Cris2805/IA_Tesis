import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MatricesComponent } from './matrices.component';
import { ListadoEntradasComponent } from './listado-entradas/listado-entradas.component';
import { ListadoSalidasComponent } from './listado-salidas/listado-salidas.component';
import { ListadoContratosComponent } from './listado-contratos/listado-contratos.component';
import { ListadoHistorialLaboralComponent } from './listado-historial-laboral/listado-historial-laboral';
import { ListadoHijosComponent } from './listado-hijos/listado-hijos.component';
import { MatricesAusentismoComponent } from './matrices-ausentismo/matrices-ausentismo.component';
import { MatricesCapacitacionComponent } from './matrices-capacitacion/matrices-capacitacion.component';
import { MatricesRotacionComponent } from './matrices-rotacion/matrices-rotacion.component';
import { MatricesVacacionesComponent } from './matrices-vacaciones/matrices-vacaciones.component';
import { PlanillaAportesComponent } from './planilla-aportes/planilla-aportes.component';

const routes: Routes = [{
  path: '',
  component: MatricesComponent,
  children: [
    { path: '', redirectTo: 'entradas', pathMatch: 'full' },
    { path: 'entradas', component: ListadoEntradasComponent },
    { path: 'salidas', component: ListadoSalidasComponent },
    { path: 'contratos', component: ListadoContratosComponent },
    { path: 'historial-laboral', component: ListadoHistorialLaboralComponent },
    { path: 'hijos', component: ListadoHijosComponent },
    { path: 'ausentismo', component: MatricesAusentismoComponent },
    { path: 'capacitacion', component: MatricesCapacitacionComponent },
    { path: 'rotacion', component: MatricesRotacionComponent },
    { path: 'vacaciones', component: MatricesVacacionesComponent },
    { path: 'planilla-aportes', component: PlanillaAportesComponent },
    { path: '**', redirectTo: 'errors/404' },
  ],
}];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MatricesRoutingModule { }
