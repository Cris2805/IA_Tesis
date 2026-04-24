import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';

import { Mensajes } from 'src/app/core/constants/mensajes';
import { environment } from 'src/app/core/constants/global';
import { AlimentacionService } from 'src/app/core/services/alimentacion/alimentacion.service';
import { AsistenciaService } from 'src/app/core/services/asistencia/asistencia.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { EntidadRegistroAlimentacion } from 'src/app/core/models/registro/EntidadRegistroAlimentacion';

@Component({
  selector: 'app-registro-alimentacion',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AngularSvgIconModule,
    BarraCargaComponent,
    ButtonComponent
  ],
  templateUrl: './registro-alimentacion.component.html'
})
export class RegistroAlimentacionComponent implements OnInit {

  loading = false;
  identity: any;
  ipPublica: any;

  // Registros del día de hoy
  registrosHoy: any[] = [];

  // Estado de los registros (para deshabilitar botones)
  estadoRegistros = {
    DESAYUNO: false,
    ALMUERZO: false,
    MERIENDA: false
  };

  // Locales disponibles
  localesDisponibles: any[] = [];
  localSeleccionado: number = 0;
  tipoComidaSeleccionada: string = '';
  mostrarModalLocal: boolean = false;

  constructor(
    private mensajes: Mensajes,
    private _servicioAlimentacion: AlimentacionService,
    private _servicioAsistencia: AsistenciaService,
    private _servicioUsuario: UsuarioService
  ) {
    this.identity = this._servicioUsuario.getIdentity();
  }

  async ngOnInit() {
    await this.obtenerIPPublica();
    await this.cargarRegistrosHoy();
    await this.cargarLocales();
  }

  async cargarLocales() {
    try {
      this.loading = true;
      const response = await lastValueFrom(this._servicioAlimentacion.listarLocales());
      this.localesDisponibles = (response.data || []).filter((local: any) => local.ACTIVO);
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
    }
  }

  async obtenerIPPublica() {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioAsistencia.obtenerIPPublica());
      this.ipPublica = response.data;
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  async cargarRegistrosHoy() {
    try {
      this.loading = true;
      const response = await lastValueFrom(
        this._servicioAlimentacion.obtenerMisRegistrosHoy(this.identity.ID_USUARIO)
      );

      this.registrosHoy = response.data || [];

      // Actualizar estado de registros
      this.estadoRegistros = {
        DESAYUNO: this.registrosHoy.some(r => r.TIPO_COMIDA === 'DESAYUNO'),
        ALMUERZO: this.registrosHoy.some(r => r.TIPO_COMIDA === 'ALMUERZO'),
        MERIENDA: this.registrosHoy.some(r => r.TIPO_COMIDA === 'MERIENDA')
      };

      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
    }
  }

  async seleccionarTipoComida(tipoComida: string) {

    // Si no hay locales disponibles, no se puede registrar
    if (this.localesDisponibles.length === 0) {
      this.mensajes.mensajeError('No hay locales disponibles para registrar la alimentación');
      return;
    }

    // Abrir modal para seleccionar local
    this.tipoComidaSeleccionada = tipoComida;
    this.localSeleccionado = 0;
    this.mostrarModalLocal = true;
  }

  cerrarModalLocal() {
    this.mostrarModalLocal = false;
    this.tipoComidaSeleccionada = '';
    this.localSeleccionado = 0;
  }

  async confirmarRegistro() {
    if (this.localSeleccionado === 0) {
      this.mensajes.mensajeError('Debe seleccionar un local');
      return;
    }

    try {
      this.loading = true;

      const entidad = new EntidadRegistroAlimentacion();
      entidad.ID_USUARIO = this.identity.ID_USUARIO;
      entidad.TIPO_COMIDA = this.tipoComidaSeleccionada;
      entidad.ID_LOCAL = this.localSeleccionado;
      entidad.OBSERVACION = null;

      await lastValueFrom(
        this._servicioAlimentacion.registrarAlimentacion(entidad)
      );

      const nombreLocal = this.localesDisponibles.find(l => l.ID_LOCAL === this.localSeleccionado)?.NOMBRE || '';
      const ahora = new Date();
      const hora = ahora.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

      this.mensajes.mensajeCorrecto(
        `${this.getNombreTipoComida(this.tipoComidaSeleccionada)} registrado en ${nombreLocal} a las ${hora}`
      );

      this.cerrarModalLocal();

      // Recargar registros
      await this.cargarRegistrosHoy();

      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);

      let mensaje = 'No se pudo registrar la alimentación';

      if (e.error?.errorTipo === 'IP_NO_VALIDA') {
        mensaje = 'No se puede realizar el registro fuera de un establecimiento de CompanyPCA';
      } else if (e?.error?.message) {
        mensaje = e.error.message;
      }

      this.mensajes.mensajeError(mensaje);
    }
  }
  getLocalRegistro(tipoComida: string): string {
    const registro = this.registrosHoy.find(r => r.TIPO_COMIDA === tipoComida);
    if (!registro) return '';

    const local = this.localesDisponibles.find(
      l => l.ID_LOCAL === registro.ID_LOCAL
    ); 

    return local?.NOMBRE || '';
  }

  estaRegistrado(tipoComida: string): boolean {
    return (this.estadoRegistros as any)[tipoComida];
  }

  getHoraRegistro(tipoComida: string): string {
    const registro = this.registrosHoy.find(r => r.TIPO_COMIDA === tipoComida);
    return registro ? this.formatearHora(registro.HORA) : '-';
  }

  getNombreTipoComida(tipo: string): string {
    const nombres: any = {
      'DESAYUNO': 'Desayuno',
      'ALMUERZO': 'Almuerzo',
      'MERIENDA': 'Merienda'
    };
    return nombres[tipo] || tipo;
  }

  formatearHora(hora: string): string {
    if (!hora) return '-';
    return hora.substring(0, 5); // HH:mm
  }

  getIconoComida(tipo: string): string {
    const iconos: any = {
      'DESAYUNO': 'icon-[tabler--coffee]',
      'ALMUERZO': 'icon-[tabler--tools-kitchen-2]',
      'MERIENDA': 'icon-[tabler--cup]'
    };
    return iconos[tipo] || 'icon-[tabler--bowl]';
  }

  getColorComida(tipo: string): string {
    const colores: any = {
      'DESAYUNO': 'bg-yellow-100 text-yellow-700 border-yellow-300 dark:bg-yellow-900/20 dark:text-yellow-400',
      'ALMUERZO': 'bg-green-100 text-green-700 border-green-300 dark:bg-green-900/20 dark:text-green-400',
      'MERIENDA': 'bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-900/20 dark:text-blue-400'
    };
    return colores[tipo] || '';
  }
}
