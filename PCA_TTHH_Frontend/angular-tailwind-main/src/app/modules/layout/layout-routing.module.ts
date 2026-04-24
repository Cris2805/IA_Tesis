import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LayoutComponent } from './layout.component';
import { AuthGuardUsuario } from 'src/app/core/guards/auth.guardUsuario';
import { AuthGuardAdministrador } from 'src/app/core/guards/auth.guardAdministrador';
import { AuthGuardJefe } from 'src/app/core/guards/auth.guardJefe';
import { AuthGuardGerente } from 'src/app/core/guards/auth.guardGerente';
import { AuthGuard } from 'src/app/core/guards/auth.guard';
import { AuthGuardHse } from 'src/app/core/guards/auth.guardHse';
import { AuthGuardCocina } from 'src/app/core/guards/auth.guardCocina';

const routes: Routes = [
  // ADMINISTRADOR
  {
    path: 'catalogos-admin',
    component: LayoutComponent,
    loadChildren: () => import('../ADMINISTRADOR/catalogos/catalogos.module').then((m) => m.CatalogosModule),
    canActivate: [AuthGuardAdministrador]
  },
  {
    path: 'personal',
    component: LayoutComponent,
    loadChildren: () => import('../ADMINISTRADOR/personal/personal.module').then((m) => m.PersonalModule),
    canActivate: [AuthGuardAdministrador]
  },
  {
    path: 'evaluaciones',
    component: LayoutComponent,
    loadChildren: () => import('../ADMINISTRADOR/evaluacion/evaluacion.module').then((m) => m.EvaluacionModule),
    canActivate: [AuthGuardAdministrador]
  },
  {
    path: 'reportes-admin',
    component: LayoutComponent,
    loadChildren: () => import('../ADMINISTRADOR/reportes/reportes.module').then((m) => m.ReportesModule),
    canActivate: [AuthGuardAdministrador]
  },
  {
    path: 'asistencia-tthh',
    component: LayoutComponent,
    loadChildren: () => import('../ADMINISTRADOR/asistencia/asistencia.module').then((m) => m.AsistenciaModule),
    canActivate: [AuthGuardAdministrador]
  },
  {
    path: 'horarios-admin',
    component: LayoutComponent,
    loadChildren: () => import('../ADMINISTRADOR/horarios/horarios.module').then((m) => m.HorariosModule),
    canActivate: [AuthGuardAdministrador]
  },
  {
    path: 'matrices-admin',
    component: LayoutComponent,
    loadChildren: () => import('../ADMINISTRADOR/matrices/matrices.module').then((m) => m.MatricesModule),
    canActivate: [AuthGuardAdministrador]
  },
  {
    path: 'capacitaciones-admin',
    component: LayoutComponent,
    loadChildren: () => import('../ADMINISTRADOR/capacitaciones/capacitaciones.module').then((m) => m.CapacitacionesModule),
    canActivate: [AuthGuardAdministrador]
  },
  {
    path: 'estadisticas-admin',
    component: LayoutComponent,
    loadChildren: () => import('../ADMINISTRADOR/estadisticas/estadisticas.module').then((m) => m.EstadisticasModule),
    canActivate: [AuthGuardAdministrador]
  },

  // GERENTE
  {
    path: 'personal-gerente',
    component: LayoutComponent,
    loadChildren: () => import('../GERENTE/personal/personal.module').then((m) => m.PersonalModule),
    canActivate: [AuthGuardGerente]
  },
  {
    path: 'asistencia-gerente',
    component: LayoutComponent,
    loadChildren: () => import('../GERENTE/asistencia/asistencia.module').then((m) => m.AsistenciaModule),
    canActivate: [AuthGuardGerente]
  },
  {
    path: 'estadisticas-gerente',
    component: LayoutComponent,
    loadChildren: () => import('../GERENTE/estadisticas/estadisticas.module').then((m) => m.EstadisticasModule),
    canActivate: [AuthGuardGerente]
  },
  {
    path: 'reportes-gerente',
    component: LayoutComponent,
    loadChildren: () => import('../GERENTE/reportes/reportes.module').then((m) => m.ReportesModule),
    canActivate: [AuthGuardGerente]
  },

  // JEFE
  {
    path: 'personal-jefe',
    component: LayoutComponent,
    loadChildren: () => import('../JEFE/personal/personal.module').then((m) => m.PersonalModule),
    canActivate: [AuthGuardJefe]
  },
  {
    path: 'asistencia-jefe',
    component: LayoutComponent,
    loadChildren: () => import('../JEFE/asistencia/asistencia.module').then((m) => m.AsistenciaModule),
    canActivate: [AuthGuardJefe]
  },
  {
    path: 'reportes-jefe',
    component: LayoutComponent,
    loadChildren: () => import('../JEFE/reportes/reportes.module').then((m) => m.ReportesModule),
    canActivate: [AuthGuardJefe]
  },

  // HSE
  {
    path: 'personal-hse',
    component: LayoutComponent,
    loadChildren: () => import('../HSE/personal/personal.module').then((m) => m.PersonalModule),
    canActivate: [AuthGuardHse]
  },
  {
    path: 'documentos-hse',
    component: LayoutComponent,
    loadChildren: () => import('../HSE/documentos/documentos.module').then((m) => m.DocumentosModule),
    canActivate: [AuthGuardHse]
  },
  {
    path: 'reportes-hse',
    component: LayoutComponent,
    loadChildren: () => import('../HSE/reportes/reportes.module').then((m) => m.ReportesModule),
    canActivate: [AuthGuardHse]
  },

  // COCINA
  {
    path: 'reportes-cocina',
    component: LayoutComponent,
    loadChildren: () => import('../COCINA/reportes/reportes.module').then((m) => m.ReportesModule),
    canActivate: [AuthGuardCocina]
  },

  // USUARIO
  {
    path: 'mi-perfil',
    component: LayoutComponent,
    loadChildren: () => import('../USUARIO/mi-perfil/mi-perfil.module').then((m) => m.MiPerfilModule),
    canActivate: [AuthGuardUsuario]
  },
  {
    path: 'asistencia',
    component: LayoutComponent,
    loadChildren: () => import('../USUARIO/asistencia/asistencia.module').then((m) => m.AsistenciaModule),
    canActivate: [AuthGuardUsuario]
  },
  {
    path: 'documentos-usuario',
    component: LayoutComponent,
    loadChildren: () => import('../USUARIO/documentos/documentos.module').then((m) => m.DocumentosModule),
    canActivate: [AuthGuardUsuario]
  },

  // Catch-all debe estar AL FINAL
  { path: '**', redirectTo: 'errors/404' }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class LayoutRoutingModule {}
