import { CommonModule } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadActualizarMisDatosPersonales } from 'src/app/core/models/actualizar/EntidadActualizarMisDatosPersonales';
import { DatosService } from 'src/app/core/services/datos/datos.service';
import { UbicacionService } from 'src/app/core/services/ubicacion/ubicacion.service';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { EntidadActualizarCargaFamiliar } from 'src/app/core/models/actualizar/EntidadActualizarCargaFamiliar';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-personal',
  standalone: true,
  imports: [FormsModule, BarraCargaComponent, AngularSvgIconModule, CommonModule, ButtonComponent],
  templateUrl: './personal.component.html',
})
export class PersonalComponent {
  public entidadActualizarMisDatosPersonales = new EntidadActualizarMisDatosPersonales;
  public loading: boolean = false
  public loadingInicio: boolean = false
  public isSubmitted: boolean = false;

  public entidadActualizarCargaFamiliar: EntidadActualizarCargaFamiliar = new EntidadActualizarCargaFamiliar
  public nacionalidades: any;
  public estadosCiviles: any;
  public tiposDeSangre: any;
  public sexos: any;
  public bancosEcuador: any;
  public tiposCuenta: any;
  public mostrarOtroBanco: boolean = false;
  public totalCargasRdep = 0;
  public totalHijos = 0;
  public maximo = 0;
  public currentPage: number = 1;
  public totalPages: number = 0;
  public data: any = [];
  public vProvincias: any[] = [];
  public provinciaSeleccionada: any
  public vCantones: any[] = [];
  public busqueda: EntidadBusqueda = new EntidadBusqueda
  public identity: any;

  public archivoCI: any;
  public archivoSeleccionado: boolean = false;
  public archivoPDF: boolean = true;
  public nombreArchivo: string = '';
  public mostrarOtraRelacion = false;

  @ViewChild('FormRegistroDatosPersonales') form!: NgForm;

  constructor(private mensajes: Mensajes, private _servicioUsuario: UsuarioService, private _servicioDatos: DatosService, private _servicioUbicacion: UbicacionService) {

  }

  async ngOnInit() {
    this.nacionalidades = this._servicioDatos.getNacionalidades();
    this.estadosCiviles = this._servicioDatos.getEstadosCiviles();
    this.tiposDeSangre = this._servicioDatos.getTiposDeSangre();
    this.sexos = this._servicioDatos.getSexos();
    this.bancosEcuador = this._servicioDatos.getBancosEcuador();
    this.tiposCuenta = this._servicioDatos.getTiposCuenta();
    this.identity = JSON.parse(localStorage.getItem("IdentityCOMPANYPCA") || "null")
    await this.obtenerMiUsuario();
    await this.obtenerCargasFamiliares();
  }


  async obtenerMiUsuario() {
    try {
      this.loading = true;
      console.log("Usuario", this.identity.ID_USUARIO)
      let response = await lastValueFrom(this._servicioUsuario.obtenerMiUsuario(this.identity.ID_USUARIO));
      this.entidadActualizarMisDatosPersonales = response.data
      this.parentescoSeleccionado = response.data?.PARENTESCO || '';

      this.provinciaSeleccionada = response.data?.CANTON?.ID_PROVINCIA
      if(this.entidadActualizarMisDatosPersonales.ARCHIVO_CI){
        this.archivoPDF = true
        this.archivoSeleccionado = true;
        this.nombreArchivo = this.entidadActualizarMisDatosPersonales.ARCHIVO_CI.split('\\').pop()?.split('/').pop() || '';
      }

      // Verificar si el banco es "OTRO"
      if (this.entidadActualizarMisDatosPersonales.BANCO === 'OTRO') {
        this.mostrarOtroBanco = true;
      }

      let response2 = await lastValueFrom(this._servicioUbicacion.obtenerProvincias());
      this.vProvincias = response2.data

      if (this.provinciaSeleccionada) {
        let response3 = await lastValueFrom(this._servicioUbicacion.obtenerCantones(this.provinciaSeleccionada));
        this.vCantones = response3.data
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

parentescoSeleccionado: string = '';
parentescoOtro: string | null = null;
mostrarOtroParentesco = false;

onParentescoChange(): void {
  this.mostrarOtroParentesco = this.parentescoSeleccionado === 'OTRO';

  if (!this.mostrarOtroParentesco) {
    this.parentescoOtro = null;
  }
}

  async obtenerProvincias() {
    try {

      this.loading = true;
      let response = await lastValueFrom(this._servicioUbicacion.obtenerProvincias());
      this.vProvincias = response.data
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



  async obtenerCantones() {
    try {

      this.loading = true;
      this.entidadActualizarMisDatosPersonales.ID_CANTON = ""
      let response = await lastValueFrom(this._servicioUbicacion.obtenerCantones(this.provinciaSeleccionada));
      this.vCantones = response.data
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

  onBancoChange() {
    if (this.entidadActualizarMisDatosPersonales.BANCO === 'OTRO') {
      this.mostrarOtroBanco = true;
    } else {
      this.mostrarOtroBanco = false;
      this.entidadActualizarMisDatosPersonales.BANCO_OTRO = '';
    }
  }

  calcularEdad(): number | null {
    if (!this.entidadActualizarMisDatosPersonales.FECHA_NACIMIENTO) {
      return null;
    }
    const hoy = new Date();
    const fechaNacimiento = new Date(this.entidadActualizarMisDatosPersonales.FECHA_NACIMIENTO);
    let edad = hoy.getFullYear() - fechaNacimiento.getFullYear();
    const mes = hoy.getMonth() - fechaNacimiento.getMonth();
    if (mes < 0 || (mes === 0 && hoy.getDate() < fechaNacimiento.getDate())) {
      edad--;
    }
    return edad;
  }
  calcularMesCumpleanos(): string | null {
  if (!this.entidadActualizarMisDatosPersonales.FECHA_NACIMIENTO) {
    return null;
  }

  const fechaNacimiento = new Date(
    this.entidadActualizarMisDatosPersonales.FECHA_NACIMIENTO
  );

  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril',
    'Mayo', 'Junio', 'Julio', 'Agosto',
    'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  return meses[fechaNacimiento.getMonth()];
}


  validarFechaNacimiento(): boolean {
    if (!this.entidadActualizarMisDatosPersonales.FECHA_NACIMIENTO) {
      return true;
    }
    const hoy = new Date();
    const fechaNacimiento = new Date(this.entidadActualizarMisDatosPersonales.FECHA_NACIMIENTO);

    // La fecha no puede ser futura
    if (fechaNacimiento > hoy) {
      return false;
    }

    // La persona debe tener al menos 18 años
    const edad = this.calcularEdad();
    if (edad !== null && edad < 18) {
      return false;
    }

    return true;
  }
  calcularResumenCargas() {
    if (!this.data || this.data.length === 0) {
      this.entidadActualizarMisDatosPersonales.CARGAS_FAMILIARES_RDEP = 0;
      this.entidadActualizarMisDatosPersonales.CARGAS_HIJOS = 0;
      return;
    }

    const totalCargas = this.data.length;
    const totalHijos = this.data.filter(
      (c: any) => c.TIPO_PARENTESCO === 'HIJO'
    ).length;

    this.entidadActualizarMisDatosPersonales.CARGAS_FAMILIARES_RDEP = totalCargas;
    this.entidadActualizarMisDatosPersonales.CARGAS_HIJOS = totalHijos;

    console.log('total cargas familiares', totalCargas);
  }
  updatePaginatedData() {
    const startIndex = (this.currentPage - 1) * this.busqueda.tamanioLote;
    const endIndex = startIndex + this.busqueda.tamanioLote;
  }

  async obtenerCargasFamiliares() {
      try {
        this.loading = true;
        this.data = [];
        let response = await lastValueFrom(this._servicioUsuario.obtenerCargasFamiliares(this.identity.ID_USUARIO, this.busqueda));
        this.data = response.data
        this.calcularResumenCargas();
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
  toDisplayDate(val: string): string {
    if (!val || val.length < 10) return '';
    const [y, m, d] = val.split('-');
    return `${d}/${m}/${y}`;
  }

  async actualizarMisDatosPersonales() {
    this.isSubmitted = true;

    // Validar fecha de nacimiento
    if (!this.validarFechaNacimiento()) {
      const edad = this.calcularEdad();
      if (edad !== null && edad < 18) {
        this.mensajes.mensajeError("El trabajador debe tener al menos 18 años.");
      } else {
        this.mensajes.mensajeError("La fecha de nacimiento no puede ser futura.");
      }
      return;
    }
if (this.parentescoSeleccionado === 'OTRO') {
    this.entidadActualizarMisDatosPersonales.PARENTESCO =
      this.parentescoOtro ?? '';
  } else {
    this.entidadActualizarMisDatosPersonales.PARENTESCO =
      this.parentescoSeleccionado;
  }
    // Si seleccionó "Otro", usar el valor del campo BANCO_OTRO
    if (this.entidadActualizarMisDatosPersonales.BANCO === 'OTRO' && this.entidadActualizarMisDatosPersonales.BANCO_OTRO) {
      this.entidadActualizarMisDatosPersonales.BANCO = this.entidadActualizarMisDatosPersonales.BANCO_OTRO;
    }

    if (this.form.valid && this.archivoSeleccionado && this.archivoPDF) {
      try {
        this.loading = true;
        let response = await lastValueFrom(this._servicioUsuario.actualizarMisDatosPersonales(this.identity.ID_USUARIO, this.entidadActualizarMisDatosPersonales, this.archivoCI));
        this.mensajes.mensajeCorrecto(response.message);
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






  subirImagen(event: Event) {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files.length > 0) {
      this.archivoCI = input.files[0];

      if (!this.esArchivoPDF(this.archivoCI)) {
        this.archivoPDF = false
        input.value = ''; // Limpia el input
        this.archivoSeleccionado = false;
        this.nombreArchivo = '';
        return;
      }
      this.archivoPDF = true
      this.archivoSeleccionado = true;
      this.nombreArchivo = this.archivoCI.name;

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


  redirectToExternalLink(archivo: any): void {
    // Construye la URL externa con el ID del permiso
    const url = environment.imagenUrl + archivo
    window.open(url, '_blank'); // Abre el enlace en una nueva pestaña
  }

}