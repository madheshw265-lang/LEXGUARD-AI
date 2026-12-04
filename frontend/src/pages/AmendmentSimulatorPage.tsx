import React, { useEffect, useState } from 'react';
import { ArrowRight, FlaskConical, Loader2, Sparkles } from 'lucide-react';
import type { AmendmentImpact, AmendmentItem, AnalysisRunSummary, LegalDocument } from '../types';
import { api } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';

interface AmendmentSimulatorPageProps {
  analyses: AnalysisRunSummary[];
  onAmendmentSimulated: (updatedAnalysisId: number) => void;
}

export const AmendmentSimulatorPage: React.FC<AmendmentSimulatorPageProps> = ({
  analyses,
  onAmendmentSimulated,
}) => {
  const [documents, setDocuments] = useState<LegalDocument[]>([]);
  const [amendments, setAmendments] = useState<AmendmentItem[]>([]);
  const [documentId, setDocumentId] = useState<number>(0);
  const [analysisRunId, setAnalysisRunId] = useState<number>(0);
  const [amendmentType, setAmendmentType] = useState<'MODIFY_SECTION' | 'NEW_SECTION'>('MODIFY_SECTION');
  const [sectionNumber, setSectionNumber] = useState('Section 4.2');
  const [title, setTitle] = useState('Simulated Amendment: Cross-Border Pseudonymized Audit Gateway Exception');
  const [simulatedText, setSimulatedText] = useState(
    'Section 4.2 (Simulated Amendment): Controllers subject to statutory cross-border supervisory audit directives may replicate pseudonymized, customer-key-encrypted audit digests outside the primary region, provided raw personal identifiers remain strictly localized and subject to verifiable 30-day erasure upon cryptographic key destruction.'
  );
  const [rationale, setRationale] = useState(
    'Hypothetical regulatory update introducing a technical safe-harbor for pseudonymized audit digests.'
  );

  const [submitting, setSubmitting] = useState(false);
  const [impact, setImpact] = useState<AmendmentImpact | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getDocuments(), api.getAmendments()])
      .then(([docs, amends]) => {
        setDocuments(docs);
        setAmendments(amends);
        if (docs.length > 0) setDocumentId(docs[0].id);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load data.'));
  }, []);

  useEffect(() => {
    if (analyses.length > 0 && !analysisRunId) {
      setAnalysisRunId(analyses[0].id);
    }
  }, [analyses, analysisRunId]);

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!documentId) {
      setError('Select a regulatory document first.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.simulateAmendment({
        document_id: documentId,
        section_number: sectionNumber.trim(),
        amendment_type: amendmentType,
        title: title.trim(),
        simulated_text: simulatedText.trim(),
        rationale: rationale.trim(),
        analysis_run_id: analysisRunId || undefined,
      });
      setImpact(res);
      const updatedList = await api.getAmendments();
      setAmendments(updatedList);
      onAmendmentSimulated(res.updated_analysis_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Simulation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const inspectExisting = async (id: number) => {
    try {
      const res = await api.getAmendmentImpact(id);
      setImpact(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load impact.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Regulatory Amendment Simulator
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Inject simulated statutory amendments in an isolated layer and automatically trigger Agent 6 re-evaluation.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/40 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-200">
          <Sparkles className="h-3.5 w-3.5" />
          SIMULATED, NOT ACTUAL LAW
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSimulate}
          className="space-y-4 rounded-xl border border-slate-800 bg-[#0a1224] p-5 lg:col-span-7"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-400">Target Regulation Document</label>
              <select
                value={documentId}
                onChange={(e) => setDocumentId(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
              >
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.regulation_name} ({d.jurisdiction})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400">Baseline Analysis Run</label>
              <select
                value={analysisRunId}
                onChange={(e) => setAnalysisRunId(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
              >
                <option value={0}>Auto-select latest run</option>
                {analyses.map((a) => (
                  <option key={a.id} value={a.id}>
                    Run #{a.id}: {a.product_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-400">Amendment Action</label>
              <select
                value={amendmentType}
                onChange={(e) =>
                  setAmendmentType(e.target.value as 'MODIFY_SECTION' | 'NEW_SECTION')
                }
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="MODIFY_SECTION">Modify Existing Section</option>
                <option value="NEW_SECTION">Add New Simulated Section</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Section Identifier</label>
              <input
                required
                value={sectionNumber}
                onChange={(e) => setSectionNumber(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400">Amendment Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400">
              Simulated Statutory Provision Text (kept separate from authoritative corpus)
            </label>
            <textarea
              required
              rows={4}
              value={simulatedText}
              onChange={(e) => setSimulatedText(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3 py-2 font-mono text-xs text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400">Simulation Rationale</label>
            <input
              value={rationale}
              onChange={(e) => setRationale(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Injecting Amendment & Re-Evaluating Pipeline...
              </>
            ) : (
              <>
                <FlaskConical className="h-4 w-4" />
                Inject Simulated Amendment & Re-Evaluate
              </>
            )}
          </button>
        </form>

        {/* Past Amendments */}
        <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0a1224] p-5 lg:col-span-5">
          <div className="text-sm font-semibold text-white">Simulated Amendment History</div>
          {amendments.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No simulated amendments injected yet.
            </div>
          ) : (
            <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
              {amendments.map((am) => (
                <button
                  key={am.id}
                  onClick={() => inspectExisting(am.id)}
                  className="w-full rounded-lg border border-slate-800 bg-[#060b18] p-3 text-left transition hover:border-violet-500/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-violet-300">{am.section_number}</span>
                    <StatusBadge status="SIMULATED, NOT ACTUAL LAW" />
                  </div>
                  <div className="mt-1 text-xs font-semibold text-white">{am.title}</div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    {am.regulation_name} • {new Date(am.created_at).toLocaleString()}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Impact Diff View */}
      {impact && (
        <div className="space-y-4 rounded-xl border border-violet-500/30 bg-[#0a1224] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-violet-400">
                Agent 6 Impact & Re-Evaluation Diff ({impact.amendment.label})
              </div>
              <h2 className="mt-0.5 text-lg font-bold text-white">{impact.amendment.title}</h2>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded bg-slate-800 px-2.5 py-1 text-slate-300">
                Previous Run #{impact.previous_analysis_id ?? 'N/A'}
              </span>
              <ArrowRight className="h-4 w-4 text-violet-400" />
              <span className="rounded bg-violet-500/20 px-2.5 py-1 font-semibold text-violet-200">
                Updated Run #{impact.updated_analysis_id}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-slate-800 bg-[#060b18] p-3.5">
              <div className="text-[11px] font-semibold uppercase text-slate-400">Affected Sections</div>
              <div className="mt-1.5 text-xs text-white">
                {impact.affected_sections.join(', ') || 'None'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#060b18] p-3.5">
              <div className="text-[11px] font-semibold uppercase text-slate-400">Conflict Count Shift</div>
              <div className="mt-1.5 font-mono text-sm text-white">
                {impact.previous_conflicts_count} → {impact.updated_conflicts_count}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#060b18] p-3.5">
              <div className="text-[11px] font-semibold uppercase text-slate-400">
                Affected Architecture Components
              </div>
              <div className="mt-1.5 text-xs text-blue-300">
                {impact.affected_architecture_components.join(', ') || 'None'}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-4 font-medium">Dimension</th>
                  <th className="py-2 pr-4 font-medium">Previous State</th>
                  <th className="py-2 pr-4 font-medium">Updated State</th>
                  <th className="py-2 font-medium">Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {impact.diff_summary.map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 pr-4 font-medium text-white">{row.category}</td>
                    <td className="py-2.5 pr-4 text-slate-400">{row.previous}</td>
                    <td className="py-2.5 pr-4 text-slate-200">{row.updated}</td>
                    <td className="py-2.5">
                      <StatusBadge status={row.impact_level} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
