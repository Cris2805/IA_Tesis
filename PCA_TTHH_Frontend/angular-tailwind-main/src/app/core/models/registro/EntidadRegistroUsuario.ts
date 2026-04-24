export class EntidadRegistroUsuario {
    public USUARIO: string = ""
    public CONTRASENIA: string = ""
    public NOMBRES: string = ""
    public APELLIDOS: string = ""
    public CORREO: string = ""
    public CORREO_EMPRESARIAL: string = '';
    public IDENTIFICACION: string = ""
    public CELULAR: string = ""
    public FECHA_INGRESO: string = ""
    public FECHA_SALIDA: string = ""
    public SALARIO: string = ""
    public ID_CARGO: string = ""
    public USUARIO_ROL:EntidadRegistrarUsuarioRol[]=[]
    public OBSERVACION: string = ""

}

export class EntidadRegistrarUsuarioRol {
    public ID_SISTEMA: string = ""
    public ID_ROL: string = ""
}