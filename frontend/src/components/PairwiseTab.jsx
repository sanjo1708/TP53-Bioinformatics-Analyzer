import { AlignHorizontalJustifyCenter, CircleDotDashed } from "lucide-react";

export default function PairwiseTab({ data, alignmentType }) {
  const isLocal = alignmentType === "local";
  const aln = isLocal ? data.local : data.global;
  const [labelA, labelB] = data.labels;

  return (
    <div className="pairwise-layout">
      <div className="pairwise-metrics">
        <article className="metric-card neu-flat">
          <div className="metric-icon lime"><AlignHorizontalJustifyCenter size={20} /></div>
          <div><p>Alignment Score</p><strong>{aln.score}</strong></div>
        </article>
        <article className="metric-card neu-flat">
          <div className="metric-icon blue"><CircleDotDashed size={20} /></div>
          <div><p>Identity (tanpa gap)</p><strong>{aln.identity_pct}%</strong></div>
        </article>
      </div>

      <article className="alignment-card neu-flat">
        <div className="card-heading">
          <div>
            <p className="eyebrow">{isLocal ? "LOCAL ALIGNMENT" : "GLOBAL ALIGNMENT"}</p>
            <h2>Sequence Comparison</h2>
          </div>
          <span className="live-badge">{labelA} / {labelB}</span>
        </div>
        <div className="alignment-scroll">
          <div className="alignment-row"><span className="row-label" title={labelA}>{labelA}</span><code>{aln.aligned_seq1}</code></div>
          <div className="alignment-row consensus-row"><span className="row-label">Match</span><code>{aln.match_line}</code></div>
          <div className="alignment-row"><span className="row-label" title={labelB}>{labelB}</span><code>{aln.aligned_seq2}</code></div>
        </div>
        <div className="alignment-legend">
          <span><i className="match" /> | identik</span>
          <span><i className="similar" /> : mirip (BLOSUM62 &gt; 0)</span>
          <span><i className="gap" /> spasi = beda / gap</span>
        </div>
      </article>
    </div>
  );
}