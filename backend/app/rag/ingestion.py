import re
from pathlib import Path
from typing import Any
import fitz  # PyMuPDF


SECTION_HEADER_RE = re.compile(
    r"^(?P<header>(?:Section|Article|Rule|Clause|§)\s+[A-Za-z0-9.\-]+)\s*(?:[:\-–—]\s*(?P<title>[^\n]+))?",
    re.MULTILINE,
)


def extract_text_from_file(file_path: str) -> tuple[str, int | None, list[tuple[int, str]]]:
    """Extract full text and per-page text from PDF (via PyMuPDF) or TXT."""
    path = Path(file_path)
    ext = path.suffix.lower()
    if ext == ".pdf":
        doc = fitz.open(str(path))
        pages: list[tuple[int, str]] = []
        for idx, page in enumerate(doc, start=1):
            text = page.get_text("text").replace("\r\n", "\n")
            pages.append((idx, text))
        full_text = "\n\n".join(t for _, t in pages)
        return full_text, len(doc), pages
    else:
        raw = path.read_text(encoding="utf-8", errors="replace").replace("\r\n", "\n")
        return raw, 1, [(1, raw)]


def parse_statutory_sections(
    full_text: str,
    pages: list[tuple[int, str]],
    doc_id: int,
    regulation_name: str,
    is_simulated: bool = False,
) -> list[dict[str, Any]]:
    """Parse statutory sections while preserving exact verbatim text and page numbers."""
    matches = list(SECTION_HEADER_RE.finditer(full_text))
    sections: list[dict[str, Any]] = []

    if not matches:
        # Fallback: chunk by paragraphs so every document has at least one indexed section
        paragraphs = [p.strip() for p in full_text.split("\n\n") if p.strip()]
        for idx, para in enumerate(paragraphs, start=1):
            sec_num = f"Section {idx}"
            sections.append(
                {
                    "source_id": f"DOC{doc_id}-SEC{idx}",
                    "section_number": sec_num,
                    "title": f"{regulation_name} — Provision {idx}",
                    "exact_text": para,
                    "page_number": _find_page_number(para, pages),
                    "is_simulated": is_simulated,
                }
            )
        return sections

    for i, match in enumerate(matches):
        start = match.start()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(full_text)
        exact_text = full_text[start:end].strip()
        sec_num = match.group("header").strip()
        title = (match.group("title") or sec_num).strip()
        clean_id = re.sub(r"[^A-Za-z0-9]+", "-", sec_num).strip("-").upper()
        sections.append(
            {
                "source_id": f"DOC{doc_id}-{clean_id}-{i+1}",
                "section_number": sec_num,
                "title": title[:250],
                "exact_text": exact_text,
                "page_number": _find_page_number(exact_text[:120], pages),
                "is_simulated": is_simulated,
            }
        )
    return sections


def _find_page_number(snippet: str, pages: list[tuple[int, str]]) -> int | None:
    if not snippet:
        return 1 if pages else None
    probe = snippet[:80].strip()
    for page_num, page_text in pages:
        if probe in page_text:
            return page_num
    return 1 if pages else None
