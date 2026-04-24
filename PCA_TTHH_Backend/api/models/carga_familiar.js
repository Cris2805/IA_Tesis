const Sequelize = require('sequelize');
var db = require("../database/db.js");


const Carga_Familiar = db.sequelize.define('CARGA_FAMILIAR', {

    //INFORMACIÓN PERSONAL
    ID_CARGA_FAMILIAR: {
        primaryKey: true,
        type: Sequelize.BIGINT,
        allowNull: false,
        autoIncrement: true
    },

    ID_USUARIO: {
            type: Sequelize.INTEGER,
            allowNull: false,
        },

    NOMBRE_CARGA_FAMILIAR: {
        type: Sequelize.STRING,
        allowNull: false,
    },

    IDENTIFICACION_CARGA_FAMILIAR: {
        type: Sequelize.STRING,
        allowNull: false,
    },
    TIPO_PARENTESCO: {
        type: Sequelize.STRING,
        allowNull: false,
    },

    ARCHIVO_CI_CARGA_FAMILIAR: {
        type: Sequelize.STRING,
        allowNull: false,
    },

    FECHA_REGISTRO: {
        type: Sequelize.DATE,
        allowNull: false,
    },
    FECHA_CARGA: {
        type: Sequelize.DATE,
        allowNull: false,
    },
    FECHA_NACIMIENTO: {
        type: Sequelize.DATEONLY,
        allowNull: true,
    },
},
    {
        timestamps: false,
        id: false
    })



   

module.exports = Carga_Familiar;