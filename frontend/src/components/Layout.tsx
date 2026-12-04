import React from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Cpu,
  FileText,
  FlaskConical,
  GitCompare,
  LayoutDashboard,
  Scale,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import type { NavPage } from '../types';

interface LayoutProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  activeRunLabel?: string;
  aiMode?: string;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavPage; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analyzer', label: 'Feature Analyzer', icon: Cpu },
  { id: 'corpus', label: 'Legal Corpus', icon: BookOpen },
  { id: 'analysis', label: 'Regulatory Analysis', icon: Scale },
  { id: 'conflicts', label: 'Conflict Matrix', icon: GitCompare },
  { id: 'architecture', label: 'Architecture Designer', icon: ShieldCheck },
  { id: 'amendments', label: 'Amendment Simulator', icon: FlaskConical },
  { id: 'reports', label: 'Compliance Reports', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const DISCLAIMER_TEXT =
  'LexGuard AI generates compliance-engineering drafts for informational and technical planning purposes. It does not provide formal legal counsel, legal opinions, or guaranteed regulatory compliance. All conclusions require review by qualified legal professionals.';

export const Layout: React.FC<LayoutProps> = ({
  activePage,
  onNavigate,
  activeRunLabel,
  aiMode,
  children,
}) => {
  return (
    <div className="flex min-h-screen bg-[#060b18] text-slate-100">
      {/* Sidebar */}
      <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-slate-800/80 bg-[#080f20]">
        <div className="flex items-center gap-3 border-b border-slate-800/80 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-lg shadow-blue-500/20">
            <Scale className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-white">LexGuard AI</div>
            <div className="text-[11px] font-medium text-blue-400">Compliance Engineering</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-all ${
                  active
                    ? 'border border-blue-500/30 bg-gradient-to-r from-blue-600/20 to-violet-600/15 text-white shadow-sm'
                    : 'border border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-400' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4 space-y-2.5">
          <div className="rounded-lg border border-slate-800 bg-[#0b1428] p-3">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Activity className="h-3.5 w-3.5 text-violet-400" />
              Engine Status
            </div>
            <div className="mt-1.5 text-xs text-slate-200">
              {aiMode === 'gemini' ? 'Gemini + Corpus Verifier' : 'Corpus-Grounded Verifier'}
            </div>
            {activeRunLabel && (
              <div className="mt-1 truncate text-[11px] text-blue-400">Active: {activeRunLabel}</div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Prominent Disclaimer Banner */}
        <header className="sticky top-0 z-20 border-b border-amber-500/20 bg-[#080f20]/95 backdrop-blur">
          <div className="flex items-center gap-3 bg-amber-500/5 px-6 py-2.5 text-xs text-amber-200/90">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            <p className="leading-snug">{DISCLAIMER_TEXT}</p>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
};
