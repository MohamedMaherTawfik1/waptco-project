"use client";

import { useState } from "react";
import { useI18n } from "@/hooks/useI18n";
import {
  useChemicalCatalogue,
  useChemicalCatalogueDashboard,
} from "@/hooks/useChemicalCatalogue";
import ChemicalCatalogueTable from "./ChemicalCatalogueTable";
import ChemicalRowModal from "./ChemicalRowModal";

export default function ChemicalCatalogueClient() {
  const { t, isRtl } = useI18n();
  const { data, isLoading } = useChemicalCatalogue();
  const { data: dashboard } = useChemicalCatalogueDashboard();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);

  const handleOpenCreate = () => {
    setSelectedRow(null);
    setIsModalOpen(true);
  };

  const handleEditRow = (row) => {
    setSelectedRow(row);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedRow(null);
  };

  return (
    <div className="container-fluid p-4">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1 text-dark fw-bold">
            {t("chemical.title", "Chemical Catalogue")}
          </h1>
          <p className="text-muted fsz-13 mb-0">
            {t(
              "chemical.subtitle",
              "Manage chemical treatment categories, product families, and availability on the Solutions page."
            )}
          </p>
        </div>

        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleOpenCreate}
          >
            <i className="fal fa-plus me-1"></i>
            {t("chemical.addRow", "Add Catalogue Item")}
          </button>
        </div>
      </div>

      {/* Info & Status Bar */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="d-flex flex-wrap gap-2 align-items-center fsz-12">
            <span className="badge bg-light text-dark border">
              {t("chemical.total", "Total Categories")}:{" "}
              <strong>{data?.meta?.total ?? data?.data?.length ?? 0}</strong>
            </span>
            {data?.meta?.updatedMonth && (
              <span className="badge bg-info-subtle text-info-emphasis border">
                <i className="fal fa-calendar-alt me-1"></i>
                {t("chemical.lastUpdated", "Updated")}:{" "}
                <strong>
                  {isRtl
                    ? data.meta.updatedMonth.ar || data.meta.updatedMonth.en
                    : data.meta.updatedMonth.en}
                </strong>
              </span>
            )}
            {dashboard?.missingArabic > 0 && (
              <span className="badge bg-warning-subtle text-warning-emphasis border">
                {t("chemical.missingArabic", "Missing Arabic")}:{" "}
                <strong>{dashboard.missingArabic}</strong>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <ChemicalCatalogueTable
        data={data?.data || []}
        meta={data?.meta}
        isLoading={isLoading}
        onEditRow={handleEditRow}
        onCreateRow={handleOpenCreate}
      />

      {/* Modal */}
      <ChemicalRowModal
        show={isModalOpen}
        row={selectedRow}
        onClose={handleCloseModal}
      />
    </div>
  );
}
