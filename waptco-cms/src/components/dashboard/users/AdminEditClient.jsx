"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import AdminFormPage from "@/components/dashboard/users/AdminFormPage";
import { useUser } from "@/hooks/useUsers";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useI18n } from "@/hooks/useI18n";

export default function AdminEditClient() {
  const params = useParams();
  const searchParams = useSearchParams();
  const queryId = searchParams?.get("id") || null;
  const id = params?.id === "edit" ? queryId : params?.id;
  const { locale } = useI18n();
  const { data: admin, isLoading, isError } = useUser(id);

  if (!id) {
    return (
      <div className="empty py-5">
        <ProtoIcon name="alert" size={32} />
        <div className="mt-3">
          {locale === "ar" ? "معرّف المشرف مفقود أو غير صالح." : "Administrator ID is missing or invalid."}
        </div>
        <Link href="/dashboard/users" className="btn sm pri mt-3 text-decoration-none">
          {locale === "ar" ? "العودة للمشرفين" : "Back to administrators"}
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="empty py-5">
        <ProtoIcon name="users" size={32} />
        <div className="mt-3">{locale === "ar" ? "جارٍ تحميل بيانات المشرف..." : "Loading administrator details..."}</div>
      </div>
    );
  }

  if (isError || !admin) {
    return (
      <div className="empty py-5">
        <ProtoIcon name="alert" size={32} />
        <div className="mt-3">
          {locale === "ar" ? "تعذّر العثور على حساب المشرف المطلوب." : "Administrator account could not be found."}
        </div>
        <Link href="/dashboard/users" className="btn sm pri mt-3 text-decoration-none">
          {locale === "ar" ? "العودة للمشرفين" : "Back to administrators"}
        </Link>
      </div>
    );
  }

  return <AdminFormPage initialData={admin} isNew={false} />;
}
