"use client";

import { useI18n } from "@/hooks/useI18n";
import { useEnquiryTypeOptions } from "@/hooks/useEnquiries";

export default function EnquiriesFilter({
  filters,
  onChange,
  onReset,
  onExport,
  isExporting,
}) {
  const { t, isRtl, statusText } = useI18n();
  const { data: rawTypeOptions } = useEnquiryTypeOptions();
  const typeOptions = Array.isArray(rawTypeOptions) ? rawTypeOptions : [];

  const handleInputChange = (field, value) => {
    onChange({ ...filters, [field]: value, page: 1 });
  };

  return (
    <div className="card border-0 shadow-sm mb-4">
      <div className="card-body p-3">
        <div className="row g-3 align-items-end">
          {/* Search */}
          <div className="col-12 col-md-4 col-lg-3">
            <label className="form-label fsz-12 text-muted fw-500 mb-1">
              {t("common.search", "Search")}
            </label>
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-light border-end-0">
                <i className="fal fa-search text-muted"></i>
              </span>
              <input
                type="text"
                className="form-control border-start-0"
                placeholder={t(
                  "enquiries.searchPh",
                  "Reference, name, email, org..."
                )}
                value={filters.q || ""}
                onChange={(e) => handleInputChange("q", e.target.value)}
              />
            </div>
          </div>

          {/* Status */}
          <div className="col-6 col-md-2 col-lg-2">
            <label className="form-label fsz-12 text-muted fw-500 mb-1">
              {t("common.status", "Status")}
            </label>
            <select
              className="form-select form-select-sm"
              value={filters.status || ""}
              onChange={(e) => handleInputChange("status", e.target.value)}
            >
              <option value="">{t("enquiries.allStatuses", "All statuses")}</option>
              <option value="New">{statusText("New")}</option>
              <option value="Reviewed">{statusText("Reviewed")}</option>
              <option value="Closed">{statusText("Closed")}</option>
            </select>
          </div>

          {/* Type */}
          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label fsz-12 text-muted fw-500 mb-1">
              {t("enquiries.type", "Type")}
            </label>
            <select
              className="form-select form-select-sm"
              value={filters.type || ""}
              onChange={(e) => handleInputChange("type", e.target.value)}
            >
              <option value="">{t("enquiries.allTypes", "All types")}</option>
              {typeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label?.[isRtl ? "ar" : "en"] ||
                    opt.label?.en ||
                    opt.label ||
                    opt.value}
                </option>
              ))}
            </select>
          </div>

          {/* From Date */}
          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label fsz-12 text-muted fw-500 mb-1">
              {t("enquiries.fromDate", "From date")}
            </label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={filters.from || ""}
              onChange={(e) => handleInputChange("from", e.target.value)}
            />
          </div>

          {/* To Date */}
          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label fsz-12 text-muted fw-500 mb-1">
              {t("enquiries.toDate", "To date")}
            </label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={filters.to || ""}
              onChange={(e) => handleInputChange("to", e.target.value)}
            />
          </div>

          {/* Actions: Export & Reset */}
          <div className="col-12 col-lg-1 d-flex gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm flex-fill"
              title={t("common.reset", "Reset")}
              onClick={onReset}
            >
              <i className="fal fa-undo"></i>
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm flex-fill"
              title={t("enquiries.exportCsv", "Export CSV")}
              onClick={onExport}
              disabled={isExporting}
            >
              {isExporting ? (
                <i className="fal fa-spinner fa-spin"></i>
              ) : (
                <i className="fal fa-file-export"></i>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
