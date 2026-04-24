import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterLink, NavigationEnd } from '@angular/router';
import { CommonModule, NgClass } from '@angular/common';
import { ClickOutsideDirective } from '../../../../../shared/directives/click-outside.directive';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { trigger, state, style, animate, transition } from '@angular/animations';
import { ThemeService } from 'src/app/core/services/plantilla/theme.service';
import { lastValueFrom, Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { environment } from 'src/app/core/constants/global';
import { PermisoService } from 'src/app/core/services/permiso/permiso.service';
import { EntidadBusqueda } from 'src/app/core/models/obtencion/EntidadBusqueda';
import { Mensajes } from 'src/app/core/constants/mensajes';

@Component({
  selector: 'app-profile-menu',
  templateUrl: './profile-menu.component.html',
  styleUrls: ['./profile-menu.component.scss'],
  standalone: true,
  imports: [ClickOutsideDirective, NgClass, RouterLink, AngularSvgIconModule,CommonModule],
  animations: [
    trigger('openClose', [
      state(
        'open',
        style({
          opacity: 1,
          transform: 'translateY(0)',
          visibility: 'visible',
        }),
      ),
      state(
        'closed',
        style({
          opacity: 0,
          transform: 'translateY(-20px)',
          visibility: 'hidden',
        }),
      ),
      transition('open => closed', [animate('0.2s')]),
      transition('closed => open', [animate('0.2s')]),
    ]),
  ],
})
export class ProfileMenuComponent implements OnDestroy {
  public isOpen = false;
  public isLeftMenuOpen= false;
  private routerSub!: Subscription;
  public profileMenu = [
    {
      title: 'Mi perfil',
      icon: './assets/icons/heroicons/outline/user-circle.svg',
      link: '/mi-perfil/general',
    },
    {
      title: 'Cambiar contraseña',
      icon: './assets/icons/heroicons/outline/cog-6-tooth.svg',
      link: '/mi-perfil/cambiar-contrasenia',
    },
    {
      title: 'Salir',
      icon: './assets/icons/heroicons/outline/logout.svg',
      link: '/auth',
    },
  ];

  public themeColors = [
    {
      name: 'base',
      code: '#BE2327',
    },
    {
      name: 'yellow',
      code: '#f59e0b',
    },
    {
      name: 'green',
      code: '#22c55e',
    },
    {
      name: 'blue',
      code: '#3b82f6',
    },
    {
      name: 'orange',
      code: '#ea580c',
    },
    {
      name: 'red',
      code: '#cc0022',
    },
    {
      name: 'violet',
      code: '#6d28d9',
    },
  ];

  public themeMode = ['light', 'dark'];

  public foto: any;
  public identity:any


  public notificationCount: number = 0;
  public loading:boolean=false;
  public data:any=[]
  public busqueda:EntidadBusqueda= new EntidadBusqueda;
  public activarNotificaciones: any;

  constructor(private mensajes:Mensajes, private  _servicioPermiso:PermisoService,public themeService: ThemeService, private _servicioUsuario: UsuarioService, private _router: Router) { }

  async ngOnInit() {

    await this.obtenerUsuario()
    await this.refrescarContador();

    // Refrescar contador cada vez que se navega (ej: después de aprobar/rechazar un permiso)
    this.routerSub = this._router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.refrescarContador();
    });
  }

  ngOnDestroy() {
    if (this.routerSub) {
      this.routerSub.unsubscribe();
    }
  }

  async refrescarContador() {
    if (!this.identity) return;
    if (this.identity?.USUARIO_ROL?.some((role: any) => role.ID_ROL === 1)) {
      await this.obtenerPermisosPendientesParaTTHH();
    } else if (this.identity?.USUARIO_ROL?.some((role: any) => role.ID_ROL === 3)) {
      await this.obtenerPermisosPendientesParaJefe();
    } else if (this.identity?.USUARIO_ROL?.some((role: any) => role.ID_ROL === 4)) {
      await this.obtenerPermisosPendientesParaGerente();
    }
  }

  public toggleMenu(): void {
    this.isOpen = !this.isOpen;
  }

  toggleLeftMenu() {
    this.isLeftMenuOpen = !this.isLeftMenuOpen;
  }

  limpiarNotificaciones() {
    this.data = [];
    this.notificationCount = 0;
    this.isLeftMenuOpen = false;
  }

  toggleThemeMode() {
    this.themeService.theme.update((theme) => {
      const mode = !this.themeService.isDark ? 'dark' : 'light';
      return { ...theme, mode: mode };
    });
  }

  toggleThemeColor(color: string) {
    this.themeService.theme.update((theme) => {
      return { ...theme, color: color };
    });
  }

  async obtenerUsuario() {
    try {

       let identity = JSON.parse(localStorage.getItem("IdentityCOMPANYPCA") || "")
      let response = await lastValueFrom(this._servicioUsuario.obtenerUsuario(identity.ID_USUARIO));
      this.identity=response.data
      this.foto = response.data.FOTO ? environment.imagenUrl + response.data.FOTO : null;
    } catch (e: any) {
      console.log(e)
    }
  }


  async navigateToLink() {
    this.isLeftMenuOpen = false;
    if (this.identity.USUARIO_ROL.some((role: any) => role.ID_ROL === 1)) {
      this._router.navigate(['/asistencia-tthh/solicitud-permisos-tthh']);
    } else if (this.identity.USUARIO_ROL.some((role: any) => role.ID_ROL === 3)) {
      this._router.navigate(['/asistencia-jefe/solicitud-permisos-jefe']);
    } else if (this.identity.USUARIO_ROL.some((role: any) => role.ID_ROL === 4)) {
      this._router.navigate(['/asistencia-gerente/solicitud-permisos-gerente']);
    }
  }

     async navigateToLink2(ruta:String) {

     
        this._router.navigate([ruta]);
      

  
  }

  executeLogoutFunction() {
    this._servicioUsuario.salir()
    this._router.navigate(['/auth/sign-in']);
 
  }



  async obtenerPermisosPendientesParaJefe() {
    try {

      this.loading = true;
      this.data = [];

      // Validar que tenga HISTORIAL_EMPRESA
      if (!this.identity?.HISTORIAL_EMPRESA || this.identity.HISTORIAL_EMPRESA.length === 0) {
        console.warn('Usuario no tiene historial de empresa activo');
        this.loading = false;
        return;
      }

      let response2 = await lastValueFrom(this._servicioPermiso.contarTotalPermisosPendientesParaJefe(this.identity?.HISTORIAL_EMPRESA[0].CARGO.AREA?.ID_AREA, this.busqueda));
      this.busqueda.tamanioLote=response2.data
      this.notificationCount=response2.data
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermisosPendientesParaJefe(this.identity?.HISTORIAL_EMPRESA[0].CARGO?.AREA?.ID_AREA, this.busqueda));
      this.data = response.data
      console.log("pendientes para jefe", this.data,"area",this.identity)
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


  async obtenerPermisosPendientesParaGerente() {
    try {
      this.loading = true;
      this.data = [];
      let response2 = await lastValueFrom(this._servicioPermiso.contarTotalPermisosParaGerente(this.busqueda));
      this.busqueda.tamanioLote = response2.data;
      this.notificationCount = response2.data;
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermisosParaGerente(this.busqueda));
      this.data = response.data;
      this.loading = false;
    } catch (e: any) {
      this.loading = false;
      console.log(e);
    }
  }

  async obtenerPermisosPendientesParaTTHH() {
    try {

      this.loading = true;
      this.data = [];
      let response2 = await lastValueFrom(this._servicioPermiso.contarTotalPermisosPendientesParaTTHH(this.busqueda));
      this.busqueda.tamanioLote=response2.data
      this.notificationCount=response2.data
      let response = await lastValueFrom(this._servicioPermiso.obtenerPermisosPendientesParaTTHH(this.busqueda));
      this.data = response.data
      console.log("permisos", this.data)
  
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

}
