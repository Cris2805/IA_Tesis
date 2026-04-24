-- ===========================================================================
-- MIGRACIÓN IA — Base de datos: copca1_DB_TTHH_DESARROLLO
-- Ejecutar UNA VEZ en phpMyAdmin sobre la base copca1_DB_TTHH_DESARROLLO
-- No requiere permisos sobre information_schema
-- ===========================================================================


-- ---------------------------------------------------------------------------
-- 1. LLAMADO_ATENCION — ajustar columnas existentes
--    MODIFY COLUMN es idempotente: se puede ejecutar aunque ya esté hecho.
-- ---------------------------------------------------------------------------

ALTER TABLE LLAMADO_ATENCION
    MODIFY COLUMN ASUNTO VARCHAR(500) NOT NULL;

ALTER TABLE LLAMADO_ATENCION
    MODIFY COLUMN CONTENIDO TEXT NOT NULL;

ALTER TABLE LLAMADO_ATENCION
    MODIFY COLUMN FECHA_REGISTRO DATETIME NOT NULL;


-- ---------------------------------------------------------------------------
-- 2. LLAMADO_ATENCION — agregar columnas del ciclo de vida del llamado
--    Si la columna ya existe, cada ALTER devolverá un error que puedes ignorar.
--    Para evitarlo en MySQL 8.0+ usa IF NOT EXISTS (comentado abajo).
-- ---------------------------------------------------------------------------

-- Opción A — MySQL 8.0 o superior (recomendado):
ALTER TABLE LLAMADO_ATENCION
    ADD COLUMN IF NOT EXISTS ESTADO VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE';

ALTER TABLE LLAMADO_ATENCION
    ADD COLUMN IF NOT EXISTS RESPUESTA_EMPLEADO TEXT NULL;

ALTER TABLE LLAMADO_ATENCION
    ADD COLUMN IF NOT EXISTS FECHA_RESPUESTA DATETIME NULL;

ALTER TABLE LLAMADO_ATENCION
    ADD COLUMN IF NOT EXISTS NOTIFICADO TINYINT(1) NOT NULL DEFAULT 0;

ALTER TABLE LLAMADO_ATENCION
    ADD COLUMN IF NOT EXISTS FECHA_NOTIFICACION DATETIME NULL;

ALTER TABLE LLAMADO_ATENCION
    ADD COLUMN IF NOT EXISTS EVIDENCIA_RESPUESTA VARCHAR(500) NULL;


-- ---------------------------------------------------------------------------
-- 3. IA_FEEDBACK — tabla de métricas para llamados generados con IA
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS IA_FEEDBACK (
    ID_FEEDBACK          INT            NOT NULL AUTO_INCREMENT,
    ID_USUARIO           INT            NOT NULL,
    TIPO_EVENTO          VARCHAR(50)    NOT NULL DEFAULT 'LLAMADO_ATENCION',
    TEXTO_ENTRADA        TEXT           NOT NULL,
    TEXTO_GENERADO       TEXT           NOT NULL,
    CALIFICACION         INT            NULL,
    FEEDBACK_TEXTO       TEXT           NULL,
    FUE_USADO            TINYINT(1)     NOT NULL DEFAULT 0,
    CATEGORIA_DETECTADA  VARCHAR(100)   NULL,
    SEVERIDAD_DETECTADA  VARCHAR(50)    NULL,
    FECHA_REGISTRO       DATETIME       NOT NULL,
    PRIMARY KEY (ID_FEEDBACK)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- ---------------------------------------------------------------------------
-- 4. IA_PERMISO_SUGERENCIA — resultados del clasificador ML para permisos
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS IA_PERMISO_SUGERENCIA (
    ID_SUGERENCIA    INT          NOT NULL AUTO_INCREMENT,
    ID_PERMISO       INT          NOT NULL,
    ID_USUARIO       INT          NOT NULL,
    SUGERENCIA       ENUM(
                         'aprobar',
                         'aprobar_con_cargo_a_vacaciones',
                         'revision_manual',
                         'no_recomendable_aprobacion_automatica'
                     ) NOT NULL,
    OBSERVACION      TEXT         NOT NULL,
    CONFIANZA        DECIMAL(5,2) NULL,
    TIPO_PERMISO     VARCHAR(50)  NOT NULL,
    FEATURES_ENTRADA TEXT         NULL,
    NORMATIVA_APLICADA TEXT       NULL,
    INDICADORES      TEXT         NULL,
    DECISION_TTHH    VARCHAR(100) NULL,
    FUE_UTILIZADA    TINYINT(1)   NOT NULL DEFAULT 0,
    CALIFICACION     INT          NULL,
    FECHA_ANALISIS   DATETIME     NOT NULL,
    PRIMARY KEY (ID_SUGERENCIA)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
