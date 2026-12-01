"use client";

import Link from "next/link";
import { useI18n } from "@/hooks/useI18n";

const MODULE_DEFINITIONS = [
  { key: "settings", labelKey: "nav.settings", link: "/dashboard/settings" },
  { key: "resources", labelKey: "nav.resources", link: "/dashboard/resources" },
  { key: "partnersTechnologies", labelKey: "nav.partners", link: "/dashboard/partners" },
  { key: "chemicalCatalogue", labelKey: "nav.chemicalCatalogue", link: "/dashboard/chemical-catalogue" },
  { key: "solutions", labelKey: "nav.solutions", link: "/dashboard/solutions" },
  { key: "industriesApplications", labelKey: "nav.industries", link: "/dashboard/industries" },
  { key: "seo", labelKey: "nav.seo", link: "/dashboard/seo" },
  { key: "pagesHome", labelKey: "nav.pages", link: "/dashboard/pages" },
];

export default function ContentReadiness({ arabic, loading }) {
  const { t } = useI18n();

  if (loading) {
    return (
      <div className="card border-0 radius-15 p-4 mt-4 placeholder-glow">
        <div className="placeholder col-6 mb-3 py-2"></div>
        <div className="placeholder col-12 mb-2 py-3"></div>
        <div className="placeholder col-12 mb-2 py-3"></div>
        <div className="placeholder col-12 mb-2 py-3"></div>
      </div>
    );
  }

  const items = MODULE_DEFINITIONS.map((def) => {
    const statusObj = arabic?.[def.key];
    const status = statusObj?.status || "unavailable";
    const missing = statusObj?.missing;
    return {
      ...def,
      status,
      missing,
    };
  });

  const totalMissing = items.reduce((acc, it) => acc + (typeof it.missing === "number" ? it.missing : 0), 0);

  return (
    <div className="card border-0 radius-15 p-4 mt-4 content-readiness shadow-sm">
      <div className="card-title py-2 pb-1 border-bottom">
        <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
          <div>
            <h5 className="mb-0 fsz-18 fw-bold">
              <i className="fal fa-language me-2 text-primary"></i>
              {t("overview.arabicReadiness") || "Arabic Content Readiness"}
            </h5>
            <small className="text-muted">
              {t("overview.arabicReadinessSub") || "Track Arabic copy completion across all backend modules"}
            </small>
          </div>
          <span className={`badge ${totalMissing === 0 ? "bg-success" : "bg-warning text-dark"} px-3 py-2 fsz-13`}>
            {totalMissing === 0
              ? (t("overview.allArabicComplete") || "All Arabic texts complete")
              : `${totalMissing} ${t("overview.fieldsMissing") || "missing Arabic fields"}`}
          </span>
        </div>
      </div>

      <div className="card-body p-0 pt-3">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light fsz-12 text-uppercase text-muted">
              <tr>
                <th>{t("common.module") || "Module"}</th>
                <th className="text-center">{t("common.status") || "Status"}</th>
                <th className="text-end">{t("overview.missingFields") || "Missing Fields"}</th>
                <th className="text-end">{t("common.actions") || "Action"}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const isAvailable = item.status === "available";
                const isComplete = isAvailable && item.missing === 0;
                return (
                  <tr key={item.key}>
                    <td className="fw-medium">{t(item.labelKey)}</td>
                    <td className="text-center">
                      {!isAvailable ? (
                        <span className="badge bg-secondary-subtle text-secondary px-2 py-1 fsz-12">
                          {t("overview.unavailable") || "Unavailable"}
                        </span>
                      ) : isComplete ? (
                        <span className="badge bg-success-subtle text-success px-2 py-1 fsz-12">
                          <i className="fal fa-check me-1"></i>
                          {t("overview.complete") || "Complete"}
                        </span>
                      ) : (
                        <span className="badge bg-warning-subtle text-warning-emphasis px-2 py-1 fsz-12">
                          <i className="fal fa-exclamation-triangle me-1"></i>
                          {t("overview.incomplete") || "Incomplete"}
                        </span>
                      )}
                    </td>
                    <td className="text-end fw-semibold">
                      {item.missing !== null && item.missing !== undefined ? (
                        item.missing === 0 ? (
                          <span className="text-success">0</span>
                        ) : (
                          <span className="text-danger">+{item.missing}</span>
                        )
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="text-end">
                      <Link href={item.link} className="btn btn-sm btn-outline-primary py-0 px-2 fsz-12">
                        {t("common.edit") || "Edit"}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
