from datetime import datetime
from io import BytesIO

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from fpdf import FPDF


def _safe_text(value) -> str:
    if value is None:
        return "-"
    return str(value).encode("ascii", "replace").decode("ascii")


def _heading(pdf, title):
    pdf.ln(3)
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, _safe_text(title), new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 10)


def _text(pdf, text):
    pdf.set_font("Helvetica", "", 10)
    pdf.multi_cell(0, 6, _safe_text(text), new_x="LMARGIN", new_y="NEXT")


def _table(pdf, headers, rows):
    pdf.set_font("Helvetica", "", 8)
    with pdf.table(text_align="LEFT", line_height=5) as table:
        head = table.row()
        for h in headers:
            head.cell(_safe_text(h))
        for r in rows:
            row = table.row()
            for c in r:
                row.cell(_safe_text(c))
    pdf.set_font("Helvetica", "", 10)
    pdf.ln(2)


def _image(pdf, fig):
    buf = BytesIO()
    fig.savefig(buf, format="png", dpi=150, bbox_inches="tight")
    plt.close(fig)
    buf.seek(0)
    pdf.image(buf, w=pdf.epw)
    pdf.ln(2)


def _conservation_figure(summary, profile):
    x = [p["position"] for p in profile]
    y = [p["score"] for p in profile]
    fig, ax = plt.subplots(figsize=(8, 2.6))
    ax.fill_between(x, y, color="#38BDF8", alpha=0.3)
    ax.plot(x, y, color="#0284c7", linewidth=1)
    start, end = summary.get("domain_start_col"), summary.get("domain_end_col")
    if start and end:
        ax.axvspan(start, end, color="#84CC16", alpha=0.15, label="DNA-binding domain")
        ax.legend(loc="lower right", fontsize=7)
    ax.set_ylim(0, 100)
    ax.set_xlabel("Alignment column", fontsize=8)
    ax.set_ylabel("Conservation (%)", fontsize=8)
    return fig


def _blast_figure(hits):
    xs = list(range(len(hits)))
    fig, ax = plt.subplots(figsize=(8, 2.8))
    ax.bar([i - 0.2 for i in xs], [h["pct_identity"] for h in hits], 0.4,
           label="Identity (%)", color="#84CC16")
    ax.bar([i + 0.2 for i in xs], [h["query_cover"] for h in hits], 0.4,
           label="Query cover (%)", color="#38BDF8")
    ax.set_xticks(xs)
    ax.set_xticklabels([h["accession"] for h in hits], rotation=45, ha="right", fontsize=7)
    ax.set_ylim(0, 100)
    ax.legend(fontsize=7)
    return fig


def _alignment_blocks(pdf, labels, aln, width=70):
    pdf.set_font("Courier", "", 8)
    a, m, b = aln["aligned_seq1"], aln["match_line"], aln["aligned_seq2"]
    for i in range(0, len(a), width):
        for lab, s in ((labels[0], a), ("", m), (labels[1], b)):
            pdf.cell(0, 4, _safe_text(f"{lab[:12]:<12} {s[i:i + width]}"),
                     new_x="LMARGIN", new_y="NEXT")
        pdf.ln(2)
    pdf.set_font("Helvetica", "", 10)


def _interpretation(data: dict) -> list[str]:
    notes = []
    msa = data.get("msa")
    if msa:
        s = msa["summary"]
        total = s["alignment_length"] or 1
        fc = s["fully_conserved_positions"]
        notes.append(
            f"Dari {total} kolom alignment, {fc} kolom ({fc / total * 100:.1f}%) identik pada "
            f"seluruh sekuens. Rata-rata skor konservasi {s['average_conservation']}%."
        )
        d, o = s.get("dna_binding_domain_avg"), s.get("other_regions_avg")
        if d is not None and o is not None:
            rel = "lebih tinggi daripada" if d > o else "tidak lebih tinggi daripada"
            notes.append(f"Rata-rata konservasi DNA-binding domain ({d}%) {rel} wilayah lain ({o}%).")
        ident = msa.get("identity_matrix")
        if ident:
            pairs = [(v, i, j) for i, row in enumerate(ident["values"])
                     for j, v in enumerate(row) if i < j]
            if pairs:
                v, i, j = min(pairs)
                notes.append(f"Pasangan dengan identity terendah: {ident['labels'][i]} vs "
                             f"{ident['labels'][j]} ({v}%).")
    blast = data.get("blast_results")
    if blast and blast.get("hits"):
        top = blast["hits"][0]
        notes.append(f"Hit teratas: {top['organism']} ({top['accession']}), identity "
                     f"{top['pct_identity']}%, query cover {top['query_cover']}%, E-value {top['e_value']}. "
                     "Query cover rendah berarti hanya sebagian query yang selaras.")
    pw = data.get("pairwise")
    if pw:
        g = pw["global"]
        notes.append(f"Global alignment: skor {g['score']}, identity {g['identity_pct']}% "
                     "(dihitung pada posisi tanpa gap).")
    return notes


def generate_pdf_report(data: dict) -> bytes:
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    pdf.set_font("Helvetica", "B", 16)
    pdf.cell(0, 10, "Integrative Bioinformatics Analysis Report", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 9)
    pdf.cell(0, 6, f"Generated: {datetime.now():%Y-%m-%d %H:%M:%S}", new_x="LMARGIN", new_y="NEXT")

    _heading(pdf, "Query")
    _table(pdf, ["Field", "Value"], [
        ["Mode", data.get("mode")],
        ["Query ID", data.get("query_id")],
        ["Sequence count", data.get("sequence_count")],
    ])

    basic = data.get("basic_stats")
    if basic:
        _heading(pdf, "Basic Protein Properties")
        rows = [
            [s["label"], f"{s['length']} aa", f"{s['molecular_weight']} Da", s["isoelectric_point"]]
            for s in basic["sequences"]
        ]
        avg = basic.get("average")
        if avg:
            rows.append(["Average", f"{avg['length']} aa", f"{avg['molecular_weight']} Da",
                         avg["isoelectric_point"]])
        _table(pdf, ["Sequence", "Length", "Molecular weight", "pI"], rows)

    pw = data.get("pairwise")
    if pw:
        _heading(pdf, "Pairwise Alignment")
        _table(pdf, ["Type", "Score", "Identity (%)"], [
            [k.title(), pw[k]["score"], pw[k]["identity_pct"]] for k in ("global", "local")
        ])
        _alignment_blocks(pdf, pw["labels"], pw["global"])

    msa = data.get("msa")
    if msa:
        s = msa["summary"]
        _heading(pdf, "Multiple Sequence Alignment")
        _table(pdf, ["Metric", "Value"], [
            ["Sequences", s["sequence_count"]],
            ["Alignment length", s["alignment_length"]],
            ["Fully conserved positions", s["fully_conserved_positions"]],
            ["Average conservation (%)", s["average_conservation"]],
            ["DNA-binding domain avg (%)", s.get("dna_binding_domain_avg")],
            ["Other regions avg (%)", s.get("other_regions_avg")],
        ])
        _image(pdf, _conservation_figure(s, msa["conservation_profile"]))

        ident = msa["identity_matrix"]
        _heading(pdf, "Pairwise Identity Matrix (%)")
        _table(pdf, [""] + ident["labels"],
               [[lab] + row for lab, row in zip(ident["labels"], ident["values"])])

        subs = msa.get("substitutions", [])[:20]
        if subs:
            _heading(pdf, f"Amino Acid Substitutions (first {len(subs)})")
            _table(pdf, ["Ref pos", "Column"] + ident["labels"],
                   [[x["position"], x["column"]] + x["residues"] for x in subs])

    blast = data.get("blast_results")
    if blast:
        hits = blast.get("hits", [])[:10]
        _heading(pdf, "BLAST Hits")
        if hits:
            _table(pdf, ["Accession", "Organism", "Cover %", "Identity %", "E-value", "Bit"],
                   [[h["accession"], h["organism"], h["query_cover"], h["pct_identity"],
                     h["e_value"], h["bit_score"]] for h in hits])
            _image(pdf, _blast_figure(hits))
        else:
            _text(pdf, "Tidak ada hit.")

    notes = _interpretation(data)
    if notes:
        _heading(pdf, "Interpretasi")
        for note in notes:
            _text(pdf, f"- {note}")

    return bytes(pdf.output())