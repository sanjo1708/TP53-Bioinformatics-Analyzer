import { useRef, useState } from "react";
import { Dna, FileCode2, Plus, UploadCloud, X } from "lucide-react";

const MAX_FIELDS = 10;
const ACCESSION_PATTERN = /^[A-Za-z0-9_.-]+$/;

export default function HomeInput({ onAccessions, onFile, onDemo, serverError }) {
  const [mode, setMode] = useState("sequence");
  const [accessions, setAccessions] = useState([""]);
  const [error, setError] = useState("");
  const inputRef = useRef(null);

  function updateField(index, value) {
    setAccessions((prev) => prev.map((item, i) => (i === index ? value : item)));
    setError("");
  }

  function addField() {
    setAccessions((prev) => (prev.length < MAX_FIELDS ? [...prev, ""] : prev));
  }

  function removeField(index) {
    setAccessions((prev) => (prev.length === 1 ? [""] : prev.filter((_, i) => i !== index)));
  }

  // Kalau user paste "P04637, P02340" ke satu kolom, otomatis dipecah jadi beberapa kolom
  function handlePaste(event, index) {
    const text = event.clipboardData.getData("text");
    const parts = text.split(/[\s,;]+/).filter(Boolean);
    if (parts.length > 1) {
      event.preventDefault();
      setAccessions((prev) => {
        const next = [...prev];
        next.splice(index, 1, ...parts);
        return next.slice(0, MAX_FIELDS);
      });
    }
  }

  function handleKeyDown(event, index) {
    if (event.key === "Enter") {
      event.preventDefault();
      if (index === accessions.length - 1 && accessions[index].trim()) addField();
    }
  }

  function submitAccessions() {
    const values = [...new Set(accessions.map((v) => v.trim()).filter(Boolean))];
    if (!values.length) return setError("Isi minimal satu accession.");
    const invalid = values.find((v) => !ACCESSION_PATTERN.test(v));
    if (invalid) return setError(`Accession "${invalid}" tidak valid.`);
    setError("");
    onAccessions(values);
  }

  function acceptFile(file) {
    if (!file) return;
    const isFasta = /\.(fasta|fa|fas)$/i.test(file.name);
    const isXml = /\.xml$/i.test(file.name);
    if ((mode === "sequence" && isFasta) || (mode === "blast" && isXml)) {
      setError("");
      onFile(file);
    } else {
      setError(mode === "blast" ? "File harus berekstensi .xml" : "File harus .fasta, .fa, atau .fas");
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    acceptFile(event.dataTransfer.files[0]);
  }

  return (
    <section className="home-card neu-flat">
      <div className="home-heading">
        <div className="brand-mark neu-convex"><Dna size={28} /></div>
        <div>
          <p className="eyebrow">TP53 WORKSPACE</p>
          <h1>Integrative Bioinformatics Analyzer</h1>
        </div>
      </div>

      <div className="mode-switch neu-pressed" role="tablist">
        <button type="button" className={mode === "sequence" ? "active" : ""} onClick={() => { setMode("sequence"); setError(""); }}>
          <Dna size={16} /> Sequence / Accession
        </button>
        <button type="button" className={mode === "blast" ? "active" : ""} onClick={() => { setMode("blast"); setError(""); }}>
          <FileCode2 size={16} /> BLAST XML
        </button>
      </div>

      {mode === "sequence" ? (
        <>
          <span className="field-label">Accession atau UniProt ID</span>
          <div className="accession-list">
            {accessions.map((value, index) => (
              <div className="accession-row" key={index}>
                <input
                  className="neu-pressed accession-field"
                  value={value}
                  placeholder={index === 0 ? "P04637" : "P02340"}
                  aria-label={`Accession ${index + 1}`}
                  onChange={(e) => updateField(index, e.target.value)}
                  onPaste={(e) => handlePaste(e, index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                />
                {accessions.length > 1 && (
                  <button type="button" className="neu-button icon-button" onClick={() => removeField(index)} aria-label={`Hapus accession ${index + 1}`}>
                    <X size={16} />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="neu-button add-field-button"
              onClick={addField}
              disabled={accessions.length >= MAX_FIELDS}
            >
              <Plus size={16} /> Tambah accession
            </button>
          </div>

          {(error || serverError) && <p className="form-error" role="alert">{error || serverError}</p>}

          <button type="button" className="neu-button analyze-button" onClick={submitAccessions}>
            Analisis accession
          </button>

          <div className="drop-divider"><span>atau unggah file FASTA</span></div>
          <button
            type="button"
            className="drop-zone neu-pressed"
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
          >
            <UploadCloud size={28} />
            <b>Seret & jatuhkan FASTA</b>
            <small>.fasta, .fa, atau .fas</small>
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            className="drop-zone blast-drop neu-pressed"
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
          >
            <FileCode2 size={32} />
            <b>Unggah NCBI BLAST XML</b>
            <small>Pilih atau seret file .xml</small>
          </button>
          {(error || serverError) && <p className="form-error" role="alert">{error || serverError}</p>}
        </>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={mode === "blast" ? ".xml" : ".fasta,.fa,.fas"}
        hidden
        onChange={(e) => {
          acceptFile(e.target.files[0]);
          e.target.value = ""; // supaya file yang sama bisa dipilih ulang
        }}
      />

      <div className="demo-section">
        <p>Quick demo</p>
        <div className="demo-buttons">
          <button className="neu-button" type="button" onClick={() => onDemo("oneSeq")}>1 Seq</button>
          <button className="neu-button" type="button" onClick={() => onDemo("twoSeq")}>2 Seqs Pairwise</button>
          <button className="neu-button" type="button" onClick={() => onDemo("msa")}>5 Seqs MSA</button>
          <button className="neu-button" type="button" onClick={() => onDemo("blast")}>BLAST XML</button>
        </div>
      </div>
    </section>
  );
}