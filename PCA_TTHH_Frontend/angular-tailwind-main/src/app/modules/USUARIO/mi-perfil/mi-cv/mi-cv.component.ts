import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { lastValueFrom } from 'rxjs';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

@Component({
  selector: 'app-mi-cv',
  standalone: true,
  imports: [CommonModule, BarraCargaComponent, ButtonComponent],
  templateUrl: './mi-cv.component.html',
})
export class MiCvComponent implements OnInit, OnDestroy {

  public loading: boolean = false;
  public descargando: boolean = false;
  public pdfUrl: SafeResourceUrl | null = null;
  public identity: any;
  private blobUrl: string | null = null;
  private htmlContent: string = '';

  constructor(
    private _servicioUsuario: UsuarioService,
    private sanitizer: DomSanitizer,
    private mensajes: Mensajes
  ) { }

  async ngOnInit() {
    this.identity = this._servicioUsuario.getIdentity();
    await this.cargarDatosUsuario();
  }

  ngOnDestroy() {
    this.revocarBlobUrl();
  }

  async cargarDatosUsuario() {
    try {
      this.loading = true;
      let response = await lastValueFrom(
        this._servicioUsuario.obtenerTodaInformacionUsuario(this.identity.ID_USUARIO)
      );
      this.identity = response.data;
      await this.generarCV();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      if (e.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError(environment.mensajeError);
      }
    }
  }

  async generarCV() {
    try {
      this.loading = true;
      const blob = await lastValueFrom(this._servicioUsuario.generarCV(this.identity));

      // Guardar HTML como texto para la generación del PDF
      this.htmlContent = await blob.text();

      // Crear blob URL para el iframe (preview)
      this.revocarBlobUrl();
      const htmlBlob = new Blob([this.htmlContent], { type: 'text/html; charset=utf-8' });
      this.blobUrl = URL.createObjectURL(htmlBlob);
      this.pdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.blobUrl);

      this.loading = false;
      this.mensajes.mensajeCorrecto('CV generado correctamente');
    } catch (e: any) {
      this.loading = false;
      console.log(e);
      if (e.error?.message) {
        this.mensajes.mensajeError(e.error.message);
      } else {
        this.mensajes.mensajeError('Error al generar el CV');
      }
    }
  }

  private revocarBlobUrl(): void {
    if (this.blobUrl) {
      URL.revokeObjectURL(this.blobUrl);
      this.blobUrl = null;
    }
  }

  regenerarCV(): void {
    if (this.loading) return;
    this.cargarDatosUsuario();
  }

  async descargarPDF(): Promise<void> {
    if (this.loading || this.descargando || !this.htmlContent) return;
    this.descargando = true;

    let iframe: HTMLIFrameElement | null = null;
    try {
      // iframe con srcdoc: mismo origen + CSS aislado (sin Tailwind/FlyonUI, sin oklch)
      iframe = document.createElement('iframe');
      Object.assign(iframe.style, {
        position: 'fixed',
        left: '-9999px',
        top: '0px',
        width: '794px',
        height: '1123px',
        border: 'none',
        opacity: '0',
        pointerEvents: 'none',
      });
      iframe.srcdoc = this.htmlContent;
      document.body.appendChild(iframe);

      await new Promise<void>((resolve, reject) => {
        iframe!.onload = () => resolve();
        setTimeout(() => reject(new Error('Timeout cargando CV')), 15000);
      });

      const iframeDoc = iframe.contentDocument!;

      // Esperar fuentes e imágenes
      if ((iframeDoc as any).fonts) {
        await (iframeDoc as any).fonts.ready;
      }
      await new Promise(r => setTimeout(r, 500));

      // Ajustar alto al contenido real
      const scrollH = iframeDoc.documentElement.scrollHeight;
      iframe.style.height = scrollH + 'px';
      await new Promise(r => setTimeout(r, 100));

      const canvas = await html2canvas(iframeDoc.body, {
        scale: 3,
        useCORS: true,
        allowTaint: false,
        backgroundColor: '#ffffff',
        logging: false,
        windowWidth: 794,
        windowHeight: scrollH,
        scrollX: 0,
        scrollY: 0,
        onclone: (clonedDoc: Document) => {
          const s = clonedDoc.createElement('style');
          s.textContent = `.main-table td, .main-table th { padding: 5px !important; }`;
          clonedDoc.head.appendChild(s);
        },
      });

      if (canvas.width === 0 || canvas.height === 0) {
        throw new Error('No se pudo renderizar el CV');
      }

      // JPEG más liviano y compatible que PNG en producción
      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = 210;
      const pageHeight = 297;
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * pageWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 1) {
        position -= pageHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // Descarga manual con blob URL (más compatible en producción que pdf.save())
      const pdfBlob = pdf.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `CV_${this.identity.APELLIDOS || ''}_${this.identity.NOMBRES || ''}.pdf`
        .replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_.-]/g, '');
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

    } catch (e: any) {
      console.error('Error generando PDF:', e);
      this.mensajes.mensajeError('Error al generar el PDF');
    } finally {
      if (iframe && document.body.contains(iframe)) {
        document.body.removeChild(iframe);
      }
      this.descargando = false;
    }
  }
}
