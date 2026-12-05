export const navMenu = [
  { id: "home", label: "Home", links: [{ label: "Home", href: "/app" }] },
  {
    id: "find",
    label: "Find leads",
    links: [
      { label: "Companies", href: "/app/find/companies" },
      { label: "People", href: "/app/find/people" },
      { label: "Jobs", href: "/app/find/companies?variant=jobs" },
      { label: "Local businesses", href: "/app/find/companies?variant=local" },
      { label: "Company lookalikes", href: "/app/find/companies?variant=lookalikes" },
      { label: "Import a CSV", href: "/app/import" },
    ],
  },
  {
    id: "leads",
    label: "Leads",
    links: [
      { label: "People", href: "/app/people" },
      { label: "Companies", href: "/app/companies" },
      { label: "Lists", href: "/app/tables" },
    ],
  },
  {
    id: "nurture",
    label: "Nurture",
    links: [
      { label: "Calls", href: "/app/calls" },
      { label: "Follow-ups", href: "/app/tasks" },
      { label: "Conversations", href: "/app/conversations" },
    ],
  },
  {
    id: "orders",
    label: "Meetings",
    links: [
      { label: "Upcoming", href: "/app/orders" },
      { label: "Book meetings", href: "/app/upgrade-orders" },
    ],
  },
  {
    id: "setup",
    label: "Setup",
    links: [
      { label: "Knowledge Hub", href: "/app/knowledge-hub" },
      { label: "Fit score", href: "/app/knowledge-hub/icp" },
      { label: "Pipeline and follow-ups", href: "/app/knowledge-hub/follow-ups" },
      { label: "Call guide", href: "/app/knowledge-hub/call-guide" },
      { label: "Integrations", href: "/app/settings/connections" },
      { label: "Calendar", href: "/app/settings/calendar" },
    ],
  },
  { id: "settings", label: "Settings", links: [{ label: "Settings", href: "/app/settings" }] },
] as const;

export type NavSection = (typeof navMenu)[number];
export type NavFlyout = Exclude<NavSection, { id: "home" | "settings" }>;

export function canHoverNavGroup(rail: boolean, wideSidebar: boolean, pointerType: string) {
  return !rail && wideSidebar && pointerType === "mouse";
}

function matchesPath(pathname: string, path: string) {
  return pathname === path || (path !== "/app" && pathname.startsWith(path + "/"));
}

export function activeGroup(pathname: string): NavSection["id"] | undefined {
  // Setup's specific settings pages come before the general Settings match.
  return navMenu.find(({ links }) =>
    links.some(({ href }) => matchesPath(pathname, href.split("?")[0])),
  )?.id;
}

export function activeMenuHref(section: NavSection, pathname: string, variant: string | null) {
  let activeHref: string | undefined;
  let activePathLength = 0;
  for (const { href } of section.links) {
    const [path, query] = href.split("?");
    if (!matchesPath(pathname, path)) continue;
    const matchesVariant = query !== undefined && new URLSearchParams(query).get("variant") === variant;
    if (query !== undefined && !matchesVariant) continue;
    if (path.length > activePathLength || (path.length === activePathLength && matchesVariant)) {
      activeHref = href;
      activePathLength = path.length;
    }
  }
  return activeHref;
}
