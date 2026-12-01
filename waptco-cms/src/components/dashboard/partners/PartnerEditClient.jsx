"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import PartnerFormPage from "@/components/dashboard/partners/PartnerFormPage";
import { usePartner } from "@/hooks/usePartnersTechnologies";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useI18n } from "@/hooks/useI18n";

export default function PartnerEditClient() {
  const params = useParams();
  const [queryId, setQueryId] = useState(null);
  const id = params?.id === "edit" ? queryId : params?.id;
  const { locale } = useI18n();
  const { data: partner, isLoading } = usePartner(id);

  useEffect(() => {
    setQueryId(new URLSearchParams(window.location.search).get("id"));
  }, []);

  if (isLoading || !partner) {
    return (
      <div className="empty py-5">
        <ProtoIcon name="link" size={32} />
        <div className="mt-3">{locale === "ar" ? "جارٍ تحميل بيانات الشريك..." : "Loading partner details..."}</div>
      </div>
    );
  }

  return <PartnerFormPage initialData={partner} isNew={false} />;
}
