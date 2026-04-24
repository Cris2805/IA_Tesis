import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PersonalComponent } from './personal.component';
import { ListadoPersonalComponent } from './listado-personal/listado-personal.component';
import { EditarPersonalComponent } from './editar-personal/editar-personal.component';

const routes: Routes = [{
  path: '',
  component: PersonalComponent,
  children: [
    { path: '', redirectTo: 'listado-personal-gerente', pathMatch: 'full' },
    { path: 'listado-personal-gerente', component: ListadoPersonalComponent },
    { path: 'editar-personal-gerente/:id', component: EditarPersonalComponent },
    { path: '**', redirectTo: 'errors/404' },
  ],
},];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class PersonalRoutingModule { }
