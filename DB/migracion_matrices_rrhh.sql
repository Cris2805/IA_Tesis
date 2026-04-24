-- =============================================================================
-- MIGRACIÓN: Tablas de soporte para las 4 Matrices de RRHH
-- Proyecto: PCA TTHH Backend
-- Fecha: 2026-02-25
-- Descripción:
--   Crea las 5 tablas nuevas requeridas por las matrices de RRHH y verifica
--   que el campo MOTIVO_SALIDA ya existe en HISTORIAL_EMPRESA (no requiere ALTER).
--
-- TABLAS CREADAS:
--   1. AUSENTISMO_REGISTRO   - Ausentismo por empleado/mes (días y horas)
--   2. INDICADOR_MATRIZ      - Valores mensuales de indicadores (genérico)
--   3. CAPACITACION_DETALLE  - Resumen mensual de capacitaciones
--   4. ROTACION_DETALLE      - Resumen mensual de rotación de personal
--   5. VACACIONES_SALDO      - Balance de vacaciones por empleado/año servicio
--
-- VERIFICACIÓN:
--   - HISTORIAL_EMPRESA.MOTIVO_SALIDA: YA EXISTE (tipo STRING, allowNull true)
--     → No se genera ALTER TABLE para ese campo.
--   - TIPO_PERMISO: tabla genérica de texto libre (DETALLE_TIPO_PERMISO).
--     Los motivos de ausentismo NO están en un enum separado; se gestionan
--     como texto en AUSENTISMO_REGISTRO.MOTIVO_DIAS / MOTIVO_HORAS.
--
-- INSTRUCCIONES DE EJECUCIÓN:
--   mysql -u <usuario> -p <base_de_datos> < migracion_matrices_rrhh.sql
-- =============================================================================

SET FOREIGN_KEY_CHECKS = 0;

-- -----------------------------------------------------------------------------
-- 1. AUSENTISMO_REGISTRO
--    Registra ausentismo laboral por empleado, año y mes.
--    Separa días de horas con sus respectivos motivos.
--    Motivos esperados: PERSONAL, P.MEDICO, RECUPERABLE, FALLECIMIENTO FAMILIAR,
--    PATERNIDAD, CALAMIDAD DOMESTICA, CAPACITACION, REPOSO M., ATENCION MEDICA,
--    ESTUDIOS.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS AUSENTISMO_REGISTRO (

    ID_AUSENTISMO       BIGINT          NOT NULL AUTO_INCREMENT,
    ID_USUARIO          INT             NOT NULL,
    ANIO                INT             NOT NULL        COMMENT 'Año del registro. Ej: 2025',
    MES                 INT             NOT NULL        COMMENT 'Mes del registro (1-12)',

    -- Ausentismo en días
    DIAS_AUSENTISMO     DECIMAL(5,2)    NOT NULL DEFAULT 0  COMMENT 'Días ausentes en el mes',
    MOTIVO_DIAS         VARCHAR(200)    NULL               COMMENT 'Motivo de los días de ausentismo',

    -- Ausentismo en horas
    HORAS_AUSENTISMO    DECIMAL(5,2)    NOT NULL DEFAULT 0  COMMENT 'Horas ausentes en el mes',
    MOTIVO_HORAS        VARCHAR(200)    NULL               COMMENT 'Motivo de las horas de ausentismo',

    -- Referencia opcional al permiso aprobado que originó el ausentismo
    ID_PERMISO          BIGINT          NULL               COMMENT 'FK opcional a PERMISO',

    OBSERVACION         VARCHAR(500)    NULL,
    FECHA_REGISTRO      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (ID_AUSENTISMO),

    CONSTRAINT FK_AUSENTISMO_USUARIO
        FOREIGN KEY (ID_USUARIO) REFERENCES USUARIO (ID_USUARIO)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT FK_AUSENTISMO_PERMISO
        FOREIGN KEY (ID_PERMISO) REFERENCES PERMISO (ID_PERMISO)
        ON DELETE SET NULL ON UPDATE CASCADE,

    INDEX IDX_AUSENTISMO_USUARIO_ANIO_MES (ID_USUARIO, ANIO, MES),
    INDEX IDX_AUSENTISMO_ANIO_MES         (ANIO, MES)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Ausentismo laboral por empleado y mes (días y horas separados)';


-- -----------------------------------------------------------------------------
-- 2. INDICADOR_MATRIZ
--    Valores mensuales de los indicadores de las 4 matrices de RRHH.
--    TIPO_INDICADOR discrimina entre: AUSENTISMO, CAPACITACION, ROTACION,
--    VACACIONES.
--    Incluye LCI, META, LCS para el gráfico de control estadístico.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS INDICADOR_MATRIZ (

    ID_INDICADOR        BIGINT          NOT NULL AUTO_INCREMENT,
    TIPO_INDICADOR      VARCHAR(50)     NOT NULL  COMMENT 'AUSENTISMO | CAPACITACION | ROTACION | VACACIONES',
    SUBTIPO_INDICADOR   VARCHAR(100)    NULL       COMMENT 'Nombre específico del indicador. Ej: INDICE_AUSENTISMO_DIAS',
    ANIO                INT             NOT NULL,
    MES                 INT             NOT NULL,

    -- Valor medido y bandas de control
    VALOR_MEDICION      DECIMAL(10,4)   NULL       COMMENT 'Valor calculado del indicador',
    LCI                 DECIMAL(10,4)   NULL       COMMENT 'Límite de Control Inferior',
    META                DECIMAL(10,4)   NULL       COMMENT 'Valor meta',
    LCS                 DECIMAL(10,4)   NULL       COMMENT 'Límite de Control Superior',

    -- Evaluación cualitativa
    CALIFICACION        VARCHAR(50)     NULL       COMMENT 'SATISFACTORIO | EN PROCESO | NO SATISFACTORIO',
    TENDENCIA           VARCHAR(20)     NULL       COMMENT 'SUBE | BAJA | ESTABLE',

    -- Seguimiento de gestión
    FECHA_PRESENTACION  DATE            NULL       COMMENT 'Fecha de presentación a gerencia',
    ANALISIS            TEXT            NULL       COMMENT 'Análisis de causa del resultado',
    ACCION_CORRECTIVA   TEXT            NULL       COMMENT 'Acción correctiva o preventiva',
    RESPONSABLE         VARCHAR(200)    NULL       COMMENT 'Responsable de la acción correctiva',
    PLAZO               DATE            NULL       COMMENT 'Fecha límite para la acción correctiva',

    FECHA_REGISTRO      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (ID_INDICADOR),

    INDEX IDX_INDICADOR_TIPO_ANIO_MES (TIPO_INDICADOR, ANIO, MES),
    INDEX IDX_INDICADOR_ANIO_MES      (ANIO, MES)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Valores mensuales de indicadores de las 4 matrices de RRHH';


-- -----------------------------------------------------------------------------
-- 3. CAPACITACION_DETALLE
--    Resumen mensual para los indicadores de la Matriz de Capacitación.
--    Capacitaciones programadas vs realizadas + participantes esperados vs asistentes.
--    Los eventos individuales permanecen en la tabla CAPACITACION.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS CAPACITACION_DETALLE (

    ID_DETALLE              BIGINT          NOT NULL AUTO_INCREMENT,
    ANIO                    INT             NOT NULL,
    MES                     INT             NOT NULL,

    -- Indicador de eficacia de programación
    CAP_PROGRAMADAS         INT             NOT NULL DEFAULT 0  COMMENT 'Capacitaciones planificadas para el mes',
    CAP_REALIZADAS          INT             NOT NULL DEFAULT 0  COMMENT 'Capacitaciones efectivamente realizadas',

    -- Indicador de cobertura de participantes
    PARTICIPANTES_ESPERADOS     INT         NOT NULL DEFAULT 0  COMMENT 'Participantes convocados',
    PARTICIPANTES_ASISTENTES    INT         NOT NULL DEFAULT 0  COMMENT 'Participantes que asistieron',

    -- Horas de capacitación (indicador complementario)
    HORAS_PLANIFICADAS      DECIMAL(8,2)    NOT NULL DEFAULT 0,
    HORAS_EJECUTADAS        DECIMAL(8,2)    NOT NULL DEFAULT 0,

    OBSERVACION             VARCHAR(500)    NULL,
    FECHA_REGISTRO          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (ID_DETALLE),

    -- Evita duplicados de período
    UNIQUE INDEX UQ_CAPACITACION_DETALLE_ANIO_MES (ANIO, MES),
    INDEX IDX_CAPACITACION_DETALLE_ANIO_MES        (ANIO, MES)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Resumen mensual de capacitaciones para cálculo de indicadores';


-- -----------------------------------------------------------------------------
-- 4. ROTACION_DETALLE
--    Resumen mensual para los indicadores de la Matriz de Rotación.
--    Fórmula: INDICE_ROTACION = (NUM_SALIDAS / PROMEDIO_EMPLEADOS) * 100
--    Los movimientos individuales de salida permanecen en HISTORIAL_EMPRESA.
--    HISTORIAL_EMPRESA.MOTIVO_SALIDA ya existe → NO se hace ALTER TABLE.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ROTACION_DETALLE (

    ID_DETALLE          BIGINT          NOT NULL AUTO_INCREMENT,
    ANIO                INT             NOT NULL,
    MES                 INT             NOT NULL,

    -- Plantilla del período
    EMPLEADOS_INICIO    INT             NOT NULL DEFAULT 0  COMMENT 'Empleados al inicio del mes',
    EMPLEADOS_TOTAL     INT             NOT NULL DEFAULT 0  COMMENT 'Total contando ingresos del mes',
    EMPLEADOS_FINAL     INT             NOT NULL DEFAULT 0  COMMENT 'Empleados al cierre del mes',
    PROMEDIO_EMPLEADOS  DECIMAL(8,2)    NOT NULL DEFAULT 0  COMMENT '(INICIO + FINAL) / 2',

    -- Salidas del período
    NUM_SALIDAS         INT             NOT NULL DEFAULT 0  COMMENT 'Desvinculaciones del mes',
    MOTIVO_SALIDA       VARCHAR(300)    NULL               COMMENT 'Motivo(s) predominante(s) de salida',
    AREA_AFECTADA       VARCHAR(200)    NULL               COMMENT 'Área(s) con mayor rotación',

    -- Resultado calculado
    INDICE_ROTACION     DECIMAL(8,4)    NULL               COMMENT '(NUM_SALIDAS / PROMEDIO_EMPLEADOS) * 100',

    OBSERVACION         VARCHAR(500)    NULL,
    FECHA_REGISTRO      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (ID_DETALLE),

    -- Evita duplicados de período
    UNIQUE INDEX UQ_ROTACION_DETALLE_ANIO_MES (ANIO, MES),
    INDEX IDX_ROTACION_DETALLE_ANIO_MES        (ANIO, MES)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Resumen mensual de rotación de personal para cálculo de indicadores';


-- -----------------------------------------------------------------------------
-- 5. VACACIONES_SALDO
--    Balance de vacaciones calculado por empleado y año de servicio.
--    Snapshot de cierre; el cálculo en tiempo real deriva de
--    HISTORIAL_EMPRESA (FECHA_INGRESO) + PERMISO (DIAS_CARGO_VACACIONES).
--
--    Escala legal Ecuador (Art. 69 Código del Trabajo):
--      Años 1-4:  15 días por año
--      Año  5:    +1 día adicional por cada año extra (máx. 30)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS VACACIONES_SALDO (

    ID_SALDO            BIGINT          NOT NULL AUTO_INCREMENT,
    ID_USUARIO          INT             NOT NULL,

    -- Período vacacional
    ANIO_SERVICIO       INT             NOT NULL  COMMENT 'Número de año de servicio (1, 2, 3...)',
    FECHA_CORTE         DATE            NOT NULL  COMMENT 'Fecha de corte del período (aniversario de ingreso)',

    -- Balance de días
    DIAS_CAUSADOS       DECIMAL(6,2)    NOT NULL DEFAULT 0  COMMENT 'Días generados según ley y años de servicio',
    DIAS_TOMADOS        DECIMAL(6,2)    NOT NULL DEFAULT 0  COMMENT 'Días usados (suma PERMISO.DIAS_CARGO_VACACIONES)',
    DIAS_PENDIENTES     DECIMAL(6,2)    NOT NULL DEFAULT 0  COMMENT 'DIAS_CAUSADOS - DIAS_TOMADOS',

    -- Valoración económica
    TOTAL_INGRESOS      DECIMAL(10,2)   NULL  COMMENT 'Ingresos del empleado en el período',
    VALOR_DIA           DE    aCIMAL(10,4)   NULL  COMMENT 'TOTAL_INGRESOS / 360',
    VALOR_ECONOMICO     DECIMAL(10,2)   NOT NULL DEFAULT 0  COMMENT 'VALOR_DIA * DIAS_PENDIENTES',

    OBSERVACION         VARCHAR(500)    NULL,
    FECHA_CALCULO       DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP  COMMENT 'Timestamp del cálculo',

    PRIMARY KEY (ID_SALDO),

    CONSTRAINT FK_VACACIONES_SALDO_USUARIO
        FOREIGN KEY (ID_USUARIO) REFERENCES USUARIO (ID_USUARIO)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    -- Un saldo único por empleado y año de servicio
    UNIQUE INDEX UQ_VACACIONES_SALDO_USUARIO_ANIO (ID_USUARIO, ANIO_SERVICIO),
    INDEX IDX_VACACIONES_SALDO_USUARIO             (ID_USUARIO),
    INDEX IDX_VACACIONES_SALDO_FECHA_CORTE         (FECHA_CORTE)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Balance de vacaciones por empleado y año de servicio';


SET FOREIGN_KEY_CHECKS = 1;

-- =============================================================================
-- VERIFICACIÓN POST-MIGRACIÓN
-- Ejecutar para confirmar que las tablas fueron creadas correctamente.
-- =============================================================================
/*
SELECT TABLE_NAME, TABLE_ROWS, TABLE_COMMENT
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN (
    'AUSENTISMO_REGISTRO',
    'INDICADOR_MATRIZ',
    'CAPACITACION_DETALLE',
    'ROTACION_DETALLE',
    'VACACIONES_SALDO'
  )
ORDER BY TABLE_NAME;

-- Confirmar que HISTORIAL_EMPRESA.MOTIVO_SALIDA ya existe (no requirió ALTER):
SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME   = 'HISTORIAL_EMPRESA'
  AND COLUMN_NAME  = 'MOTIVO_SALIDA';
*/
-- =============================================================================
