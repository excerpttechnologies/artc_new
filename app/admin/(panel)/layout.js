import AdminShell from "../../../components/admin/AdminShell";
import { getAll } from "../../../lib/db";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }) {
  const [enquiries, applications] = await Promise.all([getAll("enquiries"), getAll("applications")]);
  const unreadCount = enquiries.filter((enquiry) => !enquiry.status || enquiry.status === "New").length;
  const newApplicationCount = applications.filter((application) => !application.status || application.status === "New").length;

  return (
    <AdminShell unreadCount={unreadCount} newApplicationCount={newApplicationCount} adminName={process.env.ADMIN_USERNAME}>
      {children}
    </AdminShell>
  );
}
