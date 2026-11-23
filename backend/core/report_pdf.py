from datetime import datetime

from fpdf import FPDF


def _safe_text(value) -> str:
    if value is None:
        return "-"
    return str(value).encode("ascii", "replace").decode("ascii")


def generate_pdf_report(analysis_data: dict) -> bytes:
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    pdf.set_font("Helvetica", "B", 16)
    pdf.cell(0, 10, "Integrative Bioinformatics Analysis Report", ln=True)
    pdf.set_font("Helvetica", "", 9)
    pdf.cell(0, 6, f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", ln=True)

    pdf.ln(4)
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, "Query Metadata", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(0, 7, f"Mode: {_safe_text(analysis_data.get('mode'))}", ln=True)
    pdf.cell(0, 7, f"Query ID: {_safe_text(analysis_data.get('query_id'))}", ln=True)
    pdf.cell(0, 7, f"Sequence count: {_safe_text(analysis_data.get('sequence_count'))}", ln=True)

    pdf.ln(3)
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, "Summary Metrics", ln=True)
    pdf.set_font("Helvetica", "", 10)

    summary = {}
    if "basic_stats" in analysis_data:
        basic = analysis_data["basic_stats"]
        summary.update({
            "Length": f"{basic.get('length', '-')} aa",
            "Molecular weight": f"{basic.get('molecular_weight', '-')} Da",
            "Isoelectric point": basic.get("isoelectric_point", "-"),
        })
    if "msa" in analysis_data:
        summary.update(analysis_data["msa"].get("summary", {}))
    if "blast_results" in analysis_data:
        summary.update(analysis_data["blast_results"].get("summary", {}))

    for label, value in summary.items():
        pdf.cell(0, 7, f"{_safe_text(label).replace('_', ' ').title()}: {_safe_text(value)}", ln=True)

    pdf.ln(3)
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, "Key Analytical Findings", ln=True)
    pdf.set_font("Helvetica", "", 10)

    if "pairwise" in analysis_data:
        pairwise = analysis_data["pairwise"]
        for mode_name in ("global", "local"):
            result = pairwise.get(mode_name, {})
            pdf.cell(
                0,
                7,
                f"{mode_name.title()} alignment: score {_safe_text(result.get('score'))}, "
                f"identity {_safe_text(result.get('identity_pct'))}%",
                ln=True,
            )

    if "msa" in analysis_data:
        msa_summary = analysis_data["msa"].get("summary", {})
        pdf.multi_cell(
            0,
            7,
            f"MSA conserved {msa_summary.get('fully_conserved_positions', 0)} of "
            f"{msa_summary.get('alignment_length', 0)} positions; average conservation "
            f"{msa_summary.get('average_conservation', 0)}%.",
        )

    if "blast_results" in analysis_data:
        for hit in analysis_data["blast_results"].get("hits", [])[:10]:
            pdf.multi_cell(
                0,
                6,
                f"{_safe_text(hit.get('accession'))} | "
                f"{_safe_text(hit.get('organism'))} | "
                f"Cover {_safe_text(hit.get('query_cover'))}% | "
                f"Identity {_safe_text(hit.get('pct_identity'))}% | "
                f"E {_safe_text(hit.get('e_value'))}",
            )

    return bytes(pdf.output())
