import { useState } from "react";
import { AreaChart, Area, CartesianGrid, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const SYMBOL_CLASS = { "*": "aa-star", ":": "aa-colon", ".": "aa-dot", " ": "aa-none" };
const MAX_SUBS = 60;
const tooltipStyle = { border: "none", borderRadius: 12, background: "#e0e5ec", boxShadow: "6px 6px 12px #a3b0c6" };

function domainSentence(s) {
  const diff = s.dna_binding_domain_avg - s.other_regions_avg;
  if (diff > 1) return `DNA-binding domain lebih konservatif daripada wilayah lain (selisih ${diff.toFixed(1)} poin). Ini sesuai dengan perannya yang penting dalam mengenali DNA target.`;
  if (diff < -1) return `Pada data ini DNA-binding domain tidak lebih konservatif daripada wilayah lain (selisih ${diff.toFixed(1)} poin).`;
  return "Konservasi DNA-binding domain hampir sama dengan wilayah lain pada data ini.";
}

export default function MsaTab({ data }) {
  const [showAll, setShowAll] = useState(false);
  const s = data.summary;
  const labels = data.rows.map((r) => r.name);
  const hasDomain = s.dna_binding_domain_avg != null && s.other_regions_avg != null;
  const subs = showAll ? data.substitutions : data.substitutions.slice(0, MAX_SUBS);

  return (
    <div className="msa-layout">
      <article className="chart-card neu-flat">
        <div className="card-heading">
          <div>
            <p className="eyebrow">CONSERVATION PROFILE</p>
            <h2>Residue Conservation Score</h2>
          </div>
          <span className="live-badge">0–100%</span>
        </div>
        <div className="conservation-chart">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.conservation} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="conservationFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.42} />
                  <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#cbd3df" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="position" minTickGap={30} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              {s.domain_start_col && s.domain_end_col && (
                <ReferenceArea x1={s.domain_start_col} x2={s.domain_end_col} fill="#A3E635" fillOpacity={0.12}
                  label={{ value: "DNA-binding domain", fill: "#648f18", fontSize: 11 }} />
              )}
              <Area type="monotone" dataKey="score" stroke="#38BDF8" strokeWidth={2.5} fill="url(#conservationFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        {!hasDomain && (
          <p className="note">Perbandingan DNA-binding domain butuh sekuens referensi yang minimal 100 residu. Data ini lebih pendek (mungkin fragmen).</p>
        )}
      </article>

      {hasDomain && (
        <article className="chart-card neu-flat">
          <div className="card-heading">
            <div>
              <p className="eyebrow">DOMAIN COMPARISON</p>
              <h2>DNA-binding vs Wilayah Lain</h2>
            </div>
            <span className="live-badge">residu 100–300</span>
          </div>
          <div className="region-grid">
            <div className="region-box neu-pressed">
              <p>DNA-binding domain</p>
              <strong>{s.dna_binding_domain_avg}%</strong>
              <small>rata-rata skor • {s.dna_binding_domain_identical_pct}% posisi identik</small>
            </div>
            <div className="region-box neu-pressed">
              <p>Wilayah lain</p>
              <strong>{s.other_regions_avg}%</strong>
              <small>rata-rata skor • {s.other_regions_identical_pct}% posisi identik</small>
            </div>
          </div>
          <p className="note">{domainSentence(s)}</p>
        </article>
      )}

      <article className="alignment-card neu-flat">
        <div className="card-heading">
          <div>
            <p className="eyebrow">MULTIPLE SEQUENCE ALIGNMENT</p>
            <h2>TP53 Orthologs</h2>
          </div>
          <span className="live-badge">{data.rows.length} sequences</span>
        </div>
        <div className="msa-scroll">
          {data.rows.map((row, rowIndex) => (
            <div className="msa-row" key={rowIndex}>
              <span className="species-label" title={row.name}>{row.name}</span>
              <code>
                {[...row.sequence].map((aa, i) => (
                  <span key={i} className={`aa ${SYMBOL_CLASS[data.consensus[i]] || "aa-none"}`}>{aa}</span>
                ))}
              </code>
            </div>
          ))}
          <div className="msa-row consensus-row">
            <span className="species-label">Konsensus</span>
            <code>
              {[...data.consensus].map((symbol, i) => (
                <span key={i} className="aa">{symbol === " " ? "\u00a0" : symbol}</span>
              ))}
            </code>
          </div>
        </div>
        <div className="alignment-legend">
          <span><b className="aa-star">*</b> identik di semua sekuens</span>
          <span><b className="aa-colon">:</b> sangat konservatif</span>
          <span><b className="aa-dot">.</b> cukup konservatif</span>
        </div>
      </article>

      <article className="chart-card neu-flat">
        <div className="card-heading">
          <div>
            <p className="eyebrow">PAIRWISE IDENTITY</p>
            <h2>Identity Antarspesies</h2>
          </div>
          <span className="live-badge">%</span>
        </div>
        <div className="table-scroll">
          <table className="identity-table">
            <thead>
              <tr><th />{data.identity.labels.map((l) => <th key={l}>{l}</th>)}</tr>
            </thead>
            <tbody>
              {data.identity.values.map((row, i) => (
                <tr key={i}>
                  <th>{data.identity.labels[i]}</th>
                  {row.map((v, j) => (
                    <td key={j} style={{ background: `rgba(132,204,22,${(v / 100) * 0.45})` }}>{v}%</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">Identity dihitung hanya pada posisi di mana kedua sekuens bukan gap.</p>
      </article>

      <article className="chart-card neu-flat">
        <div className="card-heading">
          <div>
            <p className="eyebrow">SUBSTITUTIONS</p>
            <h2>Posisi yang Bervariasi</h2>
          </div>
          <span className="live-badge">{data.substitutions.length} posisi</span>
        </div>
        {data.substitutions.length === 0 ? (
          <p className="empty-state">Tidak ada substitusi: semua posisi identik.</p>
        ) : (
          <>
            <div className="table-scroll">
              <table className="sub-table">
                <thead>
                  <tr><th>Posisi ({labels[0]})</th><th>Kolom</th>{labels.map((l) => <th key={l}>{l}</th>)}</tr>
                </thead>
                <tbody>
                  {subs.map((sub) => (
                    <tr key={sub.column}>
                      <td>{sub.position}</td>
                      <td>{sub.column}</td>
                      {sub.residues.map((r, i) => <td key={i}>{r}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.substitutions.length > MAX_SUBS && (
              <button type="button" className="neu-button add-field-button" style={{ marginTop: 12, padding: "0 16px" }}
                onClick={() => setShowAll((v) => !v)}>
                {showAll ? "Tampilkan lebih sedikit" : `Tampilkan semua (${data.substitutions.length})`}
              </button>
            )}
          </>
        )}
      </article>
    </div>
  );
}