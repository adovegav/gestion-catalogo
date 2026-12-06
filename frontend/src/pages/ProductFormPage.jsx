import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { categoriesApi, productsApi } from '../services/api';

export default function ProductFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState('');
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadFormData() {
      try {
        const cats = await categoriesApi.list();
        if (!active) return;
        setCategories(cats);

        if (isEditing) {
          const prod = await productsApi.getById(id);
          if (!active) return;
          setCategoryId(String(prod.category_id));
          setSku(prod.sku || '');
          setName(prod.name || '');
          setDescription(prod.description || '');
          setPrice(String(prod.price ?? ''));
          setStock(String(prod.stock ?? ''));
        } else if (cats.length > 0) {
          setCategoryId(String(cats[0].id));
        }
      } catch (err) {
        if (active) setError(err.message || 'No se pudieron cargar los datos.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadFormData();
    return () => {
      active = false;
    };
  }, [id, isEditing]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const payload = {
        category_id: Number(categoryId),
        sku,
        name,
        description,
        price: Number(price),
        stock: Number(stock),
      };

      if (isEditing) {
        await productsApi.update(id, payload);
      } else {
        await productsApi.create(payload);
      }
      navigate('/productos');
    } catch (err) {
      setError(err.message || 'No se pudo guardar el producto.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="empty-state">Cargando formulario de producto...</div>;
  }

  return (
    <section className="form-card" aria-labelledby="prod-form-title">
      <div className="page-header">
        <div>
          <h1 id="prod-form-title" className="page-title">
            {isEditing ? 'Editar Producto' : 'Nuevo Producto'}
          </h1>
          <p className="page-subtitle">
            {isEditing
              ? 'Modifica los atributos del producto y su categoría asignada.'
              : 'Agrega un nuevo producto vinculado a una categoría existente.'}
          </p>
        </div>
        <Link to="/productos" className="btn btn-secondary">
          Volver
        </Link>
      </div>

      <article className="card">
        {error && <div className="alert alert-error">{error}</div>}

        {categories.length === 0 ? (
          <div className="alert alert-info">
            Debes crear al menos una categoría antes de registrar productos.{' '}
            <Link to="/categorias/nueva" style={{ textDecoration: 'underline', fontWeight: 600 }}>
              Crear categoría
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="prod-category" className="form-label">
                  Categoría *
                </label>
                <select
                  id="prod-category"
                  className="form-control"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                >
                  <option value="">Selecciona una categoría</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="prod-sku" className="form-label">
                  SKU *
                </label>
                <input
                  id="prod-sku"
                  type="text"
                  className="form-control"
                  placeholder="Ej. ELEC-010"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  required
                />
              </div>

              <div className="form-group full-width">
                <label htmlFor="prod-name" className="form-label">
                  Nombre del producto *
                </label>
                <input
                  id="prod-name"
                  type="text"
                  className="form-control"
                  placeholder="Ej. Teclado Mecánico Inalámbrico"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="prod-price" className="form-label">
                  Precio ($) *
                </label>
                <input
                  id="prod-price"
                  type="number"
                  step="0.01"
                  min="0"
                  className="form-control"
                  placeholder="0.00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="prod-stock" className="form-label">
                  Stock disponible *
                </label>
                <input
                  id="prod-stock"
                  type="number"
                  step="1"
                  min="0"
                  className="form-control"
                  placeholder="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  required
                />
              </div>

              <div className="form-group full-width">
                <label htmlFor="prod-description" className="form-label">
                  Descripción
                </label>
                <textarea
                  id="prod-description"
                  rows={3}
                  className="form-control"
                  placeholder="Especificaciones o detalles del producto..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>

            <div className="form-actions">
              <Link to="/productos" className="btn btn-secondary">
                Cancelar
              </Link>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Guardando...' : isEditing ? 'Actualizar Producto' : 'Crear Producto'}
              </button>
            </div>
          </form>
        )}
      </article>
    </section>
  );
}
