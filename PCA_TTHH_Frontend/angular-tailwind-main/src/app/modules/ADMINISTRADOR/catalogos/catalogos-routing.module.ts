import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CatalogosComponent } from './catalogos.component';
import { GestionarCargosComponent } from './gestionar-cargos/gestionar-cargos.component';

const routes: Routes = [{
  path: '',
  component: CatalogosComponent,
  children: [
    { path: '', redirectTo: 'gestionar-cargos', pathMatch: 'full' },
    { path: 'gestionar-cargos', component: GestionarCargosComponent },
    { path: '**', redirectTo: 'errors/404' },
  ],
}];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CatalogosRoutingModule { }
