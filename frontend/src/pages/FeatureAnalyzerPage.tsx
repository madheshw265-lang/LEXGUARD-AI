import React, { useState } from 'react';
import { Cpu, Loader2, Sparkles } from 'lucide-react';
import type { AnalysisRunDetail, FeatureAnalyzeRequest } from '../types';
import { api } from '../api/client';

interface FeatureAnalyzerPageProps {
  onAnalysisComplete: (analysis: AnalysisRunDetail) => void;
}

const DEMO_PRESET: FeatureAnalyzeRequest = {
  product_name: 'FinPulse Cross-Border Ledger',
  product_description:
    'Cloud-native multi-tenant treasury and customer onboarding platform operating across European and Asia-Pacific banking partners.',
  proposed_feature:
    'Centralized Global Audit & Telemetry Replication: Replicate all customer identity records, transaction logs, and account deletion requests in real time to a single global immutable audit warehouse outside EU-Demo for 7-year supervisory inspection, while allowing customer erasure requests to purge records.',
  business_sector: 'Financial Services / FinTech',
  applicable_jurisdictions: ['EU-Demo', 'APAC-Demo'],
  data_types: ['Customer PII', 'Financial Transaction Logs', 'Identity Verification Records'],
  storage_locations: ['Frankfurt (eu-central-1)', 'Singapore (ap-southeast-1)'],
  cross_border_details:
    'Continuous cross-border replication from EU-Demo customer clusters to APAC-Demo central audit cluster; immutable write-once storage prevents hard deletion.',
};

export const FeatureAnalyzerPage: React.FC<FeatureAnalyzerPageProps> = ({ onAnalysisComplete }) => {
  const [productName, setProductName] = useState(DEMO_PRESET.product_name);
  const [productDescription, setProductDescription] = useState(DEMO_PRESET.product_description);
  const [proposedFeature, setProposedFeature] = useState(DEMO_PRESET.proposed_feature);
  const [businessSector, setBusinessSector] = useState(DEMO_PRESET.business_sector);
  const [jurisdictionsInput, setJurisdictionsInput] = useState(
    DEMO_PRESET.applicable_jurisdictions.join(', ')
  );
  const [dataTypesInput, setDataTypesInput] = useState(DEMO_PRESET.data_types.join(', '));
  const [storageInput, setStorageInput] = useState(DEMO_PRESET.storage_locations.join(', '));
  const [crossBorderDetails, setCrossBorderDetails] = useState(DEMO_PRESET.cross_border_details);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const splitCsv = (val: string) =>
    val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload: FeatureAnalyzeRequest = {
        product_name: productName.trim(),
        product_description: productDescription.trim(),
        proposed_feature: proposedFeature.trim(),
        business_sector: businessSector.trim(),
        applicable_jurisdictions: splitCsv(jurisdictionsInput),
        data_types: splitCsv(dataTypesInput),
        storage_locations: splitCsv(storageInput),
        cross_border_details: crossBorderDetails.trim(),
      };
      const result = await api.analyzeFeature(payload);
      onAnalysisComplete(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze product feature.');
    } finally {
      setSubmitting(false);
    }
  };

  const loadPreset = () => {
    setProductName(DEMO_PRESET.product_name);
    setProductDescription(DEMO_PRESET.product_description);
    setProposedFeature(DEMO_PRESET.proposed_feature);
    setBusinessSector(DEMO_PRESET.business_sector);
    setJurisdictionsInput(DEMO_PRESET.applicable_jurisdictions.join(', '));
    setDataTypesInput(DEMO_PRESET.data_types.join(', '));
    setStorageInput(DEMO_PRESET.storage_locations.join(', '));
    setCrossBorderDetails(DEMO_PRESET.cross_border_details);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Feature Analyzer</h1>
          <p className="mt-1 text-sm text-slate-400">
            Submit a proposed software feature for 6-agent LangGraph retrieval, conflict detection,
            architecture engineering, and strict character-level citation verification.
          </p>
        </div>
        <button
          type="button"
          onClick={loadPreset}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          <Sparkles className="h-3.5 w-3.5 text-violet-400" />
          Load Localization vs Audit Demo Scenario
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-slate-800 bg-[#0a1224] p-6 shadow-xl"
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Product Name *
            </label>
            <input
              required
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              placeholder="e.g., FinPulse Cross-Border Ledger"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Business Sector *
            </label>
            <input
              required
              value={businessSector}
              onChange={(e) => setBusinessSector(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              placeholder="e.g., Financial Services, Healthcare, SaaS"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Product Description *
          </label>
          <textarea
            required
            rows={2}
            value={productDescription}
            onChange={(e) => setProductDescription(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Proposed Feature Specification *
          </label>
          <textarea
            required
            rows={4}
            value={proposedFeature}
            onChange={(e) => setProposedFeature(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Applicable Jurisdictions (comma-separated)
            </label>
            <input
              required
              value={jurisdictionsInput}
              onChange={(e) => setJurisdictionsInput(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Types of Data Processed
            </label>
            <input
              required
              value={dataTypesInput}
              onChange={(e) => setDataTypesInput(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Data Storage Locations
            </label>
            <input
              required
              value={storageInput}
              onChange={(e) => setStorageInput(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Cross-Border Data Transfer Details
          </label>
          <textarea
            required
            rows={2}
            value={crossBorderDetails}
            onChange={(e) => setCrossBorderDetails(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end border-t border-slate-800 pt-4">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition hover:brightness-110 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running 6-Agent LangGraph Workflow...
              </>
            ) : (
              <>
                <Cpu className="h-4 w-4" />
                Analyze Feature
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
