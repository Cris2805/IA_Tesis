/**
 * Modelo Sequelize: IA_PERMISO_SUGERENCIA
 * ==========================================
 * Almacena el resultado del análisis IA de cada solicitud de permiso.
 * Se crea una fila cada vez que TTHH solicita análisis IA sobre un permiso.
 *
 * CRISP-DM Fase 6 — Deployment:
 * Los resultados del modelo ML se persisten para:
 *   - Auditoría y trazabilidad de las sugerencias
 *   - Retroalimentación futura del modelo
 *   - Reporte de métricas del sistema
 */

const Sequelize = require('sequelize');
const db = require('../database/db.js');

const IAPermisoSugerencia = db.sequelize.define('IA_PERMISO_SUGERENCIA', {

    ID_SUGERENCIA: {
        primaryKey: true,
        type: Sequelize.INTEGER,
        allowNull: false,
        autoIncrement: true,
    },

    // Referencia al permiso analizado
    ID_PERMISO: {
        type: Sequelize.INTEGER,
        allowNull: false,
    },

    // Referencia al trabajador
    ID_USUARIO: {
        type: Sequelize.INTEGER,
        allowNull: false,
    },

    // Resultado principal del clasificador ML
    SUGERENCIA: {
        type: Sequelize.ENUM(
            'aprobar',
            'aprobar_con_cargo_a_vacaciones',
            'revision_manual',
            'no_recomendable_aprobacion_automatica'
        ),
        allowNull: false,
    },

    // Observación formal generada por el motor de redacción
    OBSERVACION: {
        type: Sequelize.TEXT,
        allowNull: false,
    },

    // Confianza del modelo (0-100%)
    CONFIANZA: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
    },

    // Tipo de permiso analizado (normalizado)
    TIPO_PERMISO: {
        type: Sequelize.STRING(50),
        allowNull: false,
    },

    // Features de entrada usadas para el análisis (JSON serializado)
    FEATURES_ENTRADA: {
        type: Sequelize.TEXT,
        allowNull: true,
    },

    // Normativa aplicada (JSON array serializado)
    NORMATIVA_APLICADA: {
        type: Sequelize.TEXT,
        allowNull: true,
    },

    // Indicadores calculados (JSON serializado)
    INDICADORES: {
        type: Sequelize.TEXT,
        allowNull: true,
    },

    // Decisión final tomada por TTHH (puede diferir de la sugerencia)
    DECISION_TTHH: {
        type: Sequelize.STRING(100),
        allowNull: true,
    },

    // ¿La sugerencia fue utilizada por TTHH?
    FUE_UTILIZADA: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    },

    // Calificación de la sugerencia por parte de TTHH
    CALIFICACION: {
        type: Sequelize.INTEGER,
        allowNull: true,
    },

    FECHA_ANALISIS: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
    },

}, {
    timestamps: false,
    id: false,
    tableName: 'IA_PERMISO_SUGERENCIA',
});

module.exports = IAPermisoSugerencia;
