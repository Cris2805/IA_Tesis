import { EntidadLicencia } from "./EntidadActualizarInformacionHSE"
import { EntidadLiberacion } from "./EntidadActualizarInformacionHSE"
import { EntidadVacunaUsuario } from "./EntidadActualizarInformacionHSE"
import { EntidadCertificacionHabilitante } from "./EntidadActualizarInformacionHSE"
export class EntidadActualizarUsuario {
  public FOTO:string=""
  public USUARIO: string = ""
  public CONTRASENIA: string = ""
  public NOMBRES: string = ""
  public APELLIDOS: string = ""
  public CORREO: string = ""
  public CORREO_EMPRESARIAL: string = '';
  public IDENTIFICACION: string = ""
  public FECHA_INGRESO: string = ""
  public FECHA_SALIDA: string = ""
  public SALARIO: string = ""
  public OBSERVACION: string = ""
  public ID_CARGO: string = ""
  public ID_ROL: string = ""
  public CARGO: any = Object
  public ROL: any = Object
  public USUARIO_ROL:any[]=[]
  public HISTORIAL_EMPRESA:any
  public LICENCIA:EntidadLicencia[]=[]
  public LIBERACIONES_HSE:EntidadLiberacion[]=[]
  public VACUNAS?: EntidadVacunaUsuario[];
  public CERTIFICACIONES_HABILITANTES?: EntidadCertificacionHabilitante[];

  // Matrices
  public ENCUENTRA_EMPLEO: string = ""
}

export class EntidadActualizarUsuarioRol {
    public ID_USUARIO_ROL:  number =0;
    public ID_SISTEMA: string = ""
    public ID_ROL: string = ""
}

