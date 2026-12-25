import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Grid2x2,
  Building2,
  Zap,
  FileText,
  Receipt,
  Wrench,
  BarChart3,
  BookOpen,
  Sparkles,
  LogOut,
  Users,
  Menu,
  X,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuthStore } from '../stores/useAuthStore';

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/admin/rooms', label: 'Sơ đồ phòng', icon: Grid2x2 },
  { to: '/admin/buildings', label: 'Khu trọ & Loại phòng', icon: Building2 },
  { to: '/admin/utilities', label: 'Điện nước & Dịch vụ', icon: Zap },
  { to: '/admin/contracts', label: 'Hợp đồng', icon: FileText },
  { to: '/admin/tenants', label: 'Cư dân & Tài khoản', icon: Users },
  { to: '/admin/invoices', label: 'Hóa đơn & VietQR', icon: Receipt },
  { to: '/admin/maintenance', label: 'Báo hỏng & Bảo trì', icon: Wrench },
  { to: '/admin/reports', label: 'Thống kê & Xuất file', icon: BarChart3 },
  { to: '/admin/rules', label: 'Khu trọ & Nội quy', icon: BookOpen },
  { to: '/admin/assistant', label: 'Trợ lý AI', icon: Sparkles },
];

export default function AdminLayout() {
  const { user, activeBuildingId, setActiveBuildingId, logout } = useAuthStore();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: buildingsRes } = useQuery({
    queryKey: ['landlord-buildings'],
    queryFn: () => axiosClient.get('/landlord/buildings'),
    initialData: user?.buildings ? { data: user.buildings } : undefined,
    staleTime: 5 * 60 * 1000,
  });

  const buildings = buildingsRes?.data || user?.buildings || [];
  const currentBuildingId = activeBuildingId || buildings[0]?.id || '';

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
    <div className="min-h-screen flex bg-surface-bg text-text-main">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-brand-sidebar text-white">
        <div className="p-5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-brand-primary flex items-center justify-center font-bold text-white">
              SK
            </div>
            <div>
              <div className="font-bold text-sm leading-tight">SmartStay Kiot</div>
              <div className="text-[11px] text-white/60">Quản lý nhà trọ & Kiot</div>
            </div>
          </div>

          <div className="mt-4">
            <label className="text-[11px] uppercase tracking-wider text-white/50 block mb-1">
              Cơ sở đang quản lý
            </label>
            <select
              value={currentBuildingId}
              onChange={(e) => setActiveBuildingId(Number(e.target.value))}
              className="w-full bg-white/10 border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-brand-primary"
            >
              {buildings.length === 0 && <option value="">Chưa có khu trọ</option>}
              {buildings.map((b) => (
                <option key={b.id} value={b.id} className="text-text-main">
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-primary text-white shadow-sm'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-medium truncate">{user?.name}</div>
            <div className="text-xs text-white/60 truncate">Chủ trọ / Quản trị</div>
          </div>
          <button
            onClick={handleLogout}
            title="Đăng xuất"
            className="p-2 rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-brand-sidebar text-white px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-sm truncate">SmartStay Kiot</span>
            {buildings.length > 0 && (
              <select
                value={currentBuildingId}
                onChange={(e) => setActiveBuildingId(Number(e.target.value))}
                className="bg-white/10 border border-white/15 rounded-md px-2 py-1 text-xs text-white max-w-[150px]"
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id} className="text-text-main">
                    {b.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <button onClick={() => setMobileMenuOpen((v) => !v)} className="p-1.5 rounded-lg bg-white/10">
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setMobileMenuOpen(false)}>
            <div
              className="w-72 h-full bg-brand-sidebar text-white p-4 overflow-y-auto flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="font-bold text-base mb-4">Danh mục quản lý</div>
              <div className="space-y-1 flex-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                          isActive ? 'bg-brand-primary text-white' : 'text-white/80 hover:bg-white/10'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
              <button
                onClick={handleLogout}
                className="mt-4 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-white/10 text-sm font-medium"
              >
                <LogOut className="w-4 h-4" /> Đăng xuất
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-surface-border grid grid-cols-5 py-1.5 px-1">
          {[
            { to: '/admin/rooms', label: 'Phòng', icon: Grid2x2 },
            { to: '/admin/utilities', label: 'Điện nước', icon: Zap },
            { to: '/admin/contracts', label: 'Hợp đồng', icon: FileText },
            { to: '/admin/invoices', label: 'Hóa đơn', icon: Receipt },
            { to: '/admin/assistant', label: 'Trợ lý AI', icon: Sparkles },
          ].map((tab) => {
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
    </div>
  );
}
