// End-to-end verification of the HubSpot integration against the local
// fake HubSpot server (scripts/fake-hubspot.mjs). Drives the REAL app
// over HTTP: signup -> save key -> test connection -> list picker ->
// import (dedupe) -> find/verify runs -> sync back, asserting the exact
// PATCH payloads the fake server received.
//
// Prerequisites (see the runbook in the branch report):
//   - fake server running:  FAKE_HUBSPOT_PORT=19341 node scripts/fake-hubspot.mjs
//   - app running with HUBSPOT_API_BASE_URL=http://127.0.0.1:19341 and a
//     scratch DATABASE_URL.
// Env: APP_URL (default http://127.0.0.1:3100), FAKE_URL (default
// http://127.0.0.1:19341). Exits non-zero on the first failed assertion.

const APP = (process.env.APP_URL || "http://127.0.0.1:3100").replace(/\/$/, "");
const FAKE = (process.env.FAKE_URL || "http://127.0.0.1:19341").replace(/\/$/, "");
const today = new Date().toISOString().slice(0, 10);

let cookie = "";
let step = 0;
function pass(name) { step++; console.log(`PASS ${step}. ${name}`); }
function fail(name, extra) { console.error(`FAIL ${name}${extra ? ` - ${extra}` : ""}`); process.exit(1); }
function check(cond, name, extra) { if (cond) pass(name); else fail(name, extra); }

async function api(path, init = {}) {
  const res = await fetch(`${APP}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}), ...(init.headers ?? {}) },
  });
  const setCookies = res.headers.getSetCookie?.() ?? [];
  if (setCookies.length) cookie = setCookies.map((c) => c.split(";")[0]).join("; ");
  const json = await res.json().catch(() => ({}));
  return { res, json };
}

async function fake(path, init = {}) {
  const res = await fetch(`${FAKE}${path}`, init);
  return res.json().catch(() => ({}));
}

// 0. Reset the fake account.
await fake("/__reset", { method: "POST" });

// 1. Sign up a fresh workspace.
const stamp = Date.now();
const signup = await api("/api/auth/signup", {
  method: "POST",
  body: JSON.stringify({ email: `hs-e2e-${stamp}@example.com`, password: "testpass123", name: "HS Tester" }),
});
check(signup.res.ok, "signup creates a workspace", JSON.stringify(signup.json));

// 2. Save the good HubSpot key through the real Connections API.
const good = await api("/api/settings/connections", {
  method: "POST",
  body: JSON.stringify({ provider: "hubspot", name: "HubSpot account", secret: "test-hubspot-key" }),
});
check(good.res.status === 201 && good.json.connection?.id, "HubSpot key saved via Connections API");
check(!JSON.stringify(good.json).includes("test-hubspot-key"), "saved-key response never leaks the secret");

// 3. Test connection: the real account info comes back.
const goodTest = await api(`/api/settings/connections/${good.json.connection.id}/test`, { method: "POST" });
check(goodTest.json.ok === true && goodTest.json.portalId === 9876543,
  "test connection succeeds with portal id", JSON.stringify(goodTest.json));

// 4. A wrong key fails the test with HubSpot's own error message.
const bad = await api("/api/settings/connections", {
  method: "POST",
  body: JSON.stringify({ provider: "hubspot", name: "Bad key", secret: "wrong-key" }),
});
const badTest = await api(`/api/settings/connections/${bad.json.connection.id}/test`, { method: "POST" });
check(badTest.json.ok === false && /Authentication credentials/.test(badTest.json.error ?? ""),
  "test connection with a wrong key surfaces the API error", JSON.stringify(badTest.json));

// 5. The list picker shows contact lists only (the company list is out).
const lists = await api("/api/integrations/hubspot/lists");
check(Array.isArray(lists.json.lists) && lists.json.lists.length === 1 && lists.json.lists[0].listId === "101",
  "list picker returns only the contact list", JSON.stringify(lists.json));

// 6. Import the list: 4 contacts, 1 duplicate email -> 3 rows, 1 skipped.
const imported = await api("/api/tables/import", {
  method: "POST",
  body: JSON.stringify({ hubspotListId: "101" }),
});
check(imported.json.rows === 3 && imported.json.skippedDuplicates === 1 && imported.json.tableId,
  "import creates the table, duplicate skipped by the dedupe rule", JSON.stringify(imported.json));
const tableId = imported.json.tableId;

// 7. Row contents, read straight from the app database.
const { PrismaClient } = await import("@prisma/client");
const prisma = new PrismaClient();
const dbRows = await prisma.tableRow.findMany({ where: { tableId }, orderBy: { position: "asc" } });
const parsed = dbRows.map((r) => JSON.parse(r.data));
const jane = parsed.find((r) => r.email === "jane@acme.co.uk");
check(dbRows.length === 3, "table holds exactly 3 rows");
check(jane && jane.person === "Jane Smith" && jane.company === "Acme Ltd" &&
  jane.title === "HR Director" && jane.domain === "acme.co.uk" && jane._hubspotId === "1",
  "imported row carries name/email/company/title/domain + hidden HubSpot id", JSON.stringify(jane));
const tableRow = await prisma.dataTable.findUnique({ where: { id: tableId } });
const tf = JSON.parse(tableRow.filters);
check(tf.importedFrom === "hubspot" && tf.hubspotListName === "UK hiring managers",
  "table records its HubSpot origin", tableRow.filters);
await prisma.$disconnect();

// 8. Add find + verify columns and run them on every row.
async function addColumn(actionKey) {
  const r = await api(`/api/tables/${tableId}/columns`, { method: "POST", body: JSON.stringify({ actionKey }) });
  if (!r.json.column?.id) fail(`add ${actionKey} column`, JSON.stringify(r.json));
  return r.json.column.id;
}
const findCol = await addColumn("find_email");
const verifyCol = await addColumn("verify_email");
pass("find_email + verify_email columns added");

const rowIds = dbRows.map((r) => r.id);
for (const rowId of rowIds) {
  const f = await api(`/api/tables/${tableId}/run`, { method: "POST", body: JSON.stringify({ columnId: findCol, rowId }) });
  if (!f.res.ok) fail("find run", JSON.stringify(f.json));
  const v = await api(`/api/tables/${tableId}/run`, { method: "POST", body: JSON.stringify({ columnId: verifyCol, rowId }) });
  if (!v.res.ok) fail("verify run", JSON.stringify(v.json));
}
pass("find + verify runs complete on all 3 rows");

// 9. Sync back to HubSpot.
const sync = await api(`/api/tables/${tableId}/hubspot-sync`, { method: "POST" });
check(sync.res.ok && sync.json.updated === 3 && sync.json.unmatched === 0 && sync.json.noResult === 0,
  "sync reports 3 updated / 0 unmatched / 0 without results", JSON.stringify(sync.json));

// 10. The fake server received exactly the right writes.
const state = await fake("/__state");
const propNames = state.createdProperties.map((p) => p.name).sort();
check(JSON.stringify(propNames) === JSON.stringify(["quarry_email_status", "quarry_last_run"]),
  "both quarry_* properties were created exactly once", JSON.stringify(propNames));
const statusProp = state.createdProperties.find((p) => p.name === "quarry_email_status");
check(statusProp?.type === "enumeration" &&
  JSON.stringify(statusProp.options.map((o) => o.value)) === JSON.stringify(["verified", "invalid", "not_found", "found"]),
  "quarry_email_status is an enumeration with the documented values");
const runProp = state.createdProperties.find((p) => p.name === "quarry_last_run");
check(runProp?.type === "date" && runProp?.fieldType === "date", "quarry_last_run is a date property");

check(state.patches.length === 3, "exactly 3 contacts were PATCHed", JSON.stringify(state.patches));
const byId = Object.fromEntries(state.patches.map((p) => [p.id, p.properties]));
const expectedEmails = { 1: "jane.smith@acme.co.uk", 2: "john.doe@beta.co.uk", 4: "priya.patel@gamma.co.uk" };
for (const [id, email] of Object.entries(expectedEmails)) {
  const p = byId[id];
  check(p && p.email === email && p.quarry_email_status === "verified" && p.quarry_last_run === today,
    `contact ${id} PATCH carries found email + verified + ${today}`, JSON.stringify(p));
}

// 11. A second sync does not recreate the properties.
const sync2 = await api(`/api/tables/${tableId}/hubspot-sync`, { method: "POST" });
const state2 = await fake("/__state");
check(sync2.res.ok && state2.createdProperties.length === 2,
  "second sync reuses the existing properties (no duplicates)");

// 12. Sync refuses a table that did not come from HubSpot.
const csvImport = await api("/api/tables/import", {
  method: "POST",
  body: JSON.stringify({ name: "Plain CSV", csv: "Company,Domain,Name\nAcme Ltd,acme.co.uk,Jane Smith" }),
});
const badSync = await api(`/api/tables/${csvImport.json.tableId}/hubspot-sync`, { method: "POST" });
check(badSync.res.status === 400, "sync on a non-HubSpot table is refused", JSON.stringify(badSync.json));

console.log(`\nALL ${step} CHECKS PASSED`);
