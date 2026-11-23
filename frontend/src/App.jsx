import axios from "axios";
import { useMemo, useState } from "react";
import { ArrowLeft, Download, LoaderCircle } from "lucide-react";
import HomeInput from "./components/HomeInput";
import SummaryCards from "./components/SummaryCards";
import BasicStatsTab from "./components/BasicStatsTab";
import PairwiseTab from "./components/PairwiseTab";
import MsaTab from "./components/MsaTab";
import BlastTab from "./components/BlastTab";
import mockData from "./mockData";

const API_URL = "http://localhost:8000/api/analyze";

function normalizeAnalysis(data) {
  if (data.mode === "BLAST_XML") {
    const blastSummary = data.blast_results?.summary || {};
    return {
      mode: "BLAST_XML",
      queryId: data.query_id,
      sequenceCount: 0,
      defaultTab: "blast",
      rawData: data,
      blastHits: (data.blast_results?.hits || []).map((hit) => ({
        accession: hit.accession,
        organism: hit.organism,
        description: hit.description,
        cover: hit.query_cover,
        identity: hit.pct_identity,
        evalue: hit.e_value,
        bitScore: hit.bit_score,
      })),
      blastSummary,
    };
  }

  const sequenceCount = data.sequence_count;
  return {
    mode: "SEQUENCE",
    rawData: data,
    queryId: data.query_id,
    sequenceCount,
    defaultTab: sequenceCount >= 3 ? "msa" : "basic",
    basicStats: {
      length: data.basic_stats?.length,
      molecularWeight: data.basic_stats?.molecular_weight,
      pi: data.basic_stats?.isoelectric_point,
      aminoAcids: (data.basic_stats?.amino_acid_composition || []).map(
        (item) => [item.aa, item.count],
      ),
    },
    pairwise: data.pairwise
      ? {
          score: data.pairwise.global?.score,
          identity: `${data.pairwise.global?.identity_pct}%`,
          global: data.pairwise.global?.aligned_seq1,
          local: data.pairwise.local?.aligned_seq1,
          globalComp: data.pairwise.global?.aligned_seq2,
          consensus: data.pairwise.global?.match_line,
        }
      : undefined,
    msa: data.msa
      ? {
          rows: data.msa.alignment_rows.map((row) => ({
            name: row.id,
            sequence: row.sequence,
          })),
          conservation: data.msa.conservation_profile.map((item) => ({
            position: item.position,
            score: item.score,
          })),
          consensus: data.msa.consensus_string,
        }
      : undefined,
  };
}

export async function analyzeByAccessions(accessions) {
  try {
    const formData = new FormData();
    formData.append("accession_ids", accessions.join(","));
    const response = await axios.post(API_URL, formData);
    return normalizeAnalysis(response.data);
  } catch {
    const key = accessions.length === 1 ? "oneSeq" : accessions.length === 2 ? "twoSeq" : "msa";
    return mockData[key];
  }
}

export async function analyzeByFile(file) {
  try {
    const formData = new FormData();
    formData.append(file.name.toLowerCase().endsWith(".xml") ? "blast_file" : "fasta_file", file);
    const response = await axios.post(API_URL, formData);
    return normalizeAnalysis(response.data);
  } catch {
    return file.name.toLowerCase().endsWith(".xml") ? mockData.blast : mockData.msa;
  }
}

function AnalysisDashboard({ result, onReset }) {
  const [activeTab, setActiveTab] = useState(result.defaultTab);
  const sequenceCount = result.sequenceCount;
  const mode = result.mode;
  const [exporting, setExporting] = useState(false);

  async function exportPdf() {
    setExporting(true);
    try {
      const response = await axios.post(
        "http://localhost:8000/api/export-pdf",
        result.rawData || result,
        { responseType: "blob" },
      );
      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "bioinformatics_report.pdf";
      link.click();
      window.URL.revokeObjectURL(url);
    } catch {
      window.print();
    } finally {
      setExporting(false);
    }
  }

  const tabs = useMemo(() => [
    { id: "basic", label: "Basic Stats", enabled: mode !== "BLAST_XML" },
    { id: "global", label: "Global Alignment", enabled: mode !== "BLAST_XML" && sequenceCount === 2 },
    { id: "local", label: "Local Alignment", enabled: mode !== "BLAST_XML" && sequenceCount === 2 },
    { id: "msa", label: "MSA", enabled: mode !== "BLAST_XML" && sequenceCount >= 3 },
    { id: "blast", label: "BLAST Results", enabled: mode === "BLAST_XML" },
  ], [mode, sequenceCount]);

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">TP53 Bio-Analyzer</p>
          <h1>Hasil Analisis</h1>
          <div className="query-badge">{result.queryId} <span>•</span> {sequenceCount} sekuens</div>
        </div>
        <div className="header-actions">
          <button className="neu-button" type="button" onClick={exportPdf} disabled={exporting}>
            <Download size={18} /> {exporting ? "Membuat PDF..." : "Export PDF"}
          </button>
          <button className="neu-button" type="button" onClick={onReset}>
            <ArrowLeft size={18} /> Analisis file lain
          </button>
        </div>
      </header>

      <SummaryCards result={result} />

      <nav className="neu-flat tab-bar" aria-label="Analysis sections">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            disabled={!tab.enabled}
            className={activeTab === tab.id ? "tab-button active" : "tab-button"}
            onClick={() => tab.enabled && setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <section className="tab-content">
        {activeTab === "basic" && <BasicStatsTab data={result.basicStats} />}
        {(activeTab === "global" || activeTab === "local") && (
          <PairwiseTab data={result.pairwise} alignmentType={activeTab} />
        )}
        {activeTab === "msa" && <MsaTab data={result.msa} />}
        {activeTab === "blast" && <BlastTab hits={result.blastHits} />}
      </section>
    </main>
  );
}

export default function App() {
  const [view, setView] = useState("home");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function runDemo(mode) {
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 350));
    const data = mockData[mode];
    setResult(data);
    setView("analysis");
    setLoading(false);
  }

  async function handleAccessions(accessions) {
    setLoading(true);
    const data = await analyzeByAccessions(accessions);
    setResult(data);
    setView("analysis");
    setLoading(false);
  }

  async function handleFile(file) {
    setLoading(true);
    const data = await analyzeByFile(file);
    setResult(data);
    setView("analysis");
    setLoading(false);
  }

  if (view === "analysis" && result) {
    return (
      <AnalysisDashboard
        result={result}
        onReset={() => {
          setView("home");
          setResult(null);
        }}
      />
    );
  }

  return (
    <main className="home-shell">
      {loading && (
        <div className="loading-overlay" role="status">
          <LoaderCircle className="spin" size={38} />
          <span>Menganalisis sekuens...</span>
        </div>
      )}
      <HomeInput
        onAccessions={handleAccessions}
        onFile={handleFile}
        onDemo={runDemo}
      />
    </main>
  );
}
