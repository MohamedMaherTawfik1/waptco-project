"use client";

import { useState } from "react";
import { useI18n } from "@/hooks/useI18n";
import { formatDateTime } from "@/utils/formatters";
import LastUpdated from "@/components/shared/LastUpdated";
import {
  hasActiveTrashFilters,
  useTrash,
  useRestoreTrashItem,
  usePermanentlyDeleteTrashItem,
} from "@/hooks/useTrash";

const INITIAL_FILTERS = {
  q: "",
  module: "",
};

export default function TrashClient() {
  const { t, locale } = useI18n();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const hasFilters = hasActiveTrashFilters(filters);

  const activeParams = {};
  if (filters.q?.trim()) activeParams.q = filters.q.trim();
  if (filters.module) activeParams.module = filters.module;

  const { data, isLoading } = useTrash(activeParams);
  const restoreItem = useRestoreTrashItem();
  const permanentDelete = usePermanentlyDeleteTrashItem();
  const [currentInstant] = useState(() => Date.now());

  const items = data?.data || [];
  const meta = data?.meta;
  const modulesList = meta?.modules || [];

  const handleRestore = async (item) => {
    await restoreItem.mutateAsync({ type: item.type, id: item.id });
  };

  const handlePermanentDelete = async (item) => {
    if (
      !window.confirm(
        t(
          "trash.permanentDeleteConfirm",
          `Are you sure you want to PERMANENTLY delete "${item.name}"? This action cannot be undone and will delete all associated files.`
        )
      )
    ) {
      return;
    }
    await permanentDelete.mutateAsync({ type: item.type, id: item.id });
  };

  const calculateDaysLeft = (expiresAt) => {
    if (!expiresAt) return 0;
    const diffMs = new Date(expiresAt).getTime() - currentInstant;
    const days = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    return days;
  };

  return (
    <div className="container-fluid p-4">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1 text-dark fw-bold">
            {t("trash.title", "Trash & Recovery")}
          </h1>
          <p className="text-muted fsz-13 mb-0">
            {t(
              "trash.subtitle",
              "Recover soft-deleted items within the 30-day window or permanently remove them."
            )}
          </p>
        </div>
      </div>

      {/* Filter and stats */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-3 border-bottom">
            <div className="d-flex flex-wrap gap-2 align-items-center fsz-12">
              <span className="badge bg-light text-dark border">
                {t("trash.total", "Total Deleted")}:{" "}
                <strong>{meta?.total ?? items.length}</strong>
              </span>
              <span className="badge bg-info-subtle text-info-emphasis border">
                30-day automated recovery window
              </span>
            </div>
          </div>

          <div className="row g-3 align-items-end">
            <div className="col-12 col-md-6 col-lg-5">
              <label className="form-label fsz-12 text-muted fw-500 mb-1">
                {t("common.search", "Search Deleted Items")}
              </label>
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-light border-end-0">
                  <i className="fal fa-search text-muted"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder={t("trash.searchPh", "Filter by name...")}
                  value={filters.q || ""}
                  onChange={(e) =>
                    setFilters({ ...filters, q: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="col-10 col-md-4 col-lg-4">
              <label className="form-label fsz-12 text-muted fw-500 mb-1">
                {t("trash.module", "Module")}
              </label>
              <select
                className="form-select form-select-sm"
                value={filters.module || ""}
                onChange={(e) =>
                  setFilters({ ...filters, module: e.target.value })
                }
              >
                <option value="">{t("common.allModules", "All modules")}</option>
                {modulesList.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-2 col-md-2 col-lg-3 d-flex justify-content-end">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                title={t("trash.clearFilters", "Clear Filters")}
                disabled={!hasFilters}
                onClick={() => setFilters(INITIAL_FILTERS)}
              >
                <i className="fal fa-undo me-1"></i>
                <span className="d-none d-md-inline">{t("trash.clearFilters", "Clear Filters")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card border-0 shadow-sm">
        {isLoading ? (
          <div className="p-5 text-center text-muted">
            <i className="fal fa-spinner fa-spin fa-2x mb-3 text-primary"></i>
            <div>{t("common.loading", "Loading trash items...")}</div>
          </div>
        ) : items.length === 0 ? (
          <div className="p-5 text-center text-muted">
            <div
              className="icon-60 rounded-circle bg-light d-flex align-items-center justify-content-center mx-auto mb-3"
              style={{ width: "60px", height: "60px" }}
            >
              <i className="fal fa-trash-alt fa-2x text-muted"></i>
            </div>
            <h6>{t("trash.empty", "Trash is empty")}</h6>
            <p className="fsz-13 text-muted mb-0">
              {t(
                "trash.emptyDesc",
                "When you delete items from any module, they are safely stored here for 30 days before permanent deletion."
              )}
            </p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light fsz-12 text-muted text-uppercase">
                <tr>
                  <th style={{ width: "160px" }}>{t("trash.module", "Module")}</th>
                  <th>{t("trash.name", "Item Name & Identifier")}</th>
                  <th style={{ width: "160px" }}>{t("trash.deletedAt", "Deleted At")}</th>
                  <th style={{ minWidth: "190px" }}>{t("common.lastUpdated", "Last Updated")}</th>
                  <th style={{ width: "140px" }}>{t("trash.retention", "Recovery Time")}</th>
                  <th style={{ width: "180px" }} className="text-end">
                    {t("common.actions", "Actions")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const daysLeft = calculateDaysLeft(item.expiresAt);
                  const isExpiringSoon = daysLeft <= 5;

                  return (
                    <tr key={`${item.type}-${item.id}`}>
                      <td>
                        <span className="badge bg-secondary-subtle text-secondary border fsz-11">
                          {item.module || item.type}
                        </span>
                      </td>

                      <td><LastUpdated value={item.updatedAt} compact /></td>

                      <td>
                        <div className="fw-semibold text-dark fsz-13">
                          {item.name}
                        </div>
                        <div className="text-muted fsz-11">
                          <code>{item.type}</code> · <span>ID: {item.id}</span>
                        </div>
                      </td>

                      <td className="fsz-12 text-muted">
                        {formatDateTime(item.deletedAt, locale)}
                      </td>

                      <td>
                        <div className="d-flex align-items-center gap-1">
                          <span
                            className={`badge fsz-11 ${
                              isExpiringSoon
                                ? "bg-danger text-white"
                                : "bg-warning-subtle text-dark border"
                            }`}
                          >
                            <i className="fal fa-clock me-1"></i>
                            {formatDateTime(item.expiresAt, locale)}
                          </span>
                        </div>
                      </td>

                      <td className="text-end">
                        <div className="d-flex justify-content-end gap-2">
                          <button
                            type="button"
                            className="btn btn-outline-success btn-sm py-1 px-2 fsz-12"
                            title={t("trash.restore", "Restore Item")}
                            onClick={() => handleRestore(item)}
                            disabled={restoreItem.isPending}
                          >
                            <i className="fal fa-undo me-1"></i>
                            {t("trash.restore", "Restore")}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm py-1 px-2 fsz-12"
                            title={t("trash.deletePermanent", "Permanently Delete")}
                            onClick={() => handlePermanentDelete(item)}
                            disabled={permanentDelete.isPending}
                          >
                            <i className="fal fa-trash-alt me-1"></i>
                            {t("trash.deletePermanent", "Delete")}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
