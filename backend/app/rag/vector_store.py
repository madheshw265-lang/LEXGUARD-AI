import math
import re
from typing import Any
import numpy as np

from app.core.config import settings


class CorpusVectorStore:
    """FAISS + SentenceTransformer vector store with deterministic lexical fallback."""

    def __init__(self) -> None:
        self._embedder = None
        self._faiss = None
        self._index = None
        self._records: list[dict[str, Any]] = []
        self._init_backends()

    def _init_backends(self) -> None:
        try:
            import faiss  # type: ignore

            self._faiss = faiss
        except Exception:
            self._faiss = None

        try:
            from sentence_transformers import SentenceTransformer  # type: ignore

            self._embedder = SentenceTransformer(settings.EMBEDDING_MODEL)
        except Exception:
            self._embedder = None

    def rebuild(self, records: list[dict[str, Any]]) -> None:
        """Rebuild FAISS index from all statutory sections."""
        self._records = records
        if not records:
            self._index = None
            return

        if self._faiss is not None and self._embedder is not None:
            texts = [
                f"{r['regulation_name']} {r['jurisdiction']} {r['section_number']} {r['title']}\n{r['exact_text']}"
                for r in records
            ]
            embeddings = self._embedder.encode(texts, normalize_embeddings=True)
            arr = np.array(embeddings, dtype="float32")
            dim = arr.shape[1]
            index = self._faiss.IndexFlatIP(dim)
            index.add(arr)
            self._index = index

    def search(self, query: str, top_k: int = 8) -> list[dict[str, Any]]:
        if not self._records:
            return []

        if self._index is not None and self._embedder is not None:
            q_emb = self._embedder.encode([query], normalize_embeddings=True)
            arr = np.array(q_emb, dtype="float32")
            k = min(top_k, len(self._records))
            scores, indices = self._index.search(arr, k)
            results: list[dict[str, Any]] = []
            for score, idx in zip(scores[0], indices[0]):
                if idx < 0 or idx >= len(self._records):
                    continue
                item = dict(self._records[idx])
                item["score"] = float(score)
                results.append(item)
            return results

        # Deterministic lexical overlap fallback if embedding model is unavailable
        q_tokens = set(re.findall(r"[a-z0-9]+", query.lower()))
        scored: list[tuple[float, dict[str, Any]]] = []
        for rec in self._records:
            text = f"{rec['regulation_name']} {rec['jurisdiction']} {rec['section_number']} {rec['title']} {rec['exact_text']}".lower()
            r_tokens = set(re.findall(r"[a-z0-9]+", text))
            if not r_tokens:
                continue
            overlap = len(q_tokens & r_tokens) / math.sqrt(len(q_tokens) + 1)
            if overlap > 0:
                item = dict(rec)
                item["score"] = float(overlap)
                scored.append((overlap, item))
        scored.sort(key=lambda x: x[0], reverse=True)
        return [item for _, item in scored[:top_k]]


vector_store = CorpusVectorStore()
