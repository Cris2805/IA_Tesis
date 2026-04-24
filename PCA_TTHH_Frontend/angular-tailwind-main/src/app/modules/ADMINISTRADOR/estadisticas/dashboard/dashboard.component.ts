import { CommonModule } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-estadisticas-tthh-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
})
export class EstadisticasDashboardComponent implements OnDestroy {
  public iframeSrc: SafeResourceUrl;
  public isLoading = true;
  public loadingTimeout = false;
  private loadingTimer: any;

  private readonly tthhUrl = 'https://lookerstudio.google.com/embed/reporting/dbe43f2c-79c8-4d9b-9931-9eff880629a5/page/MI7hF?rm=minimal';

  constructor(private sanitizer: DomSanitizer) {
    this.iframeSrc = this.sanitizer.bypassSecurityTrustResourceUrl(this.tthhUrl);
    this.loadingTimer = setTimeout(() => {
      if (this.isLoading) {
        this.loadingTimeout = true;
      }
    }, 15000);
  }

  onIframeLoad() {
    this.isLoading = false;
    this.loadingTimeout = false;
    if (this.loadingTimer) {
      clearTimeout(this.loadingTimer);
    }
  }

  retryLoad() {
    this.isLoading = true;
    this.loadingTimeout = false;
    this.iframeSrc = this.sanitizer.bypassSecurityTrustResourceUrl(this.tthhUrl + '&t=' + Date.now());
    this.loadingTimer = setTimeout(() => {
      if (this.isLoading) {
        this.loadingTimeout = true;
      }
    }, 15000);
  }

  ngOnDestroy() {
    if (this.loadingTimer) {
      clearTimeout(this.loadingTimer);
    }
  }
}
