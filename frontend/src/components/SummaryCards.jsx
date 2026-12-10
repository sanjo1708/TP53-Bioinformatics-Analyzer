import { Binary, ChartNoAxesCombined, Layers3, LocateFixed, Ruler, Weight } from "lucide-react";

const show = (value, suffix = "") => (value === null || value === undefined ? "–" : `${value}${suffix}`);

export default function SummaryCards({ result }) {
  let cards;

  if (result.mode === "BLAST_XML") {
    const s = result.blastSummary;
    cards = [
      { label: "Total Hits", value: show(s.total_hits ?? result.blastHits.length), icon: Layers3, color: "lime" },
      { label: "Top Hit Organism", value: show(s.top_organism), icon: Binary, color: "blue" },
      { label: "Lowest E-value", value: show(s.lowest_evalue), icon: ChartNoAxesCombined, color: "peach" },
      { label: "Max Bit Score", value: show(s.max_bit_score), icon: LocateFixed, color: "lime" },
    ];
  } else if (result.msa) {
    const s = result.msa.summary;
    cards = [
      { label: "Rata-rata Konservasi", value: show(s.average_conservation, "%"), icon: ChartNoAxesCombined, color: "lime" },
      { label: "Jumlah Sekuens", value: show(s.sequence_count), icon: Layers3, color: "blue" },
      { label: "Panjang Alignment", value: show(s.alignment_length, " kolom"), icon: Ruler, color: "peach" },
      { label: "Posisi 100% Konservatif", value: show(s.fully_conserved_positions), icon: LocateFixed, color: "lime" },
    ];
  } else {
    const items = result.basicStats.items;
    const [a, b] = items;
    const pair = items.length === 2;
    cards = [
      {
        label: pair ? "Length (A / B)" : "Sequence Length",
        value: pair ? `${a.length} / ${b.length} aa` : show(a.length, " aa"),
        icon: Ruler, color: "lime",
      },
      {
        label: pair ? "MW (A / B)" : "Molecular Weight",
        value: pair
          ? `${(a.molecular_weight / 1000).toFixed(1)} / ${(b.molecular_weight / 1000).toFixed(1)} kDa`
          : show(a.molecular_weight?.toLocaleString(), " Da"),
        icon: Weight, color: "blue",
      },
      {
        label: pair ? "pI (A / B)" : "Isoelectric Point",
        value: pair ? `${a.isoelectric_point} / ${b.isoelectric_point}` : show(a.isoelectric_point),
        icon: ChartNoAxesCombined, color: "peach",
      },
      {
        label: result.pairwise ? "Identity (global)" : "Amino Acids",
        value: result.pairwise ? show(result.pairwise.global.identity_pct, "%") : "20 types",
        icon: LocateFixed, color: "lime",
      },
    ];
  }

  return (
    <section className="summary-grid">
      {cards.map(({ label, value, icon: Icon, color }) => (
        <article className="metric-card neu-flat" key={label}>
          <div className={`metric-icon ${color}`}><Icon size={20} /></div>
          <div>
            <p>{label}</p>
            <strong>{value}</strong>
          </div>
        </article>
      ))}
    </section>
  );
}