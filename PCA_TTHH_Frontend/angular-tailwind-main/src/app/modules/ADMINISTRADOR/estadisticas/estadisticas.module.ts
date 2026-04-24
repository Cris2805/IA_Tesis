import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { EstadisticasRoutingModule } from './estadisticas-routing.module';
import { EstadisticasComponent } from './estadisticas.component';

@NgModule({
  declarations: [EstadisticasComponent],
  imports: [
    CommonModule,
    RouterModule,
    EstadisticasRoutingModule
  ]
})
export class EstadisticasModule { }
