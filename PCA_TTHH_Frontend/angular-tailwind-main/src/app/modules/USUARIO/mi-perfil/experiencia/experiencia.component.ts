import { CommonModule } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadActualizarExperienciaLaboral } from 'src/app/core/models/actualizar/EntidadActualizarExperienciaLaboral';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { EntidadRegistroExperienciaLaboral } from 'src/app/core/models/registro/EntidadRegistroExperienciaLaboral';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';

@Component({
  selector: 'app-experiencia',
  standalone: true,
  imports: [FormsModule, BarraCargaComponent, AngularSvgIconModule, CommonModule, ButtonComponent, TooltipComponent],
  templateUrl: './experiencia.component.html',
})
export class ExperienciaComponent {

  public loading: boolean = false;
  public isOpen: boolean = false;
  public isOpenEditar: boolean = false;
  public busqueda: EntidadBusqueda = new EntidadBusqueda();
  public maximo = 0;
  public currentPage: number = 1;
  public totalPages: number = 0;
  public data: any = [];
  public entidadRegistroExperienciaLaboral: EntidadRegistroExperienciaLaboral = new EntidadRegistroExperienciaLaboral();
  public entidadActualizarExperienciaLaboral: EntidadActualizarExperienciaLaboral = new EntidadActualizarExperienciaLaboral();
  public isSubmitted: boolean = false;

  public identity: any;

  public archivoDocumento: any;
  public archivoSeleccionado: boolean = false;
  public archivoPDF: boolean = true;
  public nombreArchivo: string = '';

  @ViewChild('FormRegistroExperienciaLaboral') formRegistro!: NgForm;
  @ViewChild('FormActualizarExperienciaLaboral') formActualizar!: NgForm;

  constructor(
    private mensajes: Mensajes,
    private _servicioUsuario: UsuarioService
  ) { }

  async ngOnInit() {
    this.identity = this._servicioUsuario.getIdentity();
    await this.obtenerExperienciasLaborales();
  }

  openModal() {
    this.isOpen = true;
  }

  closeModal() {
    this.isOpen = false;
    this.entidadRegistroExperienciaLaboral = new EntidadRegistroExperienciaLaboral();
    this.archivoSeleccionado = false;
    this.nombreArchivo = '';
    this.archivoDocumento = null;
    this.archivoPDF = true;
    this.isSubmitted = false;
  }

  async openModalEditar(idExperienciaLaboral: any) {
    await this.obtenerExperienciaLaboral(idExperienciaLaboral);
    this.isOpenEditar = true;
  }

  closeModalEditar() {
    this.isOpenEditar = false;
    this.entidadActualizarExperienciaLaboral = new EntidadActualizarExperienciaLaboral();
    this.archivoSeleccionado = false;
    this.nombreArchivo = '';
    this.archivoDocumento = null;
    this.archivoPDF = true;
    this.isSubmitted = false;
  }

  async obtenerExperienciaLaboral(idExperienciaLaboral: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerExperienciaLaboral(idExperienciaLaboral));
      this.entidadActualizarExperienciaLaboral = response.data;
      this.archivoPDF = true;
      
      if (this.entidadActualizarExperienciaLaboral.ARCHIVO_DOCUMENTO) {
        this.archivoSeleccionado = true;
        this.nombreArchivo = this.entidadActualizarExperienciaLaboral.ARCHIVO_DOCUMENTO.split('\\').pop()?.split('/').pop() || '';
      } else {
        this.archivoSeleccionado = false;
        this.nombreArchivo = '';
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

  async obtenerExperienciasLaborales() {
    try {
      this.loading = true;
      this.data = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerExperienciasLaborales(this.identity.ID_USUARIO, this.busqueda));
      this.data = response.data;
      console.log("experiencias", this.data);
      
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalExperienciasLaborales(this.identity.ID_USUARIO, this.busqueda));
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

  async eliminarExperienciaLaboral(idExperienciaLaboral: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.eliminarExperienciaLaboral(idExperienciaLaboral));
      this.mensajes.mensajeCorrecto(response.message);
      this.loading = false;
      await this.obtenerExperienciasLaborales();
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

  async registrarExperienciaLaboral() {
    this.isSubmitted = true;
    if (this.formRegistro.valid) {
      try {
        this.loading = true;
        this.entidadRegistroExperienciaLaboral.ID_USUARIO = this.identity.ID_USUARIO;
        let response = await lastValueFrom(this._servicioUsuario.registrarExperienciaLaboral(this.entidadRegistroExperienciaLaboral, this.archivoDocumento));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadRegistroExperienciaLaboral = new EntidadRegistroExperienciaLaboral();
        this.formRegistro.reset();
        this.archivoPDF = true;
        this.archivoSeleccionado = false;
        this.nombreArchivo = '';
        this.archivoDocumento = null;
        this.closeModal();
        await this.obtenerExperienciasLaborales();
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

  async actualizarExperienciaLaboral(idExperienciaLaboral: any) {
    this.isSubmitted = true;
    if (this.formActualizar.valid) {
      try {
        this.loading = true;
        let response = await lastValueFrom(this._servicioUsuario.actualizarExperienciaLaboral(idExperienciaLaboral, this.entidadActualizarExperienciaLaboral, this.archivoDocumento));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadActualizarExperienciaLaboral = new EntidadActualizarExperienciaLaboral();
        this.closeModalEditar();
        await this.obtenerExperienciasLaborales();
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

  toDisplayDate(val: string): string {
    if (!val || val.length < 10) return '';
    const [y, m, d] = val.split('-');
    return `${d}/${m}/${y}`;
  }

  ejecutarBusqueda() {
    this.currentPage = 1;
    this.busqueda.numeroPagina = 0;
    this.obtenerExperienciasLaborales();
  }

  updatePaginatedData() {
    const startIndex = (this.currentPage - 1) * this.busqueda.tamanioLote;
    const endIndex = startIndex + this.busqueda.tamanioLote;
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina--;
      this.obtenerExperienciasLaborales();
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina++;
      this.obtenerExperienciasLaborales();
    }
  }

  subirImagen(event: Event) {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files.length > 0) {
      this.archivoDocumento = input.files[0];

      if (!this.esArchivoPDF(this.archivoDocumento)) {
        this.archivoPDF = false;
        input.value = '';
        this.archivoSeleccionado = false;
        this.nombreArchivo = '';
        return;
      }
      this.archivoPDF = true;
      this.archivoSeleccionado = true;
      this.nombreArchivo = this.archivoDocumento.name;
    }
  }

  esArchivoPDF(file: File): boolean {
    return file.type === "application/pdf";
  }

  eliminarArchivo(event: Event) {
    event.stopPropagation();
    this.archivoSeleccionado = false;
    this.nombreArchivo = '';
    this.archivoDocumento = null;
    this.archivoPDF = true;

    const inputRegistro = document.getElementById('fileInput') as HTMLInputElement;
    if (inputRegistro) {
      inputRegistro.value = '';
    }

    const inputEditar = document.getElementById('fileInputEditar') as HTMLInputElement;
    if (inputEditar) {
      inputEditar.value = '';
    }
    if (this.entidadActualizarExperienciaLaboral) {
      this.entidadActualizarExperienciaLaboral.ARCHIVO_DOCUMENTO = '';
    }
  }

  redirectToExternalLink(archivo: any): void {
    const url = environment.imagenUrl + archivo;
    window.open(url, '_blank');
  }
}