from core.msa_conservation import analyze_msa


def _seqs(*rows):
    return [{"id": f"s{i}", "sequence": r} for i, r in enumerate(rows)]


def test_identical_alignment_is_fully_conserved():
    r = analyze_msa(_seqs("ACDE", "ACDE", "ACDE"))
    assert r["summary"]["fully_conserved_positions"] == 4
    assert r["summary"]["average_conservation"] == 100.0
    assert r["consensus_string"] == "****"


def test_reference_position_skips_gaps():
    r = analyze_msa(_seqs("A-CD", "AXCD", "A-CD"))
    assert r["conservation_profile"][1]["ref_position"] is None
    assert r["conservation_profile"][2]["ref_position"] == 2


def test_identity_matrix_diagonal_is_100():
    r = analyze_msa(_seqs("ACDE", "ACDF", "ACDE"))
    values = r["identity_matrix"]["values"]
    assert all(values[i][i] == 100.0 for i in range(3))
    assert values[0][1] == 75.0


def test_substitutions_listed():
    r = analyze_msa(_seqs("ACDE", "ACDF", "ACDE"))
    assert [s["position"] for s in r["substitutions"]] == [4]

from core.basic_stats import analyze_basic_stats


def test_basic_stats_covers_every_sequence():
    seqs = _seqs("ACDEFGHIK", "ACDEFG", "ACD")
    r = analyze_basic_stats(seqs)
    assert [s["length"] for s in r["sequences"]] == [9, 6, 3]
    assert r["average"]["length"] == 6.0


def test_basic_stats_no_average_for_two():
    r = analyze_basic_stats(_seqs("ACDEFGHIK", "ACDEFG"))
    assert len(r["sequences"]) == 2
    assert r["average"] is None