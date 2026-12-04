from typing import Any


class RightsProtectionValidator:
    """
    Dedicated Mandatory Rights Protection Engine.
    Verifies applicability strictly from the corpus obligations (never assumes universal rules).
    Blocks architecture approval if a mandatory statutory right is violated or omitted.
    """

    @staticmethod
    def validate_architecture(
        obligations: list[dict[str, Any]],
        architecture: dict[str, Any],
        feature: dict[str, Any],
    ) -> tuple[str, list[dict[str, Any]]]:
        violations: list[dict[str, Any]] = []

        deletion_workflow = (architecture.get("data_deletion_workflow") or "").lower()
        audit_services = (architecture.get("audit_services") or "").lower()
        access_controls = (architecture.get("access_controls") or "").lower()
        encryption_controls = (architecture.get("encryption_controls") or "").lower()
        summary = (architecture.get("summary") or "").lower()
        combined_arch_text = " ".join(
            [deletion_workflow, audit_services, access_controls, encryption_controls, summary]
        )

        cross_border = (feature.get("cross_border_details") or "").lower()

        for ob in obligations:
            if ob.get("verification_status") not in ("VERIFIED", "SIMULATED"):
                continue

            right_cat = (ob.get("right_category") or "").lower()
            quote = ob.get("exact_quotation", "")
            reg = ob.get("regulation_name", "")
            sec = ob.get("section_number", "")

            if "erasure" in right_cat or "deletion" in right_cat:
                has_erasure_control = (
                    "eras" in deletion_workflow
                    or "delet" in deletion_workflow
                    or "crypto-shred" in deletion_workflow
                    or "purge" in deletion_workflow
                )
                # Check if feature explicitly relies on immutable storage without crypto-shredding
                immutable_blocker = (
                    "immutable" in cross_border
                    and "crypto-shred" not in deletion_workflow
                    and "pseudonym" not in deletion_workflow
                )
                if not has_erasure_control or immutable_blocker:
                    violations.append(
                        {
                            "obligation_id": ob.get("id"),
                            "regulation_name": reg,
                            "section_number": sec,
                            "right_category": ob.get("right_category") or "Right to Erasure",
                            "exact_quotation": quote,
                            "explanation": (
                                "Proposed architecture does not guarantee verifiable erasure/hard deletion "
                                "within the statutory window, or relies on immutable replication without "
                                "cryptographic erasure (crypto-shredding)."
                            ),
                            "compliant_alternative": (
                                "Implement per-subject envelope encryption with regional KMS key destruction "
                                "(crypto-shredding) and automated 30-day purge orchestration across primary "
                                "and analytical stores."
                            ),
                        }
                    )

            if "breach" in right_cat:
                if "breach" not in combined_arch_text and "72" not in combined_arch_text and "incident" not in combined_arch_text:
                    violations.append(
                        {
                            "obligation_id": ob.get("id"),
                            "regulation_name": reg,
                            "section_number": sec,
                            "right_category": ob.get("right_category") or "Breach Notification",
                            "exact_quotation": quote,
                            "explanation": (
                                "Proposed architecture omits automated breach detection and supervisory "
                                "notification workflow required by the corpus."
                            ),
                            "compliant_alternative": (
                                "Add SIEM anomaly detection + automated 72-hour regulatory incident "
                                "notification workflow in the Governance layer."
                            ),
                        }
                    )

            if "consent" in right_cat:
                if "consent" not in combined_arch_text:
                    violations.append(
                        {
                            "obligation_id": ob.get("id"),
                            "regulation_name": reg,
                            "section_number": sec,
                            "right_category": ob.get("right_category") or "Explicit Consent",
                            "exact_quotation": quote,
                            "explanation": (
                                "Proposed architecture lacks an explicit, revocable consent enforcement "
                                "gateway before secondary processing."
                            ),
                            "compliant_alternative": (
                                "Insert a Consent Policy Decision Point (PDP) at the API Gateway to "
                                "block secondary analytics unless an active consent token is verified."
                            ),
                        }
                    )

        approval_status = "BLOCKED" if violations else "APPROVED"
        return approval_status, violations
