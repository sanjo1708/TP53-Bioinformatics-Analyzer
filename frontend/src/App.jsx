import axios from "axios";
import { useMemo, useState } from "react";
import { ArrowLeft, Download, LoaderCircle } from "lucide-react";
import HomeInput from "./components/HomeInput";
import SummaryCards from "./components/SummaryCards";
import BasicStatsTab from "./components/BasicStatsTab";
import PairwiseTab from "./components/PairwiseTab";
import MsaTab from "./components/MsaTab";
import BlastTab from "./components/BlastTab";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
const REQUEST_TIMEOUT = 240000; // align via EBI bisa memakan waktu

function errorMessage(error) {
  const detail = error.response?.data?.detail;
  if (detail) return typeof detail === "string" ? detail : JSON.stringify(detail);
  if (error.code === "ERR_NETWORK") return "Backend tidak bisa dihubungi. Pastikan uvicorn sedang berjalan.";
  return error.message || "Terjadi kesalahan tak dikenal.";
}

function normalizeAnalysis(data) {
  if (data.mode === "BLAST_XML") {
    return {
      mode: "BLAST_XML",
      queryId: data.query_id,
      sequenceCount: 0,
      defaultTab: "blast",
      rawData: data,
      blastSummary: data.blast_results?.summary || {},
      blastHits: (data.blast_results?.hits || []).map((hit) => ({
        accession: hit.accession,
        organism: hit.organism,
        description: hit.description,
        cover: hit.query_cover,
        identity: hit.pct_identity,
        evalue: hit.e_value,
        bitScore: hit.bit_score,
      })),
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
      items: data.basic_stats?.sequences || [],
      average: data.basic_stats?.average || null,
    },
    pairwise: data.pairwise,
    msa: data.msa && {
      rows: data.msa.alignment_rows.map((row) => ({ name: row.label || row.id, sequence: row.sequence })),
      conservation: data.msa.conservation_profile,
      consensus: data.msa.consensus_string,
      summary: data.msa.summary,
      identity: data.msa.identity_matrix,
      substitutions: data.msa.substitutions,
    },
  };
}

function AnalysisDashboard({ result, onReset }) {
  const [activeTab, setActiveTab] = useState(result.defaultTab);
  const [exporting, setExporting] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const { sequenceCount, mode } = result;

  async function exportPdf() {
    setExporting(true);
    setPdfError("");
    try {
      const response = await axios.post(`${API_BASE}/api/export-pdf`, result.rawData, {
        responseType: "blob",
        timeout: REQUEST_TIMEOUT,
      });
      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "bioinformatics_report.pdf";
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setPdfError("Gagal membuat PDF: " + errorMessage(error));
    } finally {
      setExporting(false);
    }
  }

  const tabs = useMemo(() => {
    const isBlast = mode === "BLAST_XML";
    const seqOnly = "Tidak tersedia untuk BLAST XML";
    return [
      { id: "basic", label: "Basic Stats", enabled: !isBlast, reason: seqOnly },
      {
        id: "global", label: "Global Alignment",
        enabled: !isBlast && sequenceCount === 2,
        reason: isBlast ? seqOnly
          : sequenceCount < 2 ? "Butuh minimal 2 sekuens"
          : "Hanya untuk 2 sekuens. Gunakan MSA untuk ≥ 3 sekuens",
      },
      {
        id: "local", label: "Local Alignment",
        enabled: !isBlast && sequenceCount === 2,
        reason: isBlast ? seqOnly
          : sequenceCount < 2 ? "Butuh minimal 2 sekuens"
          : "Hanya untuk 2 sekuens. Gunakan MSA untuk ≥ 3 sekuens",
      },
      {
        id: "msa", label: "MSA",
        enabled: !isBlast && sequenceCount >= 3,
        reason: isBlast ? seqOnly
          : sequenceCount < 2 ? "Butuh minimal 2 sekuens"
          : "MSA butuh ≥ 3 sekuens. Gunakan Global/Local untuk 2 sekuens",
      },
      { id: "blast", label: "BLAST Results", enabled: isBlast, reason: "Butuh file BLAST XML" },
    ];
  }, [mode, sequenceCount]);

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">TP53 Bio-Analyzer</p>
          <h1>Hasil Analisis</h1>
          <div className="query-badge">
            {result.queryId} <span>•</span>{" "}
            {mode === "BLAST_XML" ? `${result.blastHits.length} hit` : `${sequenceCount} sekuens`}
          </div>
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
      {pdfError && <p className="form-error" role="alert">{pdfError}</p>}

      <SummaryCards result={result} />

      <nav className="neu-flat tab-bar" aria-label="Analysis sections">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-disabled={!tab.enabled}
            title={tab.enabled ? undefined : tab.reason}
            className={
              "tab-button" +
              (activeTab === tab.id ? " active" : "") +
              (tab.enabled ? "" : " disabled")
            }
            onClick={() => tab.enabled && setActiveTab(tab.id)}
          >
            {tab.label}
            {!tab.enabled && <span className="tab-hint">{tab.reason}</span>}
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
  const [error, setError] = useState("");

  async function run(task) {
    setLoading(true);
    setError("");
    try {
      setResult(normalizeAnalysis(await task()));
      setView("analysis");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  const post = async (formData) =>
    (await axios.post(`${API_BASE}/api/analyze`, formData, { timeout: REQUEST_TIMEOUT })).data;

  const handleAccessions = (accessions) =>
    run(() => {
      const formData = new FormData();
      formData.append("accession_ids", accessions.join(","));
      return post(formData);
    });

  const handleFile = (file) =>
    run(() => {
      const formData = new FormData();
      formData.append(file.name.toLowerCase().endsWith(".xml") ? "blast_file" : "fasta_file", file);
      return post(formData);
    });

  const runDemo = (kind) =>
    run(async () => (await axios.get(`${API_BASE}/api/demo/${kind}`, { timeout: REQUEST_TIMEOUT })).data);

  if (view === "analysis" && result) {
    return (
      <AnalysisDashboard
        result={result}
        onReset={() => { setView("home"); setResult(null); setError(""); }}
      />
    );
  }

  return (
    <main className="home-shell">
      {loading && (
        <div className="loading-overlay" role="status">
          <LoaderCircle className="spin" size={38} />
          <span>Menganalisis sekuens... (3+ sekuens bisa 10–60 detik karena di-align lewat Clustal Omega)</span>
        </div>
      )}
      <HomeInput onAccessions={handleAccessions} onFile={handleFile} onDemo={runDemo} serverError={error} />
    </main>
  );
}