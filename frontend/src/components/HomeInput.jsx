import { useRef, useState } from "react";
import { Dna, FileCode2, UploadCloud } from "lucide-react";

export default function HomeInput({ onAccessions, onFile, onDemo }) {
  const [mode, setMode] = useState("sequence");
  const [accessions, setAccessions] = useState("");
  const inputRef = useRef(null);

  function submitAccessions() {
    const values = accessions.split(",").map((value) => value.trim()).filter(Boolean);
    if (values.length) onAccessions(values);
  }

  function acceptFile(file) {
    if (!file) return;
    const isFasta = /\.(fasta|fa|fas)$/i.test(file.name);
    const isXml = /\.xml$/i.test(file.name);
    if ((mode === "sequence" && isFasta) || (mode === "blast" && isXml)) onFile(file);
  }

  function handleDrop(event) {
    event.preventEventDefault?.();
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
        <button type="button" className={mode === "sequence" ? "active" : ""} onClick={() => setMode("sequence")}>
          <Dna size={16} /> Sequence / Accession
        </button>
        <button type="button" className={mode === "blast" ? "active" : ""} onClick={() => setMode("blast")}>
          <FileCode2 size={16} /> BLAST XML
        </button>
      </div>

      {mode === "sequence" ? (
        <>
          <label className="field-label" htmlFor="accessions">Accession atau UniProt ID</label>
          <textarea
            id="accessions"
            className="neu-pressed accession-input"
            value={accessions}
            onChange={(event) => setAccessions(event.target.value)}
            placeholder="P04637, P02340"
          />
          <button type="button" className="neu-button analyze-button" onClick={submitAccessions}>
            Analisis accession
          </button>

          <div className="drop-divider"><span>atau unggah file FASTA</span></div>
          <button
            type="button"
            className="drop-zone neu-pressed"
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
          >
            <UploadCloud size={28} />
            <b>Seret & jatuhkan FASTA</b>
            <small>.fasta, .fa, atau .fas</small>
          </button>
        </>
      ) : (
        <button
          type="button"
          className="drop-zone blast-drop neu-pressed"
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <FileCode2 size={32} />
          <b>Unggah NCBI BLAST XML</b>
          <small>Pilih atau seret file .xml</small>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={mode === "blast" ? ".xml" : ".fasta,.fa,.fas"}
        hidden
        onChange={(event) => acceptFile(event.target.files[0])}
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
