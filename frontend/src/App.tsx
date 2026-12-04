import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import { Layout } from './components/Layout';
import { AmendmentSimulatorPage } from './pages/AmendmentSimulatorPage';
import { ArchitectureDesignerPage } from './pages/ArchitectureDesignerPage';
import { ComplianceReportsPage } from './pages/ComplianceReportsPage';
import { ConflictMatrixPage } from './pages/ConflictMatrixPage';
import { DashboardPage } from './pages/DashboardPage';
import { FeatureAnalyzerPage } from './pages/FeatureAnalyzerPage';
import { LegalCorpusPage } from './pages/LegalCorpusPage';
import { RegulatoryAnalysisPage } from './pages/RegulatoryAnalysisPage';
import { SettingsPage } from './pages/SettingsPage';
import type { AnalysisRunDetail, AnalysisRunSummary, DashboardMetrics, NavPage } from './types';

export function App() {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [analyses, setAnalyses] = useState<AnalysisRunSummary[]>([]);
  const [activeAnalysis, setActiveAnalysis] = useState<AnalysisRunDetail | null>(null);
  const [aiMode, setAiMode] = useState<string>('deterministic_corpus');
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const refreshOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, runs, settings] = await Promise.all([
        api.getDashboard(),
        api.getAnalyses(),
        api.getSettings(),
      ]);
      setMetrics(dash);
      setAnalyses(runs);
      setAiMode(settings.ai_mode);
      if (runs.length > 0 && !activeAnalysis) {
        const latest = await api.getAnalysis(runs[0].id);
        setActiveAnalysis(latest);
      }
    } catch {
      // Backend might still be starting during dev; pages show clean empty/error states
    } finally {
      setLoading(false);
    }
  }, [activeAnalysis]);

  useEffect(() => {
    refreshOverview();
  }, []);

  const handleSelectAnalysis = async (id: number) => {
    try {
      const detail = await api.getAnalysis(id);
      setActiveAnalysis(detail);
    } catch {
      // ignore
    }
  };

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      await api.seedDemoCorpus();
      await refreshOverview();
    } finally {
      setSeeding(false);
    }
  };

  const handleAnalysisComplete = async (detail: AnalysisRunDetail) => {
    setActiveAnalysis(detail);
    await refreshOverview();
    setActivePage('conflicts');
  };

  const handleAmendmentSimulated = async (updatedAnalysisId: number) => {
    await handleSelectAnalysis(updatedAnalysisId);
    await refreshOverview();
  };

  return (
    <Layout
      activePage={activePage}
      onNavigate={setActivePage}
      activeRunLabel={activeAnalysis ? `#${activeAnalysis.id} ${activeAnalysis.feature.product_name}` : undefined}
      aiMode={aiMode}
    >
      {activePage === 'dashboard' && (
        <DashboardPage
          metrics={metrics}
          loading={loading}
          onNavigate={setActivePage}
          onSelectAnalysis={handleSelectAnalysis}
          onSeedDemo={handleSeedDemo}
          seeding={seeding}
        />
      )}
      {activePage === 'analyzer' && (
        <FeatureAnalyzerPage onAnalysisComplete={handleAnalysisComplete} />
      )}
      {activePage === 'corpus' && <LegalCorpusPage onCorpusChanged={refreshOverview} />}
      {activePage === 'analysis' && (
        <RegulatoryAnalysisPage
          analysis={activeAnalysis}
          analyses={analyses}
          onSelectAnalysis={handleSelectAnalysis}
        />
      )}
      {activePage === 'conflicts' && (
        <ConflictMatrixPage
          analysis={activeAnalysis}
          analyses={analyses}
          onSelectAnalysis={handleSelectAnalysis}
        />
      )}
      {activePage === 'architecture' && (
        <ArchitectureDesignerPage
          analysis={activeAnalysis}
          analyses={analyses}
          onSelectAnalysis={handleSelectAnalysis}
        />
      )}
      {activePage === 'amendments' && (
        <AmendmentSimulatorPage
          analyses={analyses}
          onAmendmentSimulated={handleAmendmentSimulated}
        />
      )}
      {activePage === 'reports' && (
        <ComplianceReportsPage
          analyses={analyses}
          activeAnalysisId={activeAnalysis?.id}
        />
      )}
      {activePage === 'settings' && <SettingsPage onSettingsUpdated={refreshOverview} />}
    </Layout>
  );
}

export default App;
