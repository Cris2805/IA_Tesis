import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';
import { EntidadActualizarInformacionHSE } from 'src/app/core/models/actualizar/EntidadActualizarInformacionHSE';
import { EntidadActualizarUsuario } from 'src/app/core/models/actualizar/EntidadActualizarUsuario';

@Component({
  selector: 'app-hse',
  standalone: true,
  imports: [CommonModule, AngularSvgIconModule, BarraCargaComponent, TooltipComponent],
  templateUrl: './hse.component.html',
  styles: ``
})
export class HseComponent implements OnInit {

  // generales
  public loading = false;
  public idUsuario: any;
  public identity: any;

  // entidad principal (como en editar-personal)
  public entidadActualizarUsuario: EntidadActualizarUsuario = new EntidadActualizarUsuario();
  public entidadActualizarInformacionHSE: EntidadActualizarInformacionHSE = new EntidadActualizarInformacionHSE();
  public entidadVerUsuario: any;
  
  // si tu template usa entidadUsuario, lo mantenemos también:
  public entidadUsuario: any;

  // vacunas
  public vTiposVacunas: any[] = [];
  public vVacunas: any[] = [];
  public vacunasConEstado: any[] = [];

  // licencias
  public vLicencias: any[] = [];

  // liberaciones
  public vLiberaciones: any[] = [];

  // certificaciones habilitantes
  public vTiposCertificaciones: any[] = [];
  public vCertificaciones: any[] = [];

  // manejo defensivo
  public manejoDefensivo = false;
  public manejoDefensivoEvidencia = '';
  public certificadoManejo = false;
  public certificadoManejoEvidencia = '';

  constructor(
    private mensajes: Mensajes,
    private _servicioUsuario: UsuarioService
  ) { }

  async ngOnInit() {

    this.identity = this._servicioUsuario.getIdentity();
    this.idUsuario = this.identity.ID_USUARIO;

    await this.obtenerTodaInformacionUsuario();
    await this.cargarTiposVacunas();
    await this.cargarTiposCertificaciones();
  }

  // obtención de información del usuario
async obtenerTodaInformacionUsuario() {
  try {
    this.loading = true;
    const response = await lastValueFrom(
      this._servicioUsuario.obtenerTodaInformacionUsuario(this.idUsuario)
    );

    this.entidadActualizarUsuario = response.data || {};
    this.entidadActualizarInformacionHSE = new EntidadActualizarInformacionHSE();
    this.entidadVerUsuario = response.data || {};
    this.entidadUsuario = response.data || {};

    // llenar la entidad de HSE desde el usuario
    this.entidadActualizarInformacionHSE.MANEJO_DEFENSIVO = !!response.data.MANEJO_DEFENSIVO;
    this.entidadActualizarInformacionHSE.CERTIFICADO_MANEJO_EMPRESA = !!response.data.CERTIFICADO_MANEJO_EMPRESA;
    this.entidadActualizarInformacionHSE.MANEJO_DEFENSIVO_EVIDENCIA = response.data.MANEJO_DEFENSIVO_EVIDENCIA || '';
    this.entidadActualizarInformacionHSE.CERTIFICADO_MANEJO_EVIDENCIA = response.data.CERTIFICADO_MANEJO_EVIDENCIA || '';

    if (!this.entidadActualizarUsuario.VACUNAS) {
      this.entidadActualizarUsuario.VACUNAS = [];
    }

    // ahora sí, usar la entidad de HSE:
    this.manejoDefensivo = this.entidadActualizarInformacionHSE.MANEJO_DEFENSIVO;
    this.manejoDefensivoEvidencia = this.entidadActualizarInformacionHSE.MANEJO_DEFENSIVO_EVIDENCIA || '';
    this.certificadoManejo = this.entidadActualizarInformacionHSE.CERTIFICADO_MANEJO_EMPRESA;
    this.certificadoManejoEvidencia = this.entidadActualizarInformacionHSE.CERTIFICADO_MANEJO_EVIDENCIA || '';

    // licencias y liberaciones (si vienen en response.data)
    this.vLicencias = (response.data.LICENCIA || []) as any[];      // o EntidadLicencia[]
    this.vLiberaciones = (response.data.LIBERACIONES_HSE || []) as any[]; // o EntidadLiberacion[]

    // certificaciones habilitantes
    this.vCertificaciones = (response.data.CERTIFICACIONES_HABILITANTES || []) as any[];

    this.loading = false;
  } catch (e: any) {
    this.loading = false;
    this.manejarError(e);
  }
}

private sumarMesesFecha(fechaStr: string, meses: number): string {
  const d = new Date(fechaStr);
  d.setMonth(d.getMonth() + meses);
  return this.formatearFecha(d); // ya tienes formatearFecha( Date -> yyyy-MM-dd )
}

private diasEntreHoyY(fechaStr: string): number {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const f = new Date(fechaStr);
  f.setHours(0, 0, 0, 0);

  const diff = f.getTime() - hoy.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}
calcularFechasRecomendadasDosis() {
  for (const vacuna of this.vVacunas) {
    // solo aplicamos reglas especiales a tétanos (4) y hepatitis a y b (5)
    if (vacuna.ID_TIPO_VACUNA !== 4 && vacuna.ID_TIPO_VACUNA !== 5) {
      continue;
    }

    const dosisObligatorias = vacuna.dosis
      .filter((d: any) => !d.ES_REFUERZO)
      .sort((a: any, b: any) => a.NUMERO_DOSIS - b.NUMERO_DOSIS);

    for (let i = 0; i < dosisObligatorias.length; i++) {
      const dosis = dosisObligatorias[i];

      // limpiar valores previos
      dosis.FECHA_RECOMENDADA = null;
      dosis.DIAS_PARA_RECOMENDADA = null;

      // si ya está aplicada no hacemos nada
      if (dosis.APLICADA || i === 0) {
        continue;
      }

      const dosisAnterior = dosisObligatorias[i - 1];

      // solo calculamos si la dosis anterior está aplicada y tiene fecha
      if (!dosisAnterior || !dosisAnterior.APLICADA || !dosisAnterior.FECHA_APLICACION) {
        continue;
      }

      let meses = 0;

      if (vacuna.ID_TIPO_VACUNA === 4) {
        // tétanos
        if (dosis.NUMERO_DOSIS === 2) { meses = 1; }      // 2da: 1 mes después de la 1ra
        else if (dosis.NUMERO_DOSIS === 3) { meses = 6; } // 3ra: 6 meses después de la 2da
        else if (dosis.NUMERO_DOSIS === 4) { meses = 12; } // 4ta: 1 año después de la 3ra
        else if (dosis.NUMERO_DOSIS === 5) { meses = 12; } // 5ta: 1 año después de la 4ta
      }

      if (vacuna.ID_TIPO_VACUNA === 5) {
        // hepatitis a y b
        if (dosis.NUMERO_DOSIS === 2) { meses = 1; }      // 2da: 1 mes después de la 1ra
        else if (dosis.NUMERO_DOSIS === 3) { meses = 6; } // 3ra: 6 meses después de la 2da
      }

      if (meses > 0) {
        const fechaRec = this.sumarMesesFecha(dosisAnterior.FECHA_APLICACION, meses);
        dosis.FECHA_RECOMENDADA = fechaRec;
        dosis.DIAS_PARA_RECOMENDADA = this.diasEntreHoyY(fechaRec);
      }
    }
  }
}

  // sección vacunas
  async cargarTiposVacunas() {
    try {
      this.loading = true;
      const response = await lastValueFrom(this._servicioUsuario.listarTiposVacunas());
      this.vTiposVacunas = response.sort((a: any, b: any) => a.ID_TIPO_VACUNA - b.ID_TIPO_VACUNA);
      await this.inicializarVacunasUsuario();

      // nuevo: calcular fechas recomendadas por dosis
      this.calcularFechasRecomendadasDosis();

      // ya existente
      this.calcularEstadoVacunas();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.manejarError(e);
    }
  }
  async inicializarVacunasUsuario() {
    const vacunasUsuario = this.entidadActualizarUsuario?.VACUNAS || [];

    this.vVacunas = this.vTiposVacunas.map(tipoVacuna => {
      const vacunasExistentes = vacunasUsuario
        .filter((v: any) => v.ID_TIPO_VACUNA === tipoVacuna.ID_TIPO_VACUNA);

      return {
        ID_TIPO_VACUNA: tipoVacuna.ID_TIPO_VACUNA,
        NOMBRE: tipoVacuna.NOMBRE,
        DOSIS_UNICA: tipoVacuna.DOSIS_UNICA,
        NUMERO_DOSIS: tipoVacuna.NUMERO_DOSIS,
        TIENE_REFUERZO: tipoVacuna.TIENE_REFUERZO,
        PERIODICIDAD_REFUERZO_ANIOS: tipoVacuna.PERIODICIDAD_REFUERZO_ANIOS,
        dosis: this.generarEstructuraDosis(tipoVacuna, vacunasExistentes)
      };
    });
  }

  generarEstructuraDosis(tipoVacuna: any, vacunasExistentes: any[]): any[] {
    const dosis: any[] = [];

    if (tipoVacuna.DOSIS_UNICA) {
      const dosisExistente = vacunasExistentes.find(v => v.NUMERO_DOSIS === 1);
      dosis.push(this.crearDosis(1, 'Dosis única', dosisExistente, false));
    } else {
      // dosis normales
      for (let i = 1; i <= tipoVacuna.NUMERO_DOSIS; i++) {
        const dosisExistente = vacunasExistentes.find(v => v.NUMERO_DOSIS === i);
        dosis.push(this.crearDosis(i, this.obtenerNombreDosis(i), dosisExistente, false));
      }

      // refuerzos
      if (tipoVacuna.TIENE_REFUERZO) {
        const refuerzosExistentes = vacunasExistentes
          .filter(v => v.NUMERO_DOSIS > tipoVacuna.NUMERO_DOSIS)
          .sort((a: any, b: any) => a.NUMERO_DOSIS - b.NUMERO_DOSIS);

        refuerzosExistentes.forEach((ref, idx) => {
          dosis.push({
            ID_VACUNA_USUARIO: ref.ID_VACUNA_USUARIO,
            NUMERO_DOSIS: ref.NUMERO_DOSIS,
            NOMBRE_DOSIS: `Refuerzo ${idx + 1}`,
            APLICADA: true,
            FECHA_APLICACION: ref.FECHA_APLICACION,
            FECHA_PROXIMA_DOSIS: ref.FECHA_PROXIMA_DOSIS,
            ES_REFUERZO: true
          });
        });
      }
    }

    return dosis;
  }

  crearDosis(numero: number, nombre: string, dosisExistente: any, esRefuerzo: boolean) {
    return {
      ID_VACUNA_USUARIO: dosisExistente?.ID_VACUNA_USUARIO || 0,
      NUMERO_DOSIS: numero,
      NOMBRE_DOSIS: nombre,
      APLICADA: !!dosisExistente,
      FECHA_APLICACION: dosisExistente?.FECHA_APLICACION || null,
      FECHA_PROXIMA_DOSIS: dosisExistente?.FECHA_PROXIMA_DOSIS || null,
      ES_REFUERZO: esRefuerzo
    };
  }

  obtenerNombreDosis(numero: number): string {
    const nombres: { [key: number]: string } = {
      1: '1ra dosis', 2: '2da dosis', 3: '3ra dosis', 4: '4ta dosis', 5: '5ta dosis'
    };
    return nombres[numero] || `${numero}° dosis`;
  }

  // cálculo del estado de vacunas
  calcularEstadoVacunas() {
  this.vacunasConEstado = this.vVacunas.map(vacuna => {
    const dosisAplicadas = vacuna.dosis.filter((d: any) => d.APLICADA);
    const dosisObligatorias = vacuna.dosis.filter((d: any) => !d.ES_REFUERZO);
    const todasObligatoriasCompletas = dosisObligatorias.every((d: any) => d.APLICADA);

    let estado = 'pendiente';
    let mensaje = '';
    let proximaDosis: any = null;
    let diasRestantes = 0;

    // 1) nunca se ha aplicado nada
    if (dosisAplicadas.length === 0) {
      estado = 'pendiente';
      mensaje = 'No ha iniciado el esquema';

    // 2) esquema incompleto (faltan dosis obligatorias)
    } else if (!todasObligatoriasCompletas) {
      // buscamos la dosis obligatoria pendiente más cercana que tenga fecha recomendada
      const dosisPendientesConFecha = dosisObligatorias
        .filter((d: any) => !d.APLICADA && d.FECHA_RECOMENDADA);

      if (dosisPendientesConFecha.length > 0) {
        const dosisObjetivo = dosisPendientesConFecha.reduce((best: any, d: any) => {
          const diasD = d.DIAS_PARA_RECOMENDADA ?? this.diasEntreHoyY(d.FECHA_RECOMENDADA);
          const diasBest = best.DIAS_PARA_RECOMENDADA ?? this.diasEntreHoyY(best.FECHA_RECOMENDADA);
          return Math.abs(diasD) < Math.abs(diasBest) ? d : best;
        });

        const dias = dosisObjetivo.DIAS_PARA_RECOMENDADA ?? this.diasEntreHoyY(dosisObjetivo.FECHA_RECOMENDADA);
        diasRestantes = dias;
        proximaDosis = {
          nombre: dosisObjetivo.NOMBRE_DOSIS,
          fecha: dosisObjetivo.FECHA_RECOMENDADA
        };

        if (dias < 0) {
          estado = 'vencida';
          mensaje = `${dosisObjetivo.NOMBRE_DOSIS} vencida hace ${Math.abs(dias)} días`;
        } else if (dias <= 30) {
          estado = 'proxima';
          mensaje = `${dosisObjetivo.NOMBRE_DOSIS} en ${dias} días`;
        } else {
          estado = 'pendiente';
          mensaje = 'Esquema incompleto';
        }
      } else {
        estado = 'pendiente';
        mensaje = 'Esquema incompleto';
      }

    // 3) todas las dosis obligatorias completas
    } else {
      const resultado = this.calcularProximaDosis(vacuna);
      proximaDosis = resultado.proximaDosis;
      diasRestantes = resultado.diasRestantes;

      if (proximaDosis) {
        if (diasRestantes < 0) {
          estado = 'vencida';
          mensaje = `Refuerzo vencido hace ${Math.abs(diasRestantes)} días`;
        } else if (diasRestantes <= 30) {
          estado = 'proxima';
          mensaje = `Próximo refuerzo en ${diasRestantes} días`;
        } else {
          estado = 'al_dia';
          mensaje = `Próximo refuerzo en ${diasRestantes} días`;
        }
      } else {
        estado = 'al_dia';
        mensaje = 'Esquema completo';
      }
    }

    return {
      ...vacuna,
      estado,
      mensaje,
      proximaDosis,
      diasRestantes,
      dosisAplicadas: dosisAplicadas.length
    };
  });
}


  verificarDosisObligatorias(vacuna: any): boolean {
    const dosisObligatorias = vacuna.dosis.filter((d: any) => !d.ES_REFUERZO);
    const dosisObligatoriasAplicadas = dosisObligatorias.filter((d: any) => d.APLICADA);
    return dosisObligatorias.length === dosisObligatoriasAplicadas.length;
  }

  calcularProximaDosis(vacuna: any): { proximaDosis: any, diasRestantes: number } {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    // buscar la última dosis aplicada
    const dosisAplicadas = vacuna.dosis
      .filter((d: any) => d.APLICADA && d.FECHA_APLICACION)
      .sort((a: any, b: any) => {
        const fechaA = new Date(a.FECHA_APLICACION);
        const fechaB = new Date(b.FECHA_APLICACION);
        return fechaB.getTime() - fechaA.getTime();
      });

    if (dosisAplicadas.length === 0) {
      return { proximaDosis: null, diasRestantes: 0 };
    }

    const ultimaDosis = dosisAplicadas[0];

    // si tiene fecha próxima dosis registrada, usar esa
    if (ultimaDosis.FECHA_PROXIMA_DOSIS) {
      const fechaProxima = new Date(ultimaDosis.FECHA_PROXIMA_DOSIS);
      fechaProxima.setHours(0, 0, 0, 0);
      const diferencia = fechaProxima.getTime() - hoy.getTime();
      const diasRestantes = Math.ceil(diferencia / (1000 * 60 * 60 * 24));

      return {
        proximaDosis: {
          nombre: 'Próxima dosis programada',
          fecha: ultimaDosis.FECHA_PROXIMA_DOSIS
        },
        diasRestantes
      };
    }

    // si tiene refuerzo, calcular basado en periodicidad
    if (vacuna.TIENE_REFUERZO && vacuna.PERIODICIDAD_REFUERZO_ANIOS) {
      const fechaUltimaDosis = new Date(ultimaDosis.FECHA_APLICACION);
      fechaUltimaDosis.setHours(0, 0, 0, 0);
      
      const fechaProximoRefuerzo = new Date(fechaUltimaDosis);
      fechaProximoRefuerzo.setFullYear(
        fechaProximoRefuerzo.getFullYear() + vacuna.PERIODICIDAD_REFUERZO_ANIOS
      );

      const diferencia = fechaProximoRefuerzo.getTime() - hoy.getTime();
      const diasRestantes = Math.ceil(diferencia / (1000 * 60 * 60 * 24));

      return {
        proximaDosis: {
          nombre: 'Próximo refuerzo',
          fecha: this.formatearFecha(fechaProximoRefuerzo)
        },
        diasRestantes
      };
    }

    return { proximaDosis: null, diasRestantes: 0 };
  }

  obtenerClaseEstado(estado: string): string {
    const clases: { [key: string]: string } = {
      'pendiente': 'bg-gray-100 text-gray-700 border-gray-300',
      'al_dia': 'bg-green-100 text-green-700 border-green-300',
      'proxima': 'bg-yellow-100 text-yellow-700 border-yellow-300',
      'vencida': 'bg-red-100 text-red-700 border-red-300'
    };
    return clases[estado] || clases['pendiente'];
  }

  obtenerIconoEstado(estado: string): string {
    const iconos: { [key: string]: string } = {
      'pendiente': 'icon-[tabler--clock]',
      'al_dia': 'icon-[tabler--check]',
      'proxima': 'icon-[tabler--alert-triangle]',
      'vencida': 'icon-[tabler--x]'
    };
    return iconos[estado] || iconos['pendiente'];
  }

  formatearFecha(fecha: Date): string {
    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, '0');
    const day = String(fecha.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  formatearFechaLegible(fecha: string): string {
    if (!fecha) return '';
    const date = new Date(fecha);
    const opciones: Intl.DateTimeFormatOptions = { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    };
    return date.toLocaleDateString('es-ES', opciones);
  }

  // utilidades
  obtenerNombreArchivo(rutaCompleta: string): string {
    if (!rutaCompleta) return '';
    return rutaCompleta.split('\\').pop()?.split('/').pop() || '';
  }

  redirectToExternalLink(archivo: any): void {
    if (!archivo) return;
    const url = environment.imagenUrl + archivo;
    window.open(url, '_blank');
  }

  manejarError(e: any) {
    console.log(e);
    if (e?.error?.message) {
      this.mensajes.mensajeError(e.error.message);
    } else {
      this.mensajes.mensajeError(environment.mensajeError);
    }
  }

  // métodos para contar vacunas por estado
  contarVacunasPorEstado(estado: string): number {
    return this.vacunasConEstado.filter(v => v.estado === estado).length;
  }

  get vacunasAlDia(): number {
    return this.contarVacunasPorEstado('al_dia');
  }

  get vacunasProximas(): number {
    return this.contarVacunasPorEstado('proxima');
  }

  get vacunasVencidas(): number {
    return this.contarVacunasPorEstado('vencida');
  }

  get vacunasPendientes(): number {
    return this.contarVacunasPorEstado('pendiente');
  }

  // sección certificaciones habilitantes
  async cargarTiposCertificaciones() {
    try {
      this.loading = true;
      const response = await lastValueFrom(this._servicioUsuario.listarTiposCertificacionesHabilitantes());
      this.vTiposCertificaciones = response.sort((a: any, b: any) => a.ID_TIPO_CERTIFICACION - b.ID_TIPO_CERTIFICACION);
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.manejarError(e);
    }
  }

  tieneCertificacion(idTipoCertificacion: number): boolean {
    return this.vCertificaciones.some(cert => cert.ID_TIPO_CERTIFICACION === idTipoCertificacion && cert.ESTADO);
  }

  getCertificacionesActivas(): any[] {
    return this.vCertificaciones.filter(cert => cert.ESTADO);
  }

  obtenerNombreCertificacion(idTipoCertificacion: number): string {
    const tipo = this.vTiposCertificaciones.find(t => t.ID_TIPO_CERTIFICACION === idTipoCertificacion);
    return tipo ? tipo.NOMBRE : 'Certificación';
  }

}