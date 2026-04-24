import { CommonModule } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

interface TabMetadata {
  key: string;
  label: string;
  title: string;
  description: string;
  icon: string;
  url: string;
}

@Component({
  selector: 'app-estadisticas-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './estadisticas.component.html',
})
export class EstadisticasDashboardComponent implements OnDestroy {
  public activeTab: string = 'tthh';
  public iframeSrc: SafeResourceUrl | null = null;
  public isLoading: boolean = false;
  public loadingTimeout: boolean = false;
  private loadingTimer: any;

  // Metadata para cada tab con información descriptiva
  public tabsMetadata: TabMetadata[] = [
    {
      key: 'tthh',
      label: 'TTHH',
      title: 'Talento Humano',
      description: 'Visualiza métricas clave del personal: asistencia, permisos, vacaciones, capacitaciones y evaluaciones de desempeño. Permite identificar tendencias y tomar decisiones sobre recursos humanos.',
      icon: 'tabler--users-group',
      url: 'https://lookerstudio.google.com/embed/reporting/dbe43f2c-79c8-4d9b-9931-9eff880629a5/page/MI7hF?rm=minimal'
    },
    {
      key: 'mantenimiento',
      label: 'Mantenimiento',
      title: 'Gestión de Mantenimiento',
      description: 'Monitorea el estado de equipos, programación de mantenimientos preventivos y correctivos, costos asociados y tiempo de inactividad. Optimiza la vida útil de los activos.',
      icon: 'tabler--tools',
      url: 'https://lookerstudio.google.com/embed/reporting/8c6113e0-a9be-405d-8988-3751a689919e/page/CRNiF'
    },
    {
      key: 'viajes',
      label: 'Gerenciamiento de Viajes',
      title: 'Control de Viajes y Rutas',
      description: 'Analiza rutas, tiempos de viaje, consumo de combustible, eficiencia de conductores y cumplimiento de horarios. Mejora la logística y reduce costos operativos.',
      icon: 'tabler--truck',
      url: 'https://lookerstudio.google.com/embed/reporting/ffad9643-6679-4838-916f-fff931e577e5/page/CRNiF?rm=minimal'
    },
    {
      key: 'stops',
      label: 'Tarjetas Stops',
      title: 'Registro de reportes Stops',
      description: 'Registra y analiza todas las paradas realizadas durante los viajes: ubicación, duración, motivo y frecuencia. Identifica patrones y optimiza tiempos de entrega.',
      icon: 'tabler--map-pin',
      url: 'https://lookerstudio.google.com/embed/reporting/1407bf4b-4115-4fdd-bd42-c84305a80962/page/CRNiF?rm=minimal'
    }
  ];

  constructor(private sanitizer: DomSanitizer) {
    this.updateIframe();
  }

  setActiveTab(tab: string) {
    this.activeTab = tab;
    this.updateIframe();
  }

  updateIframe() {
    const tabData = this.tabsMetadata.find(t => t.key === this.activeTab);

    // Limpiar timer anterior si existe
    if (this.loadingTimer) {
      clearTimeout(this.loadingTimer);
    }

    if (tabData && tabData.url) {
      this.isLoading = true;
      this.loadingTimeout = false;
      this.iframeSrc = this.sanitizer.bypassSecurityTrustResourceUrl(tabData.url);

      // Si después de 15 segundos sigue cargando, mostrar mensaje de timeout
      this.loadingTimer = setTimeout(() => {
        if (this.isLoading) {
          this.loadingTimeout = true;
        }
      }, 15000);
    } else {
      this.iframeSrc = null;
      this.isLoading = false;
      this.loadingTimeout = false;
    }
  }

  onIframeLoad() {
    this.isLoading = false;
    this.loadingTimeout = false;
    if (this.loadingTimer) {
      clearTimeout(this.loadingTimer);
    }
  }

  retryLoad() {
    this.updateIframe();
  }

  getCurrentTabMetadata(): TabMetadata | undefined {
    return this.tabsMetadata.find(t => t.key === this.activeTab);
  }

  ngOnDestroy() {
    if (this.loadingTimer) {
      clearTimeout(this.loadingTimer);
    }
  }
}
