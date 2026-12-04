from typing import Any


class ConflictDetectionAgent:
    """
    Agent 3: Compares obligations across different regulatory frameworks.
    Never declares a conflict without verbatim evidence from both provisions.
    """

    name = "Agent 3: Conflict Detection Agent"

    def run(
        self,
        obligations: list[dict[str, Any]],
        feature: dict[str, Any],
    ) -> list[dict[str, Any]]:
        conflicts: list[dict[str, Any]] = []
        counter = 1

        for i in range(len(obligations)):
            for j in range(i + 1, len(obligations)):
                ob_a = obligations[i]
                ob_b = obligations[j]

                # Only compare across different regulations/jurisdictions
                if ob_a["regulation_name"] == ob_b["regulation_name"]:
                    continue

                qa = ob_a["exact_quotation"].lower()
                qb = ob_b["exact_quotation"].lower()

                # 1. Data localization vs cross-border replication
                is_loc_a = "exclusively within" in qa or "cross-border replication" in qa and "prohibited" in qa
                is_rep_b = "replicate" in qb and ("centralized" in qb or "cross-border" in qb or "supervisory" in qb)
                is_loc_b = "exclusively within" in qb or "cross-border replication" in qb and "prohibited" in qb
                is_rep_a = "replicate" in qa and ("centralized" in qa or "cross-border" in qa or "supervisory" in qa)

                if (is_loc_a and is_rep_b) or (is_loc_b and is_rep_a):
                    conflicts.append(
                        self._build_conflict(
                            code=f"CONF-{counter:03d}",
                            ob_a=ob_a,
                            ob_b=ob_b,
                            conflict_type="DIRECT LEGAL CONFLICT",
                            explanation=(
                                f"{ob_a['jurisdiction']} ({ob_a['section_number']}) restricts cross-border "
                                f"replication of identifiable personal data, whereas {ob_b['jurisdiction']} "
                                f"({ob_b['section_number']}) mandates real-time replication to a centralized "
                                f"supervisory audit warehouse."
                            ),
                            technical_impact=(
                                "Single global unencrypted replication pipeline violates localization; "
                                "blocking replication violates supervisory audit mandate."
                            ),
                            proposed_workaround=(
                                "Deploy regional data pods in each jurisdiction and replicate only "
                                "cryptographically pseudonymized audit digests with regional KMS keys."
                            ),
                            uncertainty=(
                                "Requires legal review on whether pseudonymized audit digests satisfy "
                                "the supervisory inspection scope without raw PII."
                            ),
                        )
                    )
                    counter += 1
                    continue

                # 2. Erasure/hard deletion vs immutable 7-year retention
                is_erase_a = "erase" in qa or "hard deletion" in qa or "30 days" in qa
                is_imm_b = "immutable" in qb or "hard deletion" in qb and "prohibited" in qb or "7 years" in qb
                is_erase_b = "erase" in qb or "hard deletion" in qb or "30 days" in qb
                is_imm_a = "immutable" in qa or "hard deletion" in qa and "prohibited" in qa or "7 years" in qa

                if (is_erase_a and is_imm_b) or (is_erase_b and is_imm_a):
                    conflicts.append(
                        self._build_conflict(
                            code=f"CONF-{counter:03d}",
                            ob_a=ob_a,
                            ob_b=ob_b,
                            conflict_type="DIRECT LEGAL CONFLICT",
                            explanation=(
                                f"{ob_a['section_number']} mandates permanent erasure within 30 days, "
                                f"while {ob_b['section_number']} prohibits hard deletion for 7 years in "
                                f"immutable write-once storage."
                            ),
                            technical_impact=(
                                "Write-once audit storage prevents physical row deletion, causing "
                                "erasure SLA non-compliance."
                            ),
                            proposed_workaround=(
                                "Use per-subject envelope encryption (crypto-shredding): store PII "
                                "encrypted with a subject-specific KMS key so key destruction renders "
                                "audit records permanently unreadable while preserving immutable log integrity."
                            ),
                            uncertainty=(
                                "Supervisory guidance should confirm whether cryptographic erasure "
                                "equals permanent erasure under applicable law."
                            ),
                        )
                    )
                    counter += 1
                    continue

                # 3. Simulated amendment safe-harbor vs existing rule -> Conditional / Technical
                if ob_a.get("is_simulated") or ob_b.get("is_simulated"):
                    conflicts.append(
                        self._build_conflict(
                            code=f"CONF-{counter:03d}",
                            ob_a=ob_a,
                            ob_b=ob_b,
                            conflict_type="CONDITIONAL CONFLICT",
                            explanation=(
                                f"Simulated provision {ob_a['section_number']} interacts with "
                                f"{ob_b['section_number']} under conditional safe-harbor criteria."
                            ),
                            technical_impact=(
                                "Requires conditional policy routing and key-isolation verification."
                            ),
                            proposed_workaround=(
                                "Enforce pseudonymization + regional KMS key isolation at the "
                                "Audit Gateway before cross-border digest emission."
                            ),
                            uncertainty=(
                                "SIMULATED AMENDMENT: Not actual law; conditional exception requires "
                                "formal regulatory enactment."
                            ),
                        )
                    )
                    counter += 1

        return conflicts

    @staticmethod
    def _build_conflict(
        code: str,
        ob_a: dict[str, Any],
        ob_b: dict[str, Any],
        conflict_type: str,
        explanation: str,
        technical_impact: str,
        proposed_workaround: str,
        uncertainty: str,
    ) -> dict[str, Any]:
        return {
            "conflict_code": code,
            "regulation_a": ob_a["regulation_name"],
            "section_a": ob_a["section_number"],
            "exact_quotation_a": ob_a["exact_quotation"],
            "source_id_a": ob_a["source_id"],
            "regulation_b": ob_b["regulation_name"],
            "section_b": ob_b["section_number"],
            "exact_quotation_b": ob_b["exact_quotation"],
            "source_id_b": ob_b["source_id"],
            "conflict_type": conflict_type,
            "explanation": explanation,
            "technical_impact": technical_impact,
            "proposed_workaround": proposed_workaround,
            "remaining_legal_uncertainty": uncertainty,
            "evidence_validation_status": "PENDING",
        }
