'use strict'

var app = require('./appi');


// iniciar servicio
var port = process.env.PORT || 3978;
app.listen(port,  function () {
    console.log("Servidor corriendo", port);
});
