# Guion para el Video Demostrativo

Este guion cubre todos los puntos solicitados en la rúbrica para tu grabación de pantalla (duración sugerida: **5 a 7 minutos**).

---

## 1. Introducción y Estructura (0:00 - 0:45)
- Muestra la carpeta raíz `gestion-catalogo` y explica que consta de **dos proyectos independientes**: `backend/` (Node.js + Express + PostgreSQL) y `frontend/` (React + Vite).
- Muestra brevemente el repositorio Git (`git branch -a` y `git log --oneline`) destacando las ramas `main`, `develop`, `feature/backend-api`, `feature/frontend-ui` y los commits realizados.

## 2. Instalación, Configuración y Ejecución (0:45 - 2:15)
1. **Backend**:
   - Muestra `backend/package.json`, `backend/database/schema.sql` y `backend/.env.example` (explica `PORT=4000`, `JWT_SECRET`, `CORS_ORIGIN=http://localhost:5173` y las variables `PG_HOST`, `PG_PORT`, `PG_USER`, `PG_PASSWORD`, `PG_DATABASE`).
   - En terminal 1 dentro de `backend/`, ejecuta `npm install` (o muestra `node_modules` instalado) y luego `npm start`.
   - Muestra el mensaje en consola: `API REST escuchando en http://localhost:4000`.
   - *(Opcional)* Muestra en pgAdmin / `psql` la base de datos `catalogo_db` con sus tablas `users`, `categories` y `products`.
2. **Frontend**:
   - Muestra `frontend/package.json` y `frontend/.env.example` (`VITE_API_URL=http://localhost:4000/api`).
   - En terminal 2 dentro de `frontend/`, ejecuta `npm install` y luego `npm run dev`.
   - Abre `http://localhost:5173` en el navegador.

## 3. Demostración de las 6 Pantallas (2:15 - 6:00)

### Pantalla 1: Login (`/login`)
- Intenta ingresar manualmente a `http://localhost:5173/productos` para demostrar que las rutas están protegidas y redirigen a `/login`.
- Inicia sesión con las credenciales de administrador (`admin@catalogo.com` / `admin123`).
- *(Tip opcional)* Abre DevTools -> Network para mostrar la petición `POST /api/auth/login` devolviendo el token JWT.

### Pantalla 2: Dashboard (`/`)
- Explica las tarjetas de KPIs (Categorías, Productos, Valor del Inventario, Stock Bajo), la distribución por categoría y la tabla de últimos productos cargados dinámicamente desde `GET /api/dashboard`.
- Reduce el ancho de la ventana del navegador para mostrar el **diseño responsivo** con CSS Grid, Flexbox y el menú adaptable.

### Pantalla 3: Lista de Categorías (`/categorias`)
- Haz clic en **Categorías** en la barra de navegación (`<nav>`).
- Muestra la búsqueda por texto y el conteo de productos asociados a cada categoría.
- Prueba intentar eliminar una categoría que ya tiene productos para mostrar la protección de integridad referencial (`409 Conflict`).

### Pantalla 4: Crear y Editar Categoría (`/categorias/nueva` y `/categorias/:id/editar`)
- Haz clic en **+ Crear Categoría**, crea una nueva categoría (por ejemplo, `"Redes y Conectividad"`).
- Edita la categoría recién creada para demostrar `PUT /api/categories/:id`.

### Pantalla 5: Lista de Productos (`/productos`)
- Ve a **Productos**, demuestra el filtro por categoría y el buscador por SKU o nombre (`GET /api/products?categoryId=...`).

### Pantalla 6: Crear y Editar Producto (`/productos/nuevo` y `/productos/:id/editar`)
- Haz clic en **+ Crear Producto**, selecciona la nueva categoría `"Redes y Conectividad"`, ingresa un SKU (ej. `RED-001`), nombre, precio y stock, y guarda (`POST /api/products`).
- Edita ese producto (`PUT /api/products/:id`) cambiando su precio o stock.
- Elimina el producto de prueba (`DELETE /api/products/:id`) y luego elimina la categoría de prueba (`DELETE /api/categories/:id`) para demostrar el ciclo CRUD completo en ambos recursos.

## 4. Cierre (6:00 - 6:30)
- Cierra sesión con el botón **Cerrar sesión** y menciona el enlace al repositorio de GitHub y la guía `README.md`.
