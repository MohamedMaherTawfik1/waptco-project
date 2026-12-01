"use client";

import { useState } from "react";
import { useI18n } from "@/hooks/useI18n";
import {
  useEnquiries,
  useOpenEnquiry,
  exportEnquiriesCsv,
} from "@/hooks/useEnquiries";
import EnquiriesFilter from "./EnquiriesFilter";
import EnquiriesTable from "./EnquiriesTable";
import EnquiryDetailsOffcanvas from "./EnquiryDetailsOffcanvas";

const INITIAL_FILTERS = {
  q: "",
  type: "",
  status: "",
  from: "",
  to: "",
  page: 1,
};

export default function EnquiriesClient() {
  const { t } = useI18n();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  // Clean params before passing to backend
  const activeParams = { page: filters.page || 1 };
  if (filters.q?.trim()) activeParams.q = filters.q.trim();
  if (filters.type) activeParams.type = filters.type;
  if (filters.status) activeParams.status = filters.status;
  if (filters.from) activeParams.from = filters.from;
  if (filters.to) activeParams.to = filters.to;

  const { data, isLoading } = useEnquiries(activeParams);
  const openEnquiry = useOpenEnquiry();

  const handleSelectEnquiry = async (item) => {
    setSelectedEnquiry(item);
    if (item.status === "New") {
      try {
        const updated = await openEnquiry.mutateAsync(item.reference);
        if (updated) setSelectedEnquiry(updated);
      } catch {
        // Ignored, user can still see details
      }
    }
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const exportParams = { ...activeParams };
      delete exportParams.page;
      await exportEnquiriesCsv(exportParams);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePageChange = (newPage) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };

  return (
    <div className="container-fluid p-4">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1 text-dark fw-bold">
            {t("enquiries.title", "Enquiries")}
          </h1>
          <p className="text-muted fsz-13 mb-0">
            {t(
              "enquiries.subtitle",
              "Customer and visitor enquiries submitted via the website contact form."
            )}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <EnquiriesFilter
        filters={filters}
        onChange={setFilters}
        onReset={handleReset}
        onExport={handleExport}
        isExporting={isExporting}
      />

      {/* Table */}
      <EnquiriesTable
        data={data?.data || []}
        meta={data?.meta}
        isLoading={isLoading}
        onSelectEnquiry={handleSelectEnquiry}
        page={filters.page}
        onPageChange={handlePageChange}
      />

      {/* Details Offcanvas */}
      <EnquiryDetailsOffcanvas
        show={Boolean(selectedEnquiry)}
        enquiry={selectedEnquiry}
        onClose={() => setSelectedEnquiry(null)}
      />
    </div>
  );
}
