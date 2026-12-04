from datetime import datetime
from typing import Any, Literal
from pydantic import BaseModel, Field


class DocumentOut(BaseModel):
    id: int
    filename: str
    regulation_name: str
    jurisdiction: str
    document_type: str
    is_synthetic: bool
    is_simulated: bool
    processing_status: str
    page_count: int | None
    section_count: int = 0
    upload_date: datetime
    notes: str | None = None

    model_config = {"from_attributes": True}


class StatutorySectionOut(BaseModel):
    id: int
    document_id: int
    document_filename: str
    regulation_name: str
    jurisdiction: str
    source_id: str
    section_number: str
    title: str
    exact_text: str
    page_number: int | None
    is_simulated: bool


class FeatureAnalyzeRequest(BaseModel):
    product_name: str = Field(..., min_length=2, max_length=255)
    product_description: str = Field(..., min_length=5)
    proposed_feature: str = Field(..., min_length=5)
    business_sector: str = Field(..., min_length=2, max_length=128)
    applicable_jurisdictions: list[str] = Field(default_factory=list)
    data_types: list[str] = Field(default_factory=list)
    storage_locations: list[str] = Field(default_factory=list)
    cross_border_details: str = Field(default="")


class LegalObligationOut(BaseModel):
    id: int
    analysis_run_id: int
    section_id: int | None
    regulation_name: str
    jurisdiction: str
    section_number: str
    obligation_type: str
    right_category: str | None
    summary: str
    exact_quotation: str
    document_filename: str
    source_id: str
    page_number: int | None
    verification_status: str
    is_simulated: bool

    model_config = {"from_attributes": True}


class ConflictOut(BaseModel):
    id: int
    conflict_code: str
    analysis_run_id: int
    regulation_a: str
    section_a: str
    exact_quotation_a: str
    source_id_a: str
    regulation_b: str
    section_b: str
    exact_quotation_b: str
    source_id_b: str
    conflict_type: str
    explanation: str
    technical_impact: str
    proposed_workaround: str
    remaining_legal_uncertainty: str
    evidence_validation_status: str

    model_config = {"from_attributes": True}


class ArchitectureSpecOut(BaseModel):
    id: int
    analysis_run_id: int
    title: str
    summary: str
    approval_status: str
    components: list[dict[str, Any]]
    edges: list[dict[str, Any]]
    regional_storage_plan: str
    encryption_controls: str
    access_controls: str
    audit_services: str
    data_deletion_workflow: str
    compliance_mapping: list[dict[str, str]]
    rights_violations: list[dict[str, Any]]
    unresolved_uncertainties: list[str]

    model_config = {"from_attributes": True}


class CitationValidationOut(BaseModel):
    id: int
    claim_type: str
    claim_id: int | None
    regulation_name: str
    jurisdiction: str
    section_number: str
    exact_quotation: str
    document_filename: str
    source_id: str
    page_number: int | None
    verification_status: str
    failure_reason: str | None

    model_config = {"from_attributes": True}


class ProductFeatureOut(BaseModel):
    id: int
    product_name: str
    product_description: str
    proposed_feature: str
    business_sector: str
    applicable_jurisdictions: list[str]
    data_types: list[str]
    storage_locations: list[str]
    cross_border_details: str

    model_config = {"from_attributes": True}


class AnalysisRunSummaryOut(BaseModel):
    id: int
    feature_id: int
    product_name: str
    proposed_feature: str
    status: str
    validation_status: str
    conflicts_count: int
    obligations_count: int
    created_at: datetime
    is_amendment_rerun: bool


class AnalysisRunDetailOut(BaseModel):
    id: int
    status: str
    validation_status: str
    workflow_trace: list[dict[str, Any]]
    created_at: datetime
    is_amendment_rerun: bool
    ai_mode: str
    feature: ProductFeatureOut
    obligations: list[LegalObligationOut]
    conflicts: list[ConflictOut]
    architecture: ArchitectureSpecOut | None
    citation_validations: list[CitationValidationOut]


class DashboardMetricsOut(BaseModel):
    total_documents: int
    total_sections: int
    features_analyzed: int
    detected_conflicts: int
    verified_citations: int
    failed_validations: int
    pending_reviews: int
    recent_analyses: list[AnalysisRunSummaryOut]
    conflicts_by_type: list[dict[str, Any]]
    obligations_by_jurisdiction: list[dict[str, Any]]


class AmendmentSimulateRequest(BaseModel):
    document_id: int
    section_number: str = Field(..., min_length=1, max_length=128)
    amendment_type: Literal["MODIFY_SECTION", "NEW_SECTION"]
    title: str = Field(..., min_length=3, max_length=255)
    simulated_text: str = Field(..., min_length=10)
    rationale: str = Field(default="")
    analysis_run_id: int | None = None


class AmendmentOut(BaseModel):
    id: int
    document_id: int
    document_name: str
    regulation_name: str
    section_number: str
    amendment_type: str
    title: str
    simulated_text: str
    rationale: str
    is_simulated: bool
    label: str
    created_at: datetime


class AmendmentImpactOut(BaseModel):
    amendment: AmendmentOut
    previous_analysis_id: int | None
    updated_analysis_id: int
    affected_sections: list[str]
    affected_obligations: list[str]
    affected_architecture_components: list[str]
    previous_conflicts_count: int
    updated_conflicts_count: int
    previous_validation_status: str
    updated_validation_status: str
    diff_summary: list[dict[str, Any]]
    created_at: datetime


class ReportGenerateRequest(BaseModel):
    analysis_run_id: int
    title: str | None = None


class ComplianceReportOut(BaseModel):
    id: int
    analysis_run_id: int
    title: str
    file_path: str
    executive_summary: str
    created_at: datetime

    model_config = {"from_attributes": True}


class SystemSettingsOut(BaseModel):
    ai_mode: Literal["gemini", "deterministic_corpus"]
    gemini_configured: bool
    gemini_model: str
    database_backend: str
    strict_citation_mode: bool = True
    rights_protection_enabled: bool = True


class SystemSettingsUpdate(BaseModel):
    gemini_api_key: str | None = None
    gemini_model: str | None = None
