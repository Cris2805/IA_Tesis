import { CommonModule } from '@angular/common';
import { Component, ElementRef, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AngularSvgIconModule, SvgIconComponent } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadActualizarHistorialEmpresa } from 'src/app/core/models/actualizar/EntidadActualizarHistorialEmpresa';
import { EntidadActualizarInformacionHSE, EntidadLicencia, EntidadLiberacion, EntidadCertificacionHabilitante } from 'src/app/core/models/actualizar/EntidadActualizarInformacionHSE';
import { EntidadActualizarLlamadoAtencion } from 'src/app/core/models/actualizar/EntidadActualizarLlmadoAtencion';
import { EntidadActualizarUsuario, EntidadActualizarUsuarioRol } from 'src/app/core/models/actualizar/EntidadActualizarUsuario';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { EntidadRegistroHistorialEmpresa } from 'src/app/core/models/registro/EntidadRegistroHistorialEmpresa';
import { EntidadRegistroLlamadoAtencion } from 'src/app/core/models/registro/EntidadRegistroLlamadoAtencion';
import { PermisoService } from 'src/app/core/services/permiso/permiso.service';
import { DatosService } from 'src/app/core/services/datos/datos.service';
import { EvaluacionService } from 'src/app/core/services/evaluacion/evaluacion.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { IAPermisosService, AnalizarPermisoResponse } from 'src/app/core/services/ia-permisos/ia-permisos.service';
import { IALlamadosService, GenerarTextoIAResponse } from 'src/app/core/services/ia-llamados/ia-llamados.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';
import { EntidadRegistroEvaluacionUsuario } from 'src/app/core/models/registro/EntidadRegistroEvaluacionUsuario';
import * as moment from 'moment';

@Component({
  selector: 'app-editar-personal',
  standalone: true,
  imports: [FormsModule, BarraCargaComponent, AngularSvgIconModule, CommonModule, ButtonComponent, TooltipComponent],
  templateUrl: './editar-personal.component.html',
})
export class EditarPersonalComponent {

  // ============================================================================
  // 1. PROPIEDADES GENERALES DE CONTROL
  // ============================================================================
  public isSubmitted: boolean = false;
  public idUsuario: any;
  public loading: boolean = false;
  public entidadActualizarUsuario: EntidadActualizarUsuario = new EntidadActualizarUsuario;
  public entidadVerUsuario: any;
  public url: any = "./assets/icons/heroicons/solid/user.svg";
  public foto: any;

  // ============================================================================
  // 2. PROPIEDADES DE SELECCIONES DROPDOWN
  // ============================================================================
  public vAreas: any;
  public vCargos: any = [];
  public vSistemas: any = [];
  public vRoles: any = [];

  // Tallas EPP
  public tallasBotas: any;
  public tallasOverol: any;
  public tallasCamisa: any;
  public tallasPantalon: any;

  // ============================================================================
  // 3. PROPIEDADES CANVAS FIRMA
  // ============================================================================
  @ViewChild('canvas', { static: true }) canvas!: ElementRef<HTMLCanvasElement>;
  private ctx!: CanvasRenderingContext2D;
  private isDrawing = false;

  // ============================================================================
  // 4. PROPIEDADES DE CAPACITACIÓN
  // ============================================================================
  public busquedaCapacitacion: EntidadBusqueda = new EntidadBusqueda
  public maximoCapacitacion = 0;
  public currentPageCapacitacion: number = 1;
  public totalPagesCapacitacion: number = 0;
  public dataCapacitacion: any = [];
  public entidadObtenerCapacitacion: any
  public isOpenVerCapacitacion: boolean = false;
  public nombreArchivoCa: string = '';

  // ============================================================================
  // 5. PROPIEDADES DE ESTUDIOS
  // ============================================================================
  public isOpenVerEstudio: boolean = false;
  public busquedaEstudio: EntidadBusqueda = new EntidadBusqueda
  public maximoEstudio = 0;
  public currentPageEstudio: number = 1;
  public totalPagesEstudio: number = 0;
  public dataEstudio: any = [];
  public entidadObtenerEstudio: any

  // ============================================================================
  // 6. PROPIEDADES DE EXPERIENCIA LABORAL
  // ============================================================================
  public isOpenVerExperienciaLaboral: boolean = false;
  public busquedaExperienciaLaboral: EntidadBusqueda = new EntidadBusqueda();
  public maximoExperienciaLaboral = 0;
  public currentPageExperienciaLaboral: number = 1;
  public totalPagesExperienciaLaboral: number = 0;
  public dataExperienciaLaboral: any = [];
  public entidadObtenerExperienciaLaboral: any;
  public nombreArchivoExpLaboralVer: string = '';

  // ============================================================================
  // 7. PROPIEDADES DE LLAMADOS DE ATENCIÓN
  // ============================================================================
  public isOpenNuevoLLamadoAtencion: boolean = false;
  public entidadRegistrollamadoAtencion: EntidadRegistroLlamadoAtencion = new EntidadRegistroLlamadoAtencion;
  public fechaActual: any
  public identity: any
  public busquedaLlamadoAtencion: EntidadBusqueda = new EntidadBusqueda
  public dataLlamadoAtencion: any = [];
  public maximoLlamadoAtencion = 0;
  public currentPageLlamadoAtencion: number = 1;
  public totalPagesLlamadoAtencion: number = 0;
  public entidadActualizarLlamadoAtencion: EntidadActualizarLlamadoAtencion = new EntidadActualizarLlamadoAtencion
  public isOpenVerLlamadoAtencion: boolean = false;
  public isOpenEditarLlamadoAtencion: boolean = false;

  // ============================================================================
  // 8. PROPIEDADES DE PERMISOS
  // ============================================================================
  public isOpenVerPermiso: boolean = false;
  public busquedaPermiso: EntidadBusqueda = new EntidadBusqueda
  public maximoPermiso = 0;
  public currentPagePermiso: number = 1;
  public totalPagesPermiso: number = 0;
  public dataPermiso: any = [];
  public entidadObtenerPermiso: any

  // ── IA Permisos ──────────────────────────────────────────────────────────────
  public resultadoIA: AnalizarPermisoResponse | null = null;
  public loadingIA: boolean = false;
  public isOpenIA: boolean = false;

  // ── IA Llamados ──────────────────────────────────────────────────────────────
  public hechos: string = '';
  public loadingIALlamado: boolean = false;
  public resultadoIALlamado: GenerarTextoIAResponse | null = null;

  // ============================================================================
  // 9. PROPIEDADES DE CARGAS FAMILIARES
  // ============================================================================
  public isOpenVerCargaFamiliar: boolean = false;
  public busquedaCargaFamiliar: EntidadBusqueda = new EntidadBusqueda
  public maximoCargaFamiliar = 0;
  public currentPageCargaFamiliar: number = 1;
  public totalPagesCargaFamiliar: number = 0;
  public dataCargaFamiliar: any = [];
  public entidadObtenerCargaFamiliar: any
  public archivoSeleccionado: boolean = false;
  public archivoPDF: boolean = true;
  public nombreArchivo: string = '';

  // ============================================================================
  // 10. PROPIEDADES DE HISTORIAL EMPRESARIAL
  // ============================================================================
  public motivosSalida: string[] = [];
  public tiposContrato: string[] = [];
  public isOpenNuevoHistorialEmpresa: boolean = false;
  public entidadRegistroHistorialEmpresa: EntidadRegistroHistorialEmpresa = new EntidadRegistroHistorialEmpresa;
  public entidadActualizarHistorialEmpresa: EntidadActualizarHistorialEmpresa = new EntidadActualizarHistorialEmpresa;
  public busquedaHistorialEmpresa: EntidadBusqueda = new EntidadBusqueda();
  public dataHistorialEmpresa: any = [];
  public maximoHistorialEmpresa = 0;
  public currentPageHistorialEmpresa: number = 1;
  public totalPagesHistorialEmpresa: number = 0;
  public isOpenEditarHistorialEmpresa: boolean = false;
  public isOpenVerHistorialEmpresa: boolean = false;
  public historialVerDetalle: any = null;
  public isOpenRegistrarSalida: boolean = false;
  public filtroHistorial: string = 'todos';
  public dataHistorialEmpresaFiltrada: any = [];
  public archivoContrato: any;
  public archivoSeleccionadoContrato: boolean = false;
  public archivoPDFContrato: boolean = true;
  public nombreArchivoContrato: string = '';
  public archivoActaFiniquito: any;
  public archivoSeleccionadoActaFiniquito: boolean = false;
  public archivoPDFActaFiniquito: boolean = true;
  public nombreArchivoActaFiniquito: string = '';

  // ============================================================================
  // 11. PROPIEDADES HSE
  // ============================================================================
  // 11.1 HSE - General
  public entidadActualizarInformacionHSE: EntidadActualizarInformacionHSE = new EntidadActualizarInformacionHSE();
  public provinciaNombre: string = '';
  // 11.2 HSE - Vacunas
  public vTiposVacunas: any[] = [];
  public vVacunas: any[] = [];
  public errorVacunas: string = '';

  // 11.3 HSE - Licencias
  public vLicencias: EntidadLicencia[] = [];
  public archivosLicencias: (File | null)[] = [];
  public nombresArchivosLicencias: string[] = [];
  public licenciasSonPdf: boolean[] = [];

  // 11.4 HSE - Liberaciones
  public vLiberaciones: EntidadLiberacion[] = [];
  public archivosLiberaciones: (File | null)[] = [];
  public nombresArchivosLiberaciones: string[] = [];
  public liberacionesSonPdf: boolean[] = [];
  public tiposLiberacion: string[] = [];

  // 11.5 HSE - Manejo Defensivo
  public archivoManejoDefensivo: File | null = null;
  public manejoSeleccionado = false;
  public nombreArchivoManejo = '';
  public manejoEsPdf = true;

  // 11.6 HSE - Certificado Manejo
  public archivoCertificadoManejo: File | null = null;
  public certificadoSeleccionado = false;
  public nombreArchivoCertificado = '';
  public certificadoEsPdf = true;

  // 11.7 HSE - Certificaciones Habilitantes
  public vTiposCertificaciones: any[] = [];
  public vCertificaciones: EntidadCertificacionHabilitante[] = [];
  public archivosCertificaciones: (File | null)[] = [];
  public nombresArchivosCertificaciones: string[] = [];
  public certificacionesSonPdf: boolean[] = [];

  // ============================================================================
  // 12. PROPIEDADES DE EVALUACIONES
  // ============================================================================
  public busquedaEvaluacion: EntidadBusqueda = new EntidadBusqueda();
  public dataEvaluacion: any[] = [];
  public maximoEvaluacion = 0;
  public currentPageEvaluacion = 1;
  public totalPagesEvaluacion = 0;
  public entidadRegistroEvaluacion: EntidadRegistroEvaluacionUsuario = new EntidadRegistroEvaluacionUsuario();
  public entidadVerEvaluacion: any;
  public ultimaEvaluacionUsuario: any = null;
  public isOpenRegistrarEvaluacion = false;
  public isOpenVerEvaluacion = false;
  public archivoSeleccionadoEvaluacion: File | null = null;
  public nombreArchivoEvaluacion: string = '';
  public archivoPDFEvaluacion = true;

  // ============================================================================
  // 13. PROPIEDADES DE CONTROL DE TABS Y LAZY LOADING
  // ============================================================================
  public activeTab: string = 'general';
  private capacitacionesCargadas = false;
  private estudiosCargados = false;
  private llamadosAtencionCargados = false;
  private permisosCargados = false;
  private cargasFamiliaresCargadas = false;
  private historialEmpresaCargado = false;
  private experienciaLaboralCargada = false;
  private hseCargado = false;
  public evaluacionesCargadas = false;

  // ============================================================================
  // 14. FORMULARIOS (VIEWCHILD)
  // ============================================================================
  @ViewChild('FormEditarUsuario') form!: NgForm;
  @ViewChild('FormRegistroLlamadoAtención') formRegistroLlamadoAtención!: NgForm;
  @ViewChild('FormActualizarLlamadoAtención') formActualizarLlamadoAtención!: NgForm;
  @ViewChild('FormRegistroHistorialEmpresa') formRegistroHistorialEmpresa!: NgForm;
  @ViewChild('FormActualizarHistorialEmpresa') formActualizarHistorialEmpresa!: NgForm;
  @ViewChild('FormActualizarInformacionHSE') formActualizarInformacionHSE!: NgForm;

  // ============================================================================
  // CONSTRUCTOR
  // ============================================================================
  constructor(private route: ActivatedRoute, private mensajes: Mensajes, private _servicioUsuario: UsuarioService, private _servicioPermiso: PermisoService,private datosService: DatosService,private _servicioEvaluacion: EvaluacionService, private _servicioIA: IAPermisosService, private _servicioIALlamados: IALlamadosService,) { }

  async ngOnInit() {

    this.idUsuario = this.route.snapshot.params['id'];

    await this.obtenerTodaInformacionUsuario();
    this.route.queryParamMap.subscribe(params => {
        const tab = params.get('tab');
        if (tab) {
          this.onTabChange(tab);
        }
      });
    //peticiones cargan en paralelo, mejora el rendimiento
    await Promise.all([
      this.obtenerSistemasInicio(),
      this.obtenerRolesInicio(),
      this.obtenerLiberacionesInicio(),
      this.obtenerAreas(),
      this.cargarTiposVacunas(),
      this.cargarTiposCertificaciones()
    ]);
    this.motivosSalida = this.datosService.getMotivosSalida();
    this.tiposLiberacion = this.datosService.getTiposLiberacion();
    this.tiposContrato = this.datosService.getTiposContrato();
    this.tallasBotas = this.datosService.getTallasBotas();
    this.tallasOverol = this.datosService.getTallasOverol();
    this.tallasCamisa = this.datosService.getTallasCamisa();
    this.tallasPantalon = this.datosService.getTallasPantalon();

    if (this.entidadActualizarUsuario.FOTO) {
        this.url = environment.imagenUrl + this.entidadActualizarUsuario.FOTO;
        this.foto = this.entidadActualizarUsuario.FOTO;
    } else {
        this.url;
        this.foto = null;
    }

    this.identity = this._servicioUsuario.getIdentity()
    console.log("identty", this.identity)
    const fecha = new Date();
    this.fechaActual = fecha.toLocaleDateString('es-EC'); // Formato local (Ecuador)
  }

  // ============================================================================
  // B. INICIALIZACIÓN DE DATOS
  // ============================================================================
  onTabChange(tab: string) {
    this.activeTab = tab;

    switch (tab) {
      case 'general':
        // ya cargado en ngOnInit
        break;

      case 'personal':
        // si en "Personal" solo usas entidadActualizarUsuario, no hace falta nada
        break;

      case 'historial':
        if (!this.historialEmpresaCargado) {
          this.obtenerHistorialesEmpresa();
          this.historialEmpresaCargado = true;
        }
        break;

      case 'cargas-familiares':
        if (!this.cargasFamiliaresCargadas) {
          this.obtenerCargasFamiliares();
          this.cargasFamiliaresCargadas = true;
        }
        break;

      case 'capacitacion':
        if (!this.capacitacionesCargadas) {
          this.obtenerCapacitaciones();
          this.capacitacionesCargadas = true;
        }
        break;

      case 'estudios':
        if (!this.estudiosCargados) {
          this.obtenerEstudios();
          this.estudiosCargados = true;
        }
        break;

      case 'experiencia-laboral':
        if (!this.experienciaLaboralCargada) {
          this.obtenerExperienciasLaborales();
          this.experienciaLaboralCargada = true;
        }
        break;

      case 'permisos':
        if (!this.permisosCargados) {
          this.obtenerPermisos();
          this.permisosCargados = true;
        }
        break;

      case 'hse':
         if (!this.hseCargado) {
          this.inicializarDatosHSE();
          this.hseCargado = true;
        }
        break;
  case 'evaluaciones':
 if (!this.evaluacionesCargadas) {
        this.busquedaEvaluacion.tamanioLote = 10; // por ejemplo
        this.obtenerEvaluacionesUsuario();
        this.evaluacionesCargadas = true;
      }
      break;
  }

  }

  async obtenerTodaInformacionUsuario() {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerTodaInformacionUsuario(this.idUsuario));
      this.entidadActualizarUsuario = response.data
      this.entidadVerUsuario = response.data
      console.log("usuario recivido", response.data)
      this.provinciaNombre =
      this.entidadVerUsuario?.CANTON?.PROVINCIA?.NOMBRE || '';
      this.entidadActualizarInformacionHSE = response.data
      console.log("usuario recivido", response.data)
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

  async obtenerAreas() {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerAreas());
      this.vAreas = response.data
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e)
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }

  }

  async obtenerRolesInicio() {
    const vUsuarioRol: EntidadActualizarUsuarioRol[] = [];
    const peticiones: Promise<any>[] = [];

    for (let i in this.entidadActualizarUsuario.USUARIO_ROL) {
      const entidadOriginal = this.entidadActualizarUsuario.USUARIO_ROL[i];

      const entidadActualizarUsuarioRol = new EntidadActualizarUsuarioRol();
      entidadActualizarUsuarioRol.ID_USUARIO_ROL = entidadOriginal.ID_USUARIO_ROL;
      entidadActualizarUsuarioRol.ID_ROL = entidadOriginal.ROL.ID_ROL;
      entidadActualizarUsuarioRol.ID_SISTEMA = entidadOriginal.ROL.ID_SISTEMA;

      vUsuarioRol.push(entidadActualizarUsuarioRol);

      peticiones.push(this.obtenerRoles(entidadActualizarUsuarioRol.ID_SISTEMA, i));
    }

    await Promise.all(peticiones);
    this.entidadActualizarUsuario.USUARIO_ROL = vUsuarioRol;
  }

  async obtenerSistemasInicio() {
    try {
      // Obtener todos los sistemas disponibles
      let response = await lastValueFrom(this._servicioUsuario.obtenerSistemas());
      let sistemas = response.data || [];

      // Poblar vSistemas para cada rol existente
      for (let i = 0; i < this.entidadActualizarUsuario.USUARIO_ROL.length; i++) {
        this.vSistemas[i] = [...sistemas]; // Clonar el array para cada índice
      }

      console.log('Sistemas cargados para', this.entidadActualizarUsuario.USUARIO_ROL.length, 'roles');
    } catch (e: any) {
      console.error('Error al cargar sistemas:', e);
    }
  }

  // Validar que no se repita el sistema en otro rol
  validarCambioSistema(nuevoSistema: string, indiceActual: number): boolean {
    // Buscar si el sistema ya está asignado a otro rol
    const sistemaDuplicado = this.entidadActualizarUsuario.USUARIO_ROL.find((rol: any, index: number) => {
      return index !== indiceActual &&
             rol.ID_SISTEMA !== "" &&
             String(rol.ID_SISTEMA) === String(nuevoSistema);
    });

    if (sistemaDuplicado) {
      this.mensajes.mensajeError('Este sistema ya tiene un rol asignado. Solo se permite un rol por sistema.');
      // Resetear la selección del sistema actual
      this.entidadActualizarUsuario.USUARIO_ROL[indiceActual].ID_SISTEMA = "";
      this.entidadActualizarUsuario.USUARIO_ROL[indiceActual].ID_ROL = "";
      this.vRoles[indiceActual] = [];
      return false;
    }
    return true;
  }

  // Manejar cambio de sistema con validación
  async onCambioSistema(nuevoSistema: string, indiceActual: number) {
    if (nuevoSistema === "") {
      this.vRoles[indiceActual] = [];
      return;
    }

    if (this.validarCambioSistema(nuevoSistema, indiceActual)) {
      // Sistema válido, obtener roles
      this.entidadActualizarUsuario.USUARIO_ROL[indiceActual].ID_ROL = "";
      await this.obtenerRoles(nuevoSistema, indiceActual);
    }
  }

  async obtenerLiberacionesInicio() {
    this.vLiberaciones = this.entidadActualizarUsuario.LIBERACIONES_HSE || [];
    if (this.vLiberaciones.length === 0) {
      this.vLiberaciones.push(new EntidadLiberacion());
    }
    this.inicializarArraysLiberaciones();
  }

  // ============================================================================
  calcularMesCumpleanos(): string | null {
    if (!this.entidadVerUsuario?.FECHA_NACIMIENTO) {
      return null;
    }

    const fechaNacimiento = new Date(this.entidadVerUsuario.FECHA_NACIMIENTO + 'T00:00:00');

    const meses = [
      'Enero', 'Febrero', 'Marzo', 'Abril',
      'Mayo', 'Junio', 'Julio', 'Agosto',
      'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];

    return meses[fechaNacimiento.getMonth()];
  }

  // ============================================================================
  // C. USUARIO GENERAL - CRUD
  // ============================================================================

  async actualizarUsuario() {
    this.isSubmitted = true;

    if (this.form.valid) {
      try {
        this.loading = true;
        let response = await lastValueFrom(this._servicioUsuario.actualizarUsuario(this.idUsuario, this.entidadActualizarUsuario, this.foto));
        this.mensajes.mensajeCorrecto(response.message);
        this.isSubmitted = false;
        // Cargar en paralelo las dos peticiones
        await this.obtenerTodaInformacionUsuario();
        await Promise.all([
          this.obtenerSistemasInicio(),
          this.obtenerRolesInicio()
        ]);
        this.loading = false;
      } catch (e: any) {
        this.loading = false;
        console.log(e)
        if (e?.error?.message) {
          this.mensajes.mensajeError(e.error.message);
        } else {
          this.mensajes.mensajeError(environment.mensajeError);
        }
      }
    } else {
      this.mensajes.mensajeError("Revisa nuevamente el formulario.")
    }
  }

  async subirImagenes(eventEntrante: any) {

    var reader = new FileReader();
    if (eventEntrante.target.files.length > 0) {

      reader.onload = (event: any) => {

        this.url = event.target.result;
        this.foto = eventEntrante.target.files[0];
        var img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          console.log(img.height, img.width);

        };
      }
      await reader.readAsDataURL(eventEntrante.target.files[0]);

    } else {
      this.foto = null;
      this.url = "./assets/icons/heroicons/solid/user.svg";
    }

  }

  async obtenerCargos(value: any) {
    try {
      this.loading = true;

      if (value != "") {
        this.vCargos = [];
        let response = await lastValueFrom(this._servicioUsuario.obtenerCargos(value));
        this.vCargos = response.data
      }
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e)
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }

  }

  async obtenerSistemas() {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerSistemas());
      let ultimos = response.data
      let auxiliar = []
      debugger
      if (this.vSistemas.length > 0) {
        for (let ultimo of ultimos) {
          const foundSistema = this.entidadActualizarUsuario.USUARIO_ROL.find(sistema => {
            return sistema.ID_SISTEMA !== "" && String(sistema.ID_SISTEMA) === String(ultimo.ID_SISTEMA)
          });

          if (!foundSistema) {
            auxiliar.push(ultimo)
          }
        }
        this.vSistemas.push([])
        this.vSistemas[this.vSistemas.length - 1] = auxiliar

      } else {
        this.vSistemas.push([])
        this.vSistemas[this.vSistemas.length - 1] = ultimos
      }

      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e)
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }

  }

  async obtenerRoles(value: any, i: any) {
    try {
      this.loading = true;
      if (value != "") {
        this.vRoles[i] = [];
        let response = await lastValueFrom(this._servicioUsuario.obtenerRoles(value));
        this.vRoles[i] = response.data
      }
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e)
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }

  }

  agregarRoles() {
    this.entidadActualizarUsuario.USUARIO_ROL.push(new EntidadActualizarUsuarioRol)
    this.vRoles.push([])
  }

  async eliminarRol(i: number) {
    try {
      this.loading = true;
      if (this.entidadActualizarUsuario.USUARIO_ROL[i].ID_USUARIO_ROL) {
        let response = await lastValueFrom(this._servicioUsuario.eliminarRol(this.entidadActualizarUsuario.USUARIO_ROL[i].ID_USUARIO_ROL));
      }
      this.entidadActualizarUsuario.USUARIO_ROL.splice(i, 1)
      this.vRoles.splice(i, 1)
      this.vSistemas.splice(i, 1)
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

  // ============================================================================
  // D. CANVAS FIRMA
  // ============================================================================
  startDrawing(event: MouseEvent): void {
    this.isDrawing = true;
    const { offsetX, offsetY } = event;
    this.ctx.beginPath();
    this.ctx.moveTo(offsetX, offsetY);
  }

  draw(event: MouseEvent): void {
    if (!this.isDrawing) return;
    const { offsetX, offsetY } = event;
    this.ctx.lineTo(offsetX, offsetY);
    this.ctx.stroke();
  }

  stopDrawing(): void {
    if (this.isDrawing) {
      this.ctx.closePath();
      this.isDrawing = false;
    }
  }

  clearCanvas(): void {
    const canvasEl = this.canvas.nativeElement;
    this.ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  }

  saveSignature(): void {
    const canvasEl = this.canvas.nativeElement;
    const dataUrl = canvasEl.toDataURL('image/png');
    console.log(dataUrl); // Aquí puedes enviar el dato al servidor o descargarlo
  }

  // ============================================================================
  // E. CAPACITACIÓN - CRUD Y PAGINACIÓN
  // ============================================================================
  async openModalVerCapacitacion(idCapacitacion: any) {

    await this.obtenerCapacitacion(idCapacitacion);
    this.isOpenVerCapacitacion = true;


  }

  async obtenerCapacitacion(idCapacitacion: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerCapacitacion(idCapacitacion));
      this.entidadObtenerCapacitacion = response.data
      if (this.entidadObtenerCapacitacion.ARCHIVO_CAPACITACION) {
        this.nombreArchivoCa = this.entidadObtenerCapacitacion.ARCHIVO_CAPACITACION.split('\\').pop()?.split('/').pop() || '';
      } else {
        this.nombreArchivoCa = ''; // Sin archivo
      }
      console.log("obtener capacitacion", this.entidadObtenerCapacitacion)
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

  toDisplayDate(val: string | undefined | null): string {
    if (!val || val.length < 10) return '';
    const [y, m, d] = val.split('-');
    return `${d}/${m}/${y}`;
  }

  ejecutarBusquedaCapacitacion() {
    this.currentPageCapacitacion = 1
    this.busquedaCapacitacion.numeroPagina = 0
    this.obtenerCapacitaciones()
  }

  async obtenerCapacitaciones() {
    try {
      this.loading = true;
      this.dataCapacitacion = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerCapacitaciones(this.idUsuario, this.busquedaCapacitacion));
      this.dataCapacitacion = response.data
      console.log("CAPACITACIONES", this.dataCapacitacion)
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalCapacitaciones(this.idUsuario, this.busquedaCapacitacion));
      this.maximoCapacitacion = response2.data
      console.log("total", this.maximoCapacitacion)
      this.updatePaginatedDataCapacitacion();
      this.totalPagesCapacitacion = Math.ceil(this.maximoCapacitacion / this.busquedaCapacitacion.tamanioLote);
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

  updatePaginatedDataCapacitacion() {
    const startIndex = (this.currentPageCapacitacion - 1) * this.busquedaCapacitacion.tamanioLote;
    const endIndex = startIndex + this.busquedaCapacitacion.tamanioLote;
  }

  previousPageCapacitacion() {
    if (this.currentPageCapacitacion > 1) {
      this.currentPageCapacitacion--;
      this.busquedaCapacitacion.numeroPagina--
      this.obtenerCapacitaciones()

    }
  }

  nextPageCapacitacion() {
    if (this.currentPageCapacitacion < this.totalPagesCapacitacion) {
      this.currentPageCapacitacion++;
      this.busquedaCapacitacion.numeroPagina++
      this.obtenerCapacitaciones()
    }
  }

  // ============================================================================
  // F. ESTUDIOS - CRUD Y PAGINACIÓN
  // ============================================================================
  async openModalVerEstudio(idEstudio: any) {
    await this.obtenerEstudio(idEstudio);
    this.isOpenVerEstudio = true;
  }

  async obtenerEstudio(idEstudio: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerEstudio(idEstudio));
      this.entidadObtenerEstudio = response.data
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

  async obtenerEstudios() {
    try {
      this.loading = true;
      this.dataEstudio = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerEstudios(this.idUsuario, this.busquedaEstudio));
      this.dataEstudio = response.data
      console.log("CAPACITACIONES", this.dataEstudio)
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalEstudios(this.idUsuario, this.busquedaEstudio));
      this.maximoEstudio = response2.data
      console.log("total", this.maximoEstudio)
      this.updatePaginatedDataEstudio();
      this.totalPagesEstudio = Math.ceil(this.maximoEstudio / this.busquedaEstudio.tamanioLote);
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

  ejecutarBusquedaEstudio() {
    this.currentPageEstudio = 1
    this.busquedaEstudio.numeroPagina = 0
    this.obtenerEstudios()
  }

  updatePaginatedDataEstudio() {
    const startIndex = (this.currentPageEstudio - 1) * this.busquedaEstudio.tamanioLote;
    const endIndex = startIndex + this.busquedaEstudio.tamanioLote;
  }

  previousPageEstudio() {
    if (this.currentPageEstudio > 1) {
      this.currentPageEstudio--;
      this.busquedaEstudio.numeroPagina--
      this.obtenerEstudios()

    }
  }

  nextPageEstudio() {
    if (this.currentPageEstudio < this.totalPagesEstudio) {
      this.currentPageEstudio++;
      this.busquedaEstudio.numeroPagina++
      this.obtenerEstudios()
    }
  }

  // ============================================================================
  // G. EXPERIENCIA LABORAL - CRUD Y PAGINACIÓN
  // ============================================================================
  async openModalVerExperienciaLaboral(idExperienciaLaboral: any) {
  await this.obtenerExperienciaLaboral(idExperienciaLaboral);
  this.isOpenVerExperienciaLaboral = true;
}

async obtenerExperienciaLaboral(idExperienciaLaboral: any) {
  try {
    this.loading = true;
    let response = await lastValueFrom(this._servicioUsuario.obtenerExperienciaLaboral(idExperienciaLaboral));
    this.entidadObtenerExperienciaLaboral = response.data;

    if (this.entidadObtenerExperienciaLaboral.ARCHIVO_DOCUMENTO) {
      this.nombreArchivoExpLaboralVer = this.entidadObtenerExperienciaLaboral.ARCHIVO_DOCUMENTO.split('\\').pop()?.split('/').pop() || '';
    } else {
      this.nombreArchivoExpLaboralVer = '';
    }

    console.log("obtener experiencia laboral", this.entidadObtenerExperienciaLaboral);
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

async obtenerExperienciasLaborales() {
  try {
    this.loading = true;
    this.dataExperienciaLaboral = [];
    let response = await lastValueFrom(this._servicioUsuario.obtenerExperienciasLaborales(this.idUsuario, this.busquedaExperienciaLaboral));
    this.dataExperienciaLaboral = response.data;
    console.log("experiencias laborales", this.dataExperienciaLaboral);

    let response2 = await lastValueFrom(this._servicioUsuario.contarTotalExperienciasLaborales(this.idUsuario, this.busquedaExperienciaLaboral));
    this.maximoExperienciaLaboral = response2.data;
    console.log("total", this.maximoExperienciaLaboral);

    this.updatePaginatedDataExperienciaLaboral();
    this.totalPagesExperienciaLaboral = Math.ceil(this.maximoExperienciaLaboral / this.busquedaExperienciaLaboral.tamanioLote);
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

ejecutarBusquedaExperienciaLaboral() {
  this.currentPageExperienciaLaboral = 1;
  this.busquedaExperienciaLaboral.numeroPagina = 0;
  this.obtenerExperienciasLaborales();
}

updatePaginatedDataExperienciaLaboral() {
  const startIndex = (this.currentPageExperienciaLaboral - 1) * this.busquedaExperienciaLaboral.tamanioLote;
  const endIndex = startIndex + this.busquedaExperienciaLaboral.tamanioLote;
}

previousPageExperienciaLaboral() {
  if (this.currentPageExperienciaLaboral > 1) {
    this.currentPageExperienciaLaboral--;
    this.busquedaExperienciaLaboral.numeroPagina--;
    this.obtenerExperienciasLaborales();
  }
}

nextPageExperienciaLaboral() {
  if (this.currentPageExperienciaLaboral < this.totalPagesExperienciaLaboral) {
    this.currentPageExperienciaLaboral++;
    this.busquedaExperienciaLaboral.numeroPagina++;
    this.obtenerExperienciasLaborales();
  }
}

  // ============================================================================
  // H. LLAMADOS DE ATENCIÓN - CRUD Y PAGINACIÓN
  // ============================================================================
  async openModalNuevoLlamadoAtencion() {
    this.entidadRegistrollamadoAtencion = new EntidadRegistroLlamadoAtencion;
    this.hechos = '';
    this.resultadoIALlamado = null;
    this.loadingIALlamado = false;
    this.isOpenNuevoLLamadoAtencion = true;
  }

  // ── IA: Generar documento de llamado de atención ─────────────────────────────

  async generarLlamadoConIA() {
    if (!this.hechos.trim()) {
      this.mensajes.mensajeError('Describe los hechos del incidente para que la IA genere el documento.');
      return;
    }
    try {
      this.loadingIALlamado = true;
      this.resultadoIALlamado = null;

      const datos = {
        hechos: this.hechos,
        nombre_trabajador: this.entidadVerUsuario
          ? `${this.entidadVerUsuario.NOMBRES} ${this.entidadVerUsuario.APELLIDOS}`
          : undefined,
        cargo: this.entidadVerUsuario?.cargo || undefined,
        reincidencia: false,
        ciudad: 'Quito'
      };

      console.log('[EDITAR-PERSONAL][IA-LLAMADOS] Generando documento para usuario', this.idUsuario);
      const response = await lastValueFrom(this._servicioIALlamados.generarTextoLlamado(datos));
      this.resultadoIALlamado = response;

      // Rellenar automáticamente los campos del formulario
      if (response.success && response.documento) {
        this.entidadRegistrollamadoAtencion.ASUNTO = response.clasificacion?.titulo_medida || '';
        this.entidadRegistrollamadoAtencion.CONTENIDO = response.documento;
      }

      this.loadingIALlamado = false;
    } catch (e: any) {
      this.loadingIALlamado = false;
      console.error('[EDITAR-PERSONAL][IA-LLAMADOS] Error:', e);
      const mensajeReal =
        e?.error?.message ||
        e?.message ||
        (typeof e?.error === 'string' ? e.error : null) ||
        'Error al consultar el servicio de IA. Verifique que FastAPI esté activo en http://localhost:8000.';
      this.mensajes.mensajeError(mensajeReal);
    }
  }

  async registrarLlamadoAtencion() {

    this.isSubmitted = true;
    if (this.formRegistroLlamadoAtención.valid) {
      try {
        this.loading = true;
        this.entidadRegistrollamadoAtencion.ID_USUARIO = this.idUsuario
        this.entidadRegistrollamadoAtencion.EMITIDO_POR = this.identity.NOMBRES + this.identity.APELLIDOS
        let fechaTrasformada = this.fechaActual.split('/').reverse().join('-');
        this.entidadRegistrollamadoAtencion.FECHA = fechaTrasformada
        let response = await lastValueFrom(this._servicioUsuario.registrarLlamadoAtencion(this.entidadRegistrollamadoAtencion));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadRegistrollamadoAtencion = new EntidadRegistroLlamadoAtencion
        this.isOpenNuevoLLamadoAtencion = false
        await this.obtenerLlamadosAtencion();
        this.isSubmitted = false;
        this.loading = false;
      } catch (e: any) {
        this.loading = false;
        console.log(e)
        if (e?.error?.message) {
          this.mensajes.mensajeError(e.error.message);
        } else {
          this.mensajes.mensajeError(environment.mensajeError);
        }
      }
    } else {
      this.mensajes.mensajeError("Revisa nuevamente el formulario.")
    }


  }

  async obtenerLlamadosAtencion() {
    try {
      this.loading = true;
      this.dataLlamadoAtencion = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerLlamadosAtencion(this.idUsuario, this.busquedaLlamadoAtencion));
      this.dataLlamadoAtencion = response.data
      console.log("llamdos atencion ", this.dataLlamadoAtencion)
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalLlamadosAtencion(this.idUsuario, this.busquedaLlamadoAtencion));
      this.maximoLlamadoAtencion = response2.data
      this.updatePaginatedDataLlamadoAtencion();
      this.totalPagesLlamadoAtencion = Math.ceil(this.maximoLlamadoAtencion / this.busquedaLlamadoAtencion.tamanioLote);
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

  ejecutarBusquedaLlamadoAtencion() {
    this.currentPageLlamadoAtencion = 1
    this.busquedaLlamadoAtencion.numeroPagina = 0
    this.obtenerLlamadosAtencion()
  }

  updatePaginatedDataLlamadoAtencion() {
    const startIndex = (this.currentPageLlamadoAtencion - 1) * this.busquedaLlamadoAtencion.tamanioLote;
    const endIndex = startIndex + this.busquedaLlamadoAtencion.tamanioLote;
  }

  previousPageLlamadoAtencion() {
    if (this.currentPageLlamadoAtencion > 1) {
      this.currentPageLlamadoAtencion--;
      this.busquedaLlamadoAtencion.numeroPagina--
      this.obtenerLlamadosAtencion()

    }
  }

  nextPageLlamadoAtencion() {
    if (this.currentPageLlamadoAtencion < this.totalPagesLlamadoAtencion) {
      this.currentPageLlamadoAtencion++;
      this.busquedaLlamadoAtencion.numeroPagina++
      this.obtenerLlamadosAtencion()
    }
  }

  async obtenerLlamadoAtencion(idLlamadoAtencion: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerLlamadoAtencion(idLlamadoAtencion));
      this.entidadActualizarLlamadoAtencion = response.data
      console.log("entidad obtener llamdo atencion", this.entidadActualizarLlamadoAtencion)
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

  async openModalVerLlamadoAtencion(idLlamadoAtencion: any) {
    await this.obtenerLlamadoAtencion(idLlamadoAtencion);
    this.isOpenVerLlamadoAtencion = true;
  }

  async openModalEditarLlamadoAtencion(idLlamadoAtencion: any) {
    await this.obtenerLlamadoAtencion(idLlamadoAtencion);
    this.isOpenEditarLlamadoAtencion = true;
  }

  async actualizarLlamadoAtencion(idCapacitacion: any) {
    this.isSubmitted = true;
    if (this.formActualizarLlamadoAtención.valid) {
      try {
        this.loading = true;
        this.entidadActualizarLlamadoAtencion.EMITIDO_POR = this.identity.NOMBRES + this.identity.APELLIDOS
        let fechaTrasformada = this.fechaActual.split('/').reverse().join('-');
        this.entidadActualizarLlamadoAtencion.FECHA = fechaTrasformada
        let response = await lastValueFrom(this._servicioUsuario.actualizarLlamadoAtencion(idCapacitacion, this.entidadActualizarLlamadoAtencion));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadActualizarLlamadoAtencion = new EntidadActualizarLlamadoAtencion
        this.isOpenEditarLlamadoAtencion = false;
        await this.obtenerLlamadosAtencion();
        this.isSubmitted = false;
        this.loading = false;
      } catch (e: any) {
        this.loading = false;
        console.log(e)
        if (e?.error?.message) {
          this.mensajes.mensajeError(e.error.message);
        } else {
          this.mensajes.mensajeError(environment.mensajeError);
        }
      }
    } else {
      this.mensajes.mensajeError("Revisa nuevamente el formulario.")
    }
  }

  // ============================================================================
  // I. PERMISOS - CRUD Y PAGINACIÓN
  // ============================================================================
  async openModalVerPermiso(idPermiso: any) {
    this.resultadoIA = null;
    this.isOpenIA = false;
    this.loadingIA = false;
    await this.obtenerPermiso(idPermiso);
    this.isOpenVerPermiso = true;
  }

  // ── IA: Analizar permiso con clasificador ML ─────────────────────────────────

  async analizarConIA(idPermiso: number) {
    try {
      this.loadingIA = true;
      this.resultadoIA = null;
      this.isOpenIA = true;

      console.log('[EDITAR-PERSONAL][IA] Analizando permiso', idPermiso);
      const response = await lastValueFrom(this._servicioIA.analizarPermiso(idPermiso));
      this.resultadoIA = response;
      console.log('[EDITAR-PERSONAL][IA] Resultado:', response.sugerencia, '| Confianza:', response.clasificacion?.confianza);
      this.loadingIA = false;
    } catch (e: any) {
      this.loadingIA = false;
      console.error('[EDITAR-PERSONAL][IA] Error:', e);
      if (e?.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError('Error al consultar el servicio de IA. Verifique que FastAPI esté activo en el puerto 8001.');
      }
    }
  }

  cerrarPanelIA() {
    this.isOpenIA = false;
    this.resultadoIA = null;
  }

  badgeClassIA(color: string): string {
    const map: Record<string, string> = {
      green:  'badge badge-soft badge-success rounded-full',
      blue:   'badge badge-soft badge-info rounded-full',
      yellow: 'badge badge-soft badge-warning rounded-full',
      red:    'badge badge-soft badge-error rounded-full',
    };
    return map[color] ?? 'badge badge-soft badge-neutral rounded-full';
  }

  pct(valor: number, maximo: number = 1): number {
    return Math.min(100, Math.round((valor / maximo) * 100));
  }

  async obtenerPermiso(idPermiso: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermiso(idPermiso));
      this.entidadObtenerPermiso = response.data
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

  async obtenerPermisos() {
    try {
      this.loading = true;
      this.dataPermiso = [];
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermisos(this.idUsuario, this.busquedaPermiso));
      this.dataPermiso = response.data
      console.log("PERMISOS", this.dataPermiso)
      let response2 = await lastValueFrom(this._servicioPermiso.contarTotalPermisos(this.idUsuario, this.busquedaPermiso));
      this.maximoPermiso = response2.data
      console.log("total", this.maximoPermiso)
      this.updatePaginatedDataPermiso();
      this.totalPagesPermiso = Math.ceil(this.maximoPermiso / this.busquedaPermiso.tamanioLote);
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

  ejecutarBusquedaPermiso() {
    this.currentPagePermiso = 1
    this.busquedaPermiso.numeroPagina = 0
    this.obtenerPermisos()
  }

  updatePaginatedDataPermiso() {
    const startIndex = (this.currentPagePermiso - 1) * this.busquedaPermiso.tamanioLote;
    const endIndex = startIndex + this.busquedaPermiso.tamanioLote;
  }

  previousPagePermiso() {
    if (this.currentPagePermiso > 1) {
      this.currentPagePermiso--;
      this.busquedaPermiso.numeroPagina--
      this.obtenerPermisos()

    }
  }

  nextPagePermiso() {
    if (this.currentPagePermiso < this.totalPagesPermiso) {
      this.currentPagePermiso++;
      this.busquedaPermiso.numeroPagina++
      this.obtenerPermisos()
    }
  }

  // ============================================================================
  // J. CARGAS FAMILIARES - CRUD Y PAGINACIÓN
  // ============================================================================
  async openModalVerCargaFamiliar(idCargaFamiliar: any) {
    await this.obtenerCargaFamiliar(idCargaFamiliar);
    this.isOpenVerCargaFamiliar = true;
  }

  async obtenerCargaFamiliar(idCargafamiliar: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerCargaFamiliar(idCargafamiliar));
      this.entidadObtenerCargaFamiliar = response.data
      this.archivoPDF = true
      this.archivoSeleccionado = true;
      this.nombreArchivo = this.entidadObtenerCargaFamiliar.ARCHIVO_CI_CARGA_FAMILIAR.split('\\').pop()?.split('/').pop() || '';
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

  async obtenerCargasFamiliares() {
    try {
      this.loading = true;
      this.dataCargaFamiliar = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerCargasFamiliares(this.idUsuario, this.busquedaCargaFamiliar));
      this.dataCargaFamiliar = response.data
      console.log("caargas familiares", this.dataCargaFamiliar)
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalCargasFamiliares(this.idUsuario, this.busquedaCargaFamiliar));
      this.maximoCargaFamiliar = response2.data
      console.log("total", this.maximoCargaFamiliar)
      this.updatePaginatedDataCargaFamiliar();
      this.totalPagesCargaFamiliar = Math.ceil(this.maximoCargaFamiliar / this.busquedaCargaFamiliar.tamanioLote);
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

  ejecutarBusquedaCargaFamiliar() {
    this.currentPageCargaFamiliar = 1
    this.busquedaCargaFamiliar.numeroPagina = 0
    this.obtenerCargasFamiliares()
  }

  updatePaginatedDataCargaFamiliar() {
    const startIndex = (this.currentPageEstudio - 1) * this.busquedaEstudio.tamanioLote;
    const endIndex = startIndex + this.busquedaEstudio.tamanioLote;
  }

  previousPageCargaFamiliar() {
    if (this.currentPageCargaFamiliar > 1) {
      this.currentPageCargaFamiliar--;
      this.busquedaCargaFamiliar.numeroPagina--
      this.obtenerCargasFamiliares()

    }
  }

  nextPageCargaFamiliar() {
    if (this.currentPageCargaFamiliar < this.totalPagesCargaFamiliar) {
      this.currentPageCargaFamiliar++;
      this.busquedaCargaFamiliar.numeroPagina++
      this.obtenerCargasFamiliares()
    }
  }

  // ============================================================================
  // K. HISTORIAL EMPRESARIAL - CRUD Y MANEJO ARCHIVOS
  // ============================================================================
  async openModalNuevoHistorialEmpresa() {
    this.entidadRegistroHistorialEmpresa = new EntidadRegistroHistorialEmpresa;
    this.archivoSeleccionadoContrato = false;
    this.nombreArchivoContrato = '';
    this.archivoContrato = null;
    this.archivoSeleccionadoActaFiniquito = false;
    this.nombreArchivoActaFiniquito = '';
    this.archivoActaFiniquito = null;
    this.isOpenNuevoHistorialEmpresa = true;
  }

  async registrarHistorialEmpresa() {
    this.isSubmitted = true;
    if (this.formRegistroHistorialEmpresa.valid && ( !this.archivoSeleccionadoContrato || this.archivoPDFContrato )) {

      try {
        this.loading = true;
        this.entidadRegistroHistorialEmpresa.ID_USUARIO = this.idUsuario;
        let response = await lastValueFrom(this._servicioUsuario.registrarHistorialEmpresa(this.entidadRegistroHistorialEmpresa, this.archivoContrato, this.archivoActaFiniquito));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadRegistroHistorialEmpresa = new EntidadRegistroHistorialEmpresa;
        this.isOpenNuevoHistorialEmpresa = false;
        await this.obtenerHistorialesEmpresa();
        this.isSubmitted = false;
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
    } else {
      this.mensajes.mensajeError("Revisa nuevamente el formulario.");
    }
  }

  async obtenerHistorialesEmpresa() {
    try {
      this.loading = true;
      this.dataHistorialEmpresa = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerHistorialesEmpresa(this.idUsuario, this.busquedaHistorialEmpresa));
      this.dataHistorialEmpresa = response.data;
      this.aplicarFiltroHistorial();
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalHistorialesEmpresa(this.idUsuario, this.busquedaHistorialEmpresa));
      this.maximoHistorialEmpresa = response2.data;
      this.updatePaginatedDataHistorialEmpresa();
      this.totalPagesHistorialEmpresa = Math.ceil(this.maximoHistorialEmpresa / this.busquedaHistorialEmpresa.tamanioLote);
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

  aplicarFiltroHistorial() {
    if (this.filtroHistorial === 'activos') {
      this.dataHistorialEmpresaFiltrada = this.dataHistorialEmpresa.filter((item: any) => item.ESTADO === true || item.ESTADO === 1);
    } else if (this.filtroHistorial === 'inactivos') {
      this.dataHistorialEmpresaFiltrada = this.dataHistorialEmpresa.filter((item: any) => item.ESTADO === false || item.ESTADO === 0);
    } else {
      this.dataHistorialEmpresaFiltrada = [...this.dataHistorialEmpresa];
    }
  }

  async reingresar(item: any) {
    this.entidadRegistroHistorialEmpresa = new EntidadRegistroHistorialEmpresa();
    this.entidadRegistroHistorialEmpresa.TIPO_INGRESO = 'Reingreso';
    this.entidadRegistroHistorialEmpresa.SALARIO = item.SALARIO;
    this.entidadRegistroHistorialEmpresa.ID_AREA = item.CARGO?.ID_AREA || '';
    if (this.entidadRegistroHistorialEmpresa.ID_AREA) {
      await this.obtenerCargos(this.entidadRegistroHistorialEmpresa.ID_AREA);
    }
    this.entidadRegistroHistorialEmpresa.ID_CARGO = item.ID_CARGO || '';
    this.archivoSeleccionadoContrato = false;
    this.nombreArchivoContrato = '';
    this.archivoContrato = null;
    this.archivoSeleccionadoActaFiniquito = false;
    this.nombreArchivoActaFiniquito = '';
    this.archivoActaFiniquito = null;
    this.isOpenNuevoHistorialEmpresa = true;
  }

  ejecutarBusquedaHistorialEmpresa() {
    this.currentPageHistorialEmpresa = 1;
    this.busquedaHistorialEmpresa.numeroPagina = 0;
    this.obtenerHistorialesEmpresa();
  }

  updatePaginatedDataHistorialEmpresa() {
    const startIndex = (this.currentPageHistorialEmpresa - 1) * this.busquedaHistorialEmpresa.tamanioLote;
    const endIndex = startIndex + this.busquedaHistorialEmpresa.tamanioLote;
  }

  previousPageHistorialEmpresa() {
    if (this.currentPageHistorialEmpresa > 1) {
      this.currentPageHistorialEmpresa--;
      this.busquedaHistorialEmpresa.numeroPagina--;
      this.obtenerHistorialesEmpresa();
    }
  }

  nextPageHistorialEmpresa() {
    if (this.currentPageHistorialEmpresa < this.totalPagesHistorialEmpresa) {
      this.currentPageHistorialEmpresa++;
      this.busquedaHistorialEmpresa.numeroPagina++;
      this.obtenerHistorialesEmpresa();
    }
  }

  async obtenerHistorialEmpresa(idHistorialEmpresa: any) {
  try {
    this.loading = true;
    let response = await lastValueFrom(this._servicioUsuario.obtenerHistorialEmpresa(idHistorialEmpresa));
    this.entidadActualizarHistorialEmpresa = response.data;
    console.log("entidad obtener historial empresa", this.entidadActualizarHistorialEmpresa);
    await this.obtenerCargos(this.entidadActualizarHistorialEmpresa.CARGO.ID_AREA)
    this.archivoPDFContrato=true
    if (this.entidadActualizarHistorialEmpresa.ARCHIVO_CONTRATO) {
        this.archivoSeleccionadoContrato = true;
        this.nombreArchivoContrato = this.entidadActualizarHistorialEmpresa.ARCHIVO_CONTRATO.split('\\').pop()?.split('/').pop() || '';
      } else {
        this.archivoSeleccionadoContrato = false;
        this.nombreArchivoContrato = '';
      }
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

  openModalVerHistorialEmpresa(item: any) {
    this.historialVerDetalle = item;
    this.isOpenVerHistorialEmpresa = true;
  }

  async openModalEditarHistorialEmpresa(idHistorialEmpresa: any) {
    await this.obtenerHistorialEmpresa(idHistorialEmpresa);
    this.isOpenEditarHistorialEmpresa = true;
  }

  async openModalRegistrarSalida(idHistorialEmpresa: any) {
    await this.obtenerHistorialEmpresa(idHistorialEmpresa);
    this.archivoSeleccionadoActaFiniquito = !!this.entidadActualizarHistorialEmpresa.ARCHIVO_ACTA_FINIQUITO;
    this.nombreArchivoActaFiniquito = this.entidadActualizarHistorialEmpresa.ARCHIVO_ACTA_FINIQUITO ? 'Acta de Finiquito.pdf' : '';
    this.archivoActaFiniquito = null;
    this.isOpenRegistrarSalida = true;
  }

  async guardarSalida(idHistorialEmpresa: any) {
    this.isSubmitted = true;
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.actualizarHistorialEmpresa(idHistorialEmpresa, this.entidadActualizarHistorialEmpresa, this.archivoContrato, this.archivoActaFiniquito));
      this.mensajes.mensajeCorrecto(response.message);
      this.isOpenRegistrarSalida = false;
      await this.obtenerHistorialesEmpresa();
      this.isSubmitted = false;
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

  async actualizarHistorialEmpresa(idHistorialEmpresa: any) {
  this.isSubmitted = true;
  if (this.formActualizarHistorialEmpresa.valid) {
    try {
      this.loading = true;

      let response = await lastValueFrom(this._servicioUsuario.actualizarHistorialEmpresa(idHistorialEmpresa, this.entidadActualizarHistorialEmpresa, this.archivoContrato, this.archivoActaFiniquito));
      this.mensajes.mensajeCorrecto(response.message);
      this.entidadActualizarHistorialEmpresa = new EntidadActualizarHistorialEmpresa
      this.isOpenEditarHistorialEmpresa = false;
      await this.obtenerHistorialesEmpresa();
      this.isSubmitted = false;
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
  } else {
    this.mensajes.mensajeError("Revisa nuevamente el formulario.");
  }
}

  async eliminarHistorialEmpresa(idHistorialEmpresa: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.eliminarHistorialEmpresa(idHistorialEmpresa));
      this.mensajes.mensajeCorrecto(response.message);
      await this.obtenerHistorialesEmpresa();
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

  subirImagenContrato(event: Event) {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files.length > 0) {
      this.archivoContrato = input.files[0];

      if (!this.esArchivoPDFContrato(this.archivoContrato)) {
        this.archivoPDFContrato = false
        input.value = ''; // Limpia el input
        this.archivoSeleccionadoContrato = false;
        this.nombreArchivoContrato = '';
        return;
      }
      this.archivoPDFContrato = true
      this.archivoSeleccionadoContrato = true;
      this.nombreArchivoContrato = this.archivoContrato.name;

      // Evita la re-apertura de la ventana de selección de archivos

    }
  }

  esArchivoPDFContrato(file: File): boolean {
    return file.type === "application/pdf";

  }

  eliminarArchivoContrato(event: Event) {
    event.stopPropagation(); // Evita que se abra la ventana de selección de archivos

    this.archivoSeleccionadoContrato = false;
    this.nombreArchivoContrato = '';
    this.entidadActualizarHistorialEmpresa.ARCHIVO_CONTRATO = '';
    // Reiniciar el input manualmente
    const input = document.getElementById('fileInputContrato') as HTMLInputElement;
    if (input) {
      input.value = '';
    }
  }

  redirectToExternalLinkContrato(archivo: any): void {
    const url = environment.imagenUrl + archivo
    window.open(url, '_blank');
  }

  subirImagenActaFiniquito(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.archivoActaFiniquito = input.files[0];
      if (this.archivoActaFiniquito.type !== 'application/pdf') {
        this.archivoPDFActaFiniquito = false;
        input.value = '';
        this.archivoSeleccionadoActaFiniquito = false;
        this.nombreArchivoActaFiniquito = '';
        return;
      }
      this.archivoPDFActaFiniquito = true;
      this.archivoSeleccionadoActaFiniquito = true;
      this.nombreArchivoActaFiniquito = this.archivoActaFiniquito.name;
    }
  }

  eliminarArchivoActaFiniquito(event: Event) {
    event.stopPropagation();
    this.archivoSeleccionadoActaFiniquito = false;
    this.nombreArchivoActaFiniquito = '';
    this.archivoActaFiniquito = null;
    this.entidadActualizarHistorialEmpresa.ARCHIVO_ACTA_FINIQUITO = '';
    const input = document.getElementById('fileInputActaFiniquito') as HTMLInputElement;
    if (input) input.value = '';
  }

  redirectToExternalLinkActaFiniquito(archivo: any): void {
    const url = environment.imagenUrl + archivo;
    window.open(url, '_blank');
  }

  // ============================================================================
  // L. HSE - VACUNAS
  // ============================================================================
  async cargarTiposVacunas() {
    try {
      this.loading = true;
      const response = await lastValueFrom(this._servicioUsuario.listarTiposVacunas());
      this.vTiposVacunas = response.sort((a: any, b: any) => a.ID_TIPO_VACUNA - b.ID_TIPO_VACUNA);
      await this.inicializarVacunasUsuario();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.manejarError(e);
    }
  }

  async inicializarVacunasUsuario() {
    this.vVacunas = this.vTiposVacunas.map(tipoVacuna => {
      const vacunasExistentes = (this.entidadActualizarUsuario.VACUNAS || [])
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
      for (let i = 1; i <= tipoVacuna.NUMERO_DOSIS; i++) {
        const dosisExistente = vacunasExistentes.find(v => v.NUMERO_DOSIS === i);
        dosis.push(this.crearDosis(i, this.obtenerNombreDosis(i), dosisExistente, false));
      }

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

  toggleDosisAplicada(vacuna: any, dosis: any) {
    if (!dosis.APLICADA) {
      dosis.FECHA_APLICACION = null;
      dosis.FECHA_PROXIMA_DOSIS = null;
    }
  }

  agregarRefuerzo(vacuna: any) {
    const refuerzosActuales = vacuna.dosis.filter((d: any) => d.ES_REFUERZO);
    const maxNumero = Math.max(...vacuna.dosis.map((d: any) => d.NUMERO_DOSIS), vacuna.NUMERO_DOSIS);

    vacuna.dosis.push({
      ID_VACUNA_USUARIO: 0,
      NUMERO_DOSIS: maxNumero + 1,
      NOMBRE_DOSIS: `Refuerzo ${refuerzosActuales.length + 1}`,
      APLICADA: false,
      FECHA_APLICACION: null,
      FECHA_PROXIMA_DOSIS: null,
      ES_REFUERZO: true
    });
  }

  eliminarRefuerzo(vacuna: any, indexDosis: number) {
    vacuna.dosis.splice(indexDosis, 1);
    vacuna.dosis
      .filter((d: any) => d.ES_REFUERZO)
      .sort((a: any, b: any) => a.NUMERO_DOSIS - b.NUMERO_DOSIS)
      .forEach((ref: any, idx: number) => {
        ref.NOMBRE_DOSIS = `Refuerzo ${idx + 1}`;
      });
  }

  prepararVacunasParaEnvio(): any[] {
    const vacunasParaEnviar: any[] = [];
    this.errorVacunas = '';

    for (const vacuna of this.vVacunas) {
      const dosisObligatorias = vacuna.dosis.filter((d: any) => !d.ES_REFUERZO);

      // encontrar última dosis obligatoria aplicada
      let ultimaDosisAplicada = -1;
      for (let i = 0; i < dosisObligatorias.length; i++) {
        if (dosisObligatorias[i].APLICADA) {
          ultimaDosisAplicada = i;
        }
      }

      // validar que no haya saltos entre dosis obligatorias
      if (ultimaDosisAplicada >= 0) {
        for (let i = 0; i <= ultimaDosisAplicada; i++) {
          if (!dosisObligatorias[i].APLICADA) {
            this.errorVacunas = `No puedes aplicar ${dosisObligatorias[ultimaDosisAplicada].NOMBRE_DOSIS} de ${vacuna.NOMBRE} sin haber aplicado ${dosisObligatorias[i].NOMBRE_DOSIS}`;
            return [];
          }
        }
      }

      // dosis obligatorias aplicadas (con fecha) para reglas de tiempo
      const dosisObligatoriasAplicadas = dosisObligatorias
        .filter((d: any) => d.APLICADA && d.FECHA_APLICACION);

      // validar orden cronológico simple (2da no antes que 1ra, 3ra no antes que 2da, etc.)
      for (let k = 1; k < dosisObligatoriasAplicadas.length; k++) {
        const anterior = dosisObligatoriasAplicadas[k - 1];
        const actual = dosisObligatoriasAplicadas[k];

        const fechaAnterior = new Date(anterior.FECHA_APLICACION);
        const fechaActual = new Date(actual.FECHA_APLICACION);

        if (fechaActual < fechaAnterior) {
          this.errorVacunas = `La fecha de ${actual.NOMBRE_DOSIS} de ${vacuna.NOMBRE} no puede ser anterior a la fecha de ${anterior.NOMBRE_DOSIS}.`;
          return [];
        }
      }

      // validar reglas específicas de meses para tétanos y hepatitis a y b
      if (!this.validarIntervalosPorVacuna(vacuna, dosisObligatoriasAplicadas)) {
        return [];
      }

      // validar refuerzos: solo si todas las obligatorias están completas
      const refuerzosAplicados = vacuna.dosis.filter((d: any) => d.ES_REFUERZO && d.APLICADA);
      if (refuerzosAplicados.length > 0) {
        const todasDosisObligatoriasCompletas = dosisObligatorias.every((d: any) => d.APLICADA);
        if (!todasDosisObligatoriasCompletas) {
          this.errorVacunas = `Debes completar todas las dosis obligatorias de ${vacuna.NOMBRE} antes de agregar refuerzos`;
          return [];
        }
      }

      // validar periodicidad en años entre última obligatoria y refuerzos
      if (vacuna.TIENE_REFUERZO && vacuna.PERIODICIDAD_REFUERZO_ANIOS) {
        const refuerzosOrdenados = vacuna.dosis
          .filter((d: any) => d.ES_REFUERZO && d.APLICADA && d.FECHA_APLICACION)
          .sort((a: any, b: any) =>
            new Date(a.FECHA_APLICACION).getTime() - new Date(b.FECHA_APLICACION).getTime()
          );

        if (refuerzosOrdenados.length > 0 && dosisObligatoriasAplicadas.length > 0) {
          const ultimaObligatoria = dosisObligatoriasAplicadas[dosisObligatoriasAplicadas.length - 1];

          const diffPrimera = this.diferenciaEnAnios(
            ultimaObligatoria.FECHA_APLICACION,
            refuerzosOrdenados[0].FECHA_APLICACION
          );

          if (diffPrimera < vacuna.PERIODICIDAD_REFUERZO_ANIOS) {
            this.errorVacunas = `Entre ${ultimaObligatoria.NOMBRE_DOSIS} y ${refuerzosOrdenados[0].NOMBRE_DOSIS} de ${vacuna.NOMBRE} debe haber al menos ${vacuna.PERIODICIDAD_REFUERZO_ANIOS} año(s).`;
            return [];
          }

          for (let r = 1; r < refuerzosOrdenados.length; r++) {
            const anteriorRef = refuerzosOrdenados[r - 1];
            const actualRef = refuerzosOrdenados[r];

            const diff = this.diferenciaEnAnios(
              anteriorRef.FECHA_APLICACION,
              actualRef.FECHA_APLICACION
            );

            if (diff < vacuna.PERIODICIDAD_REFUERZO_ANIOS) {
              this.errorVacunas = `Entre ${anteriorRef.NOMBRE_DOSIS} y ${actualRef.NOMBRE_DOSIS} de ${vacuna.NOMBRE} debe haber al menos ${vacuna.PERIODICIDAD_REFUERZO_ANIOS} año(s).`;
              return [];
            }
          }
        }
      }

      // construir arreglo final solo con dosis aplicadas válidas
      for (const dosis of vacuna.dosis) {
        if (dosis.APLICADA && dosis.FECHA_APLICACION) {
          let fechaProximaDosis: string | null = null;

          // próxima dosis solo para las que tienen refuerzos por años
          if (vacuna.TIENE_REFUERZO && vacuna.PERIODICIDAD_REFUERZO_ANIOS) {
            const esUltimaDosisObligatoria =
              dosis.NUMERO_DOSIS === vacuna.NUMERO_DOSIS && !dosis.ES_REFUERZO;

            if (esUltimaDosisObligatoria || dosis.ES_REFUERZO) {
              const fechaAplicacion = new Date(dosis.FECHA_APLICACION);
              fechaAplicacion.setFullYear(
                fechaAplicacion.getFullYear() + vacuna.PERIODICIDAD_REFUERZO_ANIOS
              );

              const year = fechaAplicacion.getFullYear();
              const month = String(fechaAplicacion.getMonth() + 1).padStart(2, '0');
              const day = String(fechaAplicacion.getDate()).padStart(2, '0');
              fechaProximaDosis = `${year}-${month}-${day}`;
            }
          }

          vacunasParaEnviar.push({
            ID_VACUNA_USUARIO: dosis.ID_VACUNA_USUARIO || 0,
            ID_TIPO_VACUNA: vacuna.ID_TIPO_VACUNA,
            NUMERO_DOSIS: dosis.NUMERO_DOSIS,
            FECHA_APLICACION: dosis.FECHA_APLICACION,
            FECHA_PROXIMA_DOSIS: fechaProximaDosis,
            ESTADO: 1
          });
        }
      }
    }

    return vacunasParaEnviar;
  }

  private sumarMesesFecha(fechaStr: string, meses: number): Date {
    const d = new Date(fechaStr);
    d.setMonth(d.getMonth() + meses);
    return d;
  }

  private validarIntervalosPorVacuna(vacuna: any, dosisObligatoriasAplicadas: any[]): boolean {
    // tétanos (ID_TIPO_VACUNA = 4)
    if (vacuna.ID_TIPO_VACUNA === 4) {
      const d1 = dosisObligatoriasAplicadas.find(d => d.NUMERO_DOSIS === 1);
      const d2 = dosisObligatoriasAplicadas.find(d => d.NUMERO_DOSIS === 2);
      const d3 = dosisObligatoriasAplicadas.find(d => d.NUMERO_DOSIS === 3);
      const d4 = dosisObligatoriasAplicadas.find(d => d.NUMERO_DOSIS === 4);
      const d5 = dosisObligatoriasAplicadas.find(d => d.NUMERO_DOSIS === 5);

      if (d1 && d2) {
        const min2 = this.sumarMesesFecha(d1.FECHA_APLICACION, 1); // 2da: 1 mes después de la 1ra
        if (new Date(d2.FECHA_APLICACION) < min2) {
          this.errorVacunas = `La 2da dosis de ${vacuna.NOMBRE} debe ser al menos 1 mes después de la 1ra dosis.`;
          return false;
        }
      }

      if (d2 && d3) {
        const min3 = this.sumarMesesFecha(d2.FECHA_APLICACION, 6); // 3ra: 6 meses después de la 2da
        if (new Date(d3.FECHA_APLICACION) < min3) {
          this.errorVacunas = `La 3ra dosis de ${vacuna.NOMBRE} debe ser al menos 6 meses después de la 2da dosis.`;
          return false;
        }
      }

      if (d3 && d4) {
        const min4 = this.sumarMesesFecha(d3.FECHA_APLICACION, 12); // 4ta: 1 año después de la 3ra
        if (new Date(d4.FECHA_APLICACION) < min4) {
          this.errorVacunas = `La 4ta dosis de ${vacuna.NOMBRE} debe ser al menos 1 año después de la 3ra dosis.`;
          return false;
        }
      }

      if (d4 && d5) {
        const min5 = this.sumarMesesFecha(d4.FECHA_APLICACION, 12); // 5ta: 1 año después de la 4ta
        if (new Date(d5.FECHA_APLICACION) < min5) {
          this.errorVacunas = `La 5ta dosis de ${vacuna.NOMBRE} debe ser al menos 1 año después de la 4ta dosis.`;
          return false;
        }
      }
    }

    // hepatitis a y b (ID_TIPO_VACUNA = 5)
    if (vacuna.ID_TIPO_VACUNA === 5) {
      const d1 = dosisObligatoriasAplicadas.find(d => d.NUMERO_DOSIS === 1);
      const d2 = dosisObligatoriasAplicadas.find(d => d.NUMERO_DOSIS === 2);
      const d3 = dosisObligatoriasAplicadas.find(d => d.NUMERO_DOSIS === 3);

      if (d1 && d2) {
        const min2 = this.sumarMesesFecha(d1.FECHA_APLICACION, 1); // 2da: 1 mes después de la 1ra
        if (new Date(d2.FECHA_APLICACION) < min2) {
          this.errorVacunas = `La 2da dosis de ${vacuna.NOMBRE} debe ser al menos 1 mes después de la 1ra dosis.`;
          return false;
        }
      }

      if (d2 && d3) {
        const min3 = this.sumarMesesFecha(d2.FECHA_APLICACION, 6); // 3ra: 6 meses después de la 2da
        if (new Date(d3.FECHA_APLICACION) < min3) {
          this.errorVacunas = `La 3ra dosis de ${vacuna.NOMBRE} debe ser al menos 6 meses después de la 2da dosis.`;
          return false;
        }
      }
    }

    return true;
  }

  private diferenciaEnAnios(fechaInicio: string, fechaFin: string): number {
    if (!fechaInicio || !fechaFin) { return 0; }

    const f1 = new Date(fechaInicio);
    const f2 = new Date(fechaFin);

    let diff = f2.getFullYear() - f1.getFullYear();

    const m1 = f1.getMonth();
    const m2 = f2.getMonth();
    const d1 = f1.getDate();
    const d2 = f2.getDate();

    if (m2 < m1 || (m2 === m1 && d2 < d1)) {
      diff--;
    }

    return diff;
  }

  // ============================================================================
  // M. HSE - LICENCIAS
  // ============================================================================
  async obtenerLicenciasInicio() {
    this.vLicencias = this.entidadActualizarUsuario.LICENCIA || [];
    if (this.vLicencias.length === 0) {
      this.vLicencias.push(new EntidadLicencia());
    }
    this.inicializarArraysLicencias();
  }

  inicializarArraysLicencias() {
    const length = this.vLicencias.length;
    this.archivosLicencias = new Array(length).fill(null);
    this.nombresArchivosLicencias = new Array(length).fill('');
    this.licenciasSonPdf = new Array(length).fill(true);
  }

  agregarLicencia() {
    this.vLicencias.push(new EntidadLicencia());
    this.archivosLicencias.push(null);
    this.nombresArchivosLicencias.push('');
    this.licenciasSonPdf.push(true);
  }

  eliminarLicencia(index: number) {
    this.vLicencias.splice(index, 1);
    this.archivosLicencias.splice(index, 1);
    this.nombresArchivosLicencias.splice(index, 1);
    this.licenciasSonPdf.splice(index, 1);
  }

  onFileLicenciaChange(event: any, index: number) {
    const file: File = event.target.files[0];
    const lic: any = this.vLicencias[index];

    if (!file) {
      this.limpiarArchivoLicencia(index);
      return;
    }

    const esPdf = file.type === 'application/pdf';
    this.licenciasSonPdf[index] = esPdf;

    if (!esPdf) {
      this.limpiarArchivoLicencia(index);
      return;
    }

    this.archivosLicencias[index] = file;
    this.nombresArchivosLicencias[index] = file.name;
    lic._archivo = file;
    lic._tieneArchivoNuevo = true;
  }

  limpiarArchivoLicencia(index: number) {
    this.archivosLicencias[index] = null;
    this.nombresArchivosLicencias[index] = '';
    this.licenciasSonPdf[index] = true;
    const lic: any = this.vLicencias[index];
    lic._archivo = null;
    lic._tieneArchivoNuevo = false;
  }

  eliminarArchivoLicencia(event: Event, index: number) {
    event.stopPropagation();
    this.limpiarArchivoLicencia(index);
  }

  quitarEvidenciaLicenciaBD(event: Event, index: number) {
    event.preventDefault();
    event.stopPropagation();
    const lic: any = this.vLicencias[index];
    lic._eliminarEvidencia = true;
    lic.EVIDENCIA = null;
    this.limpiarArchivoLicencia(index);
  }

  // ============================================================================
  // N. HSE - LIBERACIONES
  // ============================================================================
  inicializarArraysLiberaciones() {
    const length = this.vLiberaciones.length;
    this.archivosLiberaciones = new Array(length).fill(null);
    this.nombresArchivosLiberaciones = new Array(length).fill('');
    this.liberacionesSonPdf = new Array(length).fill(true);
  }

  agregarLiberacion() {
    const lib = new EntidadLiberacion();
    this.vLiberaciones.push(lib);

    this.archivosLiberaciones.push(null);
    this.nombresArchivosLiberaciones.push('');
    this.liberacionesSonPdf.push(true);
  }

  eliminarLiberacion(index: number) {
    this.vLiberaciones.splice(index, 1);
    this.archivosLiberaciones.splice(index, 1);
    this.nombresArchivosLiberaciones.splice(index, 1);
    this.liberacionesSonPdf.splice(index, 1);
  }
  agregarInstructor(indexLiberacion: number) {
    const liberacion = this.vLiberaciones[indexLiberacion];

    if (!Array.isArray(liberacion.INSTRUCTORES)) {
      liberacion.INSTRUCTORES = [];
    }
    liberacion.INSTRUCTORES.push('');
  }

eliminarInstructor(indexLiberacion: number, indexInstructor: number) {
  const lib = this.vLiberaciones[indexLiberacion];
  if (!Array.isArray(lib.INSTRUCTORES)) return;

  lib.INSTRUCTORES.splice(indexInstructor, 1);

  // opcional: nunca dejar 0 campos si es NEST
  if (lib.TIPO_LIBERACION === 'NEST' && lib.INSTRUCTORES.length === 0) {
    lib.INSTRUCTORES.push('');
  }
}
  onTipoLiberacionChange(i: number) {
    const lib: any = this.vLiberaciones[i];

    if (lib.TIPO_LIBERACION === 'NEST') {
      // NEST: sin expiración, sin PDF
      lib.FECHA_EXPIRACION = undefined;
      lib.FECHA_VIGENCIA = undefined;
      lib.EVIDENCIA = null;

      // marca para borrar evidencia en BD si existía
      lib._eliminarEvidencia = true;

      // limpia file upload local
      this.limpiarArchivoLiberacion(i);

      // inicializa instructores para que el diseño no quede "vacío"
      if (!Array.isArray(lib.INSTRUCTORES)) lib.INSTRUCTORES = [];
      if (lib.INSTRUCTORES.length === 0) lib.INSTRUCTORES.push('');
    } else {
      // No NEST: limpia campos NEST
      lib.FECHA_NEST = undefined;
      lib.QUEST = undefined;
      lib.INSTRUCTORES = [];

      if (lib.TIPO_LIBERACION !== 'TARJETA PEC') {
        lib.FECHA_VIGENCIA = undefined;
      }
    }
  }

  onFechaExpiracionChange(i: number) {
    const lib: any = this.vLiberaciones[i];
    if (lib.TIPO_LIBERACION === 'TARJETA PEC' && lib.FECHA_EXPIRACION) {
      const fecha = new Date(lib.FECHA_EXPIRACION + 'T00:00:00');
      fecha.setFullYear(fecha.getFullYear() + 1);
      lib.FECHA_VIGENCIA = fecha.toISOString().split('T')[0];
    } else {
      lib.FECHA_VIGENCIA = undefined;
    }
  }

  onFileLiberacionChange(event: any, index: number) {
    const file = event.target.files[0];
    const lib: any = this.vLiberaciones[index];

    if (!file) {
      this.limpiarArchivoLiberacion(index);
      return;
    }

    const esPdf = file.type === 'application/pdf';
    this.liberacionesSonPdf[index] = esPdf;

    if (!esPdf) {
      this.limpiarArchivoLiberacion(index);
      return;
    }

    this.archivosLiberaciones[index] = file;
    this.nombresArchivosLiberaciones[index] = file.name;
    lib._archivo = file;
    lib._tieneArchivoNuevo = true;
  }

  limpiarArchivoLiberacion(index: number) {
    this.archivosLiberaciones[index] = null;
    this.nombresArchivosLiberaciones[index] = '';
    this.liberacionesSonPdf[index] = true;
    const lib: any = this.vLiberaciones[index];
    lib._archivo = null;
    lib._tieneArchivoNuevo = false;
  }

  eliminarArchivoLiberacion(event: Event, index: number) {
    event.preventDefault();
    event.stopPropagation();
    this.limpiarArchivoLiberacion(index);
  }

  quitarEvidenciaLiberacionBD(event: Event, index: number) {
    event.preventDefault();
    event.stopPropagation();
    const lib: any = this.vLiberaciones[index];
    lib._eliminarEvidencia = true;
    lib.EVIDENCIA = null;
    this.limpiarArchivoLiberacion(index);
  }

  // ============================================================================
  // O. HSE - MANEJO DEFENSIVO
  // ============================================================================
  onFileManejoDefensivoChange(event: any) {
    const file: File = event.target.files[0];

    if (!file) {
      this.limpiarManejoDefensivo();
      return;
    }

    this.manejoEsPdf = file.type === 'application/pdf';

    if (!this.manejoEsPdf) {
      this.limpiarManejoDefensivo();
      return;
    }

    this.archivoManejoDefensivo = file;
    this.manejoSeleccionado = true;
    this.nombreArchivoManejo = file.name;
  }

  limpiarManejoDefensivo() {
    this.archivoManejoDefensivo = null;
    this.manejoSeleccionado = false;
    this.nombreArchivoManejo = '';
    this.manejoEsPdf = true;
  }

  eliminarArchivoManejoDefensivo(event: Event) {
    event.stopPropagation();
    this.limpiarManejoDefensivo();
  }

  quitarEvidenciaManejoBD(event: Event) {
    event.preventDefault();
    event.stopPropagation();
    (this.entidadActualizarInformacionHSE as any)._eliminarEvidenciaManejo = true;
    if (this.entidadVerUsuario) {
      this.entidadVerUsuario.MANEJO_DEFENSIVO_EVIDENCIA = null;
    }
    this.limpiarManejoDefensivo();
  }

  // ============================================================================
  // P. HSE - CERTIFICADO MANEJO
  // ============================================================================
  onFileCertificadoManejoChange(event: any) {
    const file: File = event.target.files[0];

    if (!file) {
      this.limpiarCertificadoManejo();
      return;
    }

    this.certificadoEsPdf = file.type === 'application/pdf';

    if (!this.certificadoEsPdf) {
      this.limpiarCertificadoManejo();
      return;
    }

    this.archivoCertificadoManejo = file;
    this.certificadoSeleccionado = true;
    this.nombreArchivoCertificado = file.name;
  }

  limpiarCertificadoManejo() {
    this.archivoCertificadoManejo = null;
    this.certificadoSeleccionado = false;
    this.nombreArchivoCertificado = '';
    this.certificadoEsPdf = true;
  }

  eliminarArchivoCertificadoManejo(event: Event) {
    event.stopPropagation();
    this.limpiarCertificadoManejo();
  }

  quitarEvidenciaCertificadoBD(event: Event) {
    event.preventDefault();
    event.stopPropagation();
    (this.entidadActualizarInformacionHSE as any)._eliminarEvidenciaCertificado = true;
    if (this.entidadVerUsuario) {
      this.entidadVerUsuario.CERTIFICADO_MANEJO_EVIDENCIA = null;
    }
    this.limpiarCertificadoManejo();
  }

  // ============================================================================
  // Q. HSE - CERTIFICACIONES HABILITANTES
  // ============================================================================
  async cargarTiposCertificaciones() {
    try {
      const response = await lastValueFrom(this._servicioUsuario.listarTiposCertificacionesHabilitantes());
      this.vTiposCertificaciones = response.sort((a: any, b: any) => a.ID_TIPO_CERTIFICACION - b.ID_TIPO_CERTIFICACION);
    } catch (e: any) {
      this.manejarError(e);
    }
  }

  async obtenerCertificacionesInicio() {
    this.vCertificaciones =
      this.entidadActualizarUsuario.CERTIFICACIONES_HABILITANTES || [];

    if (this.vCertificaciones.length === 0) {
      const cert = new EntidadCertificacionHabilitante();
      cert.ID_USUARIO = this.idUsuario;
      this.vCertificaciones.push(cert);
    }

    this.inicializarArraysCertificaciones();
  }

  inicializarArraysCertificaciones() {
    const length = this.vCertificaciones.length;
    this.archivosCertificaciones = new Array(length).fill(null);
    this.nombresArchivosCertificaciones = new Array(length).fill('');
    this.certificacionesSonPdf = new Array(length).fill(true);
  }

  agregarCertificacion() {
    const nuevaCert = new EntidadCertificacionHabilitante();

    this.vCertificaciones.push(nuevaCert);

    this.archivosCertificaciones.push(null);
    this.nombresArchivosCertificaciones.push('');
    this.certificacionesSonPdf.push(true);
  }

  eliminarCertificacion(index: number) {
    this.vCertificaciones.splice(index, 1);
    this.archivosCertificaciones.splice(index, 1);
    this.nombresArchivosCertificaciones.splice(index, 1);
    this.certificacionesSonPdf.splice(index, 1);
  }

  onFileCertificacionChange(event: any, index: number) {
    const file = event.target.files[0];
    const cert: any = this.vCertificaciones[index];

    if (!file) {
      this.limpiarArchivoCertificacion(index);
      return;
    }

    const esPdf = file.type === 'application/pdf';
    this.certificacionesSonPdf[index] = esPdf;

    if (!esPdf) {
      this.mensajes.mensajeError('El archivo debe ser PDF.');
      this.limpiarArchivoCertificacion(index);
      return;
    }

    this.archivosCertificaciones[index] = file;
    this.nombresArchivosCertificaciones[index] = file.name;
    cert._archivo = file;
    cert._tieneArchivoNuevo = true;
  }

  limpiarArchivoCertificacion(index: number) {
    this.archivosCertificaciones[index] = null;
    this.nombresArchivosCertificaciones[index] = '';
    this.certificacionesSonPdf[index] = true;
    const cert: any = this.vCertificaciones[index];
    cert._archivo = null;
    cert._tieneArchivoNuevo = false;
  }

  eliminarArchivoCertificacion(event: Event, index: number) {
    event.preventDefault();
    event.stopPropagation();
    this.limpiarArchivoCertificacion(index);
  }

  quitarEvidenciaCertificacionBD(event: Event, index: number) {
    event.preventDefault();
    event.stopPropagation();
    const cert: any = this.vCertificaciones[index];
    cert._eliminarEvidencia = true;
    cert.EVIDENCIA = null;
    this.limpiarArchivoCertificacion(index);
  }

  // ============================================================================
  // R. HSE - ACTUALIZACIÓN GENERAL
  // ============================================================================
  async inicializarDatosHSE() {
    await this.obtenerLicenciasInicio();
    await this.obtenerLiberacionesInicio();
    await this.obtenerCertificacionesInicio();
  }

 async actualizarInformacionHSE() {
  this.isSubmitted = true;
  this.errorVacunas = '';

  // Validar vacunas antes de enviar
  const vacunasParaEnviar = this.prepararVacunasParaEnvio();

  if (this.errorVacunas) {
    this.mensajes.mensajeError(this.errorVacunas);
    return;
  }

  // Filtrar licencias que tengan al menos tipo o fecha, o sean existentes (ID > 0)
  const licenciasParaEnviar = this.vLicencias.filter((lic: any) =>
    lic.TIPO_LICENCIA || lic.FECHA_CADUCIDAD || (lic.ID_LICENCIA && lic.ID_LICENCIA > 0)
  );

  // Filtrar liberaciones que tengan al menos tipo o fecha, o sean existentes (ID > 0)
  const liberacionesParaEnviar = this.vLiberaciones.filter((lib: any) =>
    lib.TIPO_LIBERACION || lib.FECHA_EXPIRACION || (lib.ID_LIBERACION && lib.ID_LIBERACION > 0)
  );

  // Filtrar certificaciones que tengan al menos tipo seleccionado o fecha, o sean existentes (ID > 0)
  const certificacionesParaEnviar = this.vCertificaciones.filter((cert: any) =>
    (cert.ID_TIPO_CERTIFICACION && cert.ID_TIPO_CERTIFICACION !== 0) || cert.FECHA_VENCIMIENTO || (cert.ID_USUARIO_CERTIFICACION && cert.ID_USUARIO_CERTIFICACION > 0)
  );

  try {
    this.loading = true;

    const response = await lastValueFrom(
      this._servicioUsuario.actualizarInformacionHSE(
        this.idUsuario,
        this.entidadActualizarInformacionHSE,
        licenciasParaEnviar,
        liberacionesParaEnviar,
        vacunasParaEnviar,
        certificacionesParaEnviar,
        this.archivoManejoDefensivo,
        this.archivoCertificadoManejo
      )
    );

    this.mensajes.mensajeCorrecto(response.message);
    this.isSubmitted = false;
    await this.limpiarYRecargarDatosHSE();
    this.loading = false;
  } catch (e: any) {
    this.loading = false;
    this.manejarError(e);
  }
}

calcularProximaFecha(fechaAplicacion: string, anios: number): string {
  if (!fechaAplicacion) return 'N/A';

  const fecha = new Date(fechaAplicacion);
  fecha.setFullYear(fecha.getFullYear() + anios);

  const opciones: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  };

  return fecha.toLocaleDateString('es-ES', opciones);
}

  async limpiarYRecargarDatosHSE() {
    this.limpiarManejoDefensivo();
    this.limpiarCertificadoManejo();
    this.archivosLicencias = [];
    this.nombresArchivosLicencias = [];
    this.archivosLiberaciones = [];
    this.nombresArchivosLiberaciones = [];
    this.archivosCertificaciones = [];
    this.nombresArchivosCertificaciones = [];
    this.certificacionesSonPdf = [];

    await this.obtenerTodaInformacionUsuario();
    await this.inicializarDatosHSE();
    await this.cargarTiposVacunas();
  }

  // ============================================================================
  // S. EVALUACIONES - MODALES Y OBTENCIÓN
  // ============================================================================
  async openModalRegistrarEvaluacion() {
  await this.obtenerUltimaEvaluacion();
  this.entidadRegistroEvaluacion = new EntidadRegistroEvaluacionUsuario();
  this.archivoSeleccionadoEvaluacion = null;
  this.nombreArchivoEvaluacion = '';
  this.archivoPDFEvaluacion = true;
  this.isSubmitted = false;
  this.isOpenRegistrarEvaluacion = true;
}

async obtenerUltimaEvaluacion() {
  try {
    const resp = await lastValueFrom(
      this._servicioEvaluacion.obtenerUltimaEvaluacionUsuario(this.idUsuario)
    );
    this.ultimaEvaluacionUsuario = resp.data;
  } catch (e: any) {
    // Si no hay evaluaciones previas, es normal
    this.ultimaEvaluacionUsuario = null;
  }
}

async obtenerEvaluacionesUsuario() {
  try {
    this.loading = true;
    this.dataEvaluacion = [];

    // Obtener evaluaciones paginadas
    const resp = await lastValueFrom(
      this._servicioEvaluacion.obtenerEvaluacionesUsuario(this.idUsuario, this.busquedaEvaluacion)
    );
    this.dataEvaluacion = resp.data || [];

    // Obtener total de evaluaciones
    const resp2 = await lastValueFrom(
      this._servicioEvaluacion.contarTotalEvaluacionesUsuario(this.idUsuario, this.busquedaEvaluacion)
    );
    this.maximoEvaluacion = resp2.data || 0;

    // Calcular total de páginas
    this.totalPagesEvaluacion = Math.ceil(this.maximoEvaluacion / this.busquedaEvaluacion.tamanioLote);

    this.loading = false;
  } catch (e: any) {
    this.loading = false;
    console.log(e);
    this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
  }
}

  // ============================================================================
  // T. EVALUACIONES - VALIDACIONES Y CÁLCULOS
  // ============================================================================
getTiposEvaluacionDisponibles(): Array<{value: string, label: string, disabled: boolean}> {
  // Si NO tiene evaluación previa, solo mostrar TRIMESTRAL
  if (!this.ultimaEvaluacionUsuario) {
    return [
      { value: 'TRIMESTRAL', label: 'TRIMESTRAL', disabled: false }
    ];
  }

  // Si la última calificación fue < 70%, permitir evaluación de emergencia sin restricciones
  if (this.ultimaEvaluacionUsuario.CALIFICACION < 70) {
    return [
      {
        value: 'EMERGENCIA',
        label: 'EMERGENCIA',
        disabled: false
      }
    ];
  }

  // Si tiene evaluación y calificación >= 70% (incluso si es EMERGENCIA), calcular si puede hacer ANUAL
  // Una EMERGENCIA >= 70% cuenta como evaluación normal
  const fechaUltimaEval = moment(this.ultimaEvaluacionUsuario.FECHA_EVALUACION);
  const diasTranscurridos = moment().diff(fechaUltimaEval, 'days');
  const puedeRegistrarAnual = diasTranscurridos >= 365;

  return [
    {
      value: 'ANUAL',
      label: puedeRegistrarAnual
        ? 'ANUAL (Disponible - 1 año)'
        : `ANUAL (Disponible en ${365 - diasTranscurridos} días)`,
      disabled: !puedeRegistrarAnual
    }
  ];
}

onTipoEvaluacionChange() {
  const tipoSeleccionado = this.entidadRegistroEvaluacion.TIPO_EVALUACION;
  if (!tipoSeleccionado) return;

  // Validación: primera evaluación debe ser TRIMESTRAL
  if (!this.ultimaEvaluacionUsuario && tipoSeleccionado === 'ANUAL') {
    this.mensajes.mensajeError('La primera evaluación debe ser TRIMESTRAL (3 meses después del ingreso)');
    this.entidadRegistroEvaluacion.TIPO_EVALUACION = '';
    return;
  }

  // Si es evaluación de EMERGENCIA, no validar nada
  if (tipoSeleccionado === 'EMERGENCIA') {
    return; // Permitir sin restricciones
  }

  // Validación: si ya tiene TRIMESTRAL, solo puede hacer ANUAL (o EMERGENCIA)
  if (this.ultimaEvaluacionUsuario && tipoSeleccionado === 'TRIMESTRAL') {
    this.mensajes.mensajeError('Ya existe una evaluación TRIMESTRAL. Las siguientes deben ser ANUALES.');
    this.entidadRegistroEvaluacion.TIPO_EVALUACION = '';
    return;
  }

  // Validación: debe esperar 1 año para ANUAL
  if (this.ultimaEvaluacionUsuario && tipoSeleccionado === 'ANUAL') {
    const diasTranscurridos = moment().diff(moment(this.ultimaEvaluacionUsuario.FECHA_EVALUACION), 'days');
    if (diasTranscurridos < 365) {
      this.mensajes.mensajeError(`Debe esperar al menos 1 año desde la última evaluación. Faltan ${365 - diasTranscurridos} días.`);
      this.entidadRegistroEvaluacion.TIPO_EVALUACION = '';
      return;
    }
  }
}


calcularProximaEvaluacion(): string {
  // Si no tiene evaluación previa, calcular 3 meses desde ingreso
  if (!this.ultimaEvaluacionUsuario) {
    const fechaIngreso = this.entidadActualizarUsuario?.HISTORIAL_EMPRESA?.[0]?.FECHA_INGRESO;
    if (!fechaIngreso) return 'No disponible';
    return `${moment(fechaIngreso).add(3, 'months').format('DD/MM/YYYY')} (TRIMESTRAL - 3 meses después del ingreso)`;
  }

  // Si tiene evaluación, calcular 1 año desde última evaluación
  return `${moment(this.ultimaEvaluacionUsuario.FECHA_EVALUACION).add(1, 'year').format('DD/MM/YYYY')} (ANUAL - 1 año después de la última)`;
}

  // ============================================================================
  // U. EVALUACIONES - MANEJO DE ARCHIVOS
  // ============================================================================
onFileChangeEvaluacion(event: any) {
  const file = event.target.files[0];

  if (!file) {
    this.archivoSeleccionadoEvaluacion = null;
    this.nombreArchivoEvaluacion = '';
    this.archivoPDFEvaluacion = true;
    return;
  }

  // Validar que sea PDF
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension !== 'pdf') {
    this.mensajes.mensajeError('El archivo debe ser formato PDF');
    this.archivoPDFEvaluacion = false;
    this.archivoSeleccionadoEvaluacion = null;
    this.nombreArchivoEvaluacion = '';
    event.target.value = '';
    return;
  }

  this.archivoPDFEvaluacion = true;
  this.archivoSeleccionadoEvaluacion = file;
  this.nombreArchivoEvaluacion = file.name;
}

eliminarArchivoEvaluacion(event: Event) {
  event.stopPropagation();
  event.preventDefault();

  this.archivoSeleccionadoEvaluacion = null;
  this.nombreArchivoEvaluacion = '';
  this.archivoPDFEvaluacion = true;

  // Limpiar el input file
  const fileInput = document.querySelector('input[type="file"][accept="application/pdf"]') as HTMLInputElement;
  if (fileInput) {
    fileInput.value = '';
  }
}

  // ============================================================================
  // V. EVALUACIONES - CRUD
  // ============================================================================
async registrarEvaluacionUsuario() {
  this.isSubmitted = true;

  // Validar campos obligatorios
  if (!this.entidadRegistroEvaluacion.TIPO_EVALUACION ||
      !this.entidadRegistroEvaluacion.FECHA_EVALUACION ||
      !this.entidadRegistroEvaluacion.CALIFICACION) {
    this.mensajes.mensajeError('Complete todos los campos obligatorios');
    return;
  }

  // Validar archivo PDF
  if (!this.archivoSeleccionadoEvaluacion) {
    this.mensajes.mensajeError('Debe adjuntar el archivo de la evaluación (PDF)');
    return;
  }

  // Validar calificación
  if (this.entidadRegistroEvaluacion.CALIFICACION < 0 ||
      this.entidadRegistroEvaluacion.CALIFICACION > 100) {
    this.mensajes.mensajeError('La calificación debe estar entre 0 y 100');
    return;
  }

  try {
    this.loading = true;

    // Crear FormData
    const formData = new FormData();
    formData.append('entidadEvaluacion', JSON.stringify(this.entidadRegistroEvaluacion));
    formData.append('archivoEvaluacion', this.archivoSeleccionadoEvaluacion);

    const resp = await lastValueFrom(
      this._servicioEvaluacion.registrarEvaluacionUsuario(this.idUsuario, formData)
    );

    this.mensajes.mensajeCorrecto(resp.message || 'Evaluación registrada correctamente');
    this.isOpenRegistrarEvaluacion = false;

    // Recargar datos
    await this.obtenerEvaluacionesUsuario();
    await this.obtenerUltimaEvaluacion();

    this.loading = false;
  } catch (e: any) {
    this.loading = false;
    console.log(e);
    this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
  }
}

async eliminarEvaluacionUsuario(idEvaluacion: number) {
  try {
    this.loading = true;

    const resp = await lastValueFrom(
      this._servicioEvaluacion.eliminarEvaluacionUsuario(idEvaluacion)
    );

    this.mensajes.mensajeCorrecto(resp.message || 'Evaluación eliminada correctamente');

    // Recargar datos
    await this.obtenerEvaluacionesUsuario();
    await this.obtenerUltimaEvaluacion();

    this.loading = false;
  } catch (e: any) {
    this.loading = false;
    console.log(e);
    this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
  }
}

  // ============================================================================
  // W. EVALUACIONES - BÚSQUEDA Y PAGINACIÓN
  // ============================================================================
ejecutarBusquedaEvaluacion() {
  this.currentPageEvaluacion = 1;
  this.busquedaEvaluacion.numeroPagina = 0;
  this.obtenerEvaluacionesUsuario();
}

previousPageEvaluacion() {
  if (this.currentPageEvaluacion > 1) {
    this.currentPageEvaluacion--;
    this.busquedaEvaluacion.numeroPagina--;
    this.obtenerEvaluacionesUsuario();
  }
}

nextPageEvaluacion() {
  if (this.currentPageEvaluacion < this.totalPagesEvaluacion) {
    this.currentPageEvaluacion++;
    this.busquedaEvaluacion.numeroPagina++;
    this.obtenerEvaluacionesUsuario();
  }
}

  // ============================================================================
  // X. UTILIDADES Y HELPERS
  // ============================================================================
  truncateText(text: string, limit: number): string {
    if (!text) return '';
    const words = text.split(' ');
    return words.length > limit ? words.slice(0, limit).join(' ') + '...' : text;
  }

  obtenerNombreArchivo(rutaCompleta: string): string {
    if (!rutaCompleta) return '';
    return rutaCompleta.split('\\').pop()?.split('/').pop() || '';
  }

  redirectToExternalLink(archivo: any): void {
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

formatearFecha(fecha: string): string {
  return fecha ? moment(fecha).format('DD/MM/YYYY') : '-';
}

  diasRestantes(fecha: string): number {
    if (!fecha) return 1;
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const vencimiento = new Date(fecha);
    vencimiento.setHours(0, 0, 0, 0);
    return Math.round((vencimiento.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
  }

  calcularCountdown(fecha: string): string {
    if (!fecha) return '';
    const diff = this.diasRestantes(fecha);
    if (diff < 0) return `Expirada hace ${Math.abs(diff)} día${Math.abs(diff) === 1 ? '' : 's'}`;
    if (diff === 0) return 'Vence hoy';
    return `${diff} día${diff === 1 ? '' : 's'} restante${diff === 1 ? '' : 's'}`;
  }

  trackByIndex(index: number, item: any): number {
    return index;
  }

}
