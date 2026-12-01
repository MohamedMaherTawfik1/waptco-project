"use client";

import { useState, useEffect } from "react";
import { useI18n } from "@/hooks/useI18n";
import { usePageHome, useUpdatePageHome } from "@/hooks/usePagesHome";
import LastUpdated from "@/components/shared/LastUpdated";
import { isArabicTextMissing } from "./pageSchemas";

export default function PageEditorModal({ show, pageKey, onClose }) {
  const { t, isRtl } = useI18n();
  const { data: pageData, isLoading, refetch } = usePageHome(pageKey);
  const updatePage = useUpdatePageHome();

  const [content, setContent] = useState(null);
  const [imageFiles, setImageFiles] = useState({});
  const [imagePreviews, setImagePreviews] = useState({});
  const [activeSection, setActiveSection] = useState(null);

  useEffect(() => {
    if (pageData?.content) {
      setContent(JSON.parse(JSON.stringify(pageData.content)));
      setImageFiles({});
      setImagePreviews({});
      if (pageData.sections?.length > 0) {
        setActiveSection(pageData.sections[0].key);
      }
    }
  }, [pageData]);

  if (!show || !pageKey) return null;

  const handleTextChange = (path, lang, value) => {
    setContent((prev) => {
      const copy = JSON.parse(JSON.stringify(prev || {}));
      let target = copy;
      for (let i = 0; i < path.length - 1; i++) {
        if (!target[path[i]]) target[path[i]] = {};
        target = target[path[i]];
      }
      const lastKey = path[path.length - 1];
      if (!target[lastKey] || typeof target[lastKey] !== "object") {
        target[lastKey] = {};
      }
      target[lastKey][lang] = value;
      return copy;
    });
  };

  const handleStringChange = (path, value) => {
    setContent((prev) => {
      const copy = JSON.parse(JSON.stringify(prev || {}));
      let target = copy;
      for (let i = 0; i < path.length - 1; i++) {
        if (!target[path[i]]) target[path[i]] = {};
        target = target[path[i]];
      }
      target[path[path.length - 1]] = value;
      return copy;
    });
  };

  const handleImageFileChange = (fieldPathStr, file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("Image must not exceed 5 MiB.");
      return;
    }
    setImageFiles((prev) => ({ ...prev, [fieldPathStr]: file }));
    setImagePreviews((prev) => ({
      ...prev,
      [fieldPathStr]: URL.createObjectURL(file),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!content) return;

    const payload = {
      lastUpdatedAt: pageData?.lastUpdatedAt || null,
      content,
    };

    // Flatten image files to multipart
    await updatePage.mutateAsync({
      key: pageKey,
      payload,
      files: imageFiles,
    });
    onClose();
  };

  // Helper to get nested value
  const getValue = (path) => {
    if (!content) return undefined;
    let curr = content;
    for (const key of path) {
      if (curr == null) return undefined;
      curr = curr[key];
    }
    return curr;
  };

  // Render a field based on schema
  const renderField = (field, path, label) => {
    const pathStr = `content.${path.join(".")}`;
    const isMissingAr = isArabicTextMissing(getValue(path), field);

    if (field.kind === "text") {
      const val = getValue(path) || { en: "", ar: "" };
      return (
        <div className="mb-3" key={pathStr}>
          <div className="d-flex justify-content-between align-items-center mb-1">
            <label className="form-label fsz-12 text-muted fw-500 mb-0">
              {label || path[path.length - 1]}
              {field.required && " *"}
              {field.max && ` (max ${field.max})`}
            </label>
            {isMissingAr && (
              <span className="badge bg-warning-subtle text-warning-emphasis border fsz-10">
                AR missing
              </span>
            )}
          </div>
          <div className="row g-2">
            <div className="col-12 col-md-6">
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="English text"
                maxLength={field.max}
                value={val.en || ""}
                onChange={(e) => handleTextChange(path, "en", e.target.value)}
                required={field.required}
              />
            </div>
            <div className="col-12 col-md-6">
              <input
                type="text"
                dir="rtl"
                className="form-control form-control-sm"
                placeholder="النص العربي"
                maxLength={field.max}
                value={val.ar || ""}
                onChange={(e) => handleTextChange(path, "ar", e.target.value)}
                required={field.required}
              />
            </div>
          </div>
        </div>
      );
    }

    if (field.kind === "string" || field.kind === "link") {
      const val = getValue(path) || "";
      return (
        <div className="mb-3" key={pathStr}>
          <label className="form-label fsz-12 text-muted fw-500 mb-1">
            {label || path[path.length - 1]}
            {field.required && " *"}
          </label>
          <input
            type="text"
            className="form-control form-control-sm"
            value={typeof val === "string" ? val : ""}
            onChange={(e) => handleStringChange(path, e.target.value)}
            required={field.required}
          />
        </div>
      );
    }

    if (field.kind === "image") {
      const currentUrl = getValue(path);
      const preview = imagePreviews[pathStr] || currentUrl;

      return (
        <div className="mb-3 p-3 bg-light rounded border" key={pathStr}>
          <label className="form-label fsz-12 text-muted fw-bold d-block mb-2">
            <i className="fal fa-image me-1"></i>
            {label || path[path.length - 1]}
            {field.required && " *"}
          </label>
          <div className="d-flex align-items-center gap-3">
            {preview ? (
              <div
                className="p-1 border rounded bg-white d-flex align-items-center justify-content-center"
                style={{ width: "100px", height: "60px" }}
              >
                <img
                  src={preview}
                  alt="Preview"
                  style={{
                    maxWidth: "100%",
                    maxHeight: "100%",
                    objectFit: "cover",
                  }}
                />
              </div>
            ) : (
              <div
                className="p-1 border rounded bg-white d-flex align-items-center justify-content-center text-muted fsz-11"
                style={{ width: "100px", height: "60px" }}
              >
                No image
              </div>
            )}
            <div className="flex-fill">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                className="form-control form-control-sm"
                onChange={(e) =>
                  handleImageFileChange(pathStr, e.target.files?.[0])
                }
              />
              <small className="text-muted fsz-11">
                Upload to replace image (JPG, PNG, WebP or SVG up to 5 MiB)
              </small>
            </div>
          </div>
        </div>
      );
    }

    if (field.kind === "object" && field.fields) {
      return (
        <div className="card p-3 bg-light border mb-3" key={pathStr}>
          <h6 className="fsz-12 fw-bold text-dark text-uppercase mb-2">
            {label || path[path.length - 1]}
          </h6>
          {Object.entries(field.fields).map(([subKey, subField]) =>
            renderField(subField, [...path, subKey], subKey)
          )}
        </div>
      );
    }

    return null;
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
              <div className="d-flex align-items-center gap-2">
                <span className="badge bg-dark fsz-12">{pageKey}</span>
                <h5 className="modal-title fsz-16 mb-0">
                  {pageData?.name || pageKey}
                </h5>
                {pageData?.path && (
                  <span className="text-muted fsz-12">({pageData.path})</span>
                )}
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                aria-label="Close"
              ></button>
            </div>

            <form onSubmit={handleSave}>
              <div className="modal-body p-0">
                {isLoading || !content ? (
                  <div className="p-5 text-center text-muted">
                    <i className="fal fa-spinner fa-spin fa-2x mb-3 text-primary"></i>
                    <div>{t("common.loading", "Loading page content...")}</div>
                  </div>
                ) : (
                  <div className="row g-0">
                    {/* Section tabs sidebar */}
                    <div className="col-12 col-md-3 border-end bg-light p-3">
                      <h6 className="fsz-11 fw-bold text-muted text-uppercase mb-2">
                        Page Sections ({pageData.sections?.length || 0})
                      </h6>
                      <div className="nav flex-column nav-pills gap-1">
                        {pageData.sections?.map((sec) => {
                          const isShared = Boolean(sec.shared || sec.source);
                          return (
                            <button
                              key={sec.key}
                              type="button"
                              className={`nav-link text-start fsz-12 py-2 px-3 d-flex justify-content-between align-items-center ${
                                activeSection === sec.key
                                  ? "active"
                                  : "text-dark"
                              }`}
                              onClick={() => setActiveSection(sec.key)}
                            >
                              <span className="text-truncate">{sec.name}</span>
                              {isShared && (
                                <span className="badge bg-secondary-subtle text-secondary border fsz-10">
                                  Linked
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Section fields editor */}
                    <div className="col-12 col-md-9 p-4 custom-scroll" style={{ maxHeight: "70vh" }}>
                      {pageData.sections?.map((sec) => {
                        if (sec.key !== activeSection) return null;

                        const isShared = Boolean(sec.shared || sec.source);

                        if (isShared) {
                          return (
                            <div key={sec.key} className="p-4 text-center text-muted">
                              <div
                                className="icon-50 rounded-circle bg-light d-flex align-items-center justify-content-center mx-auto mb-3"
                                style={{ width: "50px", height: "50px" }}
                              >
                                <i className="fal fa-link fa-lg"></i>
                              </div>
                              <h6>{sec.name} (Linked Section)</h6>
                              <p className="fsz-13 text-muted">
                                This section is automatically populated from{" "}
                                <strong>{sec.source || "shared-blocks"}</strong>.
                                Edit it in its respective module to update this section.
                              </p>
                            </div>
                          );
                        }

                        return (
                          <div key={sec.key}>
                            <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                              <h6 className="fsz-15 fw-bold text-dark mb-0">
                                {sec.name}
                              </h6>
                              <span className="badge bg-light text-muted border fsz-11">
                                {sec.key}
                              </span>
                            </div>

                            {Object.entries(sec.fields || {}).map(
                              ([fieldName, fieldSchema]) =>
                                renderField(
                                  fieldSchema,
                                  [sec.key, fieldName],
                                  fieldName
                                )
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="modal-footer border-top py-2 d-flex justify-content-between">
                <div className="fsz-11 text-muted">
                  {pageData?.updatedAt || pageData?.lastUpdatedAt ? (
                    <LastUpdated value={pageData.updatedAt || pageData.lastUpdatedAt} />
                  ) : null}
                </div>
                <div className="d-flex gap-2">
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
                    disabled={updatePage.isPending}
                  >
                    {updatePage.isPending ? (
                      <>
                        <i className="fal fa-spinner fa-spin me-1"></i>
                        {t("common.saving", "Saving...")}
                      </>
                    ) : (
                      t("common.saveChanges", "Save Changes")
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
