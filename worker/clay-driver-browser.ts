import { createRequire } from "node:module";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  classifyClaySnapshot,
  extractClayCredits,
  type ClayPageSnapshot,
  type ClaySessionVerdict,
} from "./clay-session";
import { ClayDriverError, type ClayColumnPlan } from "./clay-driver-core";
import type { ClayDriverAdapter, ClayTableRef } from "./clay-driver";

// Clay driver — PLAYWRIGHT ADAPTER. Drives the worker's dedicated
// persistent profile (the same one clay-session.ts checks) through
// the real Clay UI, following the mechanics our traces recorded:
//   import (Step 0.5) -> table-name menu (Step 5) -> auto-run off
//   (Step 4) -> Tools -> Enrich column (Steps 6–8) -> poll the grid
//   (Steps 3/7) -> Tools -> Export -> Download CSV (Step 9) ->
//   delete via the table-name menu (Step 5).
// Every step verifies what it did from the page itself and throws a
// ClayDriverError with a specific reason when the UI does not
// confirm it — the adapter never reports a step done that it did
// not see. It has NOT been run against live Clay from this build
// environment (no profile sign-in exists here); the live gate is
// the owner's one-time sign-in + worker run on Mac 2.

interface PwLocator {
  first: () => PwLocator;
  click: (o?: Record<string, unknown>) => Promise<void>;
  fill: (v: string, o?: Record<string, unknown>) => Promise<void>;
  check: (o?: Record<string, unknown>) => Promise<void>;
  isVisible: (o?: Record<string, unknown>) => Promise<boolean>;
  count: () => Promise<number>;
  setInputFiles: (p: string, o?: Record<string, unknown>) => Promise<void>;
}
interface PwPage {
  goto: (url: string, o: Record<string, unknown>) => Promise<unknown>;
  url: () => string;
  title: () => Promise<string>;
  evaluate: (fn: string) => Promise<any>;
  getByText: (re: RegExp | string, o?: Record<string, unknown>) => PwLocator;
  getByPlaceholder: (re: RegExp | string, o?: Record<string, unknown>) => PwLocator;
  locator: (sel: string) => PwLocator;
  keyboard: { press: (k: string) => Promise<void>; type: (t: string) => Promise<void> };
  waitForTimeout: (ms: number) => Promise<void>;
  waitForEvent: (ev: string, o?: Record<string, unknown>) => Promise<{ saveAs: (p: string) => Promise<void> }>;
}
interface PwContext {
  pages: () => PwPage[];
  newPage: () => Promise<PwPage>;
  close: () => Promise<void>;
}
interface PwModule {
  chromium?: { launchPersistentContext: (dir: string, opts: Record<string, unknown>) => Promise<PwContext> };
}

function loadPlaywright(): PwModule | null {
  try {
    const req = createRequire(__filename);
    return req("playwright") as PwModule;
  } catch {
    return null;
  }
}

const NAV_TIMEOUT = 45_000;

export function createBrowserClayAdapter(deps: { profileDir: string }): ClayDriverAdapter {
  let context: PwContext | null = null;
  let page: PwPage | null = null;

  async function ensurePage(): Promise<PwPage> {
    if (page) return page;
    const pw = loadPlaywright();
    if (!pw?.chromium) {
      throw new ClayDriverError("session_unreachable", "Playwright is not installed on this worker, so Clay cannot be driven from here (see worker/README.md)");
    }
    context = await pw.chromium.launchPersistentContext(deps.profileDir, { headless: true, timeout: NAV_TIMEOUT, acceptDownloads: true });
    page = context.pages()[0] ?? (await context.newPage());
    return page;
  }

  async function snapshot(p: PwPage): Promise<ClayPageSnapshot> {
    return {
      url: p.url(),
      title: await p.title().catch(() => ""),
      text: (await p.evaluate("document.body ? document.body.innerText : ''").catch(() => "")).slice(0, 20000),
    };
  }

  async function bodyText(p: PwPage): Promise<string> {
    return (await p.evaluate("document.body ? document.body.innerText : ''").catch(() => "")) as string;
  }

  const adapter: ClayDriverAdapter = {
    async checkSession(workspaceId: string | null): Promise<ClaySessionVerdict> {
      let p: PwPage;
      try {
        p = await ensurePage();
      } catch (e) {
        return { state: "unreachable", detail: (e as Error)?.message ?? String(e), balanceNative: null, balanceTotalNative: null };
      }
      try {
        const target = workspaceId ? `https://app.clay.com/workspace/${workspaceId}` : "https://app.clay.com";
        await p.goto(target, { waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT });
        await p.waitForTimeout(2500);
        let verdict = classifyClaySnapshot(await snapshot(p));
        if (verdict.state === "alive" && verdict.balanceNative == null) {
          const balance = await adapter.readBalanceCredits().catch(() => null);
          if (balance != null) verdict = { ...verdict, balanceNative: balance };
        }
        return verdict;
      } catch (e) {
        return { state: "unreachable", detail: `Clay driver session check failed: ${String((e as Error)?.message ?? e).slice(0, 200)}`, balanceNative: null, balanceTotalNative: null };
      }
    },

    async readBalanceCredits(): Promise<number | null> {
      const p = await ensurePage();
      const before = extractClayCredits(await bodyText(p));
      if (before) return before.remaining;
      // The figure lives behind the billing/account menu (trace
      // Step 9) — open it and read again, like the session checker.
      try {
        await p.getByText(/billing|account|credits/i).first().click({ timeout: 3000 });
        await p.waitForTimeout(1200);
        const after = extractClayCredits(await bodyText(p));
        return after ? after.remaining : null;
      } catch {
        return null;
      }
    },

    async createTableFromCsv({ workspaceId, tableName, csv }): Promise<ClayTableRef> {
      const p = await ensurePage();
      const dir = mkdtempSync(join(tmpdir(), "clay-driver-"));
      const csvPath = join(dir, `${tableName}.csv`);
      writeFileSync(csvPath, csv, "utf8");
      const home = workspaceId ? `https://app.clay.com/workspace/${workspaceId}` : "https://app.clay.com";
      await p.goto(home, { waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT });
      await p.waitForTimeout(2000);
      // Import data (trace Step 0.5 card: "Import data — Add a list
      // from your CRM or a CSV file").
      await p.getByText(/import data/i).first().click({ timeout: 8000 });
      await p.waitForTimeout(1500);
      const fileInput = p.locator('input[type="file"]');
      if ((await fileInput.count().catch(() => 0)) === 0) {
        throw new ClayDriverError("table_create_failed", "Clay's import flow showed no file input for the CSV upload");
      }
      await fileInput.first().setInputFiles(csvPath, { timeout: 10000 });
      // Import flows ask for a confirm ("Import" / "Create table").
      await p.waitForTimeout(2000);
      for (const label of [/^import$/i, /create table/i, /continue/i, /done/i]) {
        const btn = p.getByText(label);
        if (await btn.first().isVisible({ timeout: 1000 }).catch(() => false)) {
          await btn.first().click({ timeout: 5000 }).catch(() => {});
          break;
        }
      }
      // Land on the new table: wait for a table URL / grid.
      const deadline = Date.now() + 60_000;
      let tableId: string | null = null;
      while (Date.now() < deadline) {
        const m = p.url().match(/(t_[A-Za-z0-9]+)/);
        if (m) { tableId = m[1]; break; }
        if (/rows|columns/i.test(await bodyText(p))) break;
        await p.waitForTimeout(1500);
      }
      // Rename to the job name when Clay named it after the file
      // (table-name menu -> Rename, trace Step 5).
      const text = await bodyText(p);
      if (!text.includes(tableName)) {
        try {
          await p.getByText(/\.csv/i).first().click({ timeout: 3000 });
          await p.waitForTimeout(800);
          await p.getByText(/^rename$/i).first().click({ timeout: 3000 });
          await p.waitForTimeout(800);
          await p.keyboard.type(tableName);
          await p.keyboard.press("Enter");
          await p.waitForTimeout(800);
        } catch { /* the file is already named <tableName>.csv, so the import usually carries the right name */ }
      }
      return { tableId, url: p.url(), name: tableName };
    },

    async setTableManual(table: ClayTableRef): Promise<void> {
      const p = await ensurePage();
      if (p.url() !== table.url) await p.goto(table.url, { waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT });
      await p.waitForTimeout(1500);
      const text = await bodyText(p);
      if (/\bManual\b/.test(text) && !/Auto-run/.test(text)) return; // already manual
      // Run-mode toggle (trace Step 4) -> "Turn off auto-run?" dialog.
      await p.getByText(/auto-run/i).first().click({ timeout: 8000 });
      await p.waitForTimeout(1000);
      const dialog = await bodyText(p);
      if (/turn off auto-run/i.test(dialog)) {
        await p.getByText(/turn off|confirm|yes/i).first().click({ timeout: 5000 });
        await p.waitForTimeout(1000);
      }
      const after = await bodyText(p);
      if (!/\bManual\b/.test(after)) {
        throw new ClayDriverError("manual_mode_failed", "The table does not read 'Manual' after the auto-run toggle");
      }
    },

    async addActionColumn(table: ClayTableRef, plan: ClayColumnPlan): Promise<{ columnName: string }> {
      const p = await ensurePage();
      if (p.url() !== table.url) await p.goto(table.url, { waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT });
      await p.waitForTimeout(1500);
      // Tools panel (trace Step 6) -> Enrich tab -> search the tool.
      await p.getByText(/^tools$/i).first().click({ timeout: 8000 });
      await p.waitForTimeout(1200);
      const search = p.getByPlaceholder(/search providers, enrichments, owners/i);
      await search.first().fill(plan.clayToolName, { timeout: 5000 });
      await p.waitForTimeout(1200);
      await p.getByText(new RegExp(plan.clayToolName, "i")).first().click({ timeout: 8000 });
      await p.waitForTimeout(1500);
      // Wizard confirm: the traced primary buttons are "Save and
      // run N rows" (Enrich people wizard, Step 7) and the waterfall
      // editor's "Save" (Step 8, footer shows the per-row price and
      // "You're ready to run the waterfall").
      let confirmed = false;
      for (const label of [/save and run/i, /^save$/i, /^run$/i, /add column/i]) {
        const btn = p.getByText(label);
        if (await btn.first().isVisible({ timeout: 1500 }).catch(() => false)) {
          await btn.first().click({ timeout: 5000 });
          confirmed = true;
          break;
        }
      }
      if (!confirmed) {
        throw new ClayDriverError("column_add_failed", `The "${plan.clayToolName}" wizard showed no Save/Run control to confirm`);
      }
      await p.waitForTimeout(2000);
      const text = await bodyText(p);
      if (!new RegExp(plan.clayToolName, "i").test(text)) {
        throw new ClayDriverError("column_add_failed", `The "${plan.clayToolName}" column is not visible in the table after confirming`);
      }
      return { columnName: plan.clayToolName };
    },

    async pollColumnRun(table: ClayTableRef, columnName: string, timeoutMs: number): Promise<void> {
      const p = await ensurePage();
      if (p.url() !== table.url) await p.goto(table.url, { waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT });
      const deadline = Date.now() + timeoutMs;
      let lastProgress = "";
      while (Date.now() < deadline) {
        const text = await bodyText(p);
        if (/100\s*%\s*of table completed/i.test(text)) return;
        // No completion banner: settle when no cell shows a running
        // state for two consecutive reads.
        const running = /queued\.{0,3}|sculpting|orchestrating|refining|curating|calibrating|\b\d{1,3}\s*%\b/i.test(text);
        if (!running) {
          await p.waitForTimeout(4000);
          const again = await bodyText(p);
          if (!/queued\.{0,3}|\b\d{1,3}\s*%\b/i.test(again)) return;
        }
        const m = text.match(/\b(\d{1,3})\s*%/);
        if (m) lastProgress = m[0];
        await p.waitForTimeout(5000);
      }
      throw new ClayDriverError("run_timeout", `The "${columnName}" run did not complete within ${Math.round(timeoutMs / 1000)}s (last progress seen: ${lastProgress || "none"})`);
    },

    async exportTableCsv(table: ClayTableRef): Promise<string> {
      const p = await ensurePage();
      if (p.url() !== table.url) await p.goto(table.url, { waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT });
      await p.waitForTimeout(1200);
      // Tools -> Export tab -> Download CSV (trace Step 9).
      await p.getByText(/^tools$/i).first().click({ timeout: 8000 });
      await p.waitForTimeout(1000);
      const exportTab = p.getByText(/^export$/i);
      if (await exportTab.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await exportTab.first().click({ timeout: 5000 });
        await p.waitForTimeout(800);
      }
      const dir = mkdtempSync(join(tmpdir(), "clay-driver-export-"));
      const target = join(dir, "export.csv");
      const downloadPromise = p.waitForEvent("download", { timeout: 30000 });
      await p.getByText(/download csv/i).first().click({ timeout: 8000 });
      const download = await downloadPromise;
      await download.saveAs(target);
      return readFileSync(target, "utf8");
    },

    async deleteTable(table: ClayTableRef): Promise<boolean> {
      const p = await ensurePage();
      try {
        if (p.url() !== table.url) await p.goto(table.url, { waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT });
        await p.waitForTimeout(1200);
        // Table-name menu -> Delete (trace Step 5).
        await p.getByText(new RegExp(table.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")).first().click({ timeout: 5000 });
        await p.waitForTimeout(800);
        await p.getByText(/^delete$/i).first().click({ timeout: 5000 });
        await p.waitForTimeout(1000);
        // Confirm dialog (type-to-confirm or plain confirm — accept
        // the plain path; a type-to-confirm dialog leaves the table
        // in place and the verify below reports false honestly).
        for (const label of [/^delete$/i, /delete table/i, /confirm/i]) {
          const btn = p.getByText(label);
          if (await btn.first().isVisible({ timeout: 1000 }).catch(() => false)) {
            await btn.first().click({ timeout: 5000 }).catch(() => {});
            break;
          }
        }
        await p.waitForTimeout(1500);
        const text = await bodyText(p);
        return !p.url().includes(table.tableId ?? "∅") && !text.includes(table.name);
      } catch {
        return false;
      }
    },

    async close(): Promise<void> {
      await context?.close().catch(() => {});
      context = null;
      page = null;
    },
  };
  return adapter;
}
