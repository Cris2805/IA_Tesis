export const environment = {
    // URL relativa: Angular proxy reenvía /api/* → http://localhost:3978/api/*
    // Esto evita peticiones cross-origin (CORS) y el error "status: 0 Unknown Error".
    // Para producción, descomentar la línea de la URL absoluta correspondiente.
    apiUrl: "/api/",
    imagenUrl: "http://localhost:3978/",
    //apiUrl: "https://pcasyncconnect.apipcacompany.com/api/",
    //imagenUrl: "https://pcasyncconnect.apipcacompany.com/api/",
    mensajeError: "Error de conexión, inténtelo más tarde",
    n8nWebhookGerente: "_URL_WEBHOOK_N8N",
};