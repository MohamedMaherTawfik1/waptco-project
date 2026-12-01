import { Suspense } from "react";
import AdminEditClient from "@/components/dashboard/users/AdminEditClient";

export function generateStaticParams() {
  return [{ id: "edit" }];
}

export default function EditAdminPage() {
  return (
    <Suspense fallback={<div className="empty py-5">Loading administrator details...</div>}>
      <AdminEditClient />
    </Suspense>
  );
}
