// Runtime alias for the compiled worker-build tree.
//
// tsconfig.worker.json maps "@/*" → "./*" for TYPE checking, but tsc
// emits the alias verbatim (require("@/lib/prisma")) and Node cannot
// resolve "@/" on its own — the router harness crashed at the first
// suite whose module graph reaches an "@/…" import (hub-input Slice 2,
// S25). This preload rewrites "@/…" requests onto the compiled
// .worker-build tree so `npm run harness:router` works from the repo
// with no external NODE_PATH tricks.
//
// Loaded via `node -r ./scripts/harness-alias.cjs` (see package.json).
const Module = require("node:module");
const path = require("node:path");

const buildRoot = path.join(__dirname, "..", ".worker-build");
const origResolve = Module._resolveFilename;

Module._resolveFilename = function (request, ...rest) {
  if (request === "@" || request.startsWith("@/")) {
    request = path.join(buildRoot, request.slice(2));
  }
  return origResolve.call(this, request, ...rest);
};
