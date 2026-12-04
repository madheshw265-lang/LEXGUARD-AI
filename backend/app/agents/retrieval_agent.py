from typing import Any
from app.rag.vector_store import vector_store


class LegalRetrievalAgent:
    """Agent 1: Retrieves relevant statutory provisions with exact source IDs and verbatim text."""

    name = "Agent 1: Legal Retrieval Agent"

    def run(self, feature: dict[str, Any], top_k: int = 10) -> list[dict[str, Any]]:
        query_parts = [
            feature.get("product_name", ""),
            feature.get("proposed_feature", ""),
            " ".join(feature.get("applicable_jurisdictions", [])),
            " ".join(feature.get("data_types", [])),
            feature.get("cross_border_details", ""),
        ]
        query = " ".join(p for p in query_parts if p).strip()
        results = vector_store.search(query, top_k=top_k)

        # Prioritize sections matching requested jurisdictions if any
        requested_j = {j.lower() for j in feature.get("applicable_jurisdictions", [])}
        if requested_j:
            results.sort(
                key=lambda r: (
                    1 if r.get("jurisdiction", "").lower() in requested_j else 0,
                    r.get("score", 0.0),
                ),
                reverse=True,
            )
        return results
