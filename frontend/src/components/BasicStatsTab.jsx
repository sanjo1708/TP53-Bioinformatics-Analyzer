import { BarChart, Bar, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, Gauge, Ruler } from "lucide-react";

const COLORS = ["#84CC16", "#38BDF8"];
const tooltipStyle = { border: "none", borderRadius: 12, background: "#e0e5ec", boxShadow: "6px 6px 12px #a3b0c6" };
const diff = (a, b, digits = 2) => +(a - b).toFixed(digits);

export default function BasicStatsTab({ data }) {
  const { items, average } = data;
  const count = items.length;
  const aaList = items[0].amino_acid_composition.map((x) => x.aa);

  // Satu sekuens: jumlah residu. Dua: persentase A vs B. >=3: rata-rata persentase.
  let series, yLabel;
  if (count === 1) {
    series = [{ name: items[0].label, get: (i) => items[0].amino_acid_composition[i].count }];
    yLabel = "Jumlah residu";
  } else if (count === 2) {
    series = items.map((it, n) => ({
      name: `${n === 0 ? "A" : "B"}: ${it.label}`,
      get: (i) => it.amino_acid_composition[i].percentage,
    }));
    yLabel = "Persentase (%)";
  } else {
    series = [{ name: "Rata-rata (%)", get: (i) => average.amino_acid_composition[i].percentage }];
    yLabel = "Persentase rata-rata (%)";
  }

  const chartData = aaList.map((aa, i) => ({
    name: aa,
    ...Object.fromEntries(series.map((s, n) => [`s${n}`, s.get(i)])),
  }));

  return (
    <div className="stats-layout">
      {count === 1 ? (
        <div className="property-grid">
          {[
            { label: "Length", value: `${items[0].length} aa`, icon: Ruler, suffix: "Residue count" },
            { label: "Molecular Weight", value: `${items[0].molecular_weight.toLocaleString()} Da`, icon: Gauge, suffix: "Calculated mass" },
            { label: "Isoelectric Point", value: `pI ${items[0].isoelectric_point}`, icon: Activity, suffix: "Net charge" },
          ].map(({ label, value, icon: Icon, suffix }) => (
            <article className="property-card neu-flat" key={label}>
              <span className="property-icon"><Icon size={20} /></span>
              <p>{label}</p>
              <strong>{value}</strong>
              <small>{suffix}</small>
            </article>
          ))}
        </div>
      ) : (
        <article className="chart-card neu-flat" style={{ marginBottom: 18 }}>
          <div className="card-heading">
            <div>
              <p className="eyebrow">{count === 2 ? "PERBANDINGAN" : "PER SEKUENS"}</p>
              <h2>{count === 2 ? "Sekuens A vs B" : "Statistik Tiap Sekuens"}</h2>
            </div>
            <span className="live-badge">{count} sekuens</span>
          </div>
          <div className="table-scroll">
            <table className="sub-table">
              <thead>
                <tr><th>Sekuens</th><th>Length (aa)</th><th>MW (Da)</th><th>pI</th></tr>
              </thead>
              <tbody>
                {items.map((it, n) => (
                  <tr key={n}>
                    <td title={it.id}>{count === 2 ? `${n === 0 ? "A" : "B"}: ` : ""}{it.label}</td>
                    <td>{it.length}</td>
                    <td>{it.molecular_weight.toLocaleString()}</td>
                    <td>{it.isoelectric_point}</td>
                  </tr>
                ))}
                {count === 2 && (
                  <tr className="delta-row">
                    <td>Selisih (A − B)</td>
                    <td>{diff(items[0].length, items[1].length, 0)}</td>
                    <td>{diff(items[0].molecular_weight, items[1].molecular_weight)}</td>
                    <td>{diff(items[0].isoelectric_point, items[1].isoelectric_point)}</td>
                  </tr>
                )}
                {average && (
                  <tr className="avg-row">
                    <td>Rata-rata</td>
                    <td>{average.length}</td>
                    <td>{average.molecular_weight.toLocaleString()}</td>
                    <td>{average.isoelectric_point}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      )}

      <article className="chart-card neu-flat">
        <div className="card-heading">
          <div>
            <p className="eyebrow">COMPOSITION</p>
            <h2>Amino Acid Frequency</h2>
          </div>
          <span className="live-badge">{yLabel}</span>
        </div>
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#cbd3df" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "rgba(163, 230, 53, 0.08)" }} contentStyle={tooltipStyle} />
              {count > 1 && <Legend />}
              {series.map((s, n) => (
                <Bar key={n} dataKey={`s${n}`} name={s.name} fill={COLORS[n % COLORS.length]}
                  radius={[6, 6, 2, 2]} maxBarSize={count === 2 ? 14 : 24} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>
    </div>
  );
}