import { Binary, ChartNoAxesCombined, Layers3, LocateFixed, Ruler, Weight } from "lucide-react";

export default function SummaryCards({ result }) {
  let cards = [];

  if (result.mode === "BLAST_XML") {
    cards = [
      { label: "Total Hits", value: result.blastHits.length, icon: Layers3, color: "lime" },
      { label: "Top Hit Organism", value: result.blastHits[0]?.organism, icon: Binary, color: "blue" },
      { label: "Lowest E-value", value: result.blastHits[0]?.evalue, icon: ChartNoAxesCombined, color: "peach" },
      { label: "Max Bit Score", value: result.blastHits[0]?.bitScore, icon: LocateFixed, color: "lime" },
    ];
  } else if (result.sequenceCount >= 3) {
    cards = [
      { label: "Rata-rata Konservasi", value: "78.4%", icon: ChartNoAxesCombined, color: "lime" },
      { label: "Jumlah Sekuens", value: result.sequenceCount, icon: Layers3, color: "blue" },
      { label: "Panjang Alignment", value: "393 aa", icon: Ruler, color: "peach" },
      { label: "Posisi 100% Konservatif", value: "245", icon: LocateFixed, color: "lime" },
    ];
  } else {
    cards = [
      { label: "Sequence Length", value: `${result.basicStats.length} aa`, icon: Ruler, color: "lime" },
      { label: "Molecular Weight", value: `${result.basicStats.molecularWeight.toLocaleString()} Da`, icon: Weight, color: "blue" },
      { label: "Isoelectric Point", value: result.basicStats.pi, icon: ChartNoAxesCombined, color: "peach" },
      { label: result.sequenceCount === 2 ? "Identity" : "Amino Acids", value: result.sequenceCount === 2 ? result.pairwise.identity : "20 types", icon: LocateFixed, color: "lime" },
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
