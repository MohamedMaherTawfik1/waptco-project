"use client";

import { useI18n } from "@/hooks/useI18n";
import { useResourceCategories } from "@/hooks/useResources";

export default function ResourcesFilter({
  filters,
  onChange,
  onReset,
  onOpenCategories,
  onOpenCreate,
  meta,
  stats,
}) {
  const { t, isRtl } = useI18n();
  const { data: categories = [] } = useResourceCategories();

  return (
    <div className="card border-0 shadow-sm mb-4">
      <div className="card-body p-3">
        {/* Top bar: Summary counts and actions */}
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3 pb-3 border-bottom">
          <div className="d-flex flex-wrap gap-2 align-items-center fsz-12">
            <span className="badge bg-light text-dark border">
              {t("resources.total", "Total")}: <strong>{meta?.total ?? 0}</strong>
            </span>
            <span className="badge bg-success-subtle text-success border">
              {t("status.Published", "Published")}:{" "}
              <strong>{stats?.published ?? 0}</strong>
            </span>
            <span className="badge bg-warning-subtle text-dark border">
              <i className="fas fa-star text-warning me-1"></i>
              {t("resources.featured", "Featured")}:{" "}
              <strong>{meta?.featured ?? 0} / 3</strong>
            </span>
            {stats?.withoutEnglishFile > 0 && (
              <span className="badge bg-danger-subtle text-danger border">
                <i className="fal fa-exclamation-triangle me-1"></i>
                {t("resources.noEnFile", "Missing EN PDF")}:{" "}
                <strong>{stats.withoutEnglishFile}</strong>
              </span>
            )}
            {stats?.missingArabic > 0 && (
              <span className="badge bg-warning-subtle text-warning-emphasis border">
                {t("resources.missingArabic", "Missing Arabic")}:{" "}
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
              <i className="fal fa-folders me-1"></i>
              {t("resources.categories", "Categories")}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onOpenCreate}
            >
              <i className="fal fa-plus me-1"></i>
              {t("resources.addResource", "Add Resource")}
            </button>
          </div>
        </div>

        {/* Filter controls */}
        <div className="row g-3 align-items-end">
          <div className="col-12 col-md-6 col-lg-5">
            <label className="form-label fsz-12 text-muted fw-500 mb-1">
              {t("common.search", "Search by English Title")}
            </label>
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-light border-end-0">
                <i className="fal fa-search text-muted"></i>
              </span>
              <input
                type="text"
                className="form-control border-start-0"
                placeholder={t("resources.searchPh", "Filter by title...")}
                value={filters.q || ""}
                onChange={(e) => onChange({ ...filters, q: e.target.value })}
              />
            </div>
          </div>

          <div className="col-10 col-md-4 col-lg-4">
            <label className="form-label fsz-12 text-muted fw-500 mb-1">
              {t("resources.category", "Category")}
            </label>
            <select
              className="form-select form-select-sm"
              value={filters.categoryId || ""}
              onChange={(e) =>
                onChange({ ...filters, categoryId: e.target.value })
              }
            >
              <option value="">{t("common.allCategories", "All categories")}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name?.[isRtl ? "ar" : "en"] || c.name?.en} ({c.total ?? 0})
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
