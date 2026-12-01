import { existsSync, readFileSync, writeFileSync } from "node:fs";

// Key pickup loop (attach redesign, 1 Dec 2026). When an admin
// pastes a vendor API key in Admin Vendors, the value waits in the
// platform's pickup queue — never on an account row, never in Admin.
// This pass claims each queued hand-off (claim-once on the platform),
// writes the value into THIS machine's key file (~/quarry-keys/.env)
// under the account's key NAME, loads it into the process env so the
// account sync that runs right after can verify it, and confirms —
// the platform then deletes its copy. Values are never printed,
// never logged: log lines carry the account + key NAME only.

export interface ClaimedPickup {
  id: string;
  accountKey: string;
  vendor: string;
  apiKeyRef: string;
  keyValue: string;
}

type ApiFn = (path: string, body: unknown) => Promise<{ status: number; json: any }>;

// Write NAME=value into the key file, replacing an existing line for
// NAME (a re-attach with a fresh key) or appending a new one. Every
// other line is preserved verbatim. The value never leaves this
// function except into the file and the process env.
export function writeKeyToFile(path: string, name: string, value: string): void {
  const lines = existsSync(path) ? readFileSync(path, "utf8").split(/\r?\n/) : [];
  const entry = `${name}=${value}`;
  let replaced = false;
  const out = lines.map((line) => {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/);
    if (m && m[1] === name) {
      replaced = true;
      return entry;
    }
    return line;
  });
  // Drop trailing blank lines, then append if the name is new.
  while (out.length > 0 && out[out.length - 1] === "") out.pop();
  if (!replaced) out.push(entry);
  writeFileSync(path, out.join("\n") + "\n", "utf8");
}

export async function runKeyPickupPass(deps: {
  api: ApiFn;
  workerId: string;
  keysFilePath: string;
  log: (msg: string) => void;
}): Promise<{ written: number } | "unsupported" | null> {
  const { api, workerId, keysFilePath, log } = deps;
  const res = await api("/api/worker/key-pickups", { workerId });
  if (res.status === 404) return "unsupported"; // platform predates the pickup queue
  if (res.status !== 200 || !Array.isArray(res.json?.pickups)) {
    log(`Key pickup: claim failed (HTTP ${res.status}) — skipping this pass.`);
    return null;
  }
  const pickups = res.json.pickups as ClaimedPickup[];
  let written = 0;
  for (const p of pickups) {
    try {
      writeKeyToFile(keysFilePath, p.apiKeyRef, p.keyValue);
    } catch (e: any) {
      // The value stays claimed on the platform; without a confirm
      // it is never re-served, and the account's hand-off tombstone
      // path lets the admin paste again. Log the failure WITHOUT
      // the value.
      log(`Key pickup ${p.accountKey} (${p.vendor}): could not write ${p.apiKeyRef} to the key file (${e?.message ?? e}) — paste again from Admin to retry.`);
      continue;
    }
    process.env[p.apiKeyRef] = p.keyValue;
    const conf = await api("/api/worker/key-pickups/confirm", { workerId, pickupId: p.id });
    if (conf.status !== 200) {
      log(`Key pickup ${p.accountKey} (${p.vendor}): written to the key file as ${p.apiKeyRef}, but the platform confirm failed (HTTP ${conf.status}) — its queued copy may linger until expiry.`);
    } else {
      log(`Key pickup ${p.accountKey} (${p.vendor}): ${p.apiKeyRef} written to the key file; the platform's copy is deleted. The account sync will now verify it.`);
    }
    written++;
  }
  return { written };
}
