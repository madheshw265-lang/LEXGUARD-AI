import React, { useEffect, useState } from 'react';
import { Download, FileText, Loader2 } from 'lucide-react';
import type { AnalysisRunSummary, ComplianceReportItem } from '../types';
import { api } from '../api/client';

interface ComplianceReportsPageProps {
  analyses: AnalysisRunSummary[];
  activeAnalysisId?: number;
}

export const ComplianceReportsPage: React.FC<ComplianceReportsPageProps> = ({
  analyses,
  activeAnalysisId,
}) => {
  const [reports, setReports] = useState<ComplianceReportItem[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<number>(activeAnalysisId || 0);
  const [customTitle, setCustomTitle] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReports = async () => {
    try {
      const list = await api.getReports();
      setReports(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports.');
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  useEffect(() => {
    if (activeAnalysisId) {
      setSelectedRunId(activeAnalysisId);
    } else if (analyses.length > 0 && !selectedRunId) {
      setSelectedRunId(analyses[0].id);
    }
  }, [activeAnalysisId, analyses, selectedRunId]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRunId) {
      setError('Select an analysis run to generate a PDF report.');
      return;
    }
    setError(null);
    setGenerating(true);
    try {
      await api.generateReport(selectedRunId, customTitle.trim() || undefined);
      setCustomTitle('');
      await loadReports();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate report.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Compliance Reports (PDF)</h1>
        <p className="mt-1 text-sm text-slate-400">
          Generate formal compliance-engineering dossiers including conflict matrices, verbatim citations,
          rights validation, architecture specs, and amendment impact deltas.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      <form
        onSubmit={handleGenerate}
        className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-[#0a1224] p-5 md:grid-cols-12"
      >
        <div className="md:col-span-5">
          <label className="block text-xs font-medium text-slate-400">Analysis Run</label>
          <select
            value={selectedRunId}
            onChange={(e) => setSelectedRunId(Number(e.target.value))}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          >
            <option value={0}>-- Select an analysis run --</option>
            {analyses.map((a) => (
              <option key={a.id} value={a.id}>
                Run #{a.id}: {a.product_name} ({a.validation_status})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <label className="block text-xs font-medium text-slate-400">Report Title (Optional)</label>
          <input
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="e.g., Q4 FinPulse Compliance Dossier"
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex items-end md:col-span-3">
          <button
            type="submit"
            disabled={generating || !selectedRunId}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating PDF...
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" />
                Generate PDF Report
              </>
            )}
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-slate-800 bg-[#0a1224] p-5">
        <div className="mb-4 text-sm font-semibold text-white">
          Generated Compliance Reports ({reports.length})
        </div>

        {reports.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No PDF reports generated yet. Select an analysis run above and click Generate PDF Report.
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-800 bg-[#060b18] p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-blue-400" />
                    <span className="font-semibold text-sm text-white">{rep.title}</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                      Run #{rep.analysis_run_id}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400 line-clamp-2">{rep.executive_summary}</p>
                  <div className="mt-1 text-[10px] text-slate-500">
                    Generated {new Date(rep.created_at).toLocaleString()}
                  </div>
                </div>
                <a
                  href={api.getReportDownloadUrl(rep.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-blue-500/40 bg-blue-600/20 px-4 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-600/30"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
