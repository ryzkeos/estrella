import { Navigate, Route, Routes } from 'react-router-dom';
import { BrowseLayout } from './components/browse_layout';
import { AuthPage } from './pages/auth_page';
import { CoverPage } from './pages/cover_page';
import { NotFoundPage } from './pages/not_found_page';
import { SearchPage } from './pages/search_page';
import { BrandPage } from './pages/brand_page';
import { CategoriesPage } from './pages/categories_page';
import { CategoryPage } from './pages/category_page';
import { ProductPage } from './pages/product_page';
import { WatchPage } from './pages/watch_page';
import { UsersPage } from './pages/users_page';
import { ProfilePage } from './pages/profile_page';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<CoverPage />} />
      <Route element={<BrowseLayout />}>
        <Route path="browse" element={<CategoriesPage />} />
        <Route path="categories/:category_id" element={<CategoryPage />} />
        <Route path="brands/:brand_id" element={<BrandPage />} />
        <Route path="products/:product_id" element={<ProductPage />} />
        <Route path="watch" element={<WatchPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="signup" element={<AuthPage mode="signup" />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="admin" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
