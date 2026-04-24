import { CommonModule } from '@angular/common';
import { Component, ElementRef, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AngularSvgIconModule, SvgIconComponent } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadActualizarHistorialEmpresa } from 'src/app/core/models/actualizar/EntidadActualizarHistorialEmpresa';
import { EntidadActualizarLlamadoAtencion } from 'src/app/core/models/actualizar/EntidadActualizarLlmadoAtencion';
import { EntidadActualizarUsuario, EntidadActualizarUsuarioRol } from 'src/app/core/models/actualizar/EntidadActualizarUsuario';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { EntidadRegistroHistorialEmpresa } from 'src/app/core/models/registro/EntidadRegistroHistorialEmpresa';
import { EntidadRegistroLlamadoAtencion } from 'src/app/core/models/registro/EntidadRegistroLlamadoAtencion';
import { PermisoService } from 'src/app/core/services/permiso/permiso.service';
import { DatosService } from 'src/app/core/services/datos/datos.service';
import { EvaluacionService } from 'src/app/core/services/evaluacion/evaluacion.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';


@Component({
  selector: 'app-editar-personal',
  standalone: true,
  imports: [FormsModule, BarraCargaComponent, AngularSvgIconModule, CommonModule, ButtonComponent, TooltipComponent],
  templateUrl: './editar-personal.component.html',
  styles: [`
    .readonly-mode input, .readonly-mode select, .readonly-mode textarea {
      pointer-events: none !important;
      background-color: #f3f4f6 !important;
      cursor: not-allowed !important;
    }
    .readonly-mode .btn-editar, .readonly-mode .btn-eliminar, .readonly-mode .btn-guardar {
      display: none !important;
    }
  `]
})
export class EditarPersonalComponent {

  // ============================================================================
  // 1. PROPIEDADES GENERALES DE CONTROL
  // ============================================================================
  public soloLectura: boolean = true; // Gerente solo puede ver, no editar
  public isSubmitted: boolean = false;
  public nombreArchivoCI: string = '';
  public idUsuario: any;
  public loading: boolean = false;
  public entidadActualizarUsuario: EntidadActualizarUsuario = new EntidadActualizarUsuario;
  public entidadVerUsuario: any;
  public url: any = "./assets/icons/heroicons/solid/user.svg";
  public foto: any;
  public provinciaNombre: string = '';
  // ============================================================================
  // 2. PROPIEDADES DE SELECCIONES DROPDOWN
  // ============================================================================
  public vAreas: any;
  public vCargos: any = [];
  public vSistemas: any = [];
  public vRoles: any = [];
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
  public isOpenNuevoHistorialEmpresa: boolean = false;
  public entidadRegistroHistorialEmpresa: EntidadRegistroHistorialEmpresa = new EntidadRegistroHistorialEmpresa;
  public entidadActualizarHistorialEmpresa: EntidadActualizarHistorialEmpresa = new EntidadActualizarHistorialEmpresa;
  public busquedaHistorialEmpresa: EntidadBusqueda = new EntidadBusqueda();
  public dataHistorialEmpresa: any = [];
  public maximoHistorialEmpresa = 0;
  public currentPageHistorialEmpresa: number = 1;
  public totalPagesHistorialEmpresa: number = 0;
  public isOpenEditarHistorialEmpresa: boolean = false;
  public archivoContrato: any;
  public archivoSeleccionadoContrato: boolean = false;
  public archivoPDFContrato: boolean = true;
  public nombreArchivoContrato: string = '';

  // ============================================================================
  // 11. PROPIEDADES HSE (SOLO LECTURA)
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
  // 12. PROPIEDADES DE EVALUACIONES (SOLO LECTURA)
  // ============================================================================
  public busquedaEvaluacion: EntidadBusqueda = new EntidadBusqueda();
  public dataEvaluacion: any[] = [];
  public maximoEvaluacion = 0;
  public currentPageEvaluacion = 1;
  public totalPagesEvaluacion = 0;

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
  private evaluacionesCargadas = false;

  // ============================================================================
  // 14. FORMULARIOS (VIEWCHILD)
  // ============================================================================
  @ViewChild('FormEditarUsuario') form!: NgForm;
  @ViewChild('FormRegistroLlamadoAtención') formRegistroLlamadoAtención!: NgForm;
  @ViewChild('FormActualizarLlamadoAtención') formActualizarLlamadoAtención!: NgForm;
  @ViewChild('FormRegistroHistorialEmpresa') formRegistroHistorialEmpresa!: NgForm;
  @ViewChild('FormActualizarHistorialEmpresa') formActualizarHistorialEmpresa!: NgForm;

  // ============================================================================
  // CONSTRUCTOR
  // ============================================================================
  constructor(private route: ActivatedRoute, private mensajes: Mensajes, private _servicioUsuario: UsuarioService, private _servicioPermiso: PermisoService, private datosService: DatosService, private _servicioEvaluacion: EvaluacionService) { }

  // ============================================================================
  // A. LIFECYCLE
  // ============================================================================
  ngAfterViewInit(): void {
    const canvasEl = this.canvas.nativeElement;
    this.ctx = canvasEl.getContext('2d')!;
    this.ctx.strokeStyle = '#000';
    this.ctx.lineWidth = 2;

    canvasEl.addEventListener('mousedown', this.startDrawing.bind(this));
    canvasEl.addEventListener('mousemove', this.draw.bind(this));
    canvasEl.addEventListener('mouseup', this.stopDrawing.bind(this));
    canvasEl.addEventListener('mouseout', this.stopDrawing.bind(this));
  }

  async ngOnInit() {
    this.idUsuario = this.route.snapshot.params['id'];
    await this.obtenerTodaInformacionUsuario();

    await Promise.all([
      this.obtenerSistemasInicio(),
      this.obtenerRolesInicio(),
      this.obtenerAreas()
    ]);

    this.motivosSalida = this.datosService.getMotivosSalida();

    // Inicializar búsqueda de evaluaciones
    this.busquedaEvaluacion.tamanioLote = 10;

    if (this.entidadActualizarUsuario.FOTO) {
        this.url = environment.imagenUrl + this.entidadActualizarUsuario.FOTO;
        this.foto = this.entidadActualizarUsuario.FOTO;
    } else {
        this.url;
        this.foto = null;
    }

    this.identity= this._servicioUsuario.getIdentity()
    console.log("identty",this.identity)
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
        break;

      case 'personal':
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

      case 'llamados':
        if (!this.llamadosAtencionCargados) {
          this.obtenerLlamadosAtencion();
          this.llamadosAtencionCargados = true;
        }
        break;

      case 'permisos':
        if (!this.permisosCargados) {
          this.obtenerPermisos();
          this.permisosCargados = true;
        }
        break;

      case 'cargas-familiares':
        if (!this.cargasFamiliaresCargadas) {
          this.obtenerCargasFamiliares();
          this.cargasFamiliaresCargadas = true;
        }
        break;

      case 'historial':
        if (!this.historialEmpresaCargado) {
          this.obtenerHistorialesEmpresa();
          this.historialEmpresaCargado = true;
        }
        break;

      case 'experiencia-laboral':
        if (!this.experienciaLaboralCargada) {
          this.obtenerExperienciasLaborales();
          this.experienciaLaboralCargada = true;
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

  async obtenerTodaInformacionUsuario() {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerTodaInformacionUsuario(this.idUsuario));
      this.entidadActualizarUsuario = response.data;
      this.entidadVerUsuario = response.data;

      if (this.entidadVerUsuario.ARCHIVO_CI) {
          this.nombreArchivoCI = this.entidadVerUsuario.ARCHIVO_CI
              .split('\\').pop()?.split('/').pop() || '';
      }
      this.provinciaNombre =
      this.entidadVerUsuario?.CANTON?.PROVINCIA?.NOMBRE || '';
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

  // ============================================================================
  // C. GESTIÓN DE SISTEMAS Y ROLES
  // ============================================================================
  async obtenerRolesInicio() {
    let vUsuarioRol = []
    for (let i in this.entidadActualizarUsuario.USUARIO_ROL) {
      let entidadActualizarUsuarioRol: EntidadActualizarUsuarioRol = new EntidadActualizarUsuarioRol;
      entidadActualizarUsuarioRol.ID_USUARIO_ROL = this.entidadActualizarUsuario.USUARIO_ROL[i].ID_USUARIO_ROL;
      entidadActualizarUsuarioRol.ID_ROL = this.entidadActualizarUsuario.USUARIO_ROL[i].ROL.ID_ROL;
      entidadActualizarUsuarioRol.ID_SISTEMA = this.entidadActualizarUsuario.USUARIO_ROL[i].ROL.ID_SISTEMA;

      vUsuarioRol.push(entidadActualizarUsuarioRol);
      await this.obtenerRoles(entidadActualizarUsuarioRol.ID_SISTEMA, i);
    }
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
    } catch (e: any) {
      console.error('Error al cargar sistemas:', e);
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

  // Validar que no se repita el sistema en otro rol
  validarCambioSistema(nuevoSistema: string, indiceActual: number): boolean {
    const sistemaDuplicado = this.entidadActualizarUsuario.USUARIO_ROL.find((rol: any, index: number) => {
      return index !== indiceActual &&
             rol.ID_SISTEMA !== "" &&
             String(rol.ID_SISTEMA) === String(nuevoSistema);
    });

    if (sistemaDuplicado) {
      this.mensajes.mensajeError('Este sistema ya tiene un rol asignado. Solo se permite un rol por sistema.');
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
      this.entidadActualizarUsuario.USUARIO_ROL[indiceActual].ID_ROL = "";
      await this.obtenerRoles(nuevoSistema, indiceActual);
    }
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
  // D. GESTIÓN DE FOTO/IMAGEN
  // ============================================================================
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
  // E. ACTUALIZACIÓN DE USUARIO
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
  // F. FIRMA EN CANVAS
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
  // G. SECCIÓN CAPACITACIÓN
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


  toDisplayDate(val: string): string {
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
  // H. SECCIÓN ESTUDIOS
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
  // I. SECCIÓN LLAMADOS DE ATENCIÓN
  // ============================================================================
  async openModalNuevoLlamadoAtencion() {
    this.entidadRegistrollamadoAtencion = new EntidadRegistroLlamadoAtencion
    this.isOpenNuevoLLamadoAtencion = true;
  }

  async registrarLlamadoAtencion() {

    this.isSubmitted = true;
    if (this.formRegistroLlamadoAtención.valid) {
      try {
        this.loading = true;
        this.entidadRegistrollamadoAtencion.ID_USUARIO = this.idUsuario
        this.entidadRegistrollamadoAtencion.EMITIDO_POR = this.identity.NOMBRES +  this.identity.APELLIDOS
        let fechaTrasformada = this.fechaActual.split('/').reverse().join('-');
        this.entidadRegistrollamadoAtencion.FECHA=fechaTrasformada
        let response = await lastValueFrom(this._servicioUsuario.registrarLlamadoAtencion(this.entidadRegistrollamadoAtencion));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadRegistrollamadoAtencion = new EntidadRegistroLlamadoAtencion
        this.isOpenNuevoLLamadoAtencion=false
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


  truncateText(text: string, limit: number): string {
    if (!text) return '';
    const words = text.split(' ');
    return words.length > limit ? words.slice(0, limit).join(' ') + '...' : text;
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
          this.entidadActualizarLlamadoAtencion.EMITIDO_POR = this.identity.NOMBRES +  this.identity.APELLIDOS
        let fechaTrasformada = this.fechaActual.split('/').reverse().join('-');
        this.entidadActualizarLlamadoAtencion.FECHA=fechaTrasformada
          let response = await lastValueFrom(this._servicioUsuario.actualizarLlamadoAtencion(idCapacitacion, this.entidadActualizarLlamadoAtencion));
          this.mensajes.mensajeCorrecto(response.message);
          this.entidadActualizarLlamadoAtencion = new EntidadActualizarLlamadoAtencion
          this.isOpenEditarLlamadoAtencion=false;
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
  // J. SECCIÓN PERMISOS
  // ============================================================================
    async openModalVerPermiso(idPermiso: any) {
      await this.obtenerPermiso(idPermiso);
      this.isOpenVerPermiso = true;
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
  // K. SECCIÓN CARGAS FAMILIARES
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
      this.archivoPDF=true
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
  // L. SECCIÓN HISTORIAL EMPRESA
  // ============================================================================
async openModalNuevoHistorialEmpresa() {
  this.entidadRegistroHistorialEmpresa = new EntidadRegistroHistorialEmpresa;
  this.archivoSeleccionadoContrato = false;
  this.nombreArchivoContrato = '';
  this.archivoContrato = null;
  this.isOpenNuevoHistorialEmpresa = true;
}

async registrarHistorialEmpresa() {
  this.isSubmitted = true;
  if (this.formRegistroHistorialEmpresa.valid)  {
    try {
      this.loading = true;
      this.entidadRegistroHistorialEmpresa.ID_USUARIO = this.idUsuario;
      let response = await lastValueFrom(this._servicioUsuario.registrarHistorialEmpresa(this.entidadRegistroHistorialEmpresa, this.archivoContrato));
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
    console.log("historiales empresa", this.dataHistorialEmpresa);
    let response2 = await lastValueFrom(this._servicioUsuario.contarTotalHistorialesEmpresa(this.idUsuario, this.busquedaHistorialEmpresa));
    this.maximoHistorialEmpresa = response2.data;
    this.updatePaginatedDataHistorialEmpresa();
    this.totalPagesHistorialEmpresa = Math.ceil(this.maximoHistorialEmpresa / this.busquedaHistorialEmpresa.tamanioLote);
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


async openModalEditarHistorialEmpresa(idHistorialEmpresa: any) {
  await this.obtenerHistorialEmpresa(idHistorialEmpresa);
  this.isOpenEditarHistorialEmpresa = true;
}

async actualizarHistorialEmpresa(idHistorialEmpresa: any) {
  this.isSubmitted = true;
  if (this.formActualizarHistorialEmpresa.valid) {
    try {
      this.loading = true;

      let response = await lastValueFrom(this._servicioUsuario.actualizarHistorialEmpresa(idHistorialEmpresa, this.entidadActualizarHistorialEmpresa, this.archivoContrato));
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
  // Construye la URL externa con el ID del permiso
  const url = environment.imagenUrl + archivo
  window.open(url, '_blank'); // Abre el enlace en una nueva pestaña
}

  // ============================================================================
  // M. SECCIÓN EXPERIENCIA LABORAL
  // ============================================================================
async openModalVerExperienciaLaboral(idExperienciaLaboral: any) {
  await this.obtenerExperienciaLaboral(idExperienciaLaboral);
  this.isOpenVerExperienciaLaboral = true;
}

// Función para obtener la experiencia laboral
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

// Función para obtener todas las experiencias laborales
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

// Búsqueda
ejecutarBusquedaExperienciaLaboral() {
  this.currentPageExperienciaLaboral = 1;
  this.busquedaExperienciaLaboral.numeroPagina = 0;
  this.obtenerExperienciasLaborales();
}

// Paginación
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
  // N. UTILIDADES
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
  // O. MÉTODOS HSE (SOLO LECTURA)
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
  // P. MÉTODOS EVALUACIONES (SOLO LECTURA)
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

}
