import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f5f6] text-neutral-500">
        <span className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm shadow-sm">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-200 border-t-[#800020]" />
          Loading...
        </span>
      </div>
    );
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
