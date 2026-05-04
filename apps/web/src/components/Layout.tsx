import { Outlet, Link } from 'react-router-dom';
import { LanguageToggle } from './LanguageToggle';
import { OfflineBanner } from './OfflineBanner';

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <OfflineBanner />
      <header className="border-b bg-background px-6 py-4 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold">
          StockIQ
        </Link>
        <nav className="flex items-center gap-4">
          <Link to="/dashboard" className="text-sm font-medium hover:underline">Dashboard</Link>
          <Link to="/inventory" className="text-sm font-medium hover:underline">Inventory</Link>
          <Link to="/sales" className="text-sm font-medium hover:underline">Sales</Link>
          <LanguageToggle />
        </nav>
      </header>
      <main className="flex-1 p-6">
        <Outlet />
      </main>
    </div>
  );
}
