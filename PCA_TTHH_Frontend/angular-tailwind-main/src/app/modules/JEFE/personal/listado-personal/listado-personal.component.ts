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

  public identity: any;

  constructor(
    private mensajes: Mensajes,
    private _servicioUsuario: UsuarioService,
    private _servicioExcel: ExcelService
  ) { }

 
  async ngOnInit() {
   // initFlowbite();
    this.busqueda.tamanioLote=12
    this.identity = this._servicioUsuario.getIdentity();
    console.log("identity", this.identity);
    
    await this.obtenerUsuarios();

  }

  async obtenerUsuarios() {
    try {
      this.loading = true;
      this.data = [];

      // Validar que tenga HISTORIAL_EMPRESA
      if (!this.identity?.HISTORIAL_EMPRESA || this.identity.HISTORIAL_EMPRESA.length === 0) {
        console.warn('Usuario no tiene historial de empresa activo');
        this.mensajes.mensajeError('No tienes un historial de empresa activo. Contacta con RRHH.');
        this.loading = false;
        return;
      }

      // Obtener el idArea del identity
      const idArea = this.identity.HISTORIAL_EMPRESA[0].CARGO.ID_AREA;

      let response = await lastValueFrom(this._servicioUsuario.obtenerUsuariosPorArea(idArea, this.busqueda));
      this.data = response.data;
      console.log("usuarios", this.data);

      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalUsuariosPorArea(idArea, this.busqueda));
      this.maximo = response2.data;
      console.log("total", this.maximo);

      this.updatePaginatedData();
      this.totalPages = Math.ceil(this.maximo / this.busqueda.tamanioLote);
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      if (e.error.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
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

      // Obtener todos los usuarios con información completa
      const response = await lastValueFrom(this._servicioUsuario.exportarUsuariosCompletos(this.busqueda));
      let usuarios = response.data || [];

      if (usuarios.length === 0) {
        this.mensajes.mensajeError('No hay datos para exportar');
        this.loading = false;
        return;
      }

      // Ordenar alfabéticamente por apellidos y nombres
      usuarios = usuarios.sort((a: any, b: any) => {
        const nombreA = `${a.APELLIDOS || ''} ${a.NOMBRES || ''}`.trim().toUpperCase();
        const nombreB = `${b.APELLIDOS || ''} ${b.NOMBRES || ''}`.trim().toUpperCase();
        return nombreA.localeCompare(nombreB);
      });

      // Procesar datos para Excel
      const datosExcel = usuarios.map((usuario: any, index: number) => {
        // Historial empresa actual
        const historialActual = usuario.HISTORIAL_EMPRESA?.find((h: any) => h.FECHA_SALIDA === null) ||
                                usuario.HISTORIAL_EMPRESA?.[0];

        // Primer historial
        const primerHistorial = usuario.HISTORIAL_EMPRESA?.[usuario.HISTORIAL_EMPRESA.length - 1];

        // Estudio de mayor nivel
        const estudios = usuario.ESTUDIO || [];
        const estudioMayor = estudios.sort((a: any, b: any) => {
          const niveles: any = { 'PRIMARIA': 1, 'SECUNDARIA': 2, 'TECNICO': 3, 'UNIVERSITARIO': 4, 'POSTGRADO': 5 };
          return (niveles[b.NIVEL_INSTRUCCION] || 0) - (niveles[a.NIVEL_INSTRUCCION] || 0);
        })[0];
        const licenciaVigente = usuario.LICENCIA?.[0];
        // Licencia vigente

        // Función auxiliar para normalizar texto a mayúsculas
        const normalizar = (texto: any) => {
          if (!texto || texto === '-') return '-';
          return String(texto).toUpperCase();
        };

        // Contar cargas familiares
        const numHijos = usuario.CARGA_FAMILIAR?.filter((cf: any) => cf.PARENTESCO && cf.PARENTESCO.toUpperCase().includes('HIJO')).length || 0;
        const numCargas = usuario.CARGA_FAMILIAR?.length || 0;

        return {
          // === DATOS BÁSICOS (1–4) ===
          'Nro': index + 1,
          'Código del Sistema': usuario.ID_USUARIO || '-',
          'Cédula / Pasaporte': usuario.IDENTIFICACION || '-',
          'Apellidos y Nombres': normalizar(`${usuario.APELLIDOS} ${usuario.NOMBRES}`),

          // === INFORMACIÓN LABORAL Y CONTRACTUAL (5–11) ===
          'Situación Laboral': usuario.ESTADO === 1 ? 'activo' : 'inactivo',
          'Fecha de Ingreso': primerHistorial?.FECHA_INGRESO ? new Date(primerHistorial.FECHA_INGRESO).toLocaleDateString('es-EC') : '-',
          'Fecha de Salida': historialActual?.FECHA_SALIDA ? new Date(historialActual.FECHA_SALIDA).toLocaleDateString('es-EC') : '-',
          'Área': normalizar(historialActual?.CARGO?.AREA?.DESCRIPCION),
          'Cargo de Ingreso': normalizar(primerHistorial?.CARGO?.DESCRIPCION),
          'Cargo Actual / Salida': normalizar(historialActual?.CARGO?.DESCRIPCION),
          'Tipo de Contrato (Historial)': normalizar(historialActual?.TIPO_INGRESO),
          'SBU': historialActual?.SALARIO || 0,
          // === INFORMACIÓN LABORAL ADICIONAL (12–16) ===
          

          // === DATOS PERSONALES COMPLEMENTARIOS ===
          'Fecha de Nacimiento': usuario.FECHA_NACIMIENTO ? new Date(usuario.FECHA_NACIMIENTO).toLocaleDateString('es-EC') : '-',
          'Edad': normalizar(usuario.EDAD),
          'Sexo': normalizar(usuario.SEXO),
          'Estado Civil': normalizar(usuario.ESTADO_CIVIL),
          'Tipo de Sangre': normalizar(usuario.TIPO_SANGRE),
          'Celular': usuario.CELULAR || '-',
          'Correo Electrónico': usuario.CORREO || '-',
          'Dirección de Domicilio': normalizar(usuario.DIRECCION),
          'Lugar de Nacimiento': normalizar(usuario.CANTON?.NOMBRE),
          'Lugar de Residencia': normalizar(usuario.CANTON?.NOMBRE),
          'Provincia': normalizar(usuario.CANTON?.PROVINCIA?.NOMBRE),
          'N° de Cargas Familiares': numCargas,
          'N° de Hijos': numHijos,

          // === CONTACTO DE EMERGENCIA ===
          'Apellido-Nombre Contacto': normalizar(usuario.CONTACTO),
          'Teléfono de Emergencia': usuario.TELEFONO_CONTACTO || '-',

          // === DATOS BANCARIOS ===
          'Forma de Pago/Cuenta Bancaria': usuario.NUMERO_CUENTA ? 'TRANSFERENCIA' : '-',
          'Banco': normalizar(usuario.BANCO),
          'Tipo de Cuenta': normalizar(usuario.TIPO_CUENTA),
          'Número de Cuenta': usuario.NUMERO_CUENTA || '-',

          // === INFORMACIÓN ACADÉMICA / NIVEL DE ESTUDIOS ===
          'Nivel Máximo Alcanzado': normalizar(estudioMayor?.NIVEL),
          'Título Obtenido': normalizar(estudioMayor?.TITULO),
          'Institución': normalizar(estudioMayor?.INSTITUCION),
          'Año de Grado': estudioMayor?.FECHA_GRADUACION ? new Date(estudioMayor.FECHA_GRADUACION).getFullYear() : '-',

          // === LICENCIA DE CONDUCIR ===
          'Tipo de Licencia': normalizar(licenciaVigente?.TIPO_LICENCIA),
          'Fecha de Vigencia': licenciaVigente?.FECHA_CADUCIDAD
            ? new Date(licenciaVigente.FECHA_CADUCIDAD).toLocaleDateString('es-EC')
            : '-',

          // === OTROS ===
          'Motivo de Salida': normalizar(historialActual?.MOTIVO_SALIDA)
        };
      });

      // Definir secciones para el Excel
      const sections = [
        { title: 'DATOS BÁSICOS', startCol: 1, endCol: 4, color: '1e2a4f' }, // azul
        { title: 'INFORMACIÓN LABORAL Y CONTRACTUAL', startCol: 5, endCol: 12, color: '1e2a4f' }, // verde
        { title: 'DATOS PERSONALES COMPLEMENTARIOS', startCol: 13, endCol: 25, color: 'fce39b' }, // naranja
        { title: 'CONTACTO DE EMERGENCIA', startCol: 26, endCol: 27, color: 'fbcccb' }, // gris
        { title: 'DATOS BANCARIOS', startCol: 28, endCol: 31, color: '1e2a4f' }, // amarillo
        { title: 'INFORMACIÓN ACADÉMICA / NIVEL DE ESTUDIOS', startCol: 32, endCol: 35, color: '94d354' },
        { title: 'LICENCIA DE CONDUCIR', startCol: 36, endCol: 37, color: '558433' },
        { title: 'OTROS', startCol: 38, endCol: 38, color: '404040' }
      ];



      // Exportar con diseño ejecutivo y secciones
      const fecha = new Date();
      const nombreArchivo = `Listado Personal ${fecha.getDate()}-${fecha.getMonth() + 1}-${fecha.getFullYear()}`;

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
      console.log(e);
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError('Error al exportar Excel');
      }
    }
  }

}
