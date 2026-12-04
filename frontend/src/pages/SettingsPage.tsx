import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Settings, ShieldCheck } from 'lucide-react';
import type { SystemSettings } from '../types';
import { api } from '../api/client';

interface SettingsPageProps {
  onSettingsUpdated: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onSettingsUpdated }) => {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gemini-2.5-flash');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getSettings()
      .then((s) => {
        setSettings(s);
        setModel(s.gemini_model);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load settings.'));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    setSaving(true);
    try {
      const updated = await api.updateSettings({
        gemini_api_key: apiKey.trim() || undefined,
        gemini_model: model.trim(),
      });
      setSettings(updated);
      setApiKey('');
      setSavedMsg('Backend AI configuration updated cleanly.');
      onSettingsUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Platform Settings</h1>
        <p className="mt-1 text-sm text-slate-400">
          Configure backend Google Gemini credentials (stored server-side only, never exposed in frontend code)
          and inspect deterministic evidence guardrails.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}
      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          {savedMsg}
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-[#0a1224] p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Settings className="h-4 w-4 text-blue-400" />
          Active Runtime Guardrails
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
          <div className="rounded-lg border border-slate-800 bg-[#060b18] p-3.5">
            <div className="text-slate-400">Orchestration Mode</div>
            <div className="mt-1 font-semibold text-white">
              {settings?.ai_mode === 'gemini'
                ? 'Google Gemini API + Strict Corpus Verifier'
                : 'Deterministic Corpus-Grounded Engine (No Key Required)'}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#060b18] p-3.5">
            <div className="text-slate-400">Database Backend</div>
            <div className="mt-1 font-mono text-blue-300">{settings?.database_backend || 'sqlite'}</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#060b18] p-3.5">
            <div className="text-slate-400">Independent Citation Validation</div>
            <div className="mt-1 flex items-center gap-1.5 text-emerald-300 font-semibold">
              <ShieldCheck className="h-4 w-4" /> Enforced Character-for-Character
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#060b18] p-3.5">
            <div className="text-slate-400">Mandatory Rights Protection</div>
            <div className="mt-1 flex items-center gap-1.5 text-emerald-300 font-semibold">
              <ShieldCheck className="h-4 w-4" /> Active (Blocks Non-Compliant Specs)
            </div>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-xl border border-slate-800 bg-[#0a1224] p-6"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <KeyRound className="h-4 w-4 text-violet-400" />
          Google Gemini API Configuration (Server-Side)
        </div>
        <p className="text-xs text-slate-400">
          Status:{' '}
          <span className={settings?.gemini_configured ? 'text-emerald-300' : 'text-amber-300'}>
            {settings?.gemini_configured
              ? 'API key configured on backend'
              : 'Not set — using deterministic corpus-grounded analysis fallback'}
          </span>
        </p>

        <div>
          <label className="block text-xs font-medium text-slate-400">
            Update Gemini API Key (optional; sent directly to backend memory)
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AIza..."
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3.5 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400">Gemini Model</label>
          <input
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3.5 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Configuration'}
        </button>
      </form>
    </div>
  );
};
