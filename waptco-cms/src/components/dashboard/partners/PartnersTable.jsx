"use client";

import { useI18n } from "@/hooks/useI18n";
import {
  RELATIONSHIP_TYPE_LABEL_KEYS,
  useDeletePartner,
} from "@/hooks/usePartnersTechnologies";
import LastUpdated from "@/components/shared/LastUpdated";

export default function PartnersTable({
  data = [],
  meta,
  isLoading,
  onEditPartner,
  onCreatePartner,
}) {
  const { t, statusText } = useI18n();
  const deletePartner = useDeletePartner();

  const total = meta?.total ?? 0;
  const displayed = meta?.displayed ?? data.length;

  const handleDelete = async (item) => {
    if (
      !window.confirm(
        t(
          "partners.deleteConfirm",
          `Are you sure you want to move partner "${item.name?.en}" to Trash?`
        )
      )
    ) {
      return;
    }
    await deletePartner.mutateAsync(item.id);
  };

  if (isLoading) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body p-5 text-center text-muted">
          <i className="fal fa-spinner fa-spin fa-2x mb-3 text-primary"></i>
          <div>{t("common.loading", "Loading partners...")}</div>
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
            <i className="fal fa-handshake fa-2x"></i>
          </div>
          <h6>{t("partners.empty", "No partners found")}</h6>
          <p className="fsz-13 text-muted mb-3">
            {t(
              "partners.emptyDesc",
              "Add group companies and technology alliance partners."
            )}
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onCreatePartner}
          >
            <i className="fal fa-plus me-1"></i>
            {t("partners.addPartner", "Add Partner")}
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
          <h6>{t("partners.emptyFiltered", "No partners match your active filters")}</h6>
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
              <th style={{ width: "90px" }}>{t("partners.logo", "Logo")}</th>
              <th>{t("partners.name", "Partner Name & Sector")}</th>
              <th style={{ width: "160px" }}>{t("partners.relationshipType", "Type")}</th>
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
                    {item.showInHero && (
                      <i
                        className="fas fa-star text-warning"
                        title={t("partners.heroBadge", "Hero Partner")}
                      ></i>
                    )}
                  </div>
                </td>

                <td>
                  <div
                    className="p-1 border rounded bg-white d-flex align-items-center justify-content-center"
                    style={{ width: "60px", height: "40px" }}
                  >
                    {item.logo ? (
                      <img
                        src={item.logo}
                        alt={item.name?.en || ""}
                        style={{
                          maxWidth: "100%",
                          maxHeight: "100%",
                          objectFit: "contain",
                        }}
                      />
                    ) : (
                      <i className="fal fa-image text-muted"></i>
                    )}
                  </div>
                </td>

                <td>
                  <div className="d-flex flex-column">
                    <div className="d-flex align-items-center gap-2">
                      <span className="fw-semibold text-dark fsz-13">
                        {item.name?.en}
                      </span>
                      {item.missingArabic && (
                        <span
                          className="badge bg-warning-subtle text-warning-emphasis border fsz-10"
                          title="Missing Arabic fields"
                        >
                          AR missing
                        </span>
                      )}
                    </div>
                    {item.name?.ar && (
                      <div className="text-muted fsz-11" dir="rtl">
                        {item.name.ar}
                      </div>
                    )}
                    <div className="text-muted fsz-11 mt-1">
                      <span className="fw-500">{item.sector?.en}</span>
                      {item.basedIn?.en && <span> · {item.basedIn.en}</span>}
                    </div>
                  </div>
                </td>

                <td>
                  <span
                    className={`badge fsz-11 ${
                      item.relationshipType === "Group company"
                        ? "bg-primary-subtle text-primary border border-primary-subtle"
                        : "bg-info-subtle text-info-emphasis border border-info-subtle"
                    }`}
                  >
                    {t(
                      RELATIONSHIP_TYPE_LABEL_KEYS[item.relationshipType],
                      item.relationshipType
                    )}
                  </span>
                </td>

                <td>
                  <span
                    className={`badge fsz-11 ${
                      item.published
                        ? "bg-success text-white"
                        : "bg-secondary text-white"
                    }`}
                  >
                    {statusText(item.published ? "Published" : "Hidden")}
                  </span>
                </td>

                <td><LastUpdated value={item.updatedAt} compact /></td>

                <td className="text-end">
                  <div className="d-flex justify-content-end gap-1">
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm p-1"
                      title={t("common.edit", "Edit")}
                      onClick={() => onEditPartner(item)}
                    >
                      <i className="fal fa-edit"></i>
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm p-1"
                      title={t("common.delete", "Move to Trash")}
                      onClick={() => handleDelete(item)}
                      disabled={deletePartner.isPending}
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
