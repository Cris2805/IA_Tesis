const Sequelize = require('sequelize');
var db = require("../database/db.js");

const UsuarioHorario = db.sequelize.define('USUARIO_HORARIO', {
    ID_USUARIO_HORARIO: {
        primaryKey: true,
        type: Sequelize.INTEGER,
        allowNull: false,
        autoIncrement: true
    },
    ID_USUARIO: {
        type: Sequelize.INTEGER,
        allowNull: false
    },
    ID_HORARIO: {
        type: Sequelize.INTEGER,
        allowNull: false
    },
    FECHA_ASIGNACION: {
        type: Sequelize.DATEONLY,
        allowNull: false
    },
    ESTADO: {
        type: Sequelize.TINYINT,
        allowNull: false,
        defaultValue: 1
    },
    FECHA_REGISTRO: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
    }
}, {
    timestamps: false,
    freezeTableName: true
});

module.exports = UsuarioHorario;
