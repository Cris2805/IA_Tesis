const Sequelize = require('sequelize');
var db = require("../database/db.js");

const LlamadoAtencion = db.sequelize.define('LLAMADO_ATENCION', {


    ID_LLAMADO_ATENCION: {
        primaryKey: true,
        type: Sequelize.BIGINT,
        allowNull: false,
        autoIncrement: true
    },

    ID_USUARIO: {
        type: Sequelize.INTEGER,
        allowNull: false,
    },

    ASUNTO: {
        type: Sequelize.STRING(500),   // VARCHAR(500) — suficiente para el título
        allowNull: false,
    },
    CONTENIDO: {
        type: Sequelize.TEXT,          // TEXT — necesario para documentos IA (2000+ chars)
        allowNull: false,
    },
    FECHA: {
        type: Sequelize.DATEONLY,
        allowNull: false,
    },

    EMITIDO_POR: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    RECIBIDO: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
    },

    FECHA_REGISTRO: {
        type: Sequelize.DATE,
        allowNull: false,
    },

    // ── Campos para el ciclo de vida del llamado de atención ──────────────────
    ESTADO: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'PENDIENTE',
        // Valores: PENDIENTE | ACEPTADO | RECHAZADO
    },

    RESPUESTA_EMPLEADO: {
        type: Sequelize.TEXT,
        allowNull: true,
    },

    FECHA_RESPUESTA: {
        type: Sequelize.DATE,
        allowNull: true,
    },

    NOTIFICADO: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
    },

    FECHA_NOTIFICACION: {
        type: Sequelize.DATE,
        allowNull: true,
    },

    EVIDENCIA_RESPUESTA: {
        type: Sequelize.STRING(500),
        allowNull: true,
    },

},
    {
        timestamps: false,
        id: false
    })




module.exports = LlamadoAtencion;