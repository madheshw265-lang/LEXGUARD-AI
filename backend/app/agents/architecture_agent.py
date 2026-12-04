from typing import Any


class ArchitectureEngineeringAgent:
    """
    Agent 4: Designs a technically compliant architecture addressing identified obligations
    and conflicts (regional storage, encryption, access control, audit gateway, deletion workflow).
    """

    name = "Agent 4: Architecture Engineering Agent"

    def run(
        self,
        feature: dict[str, Any],
        obligations: list[dict[str, Any]],
        conflicts: list[dict[str, Any]],
    ) -> dict[str, Any]:
        jurisdictions = feature.get("applicable_jurisdictions") or ["Primary Region"]
        primary_region = jurisdictions[0]
        secondary_region = jurisdictions[1] if len(jurisdictions) > 1 else "Supervisory Region"

        ob_labels = [f"{o['regulation_name']} ({o['section_number']})" for o in obligations[:6]]

        components = [
            {
                "id": "api-gateway",
                "name": "Geo-Aware API Gateway & Consent PDP",
                "layer": "edge",
                "region": "Global Edge",
                "description": "Routes requests by resident jurisdiction and enforces explicit consent tokens before secondary analytics.",
                "controls": ["mTLS", "Consent Token Check", "Geo-IP Routing"],
                "satisfied_obligations": [o["section_number"] for o in obligations if "consent" in (o.get("right_category") or "").lower()],
            },
            {
                "id": "kms-vault",
                "name": "Regional KMS & Envelope Encryption",
                "layer": "security",
                "region": primary_region,
                "description": "Manages per-subject Data Encryption Keys (DEKs) enabling cryptographic erasure (crypto-shredding).",
                "controls": ["AES-256-GCM", "Per-Subject DEK", "Crypto-Shredding"],
                "satisfied_obligations": [o["section_number"] for o in obligations if "erasure" in (o.get("right_category") or "").lower()],
            },
            {
                "id": "policy-engine",
                "name": "Pseudonymization & Minimization Proxy",
                "layer": "compute",
                "region": primary_region,
                "description": "Strips direct personal identifiers before emitting cross-border audit digests.",
                "controls": ["Tokenization", "Schema Minimization", "RBAC"],
                "satisfied_obligations": [o["section_number"] for o in obligations if "localization" in (o.get("right_category") or "").lower()],
            },
            {
                "id": "regional-db",
                "name": f"{primary_region} Localized Identity Store",
                "layer": "storage",
                "region": primary_region,
                "description": "Stores raw personal identifiers exclusively within the primary jurisdiction.",
                "controls": ["Data Residency Lock", "30-Day Erasure SLA", "At-Rest Encryption"],
                "satisfied_obligations": [o["section_number"] for o in obligations if "localization" in (o.get("right_category") or "").lower()],
            },
            {
                "id": "audit-warehouse",
                "name": f"{secondary_region} Immutable Audit Digest Store",
                "layer": "storage",
                "region": secondary_region,
                "description": "Retains pseudonymized, envelope-encrypted audit digests for 7-year supervisory inspection.",
                "controls": ["WORM Retention (7y)", "Tamper-Evident Hash Chain"],
                "satisfied_obligations": [o["section_number"] for o in obligations if "audit" in (o.get("right_category") or "").lower()],
            },
            {
                "id": "governance-hub",
                "name": "SIEM Breach Monitor & Deletion Orchestrator",
                "layer": "governance",
                "region": "Multi-Region",
                "description": "Automates 72-hour breach notification workflows and orchestrates 30-day crypto-shredding + purge.",
                "controls": ["72h Breach Alerting", "Erasure Orchestrator", "Supervisory Gateway"],
                "satisfied_obligations": [o["section_number"] for o in obligations if "breach" in (o.get("right_category") or "").lower()],
            },
        ]

        edges = [
            {"from": "api-gateway", "to": "policy-engine", "label": "TLS 1.3 + Consent Token", "encrypted": True},
            {"from": "policy-engine", "to": "regional-db", "label": "Localized PII Write", "encrypted": True},
            {"from": "policy-engine", "to": "kms-vault", "label": "DEK Wrap / Unwrap", "encrypted": True},
            {"from": "policy-engine", "to": "audit-warehouse", "label": "Pseudonymized Digest", "encrypted": True},
            {"from": "governance-hub", "to": "kms-vault", "label": "Crypto-Shred Key Purge", "encrypted": True},
        ]

        compliance_mapping = [
            {
                "obligation": label,
                "component": "Regional KMS & Localized Store / Audit Gateway",
                "control": "Enforces regional residency, envelope encryption, and verifiable erasure.",
            }
            for label in ob_labels
        ]

        uncertainties = [c["remaining_legal_uncertainty"] for c in conflicts if c.get("remaining_legal_uncertainty")]

        return {
            "title": f"Compliant Reference Architecture — {feature.get('product_name', 'Product')}",
            "summary": (
                f"Regionalized split-plane architecture isolating raw personal identifiers in {primary_region} "
                f"while streaming pseudonymized, envelope-encrypted audit digests to {secondary_region}."
            ),
            "approval_status": "NEEDS_REVIEW",
            "components": components,
            "edges": edges,
            "regional_storage_plan": (
                f"Primary personal identifiers remain pinned to {primary_region}. "
                f"Only pseudonymized audit digests are replicated to {secondary_region}."
            ),
            "encryption_controls": "AES-256-GCM at rest with per-subject DEKs managed in regional KMS; TLS 1.3 mTLS in transit.",
            "access_controls": "Zero-trust RBAC/ABAC with hardware-backed supervisory audit tokens and consent PDP enforcement.",
            "audit_services": "Tamper-evident audit gateway with 24-hour supervisory query SLA and 72-hour breach incident alerting.",
            "data_deletion_workflow": (
                "Automated 30-day erasure orchestrator executes hard deletion in primary regional DB and "
                "destroys per-subject KMS DEKs (crypto-shredding) to render immutable audit digests permanently unreadable."
            ),
            "compliance_mapping": compliance_mapping,
            "rights_violations": [],
            "unresolved_uncertainties": uncertainties,
        }
