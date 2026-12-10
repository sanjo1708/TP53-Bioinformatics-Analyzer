import re
import time
from io import StringIO
from typing import Optional

import requests
from Bio import SeqIO

UNIPROT_FASTA_URL = "https://rest.uniprot.org/uniprotkb/{accession}.fasta"
NCBI_EFETCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"
REQUEST_TIMEOUT_SECONDS = 20
NCBI_DELAY_SECONDS = 0.4  # batas NCBI tanpa API key: 3 request/detik

# NP_000537.3, XP_..., WP_..., atau gaya GenBank seperti AAA12345.1
NCBI_PATTERN = re.compile(r"^((NP|XP|YP|WP|AP)_\d+|[A-Z]{3}\d{5,})(\.\d+)?$", re.IGNORECASE)


def _record_to_dict(record) -> dict:
    return {
        "id": record.id,
        "description": record.description,
        "sequence": str(record.seq),
    }


def _fetch_one(accession: str) -> dict:
    is_ncbi = bool(NCBI_PATTERN.match(accession))
    try:
        if is_ncbi:
            response = requests.get(
                NCBI_EFETCH_URL,
                params={
                    "db": "protein",
                    "id": accession,
                    "rettype": "fasta",
                    "retmode": "text",
                    "tool": "tp53-bio-analyzer",
                    "email": "itssanjo11@gmail.com",  
                },
                timeout=REQUEST_TIMEOUT_SECONDS,
            )
            time.sleep(NCBI_DELAY_SECONDS)
        else:
            response = requests.get(
                UNIPROT_FASTA_URL.format(accession=accession),
                timeout=REQUEST_TIMEOUT_SECONDS,
            )
        response.raise_for_status()
    except requests.RequestException as exc:
        source = "NCBI" if is_ncbi else "UniProt"
        raise ConnectionError(f"Could not fetch accession '{accession}' from {source}: {exc}") from exc

    fetched = list(SeqIO.parse(StringIO(response.text), "fasta"))
    if not fetched:
        raise ValueError(f"No FASTA sequence was returned for accession '{accession}'")
    return _record_to_dict(fetched[0])


def get_sequences(
    accession_ids: Optional[str] = None,
    fasta_content: Optional[str] = None,
) -> list[dict]:
    if fasta_content is not None:
        try:
            records = list(SeqIO.parse(StringIO(fasta_content), "fasta"))
        except Exception as exc:
            raise ValueError(f"Invalid FASTA content: {exc}") from exc
        if not records:
            raise ValueError("No FASTA records found in the uploaded file")
        return [_record_to_dict(record) for record in records]

    if accession_ids:
        accessions = [a.strip() for a in accession_ids.split(",") if a.strip()]
        if not accessions:
            raise ValueError("No valid accession IDs were provided")
        return [_fetch_one(accession) for accession in accessions]

    raise ValueError("Provide accession_ids or fasta_content")