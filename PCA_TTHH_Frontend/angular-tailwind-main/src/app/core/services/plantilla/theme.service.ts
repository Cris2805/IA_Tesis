import { Injectable, signal } from '@angular/core';
import { effect } from '@angular/core';
import { Theme } from '../../models/plantilla/theme.model';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  public theme = signal<Theme>({ mode: 'light', color: 'base' });
 // public theme = signal<Theme>({ mode: 'light', color: 'base' });
  constructor() {
    this.loadTheme();
    effect(() => {
      this.setTheme();
    });
  }

  private loadTheme() {
    const theme = localStorage.getItem('theme');
    if (theme) {
      const savedTheme = JSON.parse(theme);
      // Siempre forzar modo light, pero mantener el color guardado
      this.theme.set({ mode: 'light', color: savedTheme.color || 'base' });
    }
  }

  private setTheme() {
    localStorage.setItem('theme', JSON.stringify(this.theme()));
    this.setThemeClass();
  }

  public get isDark(): boolean {
    return this.theme().mode == 'dark';
  }

  private setThemeClass() {
    document.querySelector('html')!.className = this.theme().mode;
    document.querySelector('html')!.setAttribute('data-theme', this.theme().color);
  }
}
