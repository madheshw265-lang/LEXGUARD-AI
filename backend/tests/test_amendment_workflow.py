from fastapi.testclient import TestClient
from app.main import app


def test_end_to_end_corpus_analysis_amendment_and_report():
    with TestClient(app) as client:
        # 1. Seed synthetic demo corpus
        seed_res = client.post("/api/corpus/seed-demo")
        assert seed_res.status_code == 200

        docs_res = client.get("/api/documents")
        assert docs_res.status_code == 200
        docs = docs_res.json()
        assert len(docs) >= 2

        # 2. Analyze feature
        analyze_res = client.post(
            "/api/analyze",
            json={
                "product_name": "FinPulse Ledger",
                "product_description": "Multi-region banking ledger.",
                "proposed_feature": "Replicate customer identity records and transaction logs to centralized audit warehouse.",
                "business_sector": "FinTech",
                "applicable_jurisdictions": ["EU-Demo", "APAC-Demo"],
                "data_types": ["Customer PII", "Transaction Logs"],
                "storage_locations": ["Frankfurt", "Singapore"],
                "cross_border_details": "Cross-border replication to APAC-Demo",
            },
        )
        assert analyze_res.status_code == 200
        analysis = analyze_res.json()
        run_id = analysis["id"]
        assert len(analysis["obligations"]) >= 2
        assert len(analysis["conflicts"]) >= 1
        assert analysis["architecture"] is not None

        # 3. Simulate regulatory amendment & automatic re-evaluation
        sim_res = client.post(
            "/api/amendments/simulate",
            json={
                "document_id": docs[0]["id"],
                "section_number": "Section 4.2",
                "amendment_type": "MODIFY_SECTION",
                "title": "Simulated Pseudonymized Audit Safe Harbor",
                "simulated_text": "Section 4.2 (Simulated Amendment): Controllers may replicate pseudonymized audit digests with per-subject KMS crypto-shredding.",
                "rationale": "Integration test amendment",
                "analysis_run_id": run_id,
            },
        )
        assert sim_res.status_code == 200
        impact = sim_res.json()
        assert impact["amendment"]["label"] == "SIMULATED, NOT ACTUAL LAW"
        assert impact["updated_analysis_id"] != run_id

        # 4. Generate PDF report
        rep_res = client.post("/api/reports/generate", json={"analysis_run_id": impact["updated_analysis_id"]})
        assert rep_res.status_code == 200
        rep_id = rep_res.json()["id"]

        dl_res = client.get(f"/api/reports/{rep_id}")
        assert dl_res.status_code == 200
        assert dl_res.headers["content-type"] == "application/pdf"
