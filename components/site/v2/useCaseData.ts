/* Copy for the use-case pages. Facts only from the BeeBlast knowledge base and the live pricing page:
   prices (€45 per calling hour, €288 per held meeting, €699 / €1,299 / €2,399 a month), you approve the rules,
   call script and list before we start, meetings are booked into your calendar, a held meeting is one where the
   prospect joins and the meeting fits your rules. Reporting format, timing of results and meeting length are
   not promised. Names in the opener are made up. */

export type UseCase = {
  slug: string; eyebrow: string; h1: string; lead: string; metaTitle: string; metaDesc: string;
  heroPos?: string;
  problem: { title: string; line: string; points: string[]; icon: string };
  who: { title: string; line: string; rows: { k: string; v: string }[] };
  call: { title: string; line: string; opener: { from: string; to: string; text: string }[]; note: string };
  meeting: { title: string; line: string; steps: { t: string; d: string; icon: string }[] };
  plan: { name: string; price: string; unit: string; why: string; points: string[]; href: string; icon: string; cta: string };
  faqs: { q: string; a: string }[];
  ctaTitle: string; ctaLine: string;
};

const MEETING_HELD = [
  { t: "Booked", d: "The meeting lands in your calendar.", icon: "icon-booked-meeting" },
  { t: "Prospect joins", d: "They show up and you take the meeting.", icon: "icon-contact" },
  { t: "Held", d: "It fits your rules, so it counts and you pay.", icon: "icon-trust-shield" },
];
const MEETING_CHECKED = [
  { t: "Booked", d: "The meeting lands in your calendar.", icon: "icon-booked-meeting" },
  { t: "Checked", d: "We check it against the rules you approved.", icon: "icon-trust-shield" },
  { t: "You take it", d: "Your team joins and talks to the buyer.", icon: "icon-contact" },
];
const TRIAL = { q: "Is there a free trial?", a: "No. To try calling first, start on Flex at €45 per calling hour and look at the meetings before you decide." };
const APPROVE = { q: "Who approves what you say?", a: "You do. You approve the rules, the call script and your list before we start calling." };

export const USE_CASES: UseCase[] = [
  {
    slug: "saas-sales-teams", eyebrow: "SaaS sales teams", h1: "Keep your sellers in meetings, not on cold calls", lead: "What an hour of cold calling costs your team, and what we hand back instead.",
    metaTitle: "Keep your sellers in meetings, not on cold calls | BeeBlast", metaDesc: "BeeBlast calls the companies on your list and books meetings into your sales team calendar. You hold the meetings.",
    problem: { title: "Your reps should be selling, not dialling", line: "Cold calling eats the hours your closers need.", icon: "icon-booked-meeting", points: ["Good reps burn their week on calls that go nowhere.", "Pipeline stalls when nobody has time to prospect.", "Hiring an SDR is slow and the ramp-up is on you."] },
    who: { title: "Who we call", line: "You choose the buyers. We ask for them by name and title.", rows: [{ k: "Titles", v: "Head of department, IT lead, operations director" }, { k: "Companies", v: "The type and size of company you sell to" }, { k: "Region", v: "The countries and cities you want to cover, such as the Netherlands" }] },
    call: { title: "How the first call starts", line: "Short, direct and about their work, not ours.", opener: [{ from: "BeeBlast caller", to: "Sanne", text: "Hi Sanne, this is Tom calling for Northwind Software. We help finance teams close their books faster. Do you have two minutes?" }, { from: "BeeBlast caller", to: "Sanne", text: "If it sounds relevant, I can book 20 minutes with one of our account executives." }], note: "You approve the script before we call." },
    meeting: { title: "What a booked meeting looks like", line: "A name, a company and a slot in your calendar.", steps: MEETING_CHECKED },
    plan: { name: "Subscription", price: "From €699", unit: "a month", why: "Your reps need steady meetings every week, so a fixed weekly volume fits best.", points: ["Starter €699, Growth €1,299 or Scale €2,399 a month", "Up to 150, 300 or 600 calls a week"], href: "/pricing#subscription", icon: "icon-plan-growth", cta: "See Subscription pricing" },
    faqs: [APPROVE, { q: "Who holds the meetings?", a: "Your team. We open the door and book the slot. Your reps take it from there." }, { q: "What do I need to bring?", a: "Your lead list, who you want to meet, what a good meeting is and access to your calendar." }, TRIAL],
    ctaTitle: "Tell us who you want to meet", ctaLine: "Book a short call to find your package.",
  },
  {
    slug: "security-software-teams", eyebrow: "Security software teams", h1: "Test your list before you commit", lead: "Start on Flex and see the meetings first.",
    metaTitle: "Test your list before you commit | BeeBlast", metaDesc: "Start with a few Flex calling hours at €45 each. See the meetings, then decide whether to move to a Subscription.",
    problem: { title: "You do not know if your list will book", line: "A long contract is a risky way to find out.", icon: "icon-credits", points: ["Security buyers are busy and wary of cold calls.", "You want proof from your own list before you spend more.", "A fixed monthly plan feels early when the list is untested."] },
    who: { title: "Who we call", line: "The people who own security decisions at the companies you pick.", rows: [{ k: "Titles", v: "IT leaders, security leads, heads of infrastructure" }, { k: "Companies", v: "The type and size of company you sell to" }, { k: "Region", v: "The countries and cities you want to cover, such as the Netherlands" }] },
    call: { title: "How the first call starts", line: "Calm and specific. No scare tactics.", opener: [{ from: "BeeBlast caller", to: "Daan", text: "Hi Daan, this is Mila calling for Fjord Security. We help IT teams find gaps in their access controls. Is that something you look after?" }, { from: "BeeBlast caller", to: "Daan", text: "If yes, I can book 30 minutes with one of our engineers." }], note: "You approve the script before we call." },
    meeting: { title: "What a booked meeting looks like", line: "You see every meeting, then decide how to go on.", steps: MEETING_CHECKED },
    plan: { name: "Flex", price: "€45", unit: "per calling hour", why: "You pick a few hours, look at the meetings, then decide on a Subscription.", points: ["You choose the number of hours", "We call, book and check every meeting"], href: "/pricing#pay-by-calling-hour", icon: "icon-pack-1000", cta: "See Flex pricing" },
    faqs: [TRIAL, APPROVE, { q: "How many hours should I start with?", a: "A few. Flex is €45 per calling hour and you choose the number. We can help you pick at the first call." }, { q: "Can I move to a monthly plan later?", a: "Yes. Subscription starts at €699 a month, with up to 150, 300 or 600 calls a week." }],
    ctaTitle: "Try your list on Flex", ctaLine: "Book a short call and pick your first hours.",
  },
  {
    slug: "advisory-firms", eyebrow: "Advisory firms", h1: "Calls that sound like your firm", lead: "You set the rules and approve the call before we start.",
    metaTitle: "Calls that sound like your firm | BeeBlast", metaDesc: "You set who to meet and what counts as a good meeting. BeeBlast calls and checks every meeting against your rules.",
    problem: { title: "Your name is on every call", line: "A clumsy pitch costs more than a missed meeting.", icon: "icon-trust-shield", points: ["Partners have no time to prospect, but the pipeline still has to fill.", "Generic outreach does not fit an advisory brand.", "A meeting with the wrong person wastes a partner's hour."] },
    who: { title: "Who we call", line: "Decision makers who need the kind of advice you give.", rows: [{ k: "Titles", v: "Business owners, finance directors, managing directors" }, { k: "Companies", v: "The type and size of company you advise" }, { k: "Region", v: "The countries and cities you want to cover, such as the Netherlands" }] },
    call: { title: "How the first call starts", line: "Measured and respectful, in the tone of your firm.", opener: [{ from: "BeeBlast caller", to: "Karin", text: "Hi Karin, this is Joost calling for Lindqvist Advisory. We work with owner-managed companies on succession planning. Is this a good moment?" }, { from: "BeeBlast caller", to: "Karin", text: "If it is a topic for you, I can book a short intro with one of our partners." }], note: "You approve the call before we start." },
    meeting: { title: "What a booked meeting looks like", line: "Only meetings that fit your rules reach a partner.", steps: MEETING_HELD },
    plan: { name: "Pay per held meeting", price: "€288", unit: "per held meeting", why: "You pay when the prospect joins and the meeting fits your rules. Not held, not charged.", points: ["No charge for a meeting that was only booked", "No charge for a no-show or a meeting outside your rules"], href: "/pricing#pay-per-held-meeting", icon: "icon-pack-10000", cta: "See pricing" },
    faqs: [APPROVE, { q: "What counts as a held meeting?", a: "The prospect joins and the meeting fits the rules you set. A meeting that was only booked, or a no-show, is not charged." }, { q: "Do callers speak as my firm?", a: "Callers work under the BeeBlast name. You approve what they say before the first call." }, TRIAL],
    ctaTitle: "Set the rules for your first meetings", ctaLine: "Book a short call to find your package.",
  },
  {
    slug: "facility-services-firms", eyebrow: "Facility services firms", h1: "Pay for meetings that happen", lead: "You pay when a meeting is held, not when it is booked.",
    metaTitle: "Pay for meetings that happen | BeeBlast", metaDesc: "Pay per held meeting at €288. A meeting that is booked but not held costs €0.",
    problem: { title: "Contracts are won in the first conversation", line: "But finding the right facility manager takes hours of calling.", icon: "icon-booked-meeting", points: ["Your sales people spend more time dialling than quoting.", "Paying for activity does not mean paying for meetings.", "You want a cost per meeting you can plan with."] },
    who: { title: "Who we call", line: "The people who choose cleaning, security, catering or maintenance partners.", rows: [{ k: "Titles", v: "Facility managers, operations directors, office managers" }, { k: "Companies", v: "Offices, sites and buildings of the size you serve" }, { k: "Region", v: "The cities and areas you can serve, such as around Amsterdam" }] },
    call: { title: "How the first call starts", line: "Practical and short. Facility managers are always busy.", opener: [{ from: "BeeBlast caller", to: "Pieter", text: "Hi Pieter, this is Lotte calling for Havenlicht Facilities. We look after cleaning and maintenance for offices. Who handles that contract for you?" }, { from: "BeeBlast caller", to: "Pieter", text: "If it is you, I can book a short site visit or call with our account manager." }], note: "You approve the script before we call." },
    meeting: { title: "What a booked meeting looks like", line: "You see the price of a meeting before it starts.", steps: MEETING_HELD },
    plan: { name: "Pay per held meeting", price: "€288", unit: "per held meeting", why: "You pay only when the prospect joins and the meeting fits your rules.", points: ["A meeting that is booked but not held costs €0", "You know the price of a meeting up front"], href: "/pricing#pay-per-held-meeting", icon: "icon-pack-10000", cta: "See pricing" },
    faqs: [{ q: "What counts as a held meeting?", a: "The prospect joins and the meeting fits the rules you set. A booked meeting nobody attends is not charged." }, APPROVE, { q: "Who brings the lead list?", a: "We agree the list together before outreach starts." }, TRIAL],
    ctaTitle: "Pay only for meetings that happen", ctaLine: "Book a short call to find your package.",
  },
  {
    slug: "industrial-software-companies", eyebrow: "Industrial software companies", h1: "Reach the niche buyers on your list", lead: "Your market is small. Every call has to count.",
    metaTitle: "Reach the niche buyers on your list | BeeBlast", metaDesc: "You choose the companies and job titles and approve the call before it starts. BeeBlast makes the calls and books the meetings.",
    problem: { title: "Your market is small and every contact matters", line: "A careless call burns a buyer you may never get back.", icon: "icon-contact", points: ["There are only so many plants and sites that need your software.", "Generic outreach does not speak the language of operations.", "Your engineers should show the product, not dial."] },
    who: { title: "Who we call", line: "The people on the shop floor and in the plant office who own the problem.", rows: [{ k: "Titles", v: "Operations directors, engineering leads, plant managers" }, { k: "Companies", v: "The industries and company sizes you serve" }, { k: "Region", v: "The countries and regions you cover, such as the Netherlands" }] },
    call: { title: "How the first call starts", line: "Specific to their process, not a generic pitch.", opener: [{ from: "BeeBlast caller", to: "Henk", text: "Hi Henk, this is Eva calling for Stalwerk Systems. We make planning software for machine shops. Do you run production planning there?" }, { from: "BeeBlast caller", to: "Henk", text: "If so, I can book a 30 minute walkthrough with one of our engineers." }], note: "You approve who we call and what we say before calling starts." },
    meeting: { title: "What a booked meeting looks like", line: "Every meeting is checked against your rules.", steps: MEETING_CHECKED },
    plan: { name: "Flex or Subscription", price: "€45", unit: "per calling hour", why: "Start on Flex to test the list. Move to a Subscription when you want steady calls.", points: ["Flex: €45 per calling hour, you choose the hours", "Subscription: from €699 a month"], href: "/pricing#pay-by-calling-hour", icon: "icon-pack-1000", cta: "See pricing" },
    faqs: [APPROVE, { q: "Can you call a very small list?", a: "Yes. You choose the companies and job titles. Flex lets you pay by the hour while you test a small list." }, { q: "Who shows the product?", a: "Your team. We book the meeting into your calendar." }, TRIAL],
    ctaTitle: "Tell us who is on your list", ctaLine: "Book a short call to find your package.",
  },
  {
    slug: "recruitment-agency-founders", eyebrow: "Recruitment agencies", h1: "Hiring managers on your calendar", lead: "We call the hiring managers. You take the meetings.",
    metaTitle: "Hiring managers on your calendar | BeeBlast", metaDesc: "BeeBlast calls the hiring managers you choose and books meetings into your calendar. You pay €288 per held meeting.",
    problem: { title: "Business development stops when you are busy placing", line: "Billing today leaves no time to find clients for next month.", icon: "icon-booked-meeting", points: ["Founders switch between delivery and sales all day.", "Warm client conversations dry up when the desk is full.", "A hiring manager with an open role is only reachable by phone."] },
    who: { title: "Who we call", line: "The people who own an open role and a hiring budget.", rows: [{ k: "Titles", v: "Hiring managers, HR leaders, heads of department" }, { k: "Companies", v: "The sectors and company sizes you recruit for" }, { k: "Region", v: "The cities and regions you place in, such as the Netherlands" }] },
    call: { title: "How the first call starts", line: "Start with the open role, not with your agency.", opener: [{ from: "BeeBlast caller", to: "Marit", text: "Hi Marit, this is Bram calling for Oranje Talent. I saw you are hiring a sales manager. Is that role still open?" }, { from: "BeeBlast caller", to: "Marit", text: "If so, I can book a short intro with one of our recruiters." }], note: "You approve the script before we call." },
    meeting: { title: "What a booked meeting looks like", line: "A hiring manager who agreed to talk to you.", steps: MEETING_HELD },
    plan: { name: "Pay per held meeting", price: "€288", unit: "per held meeting", why: "You pay when the hiring manager joins and the meeting fits your rules.", points: ["Not held, not charged", "Compare it with what a new client is worth to you"], href: "/pricing#pay-per-held-meeting", icon: "icon-pack-10000", cta: "See pricing" },
    faqs: [{ q: "What counts as a held meeting?", a: "The hiring manager joins and the meeting fits the rules you set. A booked meeting nobody attends is not charged." }, APPROVE, { q: "Who holds the meeting?", a: "You do. We book it into your calendar." }, TRIAL],
    ctaTitle: "Put hiring managers on your calendar", ctaLine: "Book a short call to find your package.",
  },
];
