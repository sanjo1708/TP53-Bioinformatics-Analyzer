from Bio.SeqUtils.ProtParam import ProteinAnalysis

from core.utils import short_label

STANDARD_AMINO_ACIDS = "ACDEFGHIKLMNPQRSTVWY"


def _stats_for(record: dict) -> dict:
    label = short_label(record["id"])
    sequence = str(record["sequence"]).replace("-", "").replace("*", "").strip().upper()
    if not sequence:
        raise ValueError(f"Sekuens {label} kosong")

    analysis = ProteinAnalysis(sequence)
    counts = analysis.count_amino_acids()

    return {
        "id": record["id"],
        "label": label,
        "length": len(sequence),
        "molecular_weight": round(analysis.molecular_weight(), 2),
        "isoelectric_point": round(analysis.isoelectric_point(), 2),
        "amino_acid_composition": [
            {
                "aa": aa,
                "count": counts.get(aa, 0),
                "percentage": round(counts.get(aa, 0) / len(sequence) * 100, 2),
            }
            for aa in STANDARD_AMINO_ACIDS
        ],
    }


def _mean(values: list[float], digits: int = 2) -> float:
    return round(sum(values) / len(values), digits)


def analyze_basic_stats(sequences: list[dict]) -> dict:
    if not sequences:
        raise ValueError("At least one sequence is required")

    items = [_stats_for(record) for record in sequences]

    # Rata-rata hanya relevan untuk >= 3 sekuens
    average = None
    if len(items) >= 3:
        average = {
            "length": _mean([i["length"] for i in items], 1),
            "molecular_weight": _mean([i["molecular_weight"] for i in items]),
            "isoelectric_point": _mean([i["isoelectric_point"] for i in items]),
            "amino_acid_composition": [
                {
                    "aa": aa,
                    "percentage": _mean(
                        [i["amino_acid_composition"][k]["percentage"] for i in items]
                    ),
                }
                for k, aa in enumerate(STANDARD_AMINO_ACIDS)
            ],
        }

    return {"sequences": items, "average": average}