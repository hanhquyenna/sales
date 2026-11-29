import { redirect } from "next/navigation";

// The orders page lives at /app/orders.
export default function UpgradeOrdersIndex() {
  redirect("/app/orders");
}
