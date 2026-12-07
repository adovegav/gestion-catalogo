# CatálogoPro — Sistema de Gestión de Categorías y Productos

Proyecto Full Stack desarrollado con arquitectura desacoplada: **dos proyectos independientes** (`backend` y `frontend`) que se comunican mediante peticiones **REST API** en formato JSON con autenticación **JWT** y persistencia relacional en **PostgreSQL**.

---

## Arquitectura del Proyecto

```text
gestion-catalogo/
├── backend/          # API REST (Node.js + Express + PostgreSQL + JWT + CORS)
├── frontend/         # SPA React (Vite + HTML5 semántico + CSS3 Grid/Flexbox + Fetch API)
├── README.md         # Guía general de instalación, configuración y ejecución
└── GUION_VIDEO.md    # Guion paso a paso para grabar el video demostrativo
```

### Requisitos previos
- **Node.js** `v18.12.0` o superior (incluye `npm` `8.x` o superior).
- **PostgreSQL** `15` o `18` (en ejecución en `localhost:5432` o servidor accesible).
- **Git** para el control de versiones.
- Navegador web moderno (Chrome, Edge, Firefox).

---

## 1. Instalación y Configuración del Backend (`backend/`)

1. Abrir una terminal y ubicarse en la carpeta `backend`:
   ```bash
   cd backend
   ```
2. Instalar las dependencias definidas en `package.json`:
   ```bash
   npm install
   ```
   **Paquetes instalados:**
   - `express`: servidor web y enrutamiento REST.
   - `cors`: habilitación de peticiones Cross-Origin desde el Frontend.
   - `dotenv`: carga de variables de entorno desde `.env`.
   - `bcryptjs`: encriptación segura de contraseñas.
   - `jsonwebtoken`: emisión y verificación de tokens JWT.
   - `pg`: cliente oficial de **PostgreSQL** (`node-postgres`) con pool de conexiones.
   - `nodemon` *(dev)*: reinicio automático en desarrollo.

3. Crear el archivo de variables de entorno `.env` a partir de `.env.example`:
   - En **Windows (PowerShell)**:
     ```powershell
     Copy-Item .env.example .env
     ```
   - En **Linux / macOS / Git Bash**:
     ```bash
     cp .env.example .env
     ```
   Contenido de `.env`:
   ```env
   PORT=4000
   JWT_SECRET=clave_secreta_catalogo_2026_cambiar_en_produccion
   JWT_EXPIRES_IN=8h
   CORS_ORIGIN=http://localhost:5173

   PG_HOST=localhost
   PG_PORT=5432
   PG_USER=postgres
   PG_PASSWORD=postgres
   PG_DATABASE=catalogo_db
   ```
   > También puedes consultar el esquema SQL de referencia en `backend/database/schema.sql`.

4. Ejecutar el servidor Backend:
   - Modo producción / estándar:
     ```bash
     npm start
     ```
   - Modo desarrollo (recarga automática):
     ```bash
     npm run dev
     ```
   El servidor quedará escuchando en `http://localhost:4000`.
   > Al iniciar por primera vez, si la base de datos `catalogo_db` no existe, el Backend la crea automáticamente en PostgreSQL junto con las tablas (`users`, `categories`, `products`) y los datos iniciales de demostración.

---

## 2. Instalación y Configuración del Frontend (`frontend/`)

1. Abrir una **segunda terminal** y ubicarse en la carpeta `frontend`:
   ```bash
   cd frontend
   ```
2. Instalar las dependencias:
   ```bash
   npm install
   ```
   **Paquetes instalados:**
   - `react` y `react-dom`: librería de interfaz de usuario.
   - `react-router-dom`: enrutamiento SPA y rutas protegidas.
   - `vite` y `@vitejs/plugin-react` *(dev)*: servidor de desarrollo y empaquetador.

3. Crear el archivo de variables de entorno `.env` a partir de `.env.example`:
   - En **Windows (PowerShell)**:
     ```powershell
     Copy-Item .env.example .env
     ```
   - En **Linux / macOS / Git Bash**:
     ```bash
     cp .env.example .env
     ```
   Contenido de `.env`:
   ```env
   VITE_API_URL=http://localhost:4000/api
   ```

4. Ejecutar el servidor de desarrollo Frontend:
   ```bash
   npm run dev
   ```
   Abrir en el navegador la URL indicada: `http://localhost:5173`.

---

## 3. Credenciales de Acceso Precargadas

| Rol | Correo electrónico | Contraseña | Permisos |
| :--- | :--- | :--- | :--- |
| **Administrador** (`admin`) | `admin@catalogo.com` | `admin123` | Lectura y CRUD completo (crear, editar, eliminar) |
| **Consulta** (`viewer`) | `usuario@catalogo.com` | `usuario123` | Solo lectura (demuestra autorización por roles) |

También puedes registrar una nueva cuenta desde la pantalla de Login.

---

## 4. Endpoints de la API REST (14 rutas)

Todas las rutas (excepto `/api/health`, `/api/auth/login` y `/api/auth/register`) requieren el encabezado `Authorization: Bearer <token>`. Las operaciones `POST`, `PUT` y `DELETE` de categorías y productos además requieren rol `admin`.

### Autenticación y Salud
- `GET /api/health` — Estado del servicio.
- `POST /api/auth/login` — Inicio de sesión y emisión de JWT.
- `POST /api/auth/register` — Registro de nuevo usuario.
- `GET /api/auth/me` — Perfil del usuario autenticado.

### Dashboard
- `GET /api/dashboard` — Estadísticas generales, distribución por categoría, stock bajo y últimos productos.

### Categorías (Recurso Padre)
- `GET /api/categories` — Listar categorías (soporta `?search=`).
- `GET /api/categories/:id` — Obtener una categoría por ID y sus productos asociados.
- `POST /api/categories` — Crear una categoría.
- `PUT /api/categories/:id` — Actualizar una categoría por ID.
- `DELETE /api/categories/:id` — Eliminar una categoría (protegida si tiene productos asociados).

### Productos (Recurso Hijo relacionado con `category_id`)
- `GET /api/products` — Listar productos (soporta `?categoryId=` y `?search=`).
- `GET /api/products/:id` — Obtener un producto por ID.
- `POST /api/products` — Crear un producto asociado a una categoría.
- `PUT /api/products/:id` — Actualizar un producto por ID.
- `DELETE /api/products/:id` — Eliminar un producto por ID.

---

## 5. Pantallas del Frontend (6 pantallas mínimas)

1. **Login (`/login`)**: Autenticación y registro de usuarios con HTML5 y consumo de `/api/auth/login`.
2. **Dashboard (`/`)**: Indicadores clave (KPIs), distribución por categoría, alertas de stock bajo y últimos productos.
3. **Listado de Categorías (`/categorias`)**: Búsqueda, conteo de productos vinculados, acceso a creación, edición y eliminación.
4. **Formulario de Categoría (`/categorias/nueva` y `/categorias/:id/editar`)**: Creación y edición de categorías.
5. **Listado de Productos (`/productos`)**: Búsqueda, filtro por categoría padre, visualización de SKU, precio, stock y acciones CRUD.
6. **Formulario de Producto (`/productos/nuevo` y `/productos/:id/editar`)**: Creación y edición de productos seleccionando su categoría relacionada.

---

## 6. Control de Versiones (Git y GitHub)

El repositorio maneja flujo de ramas:
- `main`: versión estable de producción.
- `develop`: rama de integración continua.
- `feature/backend-api` y `feature/frontend-ui`: ramas de desarrollo de funcionalidades.

Para subir el repositorio local a tu repositorio en GitHub:
```bash
git remote add origin https://github.com/TU_USUARIO/TU_REPOSITORIO.git
git push -u origin --all
```
