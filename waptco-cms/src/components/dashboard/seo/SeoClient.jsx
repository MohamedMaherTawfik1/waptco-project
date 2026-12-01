"use client";

import { useState } from "react";
import { useI18n } from "@/hooks/useI18n";
import { useSeoPages, useUpdateSeoPage } from "@/hooks/useSeo";
import SeoTable from "./SeoTable";
import SeoModal from "./SeoModal";

export default function SeoClient() {
  const { t } = useI18n();
  const { data, isLoading } = useSeoPages();
  const updateSeo = useUpdateSeoPage();

  const [selectedPage, setSelectedPage] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const pages = data?.data || [];

  const handleEdit = (page) => {
    setSelectedPage(page);
    setIsModalOpen(true);
  };

  const handleSave = async ({ key, payload, imageFile }) => {
    await updateSeo.mutateAsync({ key, payload, imageFile });
    setIsModalOpen(false);
    setSelectedPage(null);
  };

  return (
    <div className="container-fluid p-4">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1 text-dark fw-bold">
            {t("seo.title", "Search Engine Optimization (SEO)")}
          </h1>
          <p className="text-muted fsz-13 mb-0">
            {t(
              "seo.subtitle",
              "Manage search engine meta titles, meta descriptions, and Open Graph share previews across the 7 website pages."
            )}
          </p>
        </div>

        <div className="d-flex gap-2">
          {data?.meta?.missingArabic > 0 && (
            <span className="badge bg-warning-subtle text-warning-emphasis border align-self-center fsz-12 p-2">
              <i className="fal fa-exclamation-triangle me-1"></i>
              {data.meta.missingArabic} Arabic SEO fields missing
            </span>
          )}
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="card border-0 shadow-sm p-5 text-center text-muted">
          <i className="fal fa-spinner fa-spin fa-2x mb-3 text-primary"></i>
          <div>{t("common.loading", "Loading SEO settings...")}</div>
        </div>
      ) : (
        <SeoTable data={pages} onEdit={handleEdit} />
      )}

      {/* Modal */}
      <SeoModal
        isOpen={isModalOpen}
        page={selectedPage}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedPage(null);
        }}
        onSave={handleSave}
        isSaving={updateSeo.isPending}
      />
    </div>
  );
}
