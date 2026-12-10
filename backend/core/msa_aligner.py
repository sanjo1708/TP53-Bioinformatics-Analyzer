import os
import time

import requests

BASE_URL = "https://www.ebi.ac.uk/Tools/services/rest/clustalo"
TIMEOUT = 30
MAX_WAIT_SECONDS = 180
POLL_INTERVAL = 3


def _parse_fasta(text: str) -> dict[str, str]:
    result, name = {}, None
    for line in text.splitlines():
        line = line.strip()
        if line.startswith(">"):
            name = line[1:].split()[0]
            result[name] = ""
        elif name and line:
            result[name] += line
    return result


def align_sequences(sequences: list[dict]) -> list[dict]:
    email = os.getenv("EBI_EMAIL")
    if not email:
        raise ValueError("Set environment variable EBI_EMAIL (email valid) untuk memakai Clustal Omega EBI")

    # ID pendek supaya header tidak diubah-ubah oleh server, lalu dipetakan balik
    cleaned = [str(s["sequence"]).replace("-", "").replace("*", "").upper() for s in sequences]
    fasta = "".join(f">s{i}\n{seq}\n" for i, seq in enumerate(cleaned))

    try:
        run = requests.post(
            f"{BASE_URL}/run",
            data={"email": email, "sequence": fasta, "stype": "protein", "outfmt": "fa"},
            timeout=TIMEOUT,
        )
        run.raise_for_status()
        job_id = run.text.strip()

        deadline = time.time() + MAX_WAIT_SECONDS
        while True:
            status = requests.get(f"{BASE_URL}/status/{job_id}", timeout=TIMEOUT).text.strip()
            if status == "FINISHED":
                break
            if status in ("ERROR", "FAILURE", "NOT_FOUND"):
                raise ConnectionError(f"Clustal Omega gagal (status: {status})")
            if time.time() > deadline:
                raise ConnectionError("Clustal Omega terlalu lama merespons")
            time.sleep(POLL_INTERVAL)

        result = requests.get(f"{BASE_URL}/result/{job_id}/aln-fasta", timeout=TIMEOUT)
        result.raise_for_status()
    except requests.RequestException as exc:
        raise ConnectionError(f"Tidak bisa menghubungi Clustal Omega: {exc}") from exc

    aligned = _parse_fasta(result.text)
    return [
        {"id": seq["id"], "description": seq.get("description", ""), "sequence": aligned[f"s{i}"]}
        for i, seq in enumerate(sequences)
    ]