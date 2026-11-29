import { redirect } from "next/navigation";

// /app/tables has no page of its own - the tables live on the app home.
export default function TablesIndex() {
  redirect("/app");
}
