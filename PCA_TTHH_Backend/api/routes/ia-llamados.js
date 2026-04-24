'use strict';

/**
 * Rutas — Módulo IA Llamados de Atención
 * ========================================
 * Montadas en /api/ia desde appi.js
 *
 *   POST /api/ia/generarTexto          → Genera documento de llamado con IA
 *   GET  /api/ia/estado                → Verifica estado del servicio FastAPI
 *   POST /api/ia/feedback              → Registra feedback del usuario
 *   GET  /api/ia/metricas              → Obtiene métricas del módulo IA
 */

const express = require('express');
const api     = express.Router();
const IALlamadosController = require('../controllers/ia-llamados');
const md_auth = require('../middleware/authenticated');

// Generar texto de llamado de atención con IA
api.post('/generarTexto', md_auth.ensureAuth, IALlamadosController.generarTextoIA);

// Verificar estado del servicio FastAPI
api.get('/estado', md_auth.ensureAuth, IALlamadosController.verificarEstadoIA);

// Registrar feedback del usuario sobre el texto generado
api.post('/feedback', md_auth.ensureAuth, IALlamadosController.registrarFeedback);

// Obtener métricas de precisión del módulo IA
api.get('/metricas', md_auth.ensureAuth, IALlamadosController.obtenerMetricas);

module.exports = api;
