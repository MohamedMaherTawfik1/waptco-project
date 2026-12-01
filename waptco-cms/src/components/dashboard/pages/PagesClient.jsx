"use client";

import { useState } from "react";
import { useI18n } from "@/hooks/useI18n";
import { usePagesHome } from "@/hooks/usePagesHome";
import PageEditorModal from "./PageEditorModal";
import LastUpdated from "@/components/shared/LastUpdated";

export default function PagesClient() {
  const { t } = useI18n();
  const { data, isLoading } = usePagesHome();
  const [selectedKey, setSelectedKey] = useState(null);

  const pages = data?.data || [];

  return (
    <div className="container-fluid p-4">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1 text-dark fw-bold">
            {t("pages.title", "Pages & Content")}
          </h1>
          <p className="text-muted fsz-13 mb-0">
            {t(
              "pages.subtitle",
              "Manage content, sections, and shared blocks across the 7 website pages."
            )}
          </p>
        </div>
      </div>

      {/* Pages Table */}
      <div className="card border-0 shadow-sm">
        {isLoading ? (
          <div className="p-5 text-center text-muted">
            <i className="fal fa-spinner fa-spin fa-2x mb-3 text-primary"></i>
            <div>{t("common.loading", "Loading pages...")}</div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light fsz-12 text-muted text-uppercase">
                <tr>
                  <th style={{ width: "120px" }}>Key</th>
                  <th>{t("pages.name", "Page / Block Name")}</th>
                  <th>{t("pages.path", "Public Path")}</th>
                  <th style={{ width: "130px" }}>{t("pages.sections", "Sections")}</th>
                  <th style={{ width: "190px" }}>{t("common.lastUpdated", "Last Updated")}</th>
                  <th style={{ width: "100px" }} className="text-end">
                    {t("common.actions", "Actions")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {pages.map((p) => (
                  <tr key={p.key}>
                    <td>
                      <span className="badge bg-dark fsz-11">{p.key}</span>
                    </td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <span className="fw-semibold text-dark fsz-13">
                          {p.name}
                        </span>
                        {p.missingArabic > 0 && (
                          <span
                            className="badge bg-warning-subtle text-warning-emphasis border fsz-10"
                            title="Missing Arabic fields"
                          >
                            {p.missingArabic} AR
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      {p.path ? (
                        <code className="fsz-12">{p.path}</code>
                      ) : (
                        <span className="text-muted fsz-11 fst-italic">
                          Global Shared Blocks
                        </span>
                      )}
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border fsz-11">
                        {p.sections ?? 0} {t("pages.sectionsCount", "sections")}
                      </span>
                    </td>
                    <td className="fsz-12 text-muted">
                      <LastUpdated value={p.updatedAt || p.lastUpdatedAt} compact />
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm py-1 px-3 fsz-12"
                        onClick={() => setSelectedKey(p.key)}
                      >
                        <i className="fal fa-edit me-1"></i>
                        {t("pages.editContent", "Edit Content")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Editor Modal */}
      <PageEditorModal
        show={Boolean(selectedKey)}
        pageKey={selectedKey}
        onClose={() => setSelectedKey(null)}
      />
    </div>
  );
}
