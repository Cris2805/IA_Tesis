import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HorariosComponent } from './horarios.component';
import { GestionarHorariosComponent } from './gestionar-horarios/gestionar-horarios.component';
import { GestionarLocalesComponent } from './gestionar-locales/gestionar-locales.component';

const routes: Routes = [{
  path: '',
  component: HorariosComponent,
  children: [
    { path: '', redirectTo: 'gestionar-horarios', pathMatch: 'full' },
    { path: 'gestionar-horarios', component: GestionarHorariosComponent },
    { path: 'gestionar-locales', component: GestionarLocalesComponent },
    { path: '**', redirectTo: 'errors/404' },
  ],
}];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class HorariosRoutingModule { }
