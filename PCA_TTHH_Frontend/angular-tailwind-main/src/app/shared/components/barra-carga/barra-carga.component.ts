import { Component } from '@angular/core';

@Component({
  selector: 'app-barra-carga',
  standalone: true,
  imports: [],
  templateUrl: './barra-carga.component.html',
})
export class BarraCargaComponent {

  private intervalId: any; // Propiedad para almacenar el identificador del intervalo

  simulateProgressBar() {
    let progress = 0;
   
      this.intervalId = setInterval(() => {
        if (progress < 90) {
          progress += 10; // Ajusta la velocidad del progreso aquí
          this.updateProgressBar(progress);
        } else {
          clearInterval(this.intervalId); // Detén la simulación cuando llegue al 90%
        }
      }, 300); // Intervalo de tiempo en milisegundos
   
  }

  updateProgressBar(progress: number) {
    const progressBar = document.getElementById('progress-bar');
    if (progressBar) {
      progressBar.style.width = `${progress}%`;
      progressBar.textContent = `${progress}%`;
    }
  }


  stopProgressBar() {
    if (this.intervalId) {
      clearInterval(this.intervalId); // Detén el intervalo
      this.updateProgressBar(100);    // Actualiza la barra de progreso al 100%
    } else {
      this.updateProgressBar(100);    // Asegura que la barra de progreso se actualice al 100% si no hay intervalo activo
    }
  }

}
