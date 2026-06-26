import { Routes, Route } from 'react-router-dom';
import { Header } from './components/Header.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { JobDetailPage } from './pages/JobDetailPage.jsx';
import { HealthPage } from './pages/HealthPage.jsx';

export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/jobs/:id" element={<JobDetailPage />} />
        <Route path="/health" element={<HealthPage />} />
      </Routes>
    </>
  );
}
