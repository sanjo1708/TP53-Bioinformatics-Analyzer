from Bio.SeqUtils.ProtParam import ProteinAnalysis


STANDARD_AMINO_ACIDS = "ACDEFGHIKLMNPQRSTVWY"


def analyze_basic_stats(sequences: list[dict]) -> dict:
    if not sequences:
        raise ValueError("At least one sequence is required")

    record = sequences[0]
    sequence = str(record["sequence"]).replace("-", "").replace("*", "").strip().upper()
    if not sequence:
        raise ValueError("The primary sequence is empty")

    analysis = ProteinAnalysis(sequence)
    counts = analysis.count_amino_acids()

    amino_acid_composition = []
    for aa in STANDARD_AMINO_ACIDS:
        count = counts.get(aa, 0)
        percentage = (count / len(sequence) * 100) if sequence else 0.0
        amino_acid_composition.append({
            "aa": aa,
            "count": count,
            "percentage": round(percentage, 2),
        })

    return {
        "id": record["id"],
        "length": len(sequence),
        "molecular_weight": round(analysis.molecular_weight(), 2),
        "isoelectric_point": round(analysis.isoelectric_point(), 2),
        "amino_acid_composition": amino_acid_composition,
    }
