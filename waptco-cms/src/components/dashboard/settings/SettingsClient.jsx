"use client";

import { useState, useEffect } from "react";
import PageHeader from "@/components/layout/PageHeader";
import { useSettings, useUpdateSettings } from "@/hooks/useSettings";
import { useI18n } from "@/hooks/useI18n";
import LastUpdated from "@/components/shared/LastUpdated";
import { publicPath } from "@/utils/publicPath";

const MIN_ENQUIRY_TYPES = 1;
const MAX_ENQUIRY_TYPES = 8;
const MIN_NOTIFICATION_EMAILS = 1;
const MAX_NOTIFICATION_EMAILS = 5;

export default function SettingsClient() {
  const { t } = useI18n();
  const { data: settings, isLoading, refetch } = useSettings();
  const updateSettingsMutation = useUpdateSettings();

  const [activeTab, setActiveTab] = useState("branding");
  const [formData, setFormData] = useState(null);
  const [fileInputs, setFileInputs] = useState({
    headerLogo: null,
    footerLogo: null,
    favicon: null,
    defaultShareImage: null,
  });
  const [filePreviews, setFilePreviews] = useState({
    headerLogo: null,
    footerLogo: null,
    favicon: null,
    defaultShareImage: null,
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        branding: {
          headerLogo: settings.branding?.headerLogo || null,
          footerLogo: settings.branding?.footerLogo || null,
          favicon: settings.branding?.favicon || null,
          defaultShareImage: settings.branding?.defaultShareImage || null,
        },
        contactInfo: {
          headOffice: {
            en: settings.contactInfo?.headOffice?.en || "",
            ar: settings.contactInfo?.headOffice?.ar || "",
          },
          businessHours: {
            en: settings.contactInfo?.businessHours?.en || "",
            ar: settings.contactInfo?.businessHours?.ar || "",
          },
          phone: settings.contactInfo?.phone || "",
          publicEmail: settings.contactInfo?.publicEmail || "",
          mapLink: settings.contactInfo?.mapLink || "",
        },
        socialLinks: {
          linkedin: settings.socialLinks?.linkedin || "",
          x: settings.socialLinks?.x || "",
          instagram: settings.socialLinks?.instagram || "",
          youtube: settings.socialLinks?.youtube || "",
          facebook: settings.socialLinks?.facebook || "",
        },
        footer: {
          tagline: {
            en: settings.footer?.tagline?.en || "",
            ar: settings.footer?.tagline?.ar || "",
          },
          enquiriesText: {
            en: settings.footer?.enquiriesText?.en || "",
            ar: settings.footer?.enquiriesText?.ar || "",
          },
          copyright: {
            en: settings.footer?.copyright?.en || "",
            ar: settings.footer?.copyright?.ar || "",
          },
        },
        enquiryTypes: (settings.enquiryTypes || []).map((et) => ({
          id: et.id || undefined,
          slug: et.slug || "",
          name: { en: et.name?.en || "", ar: et.name?.ar || "" },
          description: { en: et.description?.en || "", ar: et.description?.ar || "" },
        })),
        notifications: {
          emails: Array.isArray(settings.notifications?.emails)
            ? [...settings.notifications.emails]
            : ["enquiries@waptco.com.sa"],
        },
      });
    }
  }, [settings]);

  const tabs = [
    { id: "branding", label: t("settings.branding") || "Branding & Media", icon: "fal fa-images" },
    { id: "contact", label: t("settings.contact") || "Contact Information", icon: "fal fa-phone-office" },
    { id: "social", label: t("settings.social") || "Social Media", icon: "fal fa-share-nodes" },
    { id: "footer", label: t("settings.footer") || "Footer Content", icon: "fal fa-shoe-prints" },
    { id: "enquiryTypes", label: t("settings.enquiryTypes") || "Enquiry Types", icon: "fal fa-list-check" },
    { id: "notifications", label: t("settings.notifications") || "Notifications", icon: "fal fa-bell" },
  ];

  const handleFileChange = (field, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileInputs((prev) => ({ ...prev, [field]: file }));
    const url = URL.createObjectURL(file);
    setFilePreviews((prev) => ({ ...prev, [field]: url }));
  };

  const handleRemoveImage = (field) => {
    setFileInputs((prev) => ({ ...prev, [field]: null }));
    setFilePreviews((prev) => ({ ...prev, [field]: null }));
    setFormData((prev) => ({
      ...prev,
      branding: {
        ...prev.branding,
        [field]: null,
      },
    }));
  };

  const addEnquiryType = () => {
    setFormData((prev) => {
      if ((prev.enquiryTypes || []).length >= MAX_ENQUIRY_TYPES) return prev;
      return ({
      ...prev,
      enquiryTypes: [
        ...prev.enquiryTypes,
        {
          name: { en: "", ar: "" },
          slug: "",
          description: { en: "", ar: "" },
        },
      ],
      });
    });
  };

  const updateEnquiryType = (index, field, value) => {
    setFormData((prev) => {
      const types = [...prev.enquiryTypes];
      if (field.startsWith("name.")) {
        const lang = field.split(".")[1];
        types[index] = {
          ...types[index],
          name: { ...types[index].name, [lang]: value },
        };
        // Auto suggest slug for new type
        if (!types[index].id && lang === "en" && !types[index].slugManuallyEdited) {
          types[index].slug = value
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
        }
      } else if (field.startsWith("description.")) {
        const lang = field.split(".")[1];
        types[index] = {
          ...types[index],
          description: { ...types[index].description, [lang]: value },
        };
      } else if (field === "slug") {
        types[index] = {
          ...types[index],
          slug: value,
          slugManuallyEdited: true,
        };
      }
      return { ...prev, enquiryTypes: types };
    });
  };

  const removeEnquiryType = (index) => {
    setFormData((prev) => {
      if ((prev.enquiryTypes || []).length <= MIN_ENQUIRY_TYPES) return prev;
      return {
        ...prev,
        enquiryTypes: prev.enquiryTypes.filter((_, idx) => idx !== index),
      };
    });
  };

  const moveEnquiryType = (index, direction) => {
    setFormData((prev) => {
      const types = [...prev.enquiryTypes];
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= types.length) return prev;
      const [moved] = types.splice(index, 1);
      types.splice(targetIndex, 0, moved);
      return { ...prev, enquiryTypes: types };
    });
  };

  const addNotificationEmail = () => {
    setFormData((prev) => {
      const emails = prev.notifications?.emails || [];
      if (emails.length >= MAX_NOTIFICATION_EMAILS) return prev;
      return {
        ...prev,
        notifications: { emails: [...emails, ""] },
      };
    });
  };

  const updateNotificationEmail = (index, value) => {
    setFormData((prev) => {
      const emails = [...(prev.notifications?.emails || [])];
      emails[index] = value;
      return {
        ...prev,
        notifications: { emails },
      };
    });
  };

  const removeNotificationEmail = (index) => {
    setFormData((prev) => {
      const emails = prev.notifications?.emails || [];
      if (emails.length <= MIN_NOTIFICATION_EMAILS) return prev;
      return {
        ...prev,
        notifications: { emails: emails.filter((_, idx) => idx !== index) },
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData) return;

    // Build payload: keep image URL if not replaced, or null if removed/replaced by file
    const payload = {
      branding: {
        headerLogo: fileInputs.headerLogo ? null : formData.branding.headerLogo,
        footerLogo: fileInputs.footerLogo ? null : formData.branding.footerLogo,
        favicon: fileInputs.favicon ? null : formData.branding.favicon,
        defaultShareImage: fileInputs.defaultShareImage ? null : formData.branding.defaultShareImage,
      },
      contactInfo: {
        headOffice: {
          en: formData.contactInfo.headOffice.en.trim(),
          ar: formData.contactInfo.headOffice.ar.trim(),
        },
        businessHours: {
          en: formData.contactInfo.businessHours.en.trim(),
          ar: formData.contactInfo.businessHours.ar.trim(),
        },
        phone: formData.contactInfo.phone.trim(),
        publicEmail: formData.contactInfo.publicEmail.trim(),
        mapLink: formData.contactInfo.mapLink.trim(),
      },
      socialLinks: {
        linkedin: formData.socialLinks.linkedin.trim(),
        x: formData.socialLinks.x.trim(),
        instagram: formData.socialLinks.instagram.trim(),
        youtube: formData.socialLinks.youtube.trim(),
        facebook: formData.socialLinks.facebook.trim(),
      },
      footer: {
        tagline: {
          en: formData.footer.tagline.en.trim(),
          ar: formData.footer.tagline.ar.trim(),
        },
        enquiriesText: {
          en: formData.footer.enquiriesText.en.trim(),
          ar: formData.footer.enquiriesText.ar.trim(),
        },
        copyright: {
          en: formData.footer.copyright.en.trim(),
          ar: formData.footer.copyright.ar.trim(),
        },
      },
      enquiryTypes: formData.enquiryTypes.map((et) => {
        const item = {
          name: { en: et.name.en.trim(), ar: et.name.ar.trim() },
          description: { en: et.description.en.trim(), ar: et.description.ar.trim() },
        };
        if (et.id) item.id = et.id;
        if (et.slug) item.slug = et.slug.trim().toLowerCase();
        return item;
      }),
      notifications: {
        emails: formData.notifications.emails
          .map((em) => em.trim().toLowerCase())
          .filter(Boolean),
      },
    };

    await updateSettingsMutation.mutateAsync({
      payload,
      files: fileInputs,
    });
  };

  if (isLoading || !formData) {
    return (
      <div className="text-center py-5 mt-5 text-muted">
        <div className="spinner-border mb-3" role="status"></div>
        <p className="fsz-14">{t("settings.loading") || "Loading WAPTCO settings..."}</p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={t("settings.title") || "Settings"}
        icon="fal fa-gear"
      >
        <div className="d-flex align-items-center gap-2">
          {(settings?.updatedAt || settings?.lastUpdatedAt) && (
            <LastUpdated value={settings.updatedAt || settings.lastUpdatedAt} />
          )}
          <button
            type="button"
            onClick={handleSubmit}
            className="btn btn-primary btn-sm px-4"
            disabled={updateSettingsMutation.isPending}
          >
            {updateSettingsMutation.isPending ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                {t("common.saving") || "Saving..."}
              </>
            ) : (
              t("common.save") || "Save All Settings"
            )}
          </button>
        </div>
      </PageHeader>

      <div className="row g-4 mt-1">
        {/* Navigation Tabs */}
        <div className="col-lg-3">
          <div className="card border-0 shadow-sm radius-15 p-2 bg-white">
            <div className="nav flex-column nav-pills" role="tablist">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  className={`nav-link text-start py-3 px-3 rounded-3 mb-1 d-flex align-items-center gap-2 ${
                    activeTab === tab.id ? "active bg-primary text-white" : "text-dark hover-bg-light"
                  }`}
                  onClick={() => setActiveTab(tab.id)}
                  type="button"
                >
                  <i className={`${tab.icon} fa-fw`}></i>
                  <span className="fw-medium fsz-14">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tab Content */}
        <div className="col-lg-9">
          <form onSubmit={handleSubmit}>
            <div className="card border-0 shadow-sm radius-15 p-4 bg-white">
              {/* BRANDING TAB */}
              {activeTab === "branding" && (
                <div>
                  <h5 className="fw-bold mb-3 border-bottom pb-2">
                    {t("settings.branding") || "Branding & Media Assets"}
                  </h5>
                  <p className="text-muted fsz-13 mb-4">
                    {t("settings.brandingHint") ||
                      "Logos must be PNG with true alpha transparency or strictly validated SVG. Favicon must be exactly 512×512 PNG. Share image must be 1200×630."}
                  </p>

                  <div className="row g-4">
                    {/* Header Logo */}
                    <div className="col-md-6">
                      <div className="p-3 border rounded-3 bg-light">
                        <label className="fw-semibold fsz-13 mb-2 d-block">
                          {t("settings.headerLogo") || "Header Logo"} <span className="text-danger">*</span>
                        </label>
                        <div
                          className="bg-white border rounded d-flex align-items-center justify-content-center p-3 mb-2 position-relative"
                          style={{ minHeight: "100px" }}
                        >
                          {filePreviews.headerLogo || formData.branding.headerLogo ? (
                            <img
                              src={filePreviews.headerLogo || formData.branding.headerLogo}
                              alt="Header Logo"
                              className="img-fluid"
                              style={{ maxHeight: "80px", maxWidth: "200px" }}
                            />
                          ) : (
                            <span className="text-muted fsz-12">No logo uploaded</span>
                          )}
                        </div>
                        <input
                          type="file"
                          accept=".png,.svg"
                          className="form-control form-control-sm mb-2"
                          onChange={(e) => handleFileChange("headerLogo", e)}
                        />
                        <div className="d-flex justify-content-between align-items-center">
                          <small className="text-muted fsz-11">PNG with alpha or SVG (max 5 MiB)</small>
                          {(filePreviews.headerLogo || formData.branding.headerLogo) && (
                            <button
                              type="button"
                              className="btn btn-sm btn-link text-danger p-0 fsz-12"
                              onClick={() => handleRemoveImage("headerLogo")}
                            >
                              {t("common.remove") || "Remove"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Footer Logo */}
                    <div className="col-md-6">
                      <div className="p-3 border rounded-3 bg-dark text-white">
                        <label className="fw-semibold fsz-13 mb-2 d-block text-white">
                          {t("settings.footerLogo") || "Footer Logo (White / Trans.)"} <span className="text-danger">*</span>
                        </label>
                        <div
                          className="border border-secondary rounded d-flex align-items-center justify-content-center p-3 mb-2 position-relative"
                          style={{ minHeight: "100px", backgroundColor: "#1e293b" }}
                        >
                          {filePreviews.footerLogo || formData.branding.footerLogo ? (
                            <img
                              src={filePreviews.footerLogo || formData.branding.footerLogo}
                              alt="Footer Logo"
                              className="img-fluid"
                              style={{ maxHeight: "80px", maxWidth: "200px" }}
                            />
                          ) : (
                            <span className="text-white-50 fsz-12">No white logo uploaded</span>
                          )}
                        </div>
                        <input
                          type="file"
                          accept=".png,.svg"
                          className="form-control form-control-sm mb-2"
                          onChange={(e) => handleFileChange("footerLogo", e)}
                        />
                        <div className="d-flex justify-content-between align-items-center">
                          <small className="text-white-50 fsz-11">PNG with alpha or SVG (max 5 MiB)</small>
                          {(filePreviews.footerLogo || formData.branding.footerLogo) && (
                            <button
                              type="button"
                              className="btn btn-sm btn-link text-warning p-0 fsz-12"
                              onClick={() => handleRemoveImage("footerLogo")}
                            >
                              {t("common.remove") || "Remove"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Favicon */}
                    <div className="col-md-6">
                      <div className="p-3 border rounded-3 bg-light">
                        <label className="fw-semibold fsz-13 mb-2 d-block">
                          {t("settings.favicon") || "Favicon (512×512 PNG)"}
                        </label>
                        <div
                          className="bg-white border rounded d-flex align-items-center justify-content-center p-3 mb-2"
                          style={{ minHeight: "80px" }}
                        >
                          {filePreviews.favicon || formData.branding.favicon ? (
                            <img
                              src={filePreviews.favicon || formData.branding.favicon}
                              alt="Favicon"
                              style={{ width: "48px", height: "48px" }}
                            />
                          ) : (
                            <span className="text-muted fsz-12">No favicon</span>
                          )}
                        </div>
                        <input
                          type="file"
                          accept=".png"
                          className="form-control form-control-sm mb-2"
                          onChange={(e) => handleFileChange("favicon", e)}
                        />
                        <div className="d-flex justify-content-between align-items-center">
                          <small className="text-muted fsz-11">Exactly 512×512 PNG</small>
                          {(filePreviews.favicon || formData.branding.favicon) && (
                            <button
                              type="button"
                              className="btn btn-sm btn-link text-danger p-0 fsz-12"
                              onClick={() => handleRemoveImage("favicon")}
                            >
                              {t("common.remove") || "Remove"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Default Share Image */}
                    <div className="col-md-6">
                      <div className="p-3 border rounded-3 bg-light">
                        <label className="fw-semibold fsz-13 mb-2 d-block">
                          {t("settings.shareImage") || "Default Share Image (1200×630)"} <span className="text-danger">*</span>
                        </label>
                        <div
                          className="bg-white border rounded d-flex align-items-center justify-content-center p-2 mb-2"
                          style={{ minHeight: "80px" }}
                        >
                          {filePreviews.defaultShareImage || formData.branding.defaultShareImage ? (
                            <img
                              src={filePreviews.defaultShareImage || formData.branding.defaultShareImage}
                              alt="Share Image"
                              className="img-fluid rounded"
                              style={{ maxHeight: "80px" }}
                            />
                          ) : (
                            <span className="text-muted fsz-12">No share image</span>
                          )}
                        </div>
                        <input
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp"
                          className="form-control form-control-sm mb-2"
                          onChange={(e) => handleFileChange("defaultShareImage", e)}
                        />
                        <div className="d-flex justify-content-between align-items-center">
                          <small className="text-muted fsz-11">Exactly 1200×630 PNG/JPG/WebP</small>
                          {(filePreviews.defaultShareImage || formData.branding.defaultShareImage) && (
                            <button
                              type="button"
                              className="btn btn-sm btn-link text-danger p-0 fsz-12"
                              onClick={() => handleRemoveImage("defaultShareImage")}
                            >
                              {t("common.remove") || "Remove"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* CONTACT TAB */}
              {activeTab === "contact" && (
                <div>
                  <h5 className="fw-bold mb-3 border-bottom pb-2">
                    {t("settings.contact") || "Contact Information"}
                  </h5>

                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <label className="form-label fsz-13 fw-semibold">
                        {t("settings.headOfficeEn") || "Head Office (EN)"} <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={formData.contactInfo.headOffice.en}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            contactInfo: {
                              ...prev.contactInfo,
                              headOffice: { ...prev.contactInfo.headOffice, en: e.target.value },
                            },
                          }))
                        }
                        placeholder="Jubail Industrial Area, Saudi Arabia"
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fsz-13 fw-semibold">
                        {t("settings.headOfficeAr") || "Head Office (AR)"} <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control text-end"
                        dir="rtl"
                        value={formData.contactInfo.headOffice.ar}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            contactInfo: {
                              ...prev.contactInfo,
                              headOffice: { ...prev.contactInfo.headOffice, ar: e.target.value },
                            },
                          }))
                        }
                        placeholder="منطقة الجبيل الصناعية، المملكة العربية السعودية"
                        required
                      />
                    </div>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <label className="form-label fsz-13 fw-semibold">
                        {t("settings.businessHoursEn") || "Business Hours (EN)"} <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={formData.contactInfo.businessHours.en}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            contactInfo: {
                              ...prev.contactInfo,
                              businessHours: { ...prev.contactInfo.businessHours, en: e.target.value },
                            },
                          }))
                        }
                        placeholder="Sun – Thu: 8AM – 6PM AST (GMT+3)"
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fsz-13 fw-semibold">
                        {t("settings.businessHoursAr") || "Business Hours (AR)"} <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control text-end"
                        dir="rtl"
                        value={formData.contactInfo.businessHours.ar}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            contactInfo: {
                              ...prev.contactInfo,
                              businessHours: { ...prev.contactInfo.businessHours, ar: e.target.value },
                            },
                          }))
                        }
                        placeholder="الأحد – الخميس: 8 صباحاً – 6 مساءً"
                        required
                      />
                    </div>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-md-6">
                      <label className="form-label fsz-13 fw-semibold">
                        {t("common.phone") || "Public Phone"}
                      </label>
                      <input
                        type="tel"
                        className="form-control"
                        value={formData.contactInfo.phone}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            contactInfo: { ...prev.contactInfo, phone: e.target.value },
                          }))
                        }
                        placeholder="+966 13 000 0000"
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fsz-13 fw-semibold">
                        {t("common.email") || "Public Contact Email"}
                      </label>
                      <input
                        type="email"
                        className="form-control"
                        value={formData.contactInfo.publicEmail}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            contactInfo: { ...prev.contactInfo, publicEmail: e.target.value },
                          }))
                        }
                        placeholder="contact@waptco.com.sa"
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fsz-13 fw-semibold">
                      {t("settings.mapLink") || "Google Maps Link"}
                    </label>
                    <input
                      type="url"
                      className="form-control"
                      value={formData.contactInfo.mapLink}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          contactInfo: { ...prev.contactInfo, mapLink: e.target.value },
                        }))
                      }
                      placeholder="https://maps.google.com/..."
                    />
                  </div>
                </div>
              )}

              {/* SOCIAL TAB */}
              {activeTab === "social" && (
                <div>
                  <h5 className="fw-bold mb-3 border-bottom pb-2">
                    {t("settings.social") || "Social Media Links"}
                  </h5>
                  <p className="text-muted fsz-13 mb-4">
                    {t("settings.socialHint") || "Links left empty will be hidden on the public website."}
                  </p>

                  <div className="mb-3">
                    <label className="form-label fsz-13 fw-semibold">
                      <i className="fab fa-linkedin text-primary me-2"></i>LinkedIn
                    </label>
                    <input
                      type="url"
                      className="form-control"
                      value={formData.socialLinks.linkedin}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, linkedin: e.target.value },
                        }))
                      }
                      placeholder="https://www.linkedin.com/company/waptco"
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fsz-13 fw-semibold">
                      <i className="fab fa-x-twitter text-dark me-2"></i>X (Twitter)
                    </label>
                    <input
                      type="url"
                      className="form-control"
                      value={formData.socialLinks.x}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, x: e.target.value },
                        }))
                      }
                      placeholder="https://x.com/waptco"
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fsz-13 fw-semibold">
                      <i className="fab fa-instagram text-danger me-2"></i>Instagram
                    </label>
                    <input
                      type="url"
                      className="form-control"
                      value={formData.socialLinks.instagram}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, instagram: e.target.value },
                        }))
                      }
                      placeholder="https://www.instagram.com/waptco"
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fsz-13 fw-semibold">
                      <i className="fab fa-youtube text-danger me-2"></i>YouTube
                    </label>
                    <input
                      type="url"
                      className="form-control"
                      value={formData.socialLinks.youtube}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, youtube: e.target.value },
                        }))
                      }
                      placeholder="https://www.youtube.com/@waptco"
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fsz-13 fw-semibold">
                      <i className="fab fa-facebook text-primary me-2"></i>Facebook
                    </label>
                    <input
                      type="url"
                      className="form-control"
                      value={formData.socialLinks.facebook}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, facebook: e.target.value },
                        }))
                      }
                      placeholder="https://www.facebook.com/waptco"
                    />
                  </div>
                </div>
              )}

              {/* FOOTER TAB */}
              {activeTab === "footer" && (
                <div>
                  <h5 className="fw-bold mb-3 border-bottom pb-2">
                    {t("settings.footer") || "Footer Content"}
                  </h5>

                  <div className="mb-3">
                    <label className="form-label fsz-13 fw-semibold">
                      {t("settings.footerTaglineEn") || "Tagline (EN)"} <span className="text-danger">*</span>
                    </label>
                    <textarea
                      rows={2}
                      className="form-control"
                      value={formData.footer.tagline.en}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          footer: {
                            ...prev.footer,
                            tagline: { ...prev.footer.tagline, en: e.target.value },
                          },
                        }))
                      }
                      placeholder="WAPTCO — Water & Process Technologies Company..."
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fsz-13 fw-semibold">
                      {t("settings.footerTaglineAr") || "Tagline (AR)"} <span className="text-danger">*</span>
                    </label>
                    <textarea
                      rows={2}
                      className="form-control text-end"
                      dir="rtl"
                      value={formData.footer.tagline.ar}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          footer: {
                            ...prev.footer,
                            tagline: { ...prev.footer.tagline, ar: e.target.value },
                          },
                        }))
                      }
                      placeholder="وابتكو — شركة تقنيات المياه والعمليات..."
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fsz-13 fw-semibold">
                      {t("settings.enquiriesTextEn") || "Enquiries Callout Text (EN)"}
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.footer.enquiriesText.en}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          footer: {
                            ...prev.footer,
                            enquiriesText: { ...prev.footer.enquiriesText, en: e.target.value },
                          },
                        }))
                      }
                      placeholder="For product documentation, technical consultation..."
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fsz-13 fw-semibold">
                      {t("settings.enquiriesTextAr") || "Enquiries Callout Text (AR)"}
                    </label>
                    <input
                      type="text"
                      className="form-control text-end"
                      dir="rtl"
                      value={formData.footer.enquiriesText.ar}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          footer: {
                            ...prev.footer,
                            enquiriesText: { ...prev.footer.enquiriesText, ar: e.target.value },
                          },
                        }))
                      }
                      placeholder="للحصول على وثائق المنتجات، الاستشارات الفنية..."
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fsz-13 fw-semibold">
                      {t("settings.copyrightEn") || "Copyright Text (EN)"} <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.footer.copyright.en}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          footer: {
                            ...prev.footer,
                            copyright: { ...prev.footer.copyright, en: e.target.value },
                          },
                        }))
                      }
                      placeholder="© {year} Water & Process Technologies Company. All rights reserved."
                      required
                    />
                    <small className="text-muted fsz-11">Use {"{year}"} to automatically insert current year.</small>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fsz-13 fw-semibold">
                      {t("settings.copyrightAr") || "Copyright Text (AR)"} <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control text-end"
                      dir="rtl"
                      value={formData.footer.copyright.ar}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          footer: {
                            ...prev.footer,
                            copyright: { ...prev.footer.copyright, ar: e.target.value },
                          },
                        }))
                      }
                      placeholder="© {year} شركة تقنيات المياه والعمليات. جميع الحقوق محفوظة."
                      required
                    />
                  </div>
                </div>
              )}

              {/* ENQUIRY TYPES TAB */}
              {activeTab === "enquiryTypes" && (
                <div>
                  <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
                    <div>
                      <h5 className="fw-bold mb-0">
                        {t("settings.enquiryTypes") || "Inquiry / Contact Form Types"}
                      </h5>
                      <small className="text-muted">
                        Options available on the public Contact Form. Array order determines display order.
                      </small>
                    </div>
                    {formData.enquiryTypes.length < MAX_ENQUIRY_TYPES && (
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        onClick={addEnquiryType}
                      >
                        <i className="fal fa-plus me-1"></i>
                        {t("settings.addType") || "Add Type"}
                      </button>
                    )}
                  </div>

                  {formData.enquiryTypes.length === 0 ? (
                    <div className="text-center py-4 text-muted fsz-13">
                      No enquiry types configured. Click &ldquo;Add Type&rdquo; to add one.
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {formData.enquiryTypes.map((et, idx) => (
                        <div key={et.id || idx} className="p-3 border rounded-3 bg-light position-relative">
                          <div className="d-flex align-items-center justify-content-between mb-2">
                            <div className="d-flex align-items-center gap-2">
                              <span className="badge bg-secondary fsz-11">#{idx + 1}</span>
                              {et.id && <code className="fsz-11 text-muted">{et.id.slice(0, 8)}...</code>}
                            </div>
                            <div className="d-flex align-items-center gap-1">
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-secondary py-0 px-2 fsz-11"
                                onClick={() => moveEnquiryType(idx, -1)}
                                disabled={idx === 0}
                              >
                                &uarr;
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-secondary py-0 px-2 fsz-11"
                                onClick={() => moveEnquiryType(idx, 1)}
                                disabled={idx === formData.enquiryTypes.length - 1}
                              >
                                &darr;
                              </button>
                              {formData.enquiryTypes.length > MIN_ENQUIRY_TYPES && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-danger py-0 px-2 fsz-11 ms-2"
                                  onClick={() => removeEnquiryType(idx)}
                                >
                                  <i className="fal fa-trash"></i>
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="row g-2 mb-2">
                            <div className="col-md-5">
                              <label className="form-label fsz-12 fw-semibold mb-1">Name (EN) *</label>
                              <input
                                type="text"
                                className="form-control form-control-sm"
                                value={et.name.en}
                                onChange={(e) => updateEnquiryType(idx, "name.en", e.target.value)}
                                placeholder="Technical Support"
                                required
                              />
                            </div>
                            <div className="col-md-4">
                              <label className="form-label fsz-12 fw-semibold mb-1">Name (AR) *</label>
                              <input
                                type="text"
                                className="form-control form-control-sm text-end"
                                dir="rtl"
                                value={et.name.ar}
                                onChange={(e) => updateEnquiryType(idx, "name.ar", e.target.value)}
                                placeholder="الدعم الفني"
                                required
                              />
                            </div>
                            <div className="col-md-3">
                              <label className="form-label fsz-12 fw-semibold mb-1">Slug *</label>
                              <input
                                type="text"
                                className="form-control form-control-sm font-monospace"
                                value={et.slug}
                                onChange={(e) => updateEnquiryType(idx, "slug", e.target.value)}
                                placeholder="technical-support"
                                required
                              />
                            </div>
                          </div>

                          <div className="row g-2">
                            <div className="col-md-6">
                              <label className="form-label fsz-11 text-muted mb-1">Description (EN)</label>
                              <input
                                type="text"
                                className="form-control form-control-sm"
                                value={et.description.en}
                                onChange={(e) => updateEnquiryType(idx, "description.en", e.target.value)}
                                placeholder="Short description..."
                              />
                            </div>
                            <div className="col-md-6">
                              <label className="form-label fsz-11 text-muted mb-1">Description (AR)</label>
                              <input
                                type="text"
                                className="form-control form-control-sm text-end"
                                dir="rtl"
                                value={et.description.ar}
                                onChange={(e) => updateEnquiryType(idx, "description.ar", e.target.value)}
                                placeholder="وصف موجز..."
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* NOTIFICATIONS TAB */}
              {activeTab === "notifications" && (
                <div>
                  <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
                    <div>
                      <h5 className="fw-bold mb-0">
                        {t("settings.notifications") || "Inbound Enquiry Notifications"}
                      </h5>
                      <small className="text-muted">
                        Internal email addresses notified when a new contact enquiry is submitted.
                      </small>
                    </div>
                    {formData.notifications.emails.length < MAX_NOTIFICATION_EMAILS && (
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      onClick={addNotificationEmail}
                    >
                      <i className="fal fa-plus me-1"></i>
                      {t("settings.addEmail") || "Add Recipient"}
                    </button>
                    )}
                  </div>

                  {formData.notifications.emails.length === 0 ? (
                    <div className="text-center py-4 text-muted fsz-13">
                      No notification email addresses configured.
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {formData.notifications.emails.map((email, idx) => (
                        <div key={idx} className="input-group">
                          <span className="input-group-text bg-light text-muted">
                            <i className="fal fa-envelope"></i>
                          </span>
                          <input
                            type="email"
                            className="form-control"
                            value={email}
                            onChange={(e) => updateNotificationEmail(idx, e.target.value)}
                            placeholder="enquiries@waptco.com.sa"
                            required
                          />
                          <button
                            type="button"
                            className="btn btn-outline-danger"
                            onClick={() => removeNotificationEmail(idx)}
                            disabled={formData.notifications.emails.length <= MIN_NOTIFICATION_EMAILS}
                          >
                            <i className="fal fa-trash"></i>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
