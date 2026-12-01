"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import ChemicalFormPage from "@/components/dashboard/chemical-catalogue/ChemicalFormPage";
import { useChemicalCatalogueRow } from "@/hooks/useChemicalCatalogue";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useI18n } from "@/hooks/useI18n";

export default function ChemicalEditClient() {
  const params = useParams();
  const [queryId, setQueryId] = useState(null);
  const id = params?.id === "edit" ? queryId : params?.id;
  const { locale } = useI18n();
  const { data: row, isLoading } = useChemicalCatalogueRow(id);

  useEffect(() => {
    setQueryId(new URLSearchParams(window.location.search).get("id"));
  }, []);

  if (isLoading || !row) {
    return (
      <div className="empty py-5">
        <ProtoIcon name="table" size={32} />
        <div className="mt-3">{locale === "ar" ? "جارٍ تحميل بيانات الكتالوج..." : "Loading catalogue item..."}</div>
      </div>
    );
  }

  return <ChemicalFormPage initialData={row} isNew={false} />;
}
