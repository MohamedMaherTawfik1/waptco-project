"use client";

import { useI18n } from "@/hooks/useI18n";
import LastUpdated from "@/components/shared/LastUpdated";
import { useDeleteResource } from "@/hooks/useResources";

export default function ResourcesTable({
  data = [],
  meta,
  isLoading,
  onEditResource,
  onCreateResource,
}) {
  const { t, isRtl, statusText } = useI18n();
  const deleteResource = useDeleteResource();

  const total = meta?.total ?? 0;
  const displayed = meta?.displayed ?? data.length;

  const handleDelete = async (item) => {
    if (
      !window.confirm(
        t(
          "resources.deleteConfirm",
          `Are you sure you want to move resource "${item.title?.en}" to Trash?`
        )
      )
    ) {
      return;
    }
    await deleteResource.mutateAsync(item.id);
  };

  if (isLoading) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body p-5 text-center text-muted">
          <i className="fal fa-spinner fa-spin fa-2x mb-3 text-primary"></i>
          <div>{t("common.loading", "Loading resources...")}</div>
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
            <i className="fal fa-books fa-2x"></i>
          </div>
          <h6>{t("resources.empty", "No resources in library")}</h6>
          <p className="fsz-13 text-muted mb-3">
            {t(
              "resources.emptyDesc",
              "Add your technical guides, brochures, specifications, and data sheets."
            )}
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onCreateResource}
          >
            <i className="fal fa-plus me-1"></i>
            {t("resources.addResource", "Add Resource")}
          </button>
        </div>
      </div>
    );
  }

  if (displayed === 0) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body p-5 text-center text-muted">
          <div
            className="icon-60 rounded-circle bg-light d-flex align-items-center justify-content-center mx-auto mb-3"
            style={{ width: "60px", height: "60px" }}
          >
            <i className="fal fa-filter fa-2x"></i>
          </div>
          <h6>{t("resources.emptyFiltered", "No resources match your filter")}</h6>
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
          <thead className="table-light fsz-12 text-muted text-uppercase">
            <tr>
              <th style={{ width: "60px" }}>{t("common.order", "Order")}</th>
              <th>{t("resources.title", "Title & Category")}</th>
              <th style={{ width: "110px" }}>{t("resources.format", "Format")}</th>
              <th style={{ minWidth: "180px" }}>{t("resources.files", "Files & Attachments")}</th>
              <th style={{ width: "100px" }}>{t("common.status", "Status")}</th>
              <th style={{ minWidth: "190px" }}>{t("common.lastUpdated", "Last Updated")}</th>
              <th style={{ width: "90px" }} className="text-end">
                {t("common.actions", "Actions")}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.id}>
                <td>
                  <div className="d-flex align-items-center gap-1">
                    <span className="badge bg-light text-dark border">
                      {item.order}
                    </span>
                    {item.featured && (
                      <i
                        className="fas fa-star text-warning"
                        title={t("resources.featuredHero", "Featured")}
                      ></i>
                    )}
                  </div>
                </td>

                <td>
                  <div className="d-flex flex-column">
                    <div className="d-flex align-items-center gap-2">
                      <span className="fw-semibold text-dark fsz-13">
                        {item.title?.en}
                      </span>
                      {item.missingArabic && (
                        <span
                          className="badge bg-warning-subtle text-warning-emphasis border fsz-10"
                          title="Missing Arabic translation in title or description"
                        >
                          AR missing
                        </span>
                      )}
                    </div>
                    {item.title?.ar && (
                      <div className="text-muted fsz-11" dir="rtl">
                        {item.title.ar}
                      </div>
                    )}
                    <div className="mt-1">
                      <span className="badge bg-secondary-subtle text-secondary border fsz-11">
                        {item.category?.name?.[isRtl ? "ar" : "en"] ||
                          item.category?.name?.en ||
                          "No category"}
                      </span>
                    </div>
                  </div>
                </td>

                <td>
                  <div className="fsz-12">
                    <span
                      className={`badge border fsz-11 ${
                        item.format === "PDF"
                          ? "bg-light text-dark"
                          : "bg-info-subtle text-info border-info-subtle"
                      }`}
                    >
                      {item.format}
                    </span>
                    {item.format === "PDF" && item.pages && (
                      <div className="text-muted fsz-11 mt-1">
                        {item.pages} {t("resources.pagesCount", "pages")}
                      </div>
                    )}
                  </div>
                </td>

                <td>
                  {item.format === "Listing" ? (
                    <span className="text-muted fsz-11 fst-italic">
                      No file needed
                    </span>
                  ) : (
                    <div className="d-flex flex-column gap-1 fsz-11">
                      <div className="d-flex align-items-center gap-1">
                        <span className="fw-500">EN:</span>
                        {item.fileEn ? (
                          <span className="text-success text-truncate" title={item.fileEn.name}>
                            <i className="fal fa-check-circle me-1"></i>
                            {item.fileEn.name} ({(item.fileEn.size / 1024 / 1024).toFixed(2)} MB)
                          </span>
                        ) : (
                          <span className="text-danger">
                            <i className="fal fa-times-circle me-1"></i>
                            Not uploaded
                          </span>
                        )}
                      </div>
                      <div className="d-flex align-items-center gap-1">
                        <span className="fw-500">AR:</span>
                        {item.fileAr ? (
                          <span className="text-success text-truncate" title={item.fileAr.name}>
                            <i className="fal fa-check-circle me-1"></i>
                            {item.fileAr.name} ({(item.fileAr.size / 1024 / 1024).toFixed(2)} MB)
                          </span>
                        ) : (
                          <span className="text-muted">
                            <i className="fal fa-minus me-1"></i>
                            Fallback to EN
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </td>

                <td>
                  <span
                    className={`badge fsz-11 ${
                      item.status === "Published"
                        ? "bg-success text-white"
                        : "bg-secondary text-white"
                    }`}
                  >
                    {statusText(item.status)}
                  </span>
                </td>

                <td><LastUpdated value={item.updatedAt} compact /></td>

                <td className="text-end">
                  <div className="d-flex justify-content-end gap-1">
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm p-1"
                      title={t("common.edit", "Edit")}
                      onClick={() => onEditResource(item)}
                    >
                      <i className="fal fa-edit"></i>
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm p-1"
                      title={t("common.delete", "Move to Trash")}
                      onClick={() => handleDelete(item)}
                      disabled={deleteResource.isPending}
                    >
                      <i className="fal fa-trash-alt"></i>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
