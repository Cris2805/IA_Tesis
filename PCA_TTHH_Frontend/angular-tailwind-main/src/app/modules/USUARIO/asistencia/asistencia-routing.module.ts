import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AsistenciaComponent } from './asistencia.component';
import { PermisosComponent } from './permisos/permisos.component';
import { AsistenciasComponent } from './asistencias/asistencias.component';
import { RegistroAlimentacionComponent } from './registro-alimentacion/registro-alimentacion.component';

const routes: Routes = [{
  path: '',
  component: AsistenciaComponent,
  children: [
    { path: '', redirectTo: 'asistencias', pathMatch: 'full' },
    { path: 'asistencias', component: AsistenciasComponent },
{ path: 'permisos', component: PermisosComponent },
    { path: 'registro-alimentacion', component: RegistroAlimentacionComponent },
    { path: '**', redirectTo: 'errors/404' },
  ],
}];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AsistenciaRoutingModule { }