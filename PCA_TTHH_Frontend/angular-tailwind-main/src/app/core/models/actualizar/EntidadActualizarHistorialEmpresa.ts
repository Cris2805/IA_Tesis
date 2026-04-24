export class EntidadActualizarHistorialEmpresa {
    public ID_HISTORIAL_EMPRESA: Number = 0
    public ID_USUARIO: Number = 0
    public TIPO_INGRESO: string = ""
    public FECHA_INGRESO: string = ""
    public FECHA_SALIDA: any = null
    public SALARIO: string = ""
    public ID_CARGO: string = ""
    public OBSERVACION: string = ""
    public ARCHIVO_CONTRATO: string = ""
    public ESTADO: boolean = true
    public CARGO: any;
    public MOTIVO_SALIDA: string = "";
    public TIPO_SALIDA: string = "";
    public OBSERVACION_SALIDA: string = "";
    public CODIGO_CONTRATO: string = "";
    public CODIGO_HASH: string = "";
    public INGRESO_SOFIA: boolean = false;
    public ACTA_FINIQUITO: boolean = false;
    public ARCHIVO_ACTA_FINIQUITO: string = "";

    // Información contractual
    public TIPO_CONTRATO: string = ""
    public CODIGO_SECTORIAL: string = ""
    public CORROBORACION: string = ""
    public CARGO_IESS: string = ""
    public SOLICITUD_FONDOS_RESERVA: string = ""
    public VENCIMIENTO_FONDOS_RESERVA: string = ""

    // Beneficios corporativos
    public BENEFICIO_HOSPEDAJE_ALIMENTACION: boolean = false
    public BENEFICIO_TARJETA_TIA: boolean = false
    public MONTO_TARJETA_TIA: number | null = null

    // EPP - Tallas
    public TALLA_BOTAS: string = ""
    public TALLA_OVEROL: string = ""
    public TALLA_JEANS_CAMISA: string = ""
    public TALLA_JEANS_PANTALON: string = ""

    // Declaraciones PCA-P-PC010
    public DECLARACION_JURAMENTADA: boolean = false
    public RESIDENTES_AMAZONICOS: boolean = false

    // Bonos
    public BONO_EXTRA: number | null = null
    public BONO_CAMPO: number | null = null
}

