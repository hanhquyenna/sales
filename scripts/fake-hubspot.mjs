// Local HubSpot stand-in for developing and verifying the HubSpot
// integration without a real account. Implements exactly the endpoints
// lib/hubspot.ts calls, with HubSpot-shaped responses and errors.
//
//   node scripts/fake-hubspot.mjs            # port 19341 (FAKE_HUBSPOT_PORT)
//   GET  /__state   -> { patches, createdContacts, createdProperties, contacts }
//   POST /__reset   -> clear recorded patches / created contacts + properties
//
// Contact creation (POST /crm/v3/objects/contacts) is supported for the
// AUD-276 universal push: new contacts get ids from 1001 up and are
// recorded in createdContacts; later searches and PATCHes see them.
//
// The only accepted credential is the Bearer token "test-hubspot-key".
// Fake data: list 101 "UK hiring managers" holds 4 contacts - ids 1..4,
// where id 3 duplicates id 1's email (import dedupe must skip it).
// List 102 is a COMPANY list and must never appear in the contact picker.
import http from "node:http";

const PORT = Number(process.env.FAKE_HUBSPOT_PORT || 19341);
const GOOD_KEY = "test-hubspot-key";

const companies = {
  501: { domain: "acme.co.uk", name: "Acme Ltd" },
  502: { domain: "beta.co.uk", name: "Beta Engineering" },
  503: { domain: "gamma.co.uk", name: "Gamma Construction" },
};

const INITIAL_CONTACTS = {
  1: { firstname: "Jane", lastname: "Smith", email: "jane@acme.co.uk", company: "Acme Ltd", jobtitle: "HR Director", companyId: "501" },
  2: { firstname: "John", lastname: "Doe", email: "john@beta.co.uk", company: "Beta Engineering", jobtitle: "Talent Manager", companyId: "502" },
  3: { firstname: "Jane", lastname: "Smith", email: "jane@acme.co.uk", company: "Acme Ltd", jobtitle: "HR Director", companyId: "501" },
  4: { firstname: "Priya", lastname: "Patel", email: "priya@gamma.co.uk", company: "Gamma Construction", jobtitle: "Head of People", companyId: "503" },
};
// PATCHes mutate contacts (that is the point of the fake), so keep a
// pristine copy for /__reset to restore.
let contacts = structuredClone(INITIAL_CONTACTS);

// Faithful to the real Lists API shapes: search hits carry the size in
// additionalProperties.hs_list_size (a string); there is no bare "size".
const lists = [
  { listId: "101", name: "UK hiring managers", objectTypeId: "0-1", processingType: "MANUAL", additionalProperties: { hs_list_size: "4" } },
  { listId: "102", name: "Target companies", objectTypeId: "0-2", processingType: "DYNAMIC", additionalProperties: { hs_list_size: "9" } },
];
const memberships = { 101: ["1", "2", "3", "4"], 102: [] };

let patches = [];
let createdContacts = [];
let createdProperties = [];
let existingProperties = new Set();
let nextContactId = 1001;

function send(res, status, body) {
  const text = body === undefined ? "" : JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(text);
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => { try { resolve(data ? JSON.parse(data) : {}); } catch { resolve({}); } });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const path = url.pathname;

  if (path === "/__state") return send(res, 200, { patches, createdContacts, createdProperties, contacts });
  if (path === "/__reset") {
    patches = []; createdContacts = []; createdProperties = []; existingProperties = new Set();
    contacts = structuredClone(INITIAL_CONTACTS);
    nextContactId = 1001;
    return send(res, 200, { ok: true });
  }

  if (req.headers.authorization !== `Bearer ${GOOD_KEY}`) {
    return send(res, 401, {
      status: "error",
      message: "Authentication credentials not found. This API supports both API Key and OAuth 2.0 authentication.",
      category: "INVALID_AUTHENTICATION",
    });
  }

  if (req.method === "GET" && path === "/account-info/v3/details") {
    return send(res, 200, {
      portalId: 9876543,
      accountType: "STANDARD",
      timeZone: "Europe/Amsterdam",
      companyCurrency: "EUR",
      dataHostingLocation: "eu1",
    });
  }

  if (req.method === "GET" && path === "/crm/v3/lists") {
    return send(res, 200, { lists });
  }
  if (req.method === "POST" && path === "/crm/v3/lists/search") {
    const body = await readBody(req);
    const q = String(body.query ?? "").toLowerCase();
    const filtered = lists.filter((l) =>
      (!body.objectTypeId || l.objectTypeId === body.objectTypeId) &&
      (!q || l.name.toLowerCase().includes(q)));
    const offset = Number(body.offset ?? 0);
    const count = Number(body.count ?? 20);
    const pageRows = filtered.slice(offset, offset + count);
    const nextOffset = offset + pageRows.length;
    return send(res, 200, {
      lists: pageRows,
      hasMore: nextOffset < filtered.length,
      offset: nextOffset,
      total: filtered.length,
    });
  }
  const listMatch = path.match(/^\/crm\/v3\/lists\/(\d+)$/);
  if (req.method === "GET" && listMatch) {
    const list = lists.find((l) => l.listId === listMatch[1]);
    if (!list) return send(res, 404, { status: "error", message: "List not found" });
    return send(res, 200, { list }); // real API wraps the list
  }
  const memberMatch = path.match(/^\/crm\/v3\/lists\/(\d+)\/memberships$/);
  if (req.method === "GET" && memberMatch) {
    const ids = memberships[memberMatch[1]] ?? [];
    return send(res, 200, { results: ids.map((recordId) => ({ recordId })) });
  }

  if (req.method === "POST" && path === "/crm/v3/objects/contacts/batch/read") {
    const body = await readBody(req);
    const results = (body.inputs ?? []).map(({ id }) => {
      const c = contacts[id];
      if (!c) return null;
      const properties = {};
      for (const p of body.properties ?? []) properties[p] = c[p] ?? null;
      return {
        id: String(id),
        properties,
        associations: c.companyId
          ? { companies: { results: [{ id: c.companyId, type: "contact_to_company" }] } }
          : undefined,
      };
    }).filter(Boolean);
    return send(res, 200, { status: "COMPLETE", results });
  }

  if (req.method === "POST" && path === "/crm/v3/objects/companies/batch/read") {
    const body = await readBody(req);
    const results = (body.inputs ?? []).map(({ id }) => {
      const c = companies[id];
      if (!c) return null;
      const properties = {};
      for (const p of body.properties ?? []) properties[p] = c[p] ?? null;
      return { id: String(id), properties };
    }).filter(Boolean);
    return send(res, 200, { status: "COMPLETE", results });
  }

  if (req.method === "POST" && path === "/crm/v3/objects/contacts/search") {
    const body = await readBody(req);
    const value = body.filterGroups?.[0]?.filters?.[0]?.value;
    const hit = Object.entries(contacts).find(([, c]) => c.email === value);
    if (!hit) return send(res, 200, { total: 0, results: [] });
    return send(res, 200, {
      total: 1,
      results: [{ id: hit[0], properties: { email: hit[1].email } }],
    });
  }

  const propMatch = path.match(/^\/crm\/v3\/properties\/contacts\/(.+)$/);
  if (req.method === "GET" && propMatch) {
    const name = decodeURIComponent(propMatch[1]);
    if (existingProperties.has(name)) return send(res, 200, { name });
    return send(res, 404, { status: "error", message: `Property "${name}" does not exist`, category: "OBJECT_NOT_FOUND" });
  }
  if (req.method === "POST" && path === "/crm/v3/properties/contacts") {
    const body = await readBody(req);
    createdProperties.push(body);
    existingProperties.add(body.name);
    return send(res, 201, body);
  }

  if (req.method === "POST" && path === "/crm/v3/objects/contacts") {
    const body = await readBody(req);
    const id = String(nextContactId++);
    contacts[id] = { ...(body.properties ?? {}) };
    createdContacts.push({ id, properties: body.properties ?? {} });
    return send(res, 201, { id, properties: body.properties ?? {} });
  }

  const patchMatch = path.match(/^\/crm\/v3\/objects\/contacts\/(\d+)$/);
  if (req.method === "PATCH" && patchMatch) {
    const body = await readBody(req);
    patches.push({ id: patchMatch[1], properties: body.properties ?? {} });
    Object.assign(contacts[patchMatch[1]], body.properties ?? {});
    return send(res, 200, { id: patchMatch[1], properties: body.properties ?? {} });
  }

  return send(res, 404, { status: "error", message: `No fake route for ${req.method} ${path}` });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`fake-hubspot listening on http://127.0.0.1:${PORT}`);
});
