from Bio import Align
from Bio.Align import substitution_matrices


def _best_alignment(sequence1: str, sequence2: str, local: bool):
    aligner = Align.PairwiseAligner()
    aligner.substitution_matrix = substitution_matrices.load("BLOSUM62")
    aligner.open_gap_score = -10
    aligner.extend_gap_score = -0.5
    aligner.mode = "local" if local else "global"

    alignments = aligner.align(sequence1, sequence2)
    if not alignments:
        raise ValueError("Pairwise alignment could not be produced")
    return alignments[0]


def _format_alignment(alignment, is_local: bool = False) -> dict:
    # Jika local alignment, potong hanya pada rentang koordinat yang benar-benar ter-align
    if is_local and len(alignment.aligned[0]) > 0:
        start1 = int(alignment.aligned[0][0][0])
        end1 = int(alignment.aligned[0][-1][1])
        start2 = int(alignment.aligned[1][0][0])
        end2 = int(alignment.aligned[1][-1][1])

        # Format bawaan Biopython (baris 0 = target, baris 2 = query)
        formatted_lines = format(alignment).splitlines()
        # Ambil blok sekuens utuh lalu slice berdasarkan koordinat
        # Cara paling aman dari objek alignment Biopython:
        seq1_coords, seq2_coords = alignment.aligned
        s1_parts, s2_parts = [], []
        prev1, prev2 = start1, start2

        for (a1, b1), (a2, b2) in zip(seq1_coords, seq2_coords):
            # Tambahkan gap jika ada di tengah-tengah blok lokal
            if a1 > prev1:
                s1_parts.append(alignment.target[prev1:a1])
                s2_parts.append("-" * (a1 - prev1))
            if a2 > prev2:
                s1_parts.append("-" * (a2 - prev2))
                s2_parts.append(alignment.query[prev2:a2])

            s1_parts.append(alignment.target[a1:b1])
            s2_parts.append(alignment.query[a2:b2])
            prev1, prev2 = b1, b2

        aligned_seq1 = "".join(s1_parts)
        aligned_seq2 = "".join(s2_parts)
        region_info = {
            "seq1_range": f"{start1 + 1}–{end1}",
            "seq2_range": f"{start2 + 1}–{end2}",
        }
    else:
        aligned_seq1 = str(alignment[0])
        aligned_seq2 = str(alignment[1])
        region_info = None

    matrix = substitution_matrices.load("BLOSUM62")
    match_line = []
    identities = 0
    compared_positions = 0

    for residue1, residue2 in zip(aligned_seq1, aligned_seq2):
        if residue1 == "-" or residue2 == "-":
            match_line.append(" ")
        elif residue1 == residue2:
            identities += 1
            compared_positions += 1
            match_line.append("|")
        else:
            compared_positions += 1
            try:
                match_line.append(":" if matrix[residue1, residue2] > 0 else " ")
            except KeyError:
                match_line.append(" ")

    identity_pct = (
        round((identities / compared_positions) * 100, 2)
        if compared_positions
        else 0.0
    )
    return {
        "score": round(float(alignment.score), 2),
        "identity_pct": identity_pct,
        "aligned_seq1": aligned_seq1,
        "match_line": "".join(match_line),
        "aligned_seq2": aligned_seq2,
        "region": region_info,
    }


def run_pairwise(seq1: dict, seq2: dict) -> dict:
    sequence1 = str(seq1["sequence"]).replace("-", "").replace("*", "").upper()
    sequence2 = str(seq2["sequence"]).replace("-", "").replace("*", "").upper()
    if not sequence1 or not sequence2:
        raise ValueError("Both sequences must contain at least one amino acid")
    
    label1 = seq1.get("label") or seq1.get("id") or "Sequence 1"#
    label2 = seq2.get("label") or seq2.get("id") or "Sequence 2"#

    return {
        "labels": [label1, label2],
        "global": _format_alignment(_best_alignment(sequence1, sequence2, False), is_local=False),
        "local": _format_alignment(_best_alignment(sequence1, sequence2, True), is_local=True),
    }
