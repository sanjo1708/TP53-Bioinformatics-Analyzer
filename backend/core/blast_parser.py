import io
import re

from Bio.Blast import NCBIXML

def _fmt_evalue(value: float) -> str:
    return "0.0" if value == 0 else f"{value:.1e}"

def parse_blast_xml(xml_bytes: bytes) -> dict:
    if not xml_bytes:
        raise ValueError("BLAST XML file is empty")

    try:
        blast_record = NCBIXML.read(io.BytesIO(xml_bytes))
    except Exception as exc:
        raise ValueError(f"Invalid BLAST XML: {exc}") from exc

    hits = []
    for alignment in blast_record.alignments[:15]:
        if not getattr(alignment, "hsps", None):
            continue

        hsp = alignment.hsps[0]
        query_length = getattr(blast_record, "query_length", 0) or 0
        query_cover = (
            ((hsp.query_end - hsp.query_start + 1) / query_length * 100)
            if query_length
            else 0.0
        )
        pct_identity = (
            (hsp.identities / hsp.align_length * 100)
            if getattr(hsp, "align_length", 0)
            else 0.0
        )

        title = " ".join(getattr(alignment, "title", "").split())
        cleaned_description = re.sub(r"\[[^\]]+\]\s*$", "", title).strip()
        organism_match = re.search(r"\[([^\]]+)\]", title)
        organism = organism_match.group(1) if organism_match else "Unknown organism"

        hits.append({
            "accession": getattr(alignment, "accession", ""),
            "description": cleaned_description,
            "organism": organism,
            "query_cover": round(query_cover, 2),
            "pct_identity": round(pct_identity, 2),
            "e_value": _fmt_evalue(hsp.expect),
            "e_value_raw": float(hsp.expect),
            "bit_score": round(float(hsp.bits), 1),
        })

    if not hits:
        return {
            "summary": {
                "total_hits": 0,
                "top_organism": None,
                "lowest_evalue": None,
                "max_bit_score": 0,
            },
            "hits": [],
        }

    lowest = min(hits, key=lambda hit: hit["e_value_raw"])
    return {
        "summary": {
            "total_hits": len(hits),
            "top_organism": hits[0]["organism"],
            "lowest_evalue": lowest["e_value"],
            "max_bit_score": max(hit["bit_score"] for hit in hits),
        },
        "hits": hits,
    }
