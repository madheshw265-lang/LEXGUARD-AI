import React from 'react';
import { ArrowRight, Database, Globe, Lock, Server, Shield, ShieldAlert } from 'lucide-react';
import type { ArchitectureComponent, ArchitectureEdge } from '../types';

interface ArchitectureDiagramProps {
  components: ArchitectureComponent[];
  edges: ArchitectureEdge[];
  approvalStatus: string;
}

const LAYER_ORDER: ArchitectureComponent['layer'][] = [
  'edge',
  'security',
  'compute',
  'storage',
  'governance',
];

const LAYER_META: Record<
  ArchitectureComponent['layer'],
  { label: string; accent: string; icon: React.FC<{ className?: string }> }
> = {
  edge: { label: 'Edge & Ingress', accent: 'border-blue-500/30 bg-blue-500/5', icon: Globe },
  security: { label: 'Security & IAM', accent: 'border-violet-500/30 bg-violet-500/5', icon: Lock },
  compute: { label: 'Processing & Policy', accent: 'border-cyan-500/30 bg-cyan-500/5', icon: Server },
  storage: { label: 'Regional Data Stores', accent: 'border-emerald-500/30 bg-emerald-500/5', icon: Database },
  governance: { label: 'Audit & Rights Engine', accent: 'border-amber-500/30 bg-amber-500/5', icon: Shield },
};

export const ArchitectureDiagram: React.FC<ArchitectureDiagramProps> = ({
  components,
  edges,
  approvalStatus,
}) => {
  if (!components.length) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0a1224] p-8 text-center text-sm text-slate-400">
        No architecture components generated yet.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {approvalStatus === 'BLOCKED' && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          <ShieldAlert className="h-5 w-5 shrink-0 text-rose-400" />
          <div>
            <span className="font-semibold">Architecture Approval Blocked:</span> Mandatory statutory rights
            protection checks detected unresolved violations. Review the violations panel below.
          </div>
        </div>
      )}

      {/* Layered Component Diagram */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        {LAYER_ORDER.map((layer) => {
          const items = components.filter((c) => c.layer === layer);
          if (!items.length) return null;
          const meta = LAYER_META[layer];
          const LayerIcon = meta.icon;
          return (
            <div
              key={layer}
              className={`flex flex-col gap-3 rounded-xl border p-3.5 ${meta.accent}`}
            >
              <div className="flex items-center gap-2 border-b border-slate-800/80 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <LayerIcon className="h-4 w-4 text-blue-400" />
                {meta.label}
              </div>

              {items.map((comp) => (
                <div
                  key={comp.id}
                  className="rounded-lg border border-slate-800 bg-[#0b1326] p-3 shadow-sm transition hover:border-blue-500/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-semibold text-white">{comp.name}</div>
                    <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-blue-300">
                      {comp.region}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{comp.description}</p>

                  {comp.controls.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {comp.controls.map((ctrl, idx) => (
                        <span
                          key={idx}
                          className="rounded border border-violet-500/25 bg-violet-500/10 px-1.5 py-0.5 text-[10px] text-violet-200"
                        >
                          {ctrl}
                        </span>
                      ))}
                    </div>
                  )}

                  {comp.satisfied_obligations.length > 0 && (
                    <div className="mt-2 border-t border-slate-800/70 pt-2 text-[10px] text-emerald-300/90">
                      Satisfies: {comp.satisfied_obligations.join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Data Flow Edges */}
      {edges.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-[#0a1224] p-4">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Verified Data & Control Flows
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
            {edges.map((edge, idx) => {
              const fromComp = components.find((c) => c.id === edge.from)?.name || edge.from;
              const toComp = components.find((c) => c.id === edge.to)?.name || edge.to;
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/90 bg-[#0d162c] px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-1.5 text-slate-200">
                    <span className="truncate font-medium">{fromComp}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                    <span className="truncate font-medium">{toComp}</span>
                  </div>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] ${
                      edge.encrypted
                        ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {edge.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
