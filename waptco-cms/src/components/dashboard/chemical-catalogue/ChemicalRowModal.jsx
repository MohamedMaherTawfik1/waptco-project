"use client";

import { useState, useEffect } from "react";
import { useI18n } from "@/hooks/useI18n";
import LastUpdated from "@/components/shared/LastUpdated";
import {
  AVAILABILITY_OPTIONS,
  useChemicalCatalogueNextOrder,
  useCreateChemicalRow,
  useUpdateChemicalRow,
} from "@/hooks/useChemicalCatalogue";

export default function ChemicalRowModal({ show, row, onClose }) {
  const { t, isRtl } = useI18n();
  const { data: nextOrder = 1 } = useChemicalCatalogueNextOrder();
  const createRow = useCreateChemicalRow();
  const updateRow = useUpdateChemicalRow();

  const isEditing = Boolean(row?.id);

  const [categoryEn, setCategoryEn] = useState("");
  const [categoryAr, setCategoryAr] = useState("");
  const [families, setFamilies] = useState([{ en: "", ar: "" }]);
  const [availability, setAvailability] = useState("On enquiry");
  const [order, setOrder] = useState(nextOrder);

  useEffect(() => {
    if (row) {
      setCategoryEn(row.category?.en || "");
      setCategoryAr(row.category?.ar || "");
      setFamilies(
        row.families && row.families.length > 0
          ? row.families.map((f) => ({ en: f.en || "", ar: f.ar || "" }))
          : [{ en: "", ar: "" }]
      );
      setAvailability(
        typeof row.availability === "object"
          ? row.availability.code || "On enquiry"
          : row.availability || "On enquiry"
      );
      setOrder(row.order || 1);
    } else {
      setCategoryEn("");
      setCategoryAr("");
      setFamilies([{ en: "", ar: "" }]);
      setAvailability("On enquiry");
      setOrder(nextOrder);
    }
  }, [row, nextOrder]);

  if (!show) return null;

  const handleFamilyChange = (index, field, value) => {
    setFamilies((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleAddFamily = () => {
    setFamilies((prev) => [...prev, { en: "", ar: "" }]);
  };

  const handleRemoveFamily = (index) => {
    if (families.length <= 1) return;
    setFamilies((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate families
    const cleanedFamilies = families.map((f) => ({
      en: f.en.trim(),
      ar: f.ar.trim(),
    }));

    for (let i = 0; i < cleanedFamilies.length; i++) {
      if (!cleanedFamilies[i].en || !cleanedFamilies[i].ar) {
        alert(
          t(
            "chemical.familyRequired",
            `Family #${i + 1} requires both English and Arabic names.`
          )
        );
        return;
      }
    }

    const payload = {
      category: { en: categoryEn.trim(), ar: categoryAr.trim() },
      families: cleanedFamilies,
      availability,
      order: Number(order),
    };

    if (isEditing) {
      await updateRow.mutateAsync({ id: row.id, payload });
    } else {
      await createRow.mutateAsync(payload);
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
        <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
          <div className="modal-content border-0 shadow">
            <div className="modal-header border-bottom py-3">
              <h5 className="modal-title fsz-16">
                <i className="fal fa-flask me-2 text-primary"></i>
                {isEditing
                  ? t("chemical.editRow", "Edit Chemical Catalogue Item")
                  : t("chemical.addRow", "Add Chemical Catalogue Item")}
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
                {isEditing && <div className="mb-3"><LastUpdated value={row?.updatedAt} /></div>}
                {/* Category */}
                <h6 className="fsz-13 text-dark fw-bold mb-3">
                  {t("chemical.categoryInfo", "Chemical Category")}
                </h6>
                <div className="row g-3 mb-4">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("chemical.categoryEn", "Category (EN) *")}
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. Membrane Chemicals"
                      value={categoryEn}
                      onChange={(e) => setCategoryEn(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("chemical.categoryAr", "Category (AR) *")}
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control form-control-sm"
                      placeholder="مثال: كيماويات الأغشية"
                      value={categoryAr}
                      onChange={(e) => setCategoryAr(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Families dynamic list */}
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h6 className="fsz-13 text-dark fw-bold mb-0">
                    {t("chemical.chemicalFamilies", "Chemical Families *")}
                  </h6>
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm py-1 px-2 fsz-11"
                    onClick={handleAddFamily}
                  >
                    <i className="fal fa-plus me-1"></i>
                    {t("chemical.addFamily", "Add Family")}
                  </button>
                </div>
                <p className="text-muted fsz-12 mb-3">
                  Each family represents a product family / type within this category. Both EN and AR are required.
                </p>

                <div className="d-flex flex-column gap-2 mb-4">
                  {families.map((fam, idx) => (
                    <div
                      key={idx}
                      className="d-flex align-items-center gap-2 p-2 bg-light rounded border"
                    >
                      <span className="badge bg-secondary fsz-11">{idx + 1}</span>
                      <div className="row g-2 flex-fill">
                        <div className="col-12 col-md-6">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Family name (EN) e.g. Antiscalants"
                            value={fam.en}
                            onChange={(e) =>
                              handleFamilyChange(idx, "en", e.target.value)
                            }
                            required
                          />
                        </div>
                        <div className="col-12 col-md-6">
                          <input
                            type="text"
                            dir="rtl"
                            className="form-control form-control-sm"
                            placeholder="اسم العائلة (AR) مثال: مانعات الترسب"
                            value={fam.ar}
                            onChange={(e) =>
                              handleFamilyChange(idx, "ar", e.target.value)
                            }
                            required
                          />
                        </div>
                      </div>
                      {families.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm p-1"
                          title="Remove family"
                          onClick={() => handleRemoveFamily(idx)}
                        >
                          <i className="fal fa-trash-alt"></i>
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Availability & Order */}
                <div className="row g-3 p-3 bg-light rounded border mb-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("chemical.availability", "Availability Status *")}
                    </label>
                    <select
                      className="form-select form-select-sm"
                      value={availability}
                      onChange={(e) => setAvailability(e.target.value)}
                    >
                      {AVAILABILITY_OPTIONS.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                          {isRtl ? opt.ar : opt.en} ({opt.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("common.order", "Display Order *")}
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
                  disabled={createRow.isPending || updateRow.isPending}
                >
                  {createRow.isPending || updateRow.isPending ? (
                    <>
                      <i className="fal fa-spinner fa-spin me-1"></i>
                      {t("common.saving", "Saving...")}
                    </>
                  ) : isEditing ? (
                    t("common.saveChanges", "Save Changes")
                  ) : (
                    t("chemical.createRow", "Create Catalogue Item")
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
