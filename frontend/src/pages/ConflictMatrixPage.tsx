import React, { useState } from 'react';
import { ChevronDown, ChevronRight, GitCompare } from 'lucide-react';
import type { AnalysisRunDetail, AnalysisRunSummary } from '../types';
import { StatusBadge } from '../components/StatusBadge';

interface ConflictMatrixPageProps {
  analysis: AnalysisRunDetail | null;
  analyses: AnalysisRunSummary[];
  onSelectAnalysis: (id: number) => void;
}

export const ConflictMatrixPage: React.FC<ConflictMatrixPageProps> = ({
  analysis,
  analyses,
  onSelectAnalysis,
}) => {
  const [expandedId, setExpandedId] = useState<number | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Formal Legal Conflict Matrix</h1>
          <p className="mt-1 text-sm text-slate-400">
            Cross-jurisdictional conflicts verified with dual verbatim statutory quotations and technical workarounds.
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
                Run #{a.id}: {a.product_name} ({a.conflicts_count} conflicts)
              </option>
            ))}
          </select>
        )}
      </div>

      {!analysis ? (
        <div className="rounded-xl border border-slate-800 bg-[#0a1224] p-12 text-center text-sm text-slate-400">
          Select or run a feature analysis to view the formal conflict matrix.
        </div>
      ) : analysis.conflicts.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0a1224] p-8 text-center text-sm text-slate-400">
          <GitCompare className="mx-auto h-8 w-8 text-slate-600" />
          <p className="mt-2 text-slate-200">No inter-framework conflicts detected for this run.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0a1224]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0d162b] text-slate-300">
                  <th className="p-3 font-semibold"></th>
                  <th className="p-3 font-semibold">Conflict ID</th>
                  <th className="p-3 font-semibold">Regulation A / Section A</th>
                  <th className="p-3 font-semibold">Regulation B / Section B</th>
                  <th className="p-3 font-semibold">Conflict Type</th>
                  <th className="p-3 font-semibold">Technical Impact</th>
                  <th className="p-3 font-semibold">Evidence Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {analysis.conflicts.map((c) => {
                  const isOpen = expandedId === c.id;
                  return (
                    <React.Fragment key={c.id}>
                      <tr
                        onClick={() => setExpandedId(isOpen ? null : c.id)}
                        className="cursor-pointer transition hover:bg-slate-800/40"
                      >
                        <td className="p-3 text-slate-400">
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </td>
                        <td className="p-3 font-mono font-semibold text-blue-300">
                          {c.conflict_code}
                        </td>
                        <td className="p-3">
                          <div className="font-medium text-white">{c.regulation_a}</div>
                          <div className="font-mono text-[11px] text-slate-400">{c.section_a}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-medium text-white">{c.regulation_b}</div>
                          <div className="font-mono text-[11px] text-slate-400">{c.section_b}</div>
                        </td>
                        <td className="p-3">
                          <StatusBadge status={c.conflict_type} />
                        </td>
                        <td className="max-w-xs p-3 text-slate-300">{c.technical_impact}</td>
                        <td className="p-3">
                          <StatusBadge status={c.evidence_validation_status} />
                        </td>
                      </tr>

                      {isOpen && (
                        <tr className="bg-[#060b18]">
                          <td colSpan={7} className="p-5">
                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                              <div className="rounded-lg border border-slate-800 bg-[#0a1224] p-4">
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-400">
                                  Provision A — {c.regulation_a} ({c.section_a})
                                </div>
                                <div className="mt-1 font-mono text-[10px] text-slate-500">
                                  Source ID: {c.source_id_a}
                                </div>
                                <blockquote className="mt-2 border-l-2 border-blue-500/50 pl-3 font-mono text-xs leading-relaxed text-slate-200">
                                  "{c.exact_quotation_a}"
                                </blockquote>
                              </div>

                              <div className="rounded-lg border border-slate-800 bg-[#0a1224] p-4">
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-violet-400">
                                  Provision B — {c.regulation_b} ({c.section_b})
                                </div>
                                <div className="mt-1 font-mono text-[10px] text-slate-500">
                                  Source ID: {c.source_id_b}
                                </div>
                                <blockquote className="mt-2 border-l-2 border-violet-500/50 pl-3 font-mono text-xs leading-relaxed text-slate-200">
                                  "{c.exact_quotation_b}"
                                </blockquote>
                              </div>
                            </div>

                            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
                              <div className="rounded-lg border border-slate-800 bg-[#0a1224] p-3.5">
                                <div className="text-[11px] font-semibold uppercase text-slate-400">
                                  Conflict Explanation
                                </div>
                                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                                  {c.explanation}
                                </p>
                              </div>
                              <div className="rounded-lg border border-slate-800 bg-[#0a1224] p-3.5">
                                <div className="text-[11px] font-semibold uppercase text-emerald-400">
                                  Proposed Technical Workaround
                                </div>
                                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                                  {c.proposed_workaround}
                                </p>
                              </div>
                              <div className="rounded-lg border border-slate-800 bg-[#0a1224] p-3.5">
                                <div className="text-[11px] font-semibold uppercase text-amber-400">
                                  Remaining Legal Uncertainty
                                </div>
                                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                                  {c.remaining_legal_uncertainty}
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
