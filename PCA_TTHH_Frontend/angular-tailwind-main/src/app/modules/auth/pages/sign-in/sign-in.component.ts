import { Component, OnInit, ViewChild } from '@angular/core';
import { FormBuilder,  FormsModule, NgForm} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule, NgClass, NgIf } from '@angular/common';
import { AngularSvgIconModule } from 'angular-svg-icon';
import { EntidadAutenticacion } from 'src/app/core/models/registro/EntidadAutenticacion';
import { ButtonComponent } from 'src/app/shared/components/button/button.component';
import { Mensajes } from 'src/app/core/constants/mensajes';
import { lastValueFrom } from 'rxjs';
import { UsuarioService } from 'src/app/core/services/usuario/usuario.service';
import { environment } from 'src/app/core/constants/global';
import { MenuService } from 'src/app/modules/layout/services/menu.service';


@Component({
  selector: 'app-sign-in',
  templateUrl: './sign-in.component.html',
  styleUrls: ['./sign-in.component.scss'],
  standalone: true,
  imports: [FormsModule,  RouterLink, AngularSvgIconModule, NgClass, CommonModule, ButtonComponent],
})
export class SignInComponent implements OnInit {

 public isSubmitted:boolean = false;
 public passwordTextType!: boolean;
 public loading:boolean=false
 public entidadAutenticacion:EntidadAutenticacion= new EntidadAutenticacion

 @ViewChild('FormAutenticacion') form!: NgForm;
  constructor(private _servicioMenu:MenuService, private _servicioUsuario:UsuarioService, private mensajes:Mensajes, private _router: Router) {}



  ngOnInit(): void {

  }


  togglePasswordTextType() {
    this.passwordTextType = !this.passwordTextType;
  }

  async autenticacion() {
    this.isSubmitted = true;
    if (this.form.valid) {
      try {
        this.loading = true;

        await this._servicioUsuario.salir();
        localStorage.clear();

        let response = await lastValueFrom(this._servicioUsuario.autenticarUsuario(this.entidadAutenticacion, ""));
        let identity = response.data;

        if (!identity || !identity.USUARIO_ROL || identity.USUARIO_ROL.length === 0) {
          throw new Error('Usuario sin roles asignados. Contacta con el administrador.');
        }

        let tokenResponse = await lastValueFrom(this._servicioUsuario.autenticarUsuario(this.entidadAutenticacion, "true"));

        localStorage.setItem("IdentityCOMPANYPCA", JSON.stringify(identity));
        localStorage.setItem("TokenCOMPANYPCA", JSON.stringify(tokenResponse));

        this.form.reset();
        this.isSubmitted = false;
        this._servicioMenu.setMenu();

        const roles = identity.USUARIO_ROL || [];
        let rutaDestino = 'mi-perfil';

        const tieneRolAdmin = roles.some((role: any) => role.ID_ROL === 1);
        const tieneRolUsuario = roles.some((role: any) => role.ID_ROL === 2);
        const tieneRolJefe = roles.some((role: any) => role.ID_ROL === 3);
        const tieneRolGerente = roles.some((role: any) => role.ID_ROL === 4);
        const tieneRolHse = roles.some((role: any) => role.ID_ROL === 12);
        const tieneRolCocina = roles.some((role: any) => role.ID_ROL === 15);

        if (tieneRolAdmin) {
          rutaDestino = 'personal';
        } else if (tieneRolGerente) {
          rutaDestino = 'personal-gerente';
        } else if (tieneRolJefe) {
          rutaDestino = 'personal-jefe';
        } else if (tieneRolHse) {
          rutaDestino = 'personal-hse';
        } else if (tieneRolUsuario) {
          rutaDestino = 'mi-perfil';
        } else if (tieneRolCocina) {
          rutaDestino = 'reportes-cocina';
        }

        this._router.navigate([rutaDestino]);
        this.loading = false;
      } catch (e: any) {
        this.loading = false;
        localStorage.clear();
        await this._servicioUsuario.salir();

        if (e?.error?.message) {
          this.mensajes.mensajeError(e.error.message);
        } else if (e?.message) {
          this.mensajes.mensajeError(e.message);
        } else {
          this.mensajes.mensajeError(environment.mensajeError);
        }
      }

    }



  }
}
