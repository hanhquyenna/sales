import type { ReactNode } from "react";
import { Article, Prose, Split, StatTiles, Bars, Ring, Quote, Stack, Gallery } from "./Viz";
import type { Src } from "./Viz";
import Calculator from "./Calculator";
import DeepSaas from "./DeepSaas";
import { DeepSecurity, DeepRecruitment, DeepFacility, DeepIndustrial, DeepAdvisory } from "./DeepPages";
import { ROLE_DATA } from "../roleData";
import { USE_CASES } from "../useCaseData";

/* Editorial body of each use-case page. Every page is composed from the same shared blocks (Viz.tsx,
   Calculator.tsx); only the story, data and order differ. Outside figures were read on the linked page
   on 13 Dec 2026. Calculator defaults are visitor assumptions, not BeeBlast results. */

const S: Record<string, Src> = {
  salesforce: { label: "Salesforce, State of Sales 2026", href: "https://www.salesforce.com/news/stories/state-of-sales-report-announcement-2026/" },
  gartner: { label: "Gartner, The New B2B Buying Journey", href: "https://emt.gartnerweb.com/ngw/globalassets/en/sales-service/documents/trends/win-more-b2b-sales-deals.pdf" },
  rain8: { label: "RAIN Group, touchpoints research", href: "https://www.rainsalestraining.com/blog/how-many-touchpoints-does-it-take-to-make-a-sale" },
  rain82: { label: "RAIN Group, sales statistics", href: "https://www.rainsalestraining.com/blog/114-essential-sales-statistics-to-improve-performance" },
  isc2: { label: "ISC2 Cybersecurity Workforce Study 2024", href: "https://www.isc2.org/Insights/2024/10/ISC2-Workforce-Study-AI-Growth-Opportunity" },
  cbsvac: { label: "CBS, labour market Q3 2026", href: "https://www.cbs.nl/nl-nl/nieuws/2026/44/krapte-op-de-arbeidsmarkt-neemt-iets-af" },
  bridge: { label: "The Bridge Group, SDR report 2025", href: "https://www.bridgegroupinc.com/research/2025-sdr-models-metrics-report-the-bridge-group" },
  cbszd: { label: "CBS, business services Q3 2026", href: "https://www.cbs.nl/nl-nl/nieuws/2026/50/zakelijke-dienstverlening-zet-7-2-procent-meer-om-in-derde-kwartaal" },
  cbsind: { label: "CBS, industry turnover Q3 2026", href: "https://www.cbs.nl/nl-nl/nieuws/2026/47/omzet-industrie-9-4-procent-hoger-in-het-derde-kwartaal" },
};

function Roles({ slug, title, line }: { slug: string; title: string; line: string }) {
  const R = ROLE_DATA[slug];
  return (
    <Article title={title}>
      <p className="bb-lead bb-uc-line">{line}</p>
      <div className="bb-roles3">
        {R.roles.map((r) => (
          <article key={r.name} className="bb-card bb-role3">
            <figure className="bb-photo"><img src={"/art/roles/" + r.photo.id + "-1200.webp"} srcSet={"/art/roles/" + r.photo.id + "-600.webp 600w, /art/roles/" + r.photo.id + "-1200.webp 1200w"} sizes="(min-width: 900px) 400px, 100vw" alt={r.photo.alt} width={1200} height={800} loading="lazy" decoding="async" /></figure>
            <div className="bb-role3-body">
              <h3 className="bb-title">{r.name}</h3>
              <p className="bb-body">{r.pain}</p>
              <dl>
                <div><dt className="bb-label">You hand us</dt><dd className="bb-body">{r.hand}</dd></div>
                <div><dt className="bb-label">You do next</dt><dd className="bb-body">{r.next}</dd></div>
                <div><dt className="bb-label">It worked when</dt><dd className="bb-body">{r.worked}</dd></div>
              </dl>
            </div>
          </article>
        ))}
      </div>
    </Article>
  );
}

function Call({ slug, title }: { slug: string; title: string }) {
  const d = USE_CASES.find((u) => u.slug === slug)!;
  return (
    <Article title={title} tint>
      <Split
        left={<><p className="bb-lead">{d.call.line}</p><p className="bb-uc-note bb-strong" style={{ marginTop: 16 }}><svg aria-hidden="true" className="bb-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg><span>{d.call.note}</span></p></>}
        right={<div className="bb-uc-script">{d.call.opener.map((o, i) => (<div key={i} className="bb-uc-bubble"><span className="bb-label">{o.from}, to {o.to}</span><p className="bb-body">{o.text}</p></div>))}</div>}
      />
    </Article>
  );
}

const CALC_LINE = "Move the sliders to your own numbers. The defaults are only a starting point.";

const BODIES: Record<string, (extra?: ReactNode) => ReactNode> = {
  "saas-sales-teams": () => (
    <>
      <Article eyebrow="The selling time problem" title="Most of a SaaS seller's week is not selling">
        <Split
          left={<Prose paras={["SaaS teams hire account executives to run product walkthroughs and close. In practice a large share of the week goes to research, admin and chasing first conversations.", "Salesforce's 2026 survey puts the average seller at 40% of their time selling. The rest is the work around it.", "Booking the first meeting is the part you can hand off without handing off the sale."]} />}
          right={<Ring value={40} label="Share of time the average seller spends selling" src={S.salesforce} />}
        />
      </Article>
      <Article eyebrow="Building it in house" title="An SDR team takes months before it books" tint>
        <Prose paras={["The usual answer is to hire sales development reps. The Bridge Group's 2025 report gives a sense of the ramp and the pressure on that role."]} />
        <StatTiles items={[
          { value: "3.0 mo", label: "Average SDR ramp time", src: S.bridge },
          { value: "60%", label: "SDRs at quota, the lowest on record", src: S.bridge },
          { value: "17%", label: "Of a B2B buyer's purchase time spent with potential suppliers", src: S.gartner },
        ]} />
        <Quote text="When B2B buyers are considering a purchase, they spend only 17% of that time meeting with potential suppliers." by="Gartner" src={S.gartner} />
      </Article>
      <Roles slug="saas-sales-teams" title="Who on a SaaS team uses BeeBlast" line="The rep, the manager and the head of sales each get something different." />
      <Article eyebrow="Run your own numbers" title="What a held meeting costs on each plan">
        <p className="bb-lead bb-uc-line">{CALC_LINE}</p>
        <Calculator start={{ cph: 15, conv: 15, book: 10, held: 80 }} focus="Growth" />
      </Article>
      <Article eyebrow="Your stack stays" title="The tools your team already runs" tint>
        <p className="bb-lead bb-uc-line">We do not replace your CRM or your call tools.</p>
        <Stack line="Meetings arrive as calendar invites in Google Calendar or Outlook. You log them where you always do." tools={[{ id: "hubspot", job: "CRM" }, { id: "salesforce", job: "CRM" }, { id: "slack", job: "Team chat" }, { id: "gmail", job: "Email" }, { id: "zoom", job: "Video calls" }, { id: "notion", job: "Playbooks" }]} />
      </Article>
      <Call slug="saas-sales-teams" title="How the first call starts" />
    </>
  ),
  "security-software-teams": () => (
    <>
      <Article eyebrow="Who you are calling" title="Security buyers are short-staffed and wary">
        <Prose paras={["The people who buy security software are often the same people keeping the lights on. ISC2's 2024 workforce study shows how stretched those teams are.", "A cold call to them has to be short, specific and worth their time. A vague pitch gets ignored."]} />
        <div className="bb-art-split">
          <Bars title="Security teams reporting each problem in 2024" unit="%" max={100} src={S.isc2} rows={[{ label: "Skills gaps on the team", value: 90, mark: true }, { label: "A staffing shortage this year", value: 67 }]} />
          <StatTiles items={[{ value: "6 to 10", label: "Decision makers in the median B2B buying group", src: S.gartner }]} />
        </div>
      </Article>
      <Article eyebrow="Why test first" title="Find out if your list books before you commit" tint>
        <Split rev
          left={<Prose paras={["With several people involved in each decision, one meeting rarely closes a deal. What you need first is proof that your list produces conversations with the right people.", "Flex lets you buy a few calling hours, see the meetings, and then decide."]} />}
          right={<Gallery photos={[{ id: "1181354", alt: "IT engineer with a laptop next to server racks" }]} />}
        />
      </Article>
      <Article eyebrow="Run your own numbers" title="What a held meeting could cost on Flex">
        <p className="bb-lead bb-uc-line">{CALC_LINE}</p>
        <Calculator start={{ cph: 12, conv: 10, book: 10, held: 75 }} focus="Flex" />
      </Article>
      <Roles slug="security-software-teams" title="Who on a security vendor team uses BeeBlast" line="The head of sales tests, the sales engineer takes the call, the founder decides." />
      <Article eyebrow="Your stack stays" title="The tools your team already runs" tint>
        <p className="bb-lead bb-uc-line">Nothing to install and no access to your systems.</p>
        <Stack line="Meetings arrive as calendar invites in Google Calendar or Outlook. Your tools stay as they are." tools={[{ id: "salesforce", job: "CRM" }, { id: "linkedin", job: "Research" }, { id: "microsoftteams", job: "Meetings" }, { id: "slack", job: "Team chat" }, { id: "zoom", job: "Video calls" }, { id: "gmail", job: "Email" }]} />
      </Article>
      <Call slug="security-software-teams" title="How the first call starts" />
      <Article title="Inside the teams you sell to">
        <Gallery photos={[{ id: "1181335", alt: "Engineer checking a tablet in a server room" }, { id: "6804068", alt: "Developers working at desks in an open office" }, { id: "7888673", alt: "Two colleagues reviewing a laptop together at a desk" }]} />
      </Article>
    </>
  ),
  "recruitment-agency-founders": (extra) => (
    <>
      <Article eyebrow="The Dutch market right now" title="Fewer open roles per job seeker means more competition for clients">
        <Split
          left={<Prose paras={["CBS counted 375 thousand open vacancies in the Netherlands at the end of Q3 2026, almost the same as a quarter earlier.", "For every 100 unemployed people there were 92 vacancies, so the market is a little less tight than before.", "When roles are easier to fill, hiring managers have more agencies to choose from. Getting to them first matters more."]} />}
          right={<StatTiles items={[{ value: "375k", label: "Open vacancies in the Netherlands, end of Q3 2026", src: S.cbsvac }, { value: "92", label: "Vacancies for every 100 unemployed people", src: S.cbsvac }]} />}
        />
      </Article>
      <Article eyebrow="Do buyers take the call" title="Most buyers will meet a seller who reaches out" tint>
        <Quote text="82% of buyers accept meetings with sellers who reach out to them." by="RAIN Group" src={S.rain82} />
        <Prose paras={["The hiring manager with an open role is often reachable only by phone. The call starts with the role, not with your agency."]} />
      </Article>
      <Roles slug="recruitment-agency-founders" title="Who in an agency uses BeeBlast" line="The founder, the business development consultant and the team lead." />
      <Article eyebrow="What a meeting is worth" title="Do the sum with your own numbers">
        <div style={{ marginTop: 32 }}>{extra}</div>
      </Article>
      <Article eyebrow="Your stack stays" title="The tools your agency already runs" tint>
        <p className="bb-lead bb-uc-line">Keep your ATS and your inbox as they are.</p>
        <Stack line="Meetings with hiring managers arrive as calendar invites in Google Calendar or Outlook." tools={[{ id: "linkedin", job: "Sourcing" }, { id: "microsoftoutlook", job: "Email" }, { id: "microsoftteams", job: "Meetings" }, { id: "whatsapp", job: "Messages" }, { id: "gmail", job: "Email" }, { id: "googlemeet", job: "Video calls" }]} />
      </Article>
      <Call slug="recruitment-agency-founders" title="How the first call starts" />
    </>
  ),
  "facility-services-firms": () => (
    <>
      <Article eyebrow="The market" title="Facility services keep growing, and so does the competition">
        <Prose paras={["CBS reports that turnover in Dutch business services rose 7.2% in Q3 2026 compared with a year earlier, with cleaning companies up 5.4%.", "Contracts in this sector are won face to face, often after a site visit. The hard part is getting in front of the facility manager."]} />
        <div className="bb-art-split">
          <Bars title="Turnover change, Q3 2026 vs Q3 2025" unit="%" src={S.cbszd} rows={[{ label: "Business services overall", value: 7.2 }, { label: "Cleaning companies", value: 5.4, mark: true }, { label: "IT services", value: 3.1 }]} />
          <Gallery photos={[{ id: "34516670", alt: "Cleaner with a trolley in an office corridor", tall: true }]} />
        </div>
      </Article>
      <Article eyebrow="Why it takes so many calls" title="It takes several touches to get the first meeting" tint>
        <StatTiles items={[{ value: "8", label: "Average touches to get an initial meeting with a new prospect", src: S.rain8 }, { value: "82%", label: "Buyers who accept meetings with sellers who reach out", src: S.rain82 }]} />
        <Prose paras={["That is a lot of calling for a sales manager who also runs current contracts. Paying per held meeting moves that risk off your desk."]} />
      </Article>
      <Article eyebrow="Run your own numbers" title="Per held meeting or per hour">
        <p className="bb-lead bb-uc-line">{CALC_LINE}</p>
        <Calculator start={{ cph: 15, conv: 20, book: 8, held: 80 }} focus="Pay per held meeting" />
      </Article>
      <Roles slug="facility-services-firms" title="Who in a facility services firm uses BeeBlast" line="Sales manager, account manager and managing director." />
      <Article title="The sites your buyers run" tint>
        <Gallery photos={[{ id: "38767972", alt: "Worker sweeping the floor of an office", tall: true }, { id: "32588555", alt: "Technician servicing an air conditioning unit", tall: true }, { id: "8428095", alt: "Managing director in a suit holding a tablet in a bright office" }]} />
      </Article>
      <Article eyebrow="Your stack stays" title="The tools your team already runs">
        <p className="bb-lead bb-uc-line">No new software for your team.</p>
        <Stack line="Meetings and site visits arrive as calendar invites in Outlook or Google Calendar." tools={[{ id: "microsoftoutlook", job: "Email" }, { id: "microsoftteams", job: "Meetings" }, { id: "microsoftexcel", job: "Quotes" }, { id: "dynamics365", job: "CRM" }, { id: "whatsapp", job: "Site teams" }, { id: "gmail", job: "Email" }]} />
      </Article>
      <Call slug="facility-services-firms" title="How the first call starts" />
    </>
  ),
  "industrial-software-companies": () => (
    <>
      <Article eyebrow="The market" title="Dutch industry is selling more, and buying software to keep up">
        <Split
          left={<Prose paras={["CBS reports that Dutch industrial turnover was 9.4% higher in Q3 2026 than a year earlier. Domestic turnover rose 10.2% and foreign turnover 8.9%.", "Plants that are busy need planning, maintenance and quality software. They also have little time for sales calls."]} />}
          right={<Bars title="Industrial turnover change, Q3 2026 vs Q3 2025" unit="%" src={S.cbsind} rows={[{ label: "Domestic turnover", value: 10.2 }, { label: "Total turnover", value: 9.4, mark: true }, { label: "Foreign turnover", value: 8.9 }, { label: "Selling prices", value: 6.8 }]} />}
        />
      </Article>
      <Article title="On the floor where your buyers work" tint>
        <Gallery photos={[{ id: "32845694", alt: "Engineer holding a tablet inside an industrial hall" }, { id: "36692505", alt: "Engineer with a laptop next to a robot arm in a factory", tall: true }, { id: "3856116", alt: "Worker checking a tablet in a workshop" }]} />
      </Article>
      <Article eyebrow="Who decides" title="Many people sign off on one purchase">
        <StatTiles items={[{ value: "6 to 10", label: "Decision makers in the median B2B buying group", src: S.gartner }, { value: "17%", label: "Of purchase time buyers spend with potential suppliers", src: S.gartner }]} />
        <Quote text="The median B2B buying group involves six to 10 decision makers, each armed with four or five pieces of information they have gathered for themselves." by="Gartner" src={S.gartner} />
      </Article>
      <Roles slug="industrial-software-companies" title="Who in an industrial software company uses BeeBlast" line="The sales engineer, the sales manager and the managing director." />
      <Article eyebrow="Run your own numbers" title="Test a small list on Flex first" tint>
        <p className="bb-lead bb-uc-line">{CALC_LINE}</p>
        <Calculator start={{ cph: 10, conv: 12, book: 10, held: 80 }} focus="Flex" />
      </Article>
      <Article eyebrow="Your stack stays" title="The tools your team already runs">
        <p className="bb-lead bb-uc-line">Your ERP and CRM stay where they are.</p>
        <Stack line="Walkthroughs arrive as calendar invites in Outlook or Google Calendar." tools={[{ id: "sap", job: "ERP" }, { id: "dynamics365", job: "CRM" }, { id: "microsoftteams", job: "Meetings" }, { id: "microsoftoutlook", job: "Email" }, { id: "microsoftexcel", job: "Planning" }, { id: "linkedin", job: "Research" }]} />
      </Article>
      <Call slug="industrial-software-companies" title="How the first call starts" />
    </>
  ),
  "advisory-firms": () => (
    <>
      <Article eyebrow="The market" title="Advisory work is growing, and every firm is pitching for it">
        <Prose paras={["CBS reports that turnover at Dutch management consultancies was 5.4% higher in Q3 2026 than a year earlier. Legal and accountancy firms grew too.", "Growth brings more firms after the same owners and finance directors. A partner's name on a careless call costs more than a missed meeting."]} />
        <div className="bb-art-split">
          <Bars title="Turnover change, Q3 2026 vs Q3 2025" unit="%" src={S.cbszd} rows={[{ label: "Legal services", value: 8.4 }, { label: "Business services overall", value: 7.2 }, { label: "Accountancy", value: 6.1 }, { label: "Management consultancies", value: 5.4, mark: true }]} />
          <Ring value={82} label="Buyers who accept meetings with sellers who reach out" src={S.rain82} />
        </div>
      </Article>
      <Article eyebrow="Tone matters" title="Calls that sound like your firm" tint>
        <Split rev
          left={<Prose paras={["You approve the rules, the call script and the list before we start. Callers work under the BeeBlast name.", "Only meetings that fit your rules reach a partner. You pay per held meeting."]} />}
          right={<Gallery photos={[{ id: "10041247", alt: "Partner and a client talking at a conference table" }]} />}
        />
        <Quote text="It takes an average of 8 touchpoints to get an initial meeting with a new prospect." by="RAIN Group" src={S.rain8} />
      </Article>
      <Call slug="advisory-firms" title="How the first call starts" />
      <Roles slug="advisory-firms" title="Who in an advisory firm uses BeeBlast" line="The partner, the business developer and the managing director." />
      <Article eyebrow="Run your own numbers" title="Per held meeting or per hour" tint>
        <p className="bb-lead bb-uc-line">{CALC_LINE}</p>
        <Calculator start={{ cph: 12, conv: 15, book: 8, held: 85 }} focus="Pay per held meeting" />
      </Article>
      <Article eyebrow="Your stack stays" title="The tools your firm already runs">
        <p className="bb-lead bb-uc-line">Nothing changes in how your partners work.</p>
        <Stack line="Intros arrive as calendar invites in Outlook or Google Calendar." tools={[{ id: "microsoftoutlook", job: "Email" }, { id: "microsoftteams", job: "Meetings" }, { id: "linkedin", job: "Research" }, { id: "hubspot", job: "CRM" }, { id: "zoom", job: "Video calls" }, { id: "calendly", job: "Scheduling" }]} />
      </Article>
    </>
  ),
};

export default function IndustryBody({ slug, extra }: { slug: string; extra?: ReactNode }) {
  if (slug === "saas-sales-teams") return <DeepSaas />;
  if (slug === "security-software-teams") return <DeepSecurity />;
  if (slug === "recruitment-agency-founders") return <DeepRecruitment extra={extra} />;
  if (slug === "facility-services-firms") return <DeepFacility />;
  if (slug === "industrial-software-companies") return <DeepIndustrial />;
  if (slug === "advisory-firms") return <DeepAdvisory />;
  return <>{BODIES[slug](extra)}</>;
}
