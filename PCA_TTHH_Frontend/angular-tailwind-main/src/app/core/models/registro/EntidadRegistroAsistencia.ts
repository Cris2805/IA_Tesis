export class EntidadRegistroAsistencia {
    public ID_USUARIO: string = "";
    public TIPO_MARCACION: string = "";
    public IDENTIFICADOR_DISPOSITIVO: string = "";
    public IDENTIFICADOR_DISPOSITIVO_ANTERIOR: string = "";
    public NOMBRE_DISPOSITIVO: string = "";
    public NAVEGADOR: string = "";
    public SISTEMA_OPERATIVO: string = "";
    // WebAuthn
    public CREDENTIAL_ID: string = "";
    public CLIENT_DATA_JSON: string = "";
    public AUTHENTICATOR_DATA: string = "";
    public SIGNATURE: string = "";
    // Almuerzo opcional (para empleados cuyo horario no requiere marcación de almuerzo)
    public ALMUERZO_OPCIONAL: boolean = false;
}
