// Unit evidence for the standardized-input registry (hub-input Slice 1).
//
// Runs against the compiled worker build (npm run harness:router's tsc
// step, or: npx tsc -p tsconfig.worker.json). Asserts, with printed
// fixtures and outputs:
//   R1  the registry holds every field the brief's tables specify —
//       codes T1–T11, O1–O6, B1–B10, S1–S3, keys unique. NOTE: the
//       brief's prose total says "28 entries" but its own enumeration
//       sums to 30 (11+6+10+3); the field TABLES are authoritative —
//       every one of the 30 is individually specified with evidence.
//   R2  dealSize (O3) and proofPoints (O5) are marked never-AI-filled
//   R3  every key in every vendor's required-input set exists in the
//       registry; the 9 documented vendors carry a set + source + date;
//       TelTalk / ProspectOut carry NO set (inputs unknown)
//   R4  missingForVendor returns exactly the delta fields for a saved-
//       values fixture, for two vendors with different required sets
//       (Vivin: 8 fields; ScaliQ: 19 fields), and reports a vendor with
//       no documented set as unroutable — never as an empty set
//   R5  getStandardInputs reads both blobs into the one shape:
//       ICP values + draft provenance, booking values, the meetingLength
//       default, and unconfirmed machine values stay unconfirmed
//
// Run: DATABASE_URL=file:./scratch-check.db node scripts/standard-inputs-check.mjs
// (DATABASE_URL only needs to exist so the Prisma client can construct;
// these checks make no database queries.)

import { STANDARD_FIELDS, STANDARD_FIELDS_BY_KEY, getStandardInputs, missingForVendor } from "../.worker-build/lib/standard-inputs.js";
import { TRACKED_VENDORS } from "../.worker-build/lib/vendor-tracking.js";

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// R1 — registry shape
const codes = STANDARD_FIELDS.map((f) => f.code).sort();
const expectedCodes = [
  ...Array.from({ length: 11 }, (_, i) => `T${i + 1}`),
  ...Array.from({ length: 6 }, (_, i) => `O${i + 1}`),
  ...Array.from({ length: 10 }, (_, i) => `B${i + 1}`),
  "S1", "S2", "S3",
].sort();
check("R1 registry holds all 30 fields the brief's tables specify (its '28' total is an arithmetic slip: 11+6+10+3=30)", STANDARD_FIELDS.length === 30, `count=${STANDARD_FIELDS.length}`);
check("R1 codes are exactly T1–T11, O1–O6, B1–B10, S1–S3", eq(codes, expectedCodes));
check("R1 keys unique", new Set(STANDARD_FIELDS.map((f) => f.key)).size === STANDARD_FIELDS.length);

// R2 — never-AI-filled
check("R2 dealSize marked never-AI-filled", STANDARD_FIELDS_BY_KEY.dealSize.aiPrefill === "never");
check("R2 proofPoints marked never-AI-filled", STANDARD_FIELDS_BY_KEY.proofPoints.aiPrefill === "never");

// R3 — vendor sets are data with citations, keys valid
const byVendor = new Map(TRACKED_VENDORS.map((v) => [v.vendor, v]));
for (const v of TRACKED_VENDORS) {
  for (const key of v.requiredInputs ?? []) {
    if (!STANDARD_FIELDS_BY_KEY[key]) check(`R3 ${v.vendor} set key '${key}' exists in registry`, false);
  }
}
const documented = ["Vivin", "ScaliQ", "Trynetix", "ConnectLead", "Arbyn Partners", "Archangel Group Marketing", "Outboundwell", "Revenue Inbox", "Business Lead Agency"];
for (const name of documented) {
  const v = byVendor.get(name);
  check(`R3 ${name} carries a set + source + date`, !!v?.requiredInputs && !!v?.requiredInputsSource && !!v?.requiredInputsDate,
    v?.requiredInputs ? `${v.requiredInputs.length} fields · ${v.requiredInputsSource} · ${v.requiredInputsDate}` : "SET MISSING");
}
check("R3 ScaliQ set is the brief's 19 fields", byVendor.get("ScaliQ")?.requiredInputs?.length === 19);
check("R3 Vivin set is the brief's 8 fields", byVendor.get("Vivin")?.requiredInputs?.length === 8);
check("R3 Revenue Inbox set marked partial", byVendor.get("Revenue Inbox")?.requiredInputsPartial === true);
for (const name of ["TelTalk", "ProspectOut"]) {
  check(`R3 ${name} has NO set (inputs unknown — not routable)`, byVendor.get(name)?.requiredInputs === undefined);
}

// R4 — missingForVendor against a saved-values fixture
const fixtureWorkspace = {
  aiWebsite: "https://example.co.uk",
  aiIcpFields: JSON.stringify({
    industries: ["Engineering"],
    locations: ["United Kingdom"],
    companySize: "11-50",
    jobTitles: ["Operations Manager"],
    seniorityLevels: [],
    suppression: [],
    disqualifiers: "",
    buyingSignals: [],
    businessModel: "",
    revenueRange: "",
    technologies: [],
    fieldSources: { industries: ["hubspot"], locations: ["hubspot"], companySize: ["company"], jobTitles: ["hubspot"] },
    fieldMeta: {
      industries: { source: "hubspot", updatedAt: "2026-11-20T10:00:00.000Z", confirmedAt: null },
    },
    updatedAt: "2026-11-20T10:00:00.000Z",
  }),
  aiBookingSetup: JSON.stringify({
    fields: {
      calendarLink: { value: "https://calendly.com/example/intro", source: "booking", updatedAt: "2026-11-25T09:00:00.000Z", confirmedAt: "2026-11-25T09:00:00.000Z" },
    },
    approvals: [],
    dataDefaults: {},
  }),
};
const inputs = getStandardInputs(fixtureWorkspace);
console.log("\nFixture saved values: industries=[Engineering], locations=[United Kingdom], companySize='11-50',");
console.log("jobTitles=[Operations Manager], calendarLink set; everything else empty.\n");

const vivin = missingForVendor(inputs, "Vivin");
console.log(`missingForVendor(fixture, "Vivin")  -> ${JSON.stringify(vivin)}`);
check("R4 Vivin delta is exactly [suppression, buyingSignals, timingWindow]",
  eq(vivin, { unroutable: false, missing: ["suppression", "buyingSignals", "timingWindow"] }));

const scaliq = missingForVendor(inputs, "ScaliQ");
console.log(`missingForVendor(fixture, "ScaliQ") -> ${JSON.stringify(scaliq)}`);
check("R4 ScaliQ delta is exactly its 14 unfilled fields",
  eq(scaliq, { unroutable: false, missing: ["seniorityLevels", "suppression", "buyingSignals", "businessModel", "revenueRange", "technologies", "whatYouSell", "problemSolved", "dealSize", "positioning", "proofPoints", "toneRules", "hostNameTitle", "hostLinkedin"] }));

const teltalk = missingForVendor(inputs, "TelTalk");
console.log(`missingForVendor(fixture, "TelTalk") -> ${JSON.stringify(teltalk)}`);
check("R4 TelTalk (no documented set) is unroutable, not an empty set", eq(teltalk, { unroutable: true, missing: [] }));

const unknown = missingForVendor(inputs, "No Such Vendor");
check("R4 an unknown vendor key is unroutable", eq(unknown, { unroutable: true, missing: [] }));

// R5 — the accessor's read shape
check("R5 all 30 fields present in the read shape", Object.keys(inputs.fields).length === 30);
check("R5 ICP value read from the ICP blob", eq(inputs.fields.industries.value, ["Engineering"]));
check("R5 draft provenance kept, unconfirmed stays unconfirmed",
  inputs.fields.industries.source === "hubspot" && inputs.fields.industries.confirmedAt === null,
  `source=${inputs.fields.industries.source} confirmedAt=${inputs.fields.industries.confirmedAt}`);
check("R5 booking value read with its confirmation",
  inputs.fields.calendarLink.value === "https://calendly.com/example/intro" && inputs.fields.calendarLink.confirmedAt === "2026-11-25T09:00:00.000Z");
check("R5 meetingLength default surfaces as a default, unconfirmed",
  inputs.fields.meetingLength.value === 30 && inputs.fields.meetingLength.source === "default" && inputs.fields.meetingLength.confirmedAt === null);
check("R5 website read from the aiWebsite column", inputs.fields.website.value === "https://example.co.uk");
check("R5 empty workspace reads honestly empty",
  eq(missingForVendor(getStandardInputs({}), "ConnectLead"), { unroutable: false, missing: ["industries", "companySize", "jobTitles", "seniorityLevels", "dealSize", "calendarLink", "salesTeamReady"] }));

console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
