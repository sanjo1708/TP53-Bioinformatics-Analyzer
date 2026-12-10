from typing import Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from core.basic_stats import analyze_basic_stats
from core.blast_parser import parse_blast_xml
from core.msa_conservation import analyze_msa
from core.pairwise_aligner import run_pairwise
from core.report_pdf import generate_pdf_report
from core.sequence_fetcher import get_sequences

#new 
from core.msa_aligner import align_sequences


app = FastAPI(
    title="Integrative Bioinformatics Analyzer",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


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
            xml_bytes = blast_file.read()
            blast_results = parse_blast_xml(xml_bytes)
            return {
                "mode": "BLAST_XML",
                "sequence_count": 0,
                "query_id": blast_file.filename,
                "blast_results": blast_results,
            }

        fasta_content = None
        if fasta_file is not None:
            if not fasta_file.filename.lower().endswith((".fasta", ".fa", ".fas")):
                raise HTTPException(status_code=400, detail="Sequence input must be a FASTA file")
            fasta_content = (fasta_file.read()).decode("utf-8")

        sequences = get_sequences(
            accession_ids=accession_ids,
            fasta_content=fasta_content,
        )
        count = len(sequences)

        basic_stats = analyze_basic_stats(sequences)
        if count == 1:
            return {
                "mode": "SINGLE",
                "sequence_count": 1,
                "query_id": sequences[0]["id"],
                "basic_stats": basic_stats,
            }

        if count == 2:
            pairwise = run_pairwise(sequences[0], sequences[1])
            return {
                "mode": "PAIRWISE",
                "sequence_count": 2,
                "query_id": f"{sequences[0]['id']} vs {sequences[1]['id']}",
                "basic_stats": basic_stats,
                "pairwise": pairwise,
            }
        # Sekuens dari accession UniProt selalu belum ter-align.
        # FASTA upload dianggap sudah ter-align kalau panjangnya sama atau ada gap.
        lengths = {len(s["sequence"]) for s in sequences}
        already_aligned = fasta_content is not None and (
            len(lengths) == 1 or any("-" in s["sequence"] for s in sequences)
        )
        if not already_aligned:
            sequences = align_sequences(sequences)

        msa = analyze_msa(sequences)
        return {
            "mode": "MSA",
            "sequence_count": count,
            "query_id": sequences[0]["id"],
            "basic_stats": basic_stats,
            "msa": msa,
        }
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except ConnectionError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Analysis failed: {exc}",
        ) from exc


@app.post("/api/export-pdf")
async def export_pdf(analysis_data: dict):
    try:
        pdf_bytes = generate_pdf_report(analysis_data)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not generate PDF: {exc}") from exc

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": 'attachment; filename="bioinformatics_report.pdf"',
        },
    )
