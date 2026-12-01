"use client";

import { useState } from "react";
import { useI18n } from "@/hooks/useI18n";
import { useResources, useResourceDashboard } from "@/hooks/useResources";
import ResourcesFilter from "./ResourcesFilter";
import ResourcesTable from "./ResourcesTable";
import ResourceModal from "./ResourceModal";
import ResourceCategoriesModal from "./ResourceCategoriesModal";

const INITIAL_FILTERS = {
  q: "",
  categoryId: "",
};

export default function ResourcesClient() {
  const { t } = useI18n();
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  // Modals state
  const [isResourceModalOpen, setIsResourceModalOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState(null);
  const [isCategoriesModalOpen, setIsCategoriesModalOpen] = useState(false);

  // Active query parameters
  const activeParams = {};
  if (filters.q?.trim()) activeParams.q = filters.q.trim();
  if (filters.categoryId) activeParams.categoryId = filters.categoryId;

  const { data, isLoading } = useResources(activeParams);
  const { data: stats } = useResourceDashboard();

  const handleOpenCreate = () => {
    setSelectedResource(null);
    setIsResourceModalOpen(true);
  };

  const handleEditResource = (item) => {
    setSelectedResource(item);
    setIsResourceModalOpen(true);
  };

  const handleCloseResourceModal = () => {
    setIsResourceModalOpen(false);
    setSelectedResource(null);
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  return (
    <div className="container-fluid p-4">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1 text-dark fw-bold">
            {t("resources.title", "Technical Library & Resources")}
          </h1>
          <p className="text-muted fsz-13 mb-0">
            {t(
              "resources.subtitle",
              "Manage PDF technical guides, brochures, specifications, and listings."
            )}
          </p>
        </div>
      </div>

      {/* Filter and stats */}
      <ResourcesFilter
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        onOpenCategories={() => setIsCategoriesModalOpen(true)}
        onOpenCreate={handleOpenCreate}
        meta={data?.meta}
        stats={stats}
      />

      {/* Table */}
      <ResourcesTable
        data={data?.data || []}
        meta={data?.meta}
        isLoading={isLoading}
        onEditResource={handleEditResource}
        onCreateResource={handleOpenCreate}
      />

      {/* Resource Modal */}
      <ResourceModal
        show={isResourceModalOpen}
        resource={selectedResource}
        featuredCount={data?.meta?.featured}
        onClose={handleCloseResourceModal}
      />

      {/* Categories Modal */}
      <ResourceCategoriesModal
        show={isCategoriesModalOpen}
        onClose={() => setIsCategoriesModalOpen(false)}
      />
    </div>
  );
}
