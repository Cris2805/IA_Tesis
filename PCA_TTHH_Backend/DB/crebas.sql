/*==============================================================*/
/* DBMS name:      MySQL 5.0                                    */
/* Created on:     21/10/2025 21:55:52                          */
/*==============================================================*/


drop table if exists AREA;

drop table if exists CANTON;

drop table if exists CAPACITACION;

drop table if exists CARGA_FAMILIAR;

drop table if exists CARGO;

drop table if exists ESTUDIO;

drop table if exists EXPERIENCIA_LABORAL;

drop table if exists HISTORIAL_EMPRESA;

drop table if exists LICENCIA;

drop table if exists LLAMADO_ATENCION;

drop table if exists PERMISO;

drop table if exists PROVINCIA;

drop table if exists ROL;

drop table if exists SISTEMA;

drop table if exists TIPO_PERMISO;

drop table if exists USUARIO;

drop table if exists USUARIO_ROL;

/*==============================================================*/
/* Table: AREA                                                  */
/*==============================================================*/
create table AREA
(
   ID_AREA              int not null auto_increment,
   CODIGO               int not null,
   DESCRIPCION          text not null,
   ESTADO               bool not null,
   primary key (ID_AREA)
);

/*==============================================================*/
/* Table: CANTON                                                */
/*==============================================================*/
create table CANTON
(
   ID_CANTON            int not null auto_increment,
   ID_PROVINCIA         int,
   NOMBRE               text not null,
   primary key (ID_CANTON)
);

/*==============================================================*/
/* Table: CAPACITACION                                          */
/*==============================================================*/
create table CAPACITACION
(
   ID_CAPACITACION      int not null auto_increment,
   ID_USUARIO           int,
   PAIS                 text not null,
   TIPO_EVENTO          text not null,
   CERTIFICACION        text not null,
   AREA                 text not null,
   EVENTO               text not null,
   AUSPICIANTE          text not null,
   DURACION             text not null,
   FECHA_INICIO         date not null,
   FECHA_FIN            date not null,
   FECHA_REGISTRO       datetime not null,
   ARCHIVO_CAPACITACION text,
   primary key (ID_CAPACITACION)
);

/*==============================================================*/
/* Table: CARGA_FAMILIAR                                        */
/*==============================================================*/
create table CARGA_FAMILIAR
(
   ID_CARGA_FAMILIAR    int not null auto_increment,
   ID_USUARIO           int,
   NOMBRE               text not null,
   IDENTIFICACION_CARGA_FAMILIAR varchar(20) not null,
   TIPO_PARENTESCO      varchar(50) not null,
   FECHA_REGISTRO       datetime not null,
   ARCHIVO_CI_CARGA_FAMILIAR text not null,
   FECHA_CARGA          date not null,
   primary key (ID_CARGA_FAMILIAR)
);

/*==============================================================*/
/* Table: CARGO                                                 */
/*==============================================================*/
create table CARGO
(
   ID_CARGO             int not null auto_increment,
   ID_AREA              int,
   CODIGO               int not null,
   DESCRIPCION          text not null,
   ESTADO               bool not null,
   primary key (ID_CARGO)
);

/*==============================================================*/
/* Table: ESTUDIO                                               */
/*==============================================================*/
create table ESTUDIO
(
   ID_ESTUDIO           int not null auto_increment,
   ID_USUARIO           int,
   TITULO               text not null,
   INSTITUCION          text not null,
   FECHA_INICIO         date not null,
   FECHA_FIN            date not null,
   FECHA_GRADUACION     date not null,
   AREA_ESTUDIO         text not null,
   NIVEL                text not null,
   GRADO                text not null,
   ANIOS_ESTUDIO        int not null,
   FECHA_REGISTRO       datetime not null,
   primary key (ID_ESTUDIO)
);

/*==============================================================*/
/* Table: EXPERIENCIA_LABORAL                                   */
/*==============================================================*/
create table EXPERIENCIA_LABORAL
(
   ID_EXPERIENCIA_LABORAL int not null auto_increment,
   ID_USUARIO           int,
   CARGO                varchar(200) not null,
   FUNCIONES            text not null,
   FECHA_INICIO         date not null,
   FECHA_FIN            date not null,
   ARCHIVO_DOCUMENTO    text,
   FECHA_REGISTRO       datetime not null,
   primary key (ID_EXPERIENCIA_LABORAL)
);

/*==============================================================*/
/* Table: HISTORIAL_EMPRESA                                     */
/*==============================================================*/
create table HISTORIAL_EMPRESA
(
   ID_HISTORIAL_EMPRESA int not null auto_increment,
   ID_USUARIO           int,
   ID_CARGO             int,
   TIPO_INGRESO         varchar(50) not null,
   FECHA_INGRESO        date not null,
   FECHA_SALIDA         date,
   SALARIO              float not null,
   OBSERVACION          text,
   ARCHIVO_CONTRATO     text,
   ESTADO               bool not null,
   FECHA_REGISTRO       datetime not null,
   MOTIVO_SALIDA        varchar(100),
   OBSERVACION_SALIDA   text,
   primary key (ID_HISTORIAL_EMPRESA)
);

/*==============================================================*/
/* Table: LICENCIA                                              */
/*==============================================================*/
create table LICENCIA
(
   ID_LICENCIA          int not null auto_increment,
   ID_USUARIO           int,
   TIPO_LICENCIA        varchar(5) not null,
   FECHA_CADUCIDAD      date not null,
   ESTADO               bool not null,
   primary key (ID_LICENCIA)
);

/*==============================================================*/
/* Table: LLAMADO_ATENCION                                      */
/*==============================================================*/
create table LLAMADO_ATENCION
(
   ID_LLAMADO_ATENCION  int not null auto_increment,
   ID_USUARIO           int,
   ASUNTO               text not null,
   CONTENIDO            text not null,
   FECHA                date not null,
   EMITIDO_POR          text not null,
   RECIBIDO             bool not null,
   FECHA_REGISTRO       datetime not null,
   primary key (ID_LLAMADO_ATENCION)
);

/*==============================================================*/
/* Table: PERMISO                                               */
/*==============================================================*/
create table PERMISO
(
   ID_PERMISO           int not null auto_increment,
   ID_USUARIO           int,
   ID_TIPO_PERMISO      int,
   FECHA_INICIO         date not null,
   FECHA_FIN            date not null,
   HORA_INICIO_PERMISO  time not null,
   HORA_FIN_PERMISO     time not null,
   TIEMPO_SOLICITADO_HORAS int not null,
   DETALLE_PERMISO      text not null,
   EVIDENCIA            text,
   APROBACION_JEFE      bool not null,
   COMENTARIO_JEFE      text,
   APROBACION_TTHH      bool not null,
   FECHA_REGISTRO       datetime not null,
   ESTADO               bool not null,
   APROBACION_GERENTE   bool,
   APROBADO_POR_JEFE    text,
   APROBADO_POR_ADMINISTRADOR text,
   APROBADO_POR_GERENTE text,
   primary key (ID_PERMISO)
);

/*==============================================================*/
/* Table: PROVINCIA                                             */
/*==============================================================*/
create table PROVINCIA
(
   ID_PROVINCIA         int not null auto_increment,
   NOMBRE               text not null,
   primary key (ID_PROVINCIA)
);

/*==============================================================*/
/* Table: ROL                                                   */
/*==============================================================*/
create table ROL
(
   ID_ROL               int not null,
   ID_SISTEMA           int,
   CODIGO               int not null,
   DESCRIPCION          text not null,
   ESTADO               bool not null,
   primary key (ID_ROL)
);

/*==============================================================*/
/* Table: SISTEMA                                               */
/*==============================================================*/
create table SISTEMA
(
   ID_SISTEMA           int not null auto_increment,
   CODIGO               int not null,
   DESCRIPCION          text not null,
   ESTADO               bool not null,
   primary key (ID_SISTEMA)
);

/*==============================================================*/
/* Table: TIPO_PERMISO                                          */
/*==============================================================*/
create table TIPO_PERMISO
(
   ID_TIPO_PERMISO      int not null auto_increment,
   DETALLE_TIPO_PERMISO text not null,
   ESTADO               bool not null,
   primary key (ID_TIPO_PERMISO)
);

/*==============================================================*/
/* Table: USUARIO                                               */
/*==============================================================*/
create table USUARIO
(
   ID_USUARIO           int not null auto_increment,
   ID_CANTON            int,
   USUARIO              varchar(200) not null,
   CONTRASENIA          varchar(100) not null,
   FOTO                 text not null,
   NOMBRES              text not null,
   APELLIDOS            text not null,
   IDENTIFICACION       varchar(20) not null,
   CORREO               varchar(200) not null,
   OBSERVACION          text,
   NACIONALIDAD         varchar(200),
   FECHA_NACIMIENTO     date,
   ACERCA_DE_TI         text,
   ESTADO_CIVIL         varchar(200),
   TIPO_SANGRE          varchar(5),
   SEXO                 varchar(100),
   IDENTIFICACION_ETNICA varchar(200),
   DIRECCION            text,
   CODIGO_POSTAL        varchar(20),
   TELEFONO_DOMICILIO   varchar(20),
   CELULAR              varchar(20),
   CONTACTO             text,
   TELEFONO_CONTACTO    varchar(20),
   CELULAR_CONTACTO     varchar(20),
   ARCHIVO_CI           text,
   FECHA_REGISTRO       datetime not null,
   ESTADO               bool not null,
   MANEJO_DEFENSIVO     bool,
   CERTIFICADO_MANEJO_EMPRESA bool,
   CORREO_EMPRESARIAL   varchar(200),
   primary key (ID_USUARIO)
);

/*==============================================================*/
/* Table: USUARIO_ROL                                           */
/*==============================================================*/
create table USUARIO_ROL
(
   ID_USUARIO_ROL       int not null auto_increment,
   ID_ROL               int,
   ID_USUARIO           int,
   DESDE                date not null,
   HASTA                date,
   ESTADO               bool not null,
   primary key (ID_USUARIO_ROL)
);

alter table CANTON add constraint FK_RELATIONSHIP_7 foreign key (ID_PROVINCIA)
      references PROVINCIA (ID_PROVINCIA) on delete restrict on update restrict;

alter table CAPACITACION add constraint FK_RELATIONSHIP_9 foreign key (ID_USUARIO)
      references USUARIO (ID_USUARIO) on delete restrict on update restrict;

alter table CARGA_FAMILIAR add constraint FK_RELATIONSHIP_14 foreign key (ID_USUARIO)
      references USUARIO (ID_USUARIO) on delete restrict on update restrict;

alter table CARGO add constraint FK_RELATIONSHIP_3 foreign key (ID_AREA)
      references AREA (ID_AREA) on delete restrict on update restrict;

alter table ESTUDIO add constraint FK_RELATIONSHIP_10 foreign key (ID_USUARIO)
      references USUARIO (ID_USUARIO) on delete restrict on update restrict;

alter table EXPERIENCIA_LABORAL add constraint FK_RELATIONSHIP_18 foreign key (ID_USUARIO)
      references USUARIO (ID_USUARIO) on delete restrict on update restrict;

alter table HISTORIAL_EMPRESA add constraint FK_RELATIONSHIP_15 foreign key (ID_USUARIO)
      references USUARIO (ID_USUARIO) on delete restrict on update restrict;

alter table HISTORIAL_EMPRESA add constraint FK_RELATIONSHIP_16 foreign key (ID_CARGO)
      references CARGO (ID_CARGO) on delete restrict on update restrict;

alter table LICENCIA add constraint FK_RELATIONSHIP_17 foreign key (ID_USUARIO)
      references USUARIO (ID_USUARIO) on delete restrict on update restrict;

alter table LLAMADO_ATENCION add constraint FK_RELATIONSHIP_11 foreign key (ID_USUARIO)
      references USUARIO (ID_USUARIO) on delete restrict on update restrict;

alter table PERMISO add constraint FK_RELATIONSHIP_12 foreign key (ID_USUARIO)
      references USUARIO (ID_USUARIO) on delete restrict on update restrict;

alter table PERMISO add constraint FK_RELATIONSHIP_13 foreign key (ID_TIPO_PERMISO)
      references TIPO_PERMISO (ID_TIPO_PERMISO) on delete restrict on update restrict;

alter table ROL add constraint FK_RELATIONSHIP_2 foreign key (ID_SISTEMA)
      references SISTEMA (ID_SISTEMA) on delete restrict on update restrict;

alter table USUARIO add constraint FK_RELATIONSHIP_8 foreign key (ID_CANTON)
      references CANTON (ID_CANTON) on delete restrict on update restrict;

alter table USUARIO_ROL add constraint FK_RELATIONSHIP_5 foreign key (ID_ROL)
      references ROL (ID_ROL) on delete restrict on update restrict;

alter table USUARIO_ROL add constraint FK_RELATIONSHIP_6 foreign key (ID_USUARIO)
      references USUARIO (ID_USUARIO) on delete restrict on update restrict;

