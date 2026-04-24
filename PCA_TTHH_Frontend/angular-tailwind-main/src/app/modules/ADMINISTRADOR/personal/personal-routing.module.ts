import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PersonalComponent } from './personal.component';
import { RegistroNuevoPersonalComponent } from './registro-nuevo-personal/registro-nuevo-personal.component';
import { ListadoPersonalComponent } from './listado-personal/listado-personal.component';
import { EditarPersonalComponent } from './editar-personal/editar-personal.component';

const routes: Routes = [{
  path: '',
  component: PersonalComponent,
  children: [
    { path: '', redirectTo: 'registro-nuevo-personal', pathMatch: 'full' },
    { path: 'registro-nuevo-personal', component: RegistroNuevoPersonalComponent },
    { path: 'listado-personal', component: ListadoPersonalComponent },
    { path: 'editar-personal/:id', component: EditarPersonalComponent },
    { path: '**', redirectTo: 'errors/404' },
  ],
},];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class PersonalRoutingModule { }
