import { AreaChart, Area, CartesianGrid, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function MsaTab({ data }) {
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
              <XAxis dataKey="position" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ border: "none", borderRadius: 12, background: "#e0e5ec", boxShadow: "6px 6px 12px #a3b0c6" }} />
              <ReferenceArea x1={100} x2={300} fill="#A3E635" fillOpacity={0.12} label={{ value: "DNA-binding domain", fill: "#648f18", fontSize: 11 }} />
              <Area type="monotone" dataKey="score" stroke="#38BDF8" strokeWidth={2.5} fill="url(#conservationFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </article>

      <article className="alignment-card neu-flat">
        <div className="card-heading">
          <div>
            <p className="eyebrow">MULTIPLE SEQUENCE ALIGNMENT</p>
            <h2>TP53 Orthologs</h2>
          </div>
          <span className="live-badge">5 sequences</span>
        </div>
        <div className="msa-scroll">
          {data.rows.map((row, rowIndex) => (
            <div className="msa-row" key={row.name}>
              <span className="species-label">{row.name}</span>
              <code>
                {[...row.sequence].map((aminoAcid, index) => (
                  <span key={`${rowIndex}-${index}`} className={`aa aa-${aminoAcid.charCodeAt(0) % 5}`}>{aminoAcid}</span>
                ))}
              </code>
            </div>
          ))}
          <div className="msa-row consensus-row">
            <span className="species-label">Consensus</span>
            <code>{data.consensus}</code>
          </div>
        </div>
      </article>
    </div>
  );
}
