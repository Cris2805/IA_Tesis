const Sequelize = require('sequelize');
var db = require("../database/db.js");
const Usuario = require('./usuario.js');

const Usuario_Rol = db.sequelize.define('USUARIO_ROL', {

    //INFORMACIÓN PERSONAL
    ID_USUARIO_ROL: {
        primaryKey: true,
        type: Sequelize.BIGINT,
        allowNull: false,
        autoIncrement: true
    },

    ID_ROL: {
        type: Sequelize.INTEGER,
        allowNull: false
    },

    ID_USUARIO: {
        type: Sequelize.INTEGER,
        allowNull: false,
    },

    DESDE: {
        type: Sequelize.DATEONLY,
        allowNull: false,
    },
    HASTA: {
        type: Sequelize.DATEONLY,
        allowNull: true,
    },
    
    ESTADO: {
        type: Sequelize.INTEGER,
        allowNull: false,
    }
},
    {
        timestamps: false,
        id: false
    })







module.exports = Usuario_Rol;