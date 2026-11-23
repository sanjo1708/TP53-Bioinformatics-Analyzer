const aminoAcids = [
  ["Ala", 55], ["Arg", 18], ["Asn", 31], ["Asp", 31], ["Cys", 10],
  ["Gln", 23], ["Glu", 30], ["Gly", 23], ["His", 12], ["Ile", 17],
  ["Leu", 32], ["Lys", 20], ["Met", 8], ["Phe", 13], ["Pro", 39],
  ["Ser", 39], ["Thr", 28], ["Trp", 3], ["Tyr", 9], ["Val", 21],
];

const conservation = Array.from({ length: 393 }, (_, index) => {
  const position = index + 1;
  const domain = position >= 100 && position <= 300;
  const score = domain
    ? 72 + ((index * 17) % 27)
    : 48 + ((index * 29) % 44);
  return { position, score: Math.min(score, 100) };
});

const msaRows = [
  { name: "Human", sequence: "MEEPQSDPSVEPPLSQETFSDLWKLLPENNVLSPLPSQAMDDLMLSPDDIEQWFTEDPGP".slice(0, 64) },
  { name: "Chimp", sequence: "MEEPQSDPSVEPPLSQETFSDLWKLLPENNVLSPLPSRAMDDLMLSPDDIEQWFTEDPGP".slice(0, 64) },
  { name: "Mouse", sequence: "MEEPQSDPSIEPPLSQETFSDLWKLLPPNNVLSTLPSRAMDDLMLSPDDIEQWFTEDPGP".slice(0, 64) },
  { name: "Rat", sequence: "MEEPQSDPSIEPPLSQETFSDLWKLLPPNNVLSTLPSRAMDDLMLSPDDIEQWFTEDPGP".slice(0, 64) },
  { name: "Cattle", sequence: "MEEPQSDPSVEPPLSQETFSDLWKLLPENNLLSPLPSRAMDDLMLSPDDIEQWFTEDPGP".slice(0, 64) },
];

const baseBasicStats = {
  length: 393,
  molecularWeight: 43652,
  pi: 6.37,
  aminoAcids,
};

const pairwise = {
  score: 824,
  identity: "92.8%",
  global: "MEEPQSDPSVEPPLSQETFSDLWKLLPENNVLSPLPSQAMDDLMLSPDDIEQWFTEDPGP",
  local: "VEPPLSQETFSDLWKLLPENNVLSPLPSQAMDDLMLSPDDIEQWFTEDPGP",
  globalComp: "MEEPQSDPSVEPPLSQETFSDLWKLLPENNVLSPLPSRAMDDLMLSPDDIEQWFTEDPGP",
  consensus: "||||||||||||||||||||||||||||||||||||:||||||||||||||||||||||||||",
};

const commonMsa = {
  rows: msaRows,
  conservation,
  consensus: "*****************************:***:****.**********************",
};

const blastHits = [
  { accession: "P04637", organism: "Homo sapiens", description: "Cellular tumor antigen p53", cover: 100, identity: 100, evalue: "0.0", bitScore: 764 },
  { accession: "P02340", organism: "Mus musculus", description: "Tumor suppressor p53", cover: 96.7, identity: 87.5, evalue: "2e-176", bitScore: 624 },
  { accession: "P10361", organism: "Rattus norvegicus", description: "Cellular tumor antigen p53", cover: 96.2, identity: 86.9, evalue: "5e-171", bitScore: 610 },
  { accession: "Q9TTA1", organism: "Pan troglodytes", description: "Tumor protein p53", cover: 99.7, identity: 99.2, evalue: "0.0", bitScore: 758 },
  { accession: "P67938", organism: "Bos taurus", description: "Tumor suppressor p53", cover: 94.9, identity: 82.1, evalue: "8e-160", bitScore: 578 },
];

export default {
  oneSeq: {
    mode: "SEQUENCE", queryId: "P04637", sequenceCount: 1,
    defaultTab: "basic", basicStats: baseBasicStats,
  },
  twoSeq: {
    mode: "SEQUENCE", queryId: "P04637 + P02340", sequenceCount: 2,
    defaultTab: "basic", basicStats: baseBasicStats, pairwise,
  },
  msa: {
    mode: "SEQUENCE", queryId: "TP53 • 5 species", sequenceCount: 5,
    defaultTab: "msa", basicStats: baseBasicStats, msa: commonMsa,
  },
  blast: {
    mode: "BLAST_XML", queryId: "TP53_BLAST", sequenceCount: 5,
    defaultTab: "blast", blastHits,
  },
};
