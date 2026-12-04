from dataclasses import dataclass
from typing import Any


UNVERIFIED_LABEL = "UNVERIFIED – INSUFFICIENT LEGAL EVIDENCE"


@dataclass
class ValidationResult:
    verification_status: str
    failure_reason: str | None = None


class CitationValidator:
    """
    Independent Python citation verification service.
    Never uses AI; performs deterministic character-for-character verification
    against the extracted statutory corpus.
    """

    @staticmethod
    def verify_quote(
        claim: dict[str, Any],
        sections_by_source_id: dict[str, dict[str, Any]],
    ) -> ValidationResult:
        source_id = (claim.get("source_id") or "").strip()
        quote = (claim.get("exact_quotation") or "").strip()
        section_number = (claim.get("section_number") or "").strip()
        regulation_name = (claim.get("regulation_name") or "").strip()

        if not source_id or not quote:
            return ValidationResult(
                verification_status=UNVERIFIED_LABEL,
                failure_reason="Missing source_id or exact_quotation.",
            )

        section = sections_by_source_id.get(source_id)
        if not section:
            return ValidationResult(
                verification_status="REJECTED",
                failure_reason=f"Source ID '{source_id}' does not exist in the uploaded corpus.",
            )

        if section_number and section["section_number"].strip() != section_number:
            return ValidationResult(
                verification_status="REJECTED",
                failure_reason=(
                    f"Section number mismatch: claimed '{section_number}', "
                    f"corpus has '{section['section_number']}'."
                ),
            )

        if regulation_name and section["regulation_name"].strip() != regulation_name:
            return ValidationResult(
                verification_status="REJECTED",
                failure_reason=(
                    f"Regulation name mismatch: claimed '{regulation_name}', "
                    f"corpus has '{section['regulation_name']}'."
                ),
            )

        # Character-for-character substring check against verbatim source text
        source_text = section["exact_text"].replace("\r\n", "\n")
        normalized_quote = quote.replace("\r\n", "\n")
        if normalized_quote not in source_text:
            return ValidationResult(
                verification_status="REJECTED",
                failure_reason="Quoted text does not match the original statutory text character-for-character.",
            )

        if section.get("is_simulated"):
            return ValidationResult(verification_status="SIMULATED", failure_reason=None)

        return ValidationResult(verification_status="VERIFIED", failure_reason=None)
