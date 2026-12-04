import React from 'react';
import {
  AlertOctagon,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  FileCheck,
  GitCompare,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DashboardMetrics, NavPage } from '../types';
import { StatusBadge } from '../components/StatusBadge';

interface DashboardPageProps {
  metrics: DashboardMetrics | null;
  loading: boolean;
  onNavigate: (page: NavPage) => void;
  onSelectAnalysis: (analysisId: number) => void;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
}

const PIE_COLORS = ['#ef4444', '#f59e0b', '#3b82f6', '#10b981'];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  metrics,
  loading,
  onNavigate,
  onSelectAnalysis,
  onSeedDemo,
  seeding,
}) => {
  if (loading && !metrics) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        Loading compliance telemetry...
      </div>
    );
  }

  const m = metrics || {
    total_documents: 0,
    total_sections: 0,
    features_analyzed: 0,
    detected_conflicts: 0,
    verified_citations: 0,
    failed_validations: 0,
    pending_reviews: 0,
    recent_analyses: [],
    conflicts_by_type: [],
    obligations_by_jurisdiction: [],
  };

  const statCards = [
    { label: 'Documents Uploaded', value: m.total_documents, icon: BookOpen, color: 'text-blue-400' },
    { label: 'Statutory Sections Indexed', value: m.total_sections, icon: Database, color: 'text-violet-400' },
    { label: 'Features Analyzed', value: m.features_analyzed, icon: Cpu, color: 'text-cyan-400' },
    { label: 'Detected Conflicts', value: m.detected_conflicts, icon: GitCompare, color: 'text-rose-400' },
    { label: 'Verified Citations', value: m.verified_citations, icon: FileCheck, color: 'text-emerald-400' },
    { label: 'Failed Validations', value: m.failed_validations, icon: AlertOctagon, color: 'text-amber-400' },
    { label: 'Pending Reviews', value: m.pending_reviews, icon: Clock, color: 'text-indigo-400' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Regulatory Conflict & Compliance Command
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Evidence-locked multi-agent pipeline grounded strictly in your uploaded statutory corpus.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {m.total_documents === 0 && (
            <button
              onClick={onSeedDemo}
              disabled={seeding}
              className="inline-flex items-center gap-2 rounded-lg border border-violet-500/40 bg-violet-600/20 px-4 py-2 text-sm font-medium text-violet-200 transition hover:bg-violet-600/30 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {seeding ? 'Seeding Demo Corpus...' : 'Load Synthetic Demo Corpus'}
            </button>
          )}
          <button
            onClick={() => onNavigate('analyzer')}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:brightness-110"
          >
            <Cpu className="h-4 w-4" />
            Analyze Product Feature
          </button>
        </div>
      </div>

      {/* 7 Required KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-800/90 bg-[#0a1224] p-4 shadow-sm transition hover:border-slate-700"
            >
              <div className="flex items-center justify-between">
                <Icon className={`h-4 w-4 ${card.color}`} />
                <span className="font-mono text-2xl font-bold text-white">{card.value}</span>
              </div>
              <div className="mt-2.5 text-xs font-medium text-slate-400">{card.label}</div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800/90 bg-[#0a1224] p-5">
          <h2 className="text-sm font-semibold text-white">Obligations by Jurisdiction</h2>
          <p className="mt-0.5 text-xs text-slate-400">Verified statutory obligations extracted from corpus</p>
          <div className="mt-4 h-60">
            {m.obligations_by_jurisdiction.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={m.obligations_by_jurisdiction}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="jurisdiction" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                    }}
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                Run a feature analysis to populate jurisdiction telemetry.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0a1224] p-5">
          <h2 className="text-sm font-semibold text-white">Conflict Classification Breakdown</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Direct legal conflicts vs conditional tensions vs technical challenges
          </p>
          <div className="mt-4 h-60">
            {m.conflicts_by_type.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={m.conflicts_by_type}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={84}
                    paddingAngle={4}
                  >
                    {m.conflicts_by_type.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                No conflict runs recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Analyses */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0a1224] p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">Recent Multi-Agent Analysis Runs</h2>
            <p className="text-xs text-slate-400">Click any run to inspect obligations, conflict matrix, and architecture</p>
          </div>
          <button
            onClick={() => onNavigate('corpus')}
            className="text-xs font-medium text-blue-400 hover:text-blue-300"
          >
            Inspect Legal Corpus →
          </button>
        </div>

        {m.recent_analyses.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-800 p-8 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-slate-600" />
            <p className="mt-2 text-sm text-slate-300">No feature analyses yet.</p>
            <p className="mt-1 text-xs text-slate-500">
              Load the synthetic demo corpus or upload your own legal documents, then run Feature Analyzer.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Run</th>
                  <th className="py-2.5 pr-4 font-medium">Product / Feature</th>
                  <th className="py-2.5 pr-4 font-medium">Obligations</th>
                  <th className="py-2.5 pr-4 font-medium">Conflicts</th>
                  <th className="py-2.5 pr-4 font-medium">Validation</th>
                  <th className="py-2.5 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {m.recent_analyses.map((run) => (
                  <tr
                    key={run.id}
                    onClick={() => {
                      onSelectAnalysis(run.id);
                      onNavigate('conflicts');
                    }}
                    className="cursor-pointer transition hover:bg-slate-800/40"
                  >
                    <td className="py-3 pr-4 font-mono text-blue-300">
                      #{run.id}
                      {run.is_amendment_rerun && (
                        <span className="ml-1.5 rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] text-violet-300">
                          AMENDMENT
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-medium text-white">{run.product_name}</div>
                      <div className="max-w-md truncate text-slate-400">{run.proposed_feature}</div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-200">{run.obligations_count}</td>
                    <td className="py-3 pr-4 font-mono text-slate-200">{run.conflicts_count}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={run.validation_status} />
                    </td>
                    <td className="py-3 text-slate-400">
                      {new Date(run.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
