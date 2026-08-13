import { redirect } from "next/navigation";
import { DashboardApp } from "@/components/DashboardApp";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSession();

  if (!user) {
    redirect("/login");
  }

  return <DashboardApp user={user} />;
}
