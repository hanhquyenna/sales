import assert from "node:assert/strict";

const modulePath = "../components/app/nav-menu.ts";
const { activeGroup, activeMenuHref, canHoverNavGroup, navMenu }: typeof import("../components/app/nav-menu") = await import(modulePath);

for (const [pathname, group] of [
  ["/app", "home"],
  ["/app/find/people", "find"],
  ["/app/find/companies", "find"],
  ["/app/people", "leads"],
  ["/app/tasks", "nurture"],
  ["/app/upgrade-orders", "orders"],
  ["/app/knowledge-hub/icp", "setup"],
  ["/app/knowledge-hub/call-guide", "setup"],
  ["/app/settings/calendar", "setup"],
  ["/app/settings/team", "settings"],
  ["/app/tables/123", "leads"],
  ["/app/peoples", undefined],
] as const) {
  assert.equal(activeGroup(pathname), group, pathname);
}

const [, find, , , , setup] = navMenu;
assert.equal(activeMenuHref(find, "/app/find/companies", "jobs"), "/app/find/companies?variant=jobs");
assert.equal(activeMenuHref(find, "/app/find/companies", null), "/app/find/companies");
assert.equal(activeMenuHref(setup, "/app/knowledge-hub/icp", null), "/app/knowledge-hub/icp");
assert.equal(activeMenuHref(setup, "/app/knowledge-hub/call-guide", null), "/app/knowledge-hub/call-guide");

assert.equal(canHoverNavGroup(false, true, "mouse"), true);
assert.equal(canHoverNavGroup(true, true, "mouse"), false);
assert.equal(canHoverNavGroup(false, false, "mouse"), false);
assert.equal(canHoverNavGroup(false, true, "touch"), false);
assert.equal(canHoverNavGroup(false, true, "pen"), false);

console.log("Sidebar navigation self-test passed");
