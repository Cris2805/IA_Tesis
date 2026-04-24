/**
 * Feature Flags — Sistema PCA TTHH
 * Permite habilitar/deshabilitar módulos de IA sin tocar código
 */

module.exports = {
    // Módulo IA: Llamados de Atención
    IA_LLAMADOS_ENABLED: process.env.IA_LLAMADOS_ENABLED !== 'false',

    // Detección de PII (deshabilitado en sistema nuevo — sin dependencia extra)
    PII_DETECTION_ENABLED: false,

    // Registro de métricas en BD
    METRICS_ENABLED: process.env.METRICS_ENABLED !== 'false',

    // URL del servicio FastAPI v2 (puerto 8000)
    IA_SERVICE_URL: process.env.IA_SERVICE_URL || 'http://localhost:8000',

    // Timeout del servicio IA en ms
    IA_SERVICE_TIMEOUT: parseInt(process.env.IA_SERVICE_TIMEOUT) || 60000,
};
