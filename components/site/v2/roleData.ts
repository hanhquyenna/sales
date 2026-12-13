/* How each role uses BeeBlast, per use-case page. Facts only from the BeeBlast knowledge base and the pricing page:
   you bring the list, who you want to meet and your rules; you approve the rules, call script and list before we
   start; we call, book into your calendar, check each meeting against your rules and report back; you hold the
   meetings. Reporting format, timing of results and meeting length are not promised.
   Photos: Pexels, see CREDITS.md. */

export type Photo = { id: string; alt: string };
export type Role = { name: string; photo: Photo; pain: string; hand: string; we: string; calendar: string; next: string; worked: string; plan: string };
export type RoleData = { hero: Photo; heroPos?: string; rolesTitle: string; rolesLine: string; roles: Role[]; buyer?: Photo };

const SUB = "Subscription from €699 a month, so meetings arrive every week.";
const FLEX = "Flex at €45 per calling hour. Start with a few hours.";
const HELD = "Pay per held meeting at €288. You pay when the prospect joins and the meeting fits your rules.";

export const ROLE_DATA: Record<string, RoleData> = {
  "saas-sales-teams": {
    hero: { id: "10376033", alt: "Sales rep on a phone call at a desk next to a bright office window" }, heroPos: "50% 40%",
    rolesTitle: "How each role uses BeeBlast", rolesLine: "From the rep on the phone to the head of sales.",
    roles: [
      { name: "Sales rep", photo: { id: "3760263", alt: "Smiling salesman on a phone call with a laptop in a bright office" },
        pain: "You want to talk to buyers, but half your week goes to dialling.",
        hand: "Your lead list and who counts as a good prospect.", we: "We make the first calls and book the buyers who agree to talk.",
        calendar: "A slot with a name, a company and a time.", next: "You prepare, hold the meeting and show the product.",
        worked: "Your week is full of meetings with the right people.", plan: SUB },
      { name: "Sales manager", photo: { id: "8133865", alt: "Sales manager in a suit talking with two colleagues around a laptop" },
        pain: "Your reps are stretched and the calendar is uneven.",
        hand: "The rules for a good meeting, the call script to approve and the list.", we: "We call, check every meeting against your rules and report back.",
        calendar: "Meetings booked into the calendar you give us access to.", next: "You assign each meeting to a rep and coach the first conversation.",
        worked: "Reps spend their time in meetings that fit the rules you set.", plan: SUB },
      { name: "Head of sales", photo: { id: "7651734", alt: "Sales team looking at a laptop with charts at a shared table" },
        pain: "You need steady pipeline without hiring and training callers.",
        hand: "Your ideal customer profile, target job titles and qualification criteria in writing.", we: "We call every week on the plan you choose and check each meeting.",
        calendar: "Booked meetings you can see before they happen.", next: "You decide where your team spends the meetings and when to add volume.",
        worked: "The meetings you hold match the buyers you named.", plan: "Start on Flex at €45 per calling hour, then move to a Subscription of €699, €1,299 or €2,399 a month." },
    ],
  },
  "security-software-teams": {
    hero: { id: "7644158", alt: "Colleagues on a video call around a table in a bright office" }, heroPos: "50% 40%",
    rolesTitle: "How each role uses BeeBlast", rolesLine: "Test the list first, then decide.",
    roles: [
      { name: "Head of sales", photo: { id: "7821671", alt: "Head of sales going through a document with a client at a table" },
        pain: "You do not know yet if your list will book meetings.",
        hand: "The list, the titles you want and what a good meeting is.", we: "We call for the hours you pick and check every meeting.",
        calendar: "Meetings from your own list, before you commit to more.", next: "You hold the meetings and look at who showed up.",
        worked: "A few hours of calling give you meetings you would have taken yourself.", plan: FLEX },
      { name: "Sales engineer", photo: { id: "7888673", alt: "Two colleagues reviewing a laptop together at a desk" },
        pain: "You are pulled into calls that never fit your product.",
        hand: "A plain description of who your product is for.", we: "We ask for IT leaders and security leads and book the ones who fit.",
        calendar: "A meeting with the right technical buyer.", next: "You join, answer the technical questions and show the product.",
        worked: "You spend your time with buyers who own the problem.", plan: FLEX },
      { name: "Founder", photo: { id: "8374251", alt: "Founder at a desk working on a laptop in a light office" },
        pain: "You do the selling yourself and cannot also run a calling team.",
        hand: "Your offer in a few lines and the companies you want.", we: "We approve the script with you, then call and book.",
        calendar: "Meetings in your own calendar.", next: "You take the meetings yourself and decide what comes next.",
        worked: "You see the meetings first, then decide whether to move to a monthly plan.", plan: "Flex at €45 per calling hour. A Subscription starts at €699 a month." },
    ],
  },
  "advisory-firms": {
    hero: { id: "7642130", alt: "Three people in a meeting with a consultant at a table" }, heroPos: "50% 28%",
    rolesTitle: "How each role uses BeeBlast", rolesLine: "From the partner to the business developer.",
    roles: [
      { name: "Partner", photo: { id: "10041247", alt: "Partner and a client talking at a conference table" },
        pain: "You have no time to prospect, but the pipeline still has to fill.",
        hand: "The kind of client you want and what makes a meeting worth your hour.", we: "We call under the BeeBlast name with a script you approve.",
        calendar: "A short intro with a decision maker.", next: "You take the intro and start the conversation.",
        worked: "Only meetings that fit your rules reach your calendar.", plan: HELD },
      { name: "Business developer", photo: { id: "7971724", alt: "Business developer on a phone call with a laptop open" },
        pain: "Outreach that sounds generic does not fit an advisory firm.",
        hand: "The list, the titles and the points your firm wants to raise.", we: "We call from that brief and check every meeting against your rules.",
        calendar: "Meetings booked into your calendar, ready for follow-up.", next: "You prepare the partner and follow up after the meeting.",
        worked: "The people you meet are the people you named.", plan: HELD },
      { name: "Managing director", photo: { id: "36729965", alt: "Consultant meeting with two clients in a bright room" },
        pain: "A clumsy pitch in your firm's name costs more than a missed meeting.",
        hand: "Approval of the rules, the call script and the list.", we: "We do not start calling until you have approved them.",
        calendar: "Meetings you can see before they happen.", next: "You decide who in the firm takes each meeting.",
        worked: "You pay only for meetings that are held. Not held, not charged.", plan: HELD },
    ],
  },
  "facility-services-firms": {
    hero: { id: "8428095", alt: "Managing director in a suit holding a tablet in a bright office" }, heroPos: "50% 35%",
    rolesTitle: "How each role uses BeeBlast", rolesLine: "From the sales manager to the managing director.",
    roles: [
      { name: "Sales manager", photo: { id: "8117474", alt: "Colleagues planning together at a table in an office" },
        pain: "Your team spends more time dialling than quoting.",
        hand: "The areas you serve and the facility managers you want to meet.", we: "We call the list and book meetings into your calendar.",
        calendar: "A meeting with the person who chooses the partner.", next: "You send the right person to the meeting and prepare the quote.",
        worked: "More of your week goes into meetings and quotes.", plan: HELD },
      { name: "Account manager", photo: { id: "6592405", alt: "Account manager and a colleague working at a shared desk" },
        pain: "New conversations dry up when you are busy with current clients.",
        hand: "What you sell and the rules for a good meeting.", we: "We check every meeting against those rules before it reaches you.",
        calendar: "Booked meetings with new buyers.", next: "You hold the meeting and take it forward.",
        worked: "You walk into meetings with buyers who fit.", plan: HELD },
      { name: "Managing director", photo: { id: "6016370", alt: "Two colleagues talking at a desk in an office" },
        pain: "You want a cost per meeting you can plan with.",
        hand: "Approval of the script, the rules and the list.", we: "We bill per held meeting, not per booked one.",
        calendar: "Meetings you can see in advance.", next: "You decide how many meetings your team can handle.",
        worked: "A booked meeting that is not held costs €0.", plan: HELD },
    ],
  },
  "industrial-software-companies": {
    hero: { id: "5325045", alt: "Two colleagues working on a laptop in a light workspace" }, heroPos: "50% 40%",
    rolesTitle: "How each role uses BeeBlast", rolesLine: "From the sales engineer to the managing director.",
    buyer: { id: "32845694", alt: "Engineer holding a tablet inside an industrial hall" },
    roles: [
      { name: "Sales engineer", photo: { id: "8062282", alt: "Two colleagues with laptops at a white table" },
        pain: "Your time should go to walkthroughs, not to finding the right plant.",
        hand: "The industries and job titles that need your software.", we: "We call operations directors and engineering leads and book the fit.",
        calendar: "A meeting with a buyer who knows the process.", next: "You run the walkthrough and answer the technical questions.",
        worked: "The buyers on the call work with the process your software covers.", plan: FLEX },
      { name: "Sales manager", photo: { id: "5256817", alt: "Sales team looking at a laptop screen in a meeting" },
        pain: "Your market is small and every contact matters.",
        hand: "The list, the rules and an approved script.", we: "We call only the companies you chose, in the way you approved.",
        calendar: "Meetings booked into your calendar.", next: "You assign the meeting and prepare the team.",
        worked: "No contact on your list is called in a way you did not approve.", plan: "Flex at €45 per calling hour for a small list, then a Subscription from €699 a month." },
      { name: "Managing director", photo: { id: "7651811", alt: "People working together around a table with laptops" },
        pain: "You cannot afford to burn the few buyers in your market.",
        hand: "Approval of who we call and what we say.", we: "We start calling only after you approve.",
        calendar: "Meetings you can see before they happen.", next: "You decide which meetings you or your team take.",
        worked: "The meetings match the buyers you named.", plan: "Start on Flex, then move to a Subscription for steady calls." },
    ],
  },
  "recruitment-agency-founders": {
    hero: { id: "5439438", alt: "Recruiter in conversation during an interview" }, heroPos: "50% 35%",
    rolesTitle: "How each role uses BeeBlast", rolesLine: "From the founder to the team lead.",
    roles: [
      { name: "Founder", photo: { id: "3756681", alt: "Founder typing on a laptop in a bright office" },
        pain: "Business development stops when you are busy placing.",
        hand: "The sectors you recruit for and the hiring managers you want.", we: "We call them and book meetings into your calendar.",
        calendar: "A hiring manager who agreed to talk to you.", next: "You take the meeting and talk about the open role.",
        worked: "The meeting is held and fits your rules, and only then you pay.", plan: HELD },
      { name: "Business development consultant", photo: { id: "5685959", alt: "Business development consultant on a phone call at a desk" },
        pain: "Hiring managers with an open role are only reachable by phone.",
        hand: "Your target roles, sectors and regions.", we: "We start the call with the open role, in a script you approve.",
        calendar: "Booked intros with hiring managers.", next: "You hold the intro and agree the next step.",
        worked: "You meet the people who own the role.", plan: HELD },
      { name: "Team lead", photo: { id: "5668863", alt: "Interview between a hiring manager and a candidate at a desk" },
        pain: "Your recruiters should work open roles, not chase first meetings.",
        hand: "The rules for a good client meeting.", we: "We check each meeting against those rules.",
        calendar: "Meetings in the calendar your team uses.", next: "You give each meeting to the right recruiter.",
        worked: "Your team spends its time with clients who have roles to fill.", plan: HELD },
    ],
  },
};
