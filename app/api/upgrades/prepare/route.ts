import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentWorkspace } from "@/lib/auth";
import { UPGRADES, type UpgradeKey } from "@/lib/pricing";
import {
  getStandardInputs, applyFieldValues, missingForVendor, STANDARD_FIELDS,
} from "@/lib/standard-inputs";
import { matchOutcomeVendor } from "@/lib/router/outcome-match";

// POST /api/upgrades/prepare — the booking dialog's read of the Hub
// (hub-input Slice 3, brief §4.1): the dialog re-reads the registry
// fresh every time it opens, and re-runs the match whenever a
// targeting field is edited, so the question set it shows always
// belongs to the vendor the order would route to NOW.
//
// Body: { type: "call" | "meeting", fieldValues?: { <key>: <value> } }
// — fieldValues are the dialog's unsubmitted edits, merged over the
// saved inputs in memory only; this route never writes anything.
//
// Response: the effective field states, the routed vendor's required
// field keys and the still-missing ones (registry order), or
// unroutable + the plain-words reason. The routed vendor's NAME is
// never in the response — the customer sees only its consequence,
// the fields this booking requires (white-label, brief §4.1 step 2).
export async function POST(req: Request) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { type, fieldValues } = body as { type?: string; fieldValues?: Record<string, unknown> };
  const def = UPGRADES[type as UpgradeKey];
  if (!def) return NextResponse.json({ error: "Invalid upgrade request." }, { status: 400 });

  const saved = getStandardInputs(ctx.workspace);
  let effective = saved;
  if (fieldValues && typeof fieldValues === "object") {
    const applied = applyFieldValues(saved, fieldValues);
    if (!applied.ok) return NextResponse.json({ error: applied.error, field: applied.field }, { status: 400 });
    effective = applied.inputs;
  }

  // "N more details needed" (brief §4.3) is only honest when a
  // previous booking exists.
  const priorOrders = await prisma.upgradeOrder.count({ where: { workspaceId: ctx.workspace.id } });

  const match = matchOutcomeVendor(def.key, effective);
  if (!match) {
    const locations = effective.fields.locations?.value;
    const geo = Array.isArray(locations) ? locations.filter((v): v is string => typeof v === "string" && !!v.trim()).join(", ") : "";
    return NextResponse.json({
      unroutable: true,
      message: geo
        ? `No booking partner covers ${geo} yet. You can change your locations here, or adjust your targeting in the Knowledge Hub.`
        : "No booking partner can take this booking yet.",
      fields: effective.fields,
      required: [],
      missing: [],
      returning: priorOrders > 0,
    });
  }

  const requiredSet = new Set(match.vendor.requiredInputs ?? []);
  const required = STANDARD_FIELDS.filter((f) => requiredSet.has(f.key)).map((f) => f.key);
  const { missing } = missingForVendor(effective, match.vendor.vendor);
  return NextResponse.json({
    unroutable: false,
    fields: effective.fields,
    required,
    missing,
    returning: priorOrders > 0,
  });
}
