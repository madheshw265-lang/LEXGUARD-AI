from app.validators.citation_validator import CitationValidator, UNVERIFIED_LABEL


SAMPLE_CORPUS = {
    "DOC1-SECTION-4-1-1": {
        "source_id": "DOC1-SECTION-4-1-1",
        "regulation_name": "Synthetic EU-Style Data Protection & Retention Regulation (Demo Only)",
        "section_number": "Section 4.1",
        "exact_text": "Controllers processing personal identifiers of EU-Demo residents shall store and process primary customer identity records exclusively within regional data centers located in EU-Demo.",
        "is_simulated": False,
    },
    "SIM-AMEND-1": {
        "source_id": "SIM-AMEND-1",
        "regulation_name": "Synthetic EU-Style Data Protection & Retention Regulation (Demo Only)",
        "section_number": "Section 4.2",
        "exact_text": "Section 4.2 (Simulated Amendment): Controllers may replicate pseudonymized audit digests.",
        "is_simulated": True,
    },
}


def test_exact_quote_passes():
    res = CitationValidator.verify_quote(
        {
            "source_id": "DOC1-SECTION-4-1-1",
            "regulation_name": "Synthetic EU-Style Data Protection & Retention Regulation (Demo Only)",
            "section_number": "Section 4.1",
            "exact_quotation": "shall store and process primary customer identity records exclusively within regional data centers located in EU-Demo.",
        },
        SAMPLE_CORPUS,
    )
    assert res.verification_status == "VERIFIED"
    assert res.failure_reason is None


def test_paraphrased_quote_is_rejected():
    res = CitationValidator.verify_quote(
        {
            "source_id": "DOC1-SECTION-4-1-1",
            "regulation_name": "Synthetic EU-Style Data Protection & Retention Regulation (Demo Only)",
            "section_number": "Section 4.1",
            "exact_quotation": "Controllers must keep EU-Demo user data inside EU-Demo servers only.",
        },
        SAMPLE_CORPUS,
    )
    assert res.verification_status == "REJECTED"
    assert "character-for-character" in (res.failure_reason or "")


def test_missing_source_id_is_unverified():
    res = CitationValidator.verify_quote(
        {
            "source_id": "",
            "exact_quotation": "",
        },
        SAMPLE_CORPUS,
    )
    assert res.verification_status == UNVERIFIED_LABEL


def test_simulated_section_is_labeled_simulated():
    res = CitationValidator.verify_quote(
        {
            "source_id": "SIM-AMEND-1",
            "regulation_name": "Synthetic EU-Style Data Protection & Retention Regulation (Demo Only)",
            "section_number": "Section 4.2",
            "exact_quotation": "Controllers may replicate pseudonymized audit digests.",
        },
        SAMPLE_CORPUS,
    )
    assert res.verification_status == "SIMULATED"
