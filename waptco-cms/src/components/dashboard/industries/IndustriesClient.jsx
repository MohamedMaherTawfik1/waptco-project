"use client";

import { useState, useEffect } from "react";
import { useI18n } from "@/hooks/useI18n";
import {
  INDUSTRY_KEYS,
  INDUSTRY_ICONS,
  useIndustries,
  useIndustry,
  useUpdateIndustry,
} from "@/hooks/useIndustries";

export default function IndustriesClient() {
  const { t } = useI18n();
  const { data: industriesList } = useIndustries();
  const [activeKey, setActiveKey] = useState("industrial");

  const {
    data: industry,
    isLoading: isItemLoading,
    refetch,
  } = useIndustry(activeKey);
  const updateIndustry = useUpdateIndustry();

  // Form State
  const [form, setForm] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  useEffect(() => {
    if (industry) {
      setForm({
        name: { en: industry.name?.en || "", ar: industry.name?.ar || "" },
        sectionHeading: {
          en: industry.sectionHeading?.en || "",
          ar: industry.sectionHeading?.ar || "",
        },
        shortName: {
          en: industry.shortName?.en || "",
          ar: industry.shortName?.ar || "",
        },
        shortDescription: {
          en: industry.shortDescription?.en || "",
          ar: industry.shortDescription?.ar || "",
        },
        fullDescription: {
          en: industry.fullDescription?.en || "",
          ar: industry.fullDescription?.ar || "",
        },
        bullets:
          Array.isArray(industry.bullets) && industry.bullets.length > 0
            ? industry.bullets.map((b) => ({ en: b?.en || "", ar: b?.ar || "" }))
            : [{ en: "", ar: "" }],
        tagIcon: industry.tagIcon || "No icon",
        tag: { en: industry.tag?.en || "", ar: industry.tag?.ar || "" },
        tagSubtitle: {
          en: industry.tagSubtitle?.en || "",
          ar: industry.tagSubtitle?.ar || "",
        },
        highlights: Array.isArray(industry.highlights)
          ? industry.highlights.map((h) => ({
              icon: h?.icon || "No icon",
              value: { en: h?.value?.en || "", ar: h?.value?.ar || "" },
              label: { en: h?.label?.en || "", ar: h?.label?.ar || "" },
            }))
          : [],
        linkLabel: {
          en: industry.linkLabel?.en || "",
          ar: industry.linkLabel?.ar || "",
        },
        buttonLink: industry.buttonLink || `/industries/#${activeKey}`,
        image: industry.image || null,
      });
      setImageFile(null);
      setImagePreview(industry.image || null);
    }
  }, [industry, activeKey]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert(t("industries.imageTooLarge", "Image must not exceed 5 MiB."));
      e.target.value = "";
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleAddBullet = () => {
    setForm((prev) => ({
      ...prev,
      bullets: [...(prev?.bullets || []), { en: "", ar: "" }],
    }));
  };

  const handleRemoveBullet = (index) => {
    if (!form?.bullets || form.bullets.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      bullets: (prev.bullets || []).filter((_, i) => i !== index),
    }));
  };

  const handleAddHighlight = () => {
    if ((form?.highlights || []).length >= 2) return;
    setForm((prev) => ({
      ...prev,
      highlights: [
        ...(prev?.highlights || []),
        {
          icon: "No icon",
          value: { en: "", ar: "" },
          label: { en: "", ar: "" },
        },
      ],
    }));
  };

  const handleRemoveHighlight = (index) => {
    setForm((prev) => ({
      ...prev,
      highlights: (prev?.highlights || []).filter((_, i) => i !== index),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form) return;

    // Validate bullets
    const bullets = form.bullets || [];
    for (let i = 0; i < bullets.length; i++) {
      if (!bullets[i]?.en?.trim() || !bullets[i]?.ar?.trim()) {
        alert(
          t(
            "industries.bulletRequired",
            `Bullet #${i + 1} requires both English and Arabic text.`
          )
        );
        return;
      }
    }

    const payload = {
      ...form,
      image: imageFile ? null : form.image,
    };

    await updateIndustry.mutateAsync({
      key: activeKey,
      payload,
      imageFile,
    });
  };

  return (
    <div className="container-fluid p-4">
      {/* Page Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1 text-dark fw-bold">
            {t("industries.title", "Industries & Applications")}
          </h1>
          <p className="text-muted fsz-13 mb-0">
            {t(
              "industries.subtitle",
              "Manage sectors, technical requirements, discovery capabilities, and process frameworks."
            )}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <ul className="nav nav-pills gap-2 mb-4 p-2 bg-light rounded border">
        {INDUSTRY_KEYS.map((key) => {
          const itemMeta = industriesList?.data?.find((ind) => ind.key === key);
          return (
            <li className="nav-item" key={key}>
              <button
                type="button"
                className={`nav-link fsz-13 fw-semibold ${
                  activeKey === key ? "active shadow-sm" : "text-muted"
                }`}
                onClick={() => setActiveKey(key)}
              >
                <span className="me-2 badge bg-dark">
                  {key === "industrial"
                    ? "01"
                    : key === "potable"
                    ? "02"
                    : "03"}
                </span>
                {key === "industrial"
                  ? "Industrial Water Treatment"
                  : key === "potable"
                  ? "Potable Water & Municipal"
                  : "Process Water & Zero Liquid Discharge"}
                {itemMeta?.missingArabic > 0 && (
                  <span className="ms-2 badge bg-warning text-dark fsz-10">
                    {itemMeta.missingArabic} AR
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Editor */}
      {isItemLoading || !form ? (
        <div className="card border-0 shadow-sm p-5 text-center text-muted">
          <i className="fal fa-spinner fa-spin fa-2x mb-3 text-primary"></i>
          <div>{t("common.loading", "Loading industry content...")}</div>
        </div>
      ) : (
        <form onSubmit={handleSave}>
          {/* Top Banner */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div className="d-flex align-items-center gap-2">
                <span className="badge bg-primary fsz-12">
                  #{industry?.number} {activeKey}
                </span>
                {industry?.viewOnWebsite && (
                  <a
                    href={industry.viewOnWebsite}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm btn-outline-secondary fsz-11"
                  >
                    <i className="fal fa-external-link me-1"></i>
                    {t("common.viewOnWebsite", "View on Website")}
                  </a>
                )}
                {industry?.missingArabic > 0 && (
                  <span className="badge bg-warning-subtle text-warning-emphasis border">
                    {industry.missingArabic} Arabic fields missing
                  </span>
                )}
              </div>

              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => refetch()}
                  title="Reload from server"
                >
                  <i className="fal fa-sync me-1"></i>
                  {t("common.refresh", "Refresh")}
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm px-4"
                  disabled={updateIndustry.isPending}
                >
                  {updateIndustry.isPending ? (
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
          </div>

          <div className="row g-4">
            {/* Left Column: Core content */}
            <div className="col-12 col-lg-8">
              {/* Names & Headings */}
              <div className="card border-0 shadow-sm p-4 mb-4">
                <h6 className="fsz-14 fw-bold text-dark mb-3">
                  {t("industries.headings", "Headings & Identity")}
                </h6>

                <div className="row g-3 mb-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("industries.nameEn", "Industry Name (EN) *")}
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={form.name.en}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          name: { ...form.name, en: e.target.value },
                        })
                      }
                      required
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("industries.nameAr", "Industry Name (AR) *")}
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control form-control-sm"
                      value={form.name.ar}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          name: { ...form.name, ar: e.target.value },
                        })
                      }
                      required
                    />
                  </div>
                </div>

                <div className="row g-3 mb-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("industries.sectionHeadingEn", "Section Heading (EN) *")}
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={form.sectionHeading.en}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          sectionHeading: {
                            ...form.sectionHeading,
                            en: e.target.value,
                          },
                        })
                      }
                      required
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("industries.sectionHeadingAr", "Section Heading (AR) *")}
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control form-control-sm"
                      value={form.sectionHeading.ar}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          sectionHeading: {
                            ...form.sectionHeading,
                            ar: e.target.value,
                          },
                        })
                      }
                      required
                    />
                  </div>
                </div>

                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      Short Name (EN max 20) *
                    </label>
                    <input
                      type="text"
                      maxLength={20}
                      className="form-control form-control-sm"
                      value={form.shortName.en}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          shortName: { ...form.shortName, en: e.target.value },
                        })
                      }
                      required
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      Short Name (AR max 20) *
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      maxLength={20}
                      className="form-control form-control-sm"
                      value={form.shortName.ar}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          shortName: { ...form.shortName, ar: e.target.value },
                        })
                      }
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Descriptions */}
              <div className="card border-0 shadow-sm p-4 mb-4">
                <h6 className="fsz-14 fw-bold text-dark mb-3">
                  {t("industries.descriptions", "Descriptions")}
                </h6>

                <div className="row g-3 mb-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      Short Description (EN) *
                    </label>
                    <textarea
                      className="form-control form-control-sm"
                      rows="2"
                      value={form.shortDescription.en}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          shortDescription: {
                            ...form.shortDescription,
                            en: e.target.value,
                          },
                        })
                      }
                      required
                    ></textarea>
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      Short Description (AR) *
                    </label>
                    <textarea
                      dir="rtl"
                      className="form-control form-control-sm"
                      rows="2"
                      value={form.shortDescription.ar}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          shortDescription: {
                            ...form.shortDescription,
                            ar: e.target.value,
                          },
                        })
                      }
                      required
                    ></textarea>
                  </div>
                </div>

                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      Full Description (EN) *
                    </label>
                    <textarea
                      className="form-control form-control-sm"
                      rows="4"
                      value={form.fullDescription.en}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          fullDescription: {
                            ...form.fullDescription,
                            en: e.target.value,
                          },
                        })
                      }
                      required
                    ></textarea>
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      Full Description (AR) *
                    </label>
                    <textarea
                      dir="rtl"
                      className="form-control form-control-sm"
                      rows="4"
                      value={form.fullDescription.ar}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          fullDescription: {
                            ...form.fullDescription,
                            ar: e.target.value,
                          },
                        })
                      }
                      required
                    ></textarea>
                  </div>
                </div>
              </div>

              {/* Application Bullets */}
              <div className="card border-0 shadow-sm p-4 mb-4">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h6 className="fsz-14 fw-bold text-dark mb-0">
                    Application Bullets (Key requirements & processes) *
                  </h6>
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm py-1 px-2 fsz-11"
                    onClick={handleAddBullet}
                  >
                    <i className="fal fa-plus me-1"></i> Add Bullet
                  </button>
                </div>
                <p className="text-muted fsz-12 mb-3">
                  At least one bilingual bullet is required.
                </p>

                <div className="d-flex flex-column gap-2">
                  {(form?.bullets || []).map((bullet, idx) => (
                    <div
                      key={idx}
                      className="d-flex align-items-center gap-2 p-2 bg-light rounded border"
                    >
                      <span className="badge bg-secondary fsz-11">{idx + 1}</span>
                      <div className="row g-2 flex-fill">
                        <div className="col-6">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Bullet item (EN)"
                            value={bullet?.en || ""}
                            onChange={(e) => {
                              const updated = [...(form?.bullets || [])];
                              if (updated[idx]) {
                                updated[idx] = { ...updated[idx], en: e.target.value };
                                setForm({ ...form, bullets: updated });
                              }
                            }}
                            required
                          />
                        </div>
                        <div className="col-6">
                          <input
                            type="text"
                            dir="rtl"
                            className="form-control form-control-sm"
                            placeholder="النقطة (AR)"
                            value={bullet?.ar || ""}
                            onChange={(e) => {
                              const updated = [...(form?.bullets || [])];
                              if (updated[idx]) {
                                updated[idx] = { ...updated[idx], ar: e.target.value };
                                setForm({ ...form, bullets: updated });
                              }
                            }}
                            required
                          />
                        </div>
                      </div>
                      {(form?.bullets || []).length > 1 && (
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm p-1"
                          onClick={() => handleRemoveBullet(idx)}
                        >
                          <i className="fal fa-trash-alt"></i>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Highlights & Metrics */}
              <div className="card border-0 shadow-sm p-4 mb-4">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h6 className="fsz-14 fw-bold text-dark mb-0">
                    Key Highlights & Metrics (Max 2)
                  </h6>
                  {(form?.highlights || []).length < 2 && (
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm py-1 px-2 fsz-11"
                      onClick={handleAddHighlight}
                    >
                      <i className="fal fa-plus me-1"></i> Add Highlight
                    </button>
                  )}
                </div>

                <div className="d-flex flex-column gap-3">
                  {(form?.highlights || []).map((hl, idx) => (
                    <div key={idx} className="p-3 bg-light rounded border">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="badge bg-dark fsz-11">
                          Highlight #{idx + 1}
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm py-0 px-1 fsz-11"
                          onClick={() => handleRemoveHighlight(idx)}
                        >
                          <i className="fal fa-trash-alt me-1"></i> Remove
                        </button>
                      </div>

                      <div className="row g-2 mb-2">
                        <div className="col-12 col-md-4">
                          <label className="form-label fsz-11 text-muted mb-1">
                            Icon
                          </label>
                          <select
                            className="form-select form-select-sm"
                            value={hl?.icon || "No icon"}
                            onChange={(e) => {
                              const updated = [...(form?.highlights || [])];
                              if (updated[idx]) {
                                updated[idx] = { ...updated[idx], icon: e.target.value };
                                setForm({ ...form, highlights: updated });
                              }
                            }}
                          >
                            {INDUSTRY_ICONS.map((ic) => (
                              <option key={ic} value={ic}>
                                {ic}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-12 col-md-4">
                          <label className="form-label fsz-11 text-muted mb-1">
                            Value (EN)
                          </label>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="e.g. 99.8%"
                            value={hl?.value?.en || ""}
                            onChange={(e) => {
                              const updated = [...(form?.highlights || [])];
                              if (updated[idx]) {
                                updated[idx] = {
                                  ...updated[idx],
                                  value: { ...(updated[idx].value || {}), en: e.target.value },
                                };
                                setForm({ ...form, highlights: updated });
                              }
                            }}
                          />
                        </div>
                        <div className="col-12 col-md-4">
                          <label className="form-label fsz-11 text-muted mb-1">
                            Value (AR)
                          </label>
                          <input
                            type="text"
                            dir="rtl"
                            className="form-control form-control-sm"
                            placeholder="القيمة (AR)"
                            value={hl?.value?.ar || ""}
                            onChange={(e) => {
                              const updated = [...(form?.highlights || [])];
                              if (updated[idx]) {
                                updated[idx] = {
                                  ...updated[idx],
                                  value: { ...(updated[idx].value || {}), ar: e.target.value },
                                };
                                setForm({ ...form, highlights: updated });
                              }
                            }}
                          />
                        </div>
                      </div>

                      <div className="row g-2">
                        <div className="col-6">
                          <label className="form-label fsz-11 text-muted mb-1">
                            Label (EN)
                          </label>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="e.g. Recovery Rate"
                            value={hl?.label?.en || ""}
                            onChange={(e) => {
                              const updated = [...(form?.highlights || [])];
                              if (updated[idx]) {
                                updated[idx] = {
                                  ...updated[idx],
                                  label: { ...(updated[idx].label || {}), en: e.target.value },
                                };
                                setForm({ ...form, highlights: updated });
                              }
                            }}
                          />
                        </div>
                        <div className="col-6">
                          <label className="form-label fsz-11 text-muted mb-1">
                            Label (AR)
                          </label>
                          <input
                            type="text"
                            dir="rtl"
                            className="form-control form-control-sm"
                            placeholder="التسمية (AR)"
                            value={hl?.label?.ar || ""}
                            onChange={(e) => {
                              const updated = [...(form?.highlights || [])];
                              if (updated[idx]) {
                                updated[idx] = {
                                  ...updated[idx],
                                  label: { ...(updated[idx].label || {}), ar: e.target.value },
                                };
                                setForm({ ...form, highlights: updated });
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Media, Tag, and Links */}
            <div className="col-12 col-lg-4">
              {/* Image */}
              <div className="card border-0 shadow-sm p-4 mb-4">
                <h6 className="fsz-14 fw-bold text-dark mb-3">
                  <i className="fal fa-image me-2 text-primary"></i>
                  {t("industries.image", "Industry Image")}
                </h6>
                <div
                  className="p-2 border rounded bg-white text-center mb-3"
                  style={{ minHeight: "150px" }}
                >
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Industry Preview"
                      className="img-fluid rounded"
                      style={{ maxHeight: "180px", objectFit: "cover" }}
                    />
                  ) : (
                    <div className="p-4 text-muted">
                      <i className="fal fa-image fa-2x mb-2"></i>
                      <div className="fsz-12">No image uploaded</div>
                    </div>
                  )}
                </div>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  className="form-control form-control-sm mb-2"
                  onChange={handleImageChange}
                />
                <small className="text-muted fsz-11 d-block mb-3">
                  JPG, PNG, WebP or safe SVG up to 5 MiB (1400 × 900 recommended).
                </small>
              </div>

              {/* Tag & Tag Subtitle */}
              <div className="card border-0 shadow-sm p-4 mb-4">
                <h6 className="fsz-14 fw-bold text-dark mb-3">
                  <i className="fal fa-tag me-2 text-primary"></i>
                  Tag & Icon Preset
                </h6>

                <div className="mb-3">
                  <label className="form-label fsz-12 text-muted fw-500 mb-1">
                    Tag Icon
                  </label>
                  <select
                    className="form-select form-select-sm"
                    value={form.tagIcon || "No icon"}
                    onChange={(e) =>
                      setForm({ ...form, tagIcon: e.target.value })
                    }
                  >
                    {INDUSTRY_ICONS.map((ic) => (
                      <option key={ic} value={ic}>
                        {ic}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label fsz-12 text-muted fw-500 mb-1">
                    Tag Label (EN / AR)
                  </label>
                  <div className="input-group input-group-sm">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="EN"
                      value={form.tag.en}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          tag: { ...form.tag, en: e.target.value },
                        })
                      }
                    />
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control"
                      placeholder="AR"
                      value={form.tag.ar}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          tag: { ...form.tag, ar: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label fsz-12 text-muted fw-500 mb-1">
                    Tag Subtitle (EN / AR)
                  </label>
                  <div className="input-group input-group-sm">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="EN"
                      value={form.tagSubtitle.en}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          tagSubtitle: {
                            ...form.tagSubtitle,
                            en: e.target.value,
                          },
                        })
                      }
                    />
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control"
                      placeholder="AR"
                      value={form.tagSubtitle.ar}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          tagSubtitle: {
                            ...form.tagSubtitle,
                            ar: e.target.value,
                          },
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Navigation & Links */}
              <div className="card border-0 shadow-sm p-4">
                <h6 className="fsz-14 fw-bold text-dark mb-3">
                  <i className="fal fa-link me-2 text-primary"></i>
                  Links & Home Tab
                </h6>

                <div className="mb-3">
                  <label className="form-label fsz-12 text-muted fw-500 mb-1">
                    Button Link (Internal path or HTTPS) *
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={form.buttonLink}
                    onChange={(e) =>
                      setForm({ ...form, buttonLink: e.target.value })
                    }
                    required
                  />
                  <small className="text-muted fsz-11">
                    e.g. /industries/#industrial
                  </small>
                </div>

                <div>
                  <label className="form-label fsz-12 text-muted fw-500 mb-1">
                    Link Label (EN / AR) *
                  </label>
                  <div className="input-group input-group-sm">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="EN e.g. Explore Capabilities"
                      value={form.linkLabel.en}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          linkLabel: {
                            ...form.linkLabel,
                            en: e.target.value,
                          },
                        })
                      }
                      required
                    />
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control"
                      placeholder="AR مثال: استكشف القدرات"
                      value={form.linkLabel.ar}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          linkLabel: {
                            ...form.linkLabel,
                            ar: e.target.value,
                          },
                        })
                      }
                      required
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
