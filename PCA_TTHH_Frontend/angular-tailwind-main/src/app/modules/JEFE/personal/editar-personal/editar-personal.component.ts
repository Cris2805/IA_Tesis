import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadActualizarLlamadoAtencion } from 'src/app/core/models/actualizar/EntidadActualizarLlmadoAtencion';
import { EntidadActualizarHistorialEmpresa } from 'src/app/core/models/actualizar/EntidadActualizarHistorialEmpresa';
import { EntidadActualizarUsuario,EntidadActualizarUsuarioRol } from 'src/app/core/models/actualizar/EntidadActualizarUsuario';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { EntidadRegistroLlamadoAtencion } from 'src/app/core/models/registro/EntidadRegistroLlamadoAtencion';
import { DatosService } from 'src/app/core/services/datos/datos.service';
import { EvaluacionService } from 'src/app/core/services/evaluacion/evaluacion.service';
import { PermisoService } from 'src/app/core/services/permiso/permiso.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { IALlamadosService } from 'src/app/core/services/ia-llamados/ia-llamados.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';
import { ViewChild } from '@angular/core';

@Component({
  selector: 'app-editar-personal',
  standalone: true,
  imports: [FormsModule, BarraCargaComponent, AngularSvgIconModule, CommonModule, ButtonComponent, TooltipComponent],
  templateUrl: './editar-personal.component.html',
  styles: ``
})
export class EditarPersonalComponent {

  // ============================================================================
  // 1. PROPIEDADES GENERALES DE CONTROL
  // ============================================================================
  public isSubmitted: boolean = false;
  public idUsuario: any;
  public loading: boolean = false;
  public entidadActualizarUsuario: EntidadActualizarUsuario = new EntidadActualizarUsuario;

  // ============================================================================
  // 2. DATOS DEL USUARIO
  // ============================================================================
  public url: any = "./assets/icons/heroicons/solid/user.svg";
  public foto: any;
  public entidadVerUsuario: any;
  public provinciaNombre: string = '';
  // ============================================================================
  // 3. SISTEMAS Y ROLES
  // ============================================================================
  public vSistemas: any = [];
  public vRoles: any = [];
  // ============================================================================
  // 4. PROPIEDADES DE LLAMADOS DE ATENCIÓN
  // ============================================================================
  public isOpenNuevoLLamadoAtencion: boolean = false;
  public entidadRegistrollamadoAtencion: EntidadRegistroLlamadoAtencion = new EntidadRegistroLlamadoAtencion;
  public fechaActual: any;
  public identity: any;
  public busquedaLlamadoAtencion: EntidadBusqueda = new EntidadBusqueda;
  public dataLlamadoAtencion: any = [];
  public maximoLlamadoAtencion = 0;
  public currentPageLlamadoAtencion: number = 1;
  public totalPagesLlamadoAtencion: number = 0;
  public entidadActualizarLlamadoAtencion: EntidadActualizarLlamadoAtencion = new EntidadActualizarLlamadoAtencion;
  public isOpenVerLlamadoAtencion: boolean = false;
  public isOpenEditarLlamadoAtencion: boolean = false;
  public nombreArchivoCa: string = '';

  // ── IA Llamados ──────────────────────────────────────────────────────────────
  public mostrarSeccionIA: boolean = false;
  public esTextoGenerado: boolean = false;
  public generandoTexto: boolean = false;
  private typingInterval: any = null;
  public contextoIA: string = '';
  public archivoEvidencia: any = null;
  public clasificacionIA: any = null;
  // ============================================================================
  // 5. PROPIEDADES HSE (SOLO LECTURA)
  // ============================================================================
  public entidadActualizarInformacionHSE: any = {};
  public vTiposVacunas: any[] = [];
  public vVacunas: any[] = [];
  public vLicencias: any[] = [];
  public vLiberaciones: any[] = [];
  public tiposLiberacion: string[] = [];
  public vTiposCertificaciones: any[] = [];
  public vCertificaciones: any[] = [];

  // ============================================================================
  // 6. PROPIEDADES DE EVALUACIONES (SOLO LECTURA)
  // ============================================================================
  public busquedaEvaluacion: EntidadBusqueda = new EntidadBusqueda();
  public dataEvaluacion: any[] = [];
  public maximoEvaluacion = 0;
  public currentPageEvaluacion = 1;
  public totalPagesEvaluacion = 0;

  // ============================================================================
  // 7. PROPIEDADES DE LAS 6 NUEVAS PESTAÑAS (SOLO LECTURA)
  // ============================================================================
  // Historial
  public busquedaHistorialEmpresa: EntidadBusqueda = new EntidadBusqueda();
  public dataHistorialEmpresa: any = [];
  public maximoHistorialEmpresa = 0;
  public currentPageHistorialEmpresa = 1;
  public totalPagesHistorialEmpresa = 0;

  // Cargas Familiares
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

  // Capacitación
  public busquedaCapacitacion: EntidadBusqueda = new EntidadBusqueda();
  public dataCapacitacion: any = [];
  public maximoCapacitacion = 0;
  public currentPageCapacitacion = 1;
  public totalPagesCapacitacion = 0;
  public isOpenVerCapacitacion: boolean = false;
  public entidadObtenerCapacitacion: any;

  // Estudios
  public busquedaEstudio: EntidadBusqueda = new EntidadBusqueda();
  public dataEstudio: any = [];
  public maximoEstudio = 0;
  public currentPageEstudio = 1;
  public totalPagesEstudio = 0;
  public isOpenVerEstudio: boolean = false;
  public entidadObtenerEstudio: any;

  // Experiencia Laboral
  public busquedaExperienciaLaboral: EntidadBusqueda = new EntidadBusqueda();
  public dataExperienciaLaboral: any = [];
  public maximoExperienciaLaboral = 0;
  public currentPageExperienciaLaboral = 1;
  public totalPagesExperienciaLaboral = 0;
  public isOpenVerExperienciaLaboral: boolean = false;
  public entidadVerExperienciaLaboral: any;
  public entidadActualizarHistorialEmpresa: EntidadActualizarHistorialEmpresa = new EntidadActualizarHistorialEmpresa();
    isOpenNuevoHistorialEmpresa: boolean = false;

  public vCargos: any[] = [];
  // Permisos
  public busquedaPermiso: EntidadBusqueda = new EntidadBusqueda();
  public dataPermiso: any = [];
  public maximoPermiso = 0;
  public currentPagePermiso = 1;
  public totalPagesPermiso = 0;
  public isOpenVerPermiso: boolean = false;
  public entidadVerPermiso: any;

  // ============================================================================
  // 8. CONTROL DE TABS Y LAZY LOADING
  // ============================================================================
  public activeTab: string = 'general';
  private llamadosCargados = false;
  private hseCargado = false;
  private evaluacionesCargadas = false;
  private historialCargado = false;
  private cargasFamiliaresCargadas = false;
  private capacitacionCargada = false;
  private estudiosCargados = false;
  private experienciaCargada = false;
  private permisosCargados = false;

  // ============================================================================
  // 8. FORMULARIOS (VIEWCHILD)
  // ============================================================================
  @ViewChild('FormEditarUsuario') form!: NgForm;
  @ViewChild('FormRegistroLlamadoAtención') formRegistroLlamadoAtención!: NgForm;
  @ViewChild('FormActualizarLlamadoAtención') formActualizarLlamadoAtención!: NgForm;

  // ============================================================================
  // CONSTRUCTOR
  // ============================================================================
  constructor(
    private route: ActivatedRoute,
    private mensajes: Mensajes,
    private _servicioUsuario: UsuarioService,
    private datosService: DatosService,
    private _servicioEvaluacion: EvaluacionService,
    private _servicioPermiso: PermisoService,
    private _servicioIA: IALlamadosService
  ) { }

  // ============================================================================
  // A. LIFECYCLE
  // ============================================================================
  async ngOnInit() {
    this.idUsuario = this.route.snapshot.params['id'];
    await this.obtenerTodaInformacionUsuario();

     // roles en paralelo
    await Promise.all([
      this.obtenerSistemasInicio(),
      this.obtenerRolesInicio()
    ]);

    // Inicializar búsqueda de evaluaciones
    this.busquedaEvaluacion.tamanioLote = 10;

    if (this.entidadActualizarUsuario.FOTO) {
      this.url = environment.imagenUrl + this.entidadActualizarUsuario.FOTO;
      this.foto = this.entidadActualizarUsuario.FOTO;
    } else {
      this.url;
      this.foto = null;
    }

    this.identity = this._servicioUsuario.getIdentity();
    console.log("identity", this.identity);

    const fecha = new Date();
    this.fechaActual = fecha.toLocaleDateString('es-EC');
  }

  // ============================================================================
  // B. MANEJO DE PESTAÑAS
  // ============================================================================
    onTabChange(tab: string) {
    this.activeTab = tab;

    switch (tab) {
      case 'general':
        break;

      case 'personal':
        break;

      case 'historial':
        if (!this.historialCargado) {
          this.obtenerHistorialesEmpresa();
          this.historialCargado = true;
        }
        break;

      case 'cargas-familiares':
        if (!this.cargasFamiliaresCargadas) {
          this.obtenerCargasFamiliares();
          this.cargasFamiliaresCargadas = true;
        }
        break;

      case 'capacitacion':
        if (!this.capacitacionCargada) {
          this.obtenerCapacitaciones();
          this.capacitacionCargada = true;
        }
        break;

      case 'estudios':
        if (!this.estudiosCargados) {
          this.obtenerEstudios();
          this.estudiosCargados = true;
        }
        break;

      case 'experiencia-laboral':
        if (!this.experienciaCargada) {
          this.obtenerExperienciasLaborales();
          this.experienciaCargada = true;
        }
        break;

      case 'permisos':
        if (!this.permisosCargados) {
          this.obtenerPermisos();
          this.permisosCargados = true;
        }
        break;

      case 'llamados':
        if (!this.llamadosCargados) {
          this.obtenerLlamadosAtencion();
          this.llamadosCargados = true;
        }
        break;

      case 'evaluaciones':
        if (!this.evaluacionesCargadas) {
          this.obtenerEvaluacionesUsuario();
          this.evaluacionesCargadas = true;
        }
        break;

      case 'hse':
        if (!this.hseCargado) {
          this.cargarDatosHSE();
          this.hseCargado = true;
        }
        break;
    }
  }

  // ============================================================================
  // C. OBTENCIÓN DE INFORMACIÓN DEL USUARIO
  // ============================================================================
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

  // ============================================================================
  // D. GESTIÓN DE ROLES
  // ============================================================================
  async obtenerRolesInicio() {
    const vUsuarioRol: EntidadActualizarUsuarioRol[] = [];
    const peticiones: Promise<any>[] = [];

    for (let i in this.entidadActualizarUsuario.USUARIO_ROL) {
      const original = this.entidadActualizarUsuario.USUARIO_ROL[i];

      const entidadActualizarUsuarioRol = new EntidadActualizarUsuarioRol();
      entidadActualizarUsuarioRol.ID_USUARIO_ROL = original.ID_USUARIO_ROL;
      entidadActualizarUsuarioRol.ID_ROL = original.ROL.ID_ROL;
      entidadActualizarUsuarioRol.ID_SISTEMA = original.ROL.ID_SISTEMA;

      vUsuarioRol.push(entidadActualizarUsuarioRol);

      peticiones.push(this.obtenerRoles(entidadActualizarUsuarioRol.ID_SISTEMA, i));
    }

    await Promise.all(peticiones);
    this.entidadActualizarUsuario.USUARIO_ROL = vUsuarioRol;
  }
  
  openModalVerHistorialEmpresa(item: any) {
    this.entidadActualizarHistorialEmpresa = item;
    this.isOpenNuevoHistorialEmpresa = true;
  }

  cerrarModalNuevoHistorial() {
    this.isOpenNuevoHistorialEmpresa = false;
  }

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
  async obtenerRoles(value: any, i: any) {
      try {
        this.loading = true;
        if (value != "") {
          this.vRoles[i] = [];
          let response = await lastValueFrom(this._servicioUsuario.obtenerRoles(value));
          this.vRoles[i] = response.data;
        }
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

    agregarRoles() {
      this.entidadActualizarUsuario.USUARIO_ROL.push(new EntidadActualizarUsuarioRol());
      this.vRoles.push([]);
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
  // E. GESTIÓN DE SISTEMAS
  // ============================================================================
  async obtenerSistemas() {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerSistemas());
      let ultimos = response.data;
      let auxiliar = [];

      if (this.vSistemas.length > 0) {
        for (let ultimo of ultimos) {
          const foundSistema = this.entidadActualizarUsuario.USUARIO_ROL.find(sistema => {
            return sistema.ID_SISTEMA !== "" && String(sistema.ID_SISTEMA) === String(ultimo.ID_SISTEMA);
          });
          if (!foundSistema) {
            auxiliar.push(ultimo);
          }
        }
        this.vSistemas.push([]);
        this.vSistemas[this.vSistemas.length - 1] = auxiliar;
      } else {
        this.vSistemas.push([]);
        this.vSistemas[this.vSistemas.length - 1] = ultimos;
      }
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

    async obtenerSistemasInicio() {
      try {
        // Obtener todos los sistemas disponibles
        let response = await lastValueFrom(this._servicioUsuario.obtenerSistemas());
        let sistemas = response.data || [];

        // Poblar vSistemas para cada rol existente
        for (let i = 0; i < this.entidadActualizarUsuario.USUARIO_ROL.length; i++) {
          this.vSistemas[i] = [...sistemas]; // Clonar el array para cada índice
        }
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

  // ============================================================================
  // F. MANEJO DE IMÁGENES
  // ============================================================================
    async subirImagenes(eventEntrante: any) {
      var reader = new FileReader();
      if (eventEntrante.target.files.length > 0) {
        reader.onload = (event: any) => {
          this.url = event.target.result;
          this.foto = eventEntrante.target.files[0];
        }
        await reader.readAsDataURL(eventEntrante.target.files[0]);
      } else {
        this.foto = null;
        this.url = "./assets/icons/heroicons/solid/user.svg";
      }
  }
// ============================================================================
  // FUNCIONES AUXILIARES INFORMACIÓN GENERAL
  // ============================================================================

  // ============================================================================
  // G. ACTUALIZACIÓN DE USUARIO
  // ============================================================================
 async actualizarUsuario() {
    this.isSubmitted = true;
    if (this.form.valid) {
      try {
        
        this.loading = true;
        let response = await lastValueFrom(this._servicioUsuario.actualizarUsuario(this.idUsuario, this.entidadActualizarUsuario, this.foto));
        this.mensajes.mensajeCorrecto(response.message);
        this.isSubmitted = false;
        await this.obtenerTodaInformacionUsuario();
        await this.obtenerSistemasInicio();
        await this.obtenerRolesInicio();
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
  // H. SECCIÓN LLAMADOS DE ATENCIÓN
  // ============================================================================
  async openModalNuevoLlamadoAtencion() {
    this.entidadRegistrollamadoAtencion = new EntidadRegistroLlamadoAtencion;
    this.esTextoGenerado = false;
    this.generandoTexto = false;
    this.contextoIA = '';
    this.archivoEvidencia = null;
    this.clasificacionIA = null;
    if (this.typingInterval) { clearInterval(this.typingInterval); }
    this.isOpenNuevoLLamadoAtencion = true;
  }

  cerrarModalNuevoLlamadoAtencion() {
    if (this.typingInterval) { clearInterval(this.typingInterval); }
    this.esTextoGenerado = false;
    this.generandoTexto = false;
    this.contextoIA = '';
    this.archivoEvidencia = null;
    this.mostrarSeccionIA = false;
    this.clasificacionIA = null;
    this.isOpenNuevoLLamadoAtencion = false;
  }

  async registrarLlamadoAtencion() {
    this.isSubmitted = true;
    if (this.formRegistroLlamadoAtención.valid) {
      try {
        this.loading = true;
        this.entidadRegistrollamadoAtencion.ID_USUARIO = this.idUsuario;
        this.entidadRegistrollamadoAtencion.EMITIDO_POR = this.identity.NOMBRES + ' ' + this.identity.APELLIDOS;
        let fechaTransformada = this.fechaActual.split('/').reverse().join('-');
        this.entidadRegistrollamadoAtencion.FECHA = fechaTransformada;

        let response = await lastValueFrom(this._servicioUsuario.registrarLlamadoAtencion(this.entidadRegistrollamadoAtencion));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadRegistrollamadoAtencion = new EntidadRegistroLlamadoAtencion;
        this.isOpenNuevoLLamadoAtencion = false;
        await this.obtenerLlamadosAtencion();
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

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        this.mensajes.mensajeError('Solo se permiten archivos JPG, PNG o PDF');
        event.target.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        this.mensajes.mensajeError('El archivo no debe superar 5MB');
        event.target.value = '';
        return;
      }
      this.archivoEvidencia = file;
    }
  }

  onInputChange(campo: 'ASUNTO' | 'CONTENIDO') {
    if (this.esTextoGenerado) {
      this.esTextoGenerado = false;
    }
  }

  async generarLlamadoAtencionAleatorio() {
    try {
      this.generandoTexto = true;
      if (this.typingInterval) { clearInterval(this.typingInterval); }

      if (!this.contextoIA || this.contextoIA.trim().length < 20) {
        this.mensajes.mensajeError('Por favor describe los hechos del incidente (mínimo 20 caracteres)');
        this.generandoTexto = false;
        return;
      }

      const nombreTrabajador = this.entidadVerUsuario?.NOMBRES && this.entidadVerUsuario?.APELLIDOS
        ? `${this.entidadVerUsuario.NOMBRES} ${this.entidadVerUsuario.APELLIDOS}`
        : 'Trabajador';
      const cargo = this.entidadVerUsuario?.CARGO || 'Empleado';
      const esReincidencia = this.dataLlamadoAtencion && this.dataLlamadoAtencion.length > 0;

      const datosIA = {
        hechos: this.contextoIA,
        nombre_trabajador: nombreTrabajador,
        cargo: cargo,
        reincidencia: esReincidencia
      };

      let response = await lastValueFrom(this._servicioIA.generarTextoLlamado(datosIA));

      if (response.success && response.documento) {
        this.clasificacionIA = response.clasificacion ?? null;
        const asuntoCompleto = response.clasificacion?.titulo_medida ?? 'LLAMADO DE ATENCIÓN';
        const contenidoCompleto = response.documento;

        await this.escribirTextoConEfecto('ASUNTO', asuntoCompleto);
        await this.escribirTextoConEfecto('CONTENIDO', contenidoCompleto);

        this.esTextoGenerado = true;
        this.generandoTexto = false;
        this.mostrarSeccionIA = false;
        this.mensajes.mensajeCorrecto('Llamado de atención generado con IA. Puedes modificar el texto antes de guardar.');
      } else {
        throw new Error(response.error ?? 'El servidor de IA no pudo generar el documento.');
      }
    } catch (e: any) {
      this.generandoTexto = false;
      console.error('[IA-LLAMADOS] Error al generar:', e);
      const mensajeReal =
        e?.error?.message ||
        e?.message ||
        (typeof e?.error === 'string' ? e.error : null) ||
        'Error al generar el llamado de atención. Verifica que el servicio de IA esté ejecutándose en http://localhost:8000.';
      this.mensajes.mensajeError(mensajeReal);
    }
  }

  private escribirTextoConEfecto(campo: 'ASUNTO' | 'CONTENIDO', textoCompleto: string): Promise<void> {
    return new Promise((resolve) => {
      const velocidadMs = campo === 'ASUNTO' ? 20 : 3;
      let indice = 0;
      if (campo === 'ASUNTO') {
        this.entidadRegistrollamadoAtencion.ASUNTO = '';
      } else {
        this.entidadRegistrollamadoAtencion.CONTENIDO = '';
      }
      this.typingInterval = setInterval(() => {
        if (indice < textoCompleto.length) {
          if (campo === 'ASUNTO') {
            this.entidadRegistrollamadoAtencion.ASUNTO += textoCompleto.charAt(indice);
          } else {
            this.entidadRegistrollamadoAtencion.CONTENIDO += textoCompleto.charAt(indice);
          }
          indice++;
        } else {
          clearInterval(this.typingInterval);
          resolve();
        }
      }, velocidadMs);
    });
  }

  async obtenerLlamadosAtencion() {
    try {
      this.loading = true;
      this.dataLlamadoAtencion = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerLlamadosAtencion(this.idUsuario, this.busquedaLlamadoAtencion));
      this.dataLlamadoAtencion = response.data;
      console.log("llamados atención", this.dataLlamadoAtencion);

      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalLlamadosAtencion(this.idUsuario, this.busquedaLlamadoAtencion));
      this.maximoLlamadoAtencion = response2.data;
      this.updatePaginatedDataLlamadoAtencion();
      this.totalPagesLlamadoAtencion = Math.ceil(this.maximoLlamadoAtencion / this.busquedaLlamadoAtencion.tamanioLote);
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

  toDisplayDate(val: string): string {
    if (!val || val.length < 10) return '';
    const [y, m, d] = val.split('-');
    return `${d}/${m}/${y}`;
  }

  ejecutarBusquedaLlamadoAtencion() {
    this.currentPageLlamadoAtencion = 1;
    this.busquedaLlamadoAtencion.numeroPagina = 0;
    this.obtenerLlamadosAtencion();
  }

  updatePaginatedDataLlamadoAtencion() {
    const startIndex = (this.currentPageLlamadoAtencion - 1) * this.busquedaLlamadoAtencion.tamanioLote;
    const endIndex = startIndex + this.busquedaLlamadoAtencion.tamanioLote;
  }

  previousPageLlamadoAtencion() {
    if (this.currentPageLlamadoAtencion > 1) {
      this.currentPageLlamadoAtencion--;
      this.busquedaLlamadoAtencion.numeroPagina--;
      this.obtenerLlamadosAtencion();
    }
  }

  nextPageLlamadoAtencion() {
    if (this.currentPageLlamadoAtencion < this.totalPagesLlamadoAtencion) {
      this.currentPageLlamadoAtencion++;
      this.busquedaLlamadoAtencion.numeroPagina++;
      this.obtenerLlamadosAtencion();
    }
  }

  async obtenerLlamadoAtencion(idLlamadoAtencion: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerLlamadoAtencion(idLlamadoAtencion));
      this.entidadActualizarLlamadoAtencion = response.data;
      console.log("entidad obtener llamado atención", this.entidadActualizarLlamadoAtencion);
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

  async openModalVerLlamadoAtencion(idLlamadoAtencion: any) {
    await this.obtenerLlamadoAtencion(idLlamadoAtencion);
    this.isOpenVerLlamadoAtencion = true;
  }

  truncateText(text: string, limit: number): string {
    if (!text) return '';
    const words = text.split(' ');
    return words.length > limit ? words.slice(0, limit).join(' ') + '...' : text;
  }

  async openModalEditarLlamadoAtencion(idLlamadoAtencion: any) {
    await this.obtenerLlamadoAtencion(idLlamadoAtencion);
    this.isOpenEditarLlamadoAtencion = true;
  }

  async actualizarLlamadoAtencion(idLlamadoAtencion: any) {
    this.isSubmitted = true;
    if (this.formActualizarLlamadoAtención.valid) {
      try {
        this.loading = true;
        this.entidadActualizarLlamadoAtencion.EMITIDO_POR = this.identity.NOMBRES + ' ' + this.identity.APELLIDOS;
        let fechaTransformada = this.fechaActual.split('/').reverse().join('-');
        this.entidadActualizarLlamadoAtencion.FECHA = fechaTransformada;

        let response = await lastValueFrom(this._servicioUsuario.actualizarLlamadoAtencion(idLlamadoAtencion, this.entidadActualizarLlamadoAtencion));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadActualizarLlamadoAtencion = new EntidadActualizarLlamadoAtencion;
        this.isOpenEditarLlamadoAtencion = false;
        await this.obtenerLlamadosAtencion();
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

  // ============================================================================
  // I. UTILIDADES
  // ============================================================================
  redirectToExternalLink(archivo: any): void {
    // Construye la URL externa con el ID del permiso
    const url = environment.imagenUrl + archivo
    window.open(url, '_blank'); // Abre el enlace en una nueva pestaña
  }

  obtenerNombreArchivo(rutaCompleta: string): string {
    if (!rutaCompleta) return '';
    return rutaCompleta.split('\\').pop()?.split('/').pop() || '';
  }

  // ============================================================================
  // J. MÉTODOS HSE (SOLO LECTURA)
  // ============================================================================
  async cargarDatosHSE() {
    try {
      this.loading = true;

      // Obtener información HSE del usuario
      this.entidadActualizarInformacionHSE = this.entidadVerUsuario || {};

      // Cargar licencias
      this.vLicencias = this.entidadActualizarUsuario.LICENCIA || [];

      // Cargar liberaciones
      this.vLiberaciones = this.entidadActualizarUsuario.LIBERACIONES_HSE || [];

      // Cargar certificaciones habilitantes
      this.vCertificaciones = this.entidadActualizarUsuario.CERTIFICACIONES_HABILITANTES || [];

      // Cargar tipos de liberación
      this.tiposLiberacion = this.datosService.getTiposLiberacion();

      // Cargar tipos de certificaciones
      await this.obtenerTiposCertificaciones();

      // Cargar tipos de vacunas y preparar estructura
      await this.cargarVacunas();

      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }

  async obtenerTiposCertificaciones() {
    try {
      const response: any = await lastValueFrom(this._servicioUsuario.listarTiposCertificacionesHabilitantes());
      this.vTiposCertificaciones = response.sort((a: any, b: any) => a.ID_TIPO_CERTIFICACION - b.ID_TIPO_CERTIFICACION);
    } catch (e: any) {
      console.log(e);
    }
  }

  async cargarVacunas() {
    try {
      const response = await lastValueFrom(this._servicioUsuario.listarTiposVacunas());
      this.vTiposVacunas = response.sort((a: any, b: any) => a.ID_TIPO_VACUNA - b.ID_TIPO_VACUNA);
      this.inicializarVacunasUsuario();
    } catch (e: any) {
      console.log(e);
    }
  }

  inicializarVacunasUsuario() {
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

  // ============================================================================
  // K. MÉTODOS EVALUACIONES (SOLO LECTURA)
  // ============================================================================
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
  // L. MÉTODOS HISTORIAL EMPRESARIAL (SOLO LECTURA)
  // ============================================================================
  async obtenerHistorialesEmpresa() {
    try {
      this.loading = true;
      this.dataHistorialEmpresa = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerHistorialesEmpresa(this.idUsuario, this.busquedaHistorialEmpresa));
      this.dataHistorialEmpresa = response.data;
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalHistorialesEmpresa(this.idUsuario, this.busquedaHistorialEmpresa));
      this.maximoHistorialEmpresa = response2.data;
      this.updatePaginatedDataHistorialEmpresa();
      this.totalPagesHistorialEmpresa = Math.ceil(this.maximoHistorialEmpresa / this.busquedaHistorialEmpresa.tamanioLote);
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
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
  redirectToExternalLinkContrato(archivo: any): void {
    // Construye la URL externa con el ID del permiso
    const url = environment.imagenUrl + archivo
    window.open(url, '_blank'); // Abre el enlace en una nueva pestaña
  }
  nextPageHistorialEmpresa() {
    if (this.currentPageHistorialEmpresa < this.totalPagesHistorialEmpresa) {
      this.currentPageHistorialEmpresa++;
      this.busquedaHistorialEmpresa.numeroPagina++;
      this.obtenerHistorialesEmpresa();
    }
  }

  // ============================================================================
  // M. MÉTODOS CARGAS FAMILIARES (SOLO LECTURA)
  // ============================================================================
  ejecutarBusquedaCargaFamiliar() {
    this.currentPageCargaFamiliar = 1;
    this.busquedaCargaFamiliar.numeroPagina = 0;
    this.obtenerCargasFamiliares();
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

async obtenerHistorialEmpresa(idHistorialEmpresa: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerHistorialEmpresa(idHistorialEmpresa));
      this.entidadActualizarHistorialEmpresa = response.data;
      console.log("entidad obtener historial empresa", this.entidadActualizarHistorialEmpresa);
      await this.obtenerCargos(this.entidadActualizarHistorialEmpresa.CARGO.ID_AREA)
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
  updatePaginatedDataCargaFamiliar() {
    const startIndex = (this.currentPageCargaFamiliar - 1) * this.busquedaCargaFamiliar.tamanioLote;
    const endIndex = startIndex + this.busquedaCargaFamiliar.tamanioLote;
  }

  previousPageCargaFamiliar() {
    if (this.currentPageCargaFamiliar > 1) {
      this.currentPageCargaFamiliar--;
      this.busquedaCargaFamiliar.numeroPagina--;
      this.obtenerCargasFamiliares();
    }
  }

  nextPageCargaFamiliar() {
    if (this.currentPageCargaFamiliar < this.totalPagesCargaFamiliar) {
      this.currentPageCargaFamiliar++;
      this.busquedaCargaFamiliar.numeroPagina++;
      this.obtenerCargasFamiliares();
    }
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

  async openModalVerCargaFamiliar(idCargaFamiliar: any) {
    await this.obtenerCargaFamiliar(idCargaFamiliar);
    this.isOpenVerCargaFamiliar = true;
  }

  // ============================================================================
  // N. MÉTODOS CAPACITACIÓN (SOLO LECTURA)
  // ============================================================================
  async obtenerCapacitaciones() {
    try {
      this.loading = true;
      this.dataCapacitacion = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerCapacitaciones(this.idUsuario, this.busquedaCapacitacion));
      this.dataCapacitacion = response.data;
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalCapacitaciones(this.idUsuario, this.busquedaCapacitacion));
      this.maximoCapacitacion = response2.data;
      this.updatePaginatedDataCapacitacion();
      this.totalPagesCapacitacion = Math.ceil(this.maximoCapacitacion / this.busquedaCapacitacion.tamanioLote);
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }

  ejecutarBusquedaCapacitacion() {
    this.currentPageCapacitacion = 1;
    this.busquedaCapacitacion.numeroPagina = 0;
    this.obtenerCapacitaciones();
  }

  updatePaginatedDataCapacitacion() {
    const startIndex = (this.currentPageCapacitacion - 1) * this.busquedaCapacitacion.tamanioLote;
    const endIndex = startIndex + this.busquedaCapacitacion.tamanioLote;
  }

  previousPageCapacitacion() {
    if (this.currentPageCapacitacion > 1) {
      this.currentPageCapacitacion--;
      this.busquedaCapacitacion.numeroPagina--;
      this.obtenerCapacitaciones();
    }
  }

  nextPageCapacitacion() {
    if (this.currentPageCapacitacion < this.totalPagesCapacitacion) {
      this.currentPageCapacitacion++;
      this.busquedaCapacitacion.numeroPagina++;
      this.obtenerCapacitaciones();
    }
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


  async openModalVerCapacitacion(idCapacitacion: any) {
    await this.obtenerCapacitacion(idCapacitacion);
    this.isOpenVerCapacitacion = true;
  }

  // ============================================================================
  // O. MÉTODOS ESTUDIOS (SOLO LECTURA)
  // ============================================================================
  async obtenerEstudios() {
    try {
      this.loading = true;
      this.dataEstudio = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerEstudios(this.idUsuario, this.busquedaEstudio));
      this.dataEstudio = response.data;
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalEstudios(this.idUsuario, this.busquedaEstudio));
      this.maximoEstudio = response2.data;
      this.updatePaginatedDataEstudio();
      this.totalPagesEstudio = Math.ceil(this.maximoEstudio / this.busquedaEstudio.tamanioLote);
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }

  ejecutarBusquedaEstudio() {
    this.currentPageEstudio = 1;
    this.busquedaEstudio.numeroPagina = 0;
    this.obtenerEstudios();
  }

  updatePaginatedDataEstudio() {
    const startIndex = (this.currentPageEstudio - 1) * this.busquedaEstudio.tamanioLote;
    const endIndex = startIndex + this.busquedaEstudio.tamanioLote;
  }

  previousPageEstudio() {
    if (this.currentPageEstudio > 1) {
      this.currentPageEstudio--;
      this.busquedaEstudio.numeroPagina--;
      this.obtenerEstudios();
    }
  }

  nextPageEstudio() {
    if (this.currentPageEstudio < this.totalPagesEstudio) {
      this.currentPageEstudio++;
      this.busquedaEstudio.numeroPagina++;
      this.obtenerEstudios();
    }
  }

  async obtenerEstudio(idEstudio: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerEstudio(idEstudio));
      this.entidadObtenerEstudio = response.data;
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }

  async openModalVerEstudio(idEstudio: any) {
    await this.obtenerEstudio(idEstudio);
    this.isOpenVerEstudio = true;
  }

  // ============================================================================
  // P. MÉTODOS EXPERIENCIA LABORAL (SOLO LECTURA)
  // ============================================================================
  async obtenerExperienciasLaborales() {
    try {
      this.loading = true;
      this.dataExperienciaLaboral = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerExperienciasLaborales(this.idUsuario, this.busquedaExperienciaLaboral));
      this.dataExperienciaLaboral = response.data;
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalExperienciasLaborales(this.idUsuario, this.busquedaExperienciaLaboral));
      this.maximoExperienciaLaboral = response2.data;
      this.updatePaginatedDataExperienciaLaboral();
      this.totalPagesExperienciaLaboral = Math.ceil(this.maximoExperienciaLaboral / this.busquedaExperienciaLaboral.tamanioLote);
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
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

  async obtenerExperienciaLaboral(idExperienciaLaboral: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerExperienciaLaboral(idExperienciaLaboral));
      this.entidadVerExperienciaLaboral = response.data;
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }

  async openModalVerExperienciaLaboral(idExperienciaLaboral: any) {
    await this.obtenerExperienciaLaboral(idExperienciaLaboral);
    this.isOpenVerExperienciaLaboral = true;
  }

  // ============================================================================
  // Q. MÉTODOS PERMISOS (SOLO LECTURA)
  // ============================================================================
  async obtenerPermisos() {
    try {
      this.loading = true;
      this.dataPermiso = [];
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermisos(this.idUsuario, this.busquedaPermiso));
      this.dataPermiso = response.data;
      let response2 = await lastValueFrom(this._servicioPermiso.contarTotalPermisos(this.idUsuario, this.busquedaPermiso));
      this.maximoPermiso = response2.data;
      this.updatePaginatedDataPermiso();
      this.totalPagesPermiso = Math.ceil(this.maximoPermiso / this.busquedaPermiso.tamanioLote);
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }

  ejecutarBusquedaPermiso() {
    this.currentPagePermiso = 1;
    this.busquedaPermiso.numeroPagina = 0;
    this.obtenerPermisos();
  }

  updatePaginatedDataPermiso() {
    const startIndex = (this.currentPagePermiso - 1) * this.busquedaPermiso.tamanioLote;
    const endIndex = startIndex + this.busquedaPermiso.tamanioLote;
  }

  previousPagePermiso() {
    if (this.currentPagePermiso > 1) {
      this.currentPagePermiso--;
      this.busquedaPermiso.numeroPagina--;
      this.obtenerPermisos();
    }
  }

  nextPagePermiso() {
    if (this.currentPagePermiso < this.totalPagesPermiso) {
      this.currentPagePermiso++;
      this.busquedaPermiso.numeroPagina++;
      this.obtenerPermisos();
    }
  }

  async obtenerPermiso(idPermiso: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermiso(idPermiso));
      this.entidadVerPermiso = response.data;
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }

  async openModalVerPermiso(idPermiso: any) {
    await this.obtenerPermiso(idPermiso);
    this.isOpenVerPermiso = true;
  }

}
