import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import CatalogPage from './pages/CatalogPage';
import CanonicalLink from './components/CanonicalLink';

const RoomDetailPage = lazy(() => import('./pages/RoomDetailPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const AdminRoomsPage = lazy(() => import('./pages/AdminRoomsPage'));
const AdminPropertyPage = lazy(() => import('./pages/AdminPropertyPage'));
const AdminLayout = lazy(() => import('./components/AdminLayout'));
const PricePredictionPage = lazy(() => import('./pages/PricePredictionPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6 text-sm text-[#475569]">
      <div className="inline-flex items-center gap-2.5 bg-white border border-[#E2E8F0] px-4 py-2.5 rounded-xl shadow-xs">
        <span className="w-4 h-4 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin" />
        <span>Memuat halaman...</span>
      </div>
    </div>
  );
}

// Wrapper agar LoginPage bisa memakai navigate dari React Router
function AdminLoginRoute() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const redirectTo = typeof from === 'string' && from.startsWith('/admin') ? from : '/admin';
  const initialMessage = typeof location.state?.message === 'string' ? location.state.message : '';
  return (
    <LoginPage
      key={location.key}
      initialMessage={initialMessage}
      onSuccess={() => navigate(redirectTo, { replace: true })}
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <CanonicalLink />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Rute Publik */}
          <Route path="/" element={<CatalogPage />} />
          <Route path="/kamar/:code" element={<RoomDetailPage />} />
          <Route path="/prediksi-harga" element={<PricePredictionPage />} />

          {/* Rute Login Admin */}
          <Route path="/admin/login" element={<AdminLoginRoute />} />

          {/* Rute Admin Terproteksi */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="kamar" element={<AdminRoomsPage />} />
            <Route path="properti" element={<AdminPropertyPage />} />
            <Route path="prediksi-harga" element={<PricePredictionPage embedded />} />
          </Route>

          {/* Tautan tidak valid */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
