import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { categoriesApi, productsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ProductsListPage() {
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') || '');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadData = useCallback(async (selectedCategory, searchText) => {
    setLoading(true);
    setError('');
    try {
      const [prodData, catData] = await Promise.all([
        productsApi.list({ categoryId: selectedCategory, search: searchText }),
        categoriesApi.list(),
      ]);
      setProducts(prodData);
      setCategories(catData);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los productos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const urlCat = searchParams.get('categoryId') || '';
    const urlSearch = searchParams.get('search') || '';
    setCategoryId(urlCat);
    setSearch(urlSearch);
    loadData(urlCat, urlSearch);
  }, [searchParams, loadData]);

  const applyFilters = (e) => {
    e.preventDefault();
    const next = {};
    if (categoryId) next.categoryId = categoryId;
    if (search.trim()) next.search = search.trim();
    setSearchParams(next);
  };

  const clearFilters = () => {
    setCategoryId('');
    setSearch('');
    setSearchParams({});
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `¿Seguro que deseas eliminar el producto "${product.name}" (${product.sku})?`
    );
    if (!confirmed) return;

    setError('');
    setFeedback('');
    try {
      const res = await productsApi.remove(product.id);
      setFeedback(res.message || 'Producto eliminado correctamente.');
      loadData(categoryId, search);
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el producto.');
    }
  };

  return (
    <section aria-labelledby="products-title">
      <div className="page-header">
        <div>
          <h1 id="products-title" className="page-title">
            Productos
          </h1>
          <p className="page-subtitle">
            Gestiona el catálogo de productos asociados a cada categoría.
          </p>
        </div>

        {isAdmin && (
          <Link to="/productos/nuevo" className="btn btn-primary">
            + Crear Producto
          </Link>
        )}
      </div>

      <div className="toolbar">
        <form className="toolbar-filters" onSubmit={applyFilters}>
          <input
            type="search"
            className="form-control search-input"
            placeholder="Buscar por nombre, SKU o categoría..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="form-control"
            style={{ maxWidth: '220px' }}
            value={categoryId}
            onChange={(e) => {
              const val = e.target.value;
              setCategoryId(val);
              const next = {};
              if (val) next.categoryId = val;
              if (search.trim()) next.search = search.trim();
              setSearchParams(next);
            }}
            aria-label="Filtrar por categoría"
          >
            <option value="">Todas las categorías</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <button type="submit" className="btn btn-secondary">
            Filtrar
          </button>

          {(categoryId || search) && (
            <button type="button" className="btn btn-secondary" onClick={clearFilters}>
              Limpiar
            </button>
          )}
        </form>
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="empty-state">Cargando productos...</div>
      ) : products.length === 0 ? (
        <div className="card empty-state">
          <p>No hay productos que coincidan con la búsqueda.</p>
          {isAdmin && (
            <Link to="/productos/nuevo" className="btn btn-primary">
              Registrar nuevo producto
            </Link>
          )}
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Producto</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th>Stock</th>
                {isAdmin && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {products.map((prod) => (
                <tr key={prod.id}>
                  <td>
                    <code>{prod.sku}</code>
                  </td>
                  <td>
                    <strong>{prod.name}</strong>
                    {prod.description && (
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {prod.description}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className="badge badge-info">{prod.category_name}</span>
                  </td>
                  <td>${Number(prod.price).toFixed(2)}</td>
                  <td>
                    <span
                      className={`badge ${
                        prod.stock <= 5 ? 'badge-warning' : 'badge-success'
                      }`}
                    >
                      {prod.stock} u.
                    </span>
                  </td>
                  {isAdmin && (
                    <td>
                      <div className="actions-cell">
                        <Link
                          to={`/productos/${prod.id}/editar`}
                          className="btn btn-secondary btn-sm"
                        >
                          Editar
                        </Link>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(prod)}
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
