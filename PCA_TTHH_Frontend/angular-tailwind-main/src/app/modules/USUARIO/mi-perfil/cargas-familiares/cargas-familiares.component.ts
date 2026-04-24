import { CommonModule } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadActualizarCargaFamiliar } from 'src/app/core/models/actualizar/EntidadActualizarCargaFamiliar';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { EntidadRegistroCargaFamiliar } from 'src/app/core/models/registro/EntidadRegistroCargaFamiliar';
import { DatosService } from 'src/app/core/services/datos/datos.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';

@Component({
  selector: 'app-cargas-familiares',
  standalone: true,
  imports: [FormsModule, BarraCargaComponent, AngularSvgIconModule, CommonModule, ButtonComponent, TooltipComponent],
  templateUrl: './cargas-familiares.component.html',
})
export class CargasFamiliaresComponent {


  public loading: boolean = false;
  public isOpen: boolean = false;
  public isOpenEditar: boolean = false;
  public busqueda: EntidadBusqueda = new EntidadBusqueda
  public maximo = 0;
  public currentPage: number = 1;
  public totalPages: number = 0;
  public data: any = [];
  public entidadRegistroCargaFamiliar: EntidadRegistroCargaFamiliar = new EntidadRegistroCargaFamiliar
  public entidadActualizarCargaFamiliar: EntidadActualizarCargaFamiliar = new EntidadActualizarCargaFamiliar
  public isSubmitted: boolean = false;


  public identity: any;

  public archivoCICargaFamiliar: any;
  public archivoSeleccionado: boolean = false;
  public archivoPDF: boolean = true;
  public nombreArchivo: string = '';

  @ViewChild('FormRegistroCargaFamiliar') formRegistro!: NgForm;
  @ViewChild('FormActualizarCargaFamiliar') formActualizar!: NgForm;

  constructor(private _servicioDatos: DatosService, private mensajes: Mensajes, private _servicioUsuario: UsuarioService) { }

  async ngOnInit() {

    this.identity = this._servicioUsuario.getIdentity()
    await this.obtenerCargasFamiliares();

  }



  openModal() {
    this.isOpen = true;
  }

  closeModal() {
    this.isOpen = false;
    this.entidadRegistroCargaFamiliar = new EntidadRegistroCargaFamiliar
  }



  async openModalEditar(idCargaFamiliar: any) {

    await this.obtenerCargaFamiliar(idCargaFamiliar);
    this.isOpenEditar = true;
  }

  closeModalEditar() {
    this.isOpenEditar = false;
    this.entidadActualizarCargaFamiliar = new EntidadActualizarCargaFamiliar
  }


  async obtenerCargaFamiliar(idCargafamiliar: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerCargaFamiliar(idCargafamiliar));
      this.entidadActualizarCargaFamiliar = response.data
      this.archivoPDF=true
      this.archivoSeleccionado = true;
      this.nombreArchivo = this.entidadActualizarCargaFamiliar.ARCHIVO_CI_CARGA_FAMILIAR.split('\\').pop()?.split('/').pop() || '';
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
      this.data = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerCargasFamiliares(this.identity.ID_USUARIO, this.busqueda));
      this.data = response.data
      console.log("cargas", this.data)
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalCargasFamiliares(this.identity.ID_USUARIO, this.busqueda));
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



  async eliminarCargaFamiliar(idCargaFamiliar: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.eliminarCargaFamiliar(idCargaFamiliar));
      this.data = response.data
      this.mensajes.mensajeCorrecto(response.message);
      this.loading = false;
      await this.obtenerCargasFamiliares()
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


  async registrarCargaFamiliar() {
    this.isSubmitted = true;
    if (this.formRegistro.valid && this.archivoSeleccionado) {
      try {
        this.loading = true;
        this.entidadRegistroCargaFamiliar.ID_USUARIO = this.identity.ID_USUARIO
        let response = await lastValueFrom(this._servicioUsuario.registrarCargaFamiliar(this.entidadRegistroCargaFamiliar, this.archivoCICargaFamiliar));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadRegistroCargaFamiliar = new EntidadRegistroCargaFamiliar
        this.formRegistro.reset()
        this.archivoPDF = true
        this.archivoSeleccionado = false;
        this.nombreArchivo = '';
        this.archivoCICargaFamiliar=null
        this.closeModal();
        await this.obtenerCargasFamiliares();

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


  async actualizarCargaFamiliar(idCargaFamiliar: any) {
    this.isSubmitted = true;
    if (this.formActualizar.valid && this.archivoSeleccionado) {
      try {
        this.loading = true;
        let response = await lastValueFrom(this._servicioUsuario.actualizarCargaFamiliar(idCargaFamiliar, this.entidadActualizarCargaFamiliar, this.archivoCICargaFamiliar));
        this.mensajes.mensajeCorrecto(response.message);
        this.entidadActualizarCargaFamiliar = new EntidadActualizarCargaFamiliar
        this.closeModalEditar();
        await this.obtenerCargasFamiliares();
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


  ejecutarBusqueda() {
    this.currentPage = 1
    this.busqueda.numeroPagina = 0
    this.obtenerCargasFamiliares()
  }

  updatePaginatedData() {
    const startIndex = (this.currentPage - 1) * this.busqueda.tamanioLote;
    const endIndex = startIndex + this.busqueda.tamanioLote;
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina--
      this.obtenerCargasFamiliares()

    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina++
      this.obtenerCargasFamiliares()
    }
  }






  subirImagen(event: Event) {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files.length > 0) {
      this.archivoCICargaFamiliar = input.files[0];

      if (!this.esArchivoPDF(this.archivoCICargaFamiliar)) {
        this.archivoPDF = false
        input.value = ''; // Limpia el input
        this.archivoSeleccionado = false;
        this.nombreArchivo = '';
        return;
      }
      this.archivoPDF = true
      this.archivoSeleccionado = true;
      this.nombreArchivo = this.archivoCICargaFamiliar.name;

      // Evita la re-apertura de la ventana de selección de archivos

    }
  }


  esArchivoPDF(file: File): boolean {
    return file.type === "application/pdf";

  }

  eliminarArchivo(event: Event) {
    event.stopPropagation(); // Evita que se abra la ventana de selección de archivos

    this.archivoSeleccionado = false;
    this.nombreArchivo = '';

    // Reiniciar el input manualmente
    const input = document.getElementById('fileInput') as HTMLInputElement;
    if (input) {
      input.value = '';
    }
  }


  toDisplayDate(val: string): string {
    if (!val || val.length < 10) return '';
    const [y, m, d] = val.split('-');
    return `${d}/${m}/${y}`;
  }

  calcularEdad(fechaNacimiento: string): string {
    if (!fechaNacimiento) return '-';
    const hoy = new Date();
    const nacimiento = new Date(fechaNacimiento);
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const m = hoy.getMonth() - nacimiento.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) edad--;
    return edad + ' años';
  }

  redirectToExternalLink(archivo: any): void {
    // Construye la URL externa con el ID del permiso
    const url = environment.imagenUrl + archivo
    window.open(url, '_blank'); // Abre el enlace en una nueva pestaña
  }


}
