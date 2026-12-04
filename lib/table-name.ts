// Display name for a table. Older test copies were saved as
// "<name> (Sandbox)"; customers see "(test copy)" instead.
export function tableDisplayName(name: string): string {
  return String(name ?? "").replace(/\s*\(Sandbox\)\s*$/i, " (test copy)");
}
