export class EntidadActualizarInformacionHSE {
    public MANEJO_DEFENSIVO: boolean = false
    public CERTIFICADO_MANEJO_EMPRESA: boolean = false 
    public MANEJO_DEFENSIVO_EVIDENCIA?:string;          
    public CERTIFICADO_MANEJO_EVIDENCIA?:string;
}


export class EntidadLicencia {
    public ID_LICENCIA: number = 0;
    public ID_USUARIO: number = 0;
    public TIPO_LICENCIA: string = ""
    public FECHA_CADUCIDAD: string = ""
    public PUNTOS: number = 30;
    public ESTADO: boolean = false
    public EVIDENCIA?: string;
}

export class EntidadLiberacion {
    public ID_LIBERACION: number = 0;
    public ID_USUARIO: number = 0;
    public TIPO_LIBERACION: string = "";
    public FECHA_EXPIRACION?: string;
    public ESTADO: boolean = true;
    public EVIDENCIA?: string;
    // Campos NEST
    public FECHA_NEST?: string;
    public QUEST?: string;
    public INSTRUCTORES: string[] = [];
    // Campo TARJETA PEC
    public FECHA_VIGENCIA?: string;
}

export class EntidadVacunaUsuario {
    public ID_VACUNA_USUARIO: number = 0;
    public ID_USUARIO: number = 0;
    public ID_TIPO_VACUNA: number = 0;
    public NUMERO_DOSIS: number = 0;
    public FECHA_APLICACION: string = "";
    public FECHA_PROXIMA_DOSIS?: string;
    public ESTADO: number = 1;
}

export class EntidadCertificacionHabilitante {
    public ID_USUARIO_CERTIFICACION: number = 0;
    public ID_USUARIO: number = 0;
    public ID_TIPO_CERTIFICACION: number = 0;
    public FECHA_VENCIMIENTO: string = "";
    public ESTADO: boolean = true;
    public EVIDENCIA?: string;
}