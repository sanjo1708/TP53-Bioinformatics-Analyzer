import logging
import re
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from core.basic_stats import analyze_basic_stats
from core.blast_parser import parse_blast_xml
from core.msa_aligner import align_sequences
from core.msa_conservation import analyze_msa
from core.pairwise_aligner import run_pairwise
from core.report_pdf import generate_pdf_report
from core.sequence_fetcher import get_sequences
from core.utils import short_label

logger = logging.getLogger("bio-analyzer")

SAMPLE_DIR = Path(__file__).parent / "sample_data"
MAX_UPLOAD_BYTES = 2 * 1024 * 1024
MAX_SEQUENCES = 10
ACCESSION_RE = re.compile(r"^[A-Za-z0-9_.-]{3,30}$")
# indeks sekuens di tp53_5species_msa.fasta: Human, Chimpanzee, Mouse, Rat, Cattle
DEMOS = {"oneSeq": [0], "twoSeq": [0, 2], "msa": [0, 1, 2, 3, 4]}

app = FastAPI(title="Integrative Bioinformatics Analyzer", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


def _read_upload(upload: UploadFile) -> bytes:
    data = upload.file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File terlalu besar (maksimal 2 MB)")
    return data


def _analyze_blast(xml_bytes: bytes, name: str) -> dict:
    return {
        "mode": "BLAST_XML",
        "sequence_count": 0,
        "query_id": name,
        "blast_results": parse_blast_xml(xml_bytes),
    }


def _analyze_sequences(sequences: list[dict], already_aligned: bool) -> dict:
    count = len(sequences)
    if count > MAX_SEQUENCES:
        raise ValueError(f"Maksimal {MAX_SEQUENCES} sekuens per analisis")

    basic_stats = analyze_basic_stats(sequences)
    labels = [short_label(s["id"]) for s in sequences]

    if count == 1:
        return {"mode": "SINGLE", "sequence_count": 1,
                "query_id": labels[0], "basic_stats": basic_stats}

    if count == 2:
        return {"mode": "PAIRWISE", "sequence_count": 2,
                "query_id": f"{labels[0]} vs {labels[1]}",
                "basic_stats": basic_stats,
                "pairwise": run_pairwise(sequences[0], sequences[1])}

    if not already_aligned:
        sequences = align_sequences(sequences)
    return {"mode": "MSA", "sequence_count": count,
            "query_id": f"{labels[0]} (referensi)",
            "basic_stats": basic_stats, "msa": analyze_msa(sequences)}


@app.post("/api/analyze")
def analyze(
    accession_ids: Optional[str] = Form(default=None),
    fasta_file: Optional[UploadFile] = File(default=None),
    blast_file: Optional[UploadFile] = File(default=None),
):
    try:
        if blast_file is not None:
            if not blast_file.filename.lower().endswith(".xml"):
                raise HTTPException(status_code=400, detail="BLAST input must be an XML file")
            return _analyze_blast(_read_upload(blast_file), blast_file.filename)

        fasta_content = None
        if fasta_file is not None:
            if not fasta_file.filename.lower().endswith((".fasta", ".fa", ".fas")):
                raise HTTPException(status_code=400, detail="Sequence input must be a FASTA file")
            fasta_content = _read_upload(fasta_file).decode("utf-8")  # UnicodeDecodeError -> 400

        if accession_ids:
            ids = [a.strip() for a in accession_ids.split(",") if a.strip()]
            if len(ids) > MAX_SEQUENCES:
                raise ValueError(f"Maksimal {MAX_SEQUENCES} accession per analisis")
            bad = next((a for a in ids if not ACCESSION_RE.match(a)), None)
            if bad:
                raise ValueError(f"Accession tidak valid: {bad}")
            accession_ids = ",".join(ids)

        sequences = get_sequences(accession_ids=accession_ids, fasta_content=fasta_content)

        # FASTA upload dianggap sudah ter-align jika ada gap atau panjangnya sama.
        # Sekuens dari accession selalu perlu di-align.
        lengths = {len(s["sequence"]) for s in sequences}
        already_aligned = fasta_content is not None and (
            len(lengths) == 1 or any("-" in s["sequence"] for s in sequences)
        )
        return _analyze_sequences(sequences, already_aligned)

    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except ConnectionError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Analysis failed")
        raise HTTPException(status_code=500, detail="Terjadi kesalahan internal saat analisis") from exc


@app.get("/api/demo/{kind}")
def demo(kind: str):
    """Menjalankan pipeline asli pada data sampel di sample_data/."""
    try:
        if kind == "blast":
            return _analyze_blast((SAMPLE_DIR / "blast_tp53.xml").read_bytes(), "blast_tp53.xml")
        if kind not in DEMOS:
            raise HTTPException(status_code=404, detail="Demo tidak dikenal")
        text = (SAMPLE_DIR / "tp53_5species_msa.fasta").read_text(encoding="utf-8")
        records = get_sequences(fasta_content=text)
        sequences = [records[i] for i in DEMOS[kind]]
        return _analyze_sequences(sequences, already_aligned=True)
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Demo failed")
        raise HTTPException(status_code=500, detail="Demo gagal dijalankan") from exc


@app.post("/api/export-pdf")
def export_pdf(analysis_data: dict):
    try:
        pdf_bytes = generate_pdf_report(analysis_data)
    except Exception as exc:
        logger.exception("PDF failed")
        raise HTTPException(status_code=500, detail="Gagal membuat PDF") from exc

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="bioinformatics_report.pdf"'},
    )