import React from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert, Sparkles } from 'lucide-react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const normalized = status.toUpperCase();
  const pad = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  if (normalized === 'VERIFIED' || normalized === 'PASS' || normalized === 'APPROVED' || normalized === 'INDEXED') {
    return (
      <span className={`inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 font-medium text-emerald-300 ${pad}`}>
        <CheckCircle2 className="h-3 w-3" />
        {status}
      </span>
    );
  }

  if (
    normalized === 'DIRECT LEGAL CONFLICT' ||
    normalized === 'REJECTED' ||
    normalized === 'FAIL' ||
    normalized === 'BLOCKED' ||
    normalized === 'HIGH'
  ) {
    return (
      <span className={`inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/15 font-medium text-rose-300 ${pad}`}>
        <ShieldAlert className="h-3 w-3" />
        {status}
      </span>
    );
  }

  if (normalized === 'CONDITIONAL CONFLICT' || normalized === 'NEEDS_REVIEW' || normalized === 'MEDIUM') {
    return (
      <span className={`inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 font-medium text-amber-300 ${pad}`}>
        <AlertTriangle className="h-3 w-3" />
        {status}
      </span>
    );
  }

  if (normalized === 'SIMULATED' || normalized.includes('SIMULATED')) {
    return (
      <span className={`inline-flex items-center gap-1 rounded-full border border-violet-500/40 bg-violet-500/15 font-medium text-violet-300 ${pad}`}>
        <Sparkles className="h-3 w-3" />
        {status}
      </span>
    );
  }

  if (normalized.includes('UNVERIFIED') || normalized.includes('INSUFFICIENT')) {
    return (
      <span className={`inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 font-medium text-amber-200 ${pad}`}>
        <HelpCircle className="h-3 w-3" />
        {status}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border border-blue-500/30 bg-blue-500/10 font-medium text-blue-300 ${pad}`}>
      {status}
    </span>
  );
};
