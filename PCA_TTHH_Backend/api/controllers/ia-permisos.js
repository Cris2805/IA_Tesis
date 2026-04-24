'use strict';

/**
 * Controlador Node.js — Módulo IA Permisos
 * ==========================================
 * CRISP-DM Fase 6: Deployment
 *
 * Arquitectura: Angular → Node.js → FastAPI v2 → Node.js → BD → Angular
 *
 * Este controlador:
 *   1. Recibe la solicitud del frontend (Angular)
 *   2. Consulta la BD para obtener el contexto laboral del trabajador
 *      (asistencias, atrasos, faltas, permisos de los últimos 30/90 días)
 *   3. Llama al endpoint /permisos/analizar-solicitud de FastAPI v2
 *   4. Guarda el resultado en IA_PERMISO_SUGERENCIA
 *   5. Devuelve la sugerencia completa al frontend
 *
 * NOTA: La lógica de IA (modelo, features, clasificación) NO se toca.
 * Solo se adaptan las consultas a BD del sistema nuevo usando queries separadas
 * en lugar de includes con asociaciones (más robusto y sin riesgo de romper
 * las asociaciones ya definidas en el sistema en producción).
 */

const axios        = require('axios');
const featureFlags = require('../config/featureFlags');
const IAPermisoSug = require('../models/ia_permiso_sugerencia');
const Permiso      = require('../models/permiso');
const Asistencia   = require('../models/asistencia');
const { Op }       = require('sequelize');

// Carga Tipo_Permiso para que se registre la asociación Permiso.belongsTo(Tipo_Permiso)
const Tipo_Permiso = require('../models/tipo_permiso');

const IA_API_URL = featureFlags.IA_SERVICE_URL;
const IA_TIMEOUT = featureFlags.IA_SERVICE_TIMEOUT;


// ─────────────────────────────────────────────────────────────────────────────
// HELPER: Generar análisis de patrón de asistencia del mes actual
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Analiza cronológicamente las entradas del mes actual y genera un texto
 * prudente que describe el patrón de atrasos según la cantidad de datos.
 *
 * Reglas de negocio:
 *  - Hora base de entrada: 08:00 (atraso si ENTRADA > '08:00')
 *  - Si <3 registros: indicar que no hay suficiente recurrencia
 *  - Si atrasos son 0: comportamiento puntual
 *  - Si 1 atraso aislado: no hay patrón
 *  - Si varios atrasos: analizar porcentaje y tendencia cronológica
 *  - No exagerar conclusiones — sistema en fase inicial
 */
function _generarAnalisisPatronMesActual(entradasOrdenadas) {
    const total     = entradasOrdenadas.length;
    const conAtraso = entradasOrdenadas.filter(e => e.esAtraso);
    const numAtrasos = conAtraso.length;

    const ahora = new Date();
    const nombreMes = ahora.toLocaleString('es-ES', { month: 'long' });
    const anio      = ahora.getFullYear();
    const periodoRef = `${nombreMes} ${anio}`;

    if (total === 0) {
        return (
            `No se han registrado asistencias de entrada en ${periodoRef}. ` +
            `No es posible determinar un patrón de comportamiento con los datos disponibles del mes.`
        );
    }

    if (total < 3) {
        return (
            `En ${periodoRef} se cuenta con ${total} registro(s) de asistencia de entrada, ` +
            `lo cual no es suficiente para identificar un patrón consistente. ` +
            `El sistema no puede emitir una conclusión sólida con esta cantidad de datos.`
        );
    }

    if (numAtrasos === 0) {
        return (
            `En ${periodoRef}, con ${total} día(s) de asistencia registrados, ` +
            `no se detectan atrasos (hora base de referencia: 08:00). ` +
            `El comportamiento de puntualidad es satisfactorio en el período analizado.`
        );
    }

    if (numAtrasos === 1) {
        const d = conAtraso[0];
        return (
            `En ${periodoRef} se registra un atraso aislado el ${d.fecha} ` +
            `(ingreso: ${d.hora}) sobre ${total} día(s) de asistencia. ` +
            `No existe recurrencia que permita establecer un patrón definitivo.`
        );
    }

    // Múltiples atrasos: analizar porcentaje y tendencia cronológica
    const pctAtrasos = (numAtrasos / total) * 100;

    let tendencia = '';
    if (entradasOrdenadas.length >= 4) {
        const mitad           = Math.floor(entradasOrdenadas.length / 2);
        const atrasosPrimera  = entradasOrdenadas.slice(0, mitad).filter(e => e.esAtraso).length;
        const atrasosSegunda  = entradasOrdenadas.slice(mitad).filter(e => e.esAtraso).length;
        if (atrasosSegunda > atrasosPrimera) {
            tendencia = ' Los atrasos se incrementan hacia la segunda parte del mes.';
        } else if (atrasosSegunda < atrasosPrimera) {
            tendencia = ' Los atrasos disminuyen en la segunda parte del mes.';
        } else {
            tendencia = ' Los atrasos se distribuyen de forma uniforme a lo largo del mes.';
        }
    }

    if (pctAtrasos >= 60) {
        return (
            `En ${periodoRef} se observa recurrencia de atrasos: ${numAtrasos} de ${total} ` +
            `día(s) de asistencia presentan ingreso posterior a las 08:00 ` +
            `(${pctAtrasos.toFixed(0)}%).${tendencia} ` +
            `Este patrón es significativo, aunque el sistema se encuentra en fase inicial y los datos son del mes en curso.`
        );
    }

    if (pctAtrasos >= 30) {
        return (
            `En ${periodoRef} se registran ${numAtrasos} atraso(s) sobre ` +
            `${total} día(s) de asistencia (${pctAtrasos.toFixed(0)}%).${tendencia} ` +
            `Las asistencias son irregulares, aunque con la información disponible del mes ` +
            `no es posible establecer un patrón definitivo.`
        );
    }

    return (
        `En ${periodoRef} se registran ${numAtrasos} atraso(s) esporádico(s) sobre ` +
        `${total} día(s) de asistencia (${pctAtrasos.toFixed(0)}%). ` +
        `Las llegadas tardías no aparecen de forma recurrente en el período analizado.`
    );
}


// ─────────────────────────────────────────────────────────────────────────────
// HELPER: Calcular contexto laboral del trabajador desde la BD
// Solo considera asistencias del mes actual (no los últimos 30 días).
// ─────────────────────────────────────────────────────────────────────────────

async function _calcularContextoLaboral(idUsuario) {
    const _toDateOnly = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const _contarDiasHabiles = (inicio, fin) => {
        if (!inicio || !fin || inicio > fin) return 0;
        let count = 0;
        const cursor = new Date(inicio);
        while (cursor <= fin) {
            const day = cursor.getDay(); // 0=domingo, 6=sábado
            if (day !== 0 && day !== 6) count++;
            cursor.setDate(cursor.getDate() + 1);
        }
        return count;
    };

    const ahora = new Date();

    // Inicio del mes actual (día 1, hora 00:00)
    const inicioMesActual = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
    const inicioMesStr    = inicioMesActual.toISOString().split('T')[0];

    // Para permisos previos se mantiene la ventana de 90 días
    const hace90    = new Date(ahora); hace90.setDate(ahora.getDate() - 90);
    const hace90Str = hace90.toISOString().split('T')[0];

    console.log(`[ia-permisos][contexto] Usuario ${idUsuario}: analizando mes actual desde ${inicioMesStr}`);

    // ── Asistencias del mes actual ─────────────────────────────────────────
    let asistencia_mes = 0;
    let atrasos_mes    = 0;
    const entradasOrdenadas = []; // Para análisis cronológico de patrón

    try {
        const asistencias = await Asistencia.findAll({
            where: {
                ID_USUARIO:     idUsuario,
                ESTADO:         { [Op.in]: [true, 1] },
                FECHA_REGISTRO: { [Op.gte]: inicioMesStr },
            },
            raw: true,
        });

        console.log(`[ia-permisos][contexto] Usuario ${idUsuario}: ${asistencias.length} registros en el mes actual`);

        if (asistencias.length > 0) {
            asistencias.slice(0, 3).forEach(a => {
                console.log(`[ia-permisos][contexto]   TIPO="${a.TIPO_MARCACION}" FECHA="${a.FECHA_REGISTRO}"`);
            });
        }

        const diasPresentes = new Set();
        const diasConAtraso = new Set();

        for (const a of asistencias) {
            if (!a.FECHA_REGISTRO) continue;
            const fechaStr = String(a.FECHA_REGISTRO);
            const tipo     = String(a.TIPO_MARCACION || '').toUpperCase().trim();

            if (tipo === 'ENTRADA') {
                const fecha   = fechaStr.substring(0, 10);
                const horaStr = fechaStr.length >= 16 ? fechaStr.substring(11, 16) : '00:00';
                const esAtraso = horaStr > '08:00';

                diasPresentes.add(fecha);
                if (esAtraso) diasConAtraso.add(fecha);

                // Acumular para análisis cronológico (sin duplicados por día)
                if (!entradasOrdenadas.find(e => e.fecha === fecha)) {
                    entradasOrdenadas.push({ fecha, hora: horaStr, esAtraso });
                }
            }
        }

        // Ordenar cronológicamente para análisis de tendencia
        entradasOrdenadas.sort((a, b) => a.fecha.localeCompare(b.fecha));

        asistencia_mes = diasPresentes.size;
        atrasos_mes    = diasConAtraso.size;

        console.log(`[ia-permisos][contexto] Usuario ${idUsuario}: asistencia_mes=${asistencia_mes}, atrasos_mes=${atrasos_mes}`);

    } catch (err) {
        console.warn('[ia-permisos] No se pudo calcular asistencia del mes actual:', err.message);
    }

    // ── Análisis de patrón de asistencia (texto prudente) ──────────────────
    const analisis_asistencia_mes = _generarAnalisisPatronMesActual(entradasOrdenadas);
    console.log(`[ia-permisos][contexto] Análisis patrón: ${analisis_asistencia_mes.substring(0, 80)}...`);

    // ── Permisos previos últimos 90 días ───────────────────────────────────
    let permisos_90 = 0;
    let permisos_mes = 0;

    try {
        const permisosAnteriores = await Permiso.findAll({
            where: {
                ID_USUARIO:     idUsuario,
                FECHA_REGISTRO: { [Op.gte]: hace90Str },
                ESTADO:         { [Op.in]: [2, 3, 7, 8] }, // aprobados o finalizados
            },
            raw: true,
        });
        permisos_90 = permisosAnteriores.length;
        console.log(`[ia-permisos][contexto] Usuario ${idUsuario}: permisos_90=${permisos_90}`);

        const permisosDelMes = await Permiso.count({
            where: {
                ID_USUARIO:     idUsuario,
                FECHA_REGISTRO: { [Op.gte]: inicioMesStr },
                ESTADO:         { [Op.in]: [2, 3, 7, 8] },
            },
        });
        permisos_mes = permisosDelMes || 0;
        console.log(`[ia-permisos][contexto] Usuario ${idUsuario}: permisos_mes=${permisos_mes}`);
    } catch (err) {
        console.warn('[ia-permisos] No se pudo obtener permisos previos:', err.message);
    }

    // ── Faltas injustificadas estimadas en el mes actual ───────────────────
    let faltas_mes = 0;
    const diasHabilesReferencia = _contarDiasHabiles(inicioMesActual, _toDateOnly(ahora));

    if (asistencia_mes > 0) {
        faltas_mes = Math.max(0, diasHabilesReferencia - asistencia_mes - permisos_mes);
    } else {
        console.warn(`[ia-permisos][contexto] Usuario ${idUsuario}: sin registros en el mes — faltas_mes=0`);
    }

    const resultado = {
        asistencia_30dias:             Math.min(asistencia_mes, 31),
        atrasos_30dias:                atrasos_mes,
        faltas_injustificadas_30dias:  faltas_mes,
        permisos_previos_90dias:       permisos_90,
        dias_habiles_referencia:       diasHabilesReferencia,
        analisis_asistencia_mes:       analisis_asistencia_mes,
    };

    console.log(`[ia-permisos][contexto] Resultado final usuario ${idUsuario}:`, JSON.stringify({
        ...resultado,
        analisis_asistencia_mes: resultado.analisis_asistencia_mes.substring(0, 60) + '...',
    }));
    return resultado;
}


// ─────────────────────────────────────────────────────────────────────────────
// HELPER: Obtener datos del permiso con consultas separadas (sin includes)
// Evita problemas de asociaciones no definidas en el sistema nuevo.
// ─────────────────────────────────────────────────────────────────────────────

async function _obtenerDatosPermiso(idPermiso) {
    // 1. Permiso
    const permiso = await Permiso.findOne({
        where: { ID_PERMISO: idPermiso },
        raw: true,
    });
    if (!permiso) return null;

    // 2. Tipo de permiso
    let tipoPermisoDetalle = 'otros';
    try {
        const tipoRec = await Tipo_Permiso.findOne({
            where: { ID_TIPO_PERMISO: permiso.ID_TIPO_PERMISO },
            attributes: ['DETALLE_TIPO_PERMISO'],
            raw: true,
        });
        if (tipoRec) tipoPermisoDetalle = tipoRec.DETALLE_TIPO_PERMISO;
    } catch (e) {
        console.warn('[ia-permisos] No se pudo obtener tipo de permiso:', e.message);
    }

    // 3. Datos del usuario (nombres, apellidos)
    let nombreTrabajador = 'Trabajador';
    try {
        // Importación lazy para no crear dependencias circulares
        const Usuario = require('../models/usuario');
        const usuario = await Usuario.findOne({
            where:      { ID_USUARIO: permiso.ID_USUARIO },
            attributes: ['NOMBRES', 'APELLIDOS'],
            raw:        true,
        });
        if (usuario) {
            nombreTrabajador = `${usuario.NOMBRES || ''} ${usuario.APELLIDOS || ''}`.trim();
        }
    } catch (e) {
        console.warn('[ia-permisos] No se pudo obtener nombre de usuario:', e.message);
    }

    // 4. Cargo del trabajador desde historial activo
    let cargoDescripcion = 'Empleado';
    try {
        const Historial_Empresa = require('../models/historial_empresa');
        const historial = await Historial_Empresa.findOne({
            where:      { ID_USUARIO: permiso.ID_USUARIO, ESTADO: true },
            attributes: ['ID_CARGO'],
            raw:        true,
        });

        if (historial && historial.ID_CARGO) {
            const Cargo = require('../models/cargo');
            const cargo = await Cargo.findOne({
                where:      { ID_CARGO: historial.ID_CARGO },
                attributes: ['DESCRIPCION'],
                raw:        true,
            });
            if (cargo) cargoDescripcion = cargo.DESCRIPCION;
        }
    } catch (e) {
        console.warn('[ia-permisos] No se pudo obtener cargo del trabajador:', e.message);
    }

    return {
        permiso,
        tipoPermisoDetalle,
        nombreTrabajador,
        cargoDescripcion,
    };
}


// ─────────────────────────────────────────────────────────────────────────────
// HELPER: Normalizar tipo de permiso al vocabulario del clasificador ML
// ─────────────────────────────────────────────────────────────────────────────

function _normalizarTipoPermiso(detalle) {
    if (!detalle) return 'otros';
    const d = detalle.toLowerCase();

    if (d.includes('médic') || d.includes('medic') || d.includes('salud') || d.includes('enfer'))
        return 'medico';
    if (d.includes('matern') || d.includes('patern') || d.includes('familiar') || d.includes('nacim'))
        return 'familiar';
    if (d.includes('calami') || d.includes('fallecim') || d.includes('defunci'))
        return 'calamidad';
    if (d.includes('vacacion') || d.includes('vacac'))
        return 'vacaciones';
    if (d.includes('personal') || d.includes('particular'))
        return 'personal';

    return 'otros';
}


// ─────────────────────────────────────────────────────────────────────────────
// ENDPOINT PRINCIPAL: Analizar solicitud de permiso con IA
// ─────────────────────────────────────────────────────────────────────────────

/**
 * POST /api/ia/permisos/analizar/:idPermiso
 *
 * Analiza una solicitud de permiso usando el clasificador ML.
 * Requiere autenticación JWT.
 *
 * Body (opcional, permite sobreescribir valores calculados desde BD):
 *   {
 *     saldo_vacaciones?: number
 *     nombre_trabajador?: string
 *     cargo?: string
 *     asistencia_30dias?: number
 *     atrasos_30dias?: number
 *     faltas_injustificadas_30dias?: number
 *     permisos_previos_90dias?: number
 *   }
 */
async function analizarPermiso(req, res) {
    try {
        const idPermiso = parseInt(req.params.idPermiso, 10);
        console.log(`[ia-permisos] Request recibido — idPermiso=${idPermiso}`);

        if (isNaN(idPermiso) || idPermiso <= 0) {
            return res.status(400).send({ message: 'ID de permiso inválido' });
        }

        // ── 1. Obtener datos del permiso desde la BD ───────────────────────
        const datos = await _obtenerDatosPermiso(idPermiso);

        if (!datos) {
            return res.status(404).send({ message: 'Permiso no encontrado' });
        }

        const { permiso, tipoPermisoDetalle, nombreTrabajador, cargoDescripcion } = datos;
        const idUsuario = permiso.ID_USUARIO;

        console.log(`[ia-permisos] Permiso encontrado — ID_USUARIO=${idUsuario} | tipo="${tipoPermisoDetalle}"`);
        console.log(`[ia-permisos] Trabajador: ${nombreTrabajador} | Cargo: ${cargoDescripcion}`);

        // ── 2. Calcular contexto laboral del trabajador ────────────────────
        const contextoDB = await _calcularContextoLaboral(idUsuario);

        // ── 3. Construir payload — el body puede sobreescribir valores ─────
        const body = req.body || {};

        const tipoNorm = _normalizarTipoPermiso(tipoPermisoDetalle);

        // Calcular días solicitados
        let diasSolicitados = 1;
        if (permiso.FECHA_INICIO_PERMISO && permiso.FECHA_FIN_PERMISO) {
            const ini = new Date(permiso.FECHA_INICIO_PERMISO);
            const fin = new Date(permiso.FECHA_FIN_PERMISO);
            diasSolicitados = Math.max(1, Math.ceil((fin - ini) / (1000 * 60 * 60 * 24)) + 1);
        } else if (permiso.TIEMPO_SOLICITADO_HORAS) {
            diasSolicitados = Math.max(1, Math.ceil(permiso.TIEMPO_SOLICITADO_HORAS / 8));
        }

        // Calcular días de anticipación
        let anticipacionDias = 0;
        if (permiso.FECHA_REGISTRO && permiso.FECHA_INICIO_PERMISO) {
            const registro = new Date(permiso.FECHA_REGISTRO);
            const inicio   = new Date(permiso.FECHA_INICIO_PERMISO);
            anticipacionDias = Math.max(0, Math.floor((inicio - registro) / (1000 * 60 * 60 * 24)));
        }

        const payload = {
            tipo_permiso:                tipoNorm,
            dias_solicitados:            body.dias_solicitados    || diasSolicitados,
            anticipacion_dias:           body.anticipacion_dias   || anticipacionDias,
            tiene_documento:             !!permiso.EVIDENCIA,
            urgencia:                    body.urgencia            || 0,
            motivo:                      permiso.DETALLE_PERMISO  || null,
            asistencia_30dias:           body.asistencia_30dias   ?? contextoDB.asistencia_30dias,
            atrasos_30dias:              body.atrasos_30dias      ?? contextoDB.atrasos_30dias,
            faltas_injustificadas_30dias: body.faltas_injustificadas_30dias ?? contextoDB.faltas_injustificadas_30dias,
            permisos_previos_90dias:     body.permisos_previos_90dias ?? contextoDB.permisos_previos_90dias,
            dias_habiles_referencia:     body.dias_habiles_referencia ?? contextoDB.dias_habiles_referencia,
            saldo_vacaciones:            body.saldo_vacaciones    || 0,
            nombre_trabajador:           body.nombre_trabajador   || nombreTrabajador,
            cargo:                       body.cargo               || cargoDescripcion,
            id_permiso:                  idPermiso,
            id_usuario:                  idUsuario,
            // Análisis de patrón de asistencia del mes actual (texto prudente generado en Node.js)
            analisis_asistencia_mes:     contextoDB.analisis_asistencia_mes || null,
        };

        console.log('[ia-permisos] Datos enviados a FastAPI:', JSON.stringify(payload, null, 2));

        // ── 4. Llamar a FastAPI v2 ─────────────────────────────────────────
        const response = await axios.post(
            `${IA_API_URL}/permisos/analizar-solicitud`,
            payload,
            { timeout: IA_TIMEOUT }
        );

        const resultado = response.data;

        if (!resultado.success) {
            return res.status(500).send({
                message: 'El servicio de IA retornó un error',
                detalle: resultado.error,
            });
        }

        console.log(`[ia-permisos] Sugerencia recibida: ${resultado.sugerencia} | confianza: ${resultado.clasificacion?.confianza}`);

        // ── 5. Guardar en base de datos ────────────────────────────────────
        try {
            await IAPermisoSug.create({
                ID_PERMISO:         idPermiso,
                ID_USUARIO:         idUsuario,
                SUGERENCIA:         resultado.sugerencia,
                OBSERVACION:        resultado.observacion,
                CONFIANZA:          resultado.clasificacion?.confianza || null,
                TIPO_PERMISO:       tipoNorm,
                FEATURES_ENTRADA:   JSON.stringify(payload),
                NORMATIVA_APLICADA: JSON.stringify(resultado.normativa || []),
                INDICADORES:        JSON.stringify(resultado.indicadores || {}),
                FUE_UTILIZADA:      false,
                FECHA_ANALISIS:     new Date(),
            });
            console.log('[ia-permisos] Sugerencia guardada en IA_PERMISO_SUGERENCIA');
        } catch (dbErr) {
            // No fallar el endpoint por error de persistencia
            console.error('[ia-permisos] Error al guardar en BD:', dbErr.message);
            if (dbErr?.original?.sqlMessage) {
                console.error('[ia-permisos] SQL Message:', dbErr.original.sqlMessage);
            }
            if (dbErr?.errors?.length) {
                console.error('[ia-permisos] Validation errors:', dbErr.errors.map(e => e.message));
            }
        }

        // ── 6. Retornar al frontend ────────────────────────────────────────
        console.log('[ia-permisos] Enviando respuesta al frontend');
        return res.status(200).send({
            success:       true,
            sugerencia:    resultado.sugerencia,
            observacion:   resultado.observacion,
            clasificacion: resultado.clasificacion,
            normativa:     resultado.normativa,
            indicadores:   resultado.indicadores,
            metadata:      resultado.metadata,
            contexto: {
                tipo_permiso:                tipoNorm,
                dias_solicitados:            payload.dias_solicitados,
                anticipacion_dias:           payload.anticipacion_dias,
                tiene_documento:             payload.tiene_documento,
                asistencia_30dias:           payload.asistencia_30dias,
                atrasos_30dias:              payload.atrasos_30dias,
                faltas_injustificadas_30dias: payload.faltas_injustificadas_30dias,
                permisos_previos_90dias:     payload.permisos_previos_90dias,
                dias_habiles_referencia:     payload.dias_habiles_referencia,
                saldo_vacaciones:            payload.saldo_vacaciones,
            },
        });

    } catch (err) {
        console.error('[ia-permisos] Error en analizarPermiso:', err.message);

        if (err.code === 'ECONNREFUSED') {
            return res.status(503).send({
                message: `Servicio de IA no disponible. Verifique que FastAPI esté corriendo en ${IA_API_URL}`,
            });
        }
        if (err.code === 'ETIMEDOUT' || err.code === 'ECONNABORTED') {
            return res.status(504).send({
                message: 'El servicio de IA tardó demasiado en responder.',
            });
        }

        return res.status(500).send({
            message: err.name || 'Error interno',
            detalle: err.message,
        });
    }
}


// ─────────────────────────────────────────────────────────────────────────────
// ENDPOINT: Verificar estado del servicio de IA para permisos
// ─────────────────────────────────────────────────────────────────────────────

async function verificarEstadoIA(req, res) {
    try {
        const response = await axios.get(`${IA_API_URL}/permisos/health`, { timeout: 5000 });
        return res.status(200).send({
            data:    response.data,
            message: 'Servicio de permisos IA disponible',
        });
    } catch (err) {
        return res.status(503).send({
            message: 'Servicio de permisos IA no disponible',
            error:   err.message,
        });
    }
}


// ─────────────────────────────────────────────────────────────────────────────
// ENDPOINT: Registrar feedback de TTHH sobre la sugerencia IA
// ─────────────────────────────────────────────────────────────────────────────

async function registrarFeedback(req, res) {
    try {
        const { idSugerencia, fueUtilizada, calificacion, decisionTTHH } = req.body;

        if (!idSugerencia) {
            return res.status(400).send({ message: 'idSugerencia es requerido' });
        }

        const updateData = { FUE_UTILIZADA: !!fueUtilizada };
        if (calificacion !== undefined) updateData.CALIFICACION  = calificacion;
        if (decisionTTHH)              updateData.DECISION_TTHH = decisionTTHH;

        const [updated] = await IAPermisoSug.update(
            updateData,
            { where: { ID_SUGERENCIA: idSugerencia } }
        );

        if (updated) {
            return res.status(200).send({ message: 'Feedback registrado exitosamente' });
        }
        return res.status(404).send({ message: 'Sugerencia no encontrada' });

    } catch (err) {
        console.error('[ia-permisos] Error en registrarFeedback:', err.message);
        return res.status(500).send({ message: err.message });
    }
}


module.exports = {
    analizarPermiso,
    verificarEstadoIA,
    registrarFeedback,
};
