import { NextResponse } from "next/server";
import type { StoreRecord } from "@prisma/client";
import { getCurrentWorkspace } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { identityKeys } from "@/lib/dedupe";
import { getRules } from "@/lib/follow-ups";
import { canonicalRecord } from "@/lib/store-shared";
import { applyEdit, companyKey, COMPANY_FIELDS, fieldValue, isEdited, PERSON_FIELDS, type RecordData } from "@/lib/record-fields";

type Context = { params: Promise<{ id: string }> };

function parseData(raw: string): RecordData {
  try {
    const data = JSON.parse(raw);
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {
    return {};
  }
  return {};
}

function recordView(record: StoreRecord) {
  const { id, kind, data, source, sourceLabel, hubspotId, createdAt } = record;
  return { id, kind, data: parseData(data), source, sourceLabel, hubspotId, createdAt };
}

export async function GET(_request: Request, { params }: Context) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const where = { workspaceId: ctx.workspace.id };
  const stored = await prisma.storeRecord.findFirst({ where: { ...where, id } });
  if (!stored) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const record = recordView(stored);
  const key = companyKey(record.data);
  const [{ stages }, related] = await Promise.all([
    getRules(ctx.workspace.id),
    key ? prisma.storeRecord.findMany({
      where: { ...where, kind: record.kind === "person" ? "company" : "person", data: { contains: key } },
      orderBy: { createdAt: "asc" },
    }) : [],
  ]);
  const matches = related.map(recordView).filter((candidate) => companyKey(candidate.data) === key);
  return NextResponse.json(record.kind === "person"
    ? { record, company: matches[0] ?? null, stages }
    : { record, people: matches.slice(0, 50), stages });
}

export async function PATCH(request: Request, { params }: Context) {
  const ctx = await getCurrentWorkspace();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const where = { id, workspaceId: ctx.workspace.id };
  const body = await request.json().catch(() => null);
  const { key, value } = body ?? {};

  if (typeof value === "string" && value.length > 500) {
    return NextResponse.json({ error: "Use 500 characters or fewer." }, { status: 400 });
  }

  // Retry if another writer changed the JSON between the read and update.
  for (let attempt = 0; attempt < 4; attempt++) {
    const record = await prisma.storeRecord.findFirst({ where });
    if (!record) return NextResponse.json({ error: "not_found" }, { status: 404 });

    const { kind } = record;
    if (kind !== "person" && kind !== "company") {
      return NextResponse.json({ error: "invalid_field" }, { status: 400 });
    }
    const fields = kind === "person" ? PERSON_FIELDS : COMPANY_FIELDS;
    const field = fields.find((candidate) => candidate.key === key);
    if (!field || typeof value !== "string" || (field.options && value !== "" && !field.options.includes(value))) {
      return NextResponse.json({ error: "invalid_field" }, { status: 400 });
    }

    if (key === "stage" && value !== "") {
      const { stages } = await getRules(ctx.workspace.id);
      if (!stages.some((stage) => stage.key === value)) {
        return NextResponse.json({ error: "Choose a stage from your pipeline." }, { status: 400 });
      }
    }

    const edited = applyEdit(parseData(record.data), key, value, ctx.user.name, new Date().toISOString());
    const canonical = canonicalRecord(kind, edited);
    // Keep an explicitly cleared email from falling back to an older result.
    if (isEdited(edited, "email")) canonical.email = fieldValue(edited, "email");
    const data = JSON.stringify(edited);
    const updated = await prisma.storeRecord.updateMany({
      where: { ...where, data: record.data },
      data: { data, identityKeys: JSON.stringify(identityKeys(canonical, kind)) },
    });
    if (updated.count) return NextResponse.json({ record: recordView({ ...record, data }) });
  }

  return NextResponse.json({ error: "record_changed" }, { status: 409 });
}
