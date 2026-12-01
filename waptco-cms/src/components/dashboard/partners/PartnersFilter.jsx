"use client";

import { useI18n } from "@/hooks/useI18n";
import {
  RELATIONSHIP_TYPES,
  RELATIONSHIP_TYPE_LABEL_KEYS,
} from "@/hooks/usePartnersTechnologies";

export default function PartnersFilter({
  filters,
  onChange,
  onReset,
  onOpenCategories,
  onOpenCreate,
  meta,
  stats,
}) {
  const { t } = useI18n();

  return (
    <div className="card border-0 shadow-sm mb-4">
      <div className="card-body p-3">
        {/* Top metrics and actions */}
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3 pb-3 border-bottom">
          <div className="d-flex flex-wrap gap-2 align-items-center fsz-12">
            <span className="badge bg-light text-dark border">
              {t("partners.total", "Total")}: <strong>{meta?.total ?? 0}</strong>
            </span>
            <span className="badge bg-success-subtle text-success border">
              {t("status.Published", "Published")}:{" "}
              <strong>{stats?.publishedPartners ?? 0}</strong>
            </span>
            <span className="badge bg-info-subtle text-info border">
              {t("partners.categories", "Tech Categories")}:{" "}
              <strong>{stats?.technologyCategories ?? 0}</strong>
            </span>
            {stats?.missingArabic > 0 && (
              <span className="badge bg-warning-subtle text-warning-emphasis border">
                {t("partners.missingArabic", "Missing Arabic")}:{" "}
                <strong>{stats.missingArabic}</strong>
              </span>
            )}
          </div>

          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={onOpenCategories}
            >
              <i className="fal fa-microchip me-1"></i>
              {t("partners.categories", "Tech Categories")}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onOpenCreate}
            >
              <i className="fal fa-plus me-1"></i>
              {t("partners.addPartner", "Add Partner")}
            </button>
          </div>
        </div>

        {/* Filter inputs */}
        <div className="row g-3 align-items-end">
          <div className="col-12 col-md-6 col-lg-5">
            <label className="form-label fsz-12 text-muted fw-500 mb-1">
              {t("common.search", "Search by Name / Sector")}
            </label>
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-light border-end-0">
                <i className="fal fa-search text-muted"></i>
              </span>
              <input
                type="text"
                className="form-control border-start-0"
                placeholder={t("partners.searchPh", "Search partners...")}
                value={filters.q || ""}
                onChange={(e) => onChange({ ...filters, q: e.target.value })}
              />
            </div>
          </div>

          <div className="col-10 col-md-4 col-lg-4">
            <label className="form-label fsz-12 text-muted fw-500 mb-1">
              {t("partners.relationshipType", "Relationship Type")}
            </label>
            <select
              className="form-select form-select-sm"
              value={filters.relationshipType || ""}
              onChange={(e) =>
                onChange({ ...filters, relationshipType: e.target.value })
              }
            >
              <option value="">{t("common.all", "All relationship types")}</option>
              {RELATIONSHIP_TYPES.map((rt) => (
                <option key={rt} value={rt}>
                  {t(RELATIONSHIP_TYPE_LABEL_KEYS[rt], rt)}
                </option>
              ))}
            </select>
          </div>

          <div className="col-2 col-md-2 col-lg-3 d-flex justify-content-end">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              title={t("common.reset", "Reset")}
              onClick={onReset}
            >
              <i className="fal fa-undo me-1"></i>
              <span className="d-none d-md-inline">{t("common.reset", "Reset")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
