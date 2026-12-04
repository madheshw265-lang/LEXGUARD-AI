from typing import Any
from app.validators.citation_validator import CitationValidator
from app.validators.rights_validator import RightsProtectionValidator


class ComplianceValidationAgent:
    """
    Agent 5: Validates every citation character-for-character against the corpus,
    rejects unsupported claims, and enforces Mandatory Rights Protection.
    """

    name = "Agent 5: Compliance Validation Agent"

    def run(
        self,
        obligations: list[dict[str, Any]],
        conflicts: list[dict[str, Any]],
        architecture: dict[str, Any],
        feature: dict[str, Any],
        sections_by_source_id: dict[str, dict[str, Any]],
    ) -> dict[str, Any]:
        citation_records: list[dict[str, Any]] = []
        verified_obligations: list[dict[str, Any]] = []
        rejected_count = 0

        for ob in obligations:
            res = CitationValidator.verify_quote(ob, sections_by_source_id)
            ob_copy = dict(ob)
            ob_copy["verification_status"] = res.verification_status
            citation_records.append(
                {
                    "claim_type": "OBLIGATION",
                    "regulation_name": ob.get("regulation_name", ""),
                    "jurisdiction": ob.get("jurisdiction", ""),
                    "section_number": ob.get("section_number", ""),
                    "exact_quotation": ob.get("exact_quotation", ""),
                    "document_filename": ob.get("document_filename", ""),
                    "source_id": ob.get("source_id", ""),
                    "page_number": ob.get("page_number"),
                    "verification_status": res.verification_status,
                    "failure_reason": res.failure_reason,
                }
            )
            if res.verification_status in ("VERIFIED", "SIMULATED"):
                verified_obligations.append(ob_copy)
            else:
                rejected_count += 1

        verified_conflicts: list[dict[str, Any]] = []
        for conf in conflicts:
            res_a = CitationValidator.verify_quote(
                {
                    "source_id": conf.get("source_id_a"),
                    "exact_quotation": conf.get("exact_quotation_a"),
                    "section_number": conf.get("section_a"),
                    "regulation_name": conf.get("regulation_a"),
                },
                sections_by_source_id,
            )
            res_b = CitationValidator.verify_quote(
                {
                    "source_id": conf.get("source_id_b"),
                    "exact_quotation": conf.get("exact_quotation_b"),
                    "section_number": conf.get("section_b"),
                    "regulation_name": conf.get("regulation_b"),
                },
                sections_by_source_id,
            )
            conf_copy = dict(conf)
            if res_a.verification_status in ("VERIFIED", "SIMULATED") and res_b.verification_status in ("VERIFIED", "SIMULATED"):
                conf_copy["evidence_validation_status"] = (
                    "SIMULATED"
                    if "SIMULATED" in (res_a.verification_status, res_b.verification_status)
                    else "VERIFIED"
                )
                verified_conflicts.append(conf_copy)
            else:
                conf_copy["evidence_validation_status"] = "REJECTED"
                rejected_count += 1

        # Mandatory Rights Protection check
        approval_status, rights_violations = RightsProtectionValidator.validate_architecture(
            verified_obligations, architecture, feature
        )
        arch_copy = dict(architecture)
        arch_copy["approval_status"] = approval_status
        arch_copy["rights_violations"] = rights_violations

        if not verified_obligations:
            overall_status = "INSUFFICIENT EVIDENCE"
        elif rejected_count > 0 or approval_status == "BLOCKED":
            overall_status = "FAIL"
        else:
            overall_status = "PASS"

        return {
            "validation_status": overall_status,
            "verified_obligations": verified_obligations,
            "verified_conflicts": verified_conflicts,
            "architecture": arch_copy,
            "citation_validations": citation_records,
            "rejected_count": rejected_count,
        }
