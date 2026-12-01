"use client";

import { useI18n } from "@/hooks/useI18n";
import { computeSeoHealth, countMissingSeoArabic, getSeoPagePath } from "@/hooks/useSeo";
import LastUpdated from "@/components/shared/LastUpdated";

export default function SeoTable({ data = [], onEdit }) {
  const { t, isRtl, statusText } = useI18n();

  return (
    <div className="card border-0 shadow-sm">
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light fsz-12 text-muted text-uppercase">
            <tr>
              <th style={{ width: "110px" }}>Key</th>
              <th>{t("seo.page", "Page")}</th>
              <th>{t("seo.metaTitle", "Meta Title & Suffix")}</th>
              <th style={{ minWidth: "220px" }}>{t("seo.metaDescription", "Meta Description")}</th>
              <th style={{ width: "110px" }}>{t("seo.image", "Share Image")}</th>
              <th style={{ width: "90px" }}>{t("seo.health", "Health")}</th>
              <th style={{ minWidth: "190px" }}>{t("common.lastUpdated", "Last Updated")}</th>
              <th style={{ width: "80px" }} className="text-end">
                {t("common.actions", "Actions")}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => {
              const health = computeSeoHealth(
                item.metaTitle?.en,
                item.metaDescription?.en
              );

              const healthClass =
                health === "Good"
                  ? "bg-success text-white"
                  : health === "Warning"
                  ? "bg-warning text-dark"
                  : "bg-danger text-white";

              const missingAr =
                item.metaTitle || item.metaDescription
                  ? countMissingSeoArabic(item)
                  : (item.missingArabic ?? 0);

              return (
                <tr key={item.key}>
                  <td>
                    <span className="badge bg-dark fsz-11">{item.key}</span>
                  </td>

                  <td>
                    <div className="fw-semibold text-dark fsz-13">
                      {item.name || item.key}
                    </div>
                    <div className="text-muted fsz-11">
                      <code>{getSeoPagePath(item, "en")}</code>
                    </div>
                    {missingAr > 0 && (
                      <span className="badge bg-warning-subtle text-warning-emphasis border fsz-10 mt-1">
                        {missingAr} AR missing
                      </span>
                    )}
                  </td>

                  <td>
                    <div className="fsz-12">
                      {item.fullTitle?.en ? (
                        <span className="fw-500 text-dark">
                          {item.fullTitle.en}
                        </span>
                      ) : (
                        <span className="text-muted fst-italic">
                          Not configured
                        </span>
                      )}
                    </div>
                    {item.fullTitle?.ar && (
                      <div className="text-muted fsz-11" dir="rtl">
                        {item.fullTitle.ar}
                      </div>
                    )}
                  </td>

                  <td>
                    <div
                      className="text-muted fsz-12 text-truncate"
                      style={{ maxWidth: "260px" }}
                      title={item.metaDescription?.en || ""}
                    >
                      {item.metaDescription?.en || (
                        <span className="fst-italic text-muted">
                          No description
                        </span>
                      )}
                    </div>
                    {item.metaDescription?.ar && (
                      <div
                        className="text-muted fsz-11 text-truncate"
                        style={{ maxWidth: "260px" }}
                        dir="rtl"
                      >
                        {item.metaDescription.ar}
                      </div>
                    )}
                  </td>

                  <td>
                    {item.effectiveImage ? (
                      <div className="d-flex align-items-center gap-1">
                        <img
                          src={item.effectiveImage}
                          alt=""
                          className="rounded border"
                          style={{
                            width: "38px",
                            height: "22px",
                            objectFit: "cover",
                          }}
                        />
                        <span className="fsz-10 text-muted">
                          {item.imageSource === "Default" ? "Default" : "Custom"}
                        </span>
                      </div>
                    ) : (
                      <span className="text-muted fsz-11 fst-italic">None</span>
                    )}
                  </td>

                  <td>
                    <span className={`badge fsz-11 ${healthClass}`}>
                      {statusText(health)}
                    </span>
                  </td>

                  <td><LastUpdated value={item.updatedAt} compact /></td>

                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm p-1"
                      title={t("common.edit", "Edit")}
                      onClick={() => onEdit(item)}
                    >
                      <i className="fal fa-edit"></i>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
