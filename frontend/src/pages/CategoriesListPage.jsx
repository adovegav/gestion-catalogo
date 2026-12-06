import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { categoriesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function CategoriesListPage() {
  const { isAdmin } = useAuth();
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const fetchCategories = useCallback(async (searchTerm = '') => {
    setLoading(true);
    setError('');
    try {
      const data = await categoriesApi.list(searchTerm);
      setCategories(data);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las categorías.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories('');
  }, [fetchCategories]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchCategories(search);
  };

  const handleDelete = async (category) => {
    const confirmed = window.confirm(
      `¿Seguro que deseas eliminar la categoría "${category.name}"?`
    );
    if (!confirmed) return;

    setError('');
    setFeedback('');
    try {
      const res = await categoriesApi.remove(category.id);
      setFeedback(res.message || 'Categoría eliminada correctamente.');
      fetchCategories(search);
    } catch (err) {
      setError(err.message || 'No se pudo eliminar la categoría.');
    }
  };

  return (
    <section aria-labelledby="categories-title">
      <div className="page-header">
        <div>
          <h1 id="categories-title" className="page-title">
            Categorías
          </h1>
          <p className="page-subtitle">
            Administra las categorías principales que agrupan los productos del catálogo.
          </p>
        </div>

        {isAdmin && (
          <Link to="/categorias/nueva" className="btn btn-primary">
            + Crear Categoría
          </Link>
        )}
      </div>

      <div className="toolbar">
        <form className="toolbar-filters" onSubmit={handleSearchSubmit}>
          <input
            type="search"
            className="form-control search-input"
            placeholder="Buscar categoría por nombre o descripción..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn btn-secondary">
            Buscar
          </button>
          {search && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setSearch('');
                fetchCategories('');
              }}
            >
              Limpiar
            </button>
          )}
        </form>
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="empty-state">Cargando categorías...</div>
      ) : categories.length === 0 ? (
        <div className="card empty-state">
          <p>No se encontraron categorías.</p>
          {isAdmin && (
            <Link to="/categorias/nueva" className="btn btn-primary">
              Crear la primera categoría
            </Link>
          )}
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Descripción</th>
                <th>Estado</th>
                <th>Productos</th>
                {isAdmin && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td>#{cat.id}</td>
                  <td>
                    <strong>{cat.name}</strong>
                  </td>
                  <td>{cat.description || '—'}</td>
                  <td>
                    <span
                      className={`badge ${
                        cat.status === 'activa' ? 'badge-success' : 'badge-neutral'
                      }`}
                    >
                      {cat.status}
                    </span>
                  </td>
                  <td>
                    <Link to={`/productos?categoryId=${cat.id}`} className="badge badge-info">
                      {cat.product_count} producto(s)
                    </Link>
                  </td>
                  {isAdmin && (
                    <td>
                      <div className="actions-cell">
                        <Link
                          to={`/categorias/${cat.id}/editar`}
                          className="btn btn-secondary btn-sm"
                        >
                          Editar
                        </Link>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(cat)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
