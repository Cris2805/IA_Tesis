export class EntidadRegistroHorario {
  public NOMBRE_HORARIO: string = '';
  public FECHA_INICIO: string = '';
  public FECHA_FIN: string | null = null;
  public REQUIERE_MARCACION_ALMUERZO: number = 0;
  public OBSERVACION: string | null = null;
  public TRAMOS: EntidadTramoHorario[] = [];
}

export class EntidadTramoHorario {
  public ID_TRAMO?: number;
  public HORA_INICIO: string = '';
  public HORA_FIN: string = '';
  public ORDEN: number = 1;
}

export class EntidadAsignacionHorario {
  public ID_HORARIO: number = 0;
  public IDS_USUARIOS: number[] = [];
}
