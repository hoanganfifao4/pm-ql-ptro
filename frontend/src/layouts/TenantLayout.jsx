import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Receipt, Home, Wrench, Sparkles, LogOut } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuthStore } from '../stores/useAuthStore';

const TENANT_TABS = [
  { to: '/tenant/invoices', label: 'Hóa đơn', icon: Receipt },
  { to: '/tenant/room', label: 'Phòng & HĐ', icon: Home },
  { to: '/tenant/maintenance', label: 'Báo hỏng', icon: Wrench },
  { to: '/tenant/chatbot', label: 'Trợ lý AI', icon: Sparkles },
];

export default function TenantLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const activeCt = user?.tenant?.contract_tenants?.[0];
  const roomLabel = activeCt?.contract?.room?.room_code
    ? `Phòng ${activeCt.contract.room.room_code}`
    : 'Khách thuê';

  const handleLogout = async () => {
    try {
      await axiosClient.post('/auth/logout');
    } catch {
      // ignore
    }
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-bg text-text-main pb-20 md:pb-0">
      <header className="sticky top-0 z-30 bg-brand-sidebar text-white shadow-sm">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-primary flex items-center justify-center font-bold text-xs">
              SK
            </div>
            <span className="font-bold text-sm">SmartStay Kiot</span>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {TENANT_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                      isActive ? 'bg-brand-primary text-white' : 'text-white/80 hover:bg-white/10'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-white/10 text-xs font-medium truncate max-w-[160px]">
              {user?.name} • {roomLabel}
            </span>
            <button
              onClick={handleLogout}
              title="Đăng xuất"
              className="p-1.5 rounded-lg text-white/75 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6">
        <Outlet />
      </main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-surface-border grid grid-cols-4 py-1.5 px-1">
        {TENANT_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-1 rounded-lg text-[11px] font-medium ${
                  isActive ? 'text-brand-primary' : 'text-text-muted'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
