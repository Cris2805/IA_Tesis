import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { ExcelService } from 'src/app/core/services/excel/excel.service.service';
import { MatricesService } from 'src/app/core/services/matrices/matrices.service';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-listado-contratos',
  standalone: true,
  imports: [FormsModule, CommonModule, ButtonComponent, NgSelectModule],
  templateUrl: './listado-contratos.component.html',
  styles: ``
})
export class ListadoContratosComponent implements OnInit {

  public loading: boolean = false;
  public dataContratos: any[] = [];
  public dataContratosFiltrada: any[] = [];

  // Paginación
  public currentPage: number = 1;
  public itemsPerPage: number = 10;
  public totalPages: number = 0;

  // Filtros
  public filtros = {
    palabra: '',
    estado: null as number | null
  };

  // Estadísticas
  public totalRegistros = 0;
  public totalActivos = 0;
  public totalInactivos = 0;

  // Opciones para filtros
  public estadosOpciones = [
    { value: 1, label: 'ACTIVO' },
    { value: 0, label: 'INACTIVO' }
  ];

  constructor(
    private mensajes: Mensajes,
    private _servicioExcel: ExcelService,
    private _servicioMatrices: MatricesService
  ) { }

  async ngOnInit() {
    await this.obtenerDatos();
  }

  async obtenerDatos() {
    try {
      this.loading = true;
      this.dataContratos = [];

      const busqueda = {
        palabra: this.filtros.palabra || '',
        estado: this.filtros.estado
      };

      const response = await lastValueFrom(this._servicioMatrices.obtenerListadoContratos(busqueda));
      const usuarios = response.data || [];

      // Procesar datos
      this.dataContratos = usuarios.map((usuario: any, index: number) => {
        const historialActual = usuario.HISTORIAL_EMPRESA?.find((h: any) => h.FECHA_SALIDA === null) ||
          usuario.HISTORIAL_EMPRESA?.[0];
        const primerHistorial = usuario.HISTORIAL_EMPRESA?.[usuario.HISTORIAL_EMPRESA.length - 1];

        // Estudios
        const estudios = usuario.ESTUDIO || [];
        const niveles: any = { PRIMARIA: 1, SECUNDARIA: 2, TECNICO: 3, UNIVERSITARIO: 4, POSTGRADO: 5 };
        const estudioMayor = estudios.sort((a: any, b: any) => (niveles[b.NIVEL] || 0) - (niveles[a.NIVEL] || 0))[0];

        // Licencia
        const licenciaVigente = usuario.LICENCIA?.[0];

        // Capacitaciones
        const capacitaciones = usuario.CAPACITACION || [];

        const normalizar = (val: any) => val ? String(val).toUpperCase() : '-';

        return {
          numero: index + 1,
          codigoSistema: usuario.ID_USUARIO || '-',
          cedula: usuario.IDENTIFICACION || '-',
          nombreCompleto: `${usuario.APELLIDOS || ''} ${usuario.NOMBRES || ''}`.trim().toUpperCase(),
          estado: usuario.ESTADO === 1 ? 'ACTIVO' : 'INACTIVO',
          fechaIngreso: primerHistorial?.FECHA_INGRESO ? new Date(primerHistorial.FECHA_INGRESO).toLocaleDateString('es-EC') : '-',
          fechaSalida: historialActual?.FECHA_SALIDA ? new Date(historialActual.FECHA_SALIDA).toLocaleDateString('es-EC') : '-',
          area: normalizar(historialActual?.Cargo?.Area?.DESCRIPCION),
          cargoIngreso: normalizar(primerHistorial?.Cargo?.DESCRIPCION),
          cargoActual: normalizar(historialActual?.Cargo?.DESCRIPCION),
          tipoContrato: normalizar(usuario.TIPO_CONTRATO),
          codigoSectorial: usuario.CODIGO_SECTORIAL || '-',
          corroboracion: normalizar(usuario.CORROBORACION),
          cargoIess: normalizar(usuario.CARGO_IESS),
          sbu: usuario.SBU || 0,
          bonoExtra: usuario.BONO_EXTRA ?? 0,
          bonoCampo: usuario.BONO_CAMPO ?? 0,
          fechaNacimiento: usuario.FECHA_NACIMIENTO ? new Date(usuario.FECHA_NACIMIENTO).toLocaleDateString('es-EC') : '-',
          edad: usuario.EDAD ?? '-',
          sexo: normalizar(usuario.SEXO),
          estadoCivil: normalizar(usuario.ESTADO_CIVIL),
          tipoSangre: normalizar(usuario.TIPO_SANGRE),
          celular: usuario.CELULAR || '-',
          correo: usuario.CORREO || '-',
          direccion: normalizar(usuario.DIRECCION),
          lugarNacimiento: normalizar(usuario.LUGAR_NACIMIENTO),
          lugarResidencia: normalizar(usuario.LUGAR_RESIDENCIA),
          provincia: normalizar(usuario.Canton?.PROVINCIA?.NOMBRE),
          numCargas: usuario.CARGA_FAMILIAR?.length || 0,
          numHijos: usuario.CARGAS_HIJOS ?? 0,
          contactoEmergencia: normalizar(usuario.CONTACTO),
          telefonoEmergencia: usuario.TELEFONO_CONTACTO || '-',
          banco: normalizar(usuario.BANCO),
          tipoCuenta: normalizar(usuario.TIPO_CUENTA),
          numeroCuenta: usuario.NUMERO_CUENTA || '-',
          nivelEstudio: normalizar(estudioMayor?.NIVEL),
          titulo: normalizar(estudioMayor?.TITULO),
          institucion: normalizar(estudioMayor?.INSTITUCION),
          registroSenescyt: normalizar(estudioMayor?.REGISTRO_SENESCYT),
          anioGrado: estudioMayor?.FECHA_GRADUACION ? new Date(estudioMayor.FECHA_GRADUACION).getFullYear() : '-',
          tipoLicencia: normalizar(licenciaVigente?.TIPO_LICENCIA),
          fechaVigenciaLicencia: licenciaVigente?.FECHA_CADUCIDAD ? new Date(licenciaVigente.FECHA_CADUCIDAD).toLocaleDateString('es-EC') : '-',
          puntosLicencia: licenciaVigente?.PUNTOS ?? '-',
          tallaBotas: normalizar(usuario.TALLA_BOTAS),
          tallaOverol: normalizar(usuario.TALLA_OVEROL),
          tallaCamisa: normalizar(usuario.TALLA_JEANS_CAMISA),
          tallaPantalon: normalizar(usuario.TALLA_JEANS_PANTALON),
          capacitaciones: capacitaciones.length > 0 ? 'SI' : 'NO',
          motivoSalida: normalizar(historialActual?.MOTIVO_SALIDA),
          _rawData: usuario
        };
      });

      // Ordenar por apellidos
      this.dataContratos = this.dataContratos.sort((a: any, b: any) =>
        a.nombreCompleto.localeCompare(b.nombreCompleto)
      );

      this.aplicarFiltrosLocales();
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

  aplicarFiltrosLocales() {
    this.dataContratosFiltrada = this.dataContratos.filter(item => {
      // Filtro por palabra (búsqueda exacta por cédula desde ng-select)
      const coincidePalabra = !this.filtros.palabra ||
        item.cedula === this.filtros.palabra;

      // Filtro por estado
      const coincideEstado = this.filtros.estado === null ||
        (this.filtros.estado === 1 && item.estado === 'ACTIVO') ||
        (this.filtros.estado === 0 && item.estado === 'INACTIVO');

      return coincidePalabra && coincideEstado;
    });

    this.calcularEstadisticas();
    this.currentPage = 1;
    this.totalPages = Math.ceil(this.dataContratosFiltrada.length / this.itemsPerPage);
  }

  calcularEstadisticas() {
    this.totalRegistros = this.dataContratosFiltrada.length;
    this.totalActivos = this.dataContratosFiltrada.filter(e => e.estado === 'ACTIVO').length;
    this.totalInactivos = this.dataContratosFiltrada.filter(e => e.estado === 'INACTIVO').length;
  }

  get datosPaginados(): any[] {
    const inicio = (this.currentPage - 1) * this.itemsPerPage;
    const fin = inicio + this.itemsPerPage;
    return this.dataContratosFiltrada.slice(inicio, fin);
  }

  ejecutarBusqueda() {
    this.obtenerDatos();
  }

  filtrarLocal() {
    this.aplicarFiltrosLocales();
  }

  limpiarFiltros() {
    this.filtros = {
      palabra: '',
      estado: null
    };
    this.ejecutarBusqueda();
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  getEstadoClass(estado: string): string {
    return estado === 'ACTIVO' ? 'badge-success' : 'badge-error';
  }

  async exportarExcel() {
    try {
      this.loading = true;

      if (this.dataContratosFiltrada.length === 0) {
        this.mensajes.mensajeError('No hay datos para exportar');
        this.loading = false;
        return;
      }

      const normalizar = (texto: any) => {
        if (texto === null || texto === undefined || texto === '') return '-';
        return String(texto).toUpperCase();
      };

      const datosExcel = this.dataContratosFiltrada.map((item: any, index: number) => {
        const usuario = item._rawData;
        const historialActual = usuario.HISTORIAL_EMPRESA?.find((h: any) => h.FECHA_SALIDA === null) ||
          usuario.HISTORIAL_EMPRESA?.[0];
        const primerHistorial = usuario.HISTORIAL_EMPRESA?.[usuario.HISTORIAL_EMPRESA.length - 1];
        const estudios = usuario.ESTUDIO || [];
        const niveles: any = { PRIMARIA: 1, SECUNDARIA: 2, TECNICO: 3, UNIVERSITARIO: 4, POSTGRADO: 5 };
        const estudioMayor = estudios.sort((a: any, b: any) => (niveles[b.NIVEL] || 0) - (niveles[a.NIVEL] || 0))[0];
        const licenciaVigente = usuario.LICENCIA?.[0];
        const capacitaciones = usuario.CAPACITACION || [];
        const numCargas = usuario.CARGA_FAMILIAR?.length || 0;

        return {
          'Nro': index + 1,
          'Código del Sistema': usuario.ID_USUARIO || '-',
          'Cédula / Pasaporte': usuario.IDENTIFICACION || '-',
          'Apellidos y Nombres': normalizar(`${usuario.APELLIDOS} ${usuario.NOMBRES}`),
          'Situación Laboral': usuario.ESTADO === 1 ? 'ACTIVO' : 'INACTIVO',
          'Fecha de Ingreso': primerHistorial?.FECHA_INGRESO ? new Date(primerHistorial.FECHA_INGRESO).toLocaleDateString('es-EC') : '-',
          'Fecha de Salida': historialActual?.FECHA_SALIDA ? new Date(historialActual.FECHA_SALIDA).toLocaleDateString('es-EC') : '-',
          'Área': normalizar(historialActual?.Cargo?.Area?.DESCRIPCION),
          'Cargo de Ingreso': normalizar(primerHistorial?.Cargo?.DESCRIPCION),
          'Cargo Actual / Salida': normalizar(historialActual?.Cargo?.DESCRIPCION),
          'Tipo de Contrato': normalizar(usuario.TIPO_CONTRATO),
          'Código Sectorial': normalizar(usuario.CODIGO_SECTORIAL),
          'Corroboración': normalizar(usuario.CORROBORACION),
          'Cargo IESS': normalizar(usuario.CARGO_IESS),
          'SBU': usuario.SBU || 0,
          'Bono Extra': usuario.BONO_EXTRA ?? 0,
          'Bono Campo': usuario.BONO_CAMPO ?? 0,
          'Fecha de Nacimiento': usuario.FECHA_NACIMIENTO ? new Date(usuario.FECHA_NACIMIENTO).toLocaleDateString('es-EC') : '-',
          'Edad': usuario.EDAD ?? '-',
          'Sexo': normalizar(usuario.SEXO),
          'Estado Civil': normalizar(usuario.ESTADO_CIVIL),
          'Tipo de Sangre': normalizar(usuario.TIPO_SANGRE),
          'Celular': usuario.CELULAR || '-',
          'Correo Electrónico': usuario.CORREO || '-',
          'Dirección Domicilio': normalizar(usuario.DIRECCION),
          'Lugar de Nacimiento': normalizar(usuario.LUGAR_NACIMIENTO),
          'Lugar de Residencia': normalizar(usuario.LUGAR_RESIDENCIA),
          'Provincia': normalizar(usuario.Canton?.PROVINCIA?.NOMBRE),
          'N° Cargas Familiares': numCargas,
          'N° Hijos': usuario.CARGAS_HIJOS ?? 0,
          'Contacto de Emergencia': normalizar(usuario.CONTACTO),
          'Teléfono de Emergencia': usuario.TELEFONO_CONTACTO || '-',
          'Banco': normalizar(usuario.BANCO),
          'Tipo de Cuenta': normalizar(usuario.TIPO_CUENTA),
          'Número de Cuenta': usuario.NUMERO_CUENTA || '-',
          'Nivel Máximo Alcanzado': normalizar(estudioMayor?.NIVEL),
          'Título Obtenido': normalizar(estudioMayor?.TITULO),
          'Institución': normalizar(estudioMayor?.INSTITUCION),
          'Registro SENESCYT': normalizar(estudioMayor?.REGISTRO_SENESCYT),
          'Año de Grado': estudioMayor?.FECHA_GRADUACION ? new Date(estudioMayor.FECHA_GRADUACION).getFullYear() : '-',
          'Tipo de Licencia': normalizar(licenciaVigente?.TIPO_LICENCIA),
          'Fecha de Vigencia': licenciaVigente?.FECHA_CADUCIDAD ? new Date(licenciaVigente.FECHA_CADUCIDAD).toLocaleDateString('es-EC') : '-',
          'Puntos Licencia': licenciaVigente?.PUNTOS ?? '-',
          'Botas': normalizar(usuario.TALLA_BOTAS),
          'Overol': normalizar(usuario.TALLA_OVEROL),
          'Jeans / Camisa': normalizar(usuario.TALLA_JEANS_CAMISA),
          'Jeans / Pantalón': normalizar(usuario.TALLA_JEANS_PANTALON),
          'Motivo de Salida': normalizar(historialActual?.MOTIVO_SALIDA)
        };
      });

      const sections = [
        { title: 'DATOS BÁSICOS', startCol: 1, endCol: 4, color: '1e2a4f' },
        { title: 'INFORMACIÓN LABORAL Y CONTRACTUAL', startCol: 5, endCol: 17, color: '1e2a4f' },
        { title: 'DATOS PERSONALES COMPLEMENTARIOS', startCol: 18, endCol: 30, color: 'fce39b' },
        { title: 'CONTACTO DE EMERGENCIA', startCol: 31, endCol: 32, color: 'fbcccb' },
        { title: 'DATOS BANCARIOS', startCol: 33, endCol: 35, color: '1e2a4f' },
        { title: 'INFORMACIÓN ACADÉMICA', startCol: 36, endCol: 40, color: '94d354' },
        { title: 'LICENCIA DE CONDUCIR', startCol: 41, endCol: 43, color: '558433' },
        { title: 'EPP', startCol: 44, endCol: 47, color: '404040' },
        { title: 'OTROS', startCol: 48, endCol: 48, color: '404040' }
      ];

      const fecha = new Date();
      const nombreArchivo = `Matriz_Contratos_${fecha.getDate()}-${fecha.getMonth() + 1}-${fecha.getFullYear()}`;

      await this._servicioExcel.exportAsExcelFileWithSections(
        datosExcel,
        sections,
        nombreArchivo,
        'Matriz de Contratos'
      );

      this.loading = false;
      this.mensajes.mensajeCorrecto('Excel exportado exitosamente');

    } catch (e: any) {
      this.loading = false;
      console.log(e);
      this.mensajes.mensajeError('Error al exportar Excel');
    }
  }
    filtrarEstado(estado: number | null) {
    this.filtros.estado = estado;
    this.aplicarFiltrosLocales(); // como tus filtros son locales, no llames al backend
  }
}
