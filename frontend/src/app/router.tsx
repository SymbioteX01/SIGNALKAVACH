import { Route, Routes } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { IncidentDetailPage } from '../features/evidence/IncidentDetailPage';
import { IncidentsPage } from '../features/incidents/IncidentsPage';
import { PaymentProtectionPage } from '../features/payment-protection/PaymentProtectionPage';
import { AnalysisPage } from '../features/risk-analysis/AnalysisPage';
import { ScannerPage } from '../features/scanner/ScannerPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { useBackendHealth } from '../services/healthService';
import { NotFoundPage } from './pages/NotFoundPage';

export function AppRoutes() {
  const health = useBackendHealth();

  return (
    <Layout connectivityState={health.state}>
      <Routes>
        <Route path="/" element={<DashboardPage health={health} />} />
        <Route path="/check" element={<ScannerPage />} />
        <Route path="/analysis" element={<AnalysisPage />} />
        <Route path="/analysis/:id" element={<AnalysisPage />} />
        <Route path="/protection" element={<PaymentProtectionPage />} />
        <Route path="/incidents" element={<IncidentsPage />} />
        <Route path="/incidents/:id" element={<IncidentDetailPage />} />
        <Route path="/settings" element={<SettingsPage health={health} />} />
        <Route path="/status" element={<SettingsPage health={health} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
}
