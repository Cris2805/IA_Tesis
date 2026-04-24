import { Injectable, OnDestroy, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Menu } from 'src/app/core/constants/menu';
import { MenuItem, SubMenuItem } from 'src/app/core/models/plantilla/menu.model';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';

@Injectable({
  providedIn: 'root',
})
export class MenuService implements OnDestroy {
  private _showSidebar = signal(true);
  private _showMobileMenu = signal(false);
  private _pagesMenu = signal<MenuItem[]>([]);
  private _subscription = new Subscription();

  constructor(private router: Router) {
    /** Set dynamic menu */
  this.setMenu();
  
  }


public setMenu(){
  let identity =  JSON.parse(localStorage.getItem("IdentityCOMPANYPCA") || "null")
  const userRoles: any[] = identity?.USUARIO_ROL || [];

 if(identity && userRoles.length > 0){

  this._pagesMenu.set(this.filterMenuByGroup(Menu.pages, userRoles));

  let sub = this.router.events.subscribe((event) => {
    if (event instanceof NavigationEnd) {
      /** Expand menu base on active route */
      this._pagesMenu().forEach((menu) => {
        let activeGroup = false;
        menu.items.forEach((subMenu) => {
          const active = this.isActive(subMenu.route);
          subMenu.expanded = active;
          subMenu.active = active;
          if (active) activeGroup = true;
          if (subMenu.children) {
            this.expand(subMenu.children);
          }
        });
        menu.active = activeGroup;
      });
    }
  });
  this._subscription.add(sub);

}
}

  get showSideBar() {
    return this._showSidebar();
  }
  get showMobileMenu() {
    return this._showMobileMenu();
  }
  get pagesMenu() {
    return this._pagesMenu();
  }

  set showSideBar(value: boolean) {
    this._showSidebar.set(value);
  }
  set showMobileMenu(value: boolean) {
    this._showMobileMenu.set(value);
  }

  public toggleSidebar() {
    this._showSidebar.set(!this._showSidebar());
  }

  public toggleMenu(menu: any) {
    this.showSideBar = true;
    menu.expanded = !menu.expanded;
  }

  public toggleSubMenu(submenu: SubMenuItem) {
    submenu.expanded = !submenu.expanded;
  }

  private expand(items: Array<any>) {
    items.forEach((item) => {
      item.expanded = this.isActive(item.route);
      if (item.children) this.expand(item.children);
    });
  }

  private isActive(instruction: any): boolean {
    return this.router.isActive(this.router.createUrlTree([instruction]), {
      paths: 'subset',
      queryParams: 'subset',
      fragment: 'ignored',
      matrixParams: 'ignored',
    });
  }

  ngOnDestroy(): void {
   
    this._subscription.unsubscribe();
  }

  public resetMenu() {
    this._pagesMenu.set([]);  // Limpiar el estado del menú
  }

  private filterMenuByGroup(menuItems: MenuItem[], userRoles: any[]): MenuItem[] {
    // Verifica si algún objeto en userRoles tiene ID_ROL igual a 1
    const enableAdminTTHH =  userRoles.some(role => role.ID_ROL === 1);
    const enableTTHH = userRoles.some(role => role.ID_ROL === 2);
    const enableJefe = userRoles.some(role => role.ID_ROL === 3);
    const enableGerente = userRoles.some(role => role.ID_ROL === 4);
    const enableHse = userRoles.some(role => role.ID_ROL === 12);
    const enableCocina = userRoles.some(role => role.ID_ROL === 15);

    return menuItems
    .filter(menu => {
      // Administrador TTHH puede ver TTHH y Administrador TTHH
      if (enableAdminTTHH && (menu.group === 'Administrador TTHH' ||  menu.group === 'TTHH')) {
        return true;
      }
      // Usuario TTHH puede ver solo TTHH
      if (enableTTHH && menu.group === 'TTHH') {
        return true;
      }
      // Jefe puede ver TTHH y Jefe de área
      if (enableJefe && (menu.group === 'Jefe de area' || menu.group === 'TTHH')) {
        return true;
      }
      // Gerente puede ver TTHH y Gerente
      if (enableGerente && (menu.group === 'Gerente' || menu.group === 'TTHH')) {
        return true;
      }
      // HSE puede ver TTHH y HSE TTHH
      if (enableHse && (menu.group === 'QHSE TTHH' || menu.group === 'TTHH')) {
        return true;
      }
      // Colaborador de Cocina puede ver solo Colaborador de Cocina
      if (enableCocina && menu.group === 'Colaborador de Cocina') {
        return true;
      }

      return false;
    })
    .map(menu => ({
      ...menu,
      items: menu.items // Mantiene todos los ítems del menú dentro del grupo
    }));
}

  // private filterMenuByRole(menuItems: MenuItem[], role: string): MenuItem[] {
  //   return menuItems.map((menu) => {
  //     // Filtra los submenús
  //     const filteredItems = menu.items.filter((item) => {
  //       if (role === 'admin') {
  //         // Para admin, excluye rutas específicas
  //         return item.route !== '/mi-perfil' && item.route !== '/asistencia' ;
  //       } else if (role === 'user') {
  //         // Para user, puedes definir qué rutas excluir o mostrar
  //         return item.route !== '/personal'; // Ejemplo de exclusión específica para 'user'
  //       }
  //       return true; // Muestra todas las opciones si el rol no es admin ni user
  //     });
  
  //     return {
  //       ...menu,
  //       items: filteredItems
  //     };
  //   }).filter(menu => menu.items.length > 0); // Filtrar menús que se queden sin ítems
  // }
}
