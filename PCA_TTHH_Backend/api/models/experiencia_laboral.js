const Sequelize = require('sequelize');
var db = require("../database/db.js");

const Experiencia_Laboral = db.sequelize.define('EXPERIENCIA_LABORAL', {
    ID_EXPERIENCIA_LABORAL: {
        primaryKey: true,
        type: Sequelize.BIGINT,
        allowNull: false,
        autoIncrement: true
    },
    
    ID_USUARIO: {
        type: Sequelize.INTEGER,
        allowNull: false,
    },
    
    CARGO: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    
    FUNCIONES: {
        type: Sequelize.TEXT,
        allowNull: false,
    },
    
    FECHA_INICIO: {
        type: Sequelize.DATEONLY,
        allowNull: false,
    },
    
    FECHA_FIN: {
        type: Sequelize.DATEONLY,
        allowNull: false,
    },
    
    ARCHIVO_DOCUMENTO: {
        type: Sequelize.TEXT,
        allowNull: true,
    },
    
    FECHA_REGISTRO: {
        type: Sequelize.DATE,
        allowNull: false,
    },
}, {
    timestamps: false,
    id: false
});

module.exports = Experiencia_Laboral;