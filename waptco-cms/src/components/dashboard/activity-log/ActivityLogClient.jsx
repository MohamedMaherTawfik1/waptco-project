"use client";

import { useState } from "react";
import PageHeader from "@/components/layout/PageHeader";
import { useActivityLog } from "@/hooks/useActivityLog";
import { useI18n } from "@/hooks/useI18n";

export default function ActivityLogClient() {
  const { t } = useI18n();
  const [adminFilter, setAdminFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);

  const { data, isLoading, isError, error, refetch } = useActivityLog({
    adminId: adminFilter || undefined,
    from: fromDate || undefined,
    to: toDate || undefined,
  });

  const list = data?.data || [];
  const total = data?.total ?? 0;
  const displayed = data?.displayed ?? list.length;
  const adminOptions = data?.admins || [];

  const handleReset = () => {
    setAdminFilter("");
    setFromDate("");
    setToDate("");
  };

  return (
    <>
      <PageHeader
        title={t("nav.activityLog") || "Activity Log"}
        icon="fal fa-history"
      >
        <button
          onClick={() => refetch()}
          className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2"
          disabled={isLoading}
        >
          <i className={`fal fa-sync-alt ${isLoading ? "fa-spin" : ""}`}></i>
          <span>{t("common.refresh") || "Refresh"}</span>
        </button>
      </PageHeader>

      {/* Filter Card */}
      <div className="card border-0 radius-15 p-3 mb-4 shadow-sm bg-white">
        <div className="row g-3 align-items-end">
          <div className="col-md-4 col-sm-6">
            <label className="form-label fsz-12 fw-semibold text-muted mb-1">
              {t("activityLog.filterAdmin") || "Filter by Admin"}
            </label>
            <select
              className="form-select form-select-sm"
              value={adminFilter}
              onChange={(e) => setAdminFilter(e.target.value)}
            >
              <option value="">{t("common.allAdmins") || "All Admins"}</option>
              {adminOptions.map((adm) => (
                <option key={adm.id} value={adm.id}>
                  {adm.name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-md-3 col-sm-6">
            <label className="form-label fsz-12 fw-semibold text-muted mb-1">
              {t("common.from") || "From (YYYY-MM-DD)"}
            </label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="col-md-3 col-sm-6">
            <label className="form-label fsz-12 fw-semibold text-muted mb-1">
              {t("common.to") || "To (YYYY-MM-DD)"}
            </label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <div className="col-md-2 col-sm-6 d-flex gap-2">
            <button
              onClick={handleReset}
              className="btn btn-outline-secondary btn-sm w-100"
              type="button"
            >
              {t("common.reset") || "Reset"}
            </button>
          </div>
        </div>

        <div className="d-flex align-items-center justify-content-between mt-3 pt-2 border-top fsz-12 text-muted">
          <span>
            {t("activityLog.retentionNotice") || "Logs are immutable and retained for 30 days."}
          </span>
          <span className="fw-semibold">
            {displayed} / {total} {t("activityLog.events") || "events"}
          </span>
        </div>
      </div>

      {isError && (
        <div className="alert alert-danger py-2 fsz-13 mb-3">
          <i className="fal fa-exclamation-circle me-2"></i>
          {error?.message || "Failed to load activity log."}
        </div>
      )}

      {/* Events Table */}
      <div className="table-content shadow-sm rounded-3 bg-white">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light fsz-12 text-muted text-uppercase">
              <tr>
                <th style={{ width: "20%" }}>{t("common.date") || "Date & Time (Riyadh)"}</th>
                <th style={{ width: "20%" }}>{t("admins.title") || "Admin"}</th>
                <th style={{ width: "40%" }}>{t("common.description") || "Activity"}</th>
                <th style={{ width: "10%" }}>{t("common.type") || "Type"}</th>
                <th style={{ width: "10%" }} className="text-end">{t("common.details") || "Details"}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="text-center py-5 text-muted">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    {t("common.loading") || "Loading activity events..."}
                  </td>
                </tr>
              ) : list.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-5 text-muted fsz-14">
                    <i className="fal fa-clipboard-list fa-2x mb-2 d-block opacity-50"></i>
                    {t("common.noResults")?.replace("{item}", t("nav.activityLog")) || "No activity events match your filter."}
                  </td>
                </tr>
              ) : (
                list.map((event) => (
                  <tr key={event.id}>
                    <td className="fsz-12 font-monospace text-muted" dir="ltr">
                      {event.occurredAt
                        ? new Date(event.occurredAt).toLocaleString("en-GB", { timeZone: "Asia/Riyadh" })
                        : "—"}
                    </td>
                    <td>
                      <span className="fw-semibold text-dark fsz-13">
                        {event.adminName || "System"}
                      </span>
                    </td>
                    <td>
                      <div className="fsz-13 text-dark">{event.description || event.type}</div>
                      {event.itemName && (
                        <small className="text-muted fsz-11">
                          {event.itemType ? `${event.itemType}: ` : ""}
                          <span className="fw-medium">{event.itemName}</span>
                        </small>
                      )}
                    </td>
                    <td>
                      <span className="badge bg-light text-secondary border fsz-11">
                        {event.type}
                      </span>
                    </td>
                    <td className="text-end">
                      <button
                        onClick={() => setSelectedEvent(event)}
                        className="btn btn-sm btn-outline-primary py-0 px-2 fsz-12"
                      >
                        <i className="fal fa-eye me-1"></i>
                        {t("common.view") || "View"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Snapshot Modal */}
      {selectedEvent && (
        <>
          <div className="modal-backdrop fade show"></div>
          <div className="modal fade show d-block" tabIndex="-1">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow-lg radius-15">
                <div className="modal-header border-bottom py-3">
                  <h5 className="modal-title fw-bold fsz-16">
                    <i className="fal fa-info-circle me-2 text-primary"></i>
                    {t("activityLog.eventDetails") || "Activity Event Snapshot"}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setSelectedEvent(null)}
                  ></button>
                </div>
                <div className="modal-body p-4 fsz-13">
                  <div className="mb-2">
                    <span className="text-muted d-block fsz-11 text-uppercase">{t("common.description") || "Description"}</span>
                    <span className="fw-bold text-dark">{selectedEvent.description || selectedEvent.type}</span>
                  </div>
                  <hr className="my-2 opacity-25" />
                  <div className="row g-2 mb-2">
                    <div className="col-6">
                      <span className="text-muted d-block fsz-11 text-uppercase">{t("admins.title") || "Admin"}</span>
                      <span className="fw-semibold">{selectedEvent.adminName}</span>
                    </div>
                    <div className="col-6">
                      <span className="text-muted d-block fsz-11 text-uppercase">{t("common.date") || "Time (Riyadh)"}</span>
                      <span className="font-monospace">
                        {selectedEvent.occurredAt
                          ? new Date(selectedEvent.occurredAt).toLocaleString("en-GB", { timeZone: "Asia/Riyadh" })
                          : "—"}
                      </span>
                    </div>
                  </div>
                  <hr className="my-2 opacity-25" />
                  <div className="row g-2 mb-2">
                    <div className="col-6">
                      <span className="text-muted d-block fsz-11 text-uppercase">{t("common.type") || "Event Type"}</span>
                      <code>{selectedEvent.type}</code>
                    </div>
                    <div className="col-6">
                      <span className="text-muted d-block fsz-11 text-uppercase">{t("common.itemType") || "Item Type"}</span>
                      <span>{selectedEvent.itemType || "—"}</span>
                    </div>
                  </div>
                  {selectedEvent.itemName && (
                    <div className="mb-2">
                      <span className="text-muted d-block fsz-11 text-uppercase">{t("common.itemName") || "Item Name"}</span>
                      <span className="fw-medium">{selectedEvent.itemName}</span>
                    </div>
                  )}
                  {selectedEvent.itemId && (
                    <div className="mb-2">
                      <span className="text-muted d-block fsz-11 text-uppercase">{t("common.itemId") || "Item ID"}</span>
                      <code className="fsz-11">{selectedEvent.itemId}</code>
                    </div>
                  )}
                  {selectedEvent.enquiryReference && (
                    <div className="mb-2">
                      <span className="text-muted d-block fsz-11 text-uppercase">{t("enquiries.reference") || "Enquiry Reference"}</span>
                      <span className="badge bg-dark font-monospace">{selectedEvent.enquiryReference}</span>
                    </div>
                  )}
                  {selectedEvent.enquiryStatus && (
                    <div className="mb-2">
                      <span className="text-muted d-block fsz-11 text-uppercase">{t("common.status") || "Enquiry Status"}</span>
                      <span className="badge bg-primary">{selectedEvent.enquiryStatus}</span>
                    </div>
                  )}
                </div>
                <div className="modal-footer border-top py-2">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm px-3"
                    onClick={() => setSelectedEvent(null)}
                  >
                    {t("common.close") || "Close"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
