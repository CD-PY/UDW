import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Navbar } from './components';
import AppRoutes from './routes/AppRoutes';

export default function App() {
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
