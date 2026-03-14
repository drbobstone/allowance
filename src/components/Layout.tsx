import { Outlet, Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Layout = () => {
  const { user, logOut } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white shadow-sm px-4 py-3 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Link to="/" className="text-xl font-bold text-gray-800 hover:text-gray-600">Allowance App</Link>
          <Link to="/recurring" className="text-sm font-medium text-blue-600 hover:text-blue-800">Recurring</Link>
        </div>
        <button
          onClick={logOut}
          className="text-sm text-gray-600 hover:text-gray-900 focus:outline-none"
        >
          Logout
        </button>
      </header>
      <main className="flex-1 max-w-lg mx-auto w-full p-4">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;