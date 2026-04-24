import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadRegistroAsistencia } from 'src/app/core/models/registro/EntidadRegistroAsistencia';
import { AsistenciaService } from 'src/app/core/services/asistencia/asistencia.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { HorarioService } from 'src/app/core/services/horario/horario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import * as moment from 'moment'; 

@Component({
  selector: 'app-asistencias',
  standalone: true,
  imports: [FormsModule, BarraCargaComponent, AngularSvgIconModule, CommonModule, ButtonComponent, TooltipComponent],
  templateUrl: './asistencias.component.html',
})
export class AsistenciasComponent {

  public loading: boolean = false;
  public identity: any;
  public mostrarModalContrasenia: boolean = false;
  public contraseniaInput: string = '';
  public tipoMarcacionPendiente: 'ENTRADA' | 'SALIDA' | null = null;
  public tipoAlmuerzoPendiente: string | null = null;
  public entidadRegistroAsistencia: EntidadRegistroAsistencia = new EntidadRegistroAsistencia();
  public vMarcaciones: any[] = [];
  public ipPublica: any;
  public esRemanofactura: boolean = false;
  public horarioUsuario: any = null;

  // Remanofactura usa secuencia fija de 4 marcaciones
  modoAlmuerzo(): boolean {
    return this.esRemanofactura;
  }

  // Determinar el estado actual de las marcaciones
  getEstadoTarjetas(): { entrada: string, salida: string } {
    if (!this.vMarcaciones || !Array.isArray(this.vMarcaciones)) {
      return { entrada: 'ENTRADA', salida: 'SALIDA' };
    }

    // SIN ALMUERZO (no Remanofactura): tarjetas fijas ENTRADA y SALIDA
    if (!this.modoAlmuerzo()) {
      return { entrada: 'ENTRADA', salida: 'SALIDA' };
    }

    // REMANOFACTURA: 4 tarjetas por posición
    const n = this.vMarcaciones.length;
    if (n >= 4) return { entrada: 'COMPLETO',       salida: 'COMPLETO' };
    if (n >= 2) return { entrada: 'ENTRADA_ALMUERZO', salida: 'SALIDA' };
    if (n === 1) return { entrada: 'ENTRADA',         salida: 'SALIDA_ALMUERZO' };
    return             { entrada: 'ENTRADA',         salida: 'SALIDA_ALMUERZO' };
  }

  obtenerDatosTarjetaEntrada() {
    try {
      // Asegurar que siempre retornamos un valor válido
      if (!this.vMarcaciones || !Array.isArray(this.vMarcaciones)) {
        return {
          titulo: 'Entrada',
          subtitulo: 'Inicio de jornada',
          color: 'green',
          icono: 'login',
          tipo: 'ENTRADA' as 'ENTRADA' | 'SALIDA',
          marcacion: null,
          horario: this.obtenerHorarioTarjeta('ENTRADA')
        };
      }

      const estado = this.getEstadoTarjetas().entrada;

      switch (estado) {
        case 'ENTRADA':
          return {
            titulo: 'Entrada',
            subtitulo: 'Inicio de jornada',
            color: 'green',
            icono: 'login',
            tipo: 'ENTRADA' as 'ENTRADA' | 'SALIDA',
            marcacion: this.getEntrada(),
            horario: this.obtenerHorarioTarjeta('ENTRADA')
          };
        case 'ENTRADA_ALMUERZO':
          return {
            titulo: 'Entrada Almuerzo',
            subtitulo: 'Regreso de almuerzo',
            color: 'blue',
            icono: 'clock-play',
            tipo: 'ENTRADA' as 'ENTRADA' | 'SALIDA',
            marcacion: this.getEntradaAlmuerzo(),
            horario: this.obtenerHorarioTarjeta('ENTRADA_ALMUERZO')
          };
        default:
          return {
            titulo: 'Completo',
            subtitulo: 'Todas las marcaciones registradas',
            color: 'gray',
            icono: 'check',
            tipo: 'ENTRADA' as 'ENTRADA' | 'SALIDA',
            marcacion: null,
            horario: ''
          };
      }
    } catch (e) {
      console.error('Error en obtenerDatosTarjetaEntrada:', e);
      return {
        titulo: 'Entrada',
        subtitulo: 'Inicio de jornada',
        color: 'green',
        icono: 'login',
        tipo: 'ENTRADA' as 'ENTRADA' | 'SALIDA',
        marcacion: null,
        horario: ''
      };
    }
  }

  obtenerDatosTarjetaSalida() {
    try {
      // Asegurar que siempre retornamos un valor válido
      if (!this.vMarcaciones || !Array.isArray(this.vMarcaciones)) {
        return {
          titulo: 'Salida',
          subtitulo: 'Fin de jornada',
          color: 'red',
          icono: 'logout',
          tipo: 'SALIDA' as 'ENTRADA' | 'SALIDA',
          marcacion: null,
          horario: this.obtenerHorarioTarjeta('SALIDA')
        };
      }

      const estado = this.getEstadoTarjetas().salida;

      switch (estado) {
        case 'SALIDA_ALMUERZO':
          return {
            titulo: 'Salida Almuerzo',
            subtitulo: 'Hora de almuerzo',
            color: 'orange',
            icono: 'clock-pause',
            tipo: 'SALIDA' as 'ENTRADA' | 'SALIDA',
            marcacion: this.getSalidaAlmuerzo(),
            horario: this.obtenerHorarioTarjeta('SALIDA_ALMUERZO')
          };
        case 'SALIDA':
          return {
            titulo: 'Salida',
            subtitulo: 'Fin de jornada',
            color: 'red',
            icono: 'logout',
            tipo: 'SALIDA' as 'ENTRADA' | 'SALIDA',
            marcacion: this.getSalida(),
            horario: this.obtenerHorarioTarjeta('SALIDA')
          };
        default:
          return {
            titulo: 'Completo',
            subtitulo: 'Todas las marcaciones registradas',
            color: 'gray',
            icono: 'check',
            tipo: 'SALIDA' as 'ENTRADA' | 'SALIDA',
            marcacion: null,
            horario: ''
          };
      }
    } catch (e) {
      console.error('Error en obtenerDatosTarjetaSalida:', e);
      return {
        titulo: 'Salida',
        subtitulo: 'Fin de jornada',
        color: 'red',
        icono: 'logout',
        tipo: 'SALIDA' as 'ENTRADA' | 'SALIDA',
        marcacion: null,
        horario: ''
      };
    }
  }

  obtenerTextoMarcacion(tipo: 'ENTRADA' | 'SALIDA'): string {
    return tipo === 'ENTRADA' ? 'Registrar Entrada' : 'Registrar Salida';
  }

  // Mapa de iconos con nombres completos para que Tailwind los incluya en el CSS
  obtenerClaseIcono(icono: string): string {
    const mapa: Record<string, string> = {
      'login':       'icon-[tabler--login-2]',
      'logout':      'icon-[tabler--logout-2]',
      'clock-play':  'icon-[tabler--clock-play]',
      'clock-pause': 'icon-[tabler--clock-pause]',
      'check':       'icon-[tabler--circle-check]',
    };
    return mapa[icono] ?? 'icon-[tabler--circle]';
  }

  // Helper methods for dynamic color classes
  obtenerClasesGradiente(color: string): string {
    try {
      const clases = {
        'green': 'bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20',
        'blue': 'bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20',
        'orange': 'bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20',
        'red': 'bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20',
        'gray': 'bg-gradient-to-br from-gray-50 to-slate-50 dark:from-gray-900/20 dark:to-slate-900/20'
      };
      return clases[color as keyof typeof clases] || clases['gray'];
    } catch (e) {
      return 'bg-gray-50';
    }
  }

  obtenerClasesBorder(color: string): string {
    try {
      const clases = {
        'green': 'border-2 border-green-200 dark:border-green-800',
        'blue': 'border-2 border-blue-200 dark:border-blue-800',
        'orange': 'border-2 border-orange-200 dark:border-orange-800',
        'red': 'border-2 border-red-200 dark:border-red-800',
        'gray': 'border-2 border-gray-200 dark:border-gray-800'
      };
      return clases[color as keyof typeof clases] || clases['gray'];
    } catch (e) {
      return 'border-2 border-gray-200';
    }
  }

  obtenerClasesIconoFondo(color: string): string {
    try {
      const clases = {
        'green': 'bg-green-100 dark:bg-green-800/30',
        'blue': 'bg-blue-100 dark:bg-blue-800/30',
        'orange': 'bg-orange-100 dark:bg-orange-800/30',
        'red': 'bg-red-100 dark:bg-red-800/30',
        'gray': 'bg-gray-100 dark:bg-gray-800/30'
      };
      return clases[color as keyof typeof clases] || clases['gray'];
    } catch (e) {
      return 'bg-gray-100';
    }
  }

  obtenerClasesIconoColor(color: string): string {
    try {
      const clases = {
        'green': 'text-green-600 dark:text-green-400',
        'blue': 'text-blue-600 dark:text-blue-400',
        'orange': 'text-orange-600 dark:text-orange-400',
        'red': 'text-red-600 dark:text-red-400',
        'gray': 'text-gray-600 dark:text-gray-400'
      };
      return clases[color as keyof typeof clases] || clases['gray'];
    } catch (e) {
      return 'text-gray-600';
    }
  }

  obtenerClasesTextoTitulo(color: string): string {
    try {
      const clases = {
        'green': 'text-green-800 dark:text-green-300',
        'blue': 'text-blue-800 dark:text-blue-300',
        'orange': 'text-orange-800 dark:text-orange-300',
        'red': 'text-red-800 dark:text-red-300',
        'gray': 'text-gray-800 dark:text-gray-300'
      };
      return clases[color as keyof typeof clases] || clases['gray'];
    } catch (e) {
      return 'text-gray-800';
    }
  }

  obtenerClasesTextoSubtitulo(color: string): string {
    try {
      const clases = {
        'green': 'text-green-600 dark:text-green-400',
        'blue': 'text-blue-600 dark:text-blue-400',
        'orange': 'text-orange-600 dark:text-orange-400',
        'red': 'text-red-600 dark:text-red-400',
        'gray': 'text-gray-600 dark:text-gray-400'
      };
      return clases[color as keyof typeof clases] || clases['gray'];
    } catch (e) {
      return 'text-gray-600';
    }
  }

  obtenerClasesBorderMarcacion(color: string): string {
    try {
      const clases = {
        'green': 'border-green-200 dark:border-green-700',
        'blue': 'border-blue-200 dark:border-blue-700',
        'orange': 'border-orange-200 dark:border-orange-700',
        'red': 'border-red-200 dark:border-red-700',
        'gray': 'border-gray-200 dark:border-gray-700'
      };
      return clases[color as keyof typeof clases] || clases['gray'];
    } catch (e) {
      return 'border-gray-200';
    }
  }

  obtenerClasesTextoHora(color: string): string {
    try {
      const clases = {
        'green': 'text-green-700 dark:text-green-300',
        'blue': 'text-blue-700 dark:text-blue-300',
        'orange': 'text-orange-700 dark:text-orange-300',
        'red': 'text-red-700 dark:text-red-300',
        'gray': 'text-gray-700 dark:text-gray-300'
      };
      return clases[color as keyof typeof clases] || clases['gray'];
    } catch (e) {
      return 'text-gray-700';
    }
  }

  obtenerClasesBoton(color: string): string {
    try {
      const clases = {
        'green': 'bg-emerald-500 hover:bg-emerald-600',
        'blue': 'bg-blue-500 hover:bg-blue-600',
        'orange': 'bg-orange-500 hover:bg-orange-600',
        'red': 'bg-red-500 hover:bg-red-600',
        'gray': 'bg-gray-500 hover:bg-gray-600'
      };
      return clases[color as keyof typeof clases] || clases['gray'];
    } catch (e) {
      return 'bg-gray-500';
    }
  }

  // Obtener etiqueta descriptiva para la marcación en el historial
  obtenerEtiquetaMarcacion(marcacion: any): string {
    const etiquetas: any = {
      'ENTRADA': 'ENTRADA',
      'ALMUERZO_SALIDA': 'SALIDA ALMUERZO',
      'ALMUERZO_ENTRADA': 'ENTRADA ALMUERZO',
      'SALIDA': 'SALIDA'
    };
    return etiquetas[marcacion?.TIPO_MARCACION] || marcacion?.TIPO_MARCACION || 'DESCONOCIDO';
  }

  // Obtener clase de badge según el tipo de marcación
  obtenerClaseBadgeMarcacion(marcacion: any): string {
    const clases: any = {
      'ENTRADA': 'badge-success',
      'ALMUERZO_SALIDA': 'badge-warning',
      'ALMUERZO_ENTRADA': 'badge-info',
      'SALIDA': 'badge-error'
    };
    return clases[marcacion?.TIPO_MARCACION] || 'badge-neutral';
  }

  constructor(
    private mensajes: Mensajes,
    private _servicioUsuario: UsuarioService,
    private _servicioAsistencia: AsistenciaService,
    private _servicioHorario: HorarioService,
    private router: Router
  ) { }

  async ngOnInit() {
    // Inicializar array de marcaciones
    this.vMarcaciones = [];

    this.identity = this._servicioUsuario.getIdentity();

    if (!this.identity) {
      this.mensajes.mensajeError('No se pudo obtener la información del usuario');
      return;
    }

    await this.obtenerMarcaciones();
    await this.obtenerIPPublica();
    await this.obtenerHorarioUsuario();
  }

  async obtenerMarcaciones() {
    try {
      this.loading = true;
      let response = await lastValueFrom(
        this._servicioAsistencia.obtenerMarcaciones(this.identity.ID_USUARIO)
      );

      // Asegurarse de que siempre sea un array
      this.vMarcaciones = Array.isArray(response.data) ? response.data : [];

      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      // Inicializar como array vacío si hay error
      this.vMarcaciones = [];
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  async obtenerIPPublica() {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioAsistencia.obtenerIPPublica());
      this.ipPublica = response.data;
      this.esRemanofactura = (response as any).esRemanofactura || false;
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

  async registrarMarcacion(tipo: 'ENTRADA' | 'SALIDA') {
    if (!this.esRemanofactura) {
      if (tipo === 'ENTRADA') {
        if (!this.validarYMostrarErrorEntrada()) return;
      }
      if (tipo === 'SALIDA') {
        if (!this.validarYMostrarErrorSalida()) return;
      }
    }
    this.tipoMarcacionPendiente = tipo;
    this.tipoAlmuerzoPendiente = null;
    // TEMPORALMENTE DESHABILITADO: verificación biométrica aplazada
    // const verificado = await this.verificarIdentidadBiometrica();
    // if (verificado) await this._ejecutarMarcacion(tipo);
    await this._ejecutarMarcacion(tipo);
  }

  async registrarMarcacionAlmuerzo(tipoAlmuerzo: string) {
    this.tipoMarcacionPendiente = null;
    this.tipoAlmuerzoPendiente = tipoAlmuerzo;
    // TEMPORALMENTE DESHABILITADO: verificación biométrica aplazada
    // const verificado = await this.verificarIdentidadBiometrica();
    // if (verificado) await this._ejecutarMarcacionAlmuerzo(tipoAlmuerzo);
    await this._ejecutarMarcacionAlmuerzo(tipoAlmuerzo);
  }

  /** Verifica identidad usando biométrico/PIN del dispositivo (WebAuthn).
   *  TEMPORALMENTE DESHABILITADO - aplazado hasta nuevo aviso.
   *  Primera vez: crea credencial en el dispositivo (auto-registro).
   *  Fallback: si no soporta WebAuthn, abre modal de contraseña. */
  // async verificarIdentidadBiometrica(): Promise<boolean> {
  //   if (!window.PublicKeyCredential) {
  //     // Dispositivo sin soporte WebAuthn → fallback contraseña
  //     this.contraseniaInput = '';
  //     this.mostrarModalContrasenia = true;
  //     return false;
  //   }
  //   try {
  //     const challenge = crypto.getRandomValues(new Uint8Array(32));
  //     const storageKey = 'webauthn_cred_' + this.identity.ID_USUARIO;
  //     const credIdStr = localStorage.getItem(storageKey);
  //
  //     if (credIdStr) {
  //       // Credencial ya registrada → hacer assertion (pide huella/PIN)
  //       const credId = Uint8Array.from(atob(credIdStr), c => c.charCodeAt(0));
  //       await navigator.credentials.get({
  //         publicKey: {
  //           challenge,
  //           allowCredentials: [{ id: credId, type: 'public-key' as PublicKeyCredentialType }],
  //           userVerification: 'required',
  //           timeout: 60000
  //         }
  //       });
  //     } else {
  //       // Primera vez → crear credencial en el dispositivo
  //       const userId = new TextEncoder().encode(String(this.identity.ID_USUARIO));
  //       const credential = await navigator.credentials.create({
  //         publicKey: {
  //           challenge,
  //           rp: { name: 'CompanyPCA', id: window.location.hostname },
  //           user: {
  //             id: userId,
  //             name: this.identity.USUARIO || String(this.identity.ID_USUARIO),
  //             displayName: (this.identity.APELLIDOS || '') + ' ' + (this.identity.NOMBRES || '')
  //           },
  //           pubKeyCredParams: [
  //             { alg: -7,   type: 'public-key' as PublicKeyCredentialType },
  //             { alg: -257, type: 'public-key' as PublicKeyCredentialType }
  //           ],
  //           authenticatorSelection: {
  //             authenticatorAttachment: 'platform',
  //             userVerification: 'required',
  //             residentKey: 'preferred'
  //           },
  //           timeout: 60000
  //         }
  //       }) as PublicKeyCredential;
  //       // Guardar credentialId en localStorage para próximas veces
  //       const b64 = btoa(String.fromCharCode(...new Uint8Array(credential.rawId)));
  //       localStorage.setItem(storageKey, b64);
  //     }
  //     return true;
  //   } catch (e: any) {
  //     if (e?.name === 'NotAllowedError') {
  //       this.mensajes.mensajeAdvertencia('Verificación cancelada');
  //     } else if (e?.name === 'NotSupportedError') {
  //       // Fallback a contraseña
  //       this.contraseniaInput = '';
  //       this.mostrarModalContrasenia = true;
  //       return false;
  //     } else {
  //       this.mensajes.mensajeError('No se pudo verificar la identidad');
  //     }
  //     return false;
  //   }
  // }

  // TEMPORALMENTE DESHABILITADO: modal contraseña aplazado junto con verificación biométrica
  // cerrarModalContrasenia() {
  //   this.mostrarModalContrasenia = false;
  //   this.contraseniaInput = '';
  //   this.tipoMarcacionPendiente = null;
  //   this.tipoAlmuerzoPendiente = null;
  // }

  // async confirmarConContrasenia() {
  //   if (!this.contraseniaInput.trim()) {
  //     this.mensajes.mensajeAdvertencia('Ingresa tu contraseña');
  //     return;
  //   }
  //   try {
  //     this.loading = true;
  //     await lastValueFrom(this._servicioAsistencia.verificarContrasenia(
  //       this.identity.ID_USUARIO, this.contraseniaInput
  //     ));
  //     this.mostrarModalContrasenia = false;
  //     this.contraseniaInput = '';
  //     if (this.tipoMarcacionPendiente) {
  //       await this._ejecutarMarcacion(this.tipoMarcacionPendiente);
  //     } else if (this.tipoAlmuerzoPendiente) {
  //       await this._ejecutarMarcacionAlmuerzo(this.tipoAlmuerzoPendiente);
  //     }
  //   } catch (e: any) {
  //     this.loading = false;
  //     this.mensajes.mensajeError(e?.error?.message || 'Contraseña incorrecta');
  //   }
  // }

  async _ejecutarMarcacion(tipo: 'ENTRADA' | 'SALIDA') {
    try {
      this.loading = true;

      this.entidadRegistroAsistencia = new EntidadRegistroAsistencia();
      this.entidadRegistroAsistencia.ID_USUARIO = this.identity.ID_USUARIO;
      if (!this.esRemanofactura) {
        this.entidadRegistroAsistencia.TIPO_MARCACION = tipo;
      }

      let response = await lastValueFrom(this._servicioAsistencia.registrarAsistencia(this.entidadRegistroAsistencia));
      this.mensajes.mensajeCorrecto(response.message);
      this.entidadRegistroAsistencia = new EntidadRegistroAsistencia();
      await this.obtenerMarcaciones();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);

      let mensaje = 'No se pudo registrar la asistencia';
      if (e.error?.errorTipo === 'IP_NO_VALIDA') {
        mensaje = 'No se puede realizar la marcación fuera de un establecimiento de CompanyPCA';
      } else if (e.error?.errorTipo === 'FRECUENCIA_MINIMA') {
        mensaje = e.error.message;
      } else if (e.error?.errorTipo === 'FUERA_DE_HORARIO') {
        mensaje = e.error.message;
      } else if (e?.error?.message) {
        mensaje = e.error.message;
      }

      this.mensajes.mensajeError(mensaje);
    }
  }

  async _ejecutarMarcacionAlmuerzo(tipoAlmuerzo: string) {
    try {
      this.loading = true;
      this.entidadRegistroAsistencia = new EntidadRegistroAsistencia();
      this.entidadRegistroAsistencia.ID_USUARIO = this.identity.ID_USUARIO;
      this.entidadRegistroAsistencia.TIPO_MARCACION = tipoAlmuerzo as any;
      let response = await lastValueFrom(this._servicioAsistencia.registrarAsistencia(this.entidadRegistroAsistencia));
      this.mensajes.mensajeCorrecto(response.message);
      this.entidadRegistroAsistencia = new EntidadRegistroAsistencia();
      await this.obtenerMarcaciones();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.mensajes.mensajeError(e?.error?.message || 'No se pudo registrar el almuerzo');
    }
  }

  getEntrada() {
    if (this.esRemanofactura) return this.vMarcaciones?.[0] || null;
    return this.vMarcaciones?.find(m => m?.TIPO_MARCACION === 'ENTRADA') || null;
  }

  getSalida() {
    if (this.esRemanofactura) return this.vMarcaciones?.[3] || null;
    return this.vMarcaciones?.find(m => m?.TIPO_MARCACION === 'SALIDA') || null;
  }

  getSalidaAlmuerzo() {
    if (this.esRemanofactura) return this.vMarcaciones?.[1] || null;
    return this.vMarcaciones?.find(m => m?.TIPO_MARCACION === 'ALMUERZO_SALIDA') || null;
  }

  getEntradaAlmuerzo() {
    if (this.esRemanofactura) return this.vMarcaciones?.[2] || null;
    return this.vMarcaciones?.find(m => m?.TIPO_MARCACION === 'ALMUERZO_ENTRADA') || null;
  }

  // Para los checkboxes de almuerzo (no Remanofactura)
  getMarcacionAlmuerzoTipo(tipo: 'ALMUERZO_SALIDA' | 'ALMUERZO_ENTRADA') {
    return this.vMarcaciones?.find(m => m?.TIPO_MARCACION === tipo) || null;
  }

  almuerzoBloquedoPorSalida(): boolean {
    return !!this.getSalida() && (!this.getMarcacionAlmuerzoTipo('ALMUERZO_SALIDA') || !this.getMarcacionAlmuerzoTipo('ALMUERZO_ENTRADA'));
  }

  puedeMarcarAlmuerzo(tipo: 'ALMUERZO_SALIDA' | 'ALMUERZO_ENTRADA'): boolean {
    if (!this.vMarcaciones) return false;
    if (this.getMarcacionAlmuerzoTipo(tipo)) return false; // ya marcado
    if (this.getSalida()) return false; // ya marcó salida, no puede registrar almuerzo
    if (tipo === 'ALMUERZO_SALIDA') {
      return !!this.getEntrada(); // requiere entrada previa
    }
    if (tipo === 'ALMUERZO_ENTRADA') {
      return !!this.getSalidaAlmuerzo() && !this.getMarcacionAlmuerzoTipo('ALMUERZO_ENTRADA');
    }
    return false;
  }

  // Obtener todas las marcaciones ordenadas por hora (sin modificar el array original)
  getMarcacionesOrdenadas(){
    if (!this.vMarcaciones || this.vMarcaciones.length === 0) {
      return [];
    }
    // Crear una copia del array antes de ordenar
    return [...this.vMarcaciones].sort((a, b) => {
      if (!a.HORA_MARCACION || !b.HORA_MARCACION) return 0;
      const horaA = moment(a.HORA_MARCACION, 'HH:mm:ss');
      const horaB = moment(b.HORA_MARCACION, 'HH:mm:ss');
      return horaA.diff(horaB);
    });
  }

  // Obtener la última marcación
  getUltimaMarcacion() {
    if (!this.vMarcaciones || this.vMarcaciones.length === 0) {
      return null;
    }
    const marcaciones = this.getMarcacionesOrdenadas();
    return marcaciones.length > 0 ? marcaciones[marcaciones.length - 1] : null;
  }

  // Validar tiempo mínimo entre marcaciones (1 hora)
  validarTiempoMinimo() {
    const ultimaMarcacion = this.getUltimaMarcacion();

    if (!ultimaMarcacion || !ultimaMarcacion.HORA_MARCACION || !ultimaMarcacion.FECHA_MARCACION) {
      return { valido: true, minutos: 0 };
    }

    try {
      // Combinar fecha y hora de la última marcación
      const fechaHoraUltima = moment(`${ultimaMarcacion.FECHA_MARCACION} ${ultimaMarcacion.HORA_MARCACION}`, 'YYYY-MM-DD HH:mm:ss');
      const horaActual = moment();
      const diferencia = horaActual.diff(fechaHoraUltima, 'minutes');

      const tiempoMinimoMinutos = 0; // 1 hora mínimo entre marcaciones

      return {
        valido: diferencia >= tiempoMinimoMinutos,
        minutos: Math.max(0, tiempoMinimoMinutos - diferencia)
      };
    } catch (e) {
      console.error('Error al validar tiempo mínimo:', e);
      return { valido: true, minutos: 0 };
    }
  }

  // Validar si está dentro del rango de horario permitido (con tolerancia)
  validarRangoHorario(): { valido: boolean, mensaje: string } {
    try {
      // Si no hay horario asignado, no validar
      if (!this.horarioUsuario?.HORARIO?.TRAMOS || this.horarioUsuario.HORARIO.TRAMOS.length === 0) {
        return { valido: true, mensaje: '' };
      }

      const horaActual = moment();
      const tramos = this.horarioUsuario.HORARIO.TRAMOS;

      // Margen de tolerancia: 2 horas antes y 2 horas después
      const margenMinutos = 120;

      // Verificar cada tramo
      for (const tramo of tramos) {
        const inicioTramo = moment(tramo.HORA_INICIO, 'HH:mm:ss');
        const finTramo = moment(tramo.HORA_FIN, 'HH:mm:ss');

        // Rango con tolerancia
        const inicioConTolerancia = moment(inicioTramo).subtract(margenMinutos, 'minutes');
        const finConTolerancia = moment(finTramo).add(margenMinutos, 'minutes');

        // Si está dentro del rango con tolerancia, permitir
        if (horaActual.isBetween(inicioConTolerancia, finConTolerancia, null, '[]')) {
          return { valido: true, mensaje: '' };
        }
      }

      // Si no está en ningún tramo (ni con tolerancia), rechazar
      const horasPermitidas = tramos.map((t: any) =>
        `${this.formatearHora(t.HORA_INICIO)} - ${this.formatearHora(t.HORA_FIN)}`
      ).join(' y ');

      return {
        valido: false,
        mensaje: `Solo puedes marcar asistencia dentro de tu horario asignado: ${horasPermitidas}`
      };
    } catch (e) {
      console.error('Error al validar rango de horario:', e);
      // En caso de error, permitir la marcación
      return { valido: true, mensaje: '' };
    }
  }


  puedeMarcarEntrada(): boolean {
    if (!this.vMarcaciones) return true;
    if (!this.validarTiempoMinimo().valido) return false;

    if (this.esRemanofactura) {
      const secuencia = ['ENTRADA', 'ALMUERZO_SALIDA', 'ALMUERZO_ENTRADA', 'SALIDA'];
      const siguiente = secuencia[this.vMarcaciones.length];
      return siguiente === 'ENTRADA' || siguiente === 'ALMUERZO_ENTRADA';
    }

    return !this.getEntrada();
  }

  puedeMarcarSalida(): boolean {
    if (!this.vMarcaciones) return false;
    if (!this.validarTiempoMinimo().valido) return false;

    if (this.esRemanofactura) {
      const secuencia = ['ENTRADA', 'ALMUERZO_SALIDA', 'ALMUERZO_ENTRADA', 'SALIDA'];
      const siguiente = secuencia[this.vMarcaciones.length];
      return siguiente === 'ALMUERZO_SALIDA' || siguiente === 'SALIDA';
    }

    // Si registró salida de almuerzo, debe registrar entrada de almuerzo antes de salir
    if (this.getMarcacionAlmuerzoTipo('ALMUERZO_SALIDA') && !this.getMarcacionAlmuerzoTipo('ALMUERZO_ENTRADA')) return false;
    return !!this.getEntrada() && !this.getSalida();
  }

  // Validar y mostrar error para entrada (solo al hacer click, no Remanofactura)
  validarYMostrarErrorEntrada(): boolean {
    if (!this.vMarcaciones) return true;

    const validacionRango = this.validarRangoHorario();
    if (!validacionRango.valido) {
      this.mensajes.mensajeError(validacionRango.mensaje);
      return false;
    }

    const validacionTiempo = this.validarTiempoMinimo();
    if (!validacionTiempo.valido) {
      this.mensajes.mensajeError(`Debe esperar al menos ${validacionTiempo.minutos} minuto(s) desde su última marcación`);
      return false;
    }

    if (this.getEntrada()) {
      this.mensajes.mensajeError('Ya registraste tu entrada del día');
      return false;
    }

    return true;
  }

  // Validar y mostrar error para salida (solo al hacer click, no Remanofactura)
  validarYMostrarErrorSalida(): boolean {
    if (!this.vMarcaciones) {
      this.mensajes.mensajeError('No se pudo obtener la información de marcaciones');
      return false;
    }

    const validacionRango = this.validarRangoHorario();
    if (!validacionRango.valido) {
      this.mensajes.mensajeError(validacionRango.mensaje);
      return false;
    }

    const validacionTiempo = this.validarTiempoMinimo();
    if (!validacionTiempo.valido) {
      this.mensajes.mensajeError(`Debe esperar al menos ${validacionTiempo.minutos} minuto(s) desde su última marcación`);
      return false;
    }

    if (!this.getEntrada()) {
      this.mensajes.mensajeError('Debe registrar una entrada antes de marcar salida');
      return false;
    }

    if (this.getMarcacionAlmuerzoTipo('ALMUERZO_SALIDA') && !this.getMarcacionAlmuerzoTipo('ALMUERZO_ENTRADA')) {
      this.mensajes.mensajeError('Debe registrar la entrada del almuerzo antes de marcar la salida');
      return false;
    }

    if (this.getSalida()) {
      this.mensajes.mensajeError('Ya registraste tu salida del día');
      return false;
    }

    return true;
  }

  getMensajeRestriccion(tipo: 'ENTRADA' | 'SALIDA'): string {
    if (!this.vMarcaciones) return '';

    const validacionTiempo = this.validarTiempoMinimo();
    if (!validacionTiempo.valido) return `Espere ${validacionTiempo.minutos} min más`;

    if (this.esRemanofactura) {
      const secuencia = ['ENTRADA', 'ALMUERZO_SALIDA', 'ALMUERZO_ENTRADA', 'SALIDA'];
      if (this.vMarcaciones.length >= 4) return 'Marcaciones completas';
      const siguiente = secuencia[this.vMarcaciones.length];
      if (tipo === 'ENTRADA' && (siguiente === 'ALMUERZO_SALIDA' || siguiente === 'SALIDA')) {
        return 'Primero registra la marcación de la derecha';
      }
      if (tipo === 'SALIDA' && (siguiente === 'ENTRADA' || siguiente === 'ALMUERZO_ENTRADA')) {
        return 'Primero registra la marcación de la izquierda';
      }
      return '';
    }

    if (tipo === 'ENTRADA') {
      if (this.getEntrada()) return 'Ya registraste tu entrada';
    }

    if (tipo === 'SALIDA') {
      if (!this.getEntrada()) return 'Primero registra una entrada';
      if (this.getMarcacionAlmuerzoTipo('ALMUERZO_SALIDA') && !this.getMarcacionAlmuerzoTipo('ALMUERZO_ENTRADA')) return 'Primero registra la entrada del almuerzo';
      if (this.getSalida()) return 'Ya registraste tu salida';
    }

    return '';
  }

  async obtenerHorarioUsuario() {
    try {
      const response = await lastValueFrom(
        this._servicioHorario.obtenerHorarioUsuario(this.identity.ID_USUARIO)
      );
      this.horarioUsuario = response.data;
    } catch (e: any) {
      console.log('Error al obtener horario:', e);
      // No mostrar error al usuario, simplemente no mostrar horario
      this.horarioUsuario = null;
    }
  }

  obtenerTextoHorario(): string {
    if (!this.horarioUsuario || !this.horarioUsuario.HORARIO ||
        !this.horarioUsuario.HORARIO.TRAMOS || this.horarioUsuario.HORARIO.TRAMOS.length === 0) {
      return 'Sin horario asignado';
    }

    const tramos = this.horarioUsuario.HORARIO.TRAMOS.map((t: any) =>
      `${this.formatearHora(t.HORA_INICIO)} - ${this.formatearHora(t.HORA_FIN)}`
    );

    return tramos.join(' y ');
  }

  formatearHora(hora: string): string {
    if (!hora) return '';
    // Convertir formato 24h a 12h con AM/PM
    const [horas, minutos] = hora.split(':');
    const h = parseInt(horas);
    const periodo = h >= 12 ? 'PM' : 'AM';
    const hora12 = h === 0 ? 12 : (h > 12 ? h - 12 : h);
    return `${hora12}:${minutos} ${periodo}`;
  }

  obtenerHorarioTarjeta(tipo: 'ENTRADA' | 'SALIDA' | 'ENTRADA_ALMUERZO' | 'SALIDA_ALMUERZO'): string {
    if (!this.horarioUsuario?.HORARIO?.TRAMOS || this.horarioUsuario.HORARIO.TRAMOS.length === 0) {
      return '';
    }

    try {
      const tramos = this.horarioUsuario.HORARIO.TRAMOS;

      if (tipo === 'ENTRADA') {
        // Primera entrada: inicio del primer tramo
        return this.formatearHora(tramos[0].HORA_INICIO);
      } else if (tipo === 'SALIDA') {
        // Última salida: fin del último tramo
        const ultimoTramo = tramos[tramos.length - 1];
        return this.formatearHora(ultimoTramo.HORA_FIN);
      } else if (tipo === 'SALIDA_ALMUERZO') {
        // Salida almuerzo: fin del primer tramo (solo si hay 2+ tramos definidos)
        if (tramos.length >= 2) {
          return this.formatearHora(tramos[0].HORA_FIN);
        }
      } else if (tipo === 'ENTRADA_ALMUERZO') {
        // Entrada almuerzo: inicio del segundo tramo
        if (tramos.length >= 2) {
          return this.formatearHora(tramos[1].HORA_INICIO);
        }
      }
      return '';
    } catch (e) {
      console.error('Error al obtener horario de tarjeta:', e);
      return '';
    }
  }

}
