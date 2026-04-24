const Sequelize = require('sequelize');
var db = require("../database/db.js");
const Licencia = db.sequelize.define('LICENCIA', {

    // INFORMACIÓN PERSONAL
    ID_LICENCIA: {
        type: Sequelize.INTEGER,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true
    },
    ID_USUARIO: {
        type: Sequelize.INTEGER,
        allowNull: true
    },
    TIPO_LICENCIA: {
        type: Sequelize.STRING(5),
        allowNull: false
    },
    FECHA_CADUCIDAD: {
        type: Sequelize.DATE,
        allowNull: false
    },
    ESTADO: {
        type: Sequelize.BOOLEAN,
        allowNull: false
    },
    PUNTOS: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 30
    },
    EVIDENCIA: {
        type: Sequelize.STRING,
        allowNull: true
    }

},
    {
        timestamps: false,
        id: false
    })



   
   

module.exports = Licencia;