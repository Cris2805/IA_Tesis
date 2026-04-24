import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { lastValueFrom } from 'rxjs';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { DocumentoService } from 'src/app/core/services/documento/documento.service';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { environment } from 'src/app/core/constants/global';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';
import { EntidadDocumento } from 'src/app/core/models/obtencion/EntidadDocumento';

@Component({
  selector: 'app-documentos-empresa',
  standalone: true,
  imports: [
    CommonModule,
    AngularSvgIconModule,
    BarraCargaComponent,
    TooltipComponent
  ],
  templateUrl: './documentos-empresa.component.html',
  styles: ``
})
export class DocumentosEmpresaComponent implements OnInit {
  
  public loading: boolean = false;
  public documentosEmpresa: EntidadDocumento[] = [];

  constructor(
    private _servicioDocumento: DocumentoService,
    private mensajes: Mensajes
  ) {}

  async ngOnInit() {
    await this.cargarDocumentos();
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

  descargar(documento: EntidadDocumento) {
    this.redirectToExternalLink(documento.PATH);
  }

  redirectToExternalLink(path: string): void {
    const url = environment.imagenUrl + path;
    window.open(url, '_blank');
  }
}