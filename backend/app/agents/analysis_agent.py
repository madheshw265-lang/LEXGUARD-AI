import json
import re
from typing import Any
from app.core.config import settings


class RegulatoryAnalysisAgent:
    """
    Agent 2: Analyzes retrieved statutory sections to extract structured obligations,
    prohibitions, permissions, conditions, and mandatory rights—always with verbatim quotations.
    """

    name = "Agent 2: Regulatory Analysis Agent"

    def run(
        self,
        feature: dict[str, Any],
        retrieved_sections: list[dict[str, Any]],
    ) -> tuple[list[dict[str, Any]], str]:
        if not retrieved_sections:
            return [], "deterministic_corpus"

        if settings.GEMINI_API_KEY:
            try:
                obs = self._analyze_with_gemini(feature, retrieved_sections)
                if obs:
                    return obs, "gemini"
            except Exception:
                # Fall back to deterministic corpus-grounded extraction if API call fails
                pass

        return self._analyze_deterministic(retrieved_sections), "deterministic_corpus"

    def _analyze_with_gemini(
        self,
        feature: dict[str, Any],
        retrieved_sections: list[dict[str, Any]],
    ) -> list[dict[str, Any]]:
        from langchain_google_genai import ChatGoogleGenerativeAI

        llm = ChatGoogleGenerativeAI(
            model=settings.GEMINI_MODEL,
            google_api_key=settings.GEMINI_API_KEY,
            temperature=0.0,
        )
        corpus_context = json.dumps(
            [
                {
                    "source_id": s["source_id"],
                    "regulation_name": s["regulation_name"],
                    "jurisdiction": s["jurisdiction"],
                    "section_number": s["section_number"],
                    "document_filename": s["document_filename"],
                    "page_number": s.get("page_number"),
                    "is_simulated": s.get("is_simulated", False),
                    "exact_text": s["exact_text"],
                }
                for s in retrieved_sections
            ],
            indent=2,
        )
        prompt = f"""You are a strict legal-engineering analyst.
Analyze the following product feature against ONLY the provided statutory sections.
CRITICAL RULES:
1. NEVER invent section numbers, regulations, or external law.
2. Every `exact_quotation` MUST be a verbatim, character-for-character substring of `exact_text` from the corresponding `source_id`.
3. Return ONLY a JSON array of objects with keys:
   source_id, section_id, regulation_name, jurisdiction, section_number,
   obligation_type (MANDATORY_OBLIGATION | PROHIBITION | PERMISSION | CONDITION),
   right_category (nullable string, e.g. "Right to Erasure", "Breach Notification", "Explicit Consent", "Data Localization", "Audit Retention"),
   summary, exact_quotation, document_filename, page_number, is_simulated.

Product Feature:
{json.dumps(feature, indent=2)}

Retrieved Statutory Sections:
{corpus_context}
"""
        response = llm.invoke(prompt)
        content = response.content if isinstance(response.content, str) else str(response.content)
        match = re.search(r"\[.*\]", content, re.DOTALL)
        if not match:
            return []
        parsed = json.loads(match.group(0))
        sec_map = {s["source_id"]: s for s in retrieved_sections}
        for item in parsed:
            src = sec_map.get(item.get("source_id", ""))
            if src:
                item["section_id"] = src.get("id")
                item["document_filename"] = src.get("document_filename", "")
                item["page_number"] = src.get("page_number")
                item["is_simulated"] = src.get("is_simulated", False)
        return parsed

    def _analyze_deterministic(self, retrieved_sections: list[dict[str, Any]]) -> list[dict[str, Any]]:
        obligations: list[dict[str, Any]] = []
        for sec in retrieved_sections:
            text = sec["exact_text"]
            lower = text.lower()

            if "prohibited" in lower or "shall not" in lower or "must not" in lower:
                ob_type = "PROHIBITION"
            elif "shall" in lower or "must" in lower or "required" in lower:
                ob_type = "MANDATORY_OBLIGATION"
            elif "may" in lower:
                ob_type = "PERMISSION"
            else:
                ob_type = "CONDITION"

            right_cat = None
            if "eras" in lower or "delet" in lower or "purg" in lower:
                right_cat = "Right to Erasure"
            elif "breach" in lower or "72 hours" in lower:
                right_cat = "Breach Notification"
            elif "consent" in lower:
                right_cat = "Explicit Consent"
            elif "localiz" in lower or "exclusively within" in lower:
                right_cat = "Data Localization"
            elif "audit" in lower or "immutable" in lower or "7 years" in lower:
                right_cat = "Audit Retention & Access"

            # Extract the core normative sentence verbatim from exact_text
            sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if s.strip()]
            normative = next(
                (
                    s
                    for s in sentences
                    if any(k in s.lower() for k in ("shall", "must", "prohibited", "may", "retained"))
                ),
                sentences[0] if sentences else text,
            )

            obligations.append(
                {
                    "section_id": sec.get("id"),
                    "regulation_name": sec["regulation_name"],
                    "jurisdiction": sec["jurisdiction"],
                    "section_number": sec["section_number"],
                    "obligation_type": ob_type,
                    "right_category": right_cat,
                    "summary": f"{sec['title']}: {ob_type.replace('_', ' ').title()} under {sec['jurisdiction']}.",
                    "exact_quotation": normative,
                    "document_filename": sec["document_filename"],
                    "source_id": sec["source_id"],
                    "page_number": sec.get("page_number"),
                    "is_simulated": sec.get("is_simulated", False),
                }
            )
        return obligations
