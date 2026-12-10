import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { BarChart, Bar, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const shortName = (organism) => {
  const p = organism.split(" ");
  return p.length > 1 ? `${p[0][0]}. ${p.slice(1).join(" ")}` : organism;
};

export default function BlastTab({ hits }) {
  const [query, setQuery] = useState("");
  const filteredHits = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return hits;
    return hits.filter((hit) =>
      `${hit.accession} ${hit.organism} ${hit.description}`.toLowerCase().includes(term),
    );
  }, [hits, query]);

  return (
    <article className="blast-card neu-flat">
      <div className="blast-toolbar">
        <div>
          <p className="eyebrow">NCBI BLASTp</p>
          <h2>Homolog Results</h2>
        </div>
        <label className="search-box neu-pressed">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari accession atau organisme..."
          />
        </label>
      </div>

      {hits.length > 0 && (
        <div className="blast-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={hits.map((h) => ({ name: shortName(h.organism), Identity: h.identity, "Query cover": h.cover }))}
              margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="#cbd3df" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ border: "none", borderRadius: 12, background: "#e0e5ec" }} />
              <Legend />
              <Bar dataKey="Identity" fill="#84CC16" radius={[6, 6, 2, 2]} maxBarSize={28} />
              <Bar dataKey="Query cover" fill="#38BDF8" radius={[6, 6, 2, 2]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Accession</th>
              <th>Organism / Description</th>
              <th>Query Cover (%)</th>
              <th>Identity (%)</th>
              <th>E-value</th>
              <th>Bit Score</th>
            </tr>
          </thead>
          <tbody>
            {filteredHits.map((hit) => (
              <tr key={hit.accession}>
                <td><span className="accession-badge">{hit.accession}</span></td>
                <td><b>{hit.organism}</b><small>{hit.description}</small></td>
                <td>{hit.cover}%</td>
                <td><span className="identity-value">{hit.identity}%</span></td>
                <td>{hit.evalue}</td>
                <td><strong>{hit.bitScore}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filteredHits.length === 0 && <p className="empty-state">Tidak ada homolog yang cocok.</p>}
    </article>
  );
}
