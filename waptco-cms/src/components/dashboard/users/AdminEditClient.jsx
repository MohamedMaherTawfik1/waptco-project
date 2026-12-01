"use client";

import { useParams } from "next/navigation";
import AdminFormPage from "@/components/dashboard/users/AdminFormPage";
import { useUser } from "@/hooks/useUsers";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useI18n } from "@/hooks/useI18n";

export default function AdminEditClient() {
  const params = useParams();
  const id = params?.id;
  const { locale } = useI18n();
  const { data: admin, isLoading } = useUser(id);

  if (isLoading || !admin) {
    return (
      <div className="empty py-5">
        <ProtoIcon name="users" size={32} />
        <div className="mt-3">{locale === "ar" ? "جارٍ تحميل بيانات المشرف..." : "Loading administrator details..."}</div>
      </div>
    );
  }

  return <AdminFormPage initialData={admin} isNew={false} />;
}
