import { useMemo, useState } from "react";
import { Search } from "lucide-react";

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
