import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AsistenciaComponent } from './asistencia.component';
import { PermisosComponent } from './permisos/permisos.component';


const routes: Routes = [ {
  path: '',
  component: AsistenciaComponent,
  children: [
    { path: '', redirectTo: 'solicitud-permisos-tthh', pathMatch: 'full' },
    { path: 'solicitud-permisos-tthh', component: PermisosComponent },
   
    { path: '**', redirectTo: 'errors/404' },
  ],
},];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AsistenciaRoutingModule { }
