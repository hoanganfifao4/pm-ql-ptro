import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axiosClient from './api/axiosClient';
import { useAuthStore } from './stores/useAuthStore';
import ToastContainer from './components/common/ToastContainer';
import { AuthGuard, RoleGuard } from './components/guards/RouteGuards';
import AdminLayout from './layouts/AdminLayout';
import TenantLayout from './layouts/TenantLayout';
import LoginPage from './features/auth/LoginPage';
import RegisterLandlordPage from './features/auth/RegisterLandlordPage';
import DashboardPage from './features/admin/dashboard/DashboardPage';
import RoomsPage from './features/admin/rooms/RoomsPage';
import BuildingsPage from './features/admin/buildings/BuildingsPage';
import RulesPage from './features/admin/buildings/RulesPage';
import ContractsPage from './features/admin/contracts/ContractsPage';
import CreateContractPage from './features/admin/contracts/CreateContractPage';
import CheckoutPage from './features/admin/contracts/CheckoutPage';
import TenantsPage from './features/admin/tenants/TenantsPage';
import UtilitiesPage from './features/admin/utilities/UtilitiesPage';
import InvoicesPage from './features/admin/invoices/InvoicesPage';
import MaintenancePage from './features/admin/maintenance/MaintenancePage';
import ReportsPage from './features/admin/reports/ReportsPage';
import LandlordAssistantPage from './features/admin/assistant/LandlordAssistantPage';
import TenantInvoicesPage from './features/tenant/invoices/TenantInvoicesPage';
import TenantRoomPage from './features/tenant/room-contract/TenantRoomPage';
import TenantMaintenancePage from './features/tenant/maintenance/TenantMaintenancePage';
import TenantChatbotPage from './features/tenant/chatbot/TenantChatbotPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AuthHydrator({ children }) {
  const { token, setUser, logout } = useAuthStore();

  useEffect(() => {
    if (!token) return;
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
        </AuthHydrator>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
