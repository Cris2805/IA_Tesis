-- ============================================================
-- Migración: Agregar TIPO_SALIDA a HISTORIAL_EMPRESA
-- Fecha: 2026-02-26
-- Ejecutar: mysql -u <user> -p <database> < migracion_tipo_salida.sql
-- ============================================================

ALTER TABLE HISTORIAL_EMPRESA
ADD COLUMN TIPO_SALIDA VARCHAR(20) NULL DEFAULT NULL
    COMMENT 'Clasificación de salida: Voluntaria | Involuntaria | NULL = sin clasificar'
AFTER MOTIVO_SALIDA;

-- Clasificar registros existentes basándose en MOTIVO_SALIDA
UPDATE HISTORIAL_EMPRESA
SET TIPO_SALIDA = 'Voluntaria'
WHERE MOTIVO_SALIDA IN (
    'RENUNCIA VOLUNTARIA',
    'ACUERDO DE LAS DOS PARTES',
    'JUBILACIÓN',
    'JUBILACION'
)
AND TIPO_SALIDA IS NULL;

UPDATE HISTORIAL_EMPRESA
SET TIPO_SALIDA = 'Involuntaria'
WHERE MOTIVO_SALIDA IN (
    'PERIODO PROBATORIO',
    'TERMINACIÓN DEL CONTRATO',
    'TERMINACION DEL CONTRATO',
    'DESPIDO INTEMPESTIVO',
    'VISTO BUENO',
    'REDUCCIÓN DE PERSONAL',
    'REDUCCION DE PERSONAL',
    'LIQUIDACIÓN',
    'LIQUIDACION'
)
AND TIPO_SALIDA IS NULL;

-- Verificar
SELECT
    TIPO_SALIDA,
    COUNT(*) AS total,
    GROUP_CONCAT(DISTINCT MOTIVO_SALIDA ORDER BY MOTIVO_SALIDA SEPARATOR ' | ') AS motivos
FROM HISTORIAL_EMPRESA
WHERE FECHA_SALIDA IS NOT NULL
GROUP BY TIPO_SALIDA;
