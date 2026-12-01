"use client";

import Link from "next/link";
import { useI18n } from "@/hooks/useI18n";

export default function LatestMessages({ enquiries, loading }) {
  const { t } = useI18n();

  if (loading) {
    return (
      <div className="card border-0 radius-15 p-4 mt-4 placeholder-glow">
        <div className="placeholder col-6 mb-3 py-2"></div>
        <div className="placeholder col-12 mb-2 py-3"></div>
        <div className="placeholder col-12 mb-2 py-3"></div>
      </div>
    );
  }

  const list = Array.isArray(enquiries) ? enquiries : [];

  return (
    <div className="card border-0 radius-15 p-4 mt-4 latest-messages shadow-sm h-100">
      <div className="card-title py-2 pb-1 border-bottom d-flex align-items-center justify-content-between mb-3">
        <h5 className="mb-0 fsz-18 fw-bold">
          <i className="fal fa-envelope-open-text me-2 text-primary"></i>
          {t("overview.latestEnquiries") || "Latest Enquiries"}
        </h5>
        <Link href="/dashboard/enquiries" className="fsz-13 text-primary text-decoration-none fw-medium">
          {t("common.viewAll") || "View all"} &rarr;
        </Link>
      </div>

      <div className="card-body p-0 pt-2">
        {list.length === 0 ? (
          <div className="text-center py-4 text-muted fsz-14">
            <i className="fal fa-inbox fa-2x mb-2 d-block opacity-50"></i>
            {t("overview.noEnquiries") || "No enquiries received yet"}
          </div>
        ) : (
          <ul className="messages-list list-unstyled mb-0">
            {list.map((item) => {
              const statusClass =
                item.status === "New"
                  ? "bg-danger text-white"
                  : item.status === "Reviewed"
                  ? "bg-warning text-dark"
                  : "bg-success text-white";
              return (
                <li
                  key={item.reference || item.id}
                  className="message-item p-3 border-bottom d-flex align-items-start justify-content-between gap-3 hover-bg-light rounded-2 transition"
                >
                  <div className="overflow-hidden">
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <span className="badge bg-dark fsz-11 font-monospace">{item.reference}</span>
                      <span className={`badge ${statusClass} fsz-10`}>{item.status}</span>
                      {item.language && (
                        <span className="badge bg-light text-muted border fsz-10">{item.language}</span>
                      )}
                    </div>
                    <div className="fw-semibold text-dark text-truncate fsz-14">
                      {item.fullName || "—"}
                    </div>
                    <div className="text-muted fsz-12 text-truncate">
                      {item.organisation ? `${item.organisation} • ` : ""}
                      {typeof item.type === "object" ? item.type?.en || item.type?.ar : item.type || ""}
                    </div>
                  </div>
                  <div className="text-end flex-shrink-0">
                    <div className="text-muted fsz-11">
                      {item.receivedAt ? item.receivedAt.slice(0, 10) : item.createdAt ? item.createdAt.slice(0, 10) : ""}
                    </div>
                    <Link
                      href={`/dashboard/enquiries?ref=${item.reference}`}
                      className="btn btn-sm btn-link p-0 fsz-12 text-decoration-none mt-1"
                    >
                      {t("common.open") || "Open"}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
