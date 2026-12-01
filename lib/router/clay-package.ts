import type { RouterActionKey, RowInput } from "./types";

// Clay guided-run job package (AUD-253 seam, §L). When a routed job
// ends waiting_external because only the Clay session route could
// serve it, the worker assembles THIS package and posts it to the
// platform. The package is the exact, complete input for a guided GUI
// run in our one Clay workspace on Mac 2 — and it is also the seam a
// future unattended Clay driver consumes unchanged.
//
// AUD-253 (no-duplication) is enforced HERE, in code, not by
// convention:
//  - the customer's table stays the only home of their data; this
//    package carries a per-job extract, nothing more;
//  - FORWARD_FIELDS whitelists exactly the fields each action needs —
//    the customer's other columns never leave the platform;
//  - the Clay-side table is EPHEMERAL and named after the JOB (never
//    the customer), and the run steps end with harvesting the results
//    back and deleting that table.

export const CLAY_FORWARD_FIELDS: Record<RouterActionKey, Array<keyof RowInput>> = {
  find_email: ["fullName", "firstName", "lastName", "company", "domain", "linkedinUrl"],
  verify_email: ["email"],
  enrich_person: ["fullName", "firstName", "lastName", "email", "company", "domain", "linkedinUrl"],
  enrich_company: ["company", "domain", "companyNumber"],
  find_company: ["query", "company", "domain"],
  find_people: ["query", "company", "domain"],
  find_mobile: ["fullName", "firstName", "lastName", "company", "domain", "linkedinUrl"],
  // AUD-271: ai_write never goes to Clay — it runs platform-side.
  // The empty whitelist keeps a package for it field-free by construction.
  ai_write: [],
};

export interface ClayJobPackage {
  version: 1;
  kind: "clay-guided-run";
  jobId: string;
  actionKey: RouterActionKey;
  isSample: boolean;
  // The Clay session account this package is for (null when no session
  // account is registered — the package is still assembled so the work
  // is visible, but it cannot run until one is).
  sessionAccountKey: string | null;
  clayWorkspaceId: string | null;
  // Session liveness at assembly time ("" = never checked).
  sessionState: string;
  readyForRun: boolean;
  blockedReason: "" | "no_session_account" | "session_never_checked" | "session_expired" | "session_unreachable";
  ephemeralTable: {
    name: string; // beeblast-job-<short job id> — job-named, never customer-named
    deleteAfterHarvest: true;
  };
  columns: string[]; // the forwarded fields, in order (rowKey first)
  rows: Array<Record<string, string>>;
  steps: string[];
  assembledAt: string; // ISO
}

export function buildClayJobPackage(args: {
  jobId: string;
  actionKey: RouterActionKey;
  isSample: boolean;
  rows: Array<{ rowKey: string; input: RowInput }>;
  session: { accountKey: string; workspaceId: string | null; state: string } | null;
  now?: Date;
}): ClayJobPackage {
  const fields = CLAY_FORWARD_FIELDS[args.actionKey];
  const rows = args.rows.map((r) => {
    const out: Record<string, string> = { rowKey: r.rowKey };
    for (const f of fields) {
      const v = r.input[f];
      if (typeof v === "string" && v.trim() !== "") out[f] = v;
    }
    return out;
  });
  const tableName = `beeblast-job-${args.jobId.replace(/[^a-zA-Z0-9]/g, "").slice(-10).toLowerCase()}`;
  const session = args.session;
  const blockedReason: ClayJobPackage["blockedReason"] =
    !session ? "no_session_account"
    : session.state === "alive" ? ""
    : session.state === "expired" ? "session_expired"
    : session.state === "unreachable" ? "session_unreachable"
    : "session_never_checked";
  const ws = session?.workspaceId ?? "<no Clay workspace registered>";
  return {
    version: 1,
    kind: "clay-guided-run",
    jobId: args.jobId,
    actionKey: args.actionKey,
    isSample: args.isSample,
    sessionAccountKey: session?.accountKey ?? null,
    clayWorkspaceId: session?.workspaceId ?? null,
    sessionState: session?.state ?? "",
    readyForRun: blockedReason === "",
    blockedReason,
    ephemeralTable: { name: tableName, deleteAfterHarvest: true },
    columns: ["rowKey", ...fields],
    rows,
    steps: [
      `On Mac 2, open Clay workspace ${ws} (the BeeBlast session account) and confirm you are signed in.`,
      `Create a NEW table named "${tableName}" and import this package's rows into it (the columns are listed in the package). This table is ephemeral — it exists only for this job.`,
      `Add the Clay action for "${args.actionKey}" as a column and run it on all ${rows.length} row(s).`,
      "Export the finished table (CSV). The results belong to the BeeBlast job " + args.jobId + " — they are entered back against that job on the platform (manual-assist until the unattended session driver lands).",
      `DELETE the table "${tableName}" from Clay. Customer data must not remain in Clay after the run (AUD-253).`,
    ],
    assembledAt: (args.now ?? new Date()).toISOString(),
  };
}
