"use client";

import { useI18n } from "@/hooks/useI18n";
import { useDeleteChemicalRow } from "@/hooks/useChemicalCatalogue";
import LastUpdated from "@/components/shared/LastUpdated";

export default function ChemicalCatalogueTable({
  data = [],
  meta,
  isLoading,
  onEditRow,
  onCreateRow,
}) {
  const { t, isRtl } = useI18n();
  const deleteRow = useDeleteChemicalRow();

  const total = meta?.total ?? data.length;

  const handleDelete = async (item) => {
    if (
      !window.confirm(
        t(
          "chemical.deleteConfirm",
          `Are you sure you want to move category "${item.category?.en}" to Trash?`
        )
      )
    ) {
      return;
    }
    await deleteRow.mutateAsync(item.id);
  };

  if (isLoading) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body p-5 text-center text-muted">
          <i className="fal fa-spinner fa-spin fa-2x mb-3 text-primary"></i>
          <div>{t("common.loading", "Loading chemical catalogue...")}</div>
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
            <i className="fal fa-flask fa-2x"></i>
          </div>
          <h6>{t("chemical.empty", "No catalogue items found")}</h6>
          <p className="fsz-13 text-muted mb-3">
            {t(
              "chemical.emptyDesc",
              "Add chemical categories, product families, and availability statuses."
            )}
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onCreateRow}
          >
            <i className="fal fa-plus me-1"></i>
            {t("chemical.addRow", "Add Catalogue Item")}
          </button>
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
              <th style={{ minWidth: "180px" }}>{t("chemical.category", "Category")}</th>
              <th>{t("chemical.families", "Chemical Families")}</th>
              <th style={{ width: "140px" }}>{t("chemical.availability", "Availability")}</th>
              <th style={{ minWidth: "190px" }}>{t("common.lastUpdated", "Last Updated")}</th>
              <th style={{ width: "90px" }} className="text-end">
                {t("common.actions", "Actions")}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => {
              const availabilityLabel =
                typeof item.availability === "object"
                  ? isRtl
                    ? item.availability.ar
                    : item.availability.en
                  : item.availability;

              const availabilityBadgeClass =
                (typeof item.availability === "object"
                  ? item.availability.code
                  : item.availability) === "In stock"
                  ? "bg-success text-white"
                  : (typeof item.availability === "object"
                      ? item.availability.code
                      : item.availability) === "Custom"
                  ? "bg-info text-white"
                  : "bg-secondary text-white";

              return (
                <tr key={item.id}>
                  <td>
                    <span className="badge bg-light text-dark border">
                      {item.order}
                    </span>
                  </td>

                  <td>
                    <div className="d-flex flex-column">
                      <div className="d-flex align-items-center gap-2">
                        <span className="fw-semibold text-dark fsz-13">
                          {item.category?.en}
                        </span>
                        {item.missingArabic && (
                          <span
                            className="badge bg-warning-subtle text-warning-emphasis border fsz-10"
                            title="Missing Arabic translations"
                          >
                            AR missing
                          </span>
                        )}
                      </div>
                      {item.category?.ar && (
                        <div className="text-muted fsz-11" dir="rtl">
                          {item.category.ar}
                        </div>
                      )}
                    </div>
                  </td>

                  <td>
                    <div className="d-flex flex-wrap gap-1">
                      {item.families?.map((fam, idx) => (
                        <span
                          key={idx}
                          className="badge bg-light text-dark border fsz-11"
                        >
                          {isRtl ? fam.ar || fam.en : fam.en || fam.ar}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td>
                    <span className={`badge fsz-11 ${availabilityBadgeClass}`}>
                      {availabilityLabel}
                    </span>
                  </td>

                  <td><LastUpdated value={item.updatedAt} compact /></td>

                  <td className="text-end">
                    <div className="d-flex justify-content-end gap-1">
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm p-1"
                        title={t("common.edit", "Edit")}
                        onClick={() => onEditRow(item)}
                      >
                        <i className="fal fa-edit"></i>
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm p-1"
                        title={t("common.delete", "Move to Trash")}
                        onClick={() => handleDelete(item)}
                        disabled={deleteRow.isPending}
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
    </div>
  );
}
