import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import CatalogPage from './pages/CatalogPage';
import CanonicalLink from './components/CanonicalLink';
import HeadMetaProvider from './components/HeadMetaContext';

const RoomDetailPage = lazy(() => import('./pages/RoomDetailPage'));
const FaqPage = lazy(() => import('./pages/FaqPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const AdminRoomsPage = lazy(() => import('./pages/AdminRoomsPage'));
const AdminRoomNewPage = lazy(() => import('./pages/AdminRoomNewPage'));
const AdminRoomEditPage = lazy(() => import('./pages/AdminRoomEditPage'));
const AdminPropertyPage = lazy(() => import('./pages/AdminPropertyPage'));
const AdminFaqPage = lazy(() => import('./pages/AdminFaqPage'));
const AdminMaintenancePage = lazy(() => import('./pages/AdminMaintenancePage'));
const AdminSummaryPage = lazy(() => import('./pages/AdminSummaryPage'));
const AdminSharePage = lazy(() => import('./pages/AdminSharePage'));
const AdminPosterPage = lazy(() => import('./pages/AdminPosterPage'));
const AdminIndicatorsPage = lazy(() => import('./pages/AdminIndicatorsPage'));
const AdminChatbotPage = lazy(() => import('./pages/AdminChatbotPage'));
const AdminPromotionLabPage = lazy(() => import('./pages/AdminPromotionLabPage'));
const AdminArrearsAnalysisPage = lazy(() => import('./pages/AdminArrearsAnalysisPage'));
const AdminGuidePage = lazy(() => import('./pages/AdminGuidePage'));
const AdminMorePage = lazy(() => import('./pages/AdminMorePage'));
const AdminLayout = lazy(() => import('./components/AdminLayout'));
const PricePredictionPage = lazy(() => import('./pages/PricePredictionPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6 text-sm text-ink-2">
      <div className="inline-flex items-center gap-2.5 rounded-xl border border-card-line bg-surface px-4 py-2.5 shadow-card">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <span>Memuat halaman…</span>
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
      <HeadMetaProvider>
        <CanonicalLink />
        <Suspense fallback={<PageLoader />}>
          <Routes>
          {/* Rute Publik */}
          <Route path="/" element={<CatalogPage />} />
          <Route path="/kamar/:code" element={<RoomDetailPage />} />
          <Route path="/biaya-dan-aturan" element={<FaqPage />} />
          <Route path="/prediksi-harga" element={<PricePredictionPage />} />

          {/* Rute Login Admin */}
          <Route path="/admin/login" element={<AdminLoginRoute />} />

          {/* Rute Admin Terproteksi */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="kamar" element={<AdminRoomsPage />} />
            <Route path="kamar/baru" element={<AdminRoomNewPage />} />
            <Route path="kamar/:code" element={<AdminRoomEditPage />} />
            <Route path="ringkasan" element={<AdminSummaryPage />} />
            <Route path="indikator" element={<AdminIndicatorsPage />} />
            <Route path="chatbot" element={<AdminChatbotPage />} />
            <Route path="lab-promosi" element={<AdminPromotionLabPage />} />
            <Route path="analisis-tunggakan" element={<AdminArrearsAnalysisPage />} />
            <Route path="faq" element={<AdminFaqPage />} />
            <Route path="perawatan" element={<AdminMaintenancePage />} />
            <Route path="bagikan" element={<AdminSharePage />} />
            <Route path="poster" element={<AdminPosterPage />} />
            <Route path="properti" element={<AdminPropertyPage />} />
            <Route path="prediksi-harga" element={<PricePredictionPage embedded />} />
            <Route path="panduan" element={<AdminGuidePage />} />
            <Route path="lainnya" element={<AdminMorePage />} />
          </Route>

            {/* Tautan tidak valid */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </HeadMetaProvider>
    </BrowserRouter>
  );
}
