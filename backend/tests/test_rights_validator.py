from app.validators.rights_validator import RightsProtectionValidator


def test_blocks_architecture_when_erasure_is_missing():
    obligations = [
        {
            "id": 1,
            "regulation_name": "Synthetic EU-Style Data Protection & Retention Regulation (Demo Only)",
            "section_number": "Section 4.2",
            "right_category": "Right to Erasure",
            "exact_quotation": "the controller shall permanently erase all personal identifiers within 30 days.",
            "verification_status": "VERIFIED",
        }
    ]
    bad_arch = {
        "data_deletion_workflow": "Immutable write-once retention; records are never removed.",
        "audit_services": "Audit logging enabled.",
        "access_controls": "RBAC",
        "encryption_controls": "AES-256",
        "summary": "Centralized immutable warehouse",
    }
    feature = {"cross_border_details": "immutable write-once storage"}

    status, violations = RightsProtectionValidator.validate_architecture(obligations, bad_arch, feature)
    assert status == "BLOCKED"
    assert len(violations) == 1
    assert violations[0]["right_category"] == "Right to Erasure"


def test_approves_architecture_when_all_mandatory_rights_preserved():
    obligations = [
        {
            "id": 1,
            "regulation_name": "Synthetic EU-Style Data Protection & Retention Regulation (Demo Only)",
            "section_number": "Section 4.2",
            "right_category": "Right to Erasure",
            "exact_quotation": "the controller shall permanently erase all personal identifiers within 30 days.",
            "verification_status": "VERIFIED",
        },
        {
            "id": 2,
            "regulation_name": "Synthetic EU-Style Data Protection & Retention Regulation (Demo Only)",
            "section_number": "Section 4.3",
            "right_category": "Breach Notification",
            "exact_quotation": "notify the competent supervisory authority within 72 hours.",
            "verification_status": "VERIFIED",
        },
    ]
    good_arch = {
        "data_deletion_workflow": "Automated 30-day erasure orchestrator with crypto-shredding of per-subject KMS DEKs.",
        "audit_services": "SIEM incident alerting with automated 72-hour breach notification.",
        "access_controls": "Zero-trust RBAC + consent PDP.",
        "encryption_controls": "AES-256-GCM",
        "summary": "Compliant regionalized architecture",
    }
    feature = {"cross_border_details": "pseudonymized digests"}

    status, violations = RightsProtectionValidator.validate_architecture(obligations, good_arch, feature)
    assert status == "APPROVED"
    assert violations == []
