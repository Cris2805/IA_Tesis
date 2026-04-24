import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { NgSelectModule } from '@ng-select/ng-select';
import { RouterLink } from '@angular/router';
import { lastValueFrom } from 'rxjs';

import { Mensajes } from 'src/app/core/constants/mensajes';
import { environment } from 'src/app/core/constants/global';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-listado-vacunas',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AngularSvgIconModule,
    NgSelectModule,
    RouterLink,
    BarraCargaComponent,
    TooltipComponent,
    ButtonComponent
  ],
  templateUrl: './listado-vacunas.component.html'
})
export class ListadoVacunasComponent implements OnInit {

  loading = false;

  // listado de usuarios
  data: any[] = [];
  dataOriginal: any[] = [];
  busqueda: EntidadBusqueda = new EntidadBusqueda();
  maximo = 0;
  currentPage = 1;
  totalPages = 0;

  // Usuarios activos para ng-select
  usuariosActivos: any[] = [];
  usuarioSeleccionado: number | null = null;

  // Filtros
  filtroEstado: string = 'todos'; // 'todos', 'proximas', 'vencidas'

  // tipos de vacuna (se cargan una sola vez)
  vTiposVacunas: any[] = [];

  // vacunas por usuario (ya calculadas con estado)
  vacunasPorUsuario: { [idUsuario: number]: any[] } = {};

  // rol por usuario
  rolesPorUsuario: { [idUsuario: number]: string } = {};

  // usuario expandido (flecha)
  expandedUsuarioId: number | null = null;

  // Getter para datos paginados
  get dataPaginados(): any[] {
    const inicio = (this.currentPage - 1) * this.busqueda.tamanioLote;
    const fin = inicio + this.busqueda.tamanioLote;
    return this.data.slice(inicio, fin);
  }

  constructor(
    private mensajes: Mensajes,
    private _servicioUsuario: UsuarioService,
    private _servicioExcel: ExcelService
  ) {}

  async ngOnInit() {
    this.busqueda.tamanioLote = 10;
    await this.cargarTiposVacunas();
    await this.cargarUsuariosActivos();
    await this.obtenerUsuariosBase();
  }

  async cargarUsuariosActivos() {
    try {
      const response = await lastValueFrom(this._servicioUsuario.obtenerUsuariosActivos());
      this.usuariosActivos = response.data || [];
    } catch (e: any) {
      console.log(e);
      this.mensajes.mensajeError('Error al cargar usuarios');
    }
  }

  filtrarPorEstado(estado: string) {
    this.filtroEstado = estado;
    this.aplicarFiltros();
  }

  onUsuarioChange() {
    this.aplicarFiltros();
  }

  aplicarFiltros() {
    let dataFiltrada = [...this.dataOriginal];

    // Filtro por usuario
    if (this.usuarioSeleccionado) {
      dataFiltrada = dataFiltrada.filter(u => u.ID_USUARIO === this.usuarioSeleccionado);
    }

    // Filtro por estado de vacunas usando las flags pre-calculadas del backend
    if (this.filtroEstado === 'proximas') {
      // Mostrar solo usuarios con vacunas aplicadas Y que tengan vacunas próximas (0-30 días)
      dataFiltrada = dataFiltrada.filter(u => u.TIENE_VACUNAS_PROXIMAS);
    } else if (this.filtroEstado === 'vencidas') {
      // Mostrar usuarios con vacunas vencidas O sin vacunas aplicadas
      dataFiltrada = dataFiltrada.filter(u => u.TIENE_VACUNAS_VENCIDAS);
    }
    // 'todos' no aplica filtro adicional

    this.data = dataFiltrada;
    this.maximo = this.data.length;
    this.totalPages = Math.ceil(this.maximo / this.busqueda.tamanioLote);
    if (this.currentPage > this.totalPages && this.totalPages > 0) {
      this.currentPage = this.totalPages;
    } else if (this.totalPages === 0) {
      this.currentPage = 1;
    }
  }

  // ========== LISTADO BÁSICO DE USUARIOS ==========

  async obtenerUsuariosBase() {
    try {
      this.loading = true;
      this.data = [];
      this.vacunasPorUsuario = {};

      // Usar el endpoint optimizado que pre-calcula los estados de vacunas
      const resp = await lastValueFrom(
        this._servicioUsuario.obtenerReporteVacunas()
      );

      const usuarios = resp.data || [];

      // Los usuarios ya vienen con las flags pre-calculadas:
      // - TIENE_VACUNAS_APLICADAS
      // - TIENE_VACUNAS_PROXIMAS
      // - TIENE_VACUNAS_VENCIDAS
      this.dataOriginal = usuarios;

      // Cargar roles desde el listado
      this.cargarRolesDesdeListado(usuarios);

      // Aplicar filtros después de cargar
      this.aplicarFiltros();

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

  ejecutarBusqueda() {
    this.currentPage = 1;
    this.busqueda.numeroPagina = 0;
    this.obtenerUsuariosBase();
  }

  // paginación - solo cambia de página, no vuelve a cargar datos
  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina = this.currentPage - 1;
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina = this.currentPage - 1;
    }
  }

  private cargarRolesDesdeListado(usuarios: any[]) {
    this.rolesPorUsuario = {};

    usuarios.forEach((u: any) => {
      const roles = u.USUARIO_ROL || u.Usuario_Rols || [];
      if (Array.isArray(roles) && roles.length > 0) {
        const rolSistema1 = roles.find((ur: any) =>
          ur.ROL && ur.ROL.ID_SISTEMA === 1
        );
        if (rolSistema1) {
          this.rolesPorUsuario[u.ID_USUARIO] = rolSistema1.ROL.DESCRIPCION;
        }
      }
    });
  }

  // ========== FLECHA / DETALLE VACUNAS ==========

  async toggleDetalle(usuario: any) {
    if (this.expandedUsuarioId === usuario.ID_USUARIO) {
      this.expandedUsuarioId = null;
      return;
    }

    this.expandedUsuarioId = usuario.ID_USUARIO;

    // si ya calculamos las vacunas de este usuario, no volvemos a pedir
    if (this.vacunasPorUsuario[usuario.ID_USUARIO]) {
      return;
    }

    await this.cargarVacunasUsuario(usuario.ID_USUARIO);
  }

  isExpanded(usuario: any): boolean {
    return this.expandedUsuarioId === usuario.ID_USUARIO;
  }

  // ========== CARGAR TIPOS VACUNAS (una sola vez) ==========

  async cargarTiposVacunas() {
    try {
      const response = await lastValueFrom(this._servicioUsuario.listarTiposVacunas());
      this.vTiposVacunas = response.sort((a: any, b: any) => a.ID_TIPO_VACUNA - b.ID_TIPO_VACUNA);
    } catch (e: any) {
      console.log(e);
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  // ========== CARGAR HSE DEL USUARIO Y CALCULAR VACUNAS ==========

  async cargarVacunasUsuario(idUsuario: number) {
    try {
      this.loading = true;

      const resp = await lastValueFrom(
        this._servicioUsuario.obtenerTodaInformacionUsuario(idUsuario)
      );

      const entidadUsuario = resp.data || {};
      const vacunasUsuario = entidadUsuario.VACUNAS || [];

      // Cargar rol si no está cargado
      if (!this.rolesPorUsuario[idUsuario]) {
        const roles = entidadUsuario.USUARIO_ROL || entidadUsuario.Usuario_Rols || [];
        if (Array.isArray(roles) && roles.length > 0) {
          const rolSistema1 = roles.find((ur: any) =>
            ur.ROL && ur.ROL.ID_SISTEMA === 1
          );
          if (rolSistema1) {
            this.rolesPorUsuario[idUsuario] = rolSistema1.ROL.DESCRIPCION;
          }
        }
      }

      // igualito que en HseComponent:
      let vVacunas: any[] = this.vTiposVacunas.map(tipoVacuna => {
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

      // aplicar reglas especiales
      this.calcularFechasRecomendadasDosis(vVacunas);

      // calcular estado final de cada vacuna
      const vacunasConEstado = this.calcularEstadoVacunas(vVacunas);

      // guardar en mapa
      this.vacunasPorUsuario[idUsuario] = vacunasConEstado;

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

  // ========== LÓGICA COPIADA / ADAPTADA DE HseComponent ==========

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

      // refuerzos ya aplicados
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
      ES_REFUERZO: esRefuerzo,
      FECHA_RECOMENDADA: null,
      DIAS_PARA_RECOMENDADA: null
    };
  }

  obtenerNombreDosis(numero: number): string {
    const nombres: { [key: number]: string } = {
      1: '1ra dosis', 2: '2da dosis', 3: '3ra dosis', 4: '4ta dosis', 5: '5ta dosis'
    };
    return nombres[numero] || `${numero}° dosis`;
  }

  private formatearFecha(fecha: Date): string {
    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, '0');
    const day = String(fecha.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private sumarMesesFecha(fechaStr: string, meses: number): string {
    const d = new Date(fechaStr);
    d.setMonth(d.getMonth() + meses);
    return this.formatearFecha(d);
  }

  private diasEntreHoyY(fechaStr: string): number {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const f = new Date(fechaStr);
    f.setHours(0, 0, 0, 0);

    const diff = f.getTime() - hoy.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  calcularFechasRecomendadasDosis(vVacunas: any[]) {
    for (const vacuna of vVacunas) {
      if (vacuna.ID_TIPO_VACUNA !== 4 && vacuna.ID_TIPO_VACUNA !== 5) continue;

      const dosisObligatorias = vacuna.dosis
        .filter((d: any) => !d.ES_REFUERZO)
        .sort((a: any, b: any) => a.NUMERO_DOSIS - b.NUMERO_DOSIS);

      for (let i = 0; i < dosisObligatorias.length; i++) {
        const dosis = dosisObligatorias[i];

        dosis.FECHA_RECOMENDADA = null;
        dosis.DIAS_PARA_RECOMENDADA = null;

        if (dosis.APLICADA || i === 0) continue;

        const dosisAnterior = dosisObligatorias[i - 1];
        if (!dosisAnterior || !dosisAnterior.APLICADA || !dosisAnterior.FECHA_APLICACION) continue;

        let meses = 0;

        if (vacuna.ID_TIPO_VACUNA === 4) {
          if (dosis.NUMERO_DOSIS === 2) meses = 1;
          else if (dosis.NUMERO_DOSIS === 3) meses = 6;
          else if (dosis.NUMERO_DOSIS === 4) meses = 12;
          else if (dosis.NUMERO_DOSIS === 5) meses = 12;
        }

        if (vacuna.ID_TIPO_VACUNA === 5) {
          if (dosis.NUMERO_DOSIS === 2) meses = 1;
          else if (dosis.NUMERO_DOSIS === 3) meses = 6;
        }

        if (meses > 0) {
          const fechaRec = this.sumarMesesFecha(dosisAnterior.FECHA_APLICACION, meses);
          dosis.FECHA_RECOMENDADA = fechaRec;
          dosis.DIAS_PARA_RECOMENDADA = this.diasEntreHoyY(fechaRec);
        }
      }
    }
  }

  calcularEstadoVacunas(vVacunas: any[]): any[] {
    return vVacunas.map(vacuna => {
      const dosisAplicadas = vacuna.dosis.filter((d: any) => d.APLICADA);
      const dosisObligatorias = vacuna.dosis.filter((d: any) => !d.ES_REFUERZO);
      const todasObligatoriasCompletas = dosisObligatorias.every((d: any) => d.APLICADA);

      let estado = 'pendiente';
      let mensaje = '';
      let proximaDosis: any = null;
      let diasRestantes = 0;

      if (dosisAplicadas.length === 0) {
        estado = 'pendiente';
        mensaje = 'No ha iniciado el esquema';
      } else if (!todasObligatoriasCompletas) {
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

  calcularProximaDosis(vacuna: any): { proximaDosis: any, diasRestantes: number } {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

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

// colores de texto según días
getDiasColorClass(dias: number): string {
  if (dias === null || dias === undefined) return 'text-gray-700';
  if (dias < 0)  return 'text-error';      // vencida
  if (dias <= 15) return 'text-warning';   // urgente
  if (dias <= 60) return 'text-info';      // próxima
  return 'text-success';                   // programada / lejos
}

// texto del estado según días
getEstadoTexto(dias: number): string {
  if (dias === null || dias === undefined) return '-';
  if (dias < 0)  return 'Vencida';
  if (dias <= 15) return 'Urgente';
  if (dias <= 60) return 'Próxima';
  return 'Programada';
}

// badge (clases) según días
getEstadoBadgeClass(dias: number): string {
  if (dias === null || dias === undefined) return 'badge-secondary';
  if (dias < 0)  return 'badge-error';
  if (dias <= 15) return 'badge-warning';
  if (dias <= 60) return 'badge-info';
  return 'badge-success';
}

// fila con fondo según días (opcional)
getRowClass(dias: number): string {
  if (dias === null || dias === undefined) return '';
  if (dias < 0)  return 'bg-red-50 dark:bg-red-900/10';
  if (dias <= 15) return 'bg-orange-50 dark:bg-orange-900/10';
  return '';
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
getEstadoTextoVacuna(vac: any): string {
  // Caso 1: no tiene ninguna dosis aplicada -> Urgente
  if (vac.dosisAplicadas === 0) {
    return 'Urgente';
  }

  // Caso 2: esquema completo sin próxima dosis -> Al día
  if (!vac.proximaDosis) {
    return 'Al día';
  }

  // Caso 3: tiene próxima dosis -> usamos días restantes
  return this.getEstadoTexto(vac.diasRestantes);
}

getEstadoBadgeClassVacuna(vac: any): string {
  // Caso 1: no tiene ninguna dosis aplicada -> warning
  if (vac.dosisAplicadas === 0) {
    return 'badge-warning';
  }

  // Caso 2: esquema completo sin proxima dosis -> verde
  if (!vac.proximaDosis) {
    return 'badge-success';
  }

  // Caso 3: tiene proxima dosis -> segun dias
  return this.getEstadoBadgeClass(vac.diasRestantes);
}

// Metodo para exportar vacunas a Excel con formato profesional
async exportarExcel() {
  try {
    this.loading = true;

    const datosExcel: any[] = [];
    let contador = 1;

    // Recorrer usuarios
    for (const usuario of this.data) {
      // Cargar vacunas del usuario si no estan cargadas
      if (!this.vacunasPorUsuario[usuario.ID_USUARIO]) {
        await this.cargarVacunasUsuario(usuario.ID_USUARIO);
      }

      const vacunas = this.vacunasPorUsuario[usuario.ID_USUARIO] || [];

      // Si el usuario no tiene vacunas cargadas, agregar una fila indicando estado
      if (vacunas.length === 0) {
        datosExcel.push({
          'Nro': contador++,
          'Cedula': usuario.IDENTIFICACION || '-',
          'Nombre Completo': `${usuario.APELLIDOS || ''} ${usuario.NOMBRES || ''}`.trim(),
          'Cargo': this.rolesPorUsuario[usuario.ID_USUARIO] || '-',
          'Vacuna': '-',
          'Dosis Aplicadas': 0,
          'Estado': 'Sin vacunas registradas',
          'Proxima Dosis': '-',
          'Dias Restantes': '-'
        });
        continue;
      }

      // Agregar una fila por cada tipo de vacuna
      for (const vac of vacunas) {
        datosExcel.push({
          'Nro': contador++,
          'Cedula': usuario.IDENTIFICACION || '-',
          'Nombre Completo': `${usuario.APELLIDOS || ''} ${usuario.NOMBRES || ''}`.trim(),
          'Cargo': this.rolesPorUsuario[usuario.ID_USUARIO] || '-',
          'Vacuna': vac.NOMBRE || '-',
          'Dosis Aplicadas': vac.dosisAplicadas || 0,
          'Estado': this.getEstadoTextoVacuna(vac),
          'Proxima Dosis': vac.proximaDosis?.fecha ? this.formatearFechaLegible(vac.proximaDosis.fecha) : '-',
          'Dias Restantes': vac.diasRestantes ?? '-'
        });
      }
    }

    if (datosExcel.length === 0) {
      this.mensajes.mensajeError('No hay datos para exportar');
      this.loading = false;
      return;
    }

    await this._servicioExcel.exportAsExcelFileWithStyle(
      datosExcel,
      `Reporte_Vacunas_${new Date().toISOString().split('T')[0]}`,
      'Vacunas'
    );

    this.mensajes.mensajeCorrecto('Excel exportado exitosamente');
    this.loading = false;
  } catch (e: any) {
    this.loading = false;
    console.log(e);
    this.mensajes.mensajeError('Error al exportar Excel');
  }
}
}