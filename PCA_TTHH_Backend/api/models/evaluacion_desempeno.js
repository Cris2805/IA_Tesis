const Sequelize = require('sequelize');
var db = require("../database/db.js");

const EvaluacionDesempeno = db.sequelize.define('EVALUACION_DESEMPENO', {
    ID_EVALUACION: {
        primaryKey: true,
        type: Sequelize.BIGINT,
        allowNull: false,
        autoIncrement: true
    },
    ID_USUARIO: {
        type: Sequelize.BIGINT,
        allowNull: false
    },
    TIPO_EVALUACION: {
        type: Sequelize.STRING,
        allowNull: false
    },
    FECHA_EVALUACION: {
        type: Sequelize.DATEONLY,
        allowNull: false
    },
    CALIFICACION: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: false
    },
    ARCHIVO_EVALUACION: {
        type: Sequelize.STRING,
        allowNull: true
    },
    FECHA_REGISTRO: {
        type: Sequelize.DATE,
        allowNull: false
    }
},
{
    timestamps: false,
    id: false
});

module.exports = EvaluacionDesempeno;
