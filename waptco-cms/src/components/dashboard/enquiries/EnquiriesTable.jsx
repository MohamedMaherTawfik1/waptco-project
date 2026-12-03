"use client";

import { useI18n } from "@/hooks/useI18n";
import { useDeleteEnquiry, useUpdateEnquiryStatus } from "@/hooks/useEnquiries";
import LastUpdated from "@/components/shared/LastUpdated";

export default function EnquiriesTable({
  data = [],
  meta,
  isLoading,
  onSelectEnquiry,
  page,
  onPageChange,
}) {
  const { t, isRtl, statusText } = useI18n();
  const deleteEnquiry = useDeleteEnquiry();
  const updateStatus = useUpdateEnquiryStatus();

  const total = meta?.total ?? 0;
  const filtered = meta?.filtered ?? 0;
  const totalPages = meta?.pages ?? 1;

  const handleDelete = async (e, item) => {
    e.stopPropagation();
    if (
      !window.confirm(
        t(
          "enquiries.deleteConfirm",
          `Are you sure you want to move enquiry ${item.reference} to Trash?`
        )
      )
    ) {
      return;
    }
    await deleteEnquiry.mutateAsync(item.reference);
  };

  const handleQuickStatus = async (e, item, newStatus) => {
    e.stopPropagation();
    if (item.status === newStatus) return;
    await updateStatus.mutateAsync({
      reference: item.reference,
      status: newStatus,
    });
  };

  if (isLoading) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body p-5 text-center text-muted">
          <i className="fal fa-spinner fa-spin fa-2x mb-3 text-primary"></i>
          <div>{t("common.loading", "Loading enquiries...")}</div>
        </div>
      </div>
    );
  }

  if (total === 0) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body p-5 text-center text-muted">
          <div
            className="icon-60 rounded-circle bg-light d-flex align-items-center justify-content-center mx-auto mb-3"
            style={{ width: "60px", height: "60px" }}
          >
            <i className="fal fa-inbox fa-2x"></i>
          </div>
          <h6>{t("enquiries.empty", "No enquiries found")}</h6>
          <p className="fsz-13 text-muted mb-0">
            {t(
              "enquiries.emptyDesc",
              "When visitors submit the contact form on your website, their enquiries will appear here."
            )}
          </p>
        </div>
      </div>
    );
  }

  if (filtered === 0) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body p-5 text-center text-muted">
          <div
            className="icon-60 rounded-circle bg-light d-flex align-items-center justify-content-center mx-auto mb-3"
            style={{ width: "60px", height: "60px" }}
          >
            <i className="fal fa-filter fa-2x"></i>
          </div>
          <h6>{t("enquiries.emptyFiltered", "No enquiries match your active filters")}</h6>
          <p className="fsz-13 text-muted mb-0">
            {t("common.tryAdjustingFilters", "Try adjusting or clearing your search and filters.")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light">
            <tr className="fsz-12 text-muted text-uppercase">
              <th style={{ width: "90px" }}>{t("enquiries.reference", "Ref")}</th>
              <th style={{ width: "110px" }}>{t("enquiries.status", "Status")}</th>
              <th>{t("enquiries.fullName", "Contact")}</th>
              <th>{t("enquiries.type", "Type")}</th>
              <th style={{ minWidth: "220px" }}>{t("enquiries.message", "Message")}</th>
              <th style={{ width: "130px" }}>{t("enquiries.receivedAt", "Received")}</th>
              <th style={{ minWidth: "190px" }}>{t("common.lastUpdated", "Last Updated")}</th>
              <th style={{ width: "100px" }} className="text-end">
                {t("common.actions", "Actions")}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => {
              const statusClass =
                item.status === "New"
                  ? "bg-primary text-white"
                  : item.status === "Reviewed"
                  ? "bg-info text-white"
                  : "bg-secondary text-white";

              return (
                <tr
                  key={item.reference}
                  style={{ cursor: "pointer" }}
                  className={item.status === "New" ? "fw-500 bg-light-subtle" : ""}
                  onClick={() => onSelectEnquiry(item)}
                >
                  <td>
                    <span className="badge bg-dark fsz-11">{item.reference}</span>
                  </td>
                  <td>
                    <div className="dropdown" onClick={(e) => e.stopPropagation()}>
                      <button
                        className={`badge border-0 dropdown-toggle ${statusClass}`}
                        type="button"
                        data-bs-toggle="dropdown"
                        aria-expanded="false"
                        style={{ cursor: "pointer", fontSize: "11px" }}
                      >
                        {statusText(item.status)}
                      </button>
                      <ul className="dropdown-menu dropdown-menu-end shadow-sm fsz-12">
                        {["New", "Reviewed", "Closed"].map((st) => (
                          <li key={st}>
                            <button
                              className={`dropdown-item ${item.status === st ? "active" : ""}`}
                              type="button"
                              onClick={(e) => handleQuickStatus(e, item, st)}
                            >
                              {statusText(st)}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </td>
                  <td>
                    <div className="fw-semibold text-dark fsz-13">{item.fullName}</div>
                    <div className="text-muted fsz-11">
                      {item.organisation && <span>{item.organisation} · </span>}
                      <span>{item.email}</span>
                      {item.telephone && <span> · {item.telephone}</span>}
                    </div>
                  </td>
                  <td>
                    <span className="badge bg-light text-dark border fsz-11">
                      {item.typeName?.[isRtl ? "ar" : "en"] ||
                        item.typeName?.en ||
                        item.type}
                    </span>
                  </td>
                  <td>
                    <div
                      className="text-muted fsz-12 text-truncate"
                      style={{ maxWidth: "260px" }}
                      title={item.message}
                    >
                      {item.message}
                    </div>
                  </td>
                  <td className="fsz-12 text-muted">
                    {item.receivedAt
                      ? new Date(item.receivedAt).toLocaleDateString("en-GB", {
                          timeZone: "Asia/Riyadh",
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : "—"}
                  </td>
                  <td><LastUpdated value={item.updatedAt} compact /></td>
                  <td className="text-end" onClick={(e) => e.stopPropagation()}>
                    <div className="d-flex justify-content-end gap-1">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        title={t("enquiries.details", "Details")}
                        onClick={() => onSelectEnquiry(item)}
                      >
                        <i className="fal fa-eye"></i>
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        title={t("enquiries.delete", "Move to Trash")}
                        onClick={(e) => handleDelete(e, item)}
                      >
                        <i className="fal fa-trash-alt"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="card-footer bg-white border-top py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="fsz-12 text-muted">
            {t("common.showing", "Showing")} {(page - 1) * 50 + 1} -{" "}
            {Math.min(page * 50, filtered)} {t("common.of", "of")} {filtered}{" "}
            {t("enquiries.items", "items")}
          </div>
          <nav>
            <ul className="pagination pagination-sm mb-0">
              <li className={`page-item ${page <= 1 ? "disabled" : ""}`}>
                <button
                  className="page-link"
                  onClick={() => onPageChange(page - 1)}
                  disabled={page <= 1}
                >
                  <i className="fal fa-chevron-left"></i>
                </button>
              </li>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
                .map((p, idx, arr) => {
                  const showEllipsis = idx > 0 && p - arr[idx - 1] > 1;
                  return (
                    <span key={p} className="d-inline-flex">
                      {showEllipsis && <span className="page-link disabled">…</span>}
                      <li className={`page-item ${page === p ? "active" : ""}`}>
                        <button className="page-link" onClick={() => onPageChange(p)}>
                          {p}
                        </button>
                      </li>
                    </span>
                  );
                })}
              <li className={`page-item ${page >= totalPages ? "disabled" : ""}`}>
                <button
                  className="page-link"
                  onClick={() => onPageChange(page + 1)}
                  disabled={page >= totalPages}
                >
                  <i className="fal fa-chevron-right"></i>
                </button>
              </li>
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
}
