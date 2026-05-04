import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import InventoryDetail from './pages/InventoryDetail';
import Sales from './pages/Sales';
import NewSale from './pages/NewSale';
import Finance from './pages/Finance';
import AI from './pages/AI';
import Deals from './pages/Deals';
import Settings from './pages/Settings';

import { Layout } from './components/Layout';

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/login', element: <Login /> },
      { path: '/dashboard', element: <Dashboard /> },
      { path: '/inventory', element: <Inventory /> },
      { path: '/inventory/:id', element: <InventoryDetail /> },
      { path: '/sales', element: <Sales /> },
      { path: '/sales/new', element: <NewSale /> },
      { path: '/finance', element: <Finance /> },
      { path: '/ai', element: <AI /> },
      { path: '/deals', element: <Deals /> },
      { path: '/settings', element: <Settings /> },
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
