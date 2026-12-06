import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { categoriesApi } from '../services/api';

export default function CategoryFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('activa');
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditing) return;
    let active = true;

    async function loadCategory() {
      try {
        const data = await categoriesApi.getById(id);
        if (active) {
          setName(data.name || '');
          setDescription(data.description || '');
          setStatus(data.status || 'activa');
        }
      } catch (err) {
        if (active) setError(err.message || 'No se pudo cargar la categoría.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCategory();
    return () => {
      active = false;
    };
  }, [id, isEditing]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const payload = { name, description, status };
      if (isEditing) {
        await categoriesApi.update(id, payload);
      } else {
        await categoriesApi.create(payload);
      }
      navigate('/categorias');
    } catch (err) {
      setError(err.message || 'No se pudo guardar la categoría.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="empty-state">Cargando datos de la categoría...</div>;
  }

  return (
    <section className="form-card" aria-labelledby="cat-form-title">
      <div className="page-header">
        <div>
          <h1 id="cat-form-title" className="page-title">
            {isEditing ? 'Editar Categoría' : 'Nueva Categoría'}
          </h1>
          <p className="page-subtitle">
            {isEditing
              ? 'Actualiza los datos de la categoría seleccionada.'
              : 'Registra una nueva categoría en la base de datos.'}
          </p>
        </div>
        <Link to="/categorias" className="btn btn-secondary">
          Volver
        </Link>
      </div>

      <article className="card">
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="cat-name" className="form-label">
                Nombre *
              </label>
              <input
                id="cat-name"
                type="text"
                className="form-control"
                placeholder="Ej. Tecnología"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="cat-status" className="form-label">
                Estado
              </label>
              <select
                id="cat-status"
                className="form-control"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="activa">Activa</option>
                <option value="inactiva">Inactiva</option>
              </select>
            </div>

            <div className="form-group full-width">
              <label htmlFor="cat-description" className="form-label">
                Descripción
              </label>
              <textarea
                id="cat-description"
                rows={3}
                className="form-control"
                placeholder="Describe brevemente qué productos agrupa esta categoría..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="form-actions">
            <Link to="/categorias" className="btn btn-secondary">
              Cancelar
            </Link>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Guardando...' : isEditing ? 'Actualizar Categoría' : 'Crear Categoría'}
            </button>
          </div>
        </form>
      </article>
    </section>
  );
}
