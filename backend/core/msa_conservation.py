from core.utils import short_label

CHEMICAL_GROUPS = [
    set("GAST"), set("C"), set("P"), set("VILM"),
    set("FYW"), set("DENQ"), set("KRH"),
]
DOMAIN_START = 100  # koordinat residu pada sekuens referensi (sekuens pertama)
DOMAIN_END = 300


def _conservation(column: list[str]) -> tuple[dict[str, int], float]:
    counts = {}
    nongap = [residue for residue in column if residue != "-"]
    for residue in nongap:
        counts[residue] = counts.get(residue, 0) + 1
    if not nongap:
        return counts, 0.0
    return counts, (max(counts.values()) / len(column)) * 100


def _chemical_score(column: list[str]) -> float:
    nongap = [residue for residue in column if residue != "-"]
    if not nongap:
        return 0.0
    for group in CHEMICAL_GROUPS:
        if all(residue in group for residue in nongap):
            return len(nongap) / len(column) * 100
    return 0.0


def _mean(values: list[float]):
    return round(sum(values) / len(values), 1) if values else None


def _identity_matrix(rows: list[str], labels: list[str]) -> dict:
    """% identity per pasangan, hanya dihitung di posisi yang keduanya bukan gap."""
    values = []
    for a in rows:
        line = []
        for b in rows:
            compared = same = 0
            for x, y in zip(a, b):
                if x == "-" or y == "-":
                    continue
                compared += 1
                same += x == y
            line.append(round(same / compared * 100, 1) if compared else 0.0)
        values.append(line)
    return {"labels": labels, "values": values}


def analyze_msa(sequences: list[dict]) -> dict:
    if len(sequences) < 3:
        raise ValueError("MSA analysis requires at least 3 sequences")

    lengths = {len(str(record["sequence"])) for record in sequences}
    if len(lengths) != 1:
        raise ValueError(
            "Sequences have unequal lengths. Please provide an aligned MSA FASTA "
            "with gap characters (-)."
        )

    alignment_length = lengths.pop()
    labels = [short_label(record["id"]) for record in sequences]
    rows = [str(record["sequence"]).upper() for record in sequences]
    reference = rows[0]

    profile, consensus_symbols, scores, substitutions = [], [], [], []
    domain_scores, other_scores = [], []
    domain_identical, other_identical = [], []
    domain_cols = []
    ref_position = 0

    for index in range(alignment_length):
        column = [row[index] for row in rows]
        counts, conservation_score = _conservation(column)
        nongap = [residue for residue in column if residue != "-"]
        identical = bool(nongap) and len(set(nongap)) == 1 and "-" not in column

        if identical:
            symbol = "*"
        else:
            chemical_score = _chemical_score(column)
            if conservation_score >= 75 or chemical_score >= 75:
                symbol = ":"
            elif conservation_score >= 50 or chemical_score >= 50:
                symbol = "."
            else:
                symbol = " "

        current_ref = None
        if reference[index] != "-":
            ref_position += 1
            current_ref = ref_position

        score = round(conservation_score, 2)
        if nongap:
            scores.append(score)
        profile.append({
            "position": index + 1,
            "ref_position": current_ref,
            "score": score,
            "residue": max(counts, key=counts.get) if counts else "-",
        })
        consensus_symbols.append(symbol)

        if current_ref is not None:
            in_domain = DOMAIN_START <= current_ref <= DOMAIN_END
            (domain_scores if in_domain else other_scores).append(score)
            (domain_identical if in_domain else other_identical).append(identical)
            if in_domain:
                domain_cols.append(index + 1)
            if not identical:
                substitutions.append({
                    "position": current_ref,
                    "column": index + 1,
                    "residues": column,
                })

    fully_conserved = consensus_symbols.count("*")

    def pct(flags):
        return round(sum(flags) / len(flags) * 100, 1) if flags else None

    return {
        "summary": {
            "average_conservation": _mean(scores) or 0.0,
            "sequence_count": len(sequences),
            "alignment_length": alignment_length,
            "fully_conserved_positions": fully_conserved,
            "variable_positions": alignment_length - fully_conserved,
            "dna_binding_domain_avg": _mean(domain_scores),
            "other_regions_avg": _mean(other_scores) if domain_scores else None,
            "dna_binding_domain_identical_pct": pct(domain_identical),
            "other_regions_identical_pct": pct(other_identical) if domain_scores else None,
            "domain_start_col": min(domain_cols) if domain_cols else None,
            "domain_end_col": max(domain_cols) if domain_cols else None,
        },
        "conservation_profile": profile,
        "alignment_rows": [
            {"id": record["id"], "label": label, "sequence": row}
            for record, label, row in zip(sequences, labels, rows)
        ],
        "consensus_string": "".join(consensus_symbols),
        "identity_matrix": _identity_matrix(rows, labels),
        "substitutions": substitutions,
    }