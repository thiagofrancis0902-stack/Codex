import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthGate } from './components/AuthGate';
import { AppLayout } from './components/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { ClientsPage } from './pages/ClientsPage';
import { ClientDetailPage } from './pages/ClientDetailPage';
import { SurveysPage } from './pages/SurveysPage';
import { CampaignsPage } from './pages/CampaignsPage';
import { ReportsPage } from './pages/ReportsPage';
import { CasesPage } from './pages/CasesPage';
import { PublicResponsePage } from './pages/PublicResponsePage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/r/:token" element={<PublicResponsePage />} />
      <Route element={<AuthGate />}>
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<Navigate to="clients" replace />} />
          <Route path="clients" element={<ClientsPage />} />
          <Route path="clients/:id" element={<ClientDetailPage />} />
          <Route path="surveys" element={<SurveysPage />} />
          <Route path="campaigns" element={<CampaignsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="cases" element={<CasesPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
