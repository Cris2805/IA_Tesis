export class EntidadActualizarPermiso{
    public ID_ESTUDIO:number = 0
    public ID_PERMISO: string = ""
    public ID_USUARIO: string = ""
    public ID_TIPO_PERMISO: string = ""
    public FECHA_INICIO_PERMISO: string = ""
    public FECHA_FIN_PERMISO: string = ""
    public HORA_INICIO_PERMISO: string = ""
    public HORA_FIN_PERMISO: string = ""
    public TIEMPO_SOLICITADO_HORAS: string = ""
    public DETALLE_PERMISO: string = ""
    public EVIDENCIA: string = ""
    public APROBACION_JEFE: boolean = false
    public COMENTARIO_JEFE:any=null;
    public APROBACION_TTHH: boolean = false
    public ESTADO: number = 0
    public APROBADO_POR_JEFE:string=""
    public APROBADO_POR_ADMINISTRADOR:string=""
    public APROBADO_POR_GERENTE:string=""
    public CARGO_VACACIONES: boolean = false
    public DIAS_CARGO_VACACIONES: number = 0
    public RAZON_CARGO_VACACIONES: string = ""

}

