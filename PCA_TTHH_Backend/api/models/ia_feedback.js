/**
 * Modelo Sequelize: IA_FEEDBACK
 * ================================
 * Almacena métricas y feedback de las generaciones de llamados de atención con IA.
 * Permite medir la calidad del modelo ML y retroalimentarlo.
 */

const Sequelize = require('sequelize');
const db = require('../database/db.js');

const IAFeedback = db.sequelize.define('IA_FEEDBACK', {

    ID_FEEDBACK: {
        primaryKey: true,
        type: Sequelize.INTEGER,
        allowNull: false,
        autoIncrement: true,
    },

    ID_USUARIO: {
        type: Sequelize.INTEGER,
        allowNull: false,
    },

    TIPO_EVENTO: {
        type: Sequelize.STRING(50),
        allowNull: false,
        defaultValue: 'LLAMADO_ATENCION',
    },

    TEXTO_ENTRADA: {
        type: Sequelize.TEXT,
        allowNull: false,
    },

    TEXTO_GENERADO: {
        type: Sequelize.TEXT,
        allowNull: false,
    },

    // 1=Muy malo ... 5=Excelente
    CALIFICACION: {
        type: Sequelize.INTEGER,
        allowNull: true,
        validate: { min: 1, max: 5 },
    },

    FEEDBACK_TEXTO: {
        type: Sequelize.TEXT,
        allowNull: true,
    },

    FUE_USADO: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    },

    CATEGORIA_DETECTADA: {
        type: Sequelize.STRING(100),
        allowNull: true,
    },

    SEVERIDAD_DETECTADA: {
        type: Sequelize.STRING(50),
        allowNull: true,
    },

    FECHA_REGISTRO: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
    },

}, {
    timestamps: false,
    id: false,
    tableName: 'IA_FEEDBACK',
});

module.exports = IAFeedback;
