"use client";

import Link from "next/link";
import { useI18n } from "@/hooks/useI18n";

export default function RecentActivityWidget({ activities, loading }) {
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

  const list = Array.isArray(activities) ? activities : [];

  return (
    <div className="card border-0 radius-15 p-4 mt-4 shadow-sm h-100">
      <div className="card-title py-2 pb-1 border-bottom d-flex align-items-center justify-content-between mb-3">
        <h5 className="mb-0 fsz-18 fw-bold">
          <i className="fal fa-history me-2 text-primary"></i>
          {t("overview.recentActivity") || "Recent Activity"}
        </h5>
        <Link href="/dashboard/activity-log" className="fsz-13 text-primary text-decoration-none fw-medium">
          {t("common.viewAll") || "View all"} &rarr;
        </Link>
      </div>

      <div className="card-body p-0 pt-2">
        {list.length === 0 ? (
          <div className="text-center py-4 text-muted fsz-14">
            <i className="fal fa-clipboard-check fa-2x mb-2 d-block opacity-50"></i>
            {t("overview.noActivity") || "No activity recorded yet"}
          </div>
        ) : (
          <ul className="list-unstyled mb-0">
            {list.map((act) => (
              <li
                key={act.id}
                className="p-3 border-bottom d-flex align-items-start justify-content-between gap-3 hover-bg-light rounded-2 transition"
              >
                <div>
                  <div className="fsz-14 fw-medium text-dark">{act.description || act.type}</div>
                  <div className="text-muted fsz-12 mt-1">
                    <span className="fw-semibold text-secondary">{act.adminName || "System"}</span>
                    {act.itemType && (
                      <span className="badge bg-light text-muted border ms-2 fsz-10">
                        {act.itemType}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-end flex-shrink-0 text-muted fsz-11">
                  {act.occurredAt ? new Date(act.occurredAt).toLocaleString("en-GB", { timeZone: "Asia/Riyadh" }) : ""}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
