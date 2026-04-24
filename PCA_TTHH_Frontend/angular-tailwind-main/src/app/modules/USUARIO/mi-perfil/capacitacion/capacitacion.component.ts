
import { CommonModule } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadActualizarCapacitacion } from 'src/app/core/models/actualizar/EntidadActualizarCapacitacion';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { EntidadRegistroCapacitacion } from 'src/app/core/models/registro/EntidadRegistroCapacitacion';
import { DatosService } from 'src/app/core/services/datos/datos.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';

@Component({
  selector: 'app-capacitacion',
  standalone: true,
  imports: [FormsModule, BarraCargaComponent, AngularSvgIconModule, CommonModule, ButtonComponent, TooltipComponent],
  templateUrl: './capacitacion.component.html',
})
export class CapacitacionComponent {
  public loading: boolean = false;
  public isOpen: boolean = false;
  public isOpenEditar: boolean = false;
  public busqueda: EntidadBusqueda = new EntidadBusqueda
  public maximo = 0;
  public currentPage: number = 1;
  public totalPages: number = 0;
  public data: any = [];
  public entidadRegistrarCapacitacion: EntidadRegistroCapacitacion = new EntidadRegistroCapacitacion
  public entidadActualizarCapacitacion: EntidadActualizarCapacitacion = new EntidadActualizarCapacitacion
  public isSubmitted: boolean = false;

  public paises: any;
  public tipoEventos: any;
  public certificaciones: any;
  public areas: any;

  public identity: any;
  public hoy:any

  @ViewChild('FormRegistroCapacitacion') formRegistro!: NgForm;
  @ViewChild('FormActualizarCapacitacion') formActualizar!: NgForm;
  constructor(private _servicioDatos: DatosService, private mensajes: Mensajes, private _servicioUsuario: UsuarioService) {
    const ahora = new Date();
    const offsetMs = ahora.getTimezoneOffset() * 60 * 1000; // Convertir el offset a milisegundos
    const localDate = new Date(ahora.getTime() - offsetMs);
    this.hoy = localDate.toISOString().split('T')[0]; // Formato YYYY-MM-DD
   }


  async ngOnInit() {

    this.identity = JSON.parse(localStorage.getItem("IdentityCOMPANYPCA") || "null")
    await this.obtenerCapacitaciones();

  }

  openModal() {
    this.paises = this._servicioDatos.getNacionalidades();
    this.tipoEventos = this._servicioDatos.getTipoEventos();
    this.certificaciones = this._servicioDatos.getCertificaciones();
    this.areas = this._servicioDatos.getAreas();
    this.isOpen = true;
  }

  closeModal() {
    this.isOpen = false;
    this.entidadRegistrarCapacitacion = new EntidadRegistroCapacitacion
  }



  async openModalEditar(idCapacitacion: any) {
    this.isOpenEditar = true;
    this.paises = this._servicioDatos.getNacionalidades();
    this.tipoEventos = this._servicioDatos.getTipoEventos();
    this.certificaciones = this._servicioDatos.getCertificaciones();
    this.areas = this._servicioDatos.getAreas();
    await this.obtenerCapacitacion(idCapacitacion);
  }

  closeModalEditar() {
    this.isOpenEditar = false;
    this.entidadActualizarCapacitacion = new EntidadActualizarCapacitacion
  }

  async actualizarCapacitacion(idCapacitacion: any) {
    this.isSubmitted = true;
    if (this.formActualizar.valid && this.archivoSeleccionado) {
      try {
        this.loading = true;
        if (!this.archivoCapacitacion && !this.archivoSeleccionado) {
          this.entidadActualizarCapacitacion.ARCHIVO_CAPACITACION = '';
        }
        let response = await lastValueFrom(this._servicioUsuario.actualizarCapacitacion(idCapacitacion, this.entidadActualizarCapacitacion,this.archivoCapacitacion));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadActualizarCapacitacion = new EntidadActualizarCapacitacion
        this.archivoPDF = true;
        this.archivoSeleccionado = false;
        this.nombreArchivo = '';
        this.archivoCapacitacion = null;
        this.closeModalEditar();
        await this.obtenerCapacitaciones();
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


  async obtenerCapacitacion(idCapacitacion: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerCapacitacion(idCapacitacion));
      this.entidadActualizarCapacitacion = response.data
      this.archivoPDF=true
      this.archivoSeleccionado = true;
      if (this.entidadActualizarCapacitacion.ARCHIVO_CAPACITACION) {
      this.archivoPDF = true;
      this.archivoSeleccionado = true;
      this.nombreArchivo = this.entidadActualizarCapacitacion.ARCHIVO_CAPACITACION
        .split('\\').pop()?.split('/').pop() || '';
    } else {
      this.archivoPDF = true;
      this.archivoSeleccionado = false;
      this.nombreArchivo = '';
      this.archivoCapacitacion = null;
    }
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
  esArchivoPDF(file: File): boolean {
    return file.type === "application/pdf";

  }
  public archivoCapacitacion: any;
  public archivoSeleccionado: boolean = false;
  public archivoPDF: boolean = true;
  public nombreArchivo: string = '';
  subirArchivoCapacitacion(event: Event) {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files.length > 0) {
      this.archivoCapacitacion = input.files[0];

      if (!this.esArchivoPDF(this.archivoCapacitacion)) {
        this.archivoPDF = false;
        input.value = '';
        this.archivoSeleccionado = false;
        this.nombreArchivo = '';
        this.archivoCapacitacion = null; 
        return;
      }
      this.archivoPDF = true
      this.archivoSeleccionado = true;
      this.nombreArchivo = this.archivoCapacitacion.name;

      // Evita la re-apertura de la ventana de selección de archivos

    }
  }
  eliminarArchivo(event: Event) {
    event.stopPropagation(); // Evita que se abra la ventana de selección de archivos

    this.archivoSeleccionado = false;
    this.nombreArchivo = '';
    this.archivoCapacitacion = null;

    // Reiniciar el input manualmente
    const input = document.getElementById('fileInput') as HTMLInputElement;
    if (input) {
      input.value = '';
    }
  }
    redirectToExternalLink(archivo: any): void {
    // Construye la URL externa con el ID del permiso
    const url = environment.imagenUrl + archivo
    window.open(url, '_blank'); // Abre el enlace en una nueva pestaña
  }

  async obtenerCapacitaciones() {
    try {
      this.loading = true;
      this.data = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerCapacitaciones(this.identity.ID_USUARIO, this.busqueda));
      this.data = response.data
      console.log("CAPACITACIONES", this.data)
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalCapacitaciones(this.identity.ID_USUARIO, this.busqueda));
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


  async registrarCapacitacion() {
    this.isSubmitted = true;
    if (this.formRegistro.valid && this.archivoSeleccionado) {
      try {
        this.loading = true;
        this.entidadRegistrarCapacitacion.ID_USUARIO = this.identity.ID_USUARIO
        let response = await lastValueFrom(this._servicioUsuario.registrarCapacitacion(this.entidadRegistrarCapacitacion,this.archivoCapacitacion));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadRegistrarCapacitacion = new EntidadRegistroCapacitacion
        this.formRegistro.reset();
        this.archivoPDF = true;
        this.archivoSeleccionado = false;
        this.nombreArchivo = '';
        this.archivoCapacitacion = null;
        this.closeModal();
        await this.obtenerCapacitaciones();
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



    console.log("antes de enviar", this.entidadRegistrarCapacitacion)

  }



  async eliminarCapacitacion(idCapacitacion:any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.eliminarCapacitacion(idCapacitacion));
      this.data = response.data
      this.mensajes.mensajeCorrecto(response.message);
      this.loading = false;
      await this.obtenerCapacitaciones()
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

  ejecutarBusqueda() {
    this.currentPage = 1
    this.busqueda.numeroPagina = 0
    this.obtenerCapacitaciones()
  }

  updatePaginatedData() {
    const startIndex = (this.currentPage - 1) * this.busqueda.tamanioLote;
    const endIndex = startIndex + this.busqueda.tamanioLote;
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina--
      this.obtenerCapacitaciones()

    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina++
      this.obtenerCapacitaciones()
    }
  }

}
