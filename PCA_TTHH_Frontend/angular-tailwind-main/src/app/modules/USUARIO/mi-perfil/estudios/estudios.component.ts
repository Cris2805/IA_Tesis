import { CommonModule } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import * as moment from 'moment';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadActualizarEstudio } from 'src/app/core/models/actualizar/EntidadActualizarEstudio';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { EntidadRegistroEstudio } from 'src/app/core/models/registro/EntidadRegistroEstudio';
import { DatosService } from 'src/app/core/services/datos/datos.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';

@Component({
  selector: 'app-estudios',
  standalone: true,
  imports: [FormsModule, BarraCargaComponent, AngularSvgIconModule, CommonModule,ButtonComponent,TooltipComponent],
  templateUrl: './estudios.component.html',
})
export class EstudiosComponent {

  public loading: boolean = false;
  public isOpen: boolean = false;
  public isOpenEditar: boolean = false;
  public busqueda: EntidadBusqueda = new EntidadBusqueda
  public maximo = 0;
  public currentPage: number = 1;
  public totalPages: number = 0;
  public data: any = [];
  public entidadRegistrarEstudio: EntidadRegistroEstudio = new EntidadRegistroEstudio
  public entidadActualizarEstudio: EntidadActualizarEstudio = new EntidadActualizarEstudio
  public isSubmitted: boolean = false;

  public areasEstudio: any;
  public niveles: any;
  public grados: any;
  public gradosPorNivel: { [key: string]: string[] } = {};
  public nivelesConSenescyt: string[] = [];
  public identity: any;
  public duracionEstudioRegistro: string = '';
  public duracionEstudioActualizacion: string = '';

  @ViewChild('FormRegistroEstudio') formRegistro!: NgForm;
  @ViewChild('FormActualizarEstudio') formActualizar!: NgForm;

  constructor(private _servicioDatos: DatosService, private mensajes: Mensajes, private _servicioUsuario: UsuarioService) {}

  async ngOnInit() {

    this.identity = this._servicioUsuario.getIdentity()
    await this.obtenerEstudios();

  }

  openModal() {
    this.areasEstudio = this._servicioDatos.getAreasEstudio();
    this.niveles = this._servicioDatos.getNiveles();
    this.grados = this._servicioDatos.getGrados();
    this.gradosPorNivel = this._servicioDatos.getGradosPorNivel();
    this.nivelesConSenescyt = this._servicioDatos.getNivelesConSenescyt();
    this.isOpen = true;
  }

  requiereSenescytRegistro(): boolean {
    return this.nivelesConSenescyt.includes(this.entidadRegistrarEstudio.NIVEL);
  }

  requiereSenescytActualizacion(): boolean {
    return this.nivelesConSenescyt.includes(this.entidadActualizarEstudio.NIVEL);
  }

  onNivelChangeRegistro() {
    this.entidadRegistrarEstudio.GRADO = '';
    if (!this.requiereSenescytRegistro()) {
      this.entidadRegistrarEstudio.REGISTRO_SENESCYT = '';
    }
  }

  onNivelChangeActualizacion() {
    this.entidadActualizarEstudio.GRADO = '';
    if (!this.requiereSenescytActualizacion()) {
      this.entidadActualizarEstudio.REGISTRO_SENESCYT = '';
    }
  }

  closeModal() {
    this.isOpen = false;
    this.entidadRegistrarEstudio = new EntidadRegistroEstudio
    this.duracionEstudioRegistro = '';
  }



  async openModalEditar(idEstudio: any) {
    this.areasEstudio = this._servicioDatos.getAreasEstudio();
    this.niveles = this._servicioDatos.getNiveles();
    this.grados = this._servicioDatos.getGrados();
    this.gradosPorNivel = this._servicioDatos.getGradosPorNivel();
    this.nivelesConSenescyt = this._servicioDatos.getNivelesConSenescyt();
    await this.obtenerEstudio(idEstudio);
    if (this.entidadActualizarEstudio.FECHA_INICIO && this.entidadActualizarEstudio.FECHA_GRADUACION) {
      const { texto } = this.calcularDuracionMoment(this.entidadActualizarEstudio.FECHA_INICIO, this.entidadActualizarEstudio.FECHA_GRADUACION);
      this.duracionEstudioActualizacion = texto;
    }
    this.isOpenEditar = true;
  }

  closeModalEditar() {
    this.isOpenEditar = false;
    this.entidadActualizarEstudio = new EntidadActualizarEstudio
    this.duracionEstudioActualizacion = '';
  }
    get gradosFiltradosRegistro() {
      return this.gradosPorNivel[this.entidadRegistrarEstudio.NIVEL] || [];
    }

    get gradosFiltradosActualizacion() {
      return this.gradosPorNivel[this.entidadActualizarEstudio.NIVEL] || [];
    }
  async obtenerEstudio(idEstudio: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerEstudio(idEstudio));
      this.entidadActualizarEstudio = response.data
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
      this.data = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerEstudios(this.identity.ID_USUARIO, this.busqueda));
      this.data = response.data
      console.log("CAPACITACIONES", this.data)
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalEstudios(this.identity.ID_USUARIO, this.busqueda));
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


  async eliminarEstudio(idEstudio:any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.eliminarEstudio(idEstudio));
      this.data = response.data
      this.mensajes.mensajeCorrecto(response.message);
      this.loading = false;
      await this.obtenerEstudios()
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


  async registrarEstudio() {
    this.isSubmitted = true;
    if (this.formRegistro.valid) {
      try {
        this.loading = true;
        this.entidadRegistrarEstudio.ID_USUARIO = this.identity.ID_USUARIO
        let response = await lastValueFrom(this._servicioUsuario.registrarEstudio(this.entidadRegistrarEstudio));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadRegistrarEstudio = new EntidadRegistroEstudio
        this.closeModal();
        await this.obtenerEstudios();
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



    console.log("antes de enviar", this.entidadRegistrarEstudio)

  }


  async actualizarEstudio(idEstudio: any) {
    this.isSubmitted = true;
    if (this.formActualizar.valid) {
      try {
        this.loading = true;
        let response = await lastValueFrom(this._servicioUsuario.actualizarEstudio(idEstudio, this.entidadActualizarEstudio));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadActualizarEstudio = new EntidadActualizarEstudio
        this.closeModalEditar();
        await this.obtenerEstudios();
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


  toDisplayDate(val: string): string {
    if (!val || val.length < 10) return '';
    const [y, m, d] = val.split('-');
    return `${d}/${m}/${y}`;
  }

  ejecutarBusqueda() {
    this.currentPage = 1
    this.busqueda.numeroPagina = 0
    this.obtenerEstudios()
  }

  updatePaginatedData() {
    const startIndex = (this.currentPage - 1) * this.busqueda.tamanioLote;
    const endIndex = startIndex + this.busqueda.tamanioLote;
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina--
      this.obtenerEstudios()

    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina++
      this.obtenerEstudios()
    }
  }

  calcularDuracionMoment(inicio: string, fin: string): { anios: number; texto: string } {
    const mInicio = moment(inicio, 'YYYY-MM-DD');
    const mFin = moment(fin, 'YYYY-MM-DD');
    const anios = mFin.diff(mInicio, 'years');
    const diasRestantes = mFin.diff(mInicio.clone().add(anios, 'years'), 'days');
    let texto = '';
    if (anios > 0 && diasRestantes > 0) {
      texto = `${anios} año${anios > 1 ? 's' : ''} y ${diasRestantes} día${diasRestantes > 1 ? 's' : ''}`;
    } else if (anios > 0) {
      texto = `${anios} año${anios > 1 ? 's' : ''}`;
    } else {
      texto = `${diasRestantes} día${diasRestantes > 1 ? 's' : ''}`;
    }
    return { anios, texto };
  }

  calcularAniosRegistro() {
    const inicio = this.entidadRegistrarEstudio.FECHA_INICIO;
    const graduacion = this.entidadRegistrarEstudio.FECHA_GRADUACION;
    if (inicio && graduacion) {
      const mInicio = moment(inicio, 'YYYY-MM-DD');
      const mFin = moment(graduacion, 'YYYY-MM-DD');
      if (mFin.isSameOrAfter(mInicio)) {
        const { anios, texto } = this.calcularDuracionMoment(inicio, graduacion);
        this.entidadRegistrarEstudio.ANIOS_ESTUDIO = anios;
        this.duracionEstudioRegistro = texto;
      } else {
        this.entidadRegistrarEstudio.ANIOS_ESTUDIO = 0;
        this.duracionEstudioRegistro = '';
        this.mensajes.mensajeError('La fecha de graduación debe ser posterior a la fecha de inicio');
      }
    }
  }

  calcularAniosActualizacion() {
    const inicio = this.entidadActualizarEstudio.FECHA_INICIO;
    const graduacion = this.entidadActualizarEstudio.FECHA_GRADUACION;
    if (inicio && graduacion) {
      const mInicio = moment(inicio, 'YYYY-MM-DD');
      const mFin = moment(graduacion, 'YYYY-MM-DD');
      if (mFin.isSameOrAfter(mInicio)) {
        const { anios, texto } = this.calcularDuracionMoment(inicio, graduacion);
        this.entidadActualizarEstudio.ANIOS_ESTUDIO = anios;
        this.duracionEstudioActualizacion = texto;
      } else {
        this.entidadActualizarEstudio.ANIOS_ESTUDIO = 0;
        this.duracionEstudioActualizacion = '';
        this.mensajes.mensajeError('La fecha de graduación debe ser posterior a la fecha de inicio');
      }
    }
  }
}
