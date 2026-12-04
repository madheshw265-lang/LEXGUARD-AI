from pathlib import Path
from typing import Any
from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


DISCLAIMER = (
    "DISCLAIMER: LexGuard AI generates compliance-engineering drafts for informational and technical "
    "planning purposes. It does not provide formal legal counsel, legal opinions, or guaranteed "
    "regulatory compliance. All conclusions require review by qualified legal professionals."
)


def generate_compliance_pdf(output_path: str, title: str, analysis_data: dict[str, Any]) -> str:
    Path(output_path).parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(output_path, pagesize=LETTER, title=title)
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], textColor=colors.HexColor("#1e3a8a"), spaceAfter=8)
    h2 = ParagraphStyle("H2", parent=styles["Heading2"], textColor=colors.HexColor("#312e81"), spaceBefore=12, spaceAfter=6)
    body = styles["BodyText"]
    mono = ParagraphStyle("Mono", parent=styles["Code"], fontSize=8, leading=10)

    story: list[Any] = []
    story.append(Paragraph(title, h1))
    story.append(Paragraph(DISCLAIMER, body))
    story.append(Spacer(1, 12))

    feature = analysis_data["feature"]
    arch = analysis_data.get("architecture") or {}
    obligations = analysis_data.get("obligations", [])
    conflicts = analysis_data.get("conflicts", [])

    # 1. Executive Summary
    story.append(Paragraph("1. Executive Summary", h2))
    story.append(
        Paragraph(
            f"Analysis Run #{analysis_data['id']} | Validation Status: <b>{analysis_data['validation_status']}</b> | "
            f"Obligations Verified: {len(obligations)} | Conflicts Detected: {len(conflicts)} | "
            f"Architecture Approval: <b>{arch.get('approval_status', 'N/A')}</b>",
            body,
        )
    )

    # 2. Product Description
    story.append(Paragraph("2. Product & Feature Description", h2))
    story.append(Paragraph(f"<b>Product:</b> {feature['product_name']} ({feature['business_sector']})", body))
    story.append(Paragraph(f"<b>Description:</b> {feature['product_description']}", body))
    story.append(Paragraph(f"<b>Proposed Feature:</b> {feature['proposed_feature']}", body))
    story.append(
        Paragraph(
            f"<b>Jurisdictions:</b> {', '.join(feature.get('applicable_jurisdictions', []))} | "
            f"<b>Cross-Border:</b> {feature.get('cross_border_details', 'N/A')}",
            body,
        )
    )

    # 3. Applicable Regulations
    regs = sorted({f"{o['regulation_name']} ({o['jurisdiction']})" for o in obligations})
    story.append(Paragraph("3. Applicable Regulations", h2))
    story.append(Paragraph(", ".join(regs) if regs else "No applicable regulations verified in corpus.", body))

    # 4. Verified Legal Obligations
    story.append(Paragraph("4. Verified Legal Obligations", h2))
    for ob in obligations:
        story.append(
            Paragraph(
                f"<b>{ob['regulation_name']} — {ob['section_number']}</b> [{ob['verification_status']}]<br/>"
                f"{ob['summary']}",
                body,
            )
        )
        story.append(Paragraph(f"\"{ob['exact_quotation']}\"", mono))
        story.append(Spacer(1, 6))

    # 5. Conflict Matrix
    story.append(Paragraph("5. Formal Legal Conflict Matrix", h2))
    if conflicts:
        table_data = [["ID", "Regulation A", "Regulation B", "Type", "Workaround"]]
        for c in conflicts:
            table_data.append(
                [
                    c["conflict_code"],
                    f"{c['regulation_a']}\n({c['section_a']})",
                    f"{c['regulation_b']}\n({c['section_b']})",
                    c["conflict_type"],
                    c["proposed_workaround"][:120],
                ]
            )
        tbl = Table(table_data, colWidths=[55, 115, 115, 95, 140])
        tbl.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e293b")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTSIZE", (0, 0), (-1, -1), 7.5),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ]
            )
        )
        story.append(tbl)
    else:
        story.append(Paragraph("No inter-framework conflicts detected.", body))

    # 6. Proposed Architecture & 7. Compliance Policy
    story.append(Paragraph("6. Proposed Technical Architecture", h2))
    story.append(Paragraph(arch.get("summary", "N/A"), body))
    story.append(Paragraph("7. Compliance Policy & Controls", h2))
    story.append(Paragraph(f"<b>Regional Storage:</b> {arch.get('regional_storage_plan', 'N/A')}", body))
    story.append(Paragraph(f"<b>Encryption:</b> {arch.get('encryption_controls', 'N/A')}", body))
    story.append(Paragraph(f"<b>Deletion Workflow:</b> {arch.get('data_deletion_workflow', 'N/A')}", body))

    # 8. Rights Protection Validation
    story.append(Paragraph("8. Mandatory Rights Protection Validation", h2))
    violations = arch.get("rights_violations", [])
    if violations:
        for v in violations:
            story.append(
                Paragraph(
                    f"<b>BLOCKED — {v['right_category']} ({v['section_number']}):</b> {v['explanation']}<br/>"
                    f"<i>Compliant Alternative:</i> {v['compliant_alternative']}",
                    body,
                )
            )
    else:
        story.append(Paragraph("PASS — All applicable mandatory statutory rights preserved.", body))

    # 9. Amendment Impact Analysis
    story.append(Paragraph("9. Amendment Impact Analysis", h2))
    story.append(
        Paragraph(
            "Amendment Re-Evaluation Run" if analysis_data.get("is_amendment_rerun") else "Baseline authoritative corpus run.",
            body,
        )
    )

    # 10. Unresolved Legal Questions
    story.append(Paragraph("10. Unresolved Legal Questions", h2))
    uncertainties = arch.get("unresolved_uncertainties", [])
    if uncertainties:
        for u in uncertainties:
            story.append(Paragraph(f"• {u}", body))
    else:
        story.append(Paragraph("No unresolved legal uncertainties flagged.", body))

    doc.build(story)
    return output_path
