from typing import Any


class RegulatoryAmendmentMonitor:
    """
    Agent 6: Evaluates simulated regulatory amendments, identifies affected
    provisions and architecture components, and computes previous vs updated diffs.
    """

    name = "Agent 6: Regulatory Amendment Monitor"

    def compute_impact(
        self,
        amendment_section: str,
        amendment_title: str,
        previous_run: dict[str, Any] | None,
        updated_run: dict[str, Any],
    ) -> dict[str, Any]:
        prev_conflicts = len(previous_run.get("conflicts", [])) if previous_run else 0
        upd_conflicts = len(updated_run.get("conflicts", []))
        prev_status = previous_run.get("validation_status", "N/A") if previous_run else "N/A"
        upd_status = updated_run.get("validation_status", "PASS")

        affected_obs = [
            f"{o['regulation_name']} ({o['section_number']})"
            for o in updated_run.get("obligations", [])
            if o.get("is_simulated") or amendment_section.lower() in o.get("section_number", "").lower()
        ]
        arch = updated_run.get("architecture") or {}
        affected_components = [c["name"] for c in arch.get("components", [])[:4]]

        diff_summary = [
            {
                "category": "Conflict Count",
                "previous": f"{prev_conflicts} conflicts",
                "updated": f"{upd_conflicts} conflicts",
                "impact_level": "HIGH" if prev_conflicts != upd_conflicts else "LOW",
            },
            {
                "category": "Compliance Validation",
                "previous": prev_status,
                "updated": upd_status,
                "impact_level": "HIGH" if prev_status != upd_status else "LOW",
            },
            {
                "category": "Simulated Provision",
                "previous": "Baseline authoritative corpus",
                "updated": f"{amendment_section}: {amendment_title} (SIMULATED, NOT ACTUAL LAW)",
                "impact_level": "MEDIUM",
            },
        ]

        return {
            "affected_sections": [amendment_section],
            "affected_obligations": affected_obs or [amendment_section],
            "affected_architecture_components": affected_components,
            "previous_conflicts_count": prev_conflicts,
            "updated_conflicts_count": upd_conflicts,
            "previous_validation_status": prev_status,
            "updated_validation_status": upd_status,
            "diff_summary": diff_summary,
        }
