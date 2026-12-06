import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CategoriesListPage from './pages/CategoriesListPage';
import CategoryFormPage from './pages/CategoryFormPage';
import ProductsListPage from './pages/ProductsListPage';
import ProductFormPage from './pages/ProductFormPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/categorias" element={<CategoriesListPage />} />
              <Route path="/categorias/nueva" element={<CategoryFormPage />} />
              <Route path="/categorias/:id/editar" element={<CategoryFormPage />} />
              <Route path="/productos" element={<ProductsListPage />} />
              <Route path="/productos/nuevo" element={<ProductFormPage />} />
              <Route path="/productos/:id/editar" element={<ProductFormPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
