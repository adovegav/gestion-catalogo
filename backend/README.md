# Backend — API REST CatálogoPro

API REST independiente desarrollada con **Node.js**, **Express**, **PostgreSQL (`pg`)**, **JWT** y **CORS** para administrar **Categorías** y **Productos**.

## Instalación y ejecución

```bash
npm install
Copy-Item .env.example .env   # En Linux/macOS: cp .env.example .env
npm start                     # o npm run dev para desarrollo
```

El servidor corre por defecto en `http://localhost:4000`, crea automáticamente la base de datos `catalogo_db` en PostgreSQL (si aún no existe) junto con sus tablas y datos iniciales.

## Variables de entorno

- `PORT`: Puerto del servidor (default `4000`).
- `JWT_SECRET`: Clave secreta para firmar tokens JWT.
- `JWT_EXPIRES_IN`: Vigencia del token (default `8h`).
- `CORS_ORIGIN`: Origen permitido del frontend (default `http://localhost:5173`).
- `PG_HOST`: Host de PostgreSQL (default `localhost`).
- `PG_PORT`: Puerto de PostgreSQL (default `5432`).
- `PG_USER`: Usuario de PostgreSQL (default `postgres`).
- `PG_PASSWORD`: Contraseña de PostgreSQL (default `postgres`).
- `PG_DATABASE`: Base de datos PostgreSQL (default `catalogo_db`).
