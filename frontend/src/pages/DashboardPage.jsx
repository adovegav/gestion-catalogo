import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const data = await dashboardApi.getStats();
        if (active) setStats(data);
      } catch (err) {
        if (active) setError(err.message || 'No se pudieron cargar las métricas.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <div className="empty-state">Cargando resumen del catálogo...</div>;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  const { summary, categoriesDistribution, lowStockProducts, recentProducts } = stats;
  const maxProductsInCategory = Math.max(
    1,
    ...categoriesDistribution.map((item) => item.product_count)
  );

  return (
    <section aria-labelledby="dashboard-title">
      <div className="page-header">
        <div>
          <h1 id="dashboard-title" className="page-title">
            Dashboard General
          </h1>
          <p className="page-subtitle">
            Resumen en tiempo real de categorías, inventario y alertas de reposición.
          </p>
        </div>

        {isAdmin && (
          <div className="actions-cell">
            <Link to="/categorias/nueva" className="btn btn-secondary">
              + Nueva Categoría
            </Link>
            <Link to="/productos/nuevo" className="btn btn-primary">
              + Nuevo Producto
            </Link>
          </div>
        )}
      </div>

      <div className="stats-grid">
        <article className="card stat-card">
          <span className="stat-label">Categorías</span>
          <span className="stat-value">{summary.totalCategories}</span>
          <span className="stat-foot">{summary.activeCategories} activas</span>
        </article>

        <article className="card stat-card">
          <span className="stat-label">Productos Registrados</span>
          <span className="stat-value">{summary.totalProducts}</span>
          <span className="stat-foot">{summary.totalStock} unidades en stock</span>
        </article>

        <article className="card stat-card">
          <span className="stat-label">Valor del Inventario</span>
          <span className="stat-value">
            ${summary.inventoryValue.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
          </span>
          <span className="stat-foot">Calculado (precio &times; stock)</span>
        </article>

        <article className="card stat-card">
          <span className="stat-label">Stock Bajo (&le; 5)</span>
          <span className="stat-value" style={{ color: summary.lowStockCount > 0 ? 'var(--warning)' : 'var(--success)' }}>
            {summary.lowStockCount}
          </span>
          <span className="stat-foot">Productos por reabastecer</span>
        </article>
      </div>

      <div className="dashboard-grid">
        <article className="card">
          <h2 className="card-title">Distribución por Categoría</h2>
          {categoriesDistribution.length === 0 ? (
            <p className="empty-state">No hay categorías registradas.</p>
          ) : (
            <div className="dist-list">
              {categoriesDistribution.map((cat) => (
                <div key={cat.id} className="dist-item">
                  <div className="dist-header">
                    <span>{cat.name}</span>
                    <span>
                      {cat.product_count} prod. ({cat.total_units} u.)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.round((cat.product_count / maxProductsInCategory) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="card">
          <h2 className="card-title">Alertas de Stock Bajo</h2>
          {lowStockProducts.length === 0 ? (
            <div className="alert alert-success">
              Todo el inventario tiene niveles de stock saludables.
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="data-table" style={{ minWidth: '100%' }}>
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockProducts.map((item) => (
                    <tr key={item.id}>
                      <td><code>{item.sku}</code></td>
                      <td>{item.name}</td>
                      <td>{item.category_name}</td>
                      <td>
                        <span className="badge badge-warning">{item.stock} u.</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="card" style={{ gridColumn: '1 / -1' }}>
          <div className="page-header" style={{ marginBottom: '0.85rem' }}>
            <h2 className="card-title" style={{ margin: 0 }}>
              Últimos Productos Agregados
            </h2>
            <Link to="/productos" className="btn btn-secondary btn-sm">
              Ver catálogo completo
            </Link>
          </div>
          {recentProducts.length === 0 ? (
            <p className="empty-state">Aún no existen productos registrados.</p>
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
                  </tr>
                </thead>
                <tbody>
                  {recentProducts.map((prod) => (
                    <tr key={prod.id}>
                      <td><code>{prod.sku}</code></td>
                      <td>{prod.name}</td>
                      <td>
                        <span className="badge badge-info">{prod.category_name}</span>
                      </td>
                      <td>${Number(prod.price).toFixed(2)}</td>
                      <td>{prod.stock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
