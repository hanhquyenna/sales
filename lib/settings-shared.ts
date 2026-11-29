// Pure helpers shared by the settings server code and client components
// (no prisma / auth imports, safe to bundle into the browser).

export const MEMBER_ROLES = ["Admin", "Editor", "Sales Rep"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export interface TeamMember {
  id: string; // "owner" for the workspace owner row, Member.id otherwise
  name: string;
  email: string;
  role: string;
  status: string; // Active | Pending
  isOwner: boolean;
  isSelf: boolean;
  avatarData: string | null;
}

export function initialsOf(name: string): string {
  const words = name.replace(/['’]/g, "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function isEmail(s: string): boolean {
  return EMAIL_RE.test(s);
}

export function extractEmails(text: string): string[] {
  const found = text.match(/[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+/g) ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const e of found) {
    const lower = e.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      out.push(lower);
    }
  }
  return out;
}
