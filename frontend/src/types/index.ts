export type NavPage =
  | 'dashboard'
  | 'analyzer'
  | 'corpus'
  | 'analysis'
  | 'conflicts'
  | 'architecture'
  | 'amendments'
  | 'reports'
  | 'settings';

export type VerificationStatus =
  | 'VERIFIED'
  | 'REJECTED'
  | 'UNVERIFIED – INSUFFICIENT LEGAL EVIDENCE'
  | 'SIMULATED';

export interface DashboardMetrics {
  total_documents: number;
  total_sections: number;
  features_analyzed: number;
  detected_conflicts: number;
  verified_citations: number;
  failed_validations: number;
  pending_reviews: number;
  recent_analyses: AnalysisRunSummary[];
  conflicts_by_type: { name: string; count: number }[];
  obligations_by_jurisdiction: { jurisdiction: string; count: number }[];
}

export interface LegalDocument {
  id: number;
  filename: string;
  regulation_name: string;
  jurisdiction: string;
  document_type: string;
  is_synthetic: boolean;
  is_simulated: boolean;
  processing_status: string;
  page_count: number | null;
  section_count: number;
  upload_date: string;
  notes?: string | null;
}

export interface StatutorySection {
  id: number;
  document_id: number;
  document_filename: string;
  regulation_name: string;
  jurisdiction: string;
  source_id: string;
  section_number: string;
  title: string;
  exact_text: string;
  page_number: number | null;
  is_simulated: boolean;
}

export interface LegalObligation {
  id: number;
  analysis_run_id: number;
  section_id: number | null;
  regulation_name: string;
  jurisdiction: string;
  section_number: string;
  obligation_type: string; // MANDATORY_OBLIGATION | PROHIBITION | PERMISSION | CONDITION
  right_category: string | null;
  summary: string;
  exact_quotation: string;
  document_filename: string;
  source_id: string;
  page_number: number | null;
  verification_status: VerificationStatus;
  is_simulated: boolean;
}

export interface ConflictItem {
  id: number;
  conflict_code: string;
  analysis_run_id: number;
  regulation_a: string;
  section_a: string;
  exact_quotation_a: string;
  source_id_a: string;
  regulation_b: string;
  section_b: string;
  exact_quotation_b: string;
  source_id_b: string;
  conflict_type:
    | 'DIRECT LEGAL CONFLICT'
    | 'CONDITIONAL CONFLICT'
    | 'TECHNICAL IMPLEMENTATION CHALLENGE'
    | 'NO CONFLICT';
  explanation: string;
  technical_impact: string;
  proposed_workaround: string;
  remaining_legal_uncertainty: string;
  evidence_validation_status: VerificationStatus;
}

export interface ArchitectureComponent {
  id: string;
  name: string;
  layer: 'edge' | 'compute' | 'storage' | 'security' | 'governance';
  region: string;
  description: string;
  controls: string[];
  satisfied_obligations: string[];
}

export interface ArchitectureEdge {
  from: string;
  to: string;
  label: string;
  encrypted: boolean;
}

export interface RightsViolation {
  obligation_id: number | null;
  regulation_name: string;
  section_number: string;
  right_category: string;
  exact_quotation: string;
  explanation: string;
  compliant_alternative: string;
}

export interface ArchitectureSpec {
  id: number;
  analysis_run_id: number;
  title: string;
  summary: string;
  approval_status: 'APPROVED' | 'BLOCKED' | 'NEEDS_REVIEW';
  components: ArchitectureComponent[];
  edges: ArchitectureEdge[];
  regional_storage_plan: string;
  encryption_controls: string;
  access_controls: string;
  audit_services: string;
  data_deletion_workflow: string;
  compliance_mapping: Record<string, string>[];
  rights_violations: RightsViolation[];
  unresolved_uncertainties: string[];
}

export interface CitationValidationRecord {
  id: number;
  claim_type: string;
  claim_id: number | null;
  regulation_name: string;
  jurisdiction: string;
  section_number: string;
  exact_quotation: string;
  document_filename: string;
  source_id: string;
  page_number: number | null;
  verification_status: VerificationStatus;
  failure_reason: string | null;
}

export interface AnalysisRunSummary {
  id: number;
  feature_id: number;
  product_name: string;
  proposed_feature: string;
  status: string;
  validation_status: 'PASS' | 'FAIL' | 'INSUFFICIENT EVIDENCE';
  conflicts_count: number;
  obligations_count: number;
  created_at: string;
  is_amendment_rerun: boolean;
}

export interface AnalysisRunDetail {
  id: number;
  status: string;
  validation_status: 'PASS' | 'FAIL' | 'INSUFFICIENT EVIDENCE';
  workflow_trace: { agent: string; status: string; summary: string; timestamp: string }[];
  created_at: string;
  is_amendment_rerun: boolean;
  feature: {
    id: number;
    product_name: string;
    product_description: string;
    proposed_feature: string;
    business_sector: string;
    applicable_jurisdictions: string[];
    data_types: string[];
    storage_locations: string[];
    cross_border_details: string;
  };
  obligations: LegalObligation[];
  conflicts: ConflictItem[];
  architecture: ArchitectureSpec | null;
  citation_validations: CitationValidationRecord[];
  ai_mode: string;
}

export interface FeatureAnalyzeRequest {
  product_name: string;
  product_description: string;
  proposed_feature: string;
  business_sector: string;
  applicable_jurisdictions: string[];
  data_types: string[];
  storage_locations: string[];
  cross_border_details: string;
}

export interface AmendmentItem {
  id: number;
  document_id: number;
  document_name: string;
  regulation_name: string;
  section_number: string;
  amendment_type: 'MODIFY_SECTION' | 'NEW_SECTION';
  title: string;
  simulated_text: string;
  rationale: string;
  is_simulated: boolean;
  label: string;
  created_at: string;
}

export interface AmendmentImpact {
  amendment: AmendmentItem;
  previous_analysis_id: number | null;
  updated_analysis_id: number;
  affected_sections: string[];
  affected_obligations: string[];
  affected_architecture_components: string[];
  previous_conflicts_count: number;
  updated_conflicts_count: number;
  previous_validation_status: string;
  updated_validation_status: string;
  diff_summary: {
    category: string;
    previous: string;
    updated: string;
    impact_level: 'HIGH' | 'MEDIUM' | 'LOW';
  }[];
  created_at: string;
}

export interface ComplianceReportItem {
  id: number;
  analysis_run_id: number;
  title: string;
  file_path: string;
  executive_summary: string;
  created_at: string;
}

export interface SystemSettings {
  ai_mode: 'gemini' | 'deterministic_corpus';
  gemini_configured: boolean;
  gemini_model: string;
  database_backend: string;
  strict_citation_mode: boolean;
  rights_protection_enabled: boolean;
}
