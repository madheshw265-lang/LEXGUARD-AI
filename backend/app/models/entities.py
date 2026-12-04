from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.session import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class LegalDocument(Base):
    __tablename__ = "documents"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_path: Mapped[str] = mapped_column(String(512), nullable=False)
    regulation_name: Mapped[str] = mapped_column(String(255), nullable=False)
    jurisdiction: Mapped[str] = mapped_column(String(128), nullable=False)
    document_type: Mapped[str] = mapped_column(String(32), nullable=False)  # pdf | txt
    is_synthetic: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    processing_status: Mapped[str] = mapped_column(String(64), default="INDEXED", nullable=False)
    page_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    full_text: Mapped[str] = mapped_column(Text, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    upload_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    sections: Mapped[list["StatutorySection"]] = relationship(
        back_populates="document", cascade="all, delete-orphan"
    )
    amendments: Mapped[list["Amendment"]] = relationship(
        back_populates="document", cascade="all, delete-orphan"
    )


class StatutorySection(Base):
    __tablename__ = "statutory_sections"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    document_id: Mapped[int] = mapped_column(ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    source_id: Mapped[str] = mapped_column(String(128), unique=True, nullable=False, index=True)
    section_number: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    exact_text: Mapped[str] = mapped_column(Text, nullable=False)
    page_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    amendment_id: Mapped[int | None] = mapped_column(Integer, nullable=True)

    document: Mapped["LegalDocument"] = relationship(back_populates="sections")


class ProductFeature(Base):
    __tablename__ = "product_features"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    product_name: Mapped[str] = mapped_column(String(255), nullable=False)
    product_description: Mapped[str] = mapped_column(Text, nullable=False)
    proposed_feature: Mapped[str] = mapped_column(Text, nullable=False)
    business_sector: Mapped[str] = mapped_column(String(128), nullable=False)
    applicable_jurisdictions: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    data_types: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    storage_locations: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    cross_border_details: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    analysis_runs: Mapped[list["AnalysisRun"]] = relationship(
        back_populates="feature", cascade="all, delete-orphan"
    )


class AnalysisRun(Base):
    __tablename__ = "analysis_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    feature_id: Mapped[int] = mapped_column(ForeignKey("product_features.id", ondelete="CASCADE"), nullable=False)
    status: Mapped[str] = mapped_column(String(64), default="COMPLETED", nullable=False)
    validation_status: Mapped[str] = mapped_column(String(64), default="PASS", nullable=False)
    ai_mode: Mapped[str] = mapped_column(String(64), default="deterministic_corpus", nullable=False)
    workflow_trace: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    is_amendment_rerun: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    parent_analysis_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    feature: Mapped["ProductFeature"] = relationship(back_populates="analysis_runs")
    obligations: Mapped[list["LegalObligation"]] = relationship(
        back_populates="analysis_run", cascade="all, delete-orphan"
    )
    conflicts: Mapped[list["Conflict"]] = relationship(
        back_populates="analysis_run", cascade="all, delete-orphan"
    )
    architecture_spec: Mapped["ArchitectureSpec | None"] = relationship(
        back_populates="analysis_run", cascade="all, delete-orphan", uselist=False
    )
    citation_validations: Mapped[list["CitationValidation"]] = relationship(
        back_populates="analysis_run", cascade="all, delete-orphan"
    )
    reports: Mapped[list["ComplianceReport"]] = relationship(
        back_populates="analysis_run", cascade="all, delete-orphan"
    )


class LegalObligation(Base):
    __tablename__ = "legal_obligations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    analysis_run_id: Mapped[int] = mapped_column(ForeignKey("analysis_runs.id", ondelete="CASCADE"), nullable=False)
    section_id: Mapped[int | None] = mapped_column(ForeignKey("statutory_sections.id", ondelete="SET NULL"), nullable=True)
    regulation_name: Mapped[str] = mapped_column(String(255), nullable=False)
    jurisdiction: Mapped[str] = mapped_column(String(128), nullable=False)
    section_number: Mapped[str] = mapped_column(String(128), nullable=False)
    obligation_type: Mapped[str] = mapped_column(String(64), nullable=False)
    right_category: Mapped[str | None] = mapped_column(String(128), nullable=True)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    exact_quotation: Mapped[str] = mapped_column(Text, nullable=False)
    document_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    source_id: Mapped[str] = mapped_column(String(128), nullable=False)
    page_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    verification_status: Mapped[str] = mapped_column(String(64), nullable=False)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    analysis_run: Mapped["AnalysisRun"] = relationship(back_populates="obligations")


class Conflict(Base):
    __tablename__ = "conflicts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    conflict_code: Mapped[str] = mapped_column(String(64), nullable=False)
    analysis_run_id: Mapped[int] = mapped_column(ForeignKey("analysis_runs.id", ondelete="CASCADE"), nullable=False)
    regulation_a: Mapped[str] = mapped_column(String(255), nullable=False)
    section_a: Mapped[str] = mapped_column(String(128), nullable=False)
    exact_quotation_a: Mapped[str] = mapped_column(Text, nullable=False)
    source_id_a: Mapped[str] = mapped_column(String(128), nullable=False)
    regulation_b: Mapped[str] = mapped_column(String(255), nullable=False)
    section_b: Mapped[str] = mapped_column(String(128), nullable=False)
    exact_quotation_b: Mapped[str] = mapped_column(Text, nullable=False)
    source_id_b: Mapped[str] = mapped_column(String(128), nullable=False)
    conflict_type: Mapped[str] = mapped_column(String(64), nullable=False)
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    technical_impact: Mapped[str] = mapped_column(Text, nullable=False)
    proposed_workaround: Mapped[str] = mapped_column(Text, nullable=False)
    remaining_legal_uncertainty: Mapped[str] = mapped_column(Text, nullable=False)
    evidence_validation_status: Mapped[str] = mapped_column(String(64), nullable=False)

    analysis_run: Mapped["AnalysisRun"] = relationship(back_populates="conflicts")


class ArchitectureSpec(Base):
    __tablename__ = "architecture_specs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    analysis_run_id: Mapped[int] = mapped_column(
        ForeignKey("analysis_runs.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    approval_status: Mapped[str] = mapped_column(String(64), nullable=False)  # APPROVED | BLOCKED | NEEDS_REVIEW
    components: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    edges: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    regional_storage_plan: Mapped[str] = mapped_column(Text, nullable=False)
    encryption_controls: Mapped[str] = mapped_column(Text, nullable=False)
    access_controls: Mapped[str] = mapped_column(Text, nullable=False)
    audit_services: Mapped[str] = mapped_column(Text, nullable=False)
    data_deletion_workflow: Mapped[str] = mapped_column(Text, nullable=False)
    compliance_mapping: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    rights_violations: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    unresolved_uncertainties: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)

    analysis_run: Mapped["AnalysisRun"] = relationship(back_populates="architecture_spec")


class Amendment(Base):
    __tablename__ = "amendments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    document_id: Mapped[int] = mapped_column(ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    section_number: Mapped[str] = mapped_column(String(128), nullable=False)
    amendment_type: Mapped[str] = mapped_column(String(64), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    simulated_text: Mapped[str] = mapped_column(Text, nullable=False)
    rationale: Mapped[str] = mapped_column(Text, nullable=False)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    label: Mapped[str] = mapped_column(String(128), default="SIMULATED, NOT ACTUAL LAW", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    document: Mapped["LegalDocument"] = relationship(back_populates="amendments")
    impacts: Mapped[list["AmendmentImpact"]] = relationship(
        back_populates="amendment", cascade="all, delete-orphan"
    )


class AmendmentImpact(Base):
    __tablename__ = "amendment_impacts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    amendment_id: Mapped[int] = mapped_column(ForeignKey("amendments.id", ondelete="CASCADE"), nullable=False)
    previous_analysis_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    updated_analysis_id: Mapped[int] = mapped_column(ForeignKey("analysis_runs.id", ondelete="CASCADE"), nullable=False)
    affected_sections: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    affected_obligations: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    affected_architecture_components: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    previous_conflicts_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    updated_conflicts_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    previous_validation_status: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_validation_status: Mapped[str] = mapped_column(String(64), nullable=False)
    diff_summary: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    amendment: Mapped["Amendment"] = relationship(back_populates="impacts")


class CitationValidation(Base):
    __tablename__ = "citation_validations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    analysis_run_id: Mapped[int] = mapped_column(ForeignKey("analysis_runs.id", ondelete="CASCADE"), nullable=False)
    claim_type: Mapped[str] = mapped_column(String(64), nullable=False)
    claim_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    regulation_name: Mapped[str] = mapped_column(String(255), nullable=False)
    jurisdiction: Mapped[str] = mapped_column(String(128), nullable=False)
    section_number: Mapped[str] = mapped_column(String(128), nullable=False)
    exact_quotation: Mapped[str] = mapped_column(Text, nullable=False)
    document_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    source_id: Mapped[str] = mapped_column(String(128), nullable=False)
    page_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    verification_status: Mapped[str] = mapped_column(String(64), nullable=False)
    failure_reason: Mapped[str | None] = mapped_column(Text, nullable=True)

    analysis_run: Mapped["AnalysisRun"] = relationship(back_populates="citation_validations")


class ComplianceReport(Base):
    __tablename__ = "compliance_reports"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    analysis_run_id: Mapped[int] = mapped_column(ForeignKey("analysis_runs.id", ondelete="CASCADE"), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    file_path: Mapped[str] = mapped_column(String(512), nullable=False)
    executive_summary: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    analysis_run: Mapped["AnalysisRun"] = relationship(back_populates="reports")
