export class EntidadObtenerMiUsuario {
    public FOTO: string = ""
    public USUARIO: string = ""
    public NOMBRES: string = ""
    public APELLIDOS: string = ""
    public CORREO: string = ""
    public CORREO_EMPRESARIAL: string = ""
    public IDENTIFICACION: string = ""
    public HISTORIAL_EMPRESA:any=null
    public USUARIO_ROL: any=null

    // SBU y Observación
    public SBU: number | null = null
    public OBSERVACION: string = ""

    // Información General (Contractual)
    public TIPO_CONTRATO: string = ""
    public CODIGO_SECTORIAL: string = ""
    public CORROBORACION: string = ""
    public CARGO_IESS: string = ""
    public SOLICITUD_FONDOS_RESERVA: string = ""
    public VENCIMIENTO_FONDOS_RESERVA: string = ""

    // Beneficios Corporativos
    public BENEFICIO_HOSPEDAJE_ALIMENTACION: boolean = false
    public BENEFICIO_TARJETA_TIA: boolean = false
    public MONTO_TARJETA_TIA: number | null = null

    // Equipos de Protección Personal (EPP) - Tallas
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
  