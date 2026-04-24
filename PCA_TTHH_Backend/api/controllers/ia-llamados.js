'use strict';

/**
 * Controlador Node.js — Módulo IA Llamados de Atención
 * ======================================================
 * CRISP-DM Fase 6: Deployment
 *
 * Arquitectura: Angular → Node.js → FastAPI v2 → Node.js → BD → Angular
 *
 * Pipeline:
 *   texto (hechos) → FastAPI extrae features → clasificador ML
 *   → normativa → redacción semántica → documento formal
 *
 * NOTA: La lógica de IA (modelo, features, clasificación) NO se toca.
 * Solo se adaptan rutas, imports y llamadas a BD del sistema nuevo.
 */

const axios       = require('axios');
const { Op }      = require('sequelize');
const featureFlags = require('../config/featureFlags');
const IAFeedback  = require('../models/ia_feedback');
const moment      = require('moment-timezone');

const IA_API_URL  = featureFlags.IA_SERVICE_URL;
const IA_TIMEOUT  = featureFlags.IA_SERVICE_TIMEOUT;

// ─────────────────────────────────────────────────────────────────────────────
// VALIDACIÓN DE TEXTO
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Valida que el texto sea coherente para un llamado de atención laboral.
 */
function validarTextoCoherente(texto) {
    const textoLimpio = texto.toLowerCase().trim();

    const palabras = textoLimpio.split(/\s+/).filter(p => p.length > 0);
    if (palabras.length < 3) {
        return { valido: false, razon: 'El texto debe contener al menos 3 palabras' };
    }

    const caracteresUnicos = new Set(textoLimpio.replace(/\s/g, '')).size;
    if (caracteresUnicos < 5) {
        return { valido: false, razon: 'El texto parece ser incoherente (muy pocos caracteres únicos)' };
    }

    const vocales = textoLimpio.match(/[aeiouáéíóú]/g);
    if (!vocales || vocales.length < textoLimpio.length * 0.2) {
        return { valido: false, razon: 'El texto no parece ser español válido (falta de vocales)' };
    }

    const silabas = textoLimpio.match(/(.{2,3})\1{3,}/g);
    if (silabas) {
        return { valido: false, razon: 'El texto contiene repeticiones excesivas' };
    }

    const palabrasUnicas = new Set(palabras);
    if (palabrasUnicas.size < palabras.length * 0.5) {
        return { valido: false, razon: 'El texto tiene demasiada repetición de palabras' };
    }

    return { valido: true };
}


// ─────────────────────────────────────────────────────────────────────────────
// ENDPOINT: Generar texto de llamado de atención con IA
// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /api/ia/generarTexto
 *
 * Body:
 *   {
 *     hechos: string          — descripción del incidente (requerido)
 *     nombre_trabajador?: string
 *     cargo?: string
 *     reincidencia?: boolean
 *   }
 */
async function generarTextoIA(req, res) {
    try {
        console.log('[ia-llamados] Request recibido en /generarTexto');

        // ── 1. Verificar feature flag ─────────────────────────────────────────
        if (!featureFlags.IA_LLAMADOS_ENABLED) {
            return res.status(503).send({
                message: 'El servicio de generación de llamados con IA está temporalmente deshabilitado',
                codigoError: 'IA_SERVICE_DISABLED',
            });
        }

        const { hechos, nombre_trabajador, cargo, reincidencia } = req.body;

        // ── 2. Validar campos requeridos ──────────────────────────────────────
        if (!hechos) {
            return res.status(400).send({ message: 'El campo hechos es requerido' });
        }
        if (hechos.length < 20) {
            return res.status(400).send({ message: 'Los hechos deben tener al menos 20 caracteres' });
        }

        const validacion = validarTextoCoherente(hechos);
        if (!validacion.valido) {
            return res.status(400).send({
                message: `Texto inválido: ${validacion.razon}. Por favor, describe los hechos de manera clara y coherente.`,
            });
        }

        console.log(`[ia-llamados] Trabajador: ${nombre_trabajador || 'sin nombre'} | Cargo: ${cargo || 'sin cargo'}`);
        console.log(`[ia-llamados] Hechos (primeros 80 chars): ${hechos.substring(0, 80)}`);

        // ── 3. Llamar a FastAPI v2 ─────────────────────────────────────────────
        console.log(`[ia-llamados] Llamando FastAPI en: ${IA_API_URL}/generar-desde-texto`);

        const response = await axios.post(`${IA_API_URL}/generar-desde-texto`, {
            hechos:           hechos,
            nombre_trabajador: nombre_trabajador || 'Trabajador',
            cargo:             cargo             || 'Empleado',
            reincidencia:      reincidencia      || false,
        }, { timeout: IA_TIMEOUT });

        console.log(`[ia-llamados] Respuesta FastAPI — success: ${response.data.success}`);

        if (!response.data.success) {
            return res.status(500).send({
                message: response.data.error || 'Error al generar el texto',
            });
        }

        // ── 4. Guardar métricas si está habilitado ─────────────────────────────
        if (featureFlags.METRICS_ENABLED) {
            try {
                const idUsuario = Number(req?.user?.id ?? req?.user?.sub ?? 0);
                await IAFeedback.create({
                    ID_USUARIO:          idUsuario,
                    TIPO_EVENTO:         'LLAMADO_ATENCION',
                    TEXTO_ENTRADA:       hechos,
                    TEXTO_GENERADO:      response.data.documento,
                    CATEGORIA_DETECTADA: response.data.clasificacion?.tipo_evento     || null,
                    SEVERIDAD_DETECTADA: response.data.clasificacion?.medida_disciplinaria || null,
                    FECHA_REGISTRO:      moment.utc(
                        moment().tz('America/Guayaquil').format('YYYY-MM-DD HH:mm:ss')
                    ).toDate(),
                });
                console.log('[ia-llamados] Métricas guardadas en IA_FEEDBACK');
            } catch (metricsError) {
                // No fallar el endpoint por error en métricas
                console.error('[ia-llamados] Error al guardar métricas:', metricsError.message);
            }
        }

        // ── 5. Retornar respuesta al frontend ──────────────────────────────────
        console.log('[ia-llamados] Documento generado, enviando al frontend');
        return res.status(200).send({
            success:       true,
            documento:     response.data.documento,
            clasificacion: response.data.clasificacion,
            metadata:      response.data.metadata,
        });

    } catch (err) {
        console.error('[ia-llamados] Error en generarTextoIA:', err.message);

        if (err.code === 'ECONNREFUSED') {
            return res.status(503).send({
                message: `Servicio de IA no disponible. Asegúrese de que FastAPI esté ejecutándose en ${IA_API_URL}`,
            });
        }
        if (err.code === 'ETIMEDOUT' || err.code === 'ECONNABORTED') {
            return res.status(504).send({
                message: 'El servicio de IA tardó demasiado en responder. Intente nuevamente.',
            });
        }

        return res.status(500).send({
            message: 'Error al comunicarse con el servicio de IA: ' + err.message,
        });
    }
}


// ─────────────────────────────────────────────────────────────────────────────
// ENDPOINT: Verificar estado del servicio de IA
// ─────────────────────────────────────────────────────────────────────────────

async function verificarEstadoIA(req, res) {
    try {
        const response = await axios.get(`${IA_API_URL}/health`, { timeout: 5000 });
        return res.status(200).send({
            data:    response.data,
            message: 'Servicio de IA disponible',
        });
    } catch (err) {
        console.error('[ia-llamados] Servicio IA no disponible:', err.message);
        return res.status(503).send({
            message: 'Servicio de IA no disponible',
            error:   err.message,
        });
    }
}


// ─────────────────────────────────────────────────────────────────────────────
// ENDPOINT: Registrar feedback del usuario sobre el texto generado
// ─────────────────────────────────────────────────────────────────────────────

async function registrarFeedback(req, res) {
    try {
        const { idFeedback, calificacion, feedbackTexto, fueUsado } = req.body;

        if (!idFeedback) {
            return res.status(400).send({ message: 'El ID de feedback es requerido' });
        }
        if (calificacion && (calificacion < 1 || calificacion > 5)) {
            return res.status(400).send({ message: 'La calificación debe estar entre 1 y 5' });
        }

        const updateData = {};
        if (calificacion !== undefined)  updateData.CALIFICACION   = calificacion;
        if (feedbackTexto)               updateData.FEEDBACK_TEXTO = feedbackTexto;
        if (fueUsado !== undefined)      updateData.FUE_USADO      = fueUsado;

        const [updated] = await IAFeedback.update(updateData, {
            where: { ID_FEEDBACK: idFeedback },
        });

        if (updated) {
            return res.status(200).send({
                message: 'Feedback registrado exitosamente',
                data:    { idFeedback, ...updateData },
            });
        }
        return res.status(404).send({ message: 'Feedback no encontrado' });

    } catch (err) {
        console.error('[ia-llamados] Error en registrarFeedback:', err.message);
        return res.status(500).send({ message: 'Error al registrar feedback: ' + err.message });
    }
}


// ─────────────────────────────────────────────────────────────────────────────
// ENDPOINT: Obtener métricas de precisión del módulo IA
// ─────────────────────────────────────────────────────────────────────────────

async function obtenerMetricas(req, res) {
    try {
        if (!featureFlags.METRICS_ENABLED) {
            return res.status(503).send({ message: 'Las métricas están deshabilitadas' });
        }

        const { fechaInicio, fechaFin } = req.query;
        const where = {};
        if (fechaInicio && fechaFin) {
            where.FECHA_REGISTRO = { [Op.between]: [fechaInicio, fechaFin] };
        }

        const feedbacks = await IAFeedback.findAll({
            where,
            attributes: ['CALIFICACION', 'FUE_USADO', 'CATEGORIA_DETECTADA', 'SEVERIDAD_DETECTADA'],
            raw: true,
        });

        const metricas = {
            total:  feedbacks.length,
            usados: feedbacks.filter(f => f.FUE_USADO).length,
            promedioCalificacion: feedbacks.filter(f => f.CALIFICACION)
                .reduce((sum, f) => sum + f.CALIFICACION, 0) /
                (feedbacks.filter(f => f.CALIFICACION).length || 1),
            distribucionCalificaciones: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
            categorias: {},
        };

        for (const f of feedbacks) {
            if (f.CALIFICACION) metricas.distribucionCalificaciones[f.CALIFICACION]++;
            if (f.CATEGORIA_DETECTADA) {
                metricas.categorias[f.CATEGORIA_DETECTADA] =
                    (metricas.categorias[f.CATEGORIA_DETECTADA] || 0) + 1;
            }
        }

        return res.status(200).send({
            data:    metricas,
            message: 'Métricas obtenidas exitosamente',
        });

    } catch (err) {
        console.error('[ia-llamados] Error en obtenerMetricas:', err.message);
        return res.status(500).send({ message: 'Error al obtener métricas: ' + err.message });
    }
}


module.exports = {
    generarTextoIA,
    verificarEstadoIA,
    registrarFeedback,
    obtenerMetricas,
};
