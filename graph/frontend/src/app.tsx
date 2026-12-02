import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/auth_context';
import { ThemeProvider } from './context/theme_context';
import { ToastProvider } from './context/toast_context';
import { ConfirmProvider } from './components/ui/modal';
import { AppShell } from './components/layout/app_shell';
import { AdminShell } from './components/layout/admin_shell';
import { GuestOnly, RequireAdmin, RequireAuth } from './components/layout/guards';
import { Spinner } from './components/ui/feedback';
import { FinderPage } from './pages/finder_page';
import { StorePage } from './pages/store_page';
import { LoginPage, RegisterPage } from './pages/auth_pages';
import { FavoritesPage } from './pages/favorites_page';
import { ProfilePage } from './pages/profile_page';
import { NotFoundPage } from './pages/not_found_page';

const DashboardPage = lazy(() => import('./pages/admin/dashboard_page'));
const AdminStoresPage = lazy(() => import('./pages/admin/stores_page'));
const AdminStoreFormPage = lazy(() => import('./pages/admin/store_form_page'));
const CategoriesPage = lazy(() => import('./pages/admin/categories_page'));
const UsersPage = lazy(() => import('./pages/admin/users_page'));
const ReviewsPage = lazy(() => import('./pages/admin/reviews_page'));
const MapDataPage = lazy(() => import('./pages/admin/map_data_page'));

const fallback = (
  <div className="page-loading">
    <Spinner />
  </div>
);

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ConfirmProvider>
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={fallback}>
                <Routes>
                  <Route element={<AppShell />}>
                    <Route index element={<FinderPage />} />
                    <Route path="store/:id" element={<StorePage />} />
                    <Route element={<GuestOnly />}>
                      <Route path="login" element={<LoginPage />} />
                      <Route path="register" element={<RegisterPage />} />
                    </Route>
                    <Route element={<RequireAuth />}>
                      <Route path="favorites" element={<FavoritesPage />} />
                      <Route path="profile" element={<ProfilePage />} />
                    </Route>
                    <Route element={<RequireAdmin />}>
                      <Route path="admin" element={<AdminShell />}>
                        <Route index element={<DashboardPage />} />
                        <Route path="stores" element={<AdminStoresPage />} />
                        <Route path="stores/new" element={<AdminStoreFormPage />} />
                        <Route path="stores/:id" element={<AdminStoreFormPage />} />
                        <Route path="categories" element={<CategoriesPage />} />
                        <Route path="users" element={<UsersPage />} />
                        <Route path="reviews" element={<ReviewsPage />} />
                        <Route path="map-data" element={<MapDataPage />} />
                      </Route>
                    </Route>
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </ConfirmProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
