import { importProvidersFrom, NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MiPerfilComponent } from './mi-perfil.component';
import { PersonalComponent } from './personal/personal.component';
import { CapacitacionComponent } from './capacitacion/capacitacion.component';
import { CambiarContraseniaComponent } from './cambiar-contrasenia/cambiar-contrasenia.component';
import { GeneralComponent } from './general/general.component';
import { EstudiosComponent } from './estudios/estudios.component';
import { LlamadosAtencionComponent } from './llamados-atencion/llamados-atencion.component';
import { CargasFamiliaresComponent } from './cargas-familiares/cargas-familiares.component';
import { HistorialEmpresaComponent } from './historial-empresa/historial-empresa.component';
import { ExperienciaComponent } from './experiencia/experiencia.component';
import { MiCvComponent } from './mi-cv/mi-cv.component';  
import { IdiomasComponent } from './idiomas/idiomas.component';
import { HseComponent } from './hse/hse.component'; 
const routes: Routes = [ {
  path: '',
  component: MiPerfilComponent,
  children: [
    { path: '', redirectTo: 'general', pathMatch: 'full' },
    { path: 'general', component: GeneralComponent },
    { path: 'personal', component: PersonalComponent },
    { path: 'historial-empresa', component: HistorialEmpresaComponent },
    { path: 'cargas-familiares', component: CargasFamiliaresComponent },
    { path: 'capacitacion', component: CapacitacionComponent },
    { path: 'idiomas', component: IdiomasComponent },
    { path: 'hse', component: HseComponent },
    { path: 'experiencia', component: ExperienciaComponent },
    { path: 'estudios', component: EstudiosComponent },
    { path: 'mi-cv', component: MiCvComponent },
    { path: 'llamados-atencion', component: LlamadosAtencionComponent },
    { path: 'cambiar-contrasenia', component: CambiarContraseniaComponent },
    { path: '**', redirectTo: 'errors/404' },
  ],
},];

@NgModule({
  imports: [RouterModule.forChild(routes) ],
  exports: [RouterModule]
})
export class MiPerfilRoutingModule { }
