import type { ReactNode } from "react";
import { Chapter, Essay, Rules, Steps } from "./Deep";
import Conversation, { type Scenario } from "./Conversation";
import { DrawLine, GrowBars, BuildGroup, Touches } from "./Signature";
import { Quote } from "./Viz";

/* The five other industry pages. Each has one argument, one signature graphic with a sourced insight, one set of
   conversations and the shared held meeting rules and start steps. Names in the calls are illustrative, not customers.
   BeeBlast facts come from the Obsidian knowledge base. */

const GARTNER = "https://emt.gartnerweb.com/ngw/globalassets/en/sales-service/documents/trends/win-more-b2b-sales-deals.pdf";
const RAIN8 = "https://www.rainsalestraining.com/blog/how-many-touchpoints-does-it-take-to-make-a-sale";
const RAIN82 = "https://www.rainsalestraining.com/blog/114-essential-sales-statistics-to-improve-performance";
const CBSVAC = "https://www.cbs.nl/nl-nl/nieuws/2026/44/krapte-op-de-arbeidsmarkt-neemt-iets-af";
const CBSVACTAB = "https://opendata.cbs.nl/#/CBS/nl/dataset/80474ned/table";
const CBSZD = "https://www.cbs.nl/nl-nl/nieuws/2026/50/zakelijke-dienstverlening-zet-7-2-procent-meer-om-in-derde-kwartaal";
const CBSIND = "https://www.cbs.nl/nl-nl/nieuws/2026/47/omzet-industrie-9-4-procent-hoger-in-het-derde-kwartaal";

const Tail = ({ n1, photo, alt }: { n1: string; photo: string; alt: string }) => (
  <>
    <Chapter n={n1} kicker="The rules" title="What counts as a held meeting" lead="You write the rules before we call. We check each meeting against them before it counts.">
      <Rules cols={[
        { title: "You set, in writing", mark: "set", items: ["The type of company you want to meet", "Company size", "Region", "Job titles", "What counts as a qualified meeting for you"] },
        { title: "A meeting counts when", mark: "yes", items: ["The meeting took place and the buyer joined", "The company fits the profile you set", "It meets your written rules for a qualified meeting"] },
        { title: "Not charged on Pay per held meeting", mark: "no", items: ["A meeting that was only booked", "A buyer who does not show up", "A company outside the profile you set"] },
      ]} />
    </Chapter>
    <Chapter n={String(Number(n1) + 1).padStart(2, "0")} kicker="The start" title="How working with us starts" lead="Nothing goes out before you have approved it." tint>
      <Steps photo={{ id: photo, alt }} foot="When the first meetings land depends on your list and your setup. We do not promise a date." steps={[
        { title: "You choose a plan and sign", text: "Flex by the calling hour, a monthly plan, or pay per held meeting." },
        { title: "You fill in a short form", text: "What you sell, who you want to meet, and your company and contact details." },
        { title: "You approve the rules, the call and the list", text: "Nothing is called before you have said yes to all three." },
        { title: "We choose your caller and agree the hours", text: "The calling hours follow the plan you picked." },
        { title: "We call, book and report back", text: "Meetings go straight into your calendar, and we report back to you." },
      ]} />
    </Chapter>
  </>
);

const FOOT = "No pressure lines and no false urgency. When the answer is a clear no, the caller thanks the buyer and ends the call.";
const SUB = "Callers work under the BeeBlast name. You approve every line before the first call.";
const caller = { name: "Mila", role: "BeeBlast caller", initials: "M" };
const talk = (who: "caller" | "buyer", text: string) => ({ who, text });

export function DeepSecurity() {
  const sc: Scenario[] = [
    { id: "open", tab: "The opening", title: "The opening call", note: "Calm and specific. We say what the product does for their access controls and ask if it is theirs to look after. No scare tactics.", turns: [
      talk("caller", "Hi Daan, this is Mila from BeeBlast, calling for Fjord Security. We help IT teams find gaps in their access controls. Is that something you look after?"),
      talk("buyer", "Partly. My team runs it, the CISO signs off."),
      talk("caller", "Then you are the right start. Would 30 minutes with one of Fjord's engineers on your own setup be useful?"),
      talk("buyer", "Maybe. Who else would need to be there?"),
      talk("caller", "Usually whoever signs off. Shall I invite your CISO for the second half?"),
      talk("buyer", "Do that. Friday at 11."),
    ] },
    { id: "who", tab: "Who decides", title: "Objection: I am not the decision maker", note: "We never push past the contact. We ask who else is involved and let them bring the next person, so the first meeting has the right people in it.", turns: [
      talk("buyer", "I'm not the one who decides on this."),
      talk("caller", "Understood. Who would be involved when a tool like this is looked at?"),
      talk("buyer", "Me, the infrastructure lead and finance."),
      talk("caller", "Then a short first look with you and the infrastructure lead keeps finance out until there is something to price. Would that work?"),
      talk("buyer", "Yes, I'll ask him."),
    ] },
    { id: "vendor", tab: "We have a vendor", title: "Objection: we already have a vendor", note: "We do not argue with the current vendor. We ask what they would change and offer a short look with an easy way out.", turns: [
      talk("buyer", "We already work with a vendor for that."),
      talk("caller", "Good to hear. Is there anything you would change about how it works today?"),
      talk("buyer", "Reporting is slow, honestly."),
      talk("caller", "Then 30 minutes will show you whether Fjord does that faster. If not, you have lost half an hour. Fair?"),
      talk("buyer", "Fair. Send me a slot."),
    ] },
  ];
  return (
    <>
      <Chapter n="01" kicker="The argument" title="A security sale is a group sale, so the first meeting should not be a one-person call" lead="Gartner finds that a typical B2B buying group has six to 10 decision makers. One cold call reaches one of them.">
        <Essay paras={[
          "That is why a single enthusiastic contact often cannot buy on their own. The meeting that matters is the one where the people who decide are in the room.",
          "We start with the person you name and ask who else is involved. The first meeting is booked with them, not with someone who has to go and explain it afterwards.",
        ]} photo={{ id: "1181354", alt: "Software engineer standing beside server racks", caption: "Source: Gartner, six to 10 decision makers in a typical B2B buying group." }} />
      </Chapter>
      <Chapter n="02" kicker="The group" title="Who is behind one name" lead="You set the job titles. We ask for the first person by name, then ask who else is involved." tint>
        <BuildGroup variant="group" big={{ n: "6 to 10", label: "decision makers in a typical B2B buying group" }} title="One call, a whole group" line="Each person below is brought in by the one before. The first meeting is booked with more than one of them." src="Gartner, Win more B2B sales deals" srcHref={GARTNER} people={[
          { role: "The security lead", text: "Owns the problem every day and has the most to say.", tag: "We call this person first" },
          { role: "The infrastructure lead", text: "Knows how the setup works and what a change would touch.", tag: "Asked for by the first contact" },
          { role: "The CISO or IT director", text: "Signs off on risk and on the vendor.", tag: "Invited to the meeting" },
          { role: "Finance", text: "Cares about price and contract terms.", tag: "Joins when there is something to price" },
          { role: "Procurement", text: "Runs the vendor checks and the paperwork.", tag: "Joins later" },
          { role: "Legal or compliance", text: "Reads the data and security terms.", tag: "Joins later" },
        ]} />
      </Chapter>
      <Chapter n="03" kicker="The call" title="How we get the group into the first meeting" lead="Three calls with a security buyer. Pick one to listen to." >
        <Conversation head="Calls with a security buyer" sub={SUB} caller={caller} buyer={{ name: "Daan Visser", role: "IT manager, Kade Logistics", initials: "DV" }} foot={FOOT} scenarios={sc} />
      </Chapter>
      <Tail n1="04" photo="6804068" alt="Developers working at desks in an open office" />
    </>
  );
}

export function DeepRecruitment({ extra }: { extra?: ReactNode }) {
  const sc: Scenario[] = [
    { id: "open", tab: "The opening", title: "The opening call", note: "A hiring manager is busy and has heard every agency pitch. We open with their open role and ask one question about it.", turns: [
      talk("caller", "Hi Eva, this is Mila from BeeBlast, calling for Brandt Talent. I saw you are hiring a finance controller. Is that role still open?"),
      talk("buyer", "Yes, since September."),
      talk("caller", "Brandt places finance people in the Netherlands. Would 20 minutes with one of their consultants help while it is open?"),
      talk("buyer", "We have an agency already."),
      talk("caller", "A second view on the same role is common. What would you want that agency to do better?"),
      talk("buyer", "Send fewer, better candidates."),
      talk("caller", "That is exactly the brief Brandt works to. Thursday at 9 or 3?"),
    ] },
    { id: "agency", tab: "We have an agency", title: "Objection: we already have an agency", note: "We never run down the other agency. We ask what is missing and offer a second view on one role.", turns: [
      talk("buyer", "We already use an agency."),
      talk("caller", "That is fine. Is the role filled, or still open?"),
      talk("buyer", "Still open, three months now."),
      talk("caller", "Then a second view on that one role costs you 20 minutes and nothing else. Can I book it?"),
      talk("buyer", "Okay. Friday morning."),
    ] },
    { id: "terms", tab: "Send your terms", title: "Objection: send me your terms", note: "A request for terms often means no time today. We ask what they need to see so the document answers a question and the meeting is the next step.", turns: [
      talk("buyer", "Just send me your terms."),
      talk("caller", "Will do. What do you need to see in them to say yes to a conversation?"),
      talk("buyer", "Fee, and how fast you can start."),
      talk("caller", "Both are easier to explain on the open role itself. Shall we take 20 minutes on it, and the terms come after?"),
      talk("buyer", "Fine. Put it in."),
    ] },
  ];
  return (
    <>
      <Chapter n="01" kicker="The argument" title="Hiring is tight, so clients need you. The pipeline of new clients still has to be built." lead="CBS counted 375 thousand open vacancies in the Netherlands in Q3 2026, and 92 vacancies for every 100 unemployed people.">
        <Essay paras={[
          "Vacancies have eased from 410 thousand in early 2024, but they are still high. Employers with open roles need recruiters, and recruiters need the time to find them.",
          "Founders of recruitment agencies often do the finding themselves, between candidate calls. We make the first call to the hiring manager and book the conversation.",
        ]} photo={{ id: "6804068", alt: "Developers working at desks in an open office", caption: "Source: CBS, labour market Q3 2026." }} />
      </Chapter>
      <Chapter n="02" kicker="The market" title="Open roles are falling, but not fast" lead="Each point is a quarter. The line draws as you scroll." tint>
        <DrawLine title="Open vacancies in the Netherlands" line="Seasonally adjusted, in thousands. From 410 at the start of 2024 to 375 in Q3 2026." unit="thousand" src="CBS table 80474ned, vacancies" srcHref={CBSVACTAB} note="Q3 2026: 92 vacancies for every 100 unemployed people." points={[
          { label: "Q1 2024", value: 410 }, { label: "Q2 2024", value: 402 }, { label: "Q3 2024", value: 398 }, { label: "Q4 2024", value: 402 },
          { label: "Q1 2025", value: 394 }, { label: "Q2 2025", value: 389 }, { label: "Q3 2025", value: 385 }, { label: "Q4 2025", value: 384 },
          { label: "Q1 2026", value: 378 }, { label: "Q2 2026", value: 375 }, { label: "Q3 2026", value: 375 },
        ]} />
      </Chapter>
      <Chapter n="03" kicker="The call" title="How we reach a hiring manager" lead="Three calls with a hiring manager. Pick one to listen to.">
        <Conversation head="Calls with a hiring manager" sub={SUB} caller={caller} buyer={{ name: "Eva Smit", role: "Finance director, Orca Foods", initials: "ES" }} foot={FOOT} scenarios={sc} />
      </Chapter>
      {extra ? <Chapter n="04" kicker="The maths" title="When a placement pays for the calls" tint>{extra}</Chapter> : null}
      <Tail n1={extra ? "05" : "04"} photo="5668863" alt="Interview between a hiring manager and a candidate at a desk" />
    </>
  );
}

export function DeepFacility() {
  const sc: Scenario[] = [
    { id: "open", tab: "The opening", title: "The opening call", note: "A facility manager cares about the site, not our company. We ask about the contract and offer a site walk.", turns: [
      talk("caller", "Hi Pieter, this is Mila from BeeBlast, calling for Helder Cleaning. You look after facilities at Rijnpark Offices, right?"),
      talk("buyer", "I do."),
      talk("caller", "Helder cleans offices between 5 and 30 thousand square metres. When does your current cleaning contract come up for review?"),
      talk("buyer", "Next autumn, I think."),
      talk("caller", "Then a site walk this quarter gives you a quote to compare. Would Wednesday at 10 or Thursday at 2 suit you?"),
      talk("buyer", "Wednesday at 10."),
    ] },
    { id: "supplier", tab: "We have a supplier", title: "Objection: we have a supplier", note: "We ask about the contract date, not the quality of the current supplier. A site walk is a low-cost way to compare.", turns: [
      talk("buyer", "We already have a cleaning supplier."),
      talk("caller", "Good. When does the contract end?"),
      talk("buyer", "October next year."),
      talk("caller", "Then a site walk now gives you a quote months before the decision. It costs you 30 minutes. Fair?"),
      talk("buyer", "Okay, Tuesday."),
    ] },
    { id: "quote", tab: "Send a quote", title: "Objection: just send a quote", note: "A quote without a site visit is a guess. We say so plainly and offer the visit.", turns: [
      talk("buyer", "Send me a quote."),
      talk("caller", "I can, but a quote without seeing the site is a guess. Could Helder walk the site for 30 minutes first?"),
      talk("buyer", "What does that cost?"),
      talk("caller", "Nothing. You get a priced quote for your own floors afterwards. Wednesday at 10?"),
      talk("buyer", "Fine."),
    ] },
  ];
  return (
    <>
      <Chapter n="01" kicker="The argument" title="The sector is growing. The question is who gets the first conversation with the facility manager." lead="Dutch business services turnover rose 7.2% in Q3 2026 compared with a year earlier. Cleaning companies rose 5.4%.">
        <Essay paras={[
          "Growth means more firms are after the same facility managers. A site walk with the right person is how most of these contracts begin.",
          "The hard part is not the quote. It is getting thirty minutes on site with the person who decides. That is the meeting we book.",
        ]} photo={{ id: "38767972", alt: "Worker sweeping the floor of an office", caption: "Source: CBS, business services Q3 2026." }} />
      </Chapter>
      <Chapter n="02" kicker="The market" title="Where cleaning sits in a growing sector" lead="Turnover growth against a year earlier, Q3 2026. The bars grow as you scroll." tint>
        <GrowBars title="Turnover growth, Q3 2026" line="Business services overall grew 7.2%. Cleaning companies grew 5.4%, IT services 3.1%." unit="%" max={8} src="CBS, business services Q3 2026" srcHref={CBSZD} rows={[
          { label: "Business services overall", value: 7.2 }, { label: "Cleaning companies", value: 5.4, mark: true }, { label: "IT services", value: 3.1 },
        ]} />
      </Chapter>
      <Chapter n="03" kicker="The touches" title="It takes eight touches to get a first meeting" lead="RAIN Group's research: it takes an average of eight touchpoints to get an initial meeting with a new prospect.">
        <Touches n={8} title="Eight touches, one meeting" line="We make the touches, so your team does not have to." end="First meeting" src="RAIN Group, touchpoints" srcHref={RAIN8} />
      </Chapter>
      <Chapter n="04" kicker="The call" title="How we get a site walk" lead="Three calls with a facility manager. Pick one to listen to." tint>
        <Conversation head="Calls with a facility manager" sub={SUB} caller={caller} buyer={{ name: "Pieter Mol", role: "Facility manager, Rijnpark Offices", initials: "PM" }} foot={FOOT} scenarios={sc} />
      </Chapter>
      <Tail n1="05" photo="32588555" alt="Technician servicing an air conditioning unit" />
    </>
  );
}

export function DeepIndustrial() {
  const sc: Scenario[] = [
    { id: "open", tab: "The opening", title: "The opening call", note: "A plant manager hears a lot of software pitches. We name their problem in their words and ask for a short look at their own line.", turns: [
      talk("caller", "Hi Marloes, this is Mila from BeeBlast, calling for Kiln Software. You run operations at Veldhoven Components, is that right?"),
      talk("buyer", "I do."),
      talk("caller", "Kiln shows plants which machines will stop before they do. Is unplanned downtime something you track today?"),
      talk("buyer", "In a spreadsheet, yes."),
      talk("caller", "Then 30 minutes on one of your lines with Kiln's engineer is worth a look. Shall I invite your IT lead as well?"),
      talk("buyer", "Yes, he'll want to see the data side."),
    ] },
    { id: "it", tab: "Ask IT", title: "Objection: you need to talk to IT", note: "A pointer to IT is a lead. We ask for the name and book the first meeting with both of them in it.", turns: [
      talk("buyer", "That's an IT decision."),
      talk("caller", "Understood. Who in IT looks at this sort of thing?"),
      talk("buyer", "Jeroen. I'll copy him in."),
      talk("caller", "Then I will book 30 minutes with both of you, so Jeroen sees the data side and you see the line. Thursday at 11?"),
      talk("buyer", "Fine."),
    ] },
    { id: "budget", tab: "No budget", title: "Objection: no budget this year", note: "Later is often a real answer. We ask when budgets are set and book a first look before then.", turns: [
      talk("buyer", "There's no budget this year."),
      talk("caller", "Understood. When is next year's budget set?"),
      talk("buyer", "November."),
      talk("caller", "Then a first look in September lets you decide before the budget closes. Shall I book it?"),
      talk("buyer", "Okay, early September."),
    ] },
  ];
  return (
    <>
      <Chapter n="01" kicker="The argument" title="An industrial software sale needs operations, IT and finance. The first meeting should not have only one of them." lead="Gartner finds that a typical B2B buying group has six to 10 decision makers. In a plant, three of them carry the sale.">
        <Essay paras={[
          "Operations feels the problem on the line. IT decides whether the software can touch the plant network. Finance decides whether it is worth the money.",
          "We call the first person you name and ask who else should see it. The first meeting is booked with that group in the room.",
        ]} photo={{ id: "32845694", alt: "Engineer holding a tablet inside an industrial hall", caption: "Source: Gartner, six to 10 decision makers in a typical B2B buying group." }} />
      </Chapter>
      <Chapter n="02" kicker="The chain" title="Three yeses in one plant" lead="The chain builds as you scroll. Each step is the person the first contact brings in." tint>
        <BuildGroup variant="chain" title="Who has to agree" line="Each of these roles is asked for by name on the first call." src="Gartner, Win more B2B sales deals" srcHref={GARTNER} people={[
          { role: "Operations", text: "Sees the downtime, the scrap and the waiting. The problem starts here.", tag: "We call this person first" },
          { role: "IT", text: "Decides if the software can reach the plant systems and who looks after it.", tag: "Brought in by operations" },
          { role: "Finance", text: "Decides whether the case is worth the budget.", tag: "Joins when there is a number" },
        ]} />
      </Chapter>
      <Chapter n="03" kicker="The market" title="Industry is busy, which is when plants buy tools" lead="Dutch industrial turnover grew 9.4% in Q3 2026 against a year earlier. The bars grow as you scroll.">
        <GrowBars title="Industrial turnover, Q3 2026" line="Compared with a year earlier. Domestic turnover led, foreign turnover followed, and selling prices rose 6.8%." unit="%" max={11} src="CBS, industry turnover Q3 2026" srcHref={CBSIND} rows={[
          { label: "Domestic turnover", value: 10.2 }, { label: "Total industry", value: 9.4, mark: true }, { label: "Foreign turnover", value: 8.9 }, { label: "Selling prices", value: 6.8 },
        ]} />
      </Chapter>
      <Chapter n="04" kicker="The call" title="How we get operations and IT in one meeting" lead="Three calls with a plant manager. Pick one to listen to." tint>
        <Conversation head="Calls with a plant manager" sub={SUB} caller={caller} buyer={{ name: "Marloes Janssen", role: "Operations manager, Veldhoven Components", initials: "MJ" }} foot={FOOT} scenarios={sc} />
      </Chapter>
      <Tail n1="05" photo="3856116" alt="Worker checking a tablet in a workshop" />
    </>
  );
}

export function DeepAdvisory() {
  const sc: Scenario[] = [
    { id: "open", tab: "The opening", title: "The opening call", note: "Measured and respectful. We say what the firm does for owner-managed companies and ask whether the topic is on the partner's desk.", turns: [
      talk("caller", "Hi Karin, this is Mila from BeeBlast, calling for Lindqvist Advisory. We work with owner-managed companies on succession planning. Is this a good moment?"),
      talk("buyer", "Briefly."),
      talk("caller", "Is succession something you are thinking about for your own company in the next few years?"),
      talk("buyer", "It has come up."),
      talk("caller", "Then a short conversation with one of Lindqvist's partners could be useful. Would 30 minutes next week suit you?"),
      talk("buyer", "Tuesday afternoon."),
    ] },
    { id: "referral", tab: "We use referrals", title: "Objection: we only work through referrals", note: "We are not asking the firm to change how it grows. The call is for the owner, not about the firm's own sales.", turns: [
      talk("buyer", "I only speak to people I know."),
      talk("caller", "That is fair. This is a call about your company, not a sales pitch for a service. Is succession a topic for you?"),
      talk("buyer", "Eventually."),
      talk("caller", "Then I suggest a first conversation with a partner who can tell you what others in your position did. No obligation. Thursday?"),
      talk("buyer", "Okay."),
    ] },
    { id: "cold", tab: "Not by phone", title: "Objection: I do not take cold calls", note: "We acknowledge it and say how we work. We do not argue, and a clear no is respected.", turns: [
      talk("buyer", "I don't take cold calls."),
      talk("caller", "I understand, and I will be short. Could I send a two-line email instead, so you can decide in your own time?"),
      talk("buyer", "If it's short."),
      talk("caller", "It will be. If it is of interest, a partner can call you at a time you choose."),
      talk("buyer", "Go ahead."),
    ] },
  ];
  return (
    <>
      <Chapter n="01" kicker="The argument" title="Partners cannot spend eight touches on a prospect. Someone has to." lead="RAIN Group's research found an average of eight touchpoints to get an initial meeting with a new prospect. 82% of buyers accept meetings with sellers who reach out.">
        <Essay paras={[
          "Most partners at an advisory firm do the first touch and stop when work gets busy. The meeting never happens, not because the owner said no.",
          "We make the touches in the tone of your firm, you approve every line, and a partner joins only when there is a real meeting.",
        ]} photo={{ id: "10041247", alt: "Partner and a client talking at a conference table", caption: "Source: RAIN Group, touchpoints and buyer meetings." }} />
      </Chapter>
      <Chapter n="02" kicker="The sequence" title="Eight touches before the first meeting" lead="The sequence builds as you scroll." tint>
        <Touches n={8} title="From first touch to first meeting" line="An average of eight touchpoints to get an initial meeting with a new prospect." end="First meeting" src="RAIN Group, touchpoints" srcHref={RAIN8} />
        <div style={{ marginTop: 40 }}><Quote text="82% of buyers accept meetings with sellers who reach out to them." by="RAIN Group" src={{ label: "RAIN Group, sales statistics", href: RAIN82 }} /></div>
      </Chapter>
      <Chapter n="03" kicker="The call" title="How we speak for your firm" lead="Three calls with an owner-manager. Pick one to listen to.">
        <Conversation head="Calls with an owner-manager" sub={SUB} caller={caller} buyer={{ name: "Karin de Boer", role: "Owner, De Boer Techniek", initials: "KB" }} foot={FOOT} scenarios={sc} />
      </Chapter>
      <Tail n1="04" photo="36729965" alt="Consultant meeting with two clients in a bright room" />
    </>
  );
}
