import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';
import {  ElementRef, ViewChild } from '@angular/core';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-listado-personal',
  standalone: true,
  imports: [FormsModule, AngularSvgIconModule, CommonModule, BarraCargaComponent, RouterLink, TooltipComponent, ButtonComponent],
  templateUrl: './listado-personal.component.html',
})

export class ListadoPersonalComponent {
  public loading: boolean = false
  public busqueda: EntidadBusqueda = new EntidadBusqueda
  public maximo = 0;
  public currentPage: number = 1;
  public totalPages: number = 0;
  public data: any = [];
  public estadoFiltro: string = 'TODOS'; 

  constructor(
    private mensajes: Mensajes,
    private _servicioUsuario: UsuarioService,
    private _servicioExcel: ExcelService
  ) { }
  async ngOnInit() {
   // initFlowbite();
   this.busqueda.tamanioLote=12
    await this.obtenerUsuarios();

  }
  


  async obtenerUsuarios() {
    try {
      this.loading = true;
      this.data = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerUsuarios(this.busqueda));
      this.data = response.data
      console.log("usuarios", this.data)
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalUsuarios(this.busqueda));
      this.maximo = response2.data
      console.log("total", this.maximo)
      this.updatePaginatedData();
      this.totalPages = Math.ceil(this.maximo / this.busqueda.tamanioLote);
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e)
      if (e.error.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  construirImagen(imagen: string) {
    if (!imagen) {
        return './assets/icons/heroicons/solid/user.svg';
    }
    return environment.imagenUrl + imagen;
  }


  ejecutarBusqueda() {
    this.currentPage = 1
    this.busqueda.numeroPagina = 0
    this.obtenerUsuarios()
  }

  cambiarEstadoFiltro(estado: string) {
    this.estadoFiltro = estado;
    this.currentPage = 1;
    this.busqueda.numeroPagina = 0;

    // Asignar valor de estado a la búsqueda
    if (estado === 'TODOS') {
      this.busqueda.estado = null;
    } else if (estado === 'ACTIVOS') {
      this.busqueda.estado = 1;
    } else if (estado === 'INACTIVOS') {
      this.busqueda.estado = 0;
    }

    this.obtenerUsuarios();
  }

  updatePaginatedData() {
    const startIndex = (this.currentPage - 1) * this.busqueda.tamanioLote;
    const endIndex = startIndex + this.busqueda.tamanioLote;
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina--
      this.obtenerUsuarios()

    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina++
      this.obtenerUsuarios()
    }
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages || page === this.currentPage) return;
    this.busqueda.numeroPagina = page - 1;
    this.currentPage = page;
    this.obtenerUsuarios();
  }

  getPageRange(): number[] {
    const delta = 2;
    const range: number[] = [];
    const left = Math.max(2, this.currentPage - delta);
    const right = Math.min(this.totalPages - 1, this.currentPage + delta);

    range.push(1);
    if (left > 2) range.push(-1);
    for (let i = left; i <= right; i++) range.push(i);
    if (right < this.totalPages - 1) range.push(-1);
    if (this.totalPages > 1) range.push(this.totalPages);

    return range;
  }


  async actualizarEstadoUsuario(id:any, estado:any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.actualizarEstadoUsuario(id,estado));
      this.data = response.data
      this.mensajes.mensajeCorrecto(response.message);
      this.loading = false;
      await this.obtenerUsuarios()
    } catch (e: any) {
      this.loading = false;
      console.log(e)
      if (e.error.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

async exportarPersonalExcel() {
  try {
    this.loading = true;

    // Obtener usuarios con información completa
    const response = await lastValueFrom(
      this._servicioUsuario.exportarUsuariosCompletos(this.busqueda)
    );
    let usuarios = response.data || [];

    if (usuarios.length === 0) {
      this.mensajes.mensajeError('No hay datos para exportar');
      this.loading = false;
      return;
    }

    // Ordenar por apellidos y nombres
    usuarios = usuarios.sort((a: any, b: any) => {
      const nombreA = `${a.APELLIDOS || ''} ${a.NOMBRES || ''}`.toUpperCase();
      const nombreB = `${b.APELLIDOS || ''} ${b.NOMBRES || ''}`.toUpperCase();
      return nombreA.localeCompare(nombreB);
    });

    // Función auxiliar para normalizar texto
    const normalizar = (texto: any) => {
      if (texto === null || texto === undefined || texto === '') return '-';
      return String(texto).toUpperCase();
    };

    // Procesar datos para Excel
    const datosExcel = usuarios.map((usuario: any, index: number) => {

      // Historial de empresa
      const historialActual =
        usuario.HISTORIAL_EMPRESA?.find((h: any) => h.FECHA_SALIDA === null) ||
        usuario.HISTORIAL_EMPRESA?.[0];

      const primerHistorial =
        usuario.HISTORIAL_EMPRESA?.[usuario.HISTORIAL_EMPRESA.length - 1];

      // Estudios (nivel máximo alcanzado)
      const estudios = usuario.ESTUDIO || [];
      const niveles: any = {
        PRIMARIA: 1,
        SECUNDARIA: 2,
        TECNICO: 3,
        UNIVERSITARIO: 4,
        POSTGRADO: 5
      };

      const estudioMayor = estudios.sort(
        (a: any, b: any) =>
          (niveles[b.NIVEL] || 0) - (niveles[a.NIVEL] || 0)
      )[0];

      // Licencia vigente
      const licenciaVigente = usuario.LICENCIA?.[0];

      // Capacitaciones
      const capacitaciones = usuario.CAPACITACION || [];
      const tieneCapacitaciones = capacitaciones.length > 0;
      const estudiosEnCurso = capacitaciones.some((c: any) => c.ESTUDIOS_EN_CURSO);
      const riesgoConstruccion = capacitaciones.some((c: any) => c.RIESGOS_LABORALES_CONSTRUCCION);
      const riesgoElectricos = capacitaciones.some((c: any) => c.RIESGOS_LABORALES_ELECTRICOS);

      // Cargas familiares
      const numCargas = usuario.CARGA_FAMILIAR?.length || 0;
      // Retornar fila para Excel
      return {
        // Datos básicos
        'Nro': index + 1,
        'Código del Sistema': usuario.ID_USUARIO || '-',
        'Cédula / Pasaporte': usuario.IDENTIFICACION || '-',
        'Apellidos y Nombres': normalizar(`${usuario.APELLIDOS} ${usuario.NOMBRES}`),

        // Información laboral y contractual
        'Situación Laboral': usuario.ESTADO === 1 ? 'ACTIVO' : 'INACTIVO',
        'Fecha de Ingreso': primerHistorial?.FECHA_INGRESO
          ? new Date(primerHistorial.FECHA_INGRESO).toLocaleDateString('es-EC')
          : '-',
        'Fecha de Salida': historialActual?.FECHA_SALIDA
          ? new Date(historialActual.FECHA_SALIDA).toLocaleDateString('es-EC')
          : '-',
        'Área': normalizar(historialActual?.CARGO?.AREA?.DESCRIPCION),
        'Cargo de Ingreso': normalizar(primerHistorial?.CARGO?.DESCRIPCION),
        'Cargo Actual / Salida': normalizar(historialActual?.CARGO?.DESCRIPCION),
        'Tipo de Contrato': normalizar(historialActual?.TIPO_CONTRATO),
        'Código Sectorial': normalizar(historialActual?.CODIGO_SECTORIAL),
        'Corroboración': normalizar(historialActual?.CORROBORACION),
        'Cargo IESS': normalizar(historialActual?.CARGO_IESS),
        'SBU': historialActual?.SALARIO || 0,
        'Bono Extra': historialActual?.BONO_EXTRA ?? 0,
        'Bono Campo': historialActual?.BONO_CAMPO ?? 0,

        // Datos personales complementarios
        'Fecha de Nacimiento': usuario.FECHA_NACIMIENTO
          ? new Date(usuario.FECHA_NACIMIENTO).toLocaleDateString('es-EC')
          : '-',
        'Edad': usuario.EDAD ?? '-',
        'Sexo': normalizar(usuario.SEXO),
        'Estado Civil': normalizar(usuario.ESTADO_CIVIL),
        'Tipo de Sangre': normalizar(usuario.TIPO_SANGRE),
        'Celular': usuario.CELULAR || '-',
        'Correo Electrónico': usuario.CORREO || '-',
        'Dirección Domicilio': normalizar(usuario.DIRECCION),
        'Lugar de Nacimiento': normalizar(usuario.LUGAR_NACIMIENTO),
        'Lugar de Residencia': normalizar(usuario.LUGAR_RESIDENCIA),
        'Provincia': normalizar(usuario.CANTON?.PROVINCIA?.NOMBRE),
        'N° Cargas Familiares': numCargas,
        'N° Hijos': usuario.CARGAS_HIJOS ?? 0,

        // Contacto de emergencia
        'Contacto de Emergencia': normalizar(usuario.CONTACTO),
        'Teléfono de Emergencia': usuario.TELEFONO_CONTACTO || '-',

        // Datos bancarios
        'Forma de Pago': usuario.NUMERO_CUENTA ? 'TRANSFERENCIA' : '-',
        'Banco': normalizar(usuario.BANCO),
        'Tipo de Cuenta': normalizar(usuario.TIPO_CUENTA),
        'Número de Cuenta': usuario.NUMERO_CUENTA || '-',

        // Información académica
        'Nivel Máximo Alcanzado': normalizar(estudioMayor?.NIVEL),
        'Título Obtenido': normalizar(estudioMayor?.TITULO),
        'Institución': normalizar(estudioMayor?.INSTITUCION),
        'Registro SENESCYT': normalizar(estudioMayor?.REGISTRO_SENESCYT),
        'Año de Grado': estudioMayor?.FECHA_GRADUACION
          ? new Date(estudioMayor.FECHA_GRADUACION).getFullYear()
          : '-',

        // Capacitaciones
        'Capacitaciones': tieneCapacitaciones ? 'SI' : 'NO',
        'Estudios en Curso': estudiosEnCurso ? 'SI' : 'NO',
        'Riesgos Construcción': riesgoConstruccion ? 'SI' : 'NO',
        'Riesgos Eléctricos': riesgoElectricos ? 'SI' : 'NO',

        // Licencia de conducir
        'Tipo de Licencia': normalizar(licenciaVigente?.TIPO_LICENCIA),
        'Fecha de Vigencia': licenciaVigente?.FECHA_CADUCIDAD
          ? new Date(licenciaVigente.FECHA_CADUCIDAD).toLocaleDateString('es-EC')
          : '-',
        'Puntos Licencia': licenciaVigente?.PUNTOS ?? '-',

        // Fondos de reserva
        'Solicitud Fondos de Reserva': normalizar(historialActual?.SOLICITUD_FONDOS_RESERVA),
        'Vencimiento Fondos de Reserva': historialActual?.VENCIMIENTO_FONDOS_RESERVA
          ? new Date(historialActual.VENCIMIENTO_FONDOS_RESERVA).toLocaleDateString('es-EC')
          : '-',

        // EPP
        'Botas': normalizar(historialActual?.TALLA_BOTAS),
        'Overol': normalizar(historialActual?.TALLA_OVEROL),
        'Jeans / Camisa': normalizar(historialActual?.TALLA_JEANS_CAMISA),
        'Jeans / Pantalón': normalizar(historialActual?.TALLA_JEANS_PANTALON),

        // Beneficios corporativos
        'Hospedaje y Alimentación': historialActual?.BENEFICIO_HOSPEDAJE_ALIMENTACION ? 'SI' : 'NO',
        'Tarjeta TÍA': historialActual?.BENEFICIO_TARJETA_TIA ? 'SI' : 'NO',
        'Monto Tarjeta TÍA': historialActual?.MONTO_TARJETA_TIA ?? '-',

        // Otros
        'Motivo de Salida': normalizar(historialActual?.MOTIVO_SALIDA)
      };
    });

    // Definición de secciones del Excel
   const sections = [
  { title: 'DATOS BÁSICOS', startCol: 1, endCol: 4, color: '1e2a4f' },
  { title: 'INFORMACIÓN LABORAL Y CONTRACTUAL', startCol: 5, endCol: 16, color: '1e2a4f' },
  { title: 'DATOS PERSONALES COMPLEMENTARIOS', startCol: 17, endCol: 30, color: 'fce39b' },
  { title: 'CONTACTO DE EMERGENCIA', startCol: 31, endCol: 32, color: 'fbcccb' },
  { title: 'DATOS BANCARIOS', startCol: 33, endCol: 36, color: '1e2a4f' },
  { title: 'INFORMACIÓN ACADÉMICA', startCol: 37, endCol: 41, color: '94d354' },
  { title: 'CAPACITACIONES', startCol: 42, endCol: 45, color: '558433' },
  { title: 'LICENCIA DE CONDUCIR', startCol: 46, endCol: 48, color: '558433' },
  { title: 'FONDOS DE RESERVA', startCol: 49, endCol: 50, color: '404040' },
  { title: 'EPP', startCol: 51, endCol: 54, color: '404040' },
  { title: 'BENEFICIOS CORPORATIVOS', startCol: 55, endCol: 57, color: '404040' }
];

    // Exportar Excel
    const fecha = new Date();
    const nombreArchivo = `Listado_Personal_${fecha.getDate()}-${fecha.getMonth() + 1}-${fecha.getFullYear()}`;

    await this._servicioExcel.exportAsExcelFileWithSections(
      datosExcel,
      sections,
      nombreArchivo,
      'Listado de Personal'
    );

    this.mensajes.mensajeCorrecto('Excel exportado exitosamente');
    this.loading = false;

  } catch (e: any) {
    this.loading = false;
    console.error(e);
    this.mensajes.mensajeError('Error al exportar Excel');
  }
}


}
