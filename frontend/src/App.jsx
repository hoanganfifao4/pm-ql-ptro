import { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axiosClient from './api/axiosClient';
import { useAuthStore } from './stores/useAuthStore';
import ToastContainer from './components/common/ToastContainer';
import { AuthGuard, RoleGuard } from './components/guards/RouteGuards';
import AdminLayout from './layouts/AdminLayout';
import TenantLayout from './layouts/TenantLayout';

const LoginPage = lazy(() => import('./features/auth/LoginPage'));
const RegisterLandlordPage = lazy(() => import('./features/auth/RegisterLandlordPage'));
const DashboardPage = lazy(() => import('./features/admin/dashboard/DashboardPage'));
const RoomsPage = lazy(() => import('./features/admin/rooms/RoomsPage'));
const BuildingsPage = lazy(() => import('./features/admin/buildings/BuildingsPage'));
const RulesPage = lazy(() => import('./features/admin/buildings/RulesPage'));
const ContractsPage = lazy(() => import('./features/admin/contracts/ContractsPage'));
const CreateContractPage = lazy(() => import('./features/admin/contracts/CreateContractPage'));
const CheckoutPage = lazy(() => import('./features/admin/contracts/CheckoutPage'));
const TenantsPage = lazy(() => import('./features/admin/tenants/TenantsPage'));
const UtilitiesPage = lazy(() => import('./features/admin/utilities/UtilitiesPage'));
const InvoicesPage = lazy(() => import('./features/admin/invoices/InvoicesPage'));
const MaintenancePage = lazy(() => import('./features/admin/maintenance/MaintenancePage'));
const ReportsPage = lazy(() => import('./features/admin/reports/ReportsPage'));
const LandlordAssistantPage = lazy(() => import('./features/admin/assistant/LandlordAssistantPage'));
const TenantInvoicesPage = lazy(() => import('./features/tenant/invoices/TenantInvoicesPage'));
const TenantRoomPage = lazy(() => import('./features/tenant/room-contract/TenantRoomPage'));
const TenantMaintenancePage = lazy(() => import('./features/tenant/maintenance/TenantMaintenancePage'));
const TenantChatbotPage = lazy(() => import('./features/tenant/chatbot/TenantChatbotPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 60 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});

function PageLoader() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center">
      <div className="text-sm text-text-muted">Đang tải dữ liệu...</div>
    </div>
  );
}

function AuthHydrator({ children }) {
  const { token, user, setUser, logout } = useAuthStore();
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (!token) {
      hydratedRef.current = false;
      return;
    }
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    // Skip redundant /auth/me right after login/register when user was already hydrated in memory
    if (user && window.performance?.now() > 3000) return;
    axiosClient
      .get('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => logout());
  }, [token]);

  return children;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthHydrator>
          <ToastContainer />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterLandlordPage />} />

              <Route element={<AuthGuard />}>
                <Route element={<RoleGuard allowedRoles={['landlord', 'admin']} />}>
                  <Route element={<AdminLayout />}>
                    <Route path="/admin/dashboard" element={<DashboardPage />} />
                    <Route path="/admin/rooms" element={<RoomsPage />} />
                    <Route path="/admin/buildings" element={<BuildingsPage />} />
                    <Route path="/admin/rules" element={<RulesPage />} />
                    <Route path="/admin/contracts" element={<ContractsPage />} />
                    <Route path="/admin/contracts/create" element={<CreateContractPage />} />
                    <Route path="/admin/contracts/:id/checkout" element={<CheckoutPage />} />
                    <Route path="/admin/tenants" element={<TenantsPage />} />
                    <Route path="/admin/utilities" element={<UtilitiesPage />} />
                    <Route path="/admin/invoices" element={<InvoicesPage />} />
                    <Route path="/admin/maintenance" element={<MaintenancePage />} />
                    <Route path="/admin/reports" element={<ReportsPage />} />
                    <Route path="/admin/assistant" element={<LandlordAssistantPage />} />
                  </Route>
                </Route>

                <Route element={<RoleGuard allowedRoles={['tenant']} />}>
                  <Route element={<TenantLayout />}>
                    <Route path="/tenant/invoices" element={<TenantInvoicesPage />} />
                    <Route path="/tenant/room" element={<TenantRoomPage />} />
                    <Route path="/tenant/maintenance" element={<TenantMaintenancePage />} />
                    <Route path="/tenant/chatbot" element={<TenantChatbotPage />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </Suspense>
        </AuthHydrator>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
