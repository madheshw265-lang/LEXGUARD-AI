from collections import Counter
from pathlib import Path
from typing import Any
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.agents.amendment_agent import RegulatoryAmendmentMonitor
from app.core.config import settings
from app.database.session import get_db
from app.models.entities import (
    Amendment,
    AmendmentImpact,
    AnalysisRun,
    ArchitectureSpec,
    CitationValidation,
    ComplianceReport,
    Conflict,
    LegalDocument,
    LegalObligation,
    ProductFeature,
    StatutorySection,
)
from app.rag.ingestion import extract_text_from_file, parse_statutory_sections
from app.rag.vector_store import vector_store
from app.schemas.schemas import (
    AmendmentImpactOut,
    AmendmentOut,
    AmendmentSimulateRequest,
    AnalysisRunDetailOut,
    AnalysisRunSummaryOut,
    ArchitectureSpecOut,
    ComplianceReportOut,
    ConflictOut,
    DashboardMetricsOut,
    DocumentOut,
    FeatureAnalyzeRequest,
    ReportGenerateRequest,
    StatutorySectionOut,
    SystemSettingsOut,
    SystemSettingsUpdate,
)
from app.services.corpus_service import seed_demo_documents, sync_vector_store
from app.services.pdf_report import generate_compliance_pdf
from app.workflows.langgraph_pipeline import lexguard_graph

router = APIRouter(prefix="/api")
amendment_monitor = RegulatoryAmendmentMonitor()


def _serialize_analysis(run: AnalysisRun) -> AnalysisRunDetailOut:
    return AnalysisRunDetailOut(
        id=run.id,
        status=run.status,
        validation_status=run.validation_status,
        workflow_trace=run.workflow_trace or [],
        created_at=run.created_at,
        is_amendment_rerun=run.is_amendment_rerun,
        ai_mode=run.ai_mode,
        feature=run.feature,
        obligations=run.obligations,
        conflicts=run.conflicts,
        architecture=run.architecture_spec,
        citation_validations=run.citation_validations,
    )


def _execute_pipeline_and_persist(
    db: Session,
    feature: ProductFeature,
    is_amendment_rerun: bool = False,
    parent_analysis_id: int | None = None,
) -> AnalysisRun:
    sections_by_source_id = sync_vector_store(db)

    feature_dict = {
        "id": feature.id,
        "product_name": feature.product_name,
        "product_description": feature.product_description,
        "proposed_feature": feature.proposed_feature,
        "business_sector": feature.business_sector,
        "applicable_jurisdictions": feature.applicable_jurisdictions,
        "data_types": feature.data_types,
        "storage_locations": feature.storage_locations,
        "cross_border_details": feature.cross_border_details,
    }

    final_state = lexguard_graph.invoke(
        {
            "feature": feature_dict,
            "sections_by_source_id": sections_by_source_id,
            "retrieved_sections": [],
            "obligations": [],
            "conflicts": [],
            "architecture": {},
            "validation_result": {},
            "ai_mode": "deterministic_corpus",
            "retry_count": 0,
            "workflow_trace": [],
        }
    )

    val_res = final_state["validation_result"]
    run = AnalysisRun(
        feature_id=feature.id,
        status="COMPLETED",
        validation_status=val_res.get("validation_status", "INSUFFICIENT EVIDENCE"),
        ai_mode=final_state.get("ai_mode", "deterministic_corpus"),
        workflow_trace=final_state.get("workflow_trace", []),
        is_amendment_rerun=is_amendment_rerun,
        parent_analysis_id=parent_analysis_id,
    )
    db.add(run)
    db.flush()

    for ob in final_state.get("obligations", []):
        db.add(
            LegalObligation(
                analysis_run_id=run.id,
                section_id=ob.get("section_id"),
                regulation_name=ob["regulation_name"],
                jurisdiction=ob["jurisdiction"],
                section_number=ob["section_number"],
                obligation_type=ob["obligation_type"],
                right_category=ob.get("right_category"),
                summary=ob["summary"],
                exact_quotation=ob["exact_quotation"],
                document_filename=ob["document_filename"],
                source_id=ob["source_id"],
                page_number=ob.get("page_number"),
                verification_status=ob["verification_status"],
                is_simulated=ob.get("is_simulated", False),
            )
        )

    for c in final_state.get("conflicts", []):
        db.add(
            Conflict(
                conflict_code=c["conflict_code"],
                analysis_run_id=run.id,
                regulation_a=c["regulation_a"],
                section_a=c["section_a"],
                exact_quotation_a=c["exact_quotation_a"],
                source_id_a=c["source_id_a"],
                regulation_b=c["regulation_b"],
                section_b=c["section_b"],
                exact_quotation_b=c["exact_quotation_b"],
                source_id_b=c["source_id_b"],
                conflict_type=c["conflict_type"],
                explanation=c["explanation"],
                technical_impact=c["technical_impact"],
                proposed_workaround=c["proposed_workaround"],
                remaining_legal_uncertainty=c["remaining_legal_uncertainty"],
                evidence_validation_status=c["evidence_validation_status"],
            )
        )

    arch = final_state.get("architecture", {})
    db.add(
        ArchitectureSpec(
            analysis_run_id=run.id,
            title=arch.get("title", "Architecture Spec"),
            summary=arch.get("summary", ""),
            approval_status=arch.get("approval_status", "NEEDS_REVIEW"),
            components=arch.get("components", []),
            edges=arch.get("edges", []),
            regional_storage_plan=arch.get("regional_storage_plan", ""),
            encryption_controls=arch.get("encryption_controls", ""),
            access_controls=arch.get("access_controls", ""),
            audit_services=arch.get("audit_services", ""),
            data_deletion_workflow=arch.get("data_deletion_workflow", ""),
            compliance_mapping=arch.get("compliance_mapping", []),
            rights_violations=arch.get("rights_violations", []),
            unresolved_uncertainties=arch.get("unresolved_uncertainties", []),
        )
    )

    for cv in val_res.get("citation_validations", []):
        db.add(
            CitationValidation(
                analysis_run_id=run.id,
                claim_type=cv["claim_type"],
                claim_id=cv.get("claim_id"),
                regulation_name=cv["regulation_name"],
                jurisdiction=cv["jurisdiction"],
                section_number=cv["section_number"],
                exact_quotation=cv["exact_quotation"],
                document_filename=cv["document_filename"],
                source_id=cv["source_id"],
                page_number=cv.get("page_number"),
                verification_status=cv["verification_status"],
                failure_reason=cv.get("failure_reason"),
            )
        )

    db.commit()
    db.refresh(run)
    return run


@router.get("/health")
def health_check():
    return {"status": "ok", "service": "LexGuard AI"}


@router.get("/dashboard", response_model=DashboardMetricsOut)
def get_dashboard(db: Session = Depends(get_db)):
    total_docs = db.query(LegalDocument).count()
    total_secs = db.query(StatutorySection).count()
    runs = db.query(AnalysisRun).order_by(AnalysisRun.created_at.desc()).all()
    total_conflicts = db.query(Conflict).count()
    verified_cits = (
        db.query(CitationValidation)
        .filter(CitationValidation.verification_status.in_(["VERIFIED", "SIMULATED"]))
        .count()
    )
    failed_vals = (
        db.query(CitationValidation)
        .filter(CitationValidation.verification_status.in_(["REJECTED", "UNVERIFIED – INSUFFICIENT LEGAL EVIDENCE"]))
        .count()
    )
    pending_reviews = (
        db.query(AnalysisRun).filter(AnalysisRun.validation_status != "PASS").count()
    )

    recent_summaries = [
        AnalysisRunSummaryOut(
            id=r.id,
            feature_id=r.feature_id,
            product_name=r.feature.product_name,
            proposed_feature=r.feature.proposed_feature,
            status=r.status,
            validation_status=r.validation_status,
            conflicts_count=len(r.conflicts),
            obligations_count=len(r.obligations),
            created_at=r.created_at,
            is_amendment_rerun=r.is_amendment_rerun,
        )
        for r in runs[:10]
    ]

    conflict_counts = Counter(c.conflict_type for c in db.query(Conflict).all())
    ob_counts = Counter(o.jurisdiction for o in db.query(LegalObligation).all())

    return DashboardMetricsOut(
        total_documents=total_docs,
        total_sections=total_secs,
        features_analyzed=len(runs),
        detected_conflicts=total_conflicts,
        verified_citations=verified_cits,
        failed_validations=failed_vals,
        pending_reviews=pending_reviews,
        recent_analyses=recent_summaries,
        conflicts_by_type=[{"name": k, "count": v} for k, v in conflict_counts.items()],
        obligations_by_jurisdiction=[{"jurisdiction": k, "count": v} for k, v in ob_counts.items()],
    )


@router.post("/corpus/seed-demo")
def seed_demo(db: Session = Depends(get_db)):
    seeded = seed_demo_documents(db)
    return {"seeded": seeded, "message": f"Seeded {seeded} synthetic demonstration documents."}


@router.post("/documents/upload", response_model=DocumentOut)
async def upload_document(
    file: UploadFile = File(...),
    regulation_name: str = Form(...),
    jurisdiction: str = Form(...),
    is_synthetic: bool = Form(False),
    db: Session = Depends(get_db),
):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in (".pdf", ".txt"):
        raise HTTPException(status_code=400, detail="Only .pdf and .txt documents are supported.")

    dest = Path(settings.UPLOAD_DIR) / (file.filename or "document.txt")
    content = await file.read()
    dest.write_bytes(content)

    try:
        full_text, page_count, pages = extract_text_from_file(str(dest))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to extract text: {exc}") from exc

    doc = LegalDocument(
        filename=file.filename or dest.name,
        stored_path=str(dest),
        regulation_name=regulation_name.strip(),
        jurisdiction=jurisdiction.strip(),
        document_type=ext.lstrip("."),
        is_synthetic=is_synthetic,
        is_simulated=False,
        processing_status="INDEXED",
        page_count=page_count,
        full_text=full_text,
    )
    db.add(doc)
    db.flush()

    parsed = parse_statutory_sections(
        full_text=full_text,
        pages=pages,
        doc_id=doc.id,
        regulation_name=doc.regulation_name,
        is_simulated=False,
    )
    for sec in parsed:
        db.add(StatutorySection(document_id=doc.id, **sec))

    db.commit()
    db.refresh(doc)
    sync_vector_store(db)

    return DocumentOut(
        id=doc.id,
        filename=doc.filename,
        regulation_name=doc.regulation_name,
        jurisdiction=doc.jurisdiction,
        document_type=doc.document_type,
        is_synthetic=doc.is_synthetic,
        is_simulated=doc.is_simulated,
        processing_status=doc.processing_status,
        page_count=doc.page_count,
        section_count=len(doc.sections),
        upload_date=doc.upload_date,
        notes=doc.notes,
    )


@router.get("/documents", response_model=list[DocumentOut])
def list_documents(db: Session = Depends(get_db)):
    docs = db.query(LegalDocument).order_by(LegalDocument.upload_date.desc()).all()
    return [
        DocumentOut(
            id=d.id,
            filename=d.filename,
            regulation_name=d.regulation_name,
            jurisdiction=d.jurisdiction,
            document_type=d.document_type,
            is_synthetic=d.is_synthetic,
            is_simulated=d.is_simulated,
            processing_status=d.processing_status,
            page_count=d.page_count,
            section_count=len(d.sections),
            upload_date=d.upload_date,
            notes=d.notes,
        )
        for d in docs
    ]


@router.get("/documents/{doc_id}/sections", response_model=list[StatutorySectionOut])
def get_document_sections(doc_id: int, db: Session = Depends(get_db)):
    doc = db.query(LegalDocument).filter(LegalDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    return [
        StatutorySectionOut(
            id=s.id,
            document_id=doc.id,
            document_filename=doc.filename,
            regulation_name=doc.regulation_name,
            jurisdiction=doc.jurisdiction,
            source_id=s.source_id,
            section_number=s.section_number,
            title=s.title,
            exact_text=s.exact_text,
            page_number=s.page_number,
            is_simulated=s.is_simulated,
        )
        for s in doc.sections
    ]


@router.get("/sections/search", response_model=list[StatutorySectionOut])
def search_sections(q: str, db: Session = Depends(get_db)):
    sync_vector_store(db)
    hits = vector_store.search(q, top_k=12)
    return [
        StatutorySectionOut(
            id=h["id"],
            document_id=h["document_id"],
            document_filename=h["document_filename"],
            regulation_name=h["regulation_name"],
            jurisdiction=h["jurisdiction"],
            source_id=h["source_id"],
            section_number=h["section_number"],
            title=h["title"],
            exact_text=h["exact_text"],
            page_number=h.get("page_number"),
            is_simulated=h.get("is_simulated", False),
        )
        for h in hits
    ]


@router.post("/analyze", response_model=AnalysisRunDetailOut)
def analyze_feature(payload: FeatureAnalyzeRequest, db: Session = Depends(get_db)):
    feature = ProductFeature(**payload.model_dump())
    db.add(feature)
    db.flush()
    run = _execute_pipeline_and_persist(db, feature)
    return _serialize_analysis(run)


@router.get("/analyses", response_model=list[AnalysisRunSummaryOut])
def list_analyses(db: Session = Depends(get_db)):
    runs = db.query(AnalysisRun).order_by(AnalysisRun.created_at.desc()).all()
    return [
        AnalysisRunSummaryOut(
            id=r.id,
            feature_id=r.feature_id,
            product_name=r.feature.product_name,
            proposed_feature=r.feature.proposed_feature,
            status=r.status,
            validation_status=r.validation_status,
            conflicts_count=len(r.conflicts),
            obligations_count=len(r.obligations),
            created_at=r.created_at,
            is_amendment_rerun=r.is_amendment_rerun,
        )
        for r in runs
    ]


@router.get("/analysis/{analysis_id}", response_model=AnalysisRunDetailOut)
def get_analysis(analysis_id: int, db: Session = Depends(get_db)):
    run = db.query(AnalysisRun).filter(AnalysisRun.id == analysis_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Analysis run not found.")
    return _serialize_analysis(run)


@router.get("/analysis/{analysis_id}/conflicts", response_model=list[ConflictOut])
def get_analysis_conflicts(analysis_id: int, db: Session = Depends(get_db)):
    run = db.query(AnalysisRun).filter(AnalysisRun.id == analysis_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Analysis run not found.")
    return run.conflicts


@router.get("/analysis/{analysis_id}/architecture", response_model=ArchitectureSpecOut)
def get_analysis_architecture(analysis_id: int, db: Session = Depends(get_db)):
    run = db.query(AnalysisRun).filter(AnalysisRun.id == analysis_id).first()
    if not run or not run.architecture_spec:
        raise HTTPException(status_code=404, detail="Architecture specification not found.")
    return run.architecture_spec


@router.get("/amendments", response_model=list[AmendmentOut])
def list_amendments(db: Session = Depends(get_db)):
    items = db.query(Amendment).order_by(Amendment.created_at.desc()).all()
    return [
        AmendmentOut(
            id=a.id,
            document_id=a.document_id,
            document_name=a.document.filename,
            regulation_name=a.document.regulation_name,
            section_number=a.section_number,
            amendment_type=a.amendment_type,
            title=a.title,
            simulated_text=a.simulated_text,
            rationale=a.rationale,
            is_simulated=a.is_simulated,
            label=a.label,
            created_at=a.created_at,
        )
        for a in items
    ]


@router.post("/amendments/simulate", response_model=AmendmentImpactOut)
def simulate_amendment(payload: AmendmentSimulateRequest, db: Session = Depends(get_db)):
    doc = db.query(LegalDocument).filter(LegalDocument.id == payload.document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Target regulatory document not found.")

    amendment = Amendment(
        document_id=doc.id,
        section_number=payload.section_number,
        amendment_type=payload.amendment_type,
        title=payload.title,
        simulated_text=payload.simulated_text,
        rationale=payload.rationale,
        is_simulated=True,
        label="SIMULATED, NOT ACTUAL LAW",
    )
    db.add(amendment)
    db.flush()

    # Add simulated section in isolated simulation layer (is_simulated=True)
    sim_source_id = f"SIM-AMEND-{amendment.id}"
    db.add(
        StatutorySection(
            document_id=doc.id,
            source_id=sim_source_id,
            section_number=payload.section_number,
            title=f"[SIMULATED] {payload.title}",
            exact_text=payload.simulated_text,
            page_number=1,
            is_simulated=True,
            amendment_id=amendment.id,
        )
    )
    db.flush()

    # Find baseline run to re-evaluate
    prev_run: AnalysisRun | None = None
    if payload.analysis_run_id:
        prev_run = db.query(AnalysisRun).filter(AnalysisRun.id == payload.analysis_run_id).first()
    if not prev_run:
        prev_run = db.query(AnalysisRun).order_by(AnalysisRun.created_at.desc()).first()

    if not prev_run:
        raise HTTPException(
            status_code=400,
            detail="No existing feature analysis run found to re-evaluate. Run Feature Analyzer first.",
        )

    prev_serialized = _serialize_analysis(prev_run).model_dump()
    updated_run = _execute_pipeline_and_persist(
        db,
        prev_run.feature,
        is_amendment_rerun=True,
        parent_analysis_id=prev_run.id,
    )
    upd_serialized = _serialize_analysis(updated_run).model_dump()

    impact_data = amendment_monitor.compute_impact(
        amendment_section=payload.section_number,
        amendment_title=payload.title,
        previous_run=prev_serialized,
        updated_run=upd_serialized,
    )

    impact = AmendmentImpact(
        amendment_id=amendment.id,
        previous_analysis_id=prev_run.id,
        updated_analysis_id=updated_run.id,
        **impact_data,
    )
    db.add(impact)
    db.commit()
    db.refresh(impact)

    return AmendmentImpactOut(
        amendment=AmendmentOut(
            id=amendment.id,
            document_id=doc.id,
            document_name=doc.filename,
            regulation_name=doc.regulation_name,
            section_number=amendment.section_number,
            amendment_type=amendment.amendment_type,
            title=amendment.title,
            simulated_text=amendment.simulated_text,
            rationale=amendment.rationale,
            is_simulated=amendment.is_simulated,
            label=amendment.label,
            created_at=amendment.created_at,
        ),
        previous_analysis_id=impact.previous_analysis_id,
        updated_analysis_id=impact.updated_analysis_id,
        affected_sections=impact.affected_sections,
        affected_obligations=impact.affected_obligations,
        affected_architecture_components=impact.affected_architecture_components,
        previous_conflicts_count=impact.previous_conflicts_count,
        updated_conflicts_count=impact.updated_conflicts_count,
        previous_validation_status=impact.previous_validation_status,
        updated_validation_status=impact.updated_validation_status,
        diff_summary=impact.diff_summary,
        created_at=impact.created_at,
    )


@router.get("/amendments/{amendment_id}/impact", response_model=AmendmentImpactOut)
def get_amendment_impact(amendment_id: int, db: Session = Depends(get_db)):
    impact = db.query(AmendmentImpact).filter(AmendmentImpact.amendment_id == amendment_id).first()
    if not impact:
        raise HTTPException(status_code=404, detail="Amendment impact not found.")
    a = impact.amendment
    return AmendmentImpactOut(
        amendment=AmendmentOut(
            id=a.id,
            document_id=a.document_id,
            document_name=a.document.filename,
            regulation_name=a.document.regulation_name,
            section_number=a.section_number,
            amendment_type=a.amendment_type,
            title=a.title,
            simulated_text=a.simulated_text,
            rationale=a.rationale,
            is_simulated=a.is_simulated,
            label=a.label,
            created_at=a.created_at,
        ),
        previous_analysis_id=impact.previous_analysis_id,
        updated_analysis_id=impact.updated_analysis_id,
        affected_sections=impact.affected_sections,
        affected_obligations=impact.affected_obligations,
        affected_architecture_components=impact.affected_architecture_components,
        previous_conflicts_count=impact.previous_conflicts_count,
        updated_conflicts_count=impact.updated_conflicts_count,
        previous_validation_status=impact.previous_validation_status,
        updated_validation_status=impact.updated_validation_status,
        diff_summary=impact.diff_summary,
        created_at=impact.created_at,
    )


@router.get("/reports", response_model=list[ComplianceReportOut])
def list_reports(db: Session = Depends(get_db)):
    return db.query(ComplianceReport).order_by(ComplianceReport.created_at.desc()).all()


@router.post("/reports/generate", response_model=ComplianceReportOut)
def generate_report(payload: ReportGenerateRequest, db: Session = Depends(get_db)):
    run = db.query(AnalysisRun).filter(AnalysisRun.id == payload.analysis_run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Analysis run not found.")

    title = payload.title or f"LexGuard Compliance Report — {run.feature.product_name} (Run #{run.id})"
    pdf_path = str(Path(settings.REPORT_DIR) / f"lexguard_report_run_{run.id}.pdf")
    serialized = _serialize_analysis(run).model_dump()
    generate_compliance_pdf(pdf_path, title, serialized)

    summary = (
        f"Validation: {run.validation_status} | {len(run.obligations)} obligations verified | "
        f"{len(run.conflicts)} conflicts detected."
    )
    report = ComplianceReport(
        analysis_run_id=run.id,
        title=title,
        file_path=pdf_path,
        executive_summary=summary,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


@router.get("/reports/{report_id}")
def download_report(report_id: int, db: Session = Depends(get_db)):
    report = db.query(ComplianceReport).filter(ComplianceReport.id == report_id).first()
    if not report or not Path(report.file_path).exists():
        raise HTTPException(status_code=404, detail="Report file not found.")
    return FileResponse(
        path=report.file_path,
        media_type="application/pdf",
        filename=Path(report.file_path).name,
    )


@router.get("/settings", response_model=SystemSettingsOut)
def get_settings():
    return SystemSettingsOut(
        ai_mode="gemini" if settings.GEMINI_API_KEY else "deterministic_corpus",
        gemini_configured=bool(settings.GEMINI_API_KEY),
        gemini_model=settings.GEMINI_MODEL,
        database_backend=settings.database_backend,
        strict_citation_mode=True,
        rights_protection_enabled=True,
    )


@router.put("/settings", response_model=SystemSettingsOut)
def update_settings(payload: SystemSettingsUpdate):
    if payload.gemini_api_key is not None:
        settings.GEMINI_API_KEY = payload.gemini_api_key.strip()
    if payload.gemini_model:
        settings.GEMINI_MODEL = payload.gemini_model.strip()
    return get_settings()
