import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { EntidadActualizarHistorialEmpresa } from 'src/app/core/models/actualizar/EntidadActualizarHistorialEmpresa';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';

@Component({
  selector: 'app-historial-empresa',
  standalone: true,
  imports: [FormsModule, BarraCargaComponent, CommonModule, ButtonComponent, TooltipComponent],
  templateUrl: './historial-empresa.component.html',

})
export class HistorialEmpresaComponent {


  public loading: boolean = false;
  public isOpenVer: boolean = false;
  public busqueda: EntidadBusqueda = new EntidadBusqueda
  public maximo = 0;
  public currentPage: number = 1;
  public totalPages: number = 0;
  public data: any = [];
  public entidadActualizarHistorialEmpresa: EntidadActualizarHistorialEmpresa = new EntidadActualizarHistorialEmpresa;
  public isSubmitted: boolean = false;
  public identity: any;
  public vCargos: any[] = [];
  public vAreas: any[] = [];
  public idUsuario: any;


  constructor(private mensajes: Mensajes, private _servicioUsuario: UsuarioService) { }

  async ngOnInit() {
    this.identity = this._servicioUsuario.getIdentity()
    this.idUsuario = this.identity.ID_USUARIO
    await this.obtenerAreas()
    await this.obtenerHistorialesEmpresa();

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




  async obtenerHistorialesEmpresa() {
    try {
      this.loading = true;
      this.data = [];
      let response = await lastValueFrom(this._servicioUsuario.obtenerHistorialesEmpresa(this.idUsuario, this.busqueda));
      this.data = response.data;
      console.log("historiales empresa", this.data);
      let response2 = await lastValueFrom(this._servicioUsuario.contarTotalHistorialesEmpresa(this.idUsuario, this.busqueda));
      this.maximo = response2.data;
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

  ejecutarBusqueda() {
    this.currentPage = 1;
    this.busqueda.numeroPagina = 0;
    this.obtenerHistorialesEmpresa();
  }

  updatePaginatedData() {
    const startIndex = (this.currentPage - 1) * this.busqueda.tamanioLote;
    const endIndex = startIndex + this.busqueda.tamanioLote;
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.busqueda.numeroPagina--;
      this.obtenerHistorialesEmpresa();
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.busqueda.numeroPagina++;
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
    this.isOpenVer = true;
  }


  redirectToExternalLinkContrato(archivo: any): void {
    // Construye la URL externa con el ID del permiso
    const url = environment.imagenUrl + archivo
    window.open(url, '_blank'); // Abre el enlace en una nueva pestaña
  }

  obtenerNombreArchivo(rutaCompleta: string): string {
    if (!rutaCompleta) return '';
    return rutaCompleta.split('\\').pop()?.split('/').pop() || '';
  }
}
