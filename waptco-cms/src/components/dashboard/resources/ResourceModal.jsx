"use client";

import { useState, useEffect, useMemo } from "react";
import { useI18n } from "@/hooks/useI18n";
import LastUpdated from "@/components/shared/LastUpdated";
import {
  normalizeResourceCategories,
  useResourceCategories,
  useResourceNextOrder,
  useCreateResource,
  useUpdateResource,
} from "@/hooks/useResources";

const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20 MiB

export default function ResourceModal({ show, resource, featuredCount, onClose }) {
  const { t, isRtl, statusText } = useI18n();
  const { data: categoriesData } = useResourceCategories();
  const categories = useMemo(
    () => normalizeResourceCategories(categoriesData),
    [categoriesData]
  );
  const defaultCategoryId = categories[0]?.id || "";
  const { data: nextOrder = 1 } = useResourceNextOrder();
  const createResource = useCreateResource();
  const updateResource = useUpdateResource();

  const isEditing = Boolean(resource?.id);

  // Form State
  const [titleEn, setTitleEn] = useState("");
  const [titleAr, setTitleAr] = useState("");
  const [descEn, setDescEn] = useState("");
  const [descAr, setDescAr] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [format, setFormat] = useState("PDF");
  const [pages, setPages] = useState("");
  const [featured, setFeatured] = useState(false);
  const [status, setStatus] = useState("Published");
  const [order, setOrder] = useState(nextOrder);

  // File State
  const [fileEn, setFileEn] = useState(null);
  const [fileAr, setFileAr] = useState(null);
  const [removeEn, setRemoveEn] = useState(false);
  const [removeAr, setRemoveAr] = useState(false);

  useEffect(() => {
    if (resource) {
      setTitleEn(resource.title?.en || "");
      setTitleAr(resource.title?.ar || "");
      setDescEn(resource.description?.en || "");
      setDescAr(resource.description?.ar || "");
      setCategoryId(resource.categoryId || resource.category?.id || "");
      setFormat(resource.format || "PDF");
      setPages(resource.pages != null ? String(resource.pages) : "");
      setFeatured(Boolean(resource.featured));
      setStatus(resource.status || "Published");
      setOrder(resource.order || 1);
      setFileEn(null);
      setFileAr(null);
      setRemoveEn(false);
      setRemoveAr(false);
    } else {
      setTitleEn("");
      setTitleAr("");
      setDescEn("");
      setDescAr("");
      setCategoryId(defaultCategoryId);
      setFormat("PDF");
      setPages("");
      setFeatured(false);
      setStatus("Published");
      setOrder(nextOrder);
      setFileEn(null);
      setFileAr(null);
      setRemoveEn(false);
      setRemoveAr(false);
    }
  }, [resource, nextOrder, defaultCategoryId]);

  if (!show) return null;

  const canFeature = featured || (featuredCount !== undefined && featuredCount < 3);

  const handleFileChange = (lang, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      alert(t("resources.pdfOnly", "Only PDF files are allowed."));
      e.target.value = "";
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      alert(t("resources.pdfTooLarge", "File is larger than 20 MiB limit."));
      e.target.value = "";
      return;
    }

    if (lang === "en") {
      setFileEn(file);
      setRemoveEn(false);
    } else {
      setFileAr(file);
      setRemoveAr(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!categoryId) {
      alert(t("resources.selectCategory", "Please select a category."));
      return;
    }

    if (descEn.trim() && !descAr.trim()) {
      alert(
        t(
          "resources.arabicDescRequired",
          "Arabic description is required when English description is provided."
        )
      );
      return;
    }

    const payload = {
      title: { en: titleEn.trim(), ar: titleAr.trim() },
      description: { en: descEn.trim(), ar: descAr.trim() },
      categoryId,
      format,
      pages: format === "PDF" && pages !== "" ? Number(pages) : null,
      featured,
      status,
      order: Number(order),
      removeEn: isEditing ? removeEn : false,
      removeAr: isEditing ? removeAr : false,
    };

    const files = {};
    if (fileEn) files.fileEn = fileEn;
    if (fileAr) files.fileAr = fileAr;

    if (isEditing) {
      await updateResource.mutateAsync({ id: resource.id, payload, files });
    } else {
      await createResource.mutateAsync({ payload, files });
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
                <i className="fal fa-file-pdf me-2 text-danger"></i>
                {isEditing
                  ? t("resources.editResource", "Edit Resource")
                  : t("resources.addResource", "Add Technical Resource")}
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
                {isEditing && <div className="mb-3"><LastUpdated value={resource?.updatedAt} /></div>}
                {/* Titles */}
                <div className="row g-3 mb-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("resources.titleEn", "Title (EN) *")}
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. Reverse Osmosis Technical Guide"
                      value={titleEn}
                      onChange={(e) => setTitleEn(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("resources.titleAr", "Title (AR) *")}
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control form-control-sm"
                      placeholder="مثال: الدليل الفني للتناضح العكسي"
                      value={titleAr}
                      onChange={(e) => setTitleAr(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Descriptions */}
                <div className="row g-3 mb-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("resources.descEn", "Description (EN)")}
                      <span className="text-muted ms-1 fsz-11">
                        ({descEn.length}/180)
                      </span>
                    </label>
                    <textarea
                      className="form-control form-control-sm"
                      rows="2"
                      maxLength={180}
                      placeholder="Brief overview (max 180 chars)"
                      value={descEn}
                      onChange={(e) => setDescEn(e.target.value)}
                    ></textarea>
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("resources.descAr", "Description (AR)")}
                      <span className="text-muted ms-1 fsz-11">
                        ({descAr.length}/180)
                      </span>
                    </label>
                    <textarea
                      dir="rtl"
                      className="form-control form-control-sm"
                      rows="2"
                      maxLength={180}
                      placeholder="نبذة موجزة (بحد أقصى 180 حرفاً)"
                      value={descAr}
                      onChange={(e) => setDescAr(e.target.value)}
                    ></textarea>
                  </div>
                </div>

                {/* Category & Format & Pages */}
                <div className="row g-3 mb-3">
                  <div className="col-12 col-md-4">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("resources.category", "Category *")}
                    </label>
                    <select
                      className="form-select form-select-sm"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      required
                    >
                      <option value="">{t("common.select", "Select...")}</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name?.[isRtl ? "ar" : "en"] || c.name?.en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-6 col-md-4">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("resources.format", "Format")}
                    </label>
                    <select
                      className="form-select form-select-sm"
                      value={format}
                      onChange={(e) => setFormat(e.target.value)}
                    >
                      <option value="PDF">PDF Document</option>
                      <option value="Listing">Listing Only (No file needed)</option>
                    </select>
                  </div>

                  {format === "PDF" && (
                    <div className="col-6 col-md-4">
                      <label className="form-label fsz-12 text-muted fw-500 mb-1">
                        {t("resources.pages", "Pages")}
                      </label>
                      <input
                        type="number"
                        min="1"
                        className="form-control form-control-sm"
                        placeholder="Optional"
                        value={pages}
                        onChange={(e) => setPages(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                {/* Order & Status & Featured */}
                <div className="row g-3 mb-4 p-3 bg-light rounded border">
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
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                    >
                      <option value="Published">{statusText("Published")}</option>
                      <option value="Hidden">{statusText("Hidden")}</option>
                    </select>
                  </div>

                  <div className="col-12 col-md-4 d-flex align-items-center pt-3">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="featuredResourceCheck"
                        checked={featured}
                        disabled={!canFeature}
                        onChange={(e) => {
                          if (e.target.checked && (featuredCount === undefined || featuredCount >= 3)) return;
                          setFeatured(e.target.checked);
                        }}
                      />
                      <label
                        className="form-check-label fsz-12 fw-500"
                        htmlFor="featuredResourceCheck"
                      >
                        <i className="fas fa-star text-warning me-1"></i>
                        {t("resources.featuredHero", "Featured in Hero")}
                      </label>
                      <div className="text-muted fsz-11">
                        {featuredCount === undefined ? "Checking featured slots…" : `${featuredCount}/3 featured items`}
                        {!canFeature && " · Maximum reached"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* File Uploads (only for PDF format) */}
                {format === "PDF" && (
                  <div className="border rounded p-3 mb-3">
                    <h6 className="fsz-13 text-dark fw-bold mb-3">
                      <i className="fal fa-file-upload me-2"></i>
                      {t("resources.pdfFiles", "PDF Attachments (Max 20 MiB each)")}
                    </h6>

                    <div className="row g-3">
                      {/* English File */}
                      <div className="col-12 col-md-6">
                        <label className="form-label fsz-12 text-muted fw-500 mb-1">
                          {t("resources.fileEn", "English PDF File")}
                        </label>
                        {resource?.fileEn && !removeEn ? (
                          <div className="p-2 border rounded bg-light mb-2 d-flex justify-content-between align-items-center">
                            <div className="text-truncate fsz-12">
                              <i className="fal fa-file-pdf text-danger me-1"></i>
                              <span title={resource.fileEn.name}>
                                {resource.fileEn.name}
                              </span>
                              <span className="text-muted ms-1 fsz-11">
                                ({(resource.fileEn.size / 1024 / 1024).toFixed(2)} MB)
                              </span>
                            </div>
                            <div className="form-check mb-0">
                              <input
                                className="form-check-input"
                                type="checkbox"
                                id="removeEnFileCheck"
                                checked={removeEn}
                                onChange={(e) => {
                                  setRemoveEn(e.target.checked);
                                  if (e.target.checked) setFileEn(null);
                                }}
                              />
                              <label
                                className="form-check-label fsz-11 text-danger"
                                htmlFor="removeEnFileCheck"
                              >
                                {t("common.remove", "Remove")}
                              </label>
                            </div>
                          </div>
                        ) : null}
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          className="form-control form-control-sm"
                          onChange={(e) => handleFileChange("en", e)}
                          disabled={removeEn}
                        />
                        <div className="text-muted fsz-11 mt-1">
                          Required for public download links to activate.
                        </div>
                      </div>

                      {/* Arabic File */}
                      <div className="col-12 col-md-6">
                        <label className="form-label fsz-12 text-muted fw-500 mb-1">
                          {t("resources.fileAr", "Arabic PDF File (Optional)")}
                        </label>
                        {resource?.fileAr && !removeAr ? (
                          <div className="p-2 border rounded bg-light mb-2 d-flex justify-content-between align-items-center">
                            <div className="text-truncate fsz-12">
                              <i className="fal fa-file-pdf text-danger me-1"></i>
                              <span title={resource.fileAr.name}>
                                {resource.fileAr.name}
                              </span>
                              <span className="text-muted ms-1 fsz-11">
                                ({(resource.fileAr.size / 1024 / 1024).toFixed(2)} MB)
                              </span>
                            </div>
                            <div className="form-check mb-0">
                              <input
                                className="form-check-input"
                                type="checkbox"
                                id="removeArFileCheck"
                                checked={removeAr}
                                onChange={(e) => {
                                  setRemoveAr(e.target.checked);
                                  if (e.target.checked) setFileAr(null);
                                }}
                              />
                              <label
                                className="form-check-label fsz-11 text-danger"
                                htmlFor="removeArFileCheck"
                              >
                                {t("common.remove", "Remove")}
                              </label>
                            </div>
                          </div>
                        ) : null}
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          className="form-control form-control-sm"
                          onChange={(e) => handleFileChange("ar", e)}
                          disabled={removeAr}
                        />
                        <div className="text-muted fsz-11 mt-1">
                          Falls back to English PDF if not provided.
                        </div>
                      </div>
                    </div>
                  </div>
                )}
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
                  disabled={createResource.isPending || updateResource.isPending}
                >
                  {createResource.isPending || updateResource.isPending ? (
                    <>
                      <i className="fal fa-spinner fa-spin me-1"></i>
                      {t("common.saving", "Saving...")}
                    </>
                  ) : isEditing ? (
                    t("common.saveChanges", "Save Changes")
                  ) : (
                    t("resources.createResource", "Create Resource")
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
