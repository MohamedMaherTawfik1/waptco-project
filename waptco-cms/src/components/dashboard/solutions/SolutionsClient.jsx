"use client";

import { useState, useEffect } from "react";
import { useI18n } from "@/hooks/useI18n";
import {
  SOLUTION_KEYS,
  useSolutions,
  useSolution,
  useUpdateSolution,
} from "@/hooks/useSolutions";

export default function SolutionsClient() {
  const { t, isRtl } = useI18n();
  const { data: solutionsList, isLoading: isListLoading } = useSolutions();
  const [activeKey, setActiveKey] = useState("technologies");

  const {
    data: solution,
    isLoading: isItemLoading,
    refetch,
  } = useSolution(activeKey);
  const updateSolution = useUpdateSolution();

  // Form State
  const [form, setForm] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  useEffect(() => {
    if (solution) {
      setForm({
        name: { en: solution.name?.en || "", ar: solution.name?.ar || "" },
        sectionHeading: {
          en: solution.sectionHeading?.en || "",
          ar: solution.sectionHeading?.ar || "",
        },
        shortName: {
          en: solution.shortName?.en || "",
          ar: solution.shortName?.ar || "",
        },
        menuLabel: {
          en: solution.menuLabel?.en || "",
          ar: solution.menuLabel?.ar || "",
        },
        cardTag: {
          en: solution.cardTag?.en || "",
          ar: solution.cardTag?.ar || "",
        },
        shortDescription: {
          en: solution.shortDescription?.en || "",
          ar: solution.shortDescription?.ar || "",
        },
        fullDescription: {
          en: solution.fullDescription?.en || "",
          ar: solution.fullDescription?.ar || "",
        },
        note: {
          en: solution.note?.en || "",
          ar: solution.note?.ar || "",
        },
        imageBadge: {
          title: {
            en: solution.imageBadge?.title?.en || "",
            ar: solution.imageBadge?.title?.ar || "",
          },
          subtitle: {
            en: solution.imageBadge?.subtitle?.en || "",
            ar: solution.imageBadge?.subtitle?.ar || "",
          },
        },
        buttons: solution.buttons
          ? solution.buttons.map((b) => ({
              label: { en: b.label?.en || "", ar: b.label?.ar || "" },
              link: b.link || "",
            }))
          : [],
        homeCardLinks: solution.homeCardLinks
          ? solution.homeCardLinks.map((h) => ({
              label: { en: h.label?.en || "", ar: h.label?.ar || "" },
              link: h.link || "",
            }))
          : [],
        technologies: solution.technologies
          ? solution.technologies.map((item) => ({
              en: item.en || "",
              ar: item.ar || "",
            }))
          : [],
        productCategories: solution.productCategories
          ? solution.productCategories.map((cat) => ({
              name: { en: cat.name?.en || "", ar: cat.name?.ar || "" },
              subTypes: cat.subTypes
                ? cat.subTypes.map((st) => ({
                    en: st.en || "",
                    ar: st.ar || "",
                  }))
                : [],
            }))
          : [],
        supportSteps: solution.supportSteps
          ? solution.supportSteps.map((step) => ({
              title: { en: step.title?.en || "", ar: step.title?.ar || "" },
              description: {
                en: step.description?.en || "",
                ar: step.description?.ar || "",
              },
            }))
          : [],
        image: solution.image || null,
      });
      setImageFile(null);
      setImagePreview(solution.image || null);
    }
  }, [solution]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert(t("solutions.imageTooLarge", "Image must not exceed 5 MiB."));
      e.target.value = "";
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form) return;

    const payload = {
      ...form,
      image: imageFile ? null : form.image,
    };

    await updateSolution.mutateAsync({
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
            {t("solutions.title", "Solutions Management")}
          </h1>
          <p className="text-muted fsz-13 mb-0">
            {t(
              "solutions.subtitle",
              "Manage content, process framework, and capabilities across the three core solution pillars."
            )}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <ul className="nav nav-pills gap-2 mb-4 p-2 bg-light rounded border">
        {SOLUTION_KEYS.map((key) => {
          const itemMeta = solutionsList?.data?.find((s) => s.key === key);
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
                  {key === "technologies"
                    ? "01"
                    : key === "chemicals"
                    ? "02"
                    : "03"}
                </span>
                {key === "technologies"
                  ? "Technologies & Systems"
                  : key === "chemicals"
                  ? "Water Treatment Chemicals"
                  : "Operations & Technical Support"}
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

      {/* Editor Body */}
      {isItemLoading || !form ? (
        <div className="card border-0 shadow-sm p-5 text-center text-muted">
          <i className="fal fa-spinner fa-spin fa-2x mb-3 text-primary"></i>
          <div>{t("common.loading", "Loading solution content...")}</div>
        </div>
      ) : (
        <form onSubmit={handleSave}>
          {/* Top Banner */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div className="d-flex align-items-center gap-2">
                <span className="badge bg-primary fsz-12">
                  #{solution?.number} {activeKey}
                </span>
                {solution?.viewOnWebsite && (
                  <a
                    href={solution.viewOnWebsite}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm btn-outline-secondary fsz-11"
                  >
                    <i className="fal fa-external-link me-1"></i>
                    {t("common.viewOnWebsite", "View on Website")}
                  </a>
                )}
                {solution?.missingArabic > 0 && (
                  <span className="badge bg-warning-subtle text-warning-emphasis border">
                    {solution.missingArabic} Arabic fields missing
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
                  disabled={updateSolution.isPending}
                >
                  {updateSolution.isPending ? (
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
                  {t("solutions.headings", "Headings & Navigation Labels")}
                </h6>

                <div className="row g-3 mb-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      {t("solutions.nameEn", "Solution Name (EN) *")}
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
                      {t("solutions.nameAr", "Solution Name (AR) *")}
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
                      {t("solutions.sectionHeadingEn", "Section Heading (EN) *")}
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
                      {t("solutions.sectionHeadingAr", "Section Heading (AR) *")}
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
                  <div className="col-12 col-md-4">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      Short Name (EN/AR max 20)
                    </label>
                    <div className="input-group input-group-sm">
                      <input
                        type="text"
                        maxLength={20}
                        className="form-control"
                        placeholder="EN"
                        value={form.shortName.en}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            shortName: { ...form.shortName, en: e.target.value },
                          })
                        }
                        required
                      />
                      <input
                        type="text"
                        dir="rtl"
                        maxLength={20}
                        className="form-control"
                        placeholder="AR"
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

                  <div className="col-12 col-md-4">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      Card Tag (EN/AR max 16)
                    </label>
                    <div className="input-group input-group-sm">
                      <input
                        type="text"
                        maxLength={16}
                        className="form-control"
                        placeholder="EN"
                        value={form.cardTag.en}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            cardTag: { ...form.cardTag, en: e.target.value },
                          })
                        }
                      />
                      <input
                        type="text"
                        dir="rtl"
                        maxLength={16}
                        className="form-control"
                        placeholder="AR"
                        value={form.cardTag.ar}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            cardTag: { ...form.cardTag, ar: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      Menu Label (EN/AR)
                    </label>
                    <div className="input-group input-group-sm">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="EN"
                        value={form.menuLabel.en}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            menuLabel: { ...form.menuLabel, en: e.target.value },
                          })
                        }
                      />
                      <input
                        type="text"
                        dir="rtl"
                        className="form-control"
                        placeholder="AR"
                        value={form.menuLabel.ar}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            menuLabel: { ...form.menuLabel, ar: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Descriptions */}
              <div className="card border-0 shadow-sm p-4 mb-4">
                <h6 className="fsz-14 fw-bold text-dark mb-3">
                  {t("solutions.descriptions", "Descriptions")}
                </h6>

                <div className="row g-3 mb-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      Short Description (EN max 200) *
                    </label>
                    <textarea
                      className="form-control form-control-sm"
                      rows="2"
                      maxLength={200}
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
                      Short Description (AR max 200) *
                    </label>
                    <textarea
                      dir="rtl"
                      className="form-control form-control-sm"
                      rows="2"
                      maxLength={200}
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

                <div className="row g-3 mb-3">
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

                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      Note / Footnote (EN)
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={form.note.en}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          note: { ...form.note, en: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label fsz-12 text-muted fw-500 mb-1">
                      Note / Footnote (AR)
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control form-control-sm"
                      value={form.note.ar}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          note: { ...form.note, ar: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Special Pillar Section */}
              <div className="card border-0 shadow-sm p-4 mb-4">
                {activeKey === "technologies" && (
                  <div>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h6 className="fsz-14 fw-bold text-dark mb-0">
                        Technology Areas / Processes
                      </h6>
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm py-1 px-2 fsz-11"
                        onClick={() =>
                          setForm({
                            ...form,
                            technologies: [
                              ...form.technologies,
                              { en: "", ar: "" },
                            ],
                          })
                        }
                      >
                        <i className="fal fa-plus me-1"></i> Add Area
                      </button>
                    </div>
                    <div className="d-flex flex-column gap-2">
                      {form.technologies.map((tech, idx) => (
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
                                placeholder="Technology name (EN)"
                                value={tech.en}
                                onChange={(e) => {
                                  const updated = [...form.technologies];
                                  updated[idx].en = e.target.value;
                                  setForm({ ...form, technologies: updated });
                                }}
                              />
                            </div>
                            <div className="col-6">
                              <input
                                type="text"
                                dir="rtl"
                                className="form-control form-control-sm"
                                placeholder="اسم التقنية (AR)"
                                value={tech.ar}
                                onChange={(e) => {
                                  const updated = [...form.technologies];
                                  updated[idx].ar = e.target.value;
                                  setForm({ ...form, technologies: updated });
                                }}
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm p-1"
                            onClick={() =>
                              setForm({
                                ...form,
                                technologies: form.technologies.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                          >
                            <i className="fal fa-trash-alt"></i>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeKey === "chemicals" && (
                  <div>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h6 className="fsz-14 fw-bold text-dark mb-0">
                        Chemical Product Categories
                      </h6>
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm py-1 px-2 fsz-11"
                        onClick={() =>
                          setForm({
                            ...form,
                            productCategories: [
                              ...form.productCategories,
                              { name: { en: "", ar: "" }, subTypes: [] },
                            ],
                          })
                        }
                      >
                        <i className="fal fa-plus me-1"></i> Add Category
                      </button>
                    </div>
                    <div className="d-flex flex-column gap-3">
                      {form.productCategories.map((cat, idx) => (
                        <div
                          key={idx}
                          className="p-3 bg-light rounded border"
                        >
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="badge bg-dark fsz-11">
                              Category #{idx + 1}
                            </span>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm py-0 px-1 fsz-11"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  productCategories: form.productCategories.filter(
                                    (_, i) => i !== idx
                                  ),
                                })
                              }
                            >
                              <i className="fal fa-trash-alt me-1"></i> Remove
                            </button>
                          </div>
                          <div className="row g-2 mb-2">
                            <div className="col-6">
                              <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Category name (EN)"
                                value={cat.name.en}
                                onChange={(e) => {
                                  const updated = [...form.productCategories];
                                  updated[idx].name.en = e.target.value;
                                  setForm({ ...form, productCategories: updated });
                                }}
                              />
                            </div>
                            <div className="col-6">
                              <input
                                type="text"
                                dir="rtl"
                                className="form-control form-control-sm"
                                placeholder="اسم التصنيف (AR)"
                                value={cat.name.ar}
                                onChange={(e) => {
                                  const updated = [...form.productCategories];
                                  updated[idx].name.ar = e.target.value;
                                  setForm({ ...form, productCategories: updated });
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeKey === "support" && (
                  <div>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h6 className="fsz-14 fw-bold text-dark mb-0">
                        Process Framework & Support Steps
                      </h6>
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm py-1 px-2 fsz-11"
                        onClick={() =>
                          setForm({
                            ...form,
                            supportSteps: [
                              ...form.supportSteps,
                              {
                                title: { en: "", ar: "" },
                                description: { en: "", ar: "" },
                              },
                            ],
                          })
                        }
                      >
                        <i className="fal fa-plus me-1"></i> Add Step
                      </button>
                    </div>
                    <div className="d-flex flex-column gap-3">
                      {form.supportSteps.map((step, idx) => (
                        <div
                          key={idx}
                          className="p-3 bg-light rounded border"
                        >
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="badge bg-primary fsz-11">
                              Step {idx + 1}
                            </span>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm py-0 px-1 fsz-11"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  supportSteps: form.supportSteps.filter(
                                    (_, i) => i !== idx
                                  ),
                                })
                              }
                            >
                              <i className="fal fa-trash-alt me-1"></i> Remove
                            </button>
                          </div>
                          <div className="row g-2 mb-2">
                            <div className="col-6">
                              <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Step Title (EN)"
                                value={step.title.en}
                                onChange={(e) => {
                                  const updated = [...form.supportSteps];
                                  updated[idx].title.en = e.target.value;
                                  setForm({ ...form, supportSteps: updated });
                                }}
                              />
                            </div>
                            <div className="col-6">
                              <input
                                type="text"
                                dir="rtl"
                                className="form-control form-control-sm"
                                placeholder="عنوان الخطوة (AR)"
                                value={step.title.ar}
                                onChange={(e) => {
                                  const updated = [...form.supportSteps];
                                  updated[idx].title.ar = e.target.value;
                                  setForm({ ...form, supportSteps: updated });
                                }}
                              />
                            </div>
                          </div>
                          <div className="row g-2">
                            <div className="col-6">
                              <textarea
                                className="form-control form-control-sm"
                                rows="2"
                                placeholder="Step Description (EN)"
                                value={step.description.en}
                                onChange={(e) => {
                                  const updated = [...form.supportSteps];
                                  updated[idx].description.en = e.target.value;
                                  setForm({ ...form, supportSteps: updated });
                                }}
                              ></textarea>
                            </div>
                            <div className="col-6">
                              <textarea
                                dir="rtl"
                                className="form-control form-control-sm"
                                rows="2"
                                placeholder="وصف الخطوة (AR)"
                                value={step.description.ar}
                                onChange={(e) => {
                                  const updated = [...form.supportSteps];
                                  updated[idx].description.ar = e.target.value;
                                  setForm({ ...form, supportSteps: updated });
                                }}
                              ></textarea>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Media & Actions */}
            <div className="col-12 col-lg-4">
              {/* Media Card */}
              <div className="card border-0 shadow-sm p-4 mb-4">
                <h6 className="fsz-14 fw-bold text-dark mb-3">
                  <i className="fal fa-image me-2 text-primary"></i>
                  {t("solutions.image", "Solution Image")}
                </h6>
                <div
                  className="p-2 border rounded bg-white text-center mb-3"
                  style={{ minHeight: "150px" }}
                >
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Solution Preview"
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
                  JPG, PNG, WebP or safe SVG up to 5 MiB (1200 × 900 recommended).
                </small>

                {/* Image Badge */}
                <h6 className="fsz-12 fw-bold text-muted text-uppercase mb-2">
                  Image Badge Overlay
                </h6>
                <div className="d-flex flex-column gap-2">
                  <div className="input-group input-group-sm">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Title EN"
                      value={form.imageBadge.title.en}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          imageBadge: {
                            ...form.imageBadge,
                            title: {
                              ...form.imageBadge.title,
                              en: e.target.value,
                            },
                          },
                        })
                      }
                    />
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control"
                      placeholder="العنوان AR"
                      value={form.imageBadge.title.ar}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          imageBadge: {
                            ...form.imageBadge,
                            title: {
                              ...form.imageBadge.title,
                              ar: e.target.value,
                            },
                          },
                        })
                      }
                    />
                  </div>
                  <div className="input-group input-group-sm">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Subtitle EN"
                      value={form.imageBadge.subtitle.en}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          imageBadge: {
                            ...form.imageBadge,
                            subtitle: {
                              ...form.imageBadge.subtitle,
                              en: e.target.value,
                            },
                          },
                        })
                      }
                    />
                    <input
                      type="text"
                      dir="rtl"
                      className="form-control"
                      placeholder="العنوان الفرعي AR"
                      value={form.imageBadge.subtitle.ar}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          imageBadge: {
                            ...form.imageBadge,
                            subtitle: {
                              ...form.imageBadge.subtitle,
                              ar: e.target.value,
                            },
                          },
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons & Links */}
              <div className="card border-0 shadow-sm p-4">
                <h6 className="fsz-14 fw-bold text-dark mb-3">
                  <i className="fal fa-link me-2 text-primary"></i>
                  Call-to-Action Buttons
                </h6>
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="fsz-12 text-muted">
                    Page Buttons ({form.buttons.length}/2)
                  </span>
                  {form.buttons.length < 2 && (
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm py-0 px-2 fsz-11"
                      onClick={() =>
                        setForm({
                          ...form,
                          buttons: [
                            ...form.buttons,
                            { label: { en: "", ar: "" }, link: "" },
                          ],
                        })
                      }
                    >
                      <i className="fal fa-plus me-1"></i> Add
                    </button>
                  )}
                </div>
                <div className="d-flex flex-column gap-2 mb-4">
                  {form.buttons.map((btn, idx) => (
                    <div key={idx} className="p-2 bg-light rounded border">
                      <div className="d-flex justify-content-between mb-1">
                        <span className="fsz-11 fw-bold">Button #{idx + 1}</span>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm p-0 px-1 fsz-10"
                          onClick={() =>
                            setForm({
                              ...form,
                              buttons: form.buttons.filter((_, i) => i !== idx),
                            })
                          }
                        >
                          <i className="fal fa-times"></i>
                        </button>
                      </div>
                      <div className="input-group input-group-sm mb-1">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Label EN"
                          value={btn.label.en}
                          onChange={(e) => {
                            const updated = [...form.buttons];
                            updated[idx].label.en = e.target.value;
                            setForm({ ...form, buttons: updated });
                          }}
                        />
                        <input
                          type="text"
                          dir="rtl"
                          className="form-control"
                          placeholder="Label AR"
                          value={btn.label.ar}
                          onChange={(e) => {
                            const updated = [...form.buttons];
                            updated[idx].label.ar = e.target.value;
                            setForm({ ...form, buttons: updated });
                          }}
                        />
                      </div>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Link e.g. /contact or https://..."
                        value={btn.link}
                        onChange={(e) => {
                          const updated = [...form.buttons];
                          updated[idx].link = e.target.value;
                          setForm({ ...form, buttons: updated });
                        }}
                      />
                    </div>
                  ))}
                </div>

                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="fsz-12 text-muted">
                    Home Card Links ({form.homeCardLinks.length}/2)
                  </span>
                  {form.homeCardLinks.length < 2 && (
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm py-0 px-2 fsz-11"
                      onClick={() =>
                        setForm({
                          ...form,
                          homeCardLinks: [
                            ...form.homeCardLinks,
                            { label: { en: "", ar: "" }, link: "" },
                          ],
                        })
                      }
                    >
                      <i className="fal fa-plus me-1"></i> Add
                    </button>
                  )}
                </div>
                <div className="d-flex flex-column gap-2">
                  {form.homeCardLinks.map((h, idx) => (
                    <div key={idx} className="p-2 bg-light rounded border">
                      <div className="d-flex justify-content-between mb-1">
                        <span className="fsz-11 fw-bold">Link #{idx + 1}</span>
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm p-0 px-1 fsz-10"
                          onClick={() =>
                            setForm({
                              ...form,
                              homeCardLinks: form.homeCardLinks.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                        >
                          <i className="fal fa-times"></i>
                        </button>
                      </div>
                      <div className="input-group input-group-sm mb-1">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Label EN"
                          value={h.label.en}
                          onChange={(e) => {
                            const updated = [...form.homeCardLinks];
                            updated[idx].label.en = e.target.value;
                            setForm({ ...form, homeCardLinks: updated });
                          }}
                        />
                        <input
                          type="text"
                          dir="rtl"
                          className="form-control"
                          placeholder="Label AR"
                          value={h.label.ar}
                          onChange={(e) => {
                            const updated = [...form.homeCardLinks];
                            updated[idx].label.ar = e.target.value;
                            setForm({ ...form, homeCardLinks: updated });
                          }}
                        />
                      </div>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Link e.g. /resources"
                        value={h.link}
                        onChange={(e) => {
                          const updated = [...form.homeCardLinks];
                          updated[idx].link = e.target.value;
                          setForm({ ...form, homeCardLinks: updated });
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
