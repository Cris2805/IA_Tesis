
export class EntidadActualizarCapacitacion{
    public ID_CAPACITACION: number = 0
    public PAIS: string = ""
    public TIPO_EVENTO: string = ""
    public CERTIFICACION: string = ""
    public AREA: string = ""
    public EVENTO: string = ""
    public AUSPICIANTE: string = ""
    public DURACION: any= null
    public FECHA_INICIO: string = ""
    public FECHA_FIN: string = ""
    public ARCHIVO_CAPACITACION: string = ""

    // Campos adicionales de capacitación
    public ESTUDIOS_EN_CURSO: boolean = false
    public RIESGOS_LABORALES_CONSTRUCCION: boolean = false
    public RIESGOS_LABORALES_ELECTRICOS: boolean = false
    public ESTADO: string = 'REALIZADA'
}

