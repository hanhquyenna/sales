import { Chapter, Essay, HourCost, Brief, Rules, Steps } from "./Deep";
import Conversation from "./Conversation";

/* SaaS sales teams. One argument: the hour your seller spends cold calling costs about the same as ours,
   but only your seller can run the meeting and close. Hand off the first yes and keep their hours for that.
   Facts about BeeBlast come from the Obsidian knowledge base (packages, onboarding, held meeting rule).
   Names in the call and the invite are illustrative, not customers. */

const INDEED = "https://nl.indeed.com/career/account-executive/salaries";

export default function DeepSaas() {
  return (
    <>
      <Chapter n="01" kicker="The argument" title="Every hour on cold calls is an hour out of a meeting" lead="Most SaaS sellers are hired to run meetings and close. Then a large part of their week goes to finding someone who will take the first meeting.">
        <Essay
          paras={[
            "Cold calling is a skill of its own. It needs volume, a thick skin and a fixed block in the calendar every day. Your seller is good at something else: the second conversation, the product walkthrough, the negotiation.",
            "When the same person does both, the calling slips first. The calendar runs dry, then fills in a rush, and the month ends uneven.",
            "Handing off calling is not about a cheaper hour. As the next part shows, the hour costs about the same. It is about which hours only your seller can do.",
          ]}
          photo={{ id: "3760263", alt: "Salesman on a phone call with a laptop in a bright office", caption: "The first call is a different job from the meeting that follows it." }}
        />
      </Chapter>

      <Chapter n="02" kicker="The cost" title="The hour costs about the same. What it buys does not." lead="Put in your own numbers. The defaults are a starting point, and each one says where it comes from." tint>
        <HourCost
          ours={45}
          oursLabel="An hour of BeeBlast calling"
          oursNote="BeeBlast Flex is €45 per calling hour. Your seller's hour is base pay plus your extra costs, spread over the hours worked in a year."
          inputs={[
            { key: "pay", label: "Base pay a month", unit: "€", min: 2500, max: 9000, step: 50, value: 4162, note: "Default: average base pay for an account executive in the Netherlands, Indeed, December 2026", href: INDEED },
            { key: "extra", label: "Extra employer costs", unit: "%", min: 0, max: 60, step: 1, value: 30, note: "Your estimate: holiday pay, pension, taxes and equipment" },
            { key: "bonus", label: "Bonus and commission a year", unit: "€", min: 0, max: 60000, step: 1000, value: 0, note: "Add it if you pay it on top of base pay" },
            { key: "hours", label: "Hours worked a year", unit: "hours", min: 1200, max: 2000, step: 20, value: 1600, note: "Your estimate, after holidays and sick days" },
            { key: "calling", label: "Hours a week your seller spends calling", unit: "hours", min: 1, max: 30, step: 1, value: 8, note: "Your estimate" },
          ]}
        />
      </Chapter>

      <Chapter n="03" kicker="The call" title="What the first call sounds like" lead="You approve the call before we start. This is how a caller opens with a SaaS buyer, and how three common objections are handled.">
        <Conversation
          head="First call with a head of revenue operations"
          sub="Callers work under the BeeBlast name. You approve every line before the first call."
          caller={{ name: "Tom", role: "BeeBlast caller", initials: "T" }}
          buyer={{ name: "Sanne de Vries", role: "Head of revenue operations, Lumen Freight", initials: "SV" }}
          foot="No pressure lines and no false urgency. When the answer is a clear no, the caller thanks the buyer and ends the call."
          scenarios={[
            { id: "open", tab: "The opening", title: "The opening call", note: "One line on what the product does, then a question about her work. No company history, no list of features.", turns: [
              { who: "caller", text: "Hi Sanne, this is Tom from BeeBlast, calling for Northwind Software. You look after revenue operations at Lumen Freight, is that right?" },
              { who: "buyer", text: "Yes, that's me." },
              { who: "caller", text: "I'll keep it short. Northwind shows software teams which deals are slipping before the quarter ends. Is your forecast still built in spreadsheets?" },
              { who: "buyer", text: "Partly, yes. Every Monday, to be honest." },
              { who: "caller", text: "Then it may be worth 20 minutes with one of Northwind's specialists. Would Thursday at 10 or 2 suit you?" },
              { who: "buyer", text: "Thursday at 10 works." },
            ] },
            { id: "email", tab: "Send me an email", title: "Objection: just send me an email", note: "A request for an email is often a polite exit. Asking what it should answer turns it into a real question, and that question becomes the reason to meet.", turns: [
              { who: "buyer", text: "Can you just send me an email?" },
              { who: "caller", text: "Happy to. So it is useful and not one more email, what should it answer?" },
              { who: "buyer", text: "Whether it works with Salesforce." },
              { who: "caller", text: "That is best shown on your own setup. Shall I book 20 minutes with one of Northwind's specialists instead? Thursday at 10 or 2?" },
              { who: "buyer", text: "Fine, Thursday at 10." },
            ] },
            { id: "tool", tab: "We have a tool", title: "Objection: we already have a tool", note: "We never argue with the current tool. We ask why it was chosen, then offer a short comparison with an easy way out.", turns: [
              { who: "buyer", text: "We already have something for that." },
              { who: "caller", text: "Makes sense. What made you pick it?" },
              { who: "buyer", text: "It came with our CRM." },
              { who: "caller", text: "Then 20 minutes will tell you whether it misses anything. If it doesn't, you have lost 20 minutes. Fair?" },
              { who: "buyer", text: "Fair enough. Send me a time." },
            ] },
            { id: "later", tab: "Call me later", title: "Objection: call me next quarter", note: "Later is often a real answer. We ask what changes then and book the meeting for that moment, not a vague call back.", turns: [
              { who: "buyer", text: "Not now. Call me next quarter." },
              { who: "caller", text: "Of course. So I call at the right moment, what happens next quarter?" },
              { who: "buyer", text: "We set budgets in March." },
              { who: "caller", text: "Then a first conversation in February gives you time to compare before budgets close. Shall I put 20 minutes in the first week of February?" },
              { who: "buyer", text: "Yes, put it in." },
            ] },
          ]}
        />
      </Chapter>

      <Chapter n="04" kicker="The handover" title="What lands in your seller's calendar" lead="The meeting arrives as a calendar invite with the context from the call, so your seller knows why the buyer said yes." tint>
        <Brief
          title="Intro call: Lumen Freight and Northwind Software"
          when="Thursday, 10:00 to 10:20, video call"
          people={["Sanne de Vries, Lumen Freight", "Jasper Bakker, Northwind Software"]}
          rows={[
            { k: "Who", v: "Sanne de Vries, head of revenue operations. Reports to the COO and owns the sales forecast." },
            { k: "Company", v: "Lumen Freight, software for freight planning. About 120 people, based in Utrecht." },
            { k: "Fits your profile", v: "Software company, 50 to 250 people, the Netherlands, revenue operations lead." },
            { k: "Why she agreed", v: "Budgets are set in March and she wants to compare options before then." },
            { k: "What hurts today", v: "The forecast is rebuilt from three spreadsheets every Monday. Her current tool came with the CRM and she is not sure what it misses." },
            { k: "What she wants", v: "To see Northwind on a Salesforce setup like hers, and to keep the call practical." },
            { k: "Next step agreed", v: "20 minute video call with Jasper. Sanne may bring her sales director." },
          ]}
          aside={<>
            <p className="bb-title">Your seller starts at the second conversation</p>
            <p className="bb-body">The first call already found out who she is, why now and what she wants to see. Your seller opens with her problem, not with discovery questions.</p>
            <p className="bb-body">Meetings are booked straight into the calendar you give us access to, as a Google Calendar or Outlook invite.</p>
          </>}
        />
      </Chapter>

      <Chapter n="05" kicker="The rules" title="What counts as a held meeting" lead="You write the rules before we call. We check each meeting against them before it counts.">
        <Rules cols={[
          { title: "You set, in writing", mark: "set", items: ["The type of company you want to meet", "Company size", "Region", "Job titles", "What counts as a qualified meeting for you"] },
          { title: "A meeting counts when", mark: "yes", items: ["The meeting took place and the buyer joined", "The company fits the profile you set", "It meets your written rules for a qualified meeting"] },
          { title: "Not charged on Pay per held meeting", mark: "no", items: ["A meeting that was only booked", "A buyer who does not show up", "A company outside the profile you set"] },
        ]} />
      </Chapter>

      <Chapter n="06" kicker="The start" title="How working with us starts" lead="Nothing goes out before you have approved it." tint>
        <Steps
          photo={{ id: "8133865", alt: "Sales manager in a suit talking with two colleagues around a laptop" }}
          steps={[
            { title: "You choose a plan and sign", text: "Flex by the calling hour, a monthly plan, or pay per held meeting." },
            { title: "You fill in a short form", text: "What you sell, who you want to meet, and your company and contact details." },
            { title: "You approve the rules, the call and the list", text: "Nothing is called before you have said yes to all three." },
            { title: "We choose your caller and agree the hours", text: "The calling hours follow the plan you picked." },
            { title: "We call, book and report back", text: "Meetings go straight into your calendar, and we report back to you." },
          ]}
          foot="When the first meetings land depends on your list and your setup. We do not promise a date."
        />
      </Chapter>
    </>
  );
}
