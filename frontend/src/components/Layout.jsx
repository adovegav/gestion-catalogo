import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <NavLink to="/" className="brand" onClick={closeMenu}>
            <span className="brand-mark">CP</span>
            <span>CatálogoPro</span>
          </NavLink>

          <button
            type="button"
            className="menu-toggle"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Alternar menú de navegación"
          >
            {menuOpen ? 'Cerrar' : 'Menú'}
          </button>

          <nav className={`main-nav ${menuOpen ? 'open' : ''}`} aria-label="Navegación principal">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={closeMenu}
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/categorias"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={closeMenu}
            >
              Categorías
            </NavLink>
            <NavLink
              to="/productos"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={closeMenu}
            >
              Productos
            </NavLink>
          </nav>

          <div className="user-controls">
            <div className="user-pill">
              <span className="user-name">{user?.name}</span>
              <span className="user-role">{user?.role === 'admin' ? 'Administrador' : 'Consulta'}</span>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <Outlet />
      </main>

      <footer className="site-footer">
        CatálogoPro &copy; {new Date().getFullYear()} — Sistema de Gestión de Categorías y Productos (React + API REST)
      </footer>
    </div>
  );
}
