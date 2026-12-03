"use client";

import { useI18n } from "@/hooks/useI18n";
import { useUpdateEnquiryStatus, useDeleteEnquiry } from "@/hooks/useEnquiries";

export default function EnquiryDetailsOffcanvas({
  show,
  enquiry,
  onClose,
}) {
  const { t, isRtl, statusText } = useI18n();
  const updateStatus = useUpdateEnquiryStatus();
  const deleteEnquiry = useDeleteEnquiry();

  if (!enquiry) return null;

  const handleStatusChange = async (newStatus) => {
    if (newStatus === enquiry.status) return;
    await updateStatus.mutateAsync({
      reference: enquiry.reference,
      status: newStatus,
    });
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        t(
          "enquiries.deleteConfirm",
          `Are you sure you want to move enquiry ${enquiry.reference} to Trash?`
        )
      )
    ) {
      return;
    }
    await deleteEnquiry.mutateAsync(enquiry.reference);
    onClose();
  };

  const statusBadgeClass =
    enquiry.status === "New"
      ? "bg-primary text-white"
      : enquiry.status === "Reviewed"
      ? "bg-info text-white"
      : "bg-secondary text-white";

  return (
    <>
      <div
        className={`offcanvas offcanvas-end border-0 shadow ${show ? "show" : ""}`}
        tabIndex="-1"
        style={{
          visibility: show ? "visible" : "hidden",
          width: "500px",
          maxWidth: "100vw",
          zIndex: 1055,
        }}
      >
        <div className="offcanvas-header border-bottom py-3">
          <div className="d-flex align-items-center gap-2">
            <span className="badge bg-dark fsz-12">{enquiry.reference}</span>
            <h5 className="offcanvas-title fsz-16 mb-0">
              {t("enquiries.details", "Enquiry Details")}
            </h5>
          </div>
          <button
            type="button"
            className="btn-close text-reset"
            onClick={onClose}
            aria-label={t("common.close", "Close")}
          ></button>
        </div>

        <div className="offcanvas-body p-4 custom-scroll">
          {/* Header Card */}
          <div className="card border p-3 mb-3 bg-light">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <div>
                <h6 className="fsz-16 mb-1 text-dark">{enquiry.fullName}</h6>
                <div className="text-muted fsz-13">
                  <i className="fal fa-building me-1"></i>
                  {enquiry.organisation || "—"}
                </div>
              </div>
              <span className={`badge fsz-12 ${statusBadgeClass}`}>
                {statusText(enquiry.status)}
              </span>
            </div>

            <div className="d-flex flex-wrap gap-3 fsz-12 text-muted mt-2 pt-2 border-top">
              <div>
                <i className="fal fa-calendar me-1"></i>
                {enquiry.receivedAt
                  ? new Date(enquiry.receivedAt).toLocaleString("en-GB", {
                      timeZone: "Asia/Riyadh",
                      dateStyle: "medium",
                      timeStyle: "short",
                    })
                  : "—"}
              </div>
              <div>
                <i className="fal fa-globe me-1"></i>
                {enquiry.language || "EN"}
              </div>
            </div>
          </div>

          {/* Status Changer */}
          <div className="mb-4 p-3 border rounded">
            <label className="text-muted fsz-11 text-uppercase fw-600 d-block mb-2">
              {t("enquiries.changeStatus", "Change Status")}
            </label>
            <div className="btn-group w-100" role="group">
              {["New", "Reviewed", "Closed"].map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={updateStatus.isPending}
                  className={`btn btn-sm ${
                    enquiry.status === st ? "btn-primary" : "btn-outline-secondary"
                  }`}
                  onClick={() => handleStatusChange(st)}
                >
                  {statusText(st)}
                </button>
              ))}
            </div>
          </div>

          {/* Contact Details */}
          <div className="mb-4">
            <h6 className="fsz-13 text-muted text-uppercase fw-bold mb-3">
              {t("common.contactInfo", "Contact Information")}
            </h6>
            <div className="d-flex flex-column gap-3">
              <div className="d-flex align-items-center gap-3">
                <div
                  className="icon-36 rounded bg-light border d-flex align-items-center justify-content-center text-muted"
                  style={{ width: "36px", height: "36px", minWidth: "36px" }}
                >
                  <i className="fal fa-envelope"></i>
                </div>
                <div>
                  <div className="text-muted fsz-11">{t("enquiries.email", "Email")}</div>
                  <a
                    href={`mailto:${enquiry.email}`}
                    className="text-primary fsz-13 text-break"
                  >
                    {enquiry.email}
                  </a>
                </div>
              </div>

              {enquiry.telephone && (
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="icon-36 rounded bg-light border d-flex align-items-center justify-content-center text-muted"
                    style={{ width: "36px", height: "36px", minWidth: "36px" }}
                  >
                    <i className="fal fa-phone"></i>
                  </div>
                  <div>
                    <div className="text-muted fsz-11">
                      {t("enquiries.telephone", "Telephone")}
                    </div>
                    <a
                      href={`tel:${enquiry.telephone}`}
                      className="text-dark fsz-13"
                      dir="ltr"
                    >
                      {enquiry.telephone}
                    </a>
                  </div>
                </div>
              )}

              {enquiry.countryCity && (
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="icon-36 rounded bg-light border d-flex align-items-center justify-content-center text-muted"
                    style={{ width: "36px", height: "36px", minWidth: "36px" }}
                  >
                    <i className="fal fa-map-marker-alt"></i>
                  </div>
                  <div>
                    <div className="text-muted fsz-11">
                      {t("enquiries.countryCity", "Country / City")}
                    </div>
                    <div className="fsz-13 text-dark">{enquiry.countryCity}</div>
                  </div>
                </div>
              )}

              <div className="d-flex align-items-center gap-3">
                <div
                  className="icon-36 rounded bg-light border d-flex align-items-center justify-content-center text-muted"
                  style={{ width: "36px", height: "36px", minWidth: "36px" }}
                >
                  <i className="fal fa-tag"></i>
                </div>
                <div>
                  <div className="text-muted fsz-11">{t("enquiries.type", "Type")}</div>
                  <div className="fsz-13 text-dark">
                    {enquiry.typeName?.[isRtl ? "ar" : "en"] ||
                      enquiry.typeName?.en ||
                      enquiry.type}
                    {enquiry.typeName?.ar && enquiry.typeName?.en && (
                      <span className="text-muted fsz-11 ms-2">
                        ({isRtl ? enquiry.typeName.en : enquiry.typeName.ar})
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Message Content */}
          <div className="mb-4">
            <h6 className="fsz-13 text-muted text-uppercase fw-bold mb-2">
              {t("enquiries.message", "Message")}
            </h6>
            <div
              className="p-3 bg-light rounded border fsz-13 text-dark"
              style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}
            >
              {enquiry.message}
            </div>
          </div>

          {/* Technical Details (if any) */}
          {enquiry.technicalDetails && (
            <div className="mb-4">
              <h6 className="fsz-13 text-muted text-uppercase fw-bold mb-2">
                {t("enquiries.technicalDetails", "Technical Details")}
              </h6>
              <div
                className="p-3 bg-light rounded border fsz-13 text-dark"
                style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}
              >
                {enquiry.technicalDetails}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="pt-3 border-top d-flex justify-content-between align-items-center">
            <button
              type="button"
              className="btn btn-outline-danger btn-sm"
              onClick={handleDelete}
              disabled={deleteEnquiry.isPending}
            >
              <i className="fal fa-trash-alt me-1"></i>
              {t("enquiries.delete", "Move to Trash")}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
            >
              {t("common.close", "Close")}
            </button>
          </div>
        </div>
      </div>
      {show && (
        <div
          className="offcanvas-backdrop fade show"
          onClick={onClose}
          style={{ zIndex: 1050 }}
        ></div>
      )}
    </>
  );
}
