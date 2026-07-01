import { RouterProvider } from 'react-router';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from 'sonner';
import { DataProvider } from './context/DataContext';
import { AuthProvider } from './auth/context/authProvider';
import { router } from './routes';
import ThemeProvider from './theme';

export default function App() {
  return (
    <HelmetProvider>
      <ThemeProvider>
        <AuthProvider>
          <DataProvider>
            <RouterProvider router={router} />
          </DataProvider>
        </AuthProvider>
        <Toaster position="top-right" richColors closeButton />
      </ThemeProvider>
    </HelmetProvider>
  );
}