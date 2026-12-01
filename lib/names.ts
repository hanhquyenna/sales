// Person-name handling shared by every place that splits a full name into
// first/last for a vendor call (AUD-221).
//
// Clay evidence (workflow trace, 1 Dec 2026, `30-work-email-results.jpg`):
// enrichment returns honours-bearing full names ("Paul Wilson CEng FICE
// CMgr FCMI", "Gareth Harris MICE") and a naive last-token split writes
// the last post-nominal ("FCMI", "MICE") into Last Name. Strip trailing
// post-nominals BEFORE splitting; the full-name field itself keeps the
// honours untouched — only the derived first/last are cleaned.

const RAW_POST_NOMINALS = [
  // Engineering / professional (UK)
  "CEng", "IEng", "EngTech", "FICE", "MICE", "AMICE", "FIMechE", "MIMechE",
  "FIET", "MIET", "FCIHT", "MCIHT", "MRTPI", "FRICS", "MRICS", "AssocRICS",
  "FCIArb", "MCIArb", "CMgr", "FCMI", "MCMI", "FRSA", "MRSA", "MBCS", "CITP",
  "CChem", "CSci", "FRSC", "MRSC", "EurIng",
  // Accountancy / finance
  "FCA", "ACA", "ACCA", "FCCA", "CIMA", "CPA", "CFA", "CA",
  // Academic degrees
  "PhD", "EdD", "MBA", "MSc", "MA", "MS", "BSc", "BA", "BEng", "MEng",
  "LLB", "LLM", "MD", "DPhil",
  // Medical
  "FRCP", "MRCP", "FRCGP", "MRCGP", "FRCS", "MRCS",
  // Project / security
  "PMP", "PRINCE2", "CISSP", "CISM", "CISA", "CRISC",
  // Other qualifications / honours
  "PgDip", "PgCert", "Dip", "Cert", "OBE", "MBE", "CBE", "KBE", "DBE",
  "JP", "MP", "QC", "KC", "FRS",
];

const POST_NOMINALS = new Set(
  RAW_POST_NOMINALS.map((s) => s.replace(/\./g, "").toUpperCase()),
);

function isPostNominal(token: string): boolean {
  const clean = token.replace(/[.,]/g, "").toUpperCase();
  return clean.length > 0 && POST_NOMINALS.has(clean);
}

/** "Paul Wilson CEng FICE CMgr FCMI" -> "Paul Wilson" (honours stripped). */
export function stripPostNominals(fullName: string): string {
  let tokens = (fullName || "").split(/\s+/).filter(Boolean);
  // A trailing parenthetical that is only post-nominals: "Paul Wilson (CEng)".
  while (tokens.length > 0) {
    const last = tokens[tokens.length - 1];
    const paren = last.match(/^\(([^)]*)\)$/);
    if (paren && paren[1].split(/[\s,]+/).filter(Boolean).every(isPostNominal)) {
      tokens = tokens.slice(0, -1);
      continue;
    }
    if (isPostNominal(last)) {
      tokens = tokens.slice(0, -1);
      continue;
    }
    break;
  }
  // A trailing comma left behind by a stripped ", CEng" suffix.
  while (tokens.length > 0 && tokens[tokens.length - 1].endsWith(",")) {
    tokens[tokens.length - 1] = tokens[tokens.length - 1].replace(/,+$/, "");
    if (tokens[tokens.length - 1] === "") tokens = tokens.slice(0, -1);
    else break;
  }
  return tokens.join(" ");
}

export interface SplitName {
  /** Original full name, honours intact — the display/source field. */
  fullName: string;
  firstName: string;
  lastName: string;
}

/** Split a full name for a vendor call, with post-nominals stripped first. */
export function splitPersonName(fullName: string): SplitName {
  const cleaned = stripPostNominals(fullName || "");
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  return {
    fullName: (fullName || "").trim(),
    firstName: tokens[0] ?? "",
    lastName: tokens.length > 1 ? tokens[tokens.length - 1] : "",
  };
}
