# PCA TALENT — Sistema de Gestión de Talento Humano con IA

Sistema web desarrollado como proyecto de tesis para la gestión integral del talento humano, incorporando inteligencia artificial con aprendizaje automático para análisis de asistencia, permisos y generación automatizada de documentos.

---

## Arquitectura general

```
Angular (4200)  →  Node.js Express (3978)  →  FastAPI Python (8000)
                         ↓
                    MySQL Database
```

| Módulo           | Tecnología                     | Puerto |
|------------------|-------------------------------|--------|
| Frontend         | Angular 15 + Tailwind CSS      | 4200   |
| Backend API      | Node.js + Express + Sequelize  | 3978   |
| Microservicio IA | FastAPI + scikit-learn         | 8000   |
| Base de datos    | MySQL                          | 3306   |

---

## Tecnologías usadas

**Frontend**
- Angular 15
- Tailwind CSS
- TypeScript

**Backend**
- Node.js + Express
- Sequelize ORM + MySQL2
- JWT (autenticación)
- Nodemailer (notificaciones)
- Multer (carga de archivos)

**Microservicio IA**
- Python 3.10+
- FastAPI + Uvicorn
- scikit-learn (Decision Tree / Random Forest)
- Pandas + NumPy
- Pydantic

---

## Estructura del proyecto

```
PCA_TTHH_Backend/
├── DB/                            # Scripts SQL de estructura
│   ├── crebas.sql                 # Creación completa de la BD
│   ├── migracion_matrices_rrhh.sql
│   └── migracion_tipo_salida.sql
├── diagramas_tesis/               # Diagramas HTML del sistema
├── ia-service/                    # Microservicio de Inteligencia Artificial
│   ├── v2/                        # Versión en producción (clasificación ML)
│   │   ├── app_v2.py              # Punto de entrada FastAPI
│   │   ├── router_permisos.py     # Análisis de permisos
│   │   ├── datos/                 # Datasets de entrenamiento (.csv)
│   │   ├── modelos/               # Modelos entrenados (.pkl)
│   │   ├── motor/                 # Motor de normativas y redacción
│   │   └── requirements.txt
│   └── notebooks/                 # Notebooks de entrenamiento ML
├── PCA_TTHH_Backend/              # Backend Node.js (API REST)
│   └── api/
│       ├── index.js               # Punto de entrada del servidor
│       ├── config/                # Feature flags (URL servicio IA, etc.)
│       ├── controllers/           # Lógica de negocio
│       ├── models/                # Modelos Sequelize
│       ├── routes/                # Rutas de la API
│       ├── middleware/            # Autenticación JWT
│       ├── services/              # JWT, email
│       ├── libs/                  # Configuración Multer
│       ├── database/db.js         # Conexión MySQL (leer .env)
│       └── package.json
└── PCA_TTHH_Frontend/             # Frontend Angular
    └── angular-tailwind-main/
        ├── src/
        ├── angular.json
        └── package.json
```

---

## Instalación y ejecución local

### Requisitos previos
- Node.js v18+
- Python 3.10+
- MySQL 8.0+

---

### 1. Base de datos

```sql
CREATE DATABASE DB_TTHH_Tesis;
```

```bash
mysql -u root -p DB_TTHH_Tesis < DB/crebas.sql
mysql -u root -p DB_TTHH_Tesis < DB/migracion_matrices_rrhh.sql
mysql -u root -p DB_TTHH_Tesis < DB/migracion_tipo_salida.sql
```

---

### 2. Backend Node.js

```bash
cd PCA_TTHH_Backend/api
npm install
```

Copiar y configurar variables de entorno:

```bash
copy .env.example .env
```

Editar `.env` con los datos de tu base de datos local, luego:

```bash
npm start
# Servidor en http://localhost:3978
```

---

### 3. Microservicio IA (v2)

```bash
cd ia-service/v2

python -m venv .venv

# Windows:
.venv\Scripts\activate

pip install -r requirements.txt

uvicorn app_v2:app --host 0.0.0.0 --port 8000 --reload
# Servicio en http://localhost:8000
```

---

### 4. Frontend Angular

```bash
cd PCA_TTHH_Frontend/angular-tailwind-main
npm install
ng serve
# Aplicación en http://localhost:4200
```

---

## Variables de entorno

Ver archivo `.env.example` en `PCA_TTHH_Backend/api/` para la configuración completa.

Variables principales del backend:

| Variable        | Descripción                          |
|-----------------|--------------------------------------|
| `DB_HOST`       | Host de MySQL (ej: `localhost`)      |
| `DB_NAME`       | Nombre de la base de datos           |
| `DB_USER`       | Usuario de MySQL                     |
| `DB_PASSWORD`   | Contraseña de MySQL                  |
| `JWT_SECRET`    | Clave secreta para tokens JWT        |
| `MAIL_USER`     | Correo para notificaciones           |
| `MAIL_PASS`     | Contraseña del correo                |
| `IA_SERVICE_URL`| URL del microservicio IA             |

---

## Rutas IA principales

| Método | Ruta                              | Descripción                   |
|--------|-----------------------------------|-------------------------------|
| POST   | `/api/ia/generarTexto`            | Generar llamado de atención   |
| POST   | `/api/ia/permisos/analizar/:id`   | Analizar solicitud de permiso |
| GET    | `/api/ia/estado`                  | Estado del servicio IA        |
| GET    | `/api/ia/permisos/estado`         | Estado del módulo permisos    |

---

## Autores

- **[Tu nombre completo]** — Backend e IA
- **[Nombre de tu compañero]** — Frontend

**Universidad:** [Nombre de la universidad]  
**Carrera:** [Nombre de la carrera]  
**Período:** 2025 – 2026
