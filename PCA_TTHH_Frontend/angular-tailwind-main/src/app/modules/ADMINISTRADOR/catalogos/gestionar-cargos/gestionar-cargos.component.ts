import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { lastValueFrom } from 'rxjs';
import { environment } from 'src/app/core/constants/global';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { CargoService } from 'src/app/core/services/cargo/cargo.service';
import { BarraCargaComponent } from 'src/app/shared/components/barra-carga/barra-carga.component';
import { TooltipComponent } from 'src/app/shared/components/tooltip/tooltip.component';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';

@Component({
  selector: 'app-gestionar-cargos',
  standalone: true,
  imports: [FormsModule, AngularSvgIconModule, CommonModule, BarraCargaComponent, TooltipComponent, ButtonComponent],
  templateUrl: './gestionar-cargos.component.html',
})
export class GestionarCargosComponent implements OnInit {
  public tabActiva: 'cargos' | 'areas' = 'cargos';
  public loading: boolean = false;

  // ── Cargos ──────────────────────────────────────────────────────
  public cargos: any[] = [];
  public areas: any[] = [];
  public areaSeleccionada: number = 0;
  public paginaActual: number = 1;
  public porPagina: number = 10;

  public mostrarModalCrear: boolean = false;
  public mostrarModalEditar: boolean = false;

  public nuevoCargo = { DESCRIPCION: '', ID_AREA: 0 };
  public cargoEditando: any = { ID_CARGO: 0, DESCRIPCION: '', ID_AREA: 0, ESTADO: 1 };

  // ── Áreas ────────────────────────────────────────────────────────
  public paginaActualArea: number = 1;
  public mostrarModalCrearArea: boolean = false;
  public mostrarModalEditarArea: boolean = false;
  public nuevaArea = { DESCRIPCION: '' };
  public areaEditando: any = { ID_AREA: 0, DESCRIPCION: '', ESTADO: 1 };

  constructor(
    private mensajes: Mensajes,
    private _servicioCargo: CargoService
  ) { }

  async ngOnInit() {
    await Promise.all([this.obtenerAreas(), this.obtenerCargos()]);
  }

  // ══════════════════════════════════════════════════════
  // ÁREAS — datos compartidos con selector de cargos
  // ══════════════════════════════════════════════════════

  async obtenerAreas() {
    try {
      const response = await lastValueFrom(this._servicioCargo.listarAreas());
      this.areas = response.data || [];
    } catch (e: any) {
      console.error(e);
    }
  }

  get areasFiltradas(): any[] {
    const inicio = (this.paginaActualArea - 1) * this.porPagina;
    return this.areas.slice(inicio, inicio + this.porPagina);
  }

  get totalPaginasArea(): number {
    return Math.ceil(this.areas.length / this.porPagina);
  }

  get paginasArea(): number[] {
    return Array.from({ length: this.totalPaginasArea }, (_, i) => i + 1);
  }

  cambiarPaginaArea(pagina: number) {
    if (pagina < 1 || pagina > this.totalPaginasArea) return;
    this.paginaActualArea = pagina;
  }

  abrirModalCrearArea() {
    this.nuevaArea = { DESCRIPCION: '' };
    this.mostrarModalCrearArea = true;
  }

  cerrarModalCrearArea() {
    this.mostrarModalCrearArea = false;
    this.nuevaArea = { DESCRIPCION: '' };
  }

  async crearArea() {
    if (!this.nuevaArea.DESCRIPCION || this.nuevaArea.DESCRIPCION.trim() === '') {
      this.mensajes.mensajeError('La descripción del área es obligatoria');
      return;
    }
    try {
      this.loading = true;
      await lastValueFrom(this._servicioCargo.registrarArea(this.nuevaArea));
      this.mensajes.mensajeCorrecto('Área registrada exitosamente');
      this.cerrarModalCrearArea();
      await this.obtenerAreas();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.mensajes.mensajeError(e?.error?.message || 'No se pudo registrar el área');
    }
  }

  abrirModalEditarArea(area: any) {
    this.areaEditando = { ...area };
    this.mostrarModalEditarArea = true;
  }

  cerrarModalEditarArea() {
    this.mostrarModalEditarArea = false;
    this.areaEditando = { ID_AREA: 0, DESCRIPCION: '', ESTADO: 1 };
  }

  async actualizarArea() {
    if (!this.areaEditando.DESCRIPCION || this.areaEditando.DESCRIPCION.trim() === '') {
      this.mensajes.mensajeError('La descripción del área es obligatoria');
      return;
    }
    try {
      this.loading = true;
      await lastValueFrom(this._servicioCargo.actualizarArea(this.areaEditando.ID_AREA, this.areaEditando));
      this.mensajes.mensajeCorrecto('Área actualizada exitosamente');
      this.cerrarModalEditarArea();
      await this.obtenerAreas();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.mensajes.mensajeError(e?.error?.message || 'No se pudo actualizar el área');
    }
  }

  async toggleEstadoArea(area: any) {
    const accion = area.ESTADO === 1 ? 'desactivar' : 'activar';
    const confirmar = await this.mensajes.mensajeConfirmacion(
      `${accion.charAt(0).toUpperCase() + accion.slice(1)} Área`,
      `¿Está seguro de ${accion} el área "${area.DESCRIPCION}"?`
    );
    if (!confirmar) return;
    try {
      this.loading = true;
      await lastValueFrom(this._servicioCargo.cambiarEstadoArea(area.ID_AREA));
      await this.obtenerAreas();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.mensajes.mensajeError(e?.error?.message || 'No se pudo cambiar el estado del área');
    }
  }

  // ══════════════════════════════════════════════════════
  // CARGOS
  // ══════════════════════════════════════════════════════

  async obtenerCargos() {
    try {
      this.loading = true;
      const response = await lastValueFrom(this._servicioCargo.listarCargos());
      this.cargos = response.data || [];
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.mensajes.mensajeError(e?.error?.message || environment.mensajeError);
    }
  }

  get cargosFiltrados(): any[] {
    const filtrados = this.areaSeleccionada === 0
      ? this.cargos
      : this.cargos.filter(c => c.ID_AREA == this.areaSeleccionada);
    const inicio = (this.paginaActual - 1) * this.porPagina;
    return filtrados.slice(inicio, inicio + this.porPagina);
  }

  get totalFiltrados(): number {
    if (this.areaSeleccionada === 0) return this.cargos.length;
    return this.cargos.filter(c => c.ID_AREA == this.areaSeleccionada).length;
  }

  get totalPaginas(): number {
    return Math.ceil(this.totalFiltrados / this.porPagina);
  }

  get paginas(): number[] {
    return Array.from({ length: this.totalPaginas }, (_, i) => i + 1);
  }

  cambiarPagina(pagina: number) {
    if (pagina < 1 || pagina > this.totalPaginas) return;
    this.paginaActual = pagina;
  }

  getNombreArea(idArea: number): string {
    const area = this.areas.find(a => a.ID_AREA == idArea);
    return area ? area.DESCRIPCION : '-';
  }

  seleccionarArea(idArea: number) {
    this.areaSeleccionada = idArea;
    this.paginaActual = 1;
  }

  abrirModalCrear() {
    this.nuevoCargo = { DESCRIPCION: '', ID_AREA: this.areaSeleccionada || 0 };
    this.mostrarModalCrear = true;
  }

  cerrarModalCrear() {
    this.mostrarModalCrear = false;
    this.nuevoCargo = { DESCRIPCION: '', ID_AREA: 0 };
  }

  async crearCargo() {
    if (!this.nuevoCargo.DESCRIPCION || this.nuevoCargo.DESCRIPCION.trim() === '') {
      this.mensajes.mensajeError('La descripción del cargo es obligatoria');
      return;
    }
    if (!this.nuevoCargo.ID_AREA) {
      this.mensajes.mensajeError('Debe seleccionar un área');
      return;
    }
    try {
      this.loading = true;
      await lastValueFrom(this._servicioCargo.registrarCargo(this.nuevoCargo));
      this.mensajes.mensajeCorrecto('Cargo registrado exitosamente');
      this.cerrarModalCrear();
      await this.obtenerCargos();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.mensajes.mensajeError(e?.error?.message || 'No se pudo registrar el cargo');
    }
  }

  abrirModalEditar(cargo: any) {
    this.cargoEditando = { ...cargo };
    this.mostrarModalEditar = true;
  }

  cerrarModalEditar() {
    this.mostrarModalEditar = false;
    this.cargoEditando = { ID_CARGO: 0, DESCRIPCION: '', ID_AREA: 0, ESTADO: 1 };
  }

  async actualizarCargo() {
    if (!this.cargoEditando.DESCRIPCION || this.cargoEditando.DESCRIPCION.trim() === '') {
      this.mensajes.mensajeError('La descripción del cargo es obligatoria');
      return;
    }
    if (!this.cargoEditando.ID_AREA) {
      this.mensajes.mensajeError('Debe seleccionar un área');
      return;
    }
    try {
      this.loading = true;
      await lastValueFrom(this._servicioCargo.actualizarCargo(this.cargoEditando.ID_CARGO, this.cargoEditando));
      this.mensajes.mensajeCorrecto('Cargo actualizado exitosamente');
      this.cerrarModalEditar();
      await this.obtenerCargos();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.mensajes.mensajeError(e?.error?.message || 'No se pudo actualizar el cargo');
    }
  }

  async toggleEstado(cargo: any) {
    const accion = cargo.ESTADO === 1 ? 'desactivar' : 'activar';
    const confirmar = await this.mensajes.mensajeConfirmacion(
      `${accion.charAt(0).toUpperCase() + accion.slice(1)} Cargo`,
      `¿Está seguro de ${accion} el cargo "${cargo.DESCRIPCION}"?`
    );
    if (!confirmar) return;
    try {
      this.loading = true;
      await lastValueFrom(this._servicioCargo.cambiarEstadoCargo(cargo.ID_CARGO));
      await this.obtenerCargos();
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      this.mensajes.mensajeError(e?.error?.message || 'No se pudo cambiar el estado del cargo');
    }
  }
}
