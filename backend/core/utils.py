def short_label(seq_id: str) -> str:
    """sp|P04637|P53_HUMAN -> P53_HUMAN, NP_000537.3 -> NP_000537.3"""
    parts = str(seq_id).split("|")
    label = parts[2] if len(parts) >= 3 and parts[2] else parts[0]
    return label[:14]