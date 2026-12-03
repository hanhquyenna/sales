import assert from "node:assert/strict";

async function main() {
  const modulePath = "../lib/calendar/responses.ts";
  const { mapGoogleResponse, mapGraphResponse }: typeof import("../lib/calendar/responses") = await import(modulePath);

  assert.equal(mapGoogleResponse("needsAction"), "awaiting");
  assert.equal(mapGoogleResponse("accepted"), "accepted");
  assert.equal(mapGoogleResponse("tentative"), "maybe");
  assert.equal(mapGoogleResponse("declined"), "declined");
  assert.equal(mapGoogleResponse(undefined), "awaiting");
  assert.equal(mapGoogleResponse("unknown"), "awaiting");

  assert.equal(mapGraphResponse("notResponded"), "awaiting");
  assert.equal(mapGraphResponse("none"), "awaiting");
  assert.equal(mapGraphResponse("accepted"), "accepted");
  assert.equal(mapGraphResponse("tentativelyAccepted"), "maybe");
  assert.equal(mapGraphResponse("declined"), "declined");
  assert.equal(mapGraphResponse(null), "awaiting");
  assert.equal(mapGraphResponse("unknown"), "awaiting");

  console.log("Calendar response mapper selftest passed");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
