import React from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import type { AnalysisRunDetail, AnalysisRunSummary } from '../types';
import { ArchitectureDiagram } from '../components/ArchitectureDiagram';
import { StatusBadge } from '../components/StatusBadge';

interface ArchitectureDesignerPageProps {
  analysis: AnalysisRunDetail | null;
  analyses: AnalysisRunSummary[];
  onSelectAnalysis: (id: number) => void;
}

export const ArchitectureDesignerPage: React.FC<ArchitectureDesignerPageProps> = ({
  analysis,
  analyses,
  onSelectAnalysis,
}) => {
  const arch = analysis?.architecture;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Architecture Designer & Rights Protection
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Compliant system topology engineered by Agent 4 and verified against mandatory statutory rights.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {arch && <StatusBadge status={arch.approval_status} size="md" />}
          {analyses.length > 0 && (
            <select
              value={analysis?.id || ''}
              onChange={(e) => onSelectAnalysis(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-[#0a1224] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            >
              {analyses.map((a) => (
                <option key={a.id} value={a.id}>
                  Run #{a.id}: {a.product_name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {!arch ? (
        <div className="rounded-xl border border-slate-800 bg-[#0a1224] p-12 text-center text-sm text-slate-400">
          Select or run a feature analysis to view the compliant architecture specification.
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-slate-800 bg-[#0a1224] p-5">
            <div className="flex items-center gap-2 text-base font-semibold text-white">
              <ShieldCheck className="h-5 w-5 text-blue-400" />
              {arch.title}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{arch.summary}</p>
          </div>

          {/* Interactive Layered Diagram */}
          <ArchitectureDiagram
            components={arch.components}
            edges={arch.edges}
            approvalStatus={arch.approval_status}
          />

          {/* Mandatory Rights Violations (if any) */}
          {arch.rights_violations.length > 0 && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-rose-200">
                <ShieldAlert className="h-5 w-5 text-rose-400" />
                Mandatory Statutory Rights Protection — Blocking Violations ({arch.rights_violations.length})
              </div>
              {arch.rights_violations.map((v, idx) => (
                <div key={idx} className="rounded-lg border border-rose-500/30 bg-[#060b18] p-4 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-rose-300">{v.right_category}</span>
                    <span className="text-slate-400">•</span>
                    <span className="text-white">
                      {v.regulation_name} ({v.section_number})
                    </span>
                  </div>
                  <blockquote className="border-l-2 border-rose-500/60 pl-3 font-mono text-xs text-slate-300">
                    "{v.exact_quotation}"
                  </blockquote>
                  <p className="text-xs text-rose-200">{v.explanation}</p>
                  <div className="rounded border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">
                    <span className="font-semibold">Compliant Alternative: </span>
                    {v.compliant_alternative}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Control Specifications */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[
              { title: 'Regional Data Storage', body: arch.regional_storage_plan },
              { title: 'Encryption Controls', body: arch.encryption_controls },
              { title: 'Access Controls & IAM', body: arch.access_controls },
              { title: 'Audit Gateways & Services', body: arch.audit_services },
              { title: 'Data Deletion Workflow', body: arch.data_deletion_workflow },
            ].map((block) => (
              <div key={block.title} className="rounded-xl border border-slate-800 bg-[#0a1224] p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                  {block.title}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{block.body}</p>
              </div>
            ))}

            <div className="rounded-xl border border-slate-800 bg-[#0a1224] p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Unresolved Legal Uncertainties
              </div>
              {arch.unresolved_uncertainties.length === 0 ? (
                <p className="mt-2 text-xs text-slate-400">None flagged.</p>
              ) : (
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-300">
                  {arch.unresolved_uncertainties.map((u, idx) => (
                    <li key={idx}>{u}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Compliance Mapping Table */}
          {arch.compliance_mapping.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-[#0a1224] p-5">
              <div className="mb-3 text-sm font-semibold text-white">
                Obligation-to-Architecture Compliance Mapping
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2 pr-4 font-medium">Obligation / Section</th>
                      <th className="py-2 pr-4 font-medium">Architecture Component</th>
                      <th className="py-2 font-medium">Control Mechanism</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {arch.compliance_mapping.map((row, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 pr-4 font-medium text-blue-300">{row.obligation}</td>
                        <td className="py-2.5 pr-4 text-white">{row.component}</td>
                        <td className="py-2.5 text-slate-300">{row.control}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
