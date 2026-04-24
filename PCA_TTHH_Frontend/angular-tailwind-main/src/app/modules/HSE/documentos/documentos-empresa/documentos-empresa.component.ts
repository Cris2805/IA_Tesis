import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { lastValueFrom } from 'rxjs';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { DocumentoService } from 'src/app/core/services/documento/documento.service';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { environment } from 'src/app/core/constants/global';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';
import { EntidadDocumento } from 'src/app/core/models/obtencion/EntidadDocumento';
import { EntidadRegistroDocumento } from 'src/app/core/models/registro/EntidadRegistroDocumento';

@Component({
  selector: 'app-documentos-empresa',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AngularSvgIconModule,
    BarraCargaComponent,
    ButtonComponent,
    TooltipComponent
  ],
  templateUrl: './documentos-empresa.component.html',
  styles: ``
})
export class DocumentosEmpresaComponent implements OnInit {
  
  public loading: boolean = false;
  public isSubmitted: boolean = false;
  public documentosEmpresa: EntidadDocumento[] = [];
  
  public mostrarModalSubir: boolean = false;
  public entidadRegistroDocumento: EntidadRegistroDocumento = new EntidadRegistroDocumento();
  public archivoSeleccionado: File | null = null;
  public nombreArchivo: string = '';

  public identity: any;
  public esHSE: boolean = false;

  constructor(
    private _servicioDocumento: DocumentoService,
    private _servicioUsuario: UsuarioService,
    private mensajes: Mensajes
  ) {}

  async ngOnInit() {
    this.verificarRolUsuario();
    await this.cargarDocumentos();
  }

  verificarRolUsuario() {
    this.identity = this._servicioUsuario.getIdentity();
    console.log(this.identity);

    if (this.identity?.USUARIO_ROL?.length) {
    this.esHSE = this.identity.USUARIO_ROL.some(
      (rol: any) => rol.ID_ROL === 12 && rol.ESTADO === 1
    );
    } else {
      this.esHSE = false;
    }

    console.log('¿Es HSE?', this.esHSE);
  }

  async cargarDocumentos() {
    try {
      this.loading = true;
      let response = await lastValueFrom(this._servicioDocumento.obtenerDocumentos('EMPRESA'));
      this.documentosEmpresa = response.data || [];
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

  abrirModalSubir() {
    this.entidadRegistroDocumento = new EntidadRegistroDocumento();
    this.entidadRegistroDocumento.CATEGORIA = 'EMPRESA';
    this.archivoSeleccionado = null;
    this.nombreArchivo = '';
    this.isSubmitted = false;
    this.mostrarModalSubir = true;
  }

  cerrarModalSubir() {
    this.mostrarModalSubir = false;
    this.entidadRegistroDocumento = new EntidadRegistroDocumento();
    this.archivoSeleccionado = null;
    this.nombreArchivo = '';
    this.isSubmitted = false;
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      
      const allowedTypes = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel'
      ];
      
      if (!allowedTypes.includes(file.type)) {
        this.mensajes.mensajeError('Solo se permiten archivos PDF, DOC, DOCX, XLS, XLSX');
        input.value = '';
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        this.mensajes.mensajeError('El archivo no debe superar los 10MB');
        input.value = '';
        return;
      }

      this.archivoSeleccionado = file;
      this.nombreArchivo = file.name;
    }
  }

  eliminarArchivo(event: Event) {
    event.stopPropagation();
    event.preventDefault();
    
    this.archivoSeleccionado = null;
    this.nombreArchivo = '';
    
    const input = document.getElementById('fileInputEmpresa') as HTMLInputElement;
    if (input) {
      input.value = '';
    }
  }

  async subirDocumento() {
    this.isSubmitted = true;

    if (!this.entidadRegistroDocumento.NOMBRE || !this.archivoSeleccionado) {
      this.mensajes.mensajeError('Por favor complete todos los campos');
      return;
    }

    try {
      this.loading = true;
      let response = await lastValueFrom(
        this._servicioDocumento.crearDocumento(
          this.entidadRegistroDocumento.NOMBRE,
          this.entidadRegistroDocumento.CATEGORIA,
          this.archivoSeleccionado
        )
      );

      this.mensajes.mensajeCorrecto(response.message);
      this.cerrarModalSubir();
      await this.cargarDocumentos();
      this.loading = false;
      this.isSubmitted = false;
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

  async eliminarDocumento(documento: EntidadDocumento) {

    try {
      this.loading = true;
      let response = await lastValueFrom(
        this._servicioDocumento.eliminarDocumento(documento.ID_DOCUMENTO)
      );

      this.mensajes.mensajeCorrecto(response.message);
      await this.cargarDocumentos();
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

  descargar(documento: EntidadDocumento) {
    this.redirectToExternalLink(documento.PATH);
  }

  redirectToExternalLink(path: string): void {
    const url = environment.imagenUrl + path;
    window.open(url, '_blank');
  }
}