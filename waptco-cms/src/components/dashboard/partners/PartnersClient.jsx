"use client";

import { useState } from "react";
import { useI18n } from "@/hooks/useI18n";
import {
  usePartners,
  usePartnersDashboard,
} from "@/hooks/usePartnersTechnologies";
import PartnersFilter from "./PartnersFilter";
import PartnersTable from "./PartnersTable";
import PartnerModal from "./PartnerModal";
import TechCategoriesModal from "./TechCategoriesModal";

const INITIAL_FILTERS = {
  q: "",
  relationshipType: "",
};

export default function PartnersClient() {
  const { t } = useI18n();
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  // Modals state
  const [isPartnerModalOpen, setIsPartnerModalOpen] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [isCategoriesModalOpen, setIsCategoriesModalOpen] = useState(false);

  // Active query parameters
  const activeParams = {};
  if (filters.q?.trim()) activeParams.q = filters.q.trim();
  if (filters.relationshipType)
    activeParams.relationshipType = filters.relationshipType;

  const { data, isLoading } = usePartners(activeParams);
  const { data: allPartnersData } = usePartners({});
  const { data: stats } = usePartnersDashboard();
  const heroCount = allPartnersData
    ? (allPartnersData.data || []).filter((partner) => partner.showInHero).length
    : undefined;

  const handleOpenCreate = () => {
    setSelectedPartner(null);
    setIsPartnerModalOpen(true);
  };

  const handleEditPartner = (item) => {
    setSelectedPartner(item);
    setIsPartnerModalOpen(true);
  };

  const handleClosePartnerModal = () => {
    setIsPartnerModalOpen(false);
    setSelectedPartner(null);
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
            {t("partners.title", "Partners & Technologies")}
          </h1>
          <p className="text-muted fsz-13 mb-0">
            {t(
              "partners.subtitle",
              "Manage group companies, technology alliance partners, and technology categories."
            )}
          </p>
        </div>
      </div>

      {/* Filter and stats */}
      <PartnersFilter
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        onOpenCategories={() => setIsCategoriesModalOpen(true)}
        onOpenCreate={handleOpenCreate}
        meta={data?.meta}
        stats={stats}
      />

      {/* Table */}
      <PartnersTable
        data={data?.data || []}
        meta={data?.meta}
        isLoading={isLoading}
        onEditPartner={handleEditPartner}
        onCreatePartner={handleOpenCreate}
      />

      {/* Partner Modal */}
      <PartnerModal
        show={isPartnerModalOpen}
        partner={selectedPartner}
        heroCount={heroCount}
        onClose={handleClosePartnerModal}
      />

      {/* Categories Modal */}
      <TechCategoriesModal
        show={isCategoriesModalOpen}
        onClose={() => setIsCategoriesModalOpen(false)}
      />
    </div>
  );
}
