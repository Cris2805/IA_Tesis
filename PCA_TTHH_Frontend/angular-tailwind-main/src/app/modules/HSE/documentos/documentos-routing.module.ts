import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DocumenntosComponent } from './documenntos.component';
import { ManualesUsuarioComponent } from './manuales-usuario/manuales-usuario.component';
import { DocumentosEmpresaComponent } from './documentos-empresa/documentos-empresa.component';

const routes: Routes = [{
  path: '',
  component: DocumenntosComponent,
  children: [
    { path: '', redirectTo: 'manuales-usuario', pathMatch: 'full' },
    { path: 'manuales-usuario', component: ManualesUsuarioComponent },
    { path: 'documentos-empresa', component: DocumentosEmpresaComponent },
    { path: '**', redirectTo: 'errors/404' },
  ],
}];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class DocumentosRoutingModule { }