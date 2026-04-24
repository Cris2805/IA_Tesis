export class EntidadDocumento {
  ID_DOCUMENTO: number = 0;
  NOMBRE: string = '';
  CATEGORIA: 'MANUAL' | 'EMPRESA' = 'MANUAL';
  PATH: string = '';
  FECHA_REGISTRO: Date = new Date();
}