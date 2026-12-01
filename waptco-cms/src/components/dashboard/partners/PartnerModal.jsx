"use client";

import { useState, useEffect } from "react";
import { useI18n } from "@/hooks/useI18n";
import LastUpdated from "@/components/shared/LastUpdated";
import {
  RELATIONSHIP_TYPES,
  RELATIONSHIP_TYPE_LABEL_KEYS,
  usePartnerNextOrder,
  useCreatePartner,
  useUpdatePartner,
} from "@/hooks/usePartnersTechnologies";

const MAX_LOGO_BYTES = 5 * 1024 * 1024; // 5 MiB

export default function PartnerModal({ show, partner, heroCount, onClose }) {
  const { t, isRtl, statusText } = useI18n();
  const { data: nextOrder = 1 } = usePartnerNextOrder();
  const createPartner = useCreatePartner();
  const updatePartner = useUpdatePartner();

  const isEditing = Boolean(partner?.id);

  // Form State
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [sectorEn, setSectorEn] = useState("");
  const [sectorAr, setSectorAr] = useState("");
  const [descEn, setDescEn] = useState("");
  const [descAr, setDescAr] = useState("");
  const [relationshipType, setRelationshipType] = useState("Group company");
  const [groupEn, setGroupEn] = useState("");
  const [groupAr, setGroupAr] = useState("");
  const [basedInEn, setBasedInEn] = useState("");
  const [basedInAr, setBasedInAr] = useState("");
  const [linkLabelEn, setLinkLabelEn] = useState("");
  const [linkLabelAr, setLinkLabelAr] = useState("");
  const [sourceNoteEn, setSourceNoteEn] = useState("");
  const [sourceNoteAr, setSourceNoteAr] = useState("");
  const [externalLink, setExternalLink] = useState("");
  const [order, setOrder] = useState(nextOrder);
  const [published, setPublished] = useState(true);
  const [showInHero, setShowInHero] = useState(false);

  // Logo file state
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);

  useEffect(() => {
    if (partner) {
      setNameEn(partner.name?.en || "");
      setNameAr(partner.name?.ar || "");
      setSectorEn(partner.sector?.en || "");
      setSectorAr(partner.sector?.ar || "");
      setDescEn(partner.description?.en || "");
      setDescAr(partner.description?.ar || "");
      setRelationshipType(partner.relationshipType || "Group company");
      setGroupEn(partner.group?.en || "");
      setGroupAr(partner.group?.ar || "");
      setBasedInEn(partner.basedIn?.en || "");
      setBasedInAr(partner.basedIn?.ar || "");
      setLinkLabelEn(partner.linkLabel?.en || "");
      setLinkLabelAr(partner.linkLabel?.ar || "");
      setSourceNoteEn(partner.sourceNote?.en || "");
      setSourceNoteAr(partner.sourceNote?.ar || "");
      setExternalLink(partner.externalLink || "");
      setOrder(partner.order || 1);
      setPublished(partner.published !== undefined ? Boolean(partner.published) : true);
      setShowInHero(Boolean(partner.showInHero));
      setLogoFile(null);
      setLogoPreview(partner.logo || null);
    } else {
      setNameEn("");
      setNameAr("");
      setSectorEn("");
      setSectorAr("");
      setDescEn("");
      setDescAr("");
      setRelationshipType("Group company");
      setGroupEn("");
      setGroupAr("");
      setBasedInEn("");
      setBasedInAr("");
      setLinkLabelEn("");
      setLinkLabelAr("");
      setSourceNoteEn("");
      setSourceNoteAr("");
      setExternalLink("");
      setOrder(nextOrder);
      setPublished(true);
      setShowInHero(false);
      setLogoFile(null);
      setLogoPreview(null);
    }
  }, [partner, nextOrder]);

  if (!show) return null;

  const canShowInHero = showInHero || (heroCount !== undefined && heroCount < 3);

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isSvg = file.type === "image/svg+xml" || lowerName.endsWith(".svg");
    const isPng = file.type === "image/png" || lowerName.endsWith(".png");

    if (!isSvg && !isPng) {
      alert(t("partners.logoFormats", "Logo must be a transparent PNG or SVG."));
      e.target.value = "";
      return;
    }

    if (file.size > MAX_LOGO_BYTES) {
      alert(t("partners.logoTooLarge", "Logo file size must not exceed 5 MiB."));
      e.target.value = "";
      return;
    }

    setLogoFile(file);
    const objectUrl = URL.createObjectURL(file);
    setLogoPreview(objectUrl);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isEditing && !logoFile) {
      alert(t("partners.logoRequired", "Logo is required for new partner."));
      return;
    }

    const payload = {
      name: { en: nameEn.trim(), ar: nameAr.trim() },
      sector: { en: sectorEn.trim(), ar: sectorAr.trim() },
      description: { en: descEn.trim(), ar: descAr.trim() },
      relationshipType,
      group: { en: groupEn.trim(), ar: groupAr.trim() },
      basedIn: { en: basedInEn.trim(), ar: basedInAr.trim() },
      linkLabel: { en: linkLabelEn.trim(), ar: linkLabelAr.trim() },
      sourceNote: { en: sourceNoteEn.trim(), ar: sourceNoteAr.trim() },
      externalLink: externalLink.trim() || null,
      order: Number(order),
      published,
      showInHero,
    };

    if (isEditing) {
      await updatePartner.mutateAsync({ id: partner.id, payload, logoFile });
    } else {
      await createPartner.mutateAsync({ payload, logoFile });
    }
    onClose();
  };

  return (
    <>
      <div
        className="modal fade show d-block"
        tabIndex="-1"
        style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1055 }}
      >
        <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
          <div className="modal-content border-0 shadow">
            <div className="modal-header border-bottom py-3">
              <h5 className="modal-title fsz-16">
                <i className="fal fa-handshake me-2 text-primary"></i>
                {isEditing
                  ? t("partners.editPartner", "Edit Partner Profile")
                  : t("partners.addPartner", "Add Partner / Group Company")}
              </h5>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Close"
              ></button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body p-4">
                {isEditing && <div className="mb-3"><LastUpdated value={partner?.updatedAt} /></div>}
                {/* Basic Info: Name & Sector */}
                <div className="row g-3 mb-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("partners.nameEn", "Partner Name (EN) *")}
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. SESCO Water Solutions"
                      value={nameEn}
                      onChange={(e) => setNameEn(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("partners.nameAr", "Partner Name (AR) *")}
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control form-control-sm"
                      placeholder="مثال: سيسكو لحلول المياه"
                      value={nameAr}
                      onChange={(e) => setNameAr(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="row g-3 mb-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("partners.sectorEn", "Sector / Technology Focus (EN) *")}
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. Seawater Desalination"
                      value={sectorEn}
                      onChange={(e) => setSectorEn(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("partners.sectorAr", "Sector / Technology Focus (AR) *")}
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control form-control-sm"
                      placeholder="مثال: تحلية مياه البحر"
                      value={sectorAr}
                      onChange={(e) => setSectorAr(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Relationship Type & External Link */}
                <div className="row g-3 mb-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("partners.relationshipType", "Relationship Type *")}
                    </label>
                    <select
                      className="form-select form-select-sm"
                      value={relationshipType}
                      onChange={(e) => setRelationshipType(e.target.value)}
                      required
                    >
                      {RELATIONSHIP_TYPES.map((rt) => (
                        <option key={rt} value={rt}>
                          {t(RELATIONSHIP_TYPE_LABEL_KEYS[rt], rt)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("partners.externalLink", "Website Link (Optional)")}
                    </label>
                    <input
                      type="url"
                      className="form-control form-control-sm"
                      placeholder="https://example.com"
                      value={externalLink}
                      onChange={(e) => setExternalLink(e.target.value)}
                    />
                  </div>
                </div>

                {/* Description */}
                <div className="row g-3 mb-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("partners.descEn", "Description (EN) *")}
                    </label>
                    <textarea
                      className="form-control form-control-sm"
                      rows="3"
                      placeholder="Comprehensive overview of capabilities"
                      value={descEn}
                      onChange={(e) => setDescEn(e.target.value)}
                      required
                    ></textarea>
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("partners.descAr", "Description (AR) *")}
                    </label>
                    <textarea
                      dir="rtl"
                      className="form-control form-control-sm"
                      rows="3"
                      placeholder="نبذة شاملة عن القدرات والأنشطة"
                      value={descAr}
                      onChange={(e) => setDescAr(e.target.value)}
                      required
                    ></textarea>
                  </div>
                </div>

                {/* Optional Localized Details (Group, Based In, Link Label, Source Note) */}
                <div className="card p-3 bg-light border mb-3">
                  <h6 className="fsz-13 text-dark fw-bold mb-3">
                    {t("partners.additionalDetails", "Additional Details (Optional)")}
                  </h6>
                  <div className="row g-3 mb-2">
                    <div className="col-12 col-md-6">
                      <label className="form-label fsz-11 text-muted mb-1">Group (EN / AR)</label>
                      <div className="input-group input-group-sm">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="EN"
                          value={groupEn}
                          onChange={(e) => setGroupEn(e.target.value)}
                        />
                        <input
                          type="text"
                          dir="rtl"
                          className="form-control"
                          placeholder="AR"
                          value={groupAr}
                          onChange={(e) => setGroupAr(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label fsz-11 text-muted mb-1">Based In (EN / AR)</label>
                      <div className="input-group input-group-sm">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="EN e.g. Dammam, Saudi Arabia"
                          value={basedInEn}
                          onChange={(e) => setBasedInEn(e.target.value)}
                        />
                        <input
                          type="text"
                          dir="rtl"
                          className="form-control"
                          placeholder="AR مثال: الدمام، المملكة العربية السعودية"
                          value={basedInAr}
                          onChange={(e) => setBasedInAr(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label fsz-11 text-muted mb-1">Custom Link Label (EN / AR)</label>
                      <div className="input-group input-group-sm">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="EN e.g. Visit Corporate Website"
                          value={linkLabelEn}
                          onChange={(e) => setLinkLabelEn(e.target.value)}
                        />
                        <input
                          type="text"
                          dir="rtl"
                          className="form-control"
                          placeholder="AR"
                          value={linkLabelAr}
                          onChange={(e) => setLinkLabelAr(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label fsz-11 text-muted mb-1">Source Note (EN / AR)</label>
                      <div className="input-group input-group-sm">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="EN"
                          value={sourceNoteEn}
                          onChange={(e) => setSourceNoteEn(e.target.value)}
                        />
                        <input
                          type="text"
                          dir="rtl"
                          className="form-control"
                          placeholder="AR"
                          value={sourceNoteAr}
                          onChange={(e) => setSourceNoteAr(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Order, Status & Hero Selection */}
                <div className="row g-3 mb-3 p-3 bg-light rounded border">
                  <div className="col-12 col-md-4">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("common.order", "Order *")}
                    </label>
                    <input
                      type="number"
                      min="1"
                      className="form-control form-control-sm"
                      value={order}
                      onChange={(e) => setOrder(e.target.value)}
                      required
                    />
                    <small className="text-muted fsz-11">
                      Unique active order index
                    </small>
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("common.status", "Status")}
                    </label>
                    <select
                      className="form-select form-select-sm"
                      value={published ? "true" : "false"}
                      onChange={(e) => setPublished(e.target.value === "true")}
                    >
                      <option value="true">{statusText("Published")}</option>
                      <option value="false">{statusText("Hidden")}</option>
                    </select>
                  </div>

                  <div className="col-12 col-md-4 d-flex align-items-center pt-3">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="heroPartnerCheck"
                        checked={showInHero}
                        disabled={!canShowInHero}
                        onChange={(e) => {
                          if (e.target.checked && (heroCount === undefined || heroCount >= 3)) return;
                          setShowInHero(e.target.checked);
                        }}
                      />
                      <label
                        className="form-check-label fsz-12 fw-500"
                        htmlFor="heroPartnerCheck"
                      >
                        <i className="fas fa-star text-warning me-1"></i>
                        {t("partners.showInHero", "Display in Hero Section")}
                      </label>
                      <div className="text-muted fsz-11">
                        {heroCount === undefined ? "Checking hero slots…" : `${heroCount}/3 hero partners`}
                        {!canShowInHero && " · Maximum reached"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Logo Upload */}
                <div className="border rounded p-3 mb-3">
                  <h6 className="fsz-13 text-dark fw-bold mb-2">
                    <i className="fal fa-image me-2"></i>
                    {t("partners.partnerLogo", "Partner Logo *")}
                  </h6>
                  <p className="text-muted fsz-12 mb-3">
                    Must be PNG with alpha transparency or safe SVG with viewBox width.
                    Minimum width 400px. Maximum size 5 MiB.
                  </p>

                  <div className="d-flex align-items-center gap-3">
                    {logoPreview && (
                      <div
                        className="p-2 border rounded bg-white d-flex align-items-center justify-content-center"
                        style={{ width: "120px", height: "70px" }}
                      >
                        <img
                          src={logoPreview}
                          alt="Logo Preview"
                          style={{
                            maxWidth: "100%",
                            maxHeight: "100%",
                            objectFit: "contain",
                          }}
                        />
                      </div>
                    )}
                    <div className="flex-fill">
                      <input
                        type="file"
                        accept="image/png,image/svg+xml"
                        className="form-control form-control-sm"
                        onChange={handleLogoChange}
                      />
                      <div className="text-muted fsz-11 mt-1">
                        {isEditing
                          ? "Leave empty to keep existing logo."
                          : "Upload the partner logo (transparent PNG/SVG >=400px)."}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-footer border-top py-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onClose}
                >
                  {t("common.cancel", "Cancel")}
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={createPartner.isPending || updatePartner.isPending}
                >
                  {createPartner.isPending || updatePartner.isPending ? (
                    <>
                      <i className="fal fa-spinner fa-spin me-1"></i>
                      {t("common.saving", "Saving...")}
                    </>
                  ) : isEditing ? (
                    t("common.saveChanges", "Save Changes")
                  ) : (
                    t("partners.createPartner", "Create Partner")
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
