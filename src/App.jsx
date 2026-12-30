import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Navbar } from './components';
import AppRoutes from './routes/AppRoutes';
import { useAuthStore } from './store/authStore';

export default function App() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('logout') === '1') {
      useAuthStore.getState().logout();
      params.delete('logout');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }
    const unsubscribe = useAuthStore.getState().initAuth();
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <Navbar />
        <main>
          <AppRoutes />
        </main>
        <Toaster position="top-right" />
      </div>
    </BrowserRouter>
  );
}
