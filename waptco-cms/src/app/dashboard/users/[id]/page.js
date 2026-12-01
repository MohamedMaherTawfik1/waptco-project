import AdminEditClient from "@/components/dashboard/users/AdminEditClient";

export function generateStaticParams() {
  return [{ id: "edit" }];
}

export default function EditAdminPage() {
  return <AdminEditClient />;
}
