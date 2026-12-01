"use client";

import { useState, useEffect } from "react";
import { TITLE_MAX, DESC_MAX, computeSeoHealth } from "@/hooks/useSeo";
import { useI18n } from "@/hooks/useI18n";
import LastUpdated from "@/components/shared/LastUpdated";

export default function SeoModal({ isOpen, onClose, onSave, page, isSaving }) {
  const { t, isRtl, statusText } = useI18n();

  const [titleEn, setTitleEn] = useState("");
  const [titleAr, setTitleAr] = useState("");
  const [descEn, setDescEn] = useState("");
  const [descAr, setDescAr] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);

  useEffect(() => {
    if (page) {
      setTitleEn(page.metaTitle?.en || "");
      setTitleAr(page.metaTitle?.ar || "");
      setDescEn(page.metaDescription?.en || "");
      setDescAr(page.metaDescription?.ar || "");
      setImageFile(null);
      setImagePreview(page.image || null);
      setRemoveImage(false);
    }
  }, [page]);

  if (!isOpen || !page) return null;

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert(t("seo.imageTooLarge", "Share image must not exceed 5 MiB."));
      e.target.value = "";
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveImage(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const payload = {
      metaTitle: { en: titleEn.trim(), ar: titleAr.trim() },
      metaDescription: { en: descEn.trim(), ar: descAr.trim() },
      image: removeImage ? null : imageFile ? null : page.image,
    };

    onSave({
      key: page.key,
      payload,
      imageFile: removeImage ? null : imageFile,
    });
  };

  const healthEn = computeSeoHealth(titleEn, descEn);
  const healthAr = computeSeoHealth(titleAr, descAr);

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
              <div className="d-flex align-items-center gap-2">
                <span className="badge bg-dark fsz-12">{page.key}</span>
                <h5 className="modal-title fsz-16 mb-0">
                  {t("seo.edit", "Edit SEO")} — {page.name || page.key}
                </h5>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Close"
              ></button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body p-4">
                <div className="mb-3"><LastUpdated value={page.updatedAt} /></div>
                {/* Meta Titles */}
                <div className="card p-3 bg-light border mb-3">
                  <h6 className="fsz-13 text-dark fw-bold mb-2">
                    {t("seo.metaTitle", "Meta Title")}
                  </h6>
                  <p className="text-muted fsz-11 mb-3">
                    Maximum {TITLE_MAX} characters. The suffix{" "}
                    <code> | WAPTCO</code> is automatically appended by the server.
                  </p>

                  <div className="mb-3">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <label className="form-label fsz-12 text-muted fw-500 mb-0">
                        Title (EN)
                      </label>
                      <span
                        className={`fsz-11 ${
                          titleEn.length > TITLE_MAX
                            ? "text-danger fw-bold"
                            : "text-muted"
                        }`}
                      >
                        {titleEn.length} / {TITLE_MAX}
                      </span>
                    </div>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. Industrial Water Treatment & Desalination"
                      maxLength={TITLE_MAX}
                      value={titleEn}
                      onChange={(e) => setTitleEn(e.target.value)}
                    />
                    {titleEn && (
                      <div className="text-muted fsz-11 mt-1">
                        Full Preview: <strong>{titleEn} | WAPTCO</strong>
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <label className="form-label fsz-12 text-muted fw-500 mb-0">
                        Title (AR)
                      </label>
                      <span
                        className={`fsz-11 ${
                          titleAr.length > TITLE_MAX
                            ? "text-danger fw-bold"
                            : "text-muted"
                        }`}
                      >
                        {titleAr.length} / {TITLE_MAX}
                      </span>
                    </div>
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control form-control-sm"
                      placeholder="مثال: معالجة المياه الصناعية والتحلية"
                      maxLength={TITLE_MAX}
                      value={titleAr}
                      onChange={(e) => setTitleAr(e.target.value)}
                    />
                    {titleAr && (
                      <div className="text-muted fsz-11 mt-1" dir="rtl">
                        المعاينة الكاملة: <strong>{titleAr} | WAPTCO</strong>
                      </div>
                    )}
                  </div>
                </div>

                {/* Meta Descriptions */}
                <div className="card p-3 bg-light border mb-3">
                  <h6 className="fsz-13 text-dark fw-bold mb-2">
                    {t("seo.metaDescription", "Meta Description")}
                  </h6>
                  <p className="text-muted fsz-11 mb-3">
                    Maximum {DESC_MAX} characters. Summarizes the page content for search engines and social cards.
                  </p>

                  <div className="mb-3">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <label className="form-label fsz-12 text-muted fw-500 mb-0">
                        Description (EN)
                      </label>
                      <span
                        className={`fsz-11 ${
                          descEn.length > DESC_MAX
                            ? "text-danger fw-bold"
                            : "text-muted"
                        }`}
                      >
                        {descEn.length} / {DESC_MAX}
                      </span>
                    </div>
                    <textarea
                      className="form-control form-control-sm"
                      rows="3"
                      maxLength={DESC_MAX}
                      placeholder="Brief page summary..."
                      value={descEn}
                      onChange={(e) => setDescEn(e.target.value)}
                    ></textarea>
                  </div>

                  <div>
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <label className="form-label fsz-12 text-muted fw-500 mb-0">
                        Description (AR)
                      </label>
                      <span
                        className={`fsz-11 ${
                          descAr.length > DESC_MAX
                            ? "text-danger fw-bold"
                            : "text-muted"
                        }`}
                      >
                        {descAr.length} / {DESC_MAX}
                      </span>
                    </div>
                    <textarea
                      dir="rtl"
                      className="form-control form-control-sm"
                      rows="3"
                      maxLength={DESC_MAX}
                      placeholder="نبذة موجزة عن محتوى الصفحة..."
                      value={descAr}
                      onChange={(e) => setDescAr(e.target.value)}
                    ></textarea>
                  </div>
                </div>

                {/* Social Share Image */}
                <div className="border rounded p-3">
                  <h6 className="fsz-13 text-dark fw-bold mb-2">
                    <i className="fal fa-share-alt me-2 text-primary"></i>
                    Page Share Image (Open Graph)
                  </h6>
                  <p className="text-muted fsz-11 mb-3">
                    Recommended 1200 × 630. If not set, falls back to the default branding share image from Settings.
                  </p>

                  <div className="d-flex align-items-center gap-3">
                    {imagePreview && !removeImage ? (
                      <div
                        className="p-1 border rounded bg-white d-flex align-items-center justify-content-center"
                        style={{ width: "120px", height: "65px" }}
                      >
                        <img
                          src={imagePreview}
                          alt="Share preview"
                          style={{
                            maxWidth: "100%",
                            maxHeight: "100%",
                            objectFit: "cover",
                          }}
                        />
                      </div>
                    ) : (
                      <div
                        className="p-2 border rounded bg-light text-muted fsz-11 text-center"
                        style={{ width: "120px", height: "65px" }}
                      >
                        {page.effectiveImage ? "Using Default" : "No image"}
                      </div>
                    )}

                    <div className="flex-fill">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/svg+xml"
                        className="form-control form-control-sm"
                        onChange={handleImageChange}
                        disabled={removeImage}
                      />
                      {page.image && (
                        <div className="form-check mt-2">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="removePageSeoImage"
                            checked={removeImage}
                            onChange={(e) => {
                              setRemoveImage(e.target.checked);
                              if (e.target.checked) {
                                setImageFile(null);
                                setImagePreview(null);
                              }
                            }}
                          />
                          <label
                            className="form-check-label fsz-11 text-danger"
                            htmlFor="removePageSeoImage"
                          >
                            Remove page image (revert to Settings default)
                          </label>
                        </div>
                      )}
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
                  className="btn btn-primary btn-sm px-3"
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <>
                      <i className="fal fa-spinner fa-spin me-1"></i>
                      {t("common.saving", "Saving...")}
                    </>
                  ) : (
                    t("common.saveChanges", "Save Changes")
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
