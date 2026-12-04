import React, { useEffect, useState } from 'react';
import { BookOpen, FileUp, Search, Sparkles } from 'lucide-react';
import type { LegalDocument, StatutorySection } from '../types';
import { api } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';

interface LegalCorpusPageProps {
  onCorpusChanged: () => void;
}

export const LegalCorpusPage: React.FC<LegalCorpusPageProps> = ({ onCorpusChanged }) => {
  const [documents, setDocuments] = useState<LegalDocument[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<number | null>(null);
  const [sections, setSections] = useState<StatutorySection[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [loadingSections, setLoadingSections] = useState(false);

  // Upload form
  const [file, setFile] = useState<File | null>(null);
  const [regulationName, setRegulationName] = useState('');
  const [jurisdiction, setJurisdiction] = useState('');
  const [isSynthetic, setIsSynthetic] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDocuments = async () => {
    setLoadingDocs(true);
    try {
      const docs = await api.getDocuments();
      setDocuments(docs);
      if (docs.length > 0 && !selectedDocId) {
        setSelectedDocId(docs[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load documents.');
    } finally {
      setLoadingDocs(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  useEffect(() => {
    if (!selectedDocId || searchQuery.trim()) return;
    setLoadingSections(true);
    api
      .getDocumentSections(selectedDocId)
      .then(setSections)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load sections.'))
      .finally(() => setLoadingSections(false));
  }, [selectedDocId, searchQuery]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      if (selectedDocId) {
        const secs = await api.getDocumentSections(selectedDocId);
        setSections(secs);
      }
      return;
    }
    setLoadingSections(true);
    try {
      const res = await api.searchSections(searchQuery.trim());
      setSections(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setLoadingSections(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF or TXT file.');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('regulation_name', regulationName.trim() || file.name);
      fd.append('jurisdiction', jurisdiction.trim() || 'Unspecified');
      fd.append('is_synthetic', String(isSynthetic));
      const doc = await api.uploadDocument(fd);
      setFile(null);
      setRegulationName('');
      setJurisdiction('');
      await loadDocuments();
      setSelectedDocId(doc.id);
      onCorpusChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSeedDemo = async () => {
    setError(null);
    setSeeding(true);
    try {
      await api.seedDemoCorpus();
      await loadDocuments();
      onCorpusChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to seed demo corpus.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Legal Corpus & RAG Index</h1>
          <p className="mt-1 text-sm text-slate-400">
            Upload statutory PDF or TXT documents. Every extracted section is indexed in FAISS with exact verbatim source text.
          </p>
        </div>
        <button
          onClick={handleSeedDemo}
          disabled={seeding}
          className="inline-flex items-center gap-2 rounded-lg border border-violet-500/40 bg-violet-600/20 px-4 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-600/30 disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          {seeding ? 'Seeding...' : 'Load Synthetic Demo Corpus'}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-[#0a1224] p-5 md:grid-cols-12"
      >
        <div className="md:col-span-4">
          <label className="block text-xs font-medium text-slate-400">Legal Document (PDF / TXT)</label>
          <input
            type="file"
            accept=".pdf,.txt"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="mt-1.5 block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-600/20 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-blue-300 hover:file:bg-blue-600/30"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block text-xs font-medium text-slate-400">Regulation Name</label>
          <input
            value={regulationName}
            onChange={(e) => setRegulationName(e.target.value)}
            placeholder="e.g., Synthetic EU Data Act"
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-slate-400">Jurisdiction</label>
          <input
            value={jurisdiction}
            onChange={(e) => setJurisdiction(e.target.value)}
            placeholder="e.g., EU-Demo"
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#060b18] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div className="flex items-end gap-3 md:col-span-3">
          <label className="flex items-center gap-2 text-xs text-slate-300 pb-2">
            <input
              type="checkbox"
              checked={isSynthetic}
              onChange={(e) => setIsSynthetic(e.target.checked)}
              className="rounded border-slate-600 bg-slate-900"
            />
            Synthetic
          </label>
          <button
            type="submit"
            disabled={uploading}
            className="ml-auto inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            <FileUp className="h-4 w-4" />
            {uploading ? 'Indexing...' : 'Upload & Index'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Document List */}
        <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0a1224] p-4 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <BookOpen className="h-4 w-4 text-blue-400" />
            Uploaded Documents ({documents.length})
          </div>
          {loadingDocs ? (
            <div className="py-8 text-center text-xs text-slate-400">Loading documents...</div>
          ) : documents.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No documents uploaded yet. Upload a PDF/TXT or load the synthetic demo corpus.
            </div>
          ) : (
            <div className="space-y-2">
              {documents.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedDocId(doc.id);
                  }}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    selectedDocId === doc.id && !searchQuery
                      ? 'border-blue-500/50 bg-blue-600/10'
                      : 'border-slate-800 bg-[#0d162b] hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-medium text-sm text-white">{doc.regulation_name}</div>
                    <StatusBadge status={doc.processing_status} />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    <span className="font-mono text-blue-300">{doc.filename}</span>
                    <span>•</span>
                    <span>{doc.jurisdiction}</span>
                    <span>•</span>
                    <span>{doc.section_count} sections</span>
                    {doc.is_synthetic && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                        SYNTHETIC DEMO
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[10px] text-slate-500">
                    Uploaded {new Date(doc.upload_date).toLocaleString()}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Statutory Sections & Search */}
        <div className="space-y-4 rounded-xl border border-slate-800 bg-[#0a1224] p-4 lg:col-span-7">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Semantic & keyword search across indexed statutory provisions..."
                className="w-full rounded-lg border border-slate-700 bg-[#060b18] py-2 pl-9 pr-3 text-xs text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              Search
            </button>
          </form>

          {loadingSections ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading sections...</div>
          ) : sections.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Select a document or search to inspect verbatim statutory provisions.
            </div>
          ) : (
            <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
              {sections.map((sec) => (
                <div
                  key={sec.id}
                  className="rounded-lg border border-slate-800 bg-[#060b18] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-blue-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-blue-300">
                        {sec.section_number}
                      </span>
                      <span className="text-sm font-semibold text-white">{sec.title}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <span className="font-mono">{sec.source_id}</span>
                      {sec.page_number && <span>p.{sec.page_number}</span>}
                      {sec.is_simulated && <StatusBadge status="SIMULATED" />}
                    </div>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    {sec.regulation_name} ({sec.jurisdiction}) — {sec.document_filename}
                  </div>
                  <blockquote className="mt-2.5 border-l-2 border-violet-500/60 pl-3 font-mono text-xs leading-relaxed text-slate-200 whitespace-pre-wrap">
                    {sec.exact_text}
                  </blockquote>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
