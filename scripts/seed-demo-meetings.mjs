// Local demo data for Meetings, Calls, Tasks and ICP (dev only).
//
//   DATABASE_URL="file:./dev.db" node scripts/seed-demo-meetings.mjs
//
// Creates (or resets) a local login demo@beeblast.test with a workspace
// "Northwind", a people table with phone numbers, ICP rules, the seven
// meetings from the design canvas, a few calls and tasks. Password comes
// from SEED_PASSWORD (defaults to a local-only test value below).
// Never run against production.

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const EMAIL = "demo@beeblast.test";
const PASSWORD = process.env.SEED_PASSWORD || "beeblast-local-demo";

// Postgres is allowed only on this machine (e.g. a local Docker database
// used to smoke-test the production image). Never a remote database.
const dbUrl = process.env.DATABASE_URL || "";
if (/postgres/i.test(dbUrl) && !/@(localhost|127\.0\.0\.1|host\.docker\.internal)[:/]/.test(dbUrl)) {
  console.error("Refusing to seed a remote Postgres database. Local databases only.");
  process.exit(1);
}

const day = (offset, h = 10, m = 0) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
};
// Next weekday at least `n` days ahead
const weekday = (n, h, m = 0) => {
  const d = day(n, h, m);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return d;
};

const PEOPLE = [
  { person: "Mark Ellis", title: "Head of Operations", company: "Ridgeway Mechanical", domain: "ridgewaymech.co.uk", industry: "Building services", size: "120", country: "United Kingdom", location: "Leeds, United Kingdom", phone: "+44 113 496 0123", email: "mark@ridgewaymech.co.uk" },
  { person: "Hannah Cole", title: "Procurement Director", company: "Brightline Civils", domain: "brightlinecivils.co.uk", industry: "Construction", size: "340", country: "United Kingdom", location: "Manchester, United Kingdom", phone: "+44 161 496 0456", email: "hannah.cole@brightlinecivils.co.uk" },
  { person: "Owen Barker", title: "Operations Director", company: "Kestrel Fabrication", domain: "kestrelfab.co.uk", industry: "Engineering", size: "210", country: "United Kingdom", location: "Sheffield, United Kingdom", phone: "+44 114 496 0789", email: "owen@kestrelfab.co.uk" },
  { person: "Ruth Ahmed", title: "Head of Procurement", company: "Summit Plant Hire", domain: "summitplanthire.co.uk", industry: "Construction", size: "800", country: "United Kingdom", location: "Preston, United Kingdom", phone: "+44 1772 496 012", email: "ruth.ahmed@summitplanthire.co.uk" },
  { person: "Leo Grant", title: "Site Manager", company: "Atlas Civils", domain: "atlascivils.co.uk", industry: "Construction", size: "95", country: "United Kingdom", location: "Liverpool, United Kingdom", phone: "+44 151 496 0345", email: "leo.grant@atlascivils.co.uk" },
  { person: "Mia Lowe", title: "Operations Manager", company: "Pennine Construction", domain: "pennineconstruction.co.uk", industry: "Retail", size: "40", country: "Netherlands", location: "Utrecht, Netherlands", phone: "+31 30 123 4567", email: "mia.lowe@pennineconstruction.co.uk" },
  { person: "Laura Baines", title: "Procurement Director", company: "Atlas Civils", domain: "atlascivils.co.uk", industry: "Construction", size: "95", country: "United Kingdom", location: "Liverpool, United Kingdom", phone: "+44 151 496 0678", email: "laura.baines@atlascivils.co.uk" },
  { person: "Sarah Whitfield", title: "COO", company: "Northgate Engineering", domain: "northgateengineering.co.uk", industry: "Engineering", size: "260", country: "United Kingdom", location: "Manchester, United Kingdom", phone: "", email: "sarah@northgateengineering.co.uk" },
  { person: "Ellie Marsh", title: "Head of Estates", company: "Summit Plant Hire", domain: "summitplanthire.co.uk", industry: "Construction", size: "800", country: "United Kingdom", location: "Preston, United Kingdom", phone: "", email: "ellie.marsh@summitplanthire.co.uk" },
  { person: "James O'Connell", title: "Operations Director", company: "Pennine Construction", domain: "pennineconstruction.co.uk", industry: "Construction", size: "150", country: "United Kingdom", location: "Leeds, United Kingdom", phone: "", email: "james@pennineconstruction.co.uk" },
  { person: "Emma Sutcliffe", title: "Head of Estates", company: "Harbourline Building", domain: "harbourlinebuilding.co.uk", industry: "Construction", size: "70", country: "United Kingdom", location: "Blackpool, United Kingdom", phone: "", email: "emma@harbourlinebuilding.co.uk" },
  { person: "Tom Hughes", title: "Plant Manager", company: "Vector Fabrication", domain: "vectorfabrication.co.uk", industry: "Engineering", size: "180", country: "United Kingdom", location: "Coventry, United Kingdom", phone: "", email: "tom.hughes@vectorfabrication.co.uk" },
].map((p) => ({ ...p, linkedin: "https://linkedin.com/in/" + p.person.toLowerCase().replace(/[^a-z]+/g, "") }));

const ICP = {
  target: "people",
  describe: "UK and Dutch construction and mechanical firms, 50 to 500 employees. Heads of operations and procurement.",
  limit: 100,
  bands: { high: 70, medium: 40 },
  rules: [
    { id: "r1", field: "job_title", op: "contains_any", values: ["Operations", "Procurement"], action: "add", points: 40 },
    { id: "r2", field: "employees", op: "is_between", values: ["50", "500"], action: "add", points: 30 },
    { id: "r3", field: "country", op: "is_any", values: ["UK", "Netherlands"], action: "add", points: 22 },
    { id: "r4", field: "industry", op: "is_any", values: ["Construction", "Mechanical"], action: "add", points: 8 },
    { id: "r5", field: "job_title", op: "contains_any", values: ["Intern", "Assistant"], action: "subtract", points: 20 },
  ],
};

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  let user = await prisma.user.findUnique({ where: { email: EMAIL } });
  if (!user) {
    user = await prisma.user.create({ data: { email: EMAIL, name: "Sam Turner", passwordHash, emailVerifiedAt: new Date() } });
  } else {
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash, name: "Sam Turner" } });
  }

  let ws = await prisma.workspace.findFirst({ where: { ownerId: user.id } });
  if (ws) {
    // reset the parts this script owns
    await prisma.task.deleteMany({ where: { workspaceId: ws.id } });
    await prisma.callLog.deleteMany({ where: { workspaceId: ws.id } });
    await prisma.upgradeOrder.deleteMany({ where: { workspaceId: ws.id } });
    await prisma.dataTable.deleteMany({ where: { workspaceId: ws.id, name: "UK ops leads" } });
  } else {
    ws = await prisma.workspace.create({ data: { name: "Northwind", ownerId: user.id } });
    await prisma.creditLedger.create({ data: { workspaceId: ws.id, amount: 50000, reason: "Demo grant", balanceAfter: 50000 } });
  }
  await prisma.workspace.update({
    where: { id: ws.id },
    data: {
      name: "Northwind",
      onboardingRequired: false,
      icpConfig: JSON.stringify(ICP),
      aiIcpFields: JSON.stringify({ jobTitles: ["Operations", "Procurement"], companySize: "50-500", locations: ["United Kingdom", "Netherlands"], industries: ["Construction", "Mechanical"] }),
    },
  });

  await prisma.subscription.upsert({ where: { workspaceId: ws.id }, update: {}, create: { workspaceId: ws.id, planName: "Free", monthlyGrant: 150 } });
  const table = await prisma.dataTable.create({ data: { workspaceId: ws.id, name: "UK ops leads", sourceType: "people" } });
  const rows = {};
  for (let i = 0; i < PEOPLE.length; i++) {
    const r = await prisma.tableRow.create({ data: { tableId: table.id, position: i, data: JSON.stringify(PEOPLE[i]) } });
    rows[PEOPLE[i].person] = r.id;
  }

  const host = { name: "Sam Turner", email: EMAIL, role: "host" };
  const meetings = [
    // person, company, startAt, status, outcome, acceptedAt?, prospectStatus, hostStatus, link, credits
    ["Mark Ellis", weekday(5, 10), "booked", "Scheduled", null, "awaiting", "awaiting", "", 0],
    ["Laura Baines", day(-2, 14), "held", "Completed", day(-4), "joined", "joined", "https://meet.google.com/qdx-rmpt-kva", 3990],
    ["Sarah Whitfield", weekday(6, 11, 30), "booked", "Scheduled", day(-1), "awaiting", "accepted", "https://meet.google.com/abc-defg-hij", 0],
    ["Ellie Marsh", weekday(9, 15), "booked", "Rescheduled", day(-3), "accepted", "accepted", "https://meet.google.com/kfz-pqrs-tuv", 0],
    ["James O'Connell", day(-6, 11), "held", "Completed", day(-9), "joined", "joined", "https://meet.google.com/xyz-abcd-efg", 3990],
    ["Emma Sutcliffe", day(-7, 15), "no_show", "No show", day(-10), "no_show", "joined", "https://meet.google.com/lmn-opqr-stu", 0],
    ["Tom Hughes", day(-8, 14), "cancelled", "Canceled", day(-11), "declined", "accepted", "", 0],
  ];
  for (const [name, startAt, status, outcome, acceptedAt, ps, hs, link, credits] of meetings) {
    const p = PEOPLE.find((x) => x.person === name);
    await prisma.upgradeOrder.create({
      data: {
        workspaceId: ws.id, tableId: table.id, rowId: rows[name], personName: name, companyName: p.company,
        type: "meeting", credits, status, outcome, acceptedAt,
        contactKey: `${name.toLowerCase()}@${p.company.toLowerCase()}`,
        title: `${p.company} × Northwind`, startAt, durationMin: 30,
        videoProvider: link ? "google_meet" : null, videoLink: link || null,
        attendees: JSON.stringify([{ name, email: p.email, role: "prospect", status: ps }, { ...host, status: hs }]),
        bookedAt: day(-12), heldAt: status === "held" ? startAt : null, chargedAt: status === "held" ? startAt : null,
        evidence: JSON.stringify({ scheduledAt: startAt.toISOString(), attendeeName: name, attendeeEmail: p.email, meetingLink: link }),
      },
    });
  }

  await prisma.callLog.create({ data: { workspaceId: ws.id, userName: "Sam Turner", tableId: table.id, rowId: rows["Mark Ellis"], personName: "Mark Ellis", companyName: "Ridgeway Mechanical", phone: PEOPLE[0].phone, outcome: "Meeting booked", notes: "Opening the Leeds depot in Q1, needs two mechanical subcontractors.", durationSec: 134, calledAt: day(0, 10, 42) } });
  await prisma.callLog.create({ data: { workspaceId: ws.id, userName: "Sam Turner", tableId: table.id, rowId: rows["Ruth Ahmed"], personName: "Ruth Ahmed", companyName: "Summit Plant Hire", phone: PEOPLE[3].phone, outcome: "No answer", durationSec: 0, calledAt: day(-2, 9, 15) } });

  const tasks = [
    ["Call Ruth Ahmed", "call", "Ruth Ahmed", "Summit Plant Hire", day(0, 17)],
    ["Call Hannah Cole", "call", "Hannah Cole", "Brightline Civils", day(0, 17)],
    ["Email Laura Baines", "email", "Laura Baines", "Atlas Civils", day(0, 17)],
    ["Call Mark Ellis", "call", "Mark Ellis", "Ridgeway Mechanical", weekday(4, 9)],
    ["Call Owen Barker", "call", "Owen Barker", "Kestrel Fabrication", day(-1, 17)],
  ];
  for (const [title, type, personName, companyName, dueAt] of tasks) {
    await prisma.task.create({ data: { workspaceId: ws.id, title, type, personName, companyName, tableId: table.id, rowId: rows[personName], dueAt, assignedTo: "Sam Turner" } });
  }

  console.log(`Seeded workspace ${ws.id}: ${PEOPLE.length} people, ${meetings.length} meetings, 2 calls, ${tasks.length} tasks. Login: ${EMAIL}`);
}

main().then(() => prisma.$disconnect()).catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
