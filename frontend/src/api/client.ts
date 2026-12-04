import type {
  AmendmentImpact,
  AmendmentItem,
  AnalysisRunDetail,
  AnalysisRunSummary,
  ArchitectureSpec,
  ComplianceReportItem,
  ConflictItem,
  DashboardMetrics,
  FeatureAnalyzeRequest,
  LegalDocument,
  StatutorySection,
  SystemSettings,
} from '../types';

// In local development Vite proxies /api to FastAPI. In production set
// VITE_API_BASE_URL to the deployed FastAPI origin, for example
// https://lexguard-api.onrender.com.
const apiOrigin = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const API_BASE = `${apiOrigin}/api`;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options?.headers || {}),
    },
  });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    const raw = await res.text();
    if (raw) {
      try {
        const data = JSON.parse(raw);
        detail = data.detail || data.message || raw;
      } catch {
        detail = raw;
      }
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getDashboard: () => request<DashboardMetrics>('/dashboard'),

  // Documents & Corpus
  getDocuments: () => request<LegalDocument[]>('/documents'),
  uploadDocument: (formData: FormData) =>
    request<LegalDocument>('/documents/upload', { method: 'POST', body: formData }),
  getDocumentSections: (docId: number) =>
    request<StatutorySection[]>(`/documents/${docId}/sections`),
  searchSections: (q: string) =>
    request<StatutorySection[]>(`/sections/search?q=${encodeURIComponent(q)}`),
  seedDemoCorpus: () => request<{ seeded: number; message: string }>('/corpus/seed-demo', { method: 'POST' }),

  // Analysis
  analyzeFeature: (payload: FeatureAnalyzeRequest) =>
    request<AnalysisRunDetail>('/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAnalyses: () => request<AnalysisRunSummary[]>('/analyses'),
  getAnalysis: (id: number) => request<AnalysisRunDetail>(`/analysis/${id}`),
  getAnalysisConflicts: (id: number) => request<ConflictItem[]>(`/analysis/${id}/conflicts`),
  getAnalysisArchitecture: (id: number) =>
    request<ArchitectureSpec>(`/analysis/${id}/architecture`),

  // Amendments
  getAmendments: () => request<AmendmentItem[]>('/amendments'),
  simulateAmendment: (payload: {
    document_id: number;
    section_number: string;
    amendment_type: 'MODIFY_SECTION' | 'NEW_SECTION';
    title: string;
    simulated_text: string;
    rationale: string;
    analysis_run_id?: number;
  }) =>
    request<AmendmentImpact>('/amendments/simulate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAmendmentImpact: (id: number) => request<AmendmentImpact>(`/amendments/${id}/impact`),

  // Reports
  getReports: () => request<ComplianceReportItem[]>('/reports'),
  generateReport: (analysis_run_id: number, title?: string) =>
    request<ComplianceReportItem>('/reports/generate', {
      method: 'POST',
      body: JSON.stringify({ analysis_run_id, title }),
    }),
  getReportDownloadUrl: (id: number) => `${API_BASE}/reports/${id}`,

  // Settings
  getSettings: () => request<SystemSettings>('/settings'),
  updateSettings: (payload: { gemini_api_key?: string; gemini_model?: string }) =>
    request<SystemSettings>('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};
