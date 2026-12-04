import React from 'react';
import { CheckCircle2, FileCheck2, GitCommit, Scale } from 'lucide-react';
import type { AnalysisRunDetail, AnalysisRunSummary } from '../types';
import { StatusBadge } from '../components/StatusBadge';

interface RegulatoryAnalysisPageProps {
  analysis: AnalysisRunDetail | null;
  analyses: AnalysisRunSummary[];
  onSelectAnalysis: (id: number) => void;
}

export const RegulatoryAnalysisPage: React.FC<RegulatoryAnalysisPageProps> = ({
  analysis,
  analyses,
  onSelectAnalysis,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Regulatory Analysis & Evidence Ledger
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Structured obligations extracted by Agent 2 and character-verified by Agent 5 & Python Citation Validator.
          </p>
        </div>

        {analyses.length > 0 && (
          <select
            value={analysis?.id || ''}
            onChange={(e) => onSelectAnalysis(Number(e.target.value))}
            className="rounded-lg border border-slate-700 bg-[#0a1224] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          >
            {analyses.map((a) => (
              <option key={a.id} value={a.id}>
                Run #{a.id}: {a.product_name} ({a.validation_status})
              </option>
            ))}
          </select>
        )}
      </div>

      {!analysis ? (
        <div className="rounded-xl border border-slate-800 bg-[#0a1224] p-12 text-center text-sm text-slate-400">
          Run a feature analysis first to inspect extracted obligations and LangGraph trace.
        </div>
      ) : (
        <>
          {/* LangGraph Workflow Trace */}
          <div className="rounded-xl border border-slate-800 bg-[#0a1224] p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <GitCommit className="h-4 w-4 text-violet-400" />
                Multi-Agent LangGraph Execution Trace
              </div>
              <StatusBadge status={analysis.validation_status} size="md" />
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {analysis.workflow_trace.map((step, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-slate-800 bg-[#060b18] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-blue-300">{step.agent}</span>
                    <StatusBadge status={step.status} />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300">{step.summary}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Extracted Legal Obligations */}
          <div className="rounded-xl border border-slate-800 bg-[#0a1224] p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
              <Scale className="h-4 w-4 text-blue-400" />
              Extracted Legal Obligations ({analysis.obligations.length})
            </div>

            {analysis.obligations.length === 0 ? (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
                UNVERIFIED – INSUFFICIENT LEGAL EVIDENCE: No statutory obligations in the uploaded
                corpus matched the proposed feature.
              </div>
            ) : (
              <div className="space-y-3">
                {analysis.obligations.map((ob) => (
                  <div
                    key={ob.id}
                    className="rounded-xl border border-slate-800 bg-[#060b18] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-blue-500/15 px-2 py-0.5 text-xs font-semibold text-blue-300">
                          {ob.regulation_name}
                        </span>
                        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-200">
                          {ob.section_number}
                        </span>
                        <span className="rounded bg-violet-500/15 px-2 py-0.5 text-[11px] text-violet-300">
                          {ob.jurisdiction}
                        </span>
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                          {ob.obligation_type}
                        </span>
                        {ob.right_category && (
                          <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-300">
                            Right: {ob.right_category}
                          </span>
                        )}
                      </div>
                      <StatusBadge status={ob.verification_status} />
                    </div>

                    <p className="mt-2.5 text-sm text-slate-200">{ob.summary}</p>

                    <blockquote className="mt-2.5 border-l-2 border-emerald-500/50 bg-[#0a1224] p-3 font-mono text-xs leading-relaxed text-slate-300">
                      "{ob.exact_quotation}"
                    </blockquote>

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                      <span>File: {ob.document_filename}</span>
                      <span>•</span>
                      <span className="font-mono">Source ID: {ob.source_id}</span>
                      {ob.page_number && (
                        <>
                          <span>•</span>
                          <span>Page {ob.page_number}</span>
                        </>
                      )}
                      {ob.is_simulated && (
                        <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-violet-300">
                          SIMULATED, NOT ACTUAL LAW
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Independent Citation Verification Audit */}
          <div className="rounded-xl border border-slate-800 bg-[#0a1224] p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
              <FileCheck2 className="h-4 w-4 text-emerald-400" />
              Independent Citation Validator Audit ({analysis.citation_validations.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3 font-medium">Claim Type</th>
                    <th className="py-2 pr-3 font-medium">Regulation / Section</th>
                    <th className="py-2 pr-3 font-medium">Source ID</th>
                    <th className="py-2 pr-3 font-medium">Status</th>
                    <th className="py-2 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {analysis.citation_validations.map((cv) => (
                    <tr key={cv.id}>
                      <td className="py-2.5 pr-3 font-mono text-slate-300">{cv.claim_type}</td>
                      <td className="py-2.5 pr-3 text-white">
                        {cv.regulation_name} ({cv.section_number})
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-blue-300">{cv.source_id}</td>
                      <td className="py-2.5 pr-3">
                        <StatusBadge status={cv.verification_status} />
                      </td>
                      <td className="py-2.5 text-slate-400">
                        {cv.failure_reason || (
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Character-for-character match
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
