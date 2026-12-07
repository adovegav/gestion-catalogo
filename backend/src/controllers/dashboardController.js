const { queryOne, queryAll } = require('../database/db');

/**
 * Computes summary metrics for the dashboard from PostgreSQL tables.
 */
async function getDashboardStats(req, res) {
  const categoryStats = await queryOne(`
    SELECT
      COUNT(*)::int AS total_categories,
      COALESCE(SUM(CASE WHEN status = 'activa' THEN 1 ELSE 0 END), 0)::int AS active_categories
    FROM categories
  `);

  const productStats = await queryOne(`
    SELECT
      COUNT(*)::int AS total_products,
      COALESCE(SUM(stock), 0)::int AS total_stock,
      COALESCE(SUM(price * stock), 0)::float AS inventory_value,
      COALESCE(SUM(CASE WHEN stock <= 5 THEN 1 ELSE 0 END), 0)::int AS low_stock_count
    FROM products
  `);

  const categoriesDistribution = await queryAll(`
    SELECT
      c.id,
      c.name,
      c.status,
      COUNT(p.id)::int AS product_count,
      COALESCE(SUM(p.stock), 0)::int AS total_units
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id
    ORDER BY product_count DESC, c.name ASC
  `);

  const lowStockProducts = await queryAll(`
    SELECT
      p.id,
      p.sku,
      p.name,
      p.stock,
      p.price::float AS price,
      c.name AS category_name
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.stock <= 5
    ORDER BY p.stock ASC, p.name ASC
    LIMIT 6
  `);

  const recentProducts = await queryAll(`
    SELECT
      p.id,
      p.sku,
      p.name,
      p.price::float AS price,
      p.stock,
      c.name AS category_name,
      p.created_at
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    ORDER BY p.id DESC
    LIMIT 5
  `);

  return res.json({
    summary: {
      totalCategories: categoryStats?.total_categories || 0,
      activeCategories: categoryStats?.active_categories || 0,
      totalProducts: productStats?.total_products || 0,
      totalStock: productStats?.total_stock || 0,
      inventoryValue: Number((productStats?.inventory_value || 0).toFixed(2)),
      lowStockCount: productStats?.low_stock_count || 0,
    },
    categoriesDistribution,
    lowStockProducts,
    recentProducts,
  });
}

module.exports = {
  getDashboardStats,
};
