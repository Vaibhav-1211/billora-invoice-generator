import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Sidebar, { BilloraWordmark } from './components/Sidebar';
import { MenuIcon } from './components/Icons';
import { clearAuthToken, getAuthToken, setUnauthorizedHandler } from './api/axios';
import Dashboard from './pages/Dashboard';
import ItemsPage from './pages/ItemsPage';
import NewInvoicePage from './pages/NewInvoicePage';
import InvoiceDetailPage from './pages/InvoiceDetailPage';
import AddItemPage from './pages/AddItemPage';
import EditItemPage from './pages/EditItemPage';
import ViewItemPage from './pages/ViewItemPage';
import LoginPage from './pages/LoginPage';

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    () => Boolean(getAuthToken()) || import.meta.env.DEV
  );

  const handleLogout = useCallback(() => {
    clearAuthToken();
    setSidebarOpen(false);
    setIsAuthenticated(false);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSidebarOpen(false);
      setIsAuthenticated(false);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      {!isAuthenticated ? (
        <LoginPage onSuccess={() => setIsAuthenticated(true)} />
      ) : (
        <div className="min-h-screen bg-page flex flex-col lg:flex-row">
          <Sidebar
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            onLogout={handleLogout}
          />

          {/* Mobile / Tablet Header */}
          <header className="lg:hidden sticky top-0 z-30 h-14 bg-surface border-b border-border px-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="p-2 -ml-2 rounded-lg text-primary hover:bg-page transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              aria-label="Open navigation menu"
            >
              <MenuIcon size={20} />
            </button>
            <div className="text-primary">
              <BilloraWordmark className="h-6 w-auto" />
            </div>
            <div className="w-8" aria-hidden="true" />
          </header>

          <main className="flex-1 min-w-0 lg:ml-[240px]">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/items" element={<ItemsPage />} />
              <Route path="/items/new" element={<AddItemPage />} />
              <Route path="/items/edit/:id" element={<EditItemPage />} />
              <Route path="/items/view/:id" element={<ViewItemPage />} />
              <Route path="/new-invoice" element={<NewInvoicePage />} />
              <Route path="/invoice/:id" element={<InvoiceDetailPage />} />
            </Routes>
          </main>
        </div>
      )}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            borderRadius: '10px',
            background: '#FFFFFF',
            color: '#1F2937',
            border: '1px solid #E5E7EB',
            boxShadow: '0 4px 12px rgba(17, 24, 39, 0.08)',
            fontSize: '14px',
            fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          },
          success: {
            iconTheme: { primary: '#15803D', secondary: '#FFFFFF' },
          },
          error: {
            iconTheme: { primary: '#B91C1C', secondary: '#FFFFFF' },
          },
        }}
      />
    </BrowserRouter>
  );
}
