import assert from "node:assert/strict";
// @ts-expect-error registerHooks is available in Node 24 but absent from the repo's Node 20 types.
import { registerHooks } from "node:module";
import type { ResolveHook } from "node:module";

// Resolve extensionless TypeScript imports used by the app.
const resolve: ResolveHook = (specifier, context, nextResolve) => {
  // The pure merge does not need Prisma or a database connection.
  if (specifier === "./prisma") {
    return { url: "data:text/javascript,export const prisma = undefined", shortCircuit: true };
  }
  if (specifier.startsWith(".") && !/\.[^/]+$/.test(specifier)) {
    return nextResolve(`${specifier}.ts`, context);
  }
  return nextResolve(specifier, context);
};
const hooks = registerHooks({ resolve });
const { applyEdit, companyKey, fieldValue, isEdited, normaliseSize } = await import("../lib/record-fields");
const { mergeStoreData } = await import("../lib/store");
hooks.deregister();

const original = { title: "Engineer", email: { value: "engineer@example.com" } };
assert.equal(fieldValue(original, "title"), "Engineer");
assert.equal(fieldValue(original, "email"), "engineer@example.com");
assert.equal(fieldValue(original, "mobile"), "");

const at = "2026-12-05T12:00:00.000Z";
const edited = applyEdit(original, "title", "Lead Engineer", "Casey", at);
assert.equal(fieldValue(edited, "title"), "Lead Engineer");
assert.equal(fieldValue(original, "title"), "Engineer");
assert.deepEqual(edited._edits, { title: { by: "Casey", at } });
assert.equal(isEdited(edited, "title"), true);
assert.equal(isEdited(edited, "email"), false);
assert.deepEqual(applyEdit(edited, "email", "", "Casey", at)._edits, {
  title: { by: "Casey", at },
  email: { by: "Casey", at },
});

assert.equal(normaliseSize("140"), "51-200 employees");
assert.equal(normaliseSize("51-200"), "51-200 employees");
assert.equal(normaliseSize("51-200 employees"), "51-200 employees");
assert.equal(normaliseSize("5001+"), "5001+ employees");
assert.equal(normaliseSize(""), "");
assert.equal(companyKey({ domain: "https://www.Kestrelfab.co.uk/" }), "kestrelfab.co.uk");
assert.equal(companyKey({ domain: { value: "WWW.Kestrelfab.co.uk" } }), "kestrelfab.co.uk");
assert.equal(companyKey({}), "");

const cleared = applyEdit(edited, "email", "", "Casey", at);
const merged = mergeStoreData(
  { ...cleared, mobile: "123", results: { old: { value: "kept" } } },
  {
    title: "Engineer",
    email: "refreshed@example.com",
    _edits: { mobile: { by: "Other", at } },
    mobile: "456",
    results: { latest: { value: "added" } },
  },
);
assert.equal(merged.title, "Lead Engineer");
assert.equal(merged.email, "");
assert.equal(merged.mobile, "456");
assert.equal(merged._edits, cleared._edits);
assert.deepEqual(merged.results, { old: { value: "kept" }, latest: { value: "added" } });
assert.deepEqual(mergeStoreData({}, { _edits: cleared._edits }), {});

console.log("Record field checks passed");
