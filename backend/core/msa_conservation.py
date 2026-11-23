CHEMICAL_GROUPS = [
    set("GAST"), set("C"), set("P"), set("VILM"),
    set("FYW"), set("DENQ"), set("KRH"),
]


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
    profile = []
    consensus_symbols = []
    scores = []

    for index in range(alignment_length):
        column = [str(record["sequence"])[index].upper() for record in sequences]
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

        residue = max(counts, key=counts.get) if counts else "-"
        score = round(conservation_score, 2)
        scores.append(score)
        profile.append({"position": index + 1, "score": score, "residue": residue})
        consensus_symbols.append(symbol)

    fully_conserved = sum(symbol == "*" for symbol in consensus_symbols)
    domain_scores = [
        item["score"] for item in profile if 100 <= item["position"] <= 300
    ] if alignment_length >= 300 else []

    return {
        "summary": {
            "average_conservation": round(sum(scores) / len(scores), 1) if scores else 0.0,
            "sequence_count": len(sequences),
            "alignment_length": alignment_length,
            "fully_conserved_positions": fully_conserved,
            "dna_binding_domain_avg": (
                round(sum(domain_scores) / len(domain_scores), 1)
                if domain_scores else None
            ),
        },
        "conservation_profile": profile,
        "alignment_rows": [
            {"id": record["id"], "sequence": str(record["sequence"]).upper()}
            for record in sequences
        ],
        "consensus_string": "".join(consensus_symbols),
    }
