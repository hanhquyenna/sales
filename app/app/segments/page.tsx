import { redirect } from "next/navigation";

// AUD-287 Slice 2: Segments is dead — it was the Find-built tables
// re-listed under a second name. Its only honest destination is the
// store itself; tables live in Home/workbooks.
export default function SegmentsPage() {
  redirect("/app/people");
}
