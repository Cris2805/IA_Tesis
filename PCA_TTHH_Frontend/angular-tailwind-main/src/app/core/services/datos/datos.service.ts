import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class DatosService {

  nacionalidades: string[] = [
    'AFGANISTÁN', 'ALBANIA', 'ARGELIA', 'ANDORRA', 'ANGOLA', 'ANTIGUA Y BARBUDA', 'ARGENTINA', 'ARMENIA', 'AUSTRALIA',
    'AUSTRIA', 'AZERBAIYÁN', 'BAHAMAS', 'BARÉIN', 'BANGLADESH', 'BARBADOS', 'BIELORRUSIA', 'BÉLGICA', 'BELICE',
    'BENÍN', 'BUTÁN', 'BOLIVIA', 'BOSNIA Y HERZEGOVINA', 'BOTSUANA', 'BRASIL', 'BRUNÉI', 'BULGARIA', 'BURKINA FASO',
    'BURUNDI', 'CABO VERDE', 'CAMBOYA', 'CAMERÚN', 'CANADÁ', 'CATAR', 'CHAD', 'CHILE', 'CHINA', 'CHIPRE', 'COLOMBIA',
    'COMORAS', 'CONGO', 'COREA DEL NORTE', 'COREA DEL SUR', 'COSTA DE MARFIL', 'COSTA RICA', 'CROACIA', 'CUBA',
    'DINAMARCA', 'DOMINICA', 'ECUADOR', 'EGIPTO', 'EL SALVADOR', 'EMIRATOS ÁRABES UNIDOS', 'ERITREA', 'ESLOVAQUIA',
    'ESLOVENIA', 'ESPAÑA', 'ESTADOS UNIDOS', 'ESTONIA', 'ESUATINI', 'ETIOPÍA', 'FILIPINAS', 'FINLANDIA', 'FIYI',
    'FRANCIA', 'GABÓN', 'GAMBIA', 'GEORGIA', 'GHANA', 'GRANADA', 'GRECIA', 'GUATEMALA', 'GUINEA', 'GUINEA-BISÁU',
    'GUINEA ECUATORIAL', 'GUYANA', 'HAITÍ', 'HONDURAS', 'HUNGRÍA', 'INDIA', 'INDONESIA', 'IRAK', 'IRÁN', 'IRLANDA',
    'ISLANDIA', 'ISRAEL', 'ITALIA', 'JAMAICA', 'JAPÓN', 'JORDANIA', 'KAZAJISTÁN', 'KENIA', 'KIRGUISTÁN', 'KIRIBATI',
    'KOSOVO', 'KUWAIT', 'LAOS', 'LESOTO', 'LETONIA', 'LÍBANO', 'LIBERIA', 'LIBIA', 'LIECHTENSTEIN', 'LITUANIA',
    'LUXEMBURGO', 'MACEDONIA DEL NORTE', 'MADAGASCAR', 'MALASIA', 'MALAUI', 'MALDIVAS', 'MALÍ', 'MALTA', 'MARRUECOS',
    'MAURICIO', 'MAURITANIA', 'MÉXICO', 'MICRONESIA', 'MOLDAVIA', 'MÓNACO', 'MONGOLIA', 'MONTENEGRO', 'MOZAMBIQUE',
    'NAMIBIA', 'NAURU', 'NEPAL', 'NICARAGUA', 'NÍGER', 'NIGERIA', 'NORUEGA', 'NUEVA ZELANDA', 'OMÁN', 'PAÍSES BAJOS',
    'PAKISTÁN', 'PALAOS', 'PANAMÁ', 'PAPÚA NUEVA GUINEA', 'PARAGUAY', 'PERÚ', 'POLONIA', 'PORTUGAL', 'REINO UNIDO',
    'REPÚBLICA CENTROAFRICANA', 'REPÚBLICA CHECA', 'REPÚBLICA DEMOCRÁTICA DEL CONGO', 'REPÚBLICA DOMINICANA', 'RUANDA',
    'RUMANÍA', 'RUSIA', 'SAMOA', 'SAN CRISTÓBAL Y NIEVES', 'SAN MARINO', 'SAN VICENTE Y LAS GRANADINAS', 'SANTA LUCÍA',
    'SANTO TOMÉ Y PRÍNCIPE', 'SENEGAL', 'SERBIA', 'SEYCHELLES', 'SIERRA LEONA', 'SINGAPUR', 'SIRIA', 'SOMALIA', 'SRI LANKA',
    'SUDÁFRICA', 'SUDÁN', 'SUDÁN DEL SUR', 'SUECIA', 'SUIZA', 'SURINAM', 'TAILANDIA', 'TANZANIA', 'TAYIKISTÁN',
    'TIMOR ORIENTAL', 'TOGO', 'TONGA', 'TRINIDAD Y TOBAGO', 'TÚNEZ', 'TURKMENISTÁN', 'TURQUÍA', 'TUVALU', 'UCRANIA',
    'UGANDA', 'URUGUAY', 'UZBEKISTÁN', 'VANUATU', 'VATICANO', 'VENEZUELA', 'VIETNAM', 'YEMEN', 'YIBUTI', 'ZAMBIA', 'ZIMBABUE'
  ];

  estadosCiviles: string[] = [
    'SOLTERO/A', 'CASADO/A', 'DIVORCIADO/A', 'VIUDO/A', 'UNIÓN LIBRE'
  ];

  tiposDeSangre: string[] = [
    'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'
  ];

  sexos: string[] = [
    'MASCULINO', 'FEMENINO', 'OTRO'
  ];


 tipoEventos: string[] = [
    'TALLER',
    'SEMINARIO',
    'CURSO',
    'CONFERENCIA',
    'WEBINAR',
    'MESA REDONDA',
    'CONGRESO',
    'CAPACITACIÓN PRÁCTICA',
    'DIPLOMADO',
    'CURSO ONLINE'
  ];


  certificaciones: string[] = [
    'APROBACIÓN', 'ASISTENCIA'
  ];


   areas: string[] = [
    'TECNOLOGÍA',
    'NEGOCIOS',
    'SALUD',
    'EDUCACIÓN',
    'CIENCIAS SOCIALES',
    'MARKETING',
    'DISEÑO',
    'FINANZAS',
    'DESARROLLO PERSONAL',
    'IDIOMAS',
    'INGENIERÍA',
    'RECURSOS HUMANOS',
    'CULTURA Y ARTE',
    'DERECHO',
    'CIENCIAS AMBIENTALES'
  ];

  areasEstudio: string[] = [
    'PROGRAMAS GENERALES',
    'EDUCACIÓN',
    'HUMANIDADES Y ARTES',
    'CIENCIAS SOCIALES',
    'EDUCACIÓN COMERCIAL Y DERECHO',
    'CIENCIAS',
    'INGENIERÍA, INDUSTRIA Y CONSTRUCCIÓN',
    'AGRICULTURA',
    'SALUD Y SERVICIOS SOCIALES',
    'SERVICIOS'
  ];

  niveles: string[] = [
    'PRIMARIA',
    'BACHILLER',
    'TERCER NIVEL',
    'CUARTO NIVEL',
  ];

  // Niveles que requieren registro SENESCYT
  nivelesConSenescyt: string[] = [
    'TERCER NIVEL',
    'CUARTO NIVEL'
  ];

  getGradosPorNivel(): { [key: string]: string[] } {
    return {
      'PRIMARIA': [
        'EDUCACIÓN BÁSICA'
      ],
      'BACHILLER': [
        'BACHILLERATO GENERAL UNIFICADO',
        'BACHILLERATO TÉCNICO'
      ],
      'TERCER NIVEL': [
        'TÉCNICO SUPERIOR',
        'TECNÓLOGO SUPERIOR',
        'LICENCIATURA',
        'INGENIERÍA'
      ],
      'CUARTO NIVEL': [
        'ESPECIALIZACIÓN',
        'MAESTRÍA',
        'DOCTORADO (PHD)'
      ]
    };
  }

  getGrados(): string[] {
    return [
      'EDUCACIÓN BÁSICA',
      'BACHILLERATO GENERAL UNIFICADO',
      'BACHILLERATO TÉCNICO',
      'TÉCNICO SUPERIOR',
      'TECNÓLOGO SUPERIOR',
      'LICENCIATURA',
      'INGENIERÍA',
      'ESPECIALIZACIÓN',
      'MAESTRÍA',
      'DOCTORADO (PHD)'
    ];
  }

  getNivelesConSenescyt(): string[] {
    return this.nivelesConSenescyt;
  }

  requiereSenescyt(nivel: string): boolean {
    return this.nivelesConSenescyt.includes(nivel);
  }

  tiposPermisos: string[] = [
    'PARTICULAR',
    'CALAMIDAD DOMÉSTICA',
    'ATENCIÓN MÉDICA',
    'ENFERMEDAD',
    'MAESTRÍA',
    'DOCTORADO'
  ];

  motivosSalida: string[] = [
  'RENUNCIA VOLUNTARIA',
  'ACUERDO DE LAS DOS PARTES',
  'PERIODO PROBATORIO',
  'TERMINACIÓN DEL CONTRATO',
  'CAMBIO DE CARGO'
];

  // Datos bancarios Ecuador
  bancosEcuador: string[] = [
    'BANCO PICHINCHA',
    'BANCO DEL PACÍFICO',
    'BANCO DE GUAYAQUIL',
    'PRODUBANCO',
    'BANCO BOLIVARIANO',
    'BANCO INTERNACIONAL',
    'BANCO DE MACHALA',
    'BANCO SOLIDARIO',
    'BANCO GENERAL RUMIÑAHUI',
    'BANCO PROCREDIT',
    'BANCO DEL AUSTRO',
    'BANCO CAPITAL',
    'BANCO COMERCIAL DE MANABÍ',
    'BANCO COOPNACIONAL',
    'BANCO DINERS CLUB DEL ECUADOR',
    'BANCO DEL LITORAL',
    'BANCO AMAZONAS',
    'BANCO D-MIRO',
    'BANCO DELBANK',
    'COOPERATIVA JEP',
    'BANCO DE LOJA',
    'MUTUALISTA PICHINCHA',
    'COOPERATIVA 29 DE OCTUBRE',
    'COOPERATIVA ANDALUCÍA',
    'COOPERATIVA ALIANZA DEL VALLE',
    'COOPERATIVA JUVENTUD ECUATORIANA PROGRESISTA',
    'COOPERATIVA OSCUS',
    'COOPERATIVA RIOBAMBA',
    'COOPERATIVA SAN FRANCISCO',
    'COOPERATIVA TULCÁN',
    'OTRO'
  ];

  tiposCuenta: string[] = [
    'AHORROS',
    'CORRIENTE'
  ];

  // Tipos de contrato laboral
  tiposContrato: string[] = [
    'CONTRATO PRODUCTIVO',
    'PRESTACIÓN DE SERVICIOS'
  ];

  idiomas: string[] = [
    'ESPAÑOL',
    'INGLÉS',
    'FRANCÉS',
    'ALEMÁN',
    'PORTUGUÉS',
    'ITALIANO',
    'CHINO (MANDARÍN)',
    'JAPONÉS',
    'COREANO',
    'RUSO',
    'ÁRABE',
    'QUECHUA',
    'KICHWA'
  ];

  nivelesIdioma: string[] = [
    'BÁSICO',
    'INTERMEDIO',
    'AVANZADO'
  ];

  habilidadesIdioma: string[] = [
    'COMPRENDE',
    'LEE',
    'HABLA',
    'ESCRIBE'
  ];

  tiposLiberacion: string[] = [
    'NEST',
    'TARJETA SHAYA',
    'TARJETA CSSFD',
    'STICKERS HALLIBURTON',
    'TARJETA ORION',
    'TARJETA ENAP',
    'TARJETA GRAN TIERRA',
    'TARJETA GENTE OIL',
    'TARJETA ANDES PETROL',
    'TARJETA PEC'
  ];

  getIdiomas() {
    return this.idiomas;
  }
  getTiposLiberacion() {
    return this.tiposLiberacion;
  }
  getNivelesIdioma() {
    return this.nivelesIdioma;
  }

  getHabilidadesIdioma() {
    return this.habilidadesIdioma;
  }

  getSexos() {
    return this.sexos;
  }

  getTiposDeSangre() {
    return this.tiposDeSangre;
  }


  getEstadosCiviles() {
    return this.estadosCiviles;
  }


  getNacionalidades() {
    return this.nacionalidades;
  }


  getTipoEventos() {
    return this.tipoEventos;
  }

  getCertificaciones() {
    return this.certificaciones;
  }

  getAreas() {
    return this.areas;
  }

  getAreasEstudio() {
    return this.areasEstudio;
  }

  getNiveles() {
    return this.niveles;
  }



  getMotivosSalida() {
  return this.motivosSalida;
}

  // Getters datos bancarios y laborales
  getBancosEcuador() {
    return this.bancosEcuador;
  }

  getTiposCuenta() {
    return this.tiposCuenta;
  }

  getTiposContrato() {
    return this.tiposContrato;
  }

  // Tallas de EPP (todas numéricas)
  tallasBotas: string[] = [
    '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46'
  ];

  tallasOverol: string[] = [
    '34', '36', '38', '40', '42', '44', '46', '48', '50'
  ];

  tallasCamisa: string[] = [
    '34', '36', '38', '40', '42', '44', '46', '48', '50'
  ];

  tallasPantalon: string[] = [
    '28', '30', '32', '34', '36', '38', '40', '42', '44'
  ];

  getTallasBotas() {
    return this.tallasBotas;
  }

  getTallasOverol() {
    return this.tallasOverol;
  }

  getTallasCamisa() {
    return this.tallasCamisa;
  }

  getTallasPantalon() {
    return this.tallasPantalon;
  }
}
