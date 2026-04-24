import { CommonModule } from '@angular/common';
import { Component, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadActualizarLlamadoAtencion } from 'src/app/core/models/actualizar/EntidadActualizarLlmadoAtencion';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';

@Component({
  selector: 'app-llamados-atencion',
  standalone: true,
  imports: [FormsModule, BarraCargaComponent, CommonModule, ButtonComponent, TooltipComponent],
  templateUrl: './llamados-atencion.component.html',

})
export class LlamadosAtencionComponent {
  public loading: boolean = false;
  public isOpenVer: boolean = false;
  public isOpenEditar: boolean = false;
  public busqueda: EntidadBusqueda = new EntidadBusqueda
  public maximo = 0;
  public currentPage: number = 1;
  public totalPages: number = 0;
  public data: any = [];
  public entidadActualizarLlamadoAtencion: EntidadActualizarLlamadoAtencion = new EntidadActualizarLlamadoAtencion;
  public isSubmitted: boolean = false;
  public identity: any;


  constructor(private mensajes: Mensajes, private _servicioUsuario: UsuarioService) { }

  async ngOnInit() {

    this.identity = this._servicioUsuario.getIdentity()
    await this.obtenerLlamadosAtencion();

  }


  async obtenerLlamadosAtencion() {
    try {
      this.loading = true;
      this.data = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerLlamadosAtencion(this.identity.ID_USUARIO, this.busqueda));
      this.data = response.data
      console.log("LLAMADOS DE ATENCION", this.data)
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalLlamadosAtencion(this.identity.ID_USUARIO, this.busqueda));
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


  async obtenerLlamadoAtencion(idLlamadoAtencion: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.obtenerLlamadoAtencion(idLlamadoAtencion));
      this.entidadActualizarLlamadoAtencion = response.data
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


  async openModalEditar(idLlamadoAtencion: any) {

    await this.obtenerLlamadoAtencion(idLlamadoAtencion);
    this.isOpenEditar = true;
  }


  async openModalVer(idLlamadoAtencion: any) {

    await this.obtenerLlamadoAtencion(idLlamadoAtencion);
    this.isOpenVer = true;


  }


  ejecutarBusqueda() {
    this.currentPage = 1
    this.busqueda.numeroPagina = 0
    this.obtenerLlamadosAtencion()
  }

  updatePaginatedData() {
    const startIndex = (this.currentPage - 1) * this.busqueda.tamanioLote;
    const endIndex = startIndex + this.busqueda.tamanioLote;
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina--
      this.obtenerLlamadosAtencion()

    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina++
      this.obtenerLlamadosAtencion()
    }
  }



  async actualizarEstadoLlamadoAtencion(id: any, estado: any) {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioUsuario.actualizarEstadoLlamadoAtencion(id, estado));
      this.data = response.data
      this.mensajes.mensajeCorrecto(response.message);
      this.loading = false;
      await this.obtenerLlamadosAtencion()
      this.isOpenEditar=false;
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


}
