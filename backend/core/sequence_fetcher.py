from io import StringIO
from typing import Optional

import requests
from Bio import SeqIO


UNIPROT_FASTA_URL = "https://rest.uniprot.org/uniprotkb/{accession}.fasta"
REQUEST_TIMEOUT_SECONDS = 20


def _record_to_dict(record) -> dict:
    return {
        "id": record.id,
        "description": record.description,
        "sequence": str(record.seq),
    }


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
        records = []
        for raw_accession in accession_ids.split(","):
            accession = raw_accession.strip()
            if not accession:
                continue

            try:
                response = requests.get(
                    UNIPROT_FASTA_URL.format(accession=accession),
                    timeout=REQUEST_TIMEOUT_SECONDS,
                )
                response.raise_for_status()
            except requests.RequestException as exc:
                raise ConnectionError(
                    f"Could not fetch accession '{accession}' from UniProt: {exc}"
                ) from exc

            fetched = list(SeqIO.parse(StringIO(response.text), "fasta"))
            if not fetched:
                raise ValueError(
                    f"No FASTA sequence was returned for accession '{accession}'"
                )
            records.append(_record_to_dict(fetched[0]))

        if not records:
            raise ValueError("No valid accession IDs were provided")
        return records

    raise ValueError("Provide accession_ids or fasta_content")
