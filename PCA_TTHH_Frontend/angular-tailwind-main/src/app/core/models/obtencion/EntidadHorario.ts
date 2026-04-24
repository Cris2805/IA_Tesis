export class EntidadHorario {
  public ID_HORARIO: number = 0;
  public NOMBRE_HORARIO: string = '';
  public FECHA_INICIO: string = '';
  public FECHA_FIN: string | null = null;
  public REQUIERE_MARCACION_ALMUERZO: number = 0;
  public OBSERVACION: string | null = null;
  public ESTADO: number = 1;
  public FECHA_REGISTRO: Date = new Date();
  public TRAMOS: any[] = [];
}
