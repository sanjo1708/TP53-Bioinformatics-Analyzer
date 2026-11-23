import { AlignHorizontalJustifyCenter, CircleDotDashed } from "lucide-react";

export default function PairwiseTab({ data, alignmentType }) {
  const sequence = alignmentType === "local" ? data.local : data.global;
  const comparison = data.globalComp;
  const isLocal = alignmentType === "local";

  return (
    <div className="pairwise-layout">
      <div className="pairwise-metrics">
        <article className="metric-card neu-flat">
          <div className="metric-icon lime"><AlignHorizontalJustifyCenter size={20} /></div>
          <div><p>Alignment Score</p><strong>{isLocal ? data.score - 184 : data.score}</strong></div>
        </article>
        <article className="metric-card neu-flat">
          <div className="metric-icon blue"><CircleDotDashed size={20} /></div>
          <div><p>Identity</p><strong>{data.identity}</strong></div>
        </article>
      </div>

      <article className="alignment-card neu-flat">
        <div className="card-heading">
          <div>
            <p className="eyebrow">{isLocal ? "LOCAL ALIGNMENT" : "GLOBAL ALIGNMENT"}</p>
            <h2>Sequence Comparison</h2>
          </div>
          <span className="live-badge">P04637 / P02340</span>
        </div>
        <div className="alignment-scroll">
          <div className="alignment-row"><span className="row-label">Human</span><code>{sequence}</code></div>
          <div className="alignment-row consensus-row"><span className="row-label">Match</span><code>{data.consensus.slice(0, sequence.length)}</code></div>
          <div className="alignment-row"><span className="row-label">Mouse</span><code>{comparison.slice(0, sequence.length)}</code></div>
        </div>
        <div className="alignment-legend">
          <span><i className="match" /> Match</span>
          <span><i className="similar" /> Similar</span>
          <span><i className="gap" /> Gap</span>
        </div>
      </article>
    </div>
  );
}
