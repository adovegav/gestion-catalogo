import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        await register({ name, email, password });
      }
      navigate('/');
    } catch (err) {
      setError(err.message || 'No se pudo completar la operación.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="login-page">
      <header className="site-header">
        <div className="header-inner">
          <div className="brand">
            <span className="brand-mark">CP</span>
            <span>CatálogoPro</span>
          </div>
          <span className="badge badge-info">API REST + React</span>
        </div>
      </header>

      <main className="login-main">
        <section className="login-container" aria-label="Acceso al sistema">
          <article className="login-card">
            <h1 className="login-title">
              {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
            </h1>
            <p className="login-subtitle">
              {mode === 'login'
                ? 'Ingresa tus credenciales para administrar categorías y productos.'
                : 'Regístrate para obtener acceso al panel de administración.'}
            </p>

            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleSubmit}>
              {mode === 'register' && (
                <div className="form-group" style={{ marginBottom: '0.9rem' }}>
                  <label htmlFor="name" className="form-label">
                    Nombre completo
                  </label>
                  <input
                    id="name"
                    type="text"
                    className="form-control"
                    placeholder="Ej. Ana García"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="form-group" style={{ marginBottom: '0.9rem' }}>
                <label htmlFor="email" className="form-label">
                  Correo electrónico
                </label>
                <input
                  id="email"
                  type="email"
                  className="form-control"
                  placeholder="admin@catalogo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.2rem' }}>
                <label htmlFor="password" className="form-label">
                  Contraseña
                </label>
                <input
                  id="password"
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={submitting}
              >
                {submitting
                  ? 'Procesando...'
                  : mode === 'login'
                    ? 'Ingresar al sistema'
                    : 'Registrarme'}
              </button>
            </form>

            <div style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.88rem' }}>
              {mode === 'login' ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                >
                  ¿No tienes cuenta? Regístrate
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                >
                  Ya tengo cuenta — Iniciar sesión
                </button>
              )}
            </div>
          </article>

          <aside className="demo-box">
            <strong>Credenciales de demostración (precargadas):</strong>
            <div>Admin: <code>admin@catalogo.com</code> / <code>admin123</code></div>
            <div>Consulta (solo lectura): <code>usuario@catalogo.com</code> / <code>usuario123</code></div>
            <div className="demo-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemo('admin@catalogo.com', 'admin123')}
              >
                Usar Admin
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemo('usuario@catalogo.com', 'usuario123')}
              >
                Usar Consulta
              </button>
            </div>
          </aside>
        </section>
      </main>

      <footer className="site-footer">
        CatálogoPro &copy; {new Date().getFullYear()} — Autenticación segura con JWT
      </footer>
    </div>
  );
}
