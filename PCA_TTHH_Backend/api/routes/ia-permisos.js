'use strict';

/**
 * Rutas — Módulo IA Permisos
 * ============================
 * Montadas en /api/ia/permisos desde appi.js
 *
 *   POST /api/ia/permisos/analizar/:idPermiso  → Analiza solicitud con IA
 *   GET  /api/ia/permisos/estado               → Verifica estado del servicio
 *   POST /api/ia/permisos/feedback             → Registra feedback de TTHH
 */

const express = require('express');
const api     = express.Router();
const IAPermisosController = require('../controllers/ia-permisos');
const md_auth = require('../middleware/authenticated');

// Analizar solicitud de permiso con IA (requiere JWT)
api.post('/analizar/:idPermiso', md_auth.ensureAuth, IAPermisosController.analizarPermiso);

// Verificar estado del servicio IA para permisos
api.get('/estado', md_auth.ensureAuth, IAPermisosController.verificarEstadoIA);

// Registrar feedback de TTHH sobre la sugerencia
api.post('/feedback', md_auth.ensureAuth, IAPermisosController.registrarFeedback);

module.exports = api;
