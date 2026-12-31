import { Route, Routes } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useBackendHealth } from '../services/healthService';
import { NotFoundPage } from './pages/NotFoundPage';
import { OverviewPage } from './pages/OverviewPage';
import { StatusPage } from './pages/StatusPage';

export function AppRoutes() {
  const health = useBackendHealth();

  return (
    <Layout connectivityState={health.state}>
      <Routes>
        <Route path="/" element={<OverviewPage health={health} />} />
        <Route path="/status" element={<StatusPage health={health} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
}
