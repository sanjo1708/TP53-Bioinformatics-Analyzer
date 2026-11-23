import { BarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, Gauge, Ruler } from "lucide-react";

export default function BasicStatsTab({ data }) {
  const chartData = data.aminoAcids.map(([name, count]) => ({ name, count }));

  return (
    <div className="stats-layout">
      <div className="property-grid">
        {[
          { label: "Length", value: `${data.length} aa`, icon: Ruler, suffix: "Residue count" },
          { label: "Molecular Weight", value: `${data.molecularWeight.toLocaleString()} Da`, icon: Gauge, suffix: "Calculated mass" },
          { label: "Isoelectric Point", value: `pI ${data.pi}`, icon: Activity, suffix: "Net charge" },
        ].map(({ label, value, icon: Icon, suffix }) => (
          <article className="property-card neu-flat" key={label}>
            <span className="property-icon"><Icon size={20} /></span>
            <p>{label}</p>
            <strong>{value}</strong>
            <small>{suffix}</small>
          </article>
        ))}
      </div>

      <article className="chart-card neu-flat">
        <div className="card-heading">
          <div>
            <p className="eyebrow">COMPOSITION</p>
            <h2>Amino Acid Frequency</h2>
          </div>
          <span className="live-badge">TP53</span>
        </div>
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#cbd3df" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "rgba(163, 230, 53, 0.08)" }} contentStyle={{ border: "none", borderRadius: 12, background: "#e0e5ec", boxShadow: "6px 6px 12px #a3b0c6" }} />
              <Bar dataKey="count" fill="#84CC16" radius={[8, 8, 2, 2]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>
    </div>
  );
}
