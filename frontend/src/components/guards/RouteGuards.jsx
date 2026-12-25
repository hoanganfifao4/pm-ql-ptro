import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';

export function AuthGuard() {
  const { token, user } = useAuthStore();
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-bg">
        <div className="text-sm text-text-muted">Đang tải thông tin tài khoản...</div>
      </div>
    );
  }
  return <Outlet />;
}

export function RoleGuard({ allowedRoles }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;

  if (!allowedRoles.includes(user.role)) {
    if (user.role === 'tenant') {
      return <Navigate to="/tenant/invoices" replace />;
    }
    return <Navigate to="/admin/dashboard" replace />;
  }
  return <Outlet />;
}
