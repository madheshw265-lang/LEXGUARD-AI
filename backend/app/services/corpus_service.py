from pathlib import Path
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.entities import LegalDocument, StatutorySection
from app.rag.ingestion import parse_statutory_sections
from app.rag.vector_store import vector_store
from app.services.demo_corpus import SYNTHETIC_DEMO_DOCUMENTS


def sync_vector_store(db: Session) -> dict[str, dict]:
    """Load all statutory sections from DB, rebuild FAISS index, and return source_id map."""
    rows = (
        db.query(StatutorySection, LegalDocument)
        .join(LegalDocument, StatutorySection.document_id == LegalDocument.id)
        .all()
    )
    records: list[dict] = []
    by_source_id: dict[str, dict] = {}
    for sec, doc in rows:
        rec = {
            "id": sec.id,
            "document_id": doc.id,
            "document_filename": doc.filename,
            "regulation_name": doc.regulation_name,
            "jurisdiction": doc.jurisdiction,
            "source_id": sec.source_id,
            "section_number": sec.section_number,
            "title": sec.title,
            "exact_text": sec.exact_text,
            "page_number": sec.page_number,
            "is_simulated": sec.is_simulated or doc.is_simulated,
        }
        records.append(rec)
        by_source_id[sec.source_id] = rec

    vector_store.rebuild(records)
    return by_source_id


def seed_demo_documents(db: Session) -> int:
    """Seed synthetic demonstration documents if not already present."""
    existing_names = {d.filename for d in db.query(LegalDocument.filename).all()}
    seeded = 0
    for item in SYNTHETIC_DEMO_DOCUMENTS:
        if item["filename"] in existing_names:
            continue
        dest = Path(settings.UPLOAD_DIR) / item["filename"]
        dest.write_text(item["content"], encoding="utf-8")

        doc = LegalDocument(
            filename=item["filename"],
            stored_path=str(dest),
            regulation_name=item["regulation_name"],
            jurisdiction=item["jurisdiction"],
            document_type="txt",
            is_synthetic=True,
            is_simulated=False,
            processing_status="INDEXED",
            page_count=1,
            full_text=item["content"],
            notes=item["notes"],
        )
        db.add(doc)
        db.flush()

        parsed = parse_statutory_sections(
            full_text=item["content"],
            pages=[(1, item["content"])],
            doc_id=doc.id,
            regulation_name=doc.regulation_name,
            is_simulated=False,
        )
        for sec_data in parsed:
            db.add(StatutorySection(document_id=doc.id, **sec_data))
        seeded += 1

    db.commit()
    sync_vector_store(db)
    return seeded
