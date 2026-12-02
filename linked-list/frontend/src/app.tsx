import { useEffect } from 'react';
import { AuthProvider, use_auth } from './context/auth_context';
import { ThemeProvider } from './context/theme_context';
import { UiProvider } from './context/ui_context';
import { WorkspaceProvider } from './context/workspace_context';
import { RouterProvider, use_router } from './lib/router';
import { LoginPage } from './pages/login_page';
import { ShellPage } from './pages/shell_page';

function Gate() {
  const { user, ready } = use_auth();
  const { path, navigate } = use_router();

  useEffect(() => {
    if (user && path === '/login') navigate('/', true);
  }, [user, path, navigate]);

  if (!ready) {
    return (
      <div className="splash" role="status" aria-label="Loading">
        <span className="spinner spinner_large" aria-hidden="true" />
      </div>
    );
  }
  if (!user) return <LoginPage />;
  return (
    <WorkspaceProvider>
      <ShellPage />
    </WorkspaceProvider>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <RouterProvider>
        <UiProvider>
          <AuthProvider>
            <Gate />
          </AuthProvider>
        </UiProvider>
      </RouterProvider>
    </ThemeProvider>
  );
}
