import AnalyticsDashboard from "@/components/admin/AnalyticsDashboard";
import { getSession } from "@/server/auth";

export default async function AnalyticsPage() {
  const session = await getSession();
  // Deleting data is limited to the super admin (the API enforces this too).
  return <AnalyticsDashboard canDelete={session?.role === "superadmin"} />;
}
