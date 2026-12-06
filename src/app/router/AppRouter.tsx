import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShellLayout } from '@/app/layouts/AppShellLayout';
import { ProtectedRoute } from '@/app/router/ProtectedRoute';
import { NotFoundPage } from '@/components/common/NotFoundPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { DocumentsPage } from '@/features/documents/DocumentsPage';
import { ExceptionsPage } from '@/features/exceptions/ExceptionsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { ShipmentDetailPage } from '@/features/shipments/ShipmentDetailPage';
import { ShipmentsPage } from '@/features/shipments/ShipmentsPage';
import { TeamPage } from '@/features/team/TeamPage';
import { ROUTES } from '@/lib/routes';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppShellLayout />}>
            <Route path={ROUTES.HOME} element={<Navigate to={ROUTES.DASHBOARD} replace />} />
            <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
            <Route path={ROUTES.SHIPMENTS} element={<ShipmentsPage />} />
            <Route path={ROUTES.SHIPMENT_DETAIL} element={<ShipmentDetailPage />} />
            <Route path={ROUTES.DOCUMENTS} element={<DocumentsPage />} />
            <Route path={ROUTES.EXCEPTIONS} element={<ExceptionsPage />} />
            <Route path={ROUTES.TEAM} element={<TeamPage />} />
            <Route path={ROUTES.SETTINGS} element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
