"use client";

import React, { useState, useEffect, useMemo } from "react";
import ProtoIcon from "@/components/common/ProtoIcon";
import EditorLayout from "@/components/editor/EditorLayout";
import SectionCard from "@/components/editor/SectionCard";
import BilingualInput from "@/components/editor/BilingualInput";
import BilingualTextarea from "@/components/editor/BilingualTextarea";
import ImageUploadField from "@/components/editor/ImageUploadField";
import RepeatingGroup from "@/components/editor/RepeatingGroup";
import { buildSettingsUpdatePayload, useSettings, useUpdateSettings } from "@/hooks/useSettings";
import { useI18n } from "@/hooks/useI18n";
import { toast } from "react-hot-toast";

export default function SettingsPage() {
  const { locale } = useI18n();
  const { data: settings, isLoading, refetch } = useSettings();
  const updateSettingsMutation = useUpdateSettings();

  const [formData, setFormData] = useState(null);
  const [initialData, setInitialData] = useState(null);
  const [fileInputs, setFileInputs] = useState({});
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      const data = {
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
      };

      setFormData(data);
      setInitialData(JSON.parse(JSON.stringify(data)));
      setFileInputs({});
      setIsDirty(false);
    }
  }, [settings]);

  const updateSectionField = (section, field, value) => {
    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
    setIsDirty(true);
  };

  const handleDiscard = () => {
    if (initialData) {
      setFormData(JSON.parse(JSON.stringify(initialData)));
      setFileInputs({});
      setIsDirty(false);
      toast.success(locale === "ar" ? "تم التراجع عن التعديلات" : "Changes discarded");
    }
  };

  const handleSave = async () => {
    if (!formData) return;
    setIsSaving(true);
    try {
      const payload = buildSettingsUpdatePayload(formData, fileInputs);

      await updateSettingsMutation.mutateAsync({
        payload,
        files: fileInputs,
      });

      setIsDirty(false);
      setFileInputs({});
      await refetch();
    } catch {
      // Handled in onError
    } finally {
      setIsSaving(false);
    }
  };

  const sectionsList = useMemo(() => [
    { id: "sec-branding", title: "Branding", missingAr: 0 },
    { id: "sec-contact", title: "Contact info", missingAr: 0 },
    { id: "sec-social", title: "Social links", missingAr: 0 },
    { id: "sec-footer", title: "Footer", missingAr: 0 },
    { id: "sec-types", title: "Enquiry types", missingAr: 0 },
    { id: "sec-notifications", title: "Notifications", missingAr: 0 },
  ], []);

  const missingArCount = useMemo(() => {
    if (!formData) return 0;
    let count = 0;
    if (formData.contactInfo.headOffice.en && !formData.contactInfo.headOffice.ar) count++;
    if (formData.contactInfo.businessHours.en && !formData.contactInfo.businessHours.ar) count++;
    if (formData.footer.tagline.en && !formData.footer.tagline.ar) count++;
    if (formData.footer.enquiriesText.en && !formData.footer.enquiriesText.ar) count++;
    if (formData.footer.copyright.en && !formData.footer.copyright.ar) count++;
    formData.enquiryTypes.forEach((et) => {
      if (et.name?.en && !et.name?.ar) count++;
    });
    return count;
  }, [formData]);

  if (isLoading || !formData) {
    return (
      <div className="empty py-5">
        <ProtoIcon name="cog" size={32} />
        <div className="mt-3">{locale === "ar" ? "جارٍ تحميل الإعدادات..." : "Loading system settings..."}</div>
      </div>
    );
  }

  return (
    <EditorLayout
      title={locale === "ar" ? "الإعدادات" : "Settings"}
      lastUpdatedAt={settings?.updatedAt || settings?.lastUpdatedAt}
      subtitle={
        locale === "ar"
          ? "معلومات الموقع المستخدمة في الترويسة والتذييل وكتل الاتصال ونموذج الاتصال."
          : "Site-wide information used in the header, footer, contact blocks and the contact form."
      }
      sections={sectionsList}
      missingArCount={missingArCount}
      isDirty={isDirty}
      isSaving={isSaving}
      onSave={handleSave}
      onDiscard={handleDiscard}
    >
      {/* Section 1: Branding */}
      <SectionCard
        id="sec-branding"
        num={1}
        title="Branding"
        note="Header brand logo, footer white logo variant, browser favicon, and default share image."
      >
        <div className="row g-4">
          <div className="col-md-6">
            <ImageUploadField
              label="Header logo *"
              value={formData.branding.headerLogo}
              isLogo={true}
              accept="image/png,image/svg+xml"
              onFileSelect={(file) => {
                setFileInputs((prev) => ({ ...prev, headerLogo: file }));
                setIsDirty(true);
              }}
              onRemove={() => {
                setFileInputs((prev) => {
                  const copy = { ...prev };
                  delete copy.headerLogo;
                  return copy;
                });
                updateSectionField("branding", "headerLogo", null);
              }}
              hint="Transparent PNG or SVG, max 5 MB"
            />
          </div>

          <div className="col-md-6">
            <ImageUploadField
              label="Footer logo (white) *"
              value={formData.branding.footerLogo}
              isLogo={true}
              accept="image/png,image/svg+xml"
              onFileSelect={(file) => {
                setFileInputs((prev) => ({ ...prev, footerLogo: file }));
                setIsDirty(true);
              }}
              onRemove={() => {
                setFileInputs((prev) => {
                  const copy = { ...prev };
                  delete copy.footerLogo;
                  return copy;
                });
                updateSectionField("branding", "footerLogo", null);
              }}
              hint="Transparent PNG or SVG, max 5 MB"
            />
          </div>

          <div className="col-md-6">
            <ImageUploadField
              label="Favicon"
              value={formData.branding.favicon}
              isLogo={true}
              accept="image/png"
              onFileSelect={(file) => {
                setFileInputs((prev) => ({ ...prev, favicon: file }));
                setIsDirty(true);
              }}
              onRemove={() => {
                setFileInputs((prev) => {
                  const copy = { ...prev };
                  delete copy.favicon;
                  return copy;
                });
                updateSectionField("branding", "favicon", null);
              }}
              hint="Required: 512 × 512 px PNG, max 5 MB"
            />
          </div>

          <div className="col-md-6">
            <ImageUploadField
              label="Default share image *"
              value={formData.branding.defaultShareImage}
              accept="image/png,image/jpeg,image/webp"
              onFileSelect={(file) => {
                setFileInputs((prev) => ({ ...prev, defaultShareImage: file }));
                setIsDirty(true);
              }}
              onRemove={() => {
                setFileInputs((prev) => {
                  const copy = { ...prev };
                  delete copy.defaultShareImage;
                  return copy;
                });
                updateSectionField("branding", "defaultShareImage", null);
              }}
              hint="Required: 1200 × 630 px PNG, JPG or WebP, max 5 MB. Used when a page has no share image of its own in SEO."
            />
          </div>
        </div>
      </SectionCard>

      {/* Section 2: Contact info */}
      <SectionCard
        id="sec-contact"
        num={2}
        title="Contact info"
        note="Empty fields are hidden on the website"
      >
        <BilingualInput
          label="Head office *"
          req
          value={formData.contactInfo.headOffice}
          placeholderEn="e.g. Al Khobar, Eastern Province, Saudi Arabia"
          placeholderAr="مثال: الخبر، المنطقة الشرقية، المملكة العربية السعودية"
          onChange={(val) => updateSectionField("contactInfo", "headOffice", val)}
        />

        <BilingualInput
          label="Business hours"
          value={formData.contactInfo.businessHours}
          placeholderEn="e.g. Sunday – Thursday, 8:00 AM – 5:00 PM"
          placeholderAr="مثال: الأحد – الخميس، 8:00 ص – 5:00 م"
          onChange={(val) => updateSectionField("contactInfo", "businessHours", val)}
        />

        <div className="row g-3">
          <div className="col-md-6">
            <div className="fld">
              <label className="lbl">Telephone</label>
              <input
                type="text"
                className="inp"
                value={formData.contactInfo.phone}
                placeholder="+966 13 000 0000"
                onChange={(e) => updateSectionField("contactInfo", "phone", e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-6">
            <div className="fld">
              <label className="lbl">Public Email *</label>
              <input
                type="email"
                className="inp"
                value={formData.contactInfo.publicEmail}
                placeholder="info@waptco.com.sa"
                onChange={(e) => updateSectionField("contactInfo", "publicEmail", e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="fld mt-3">
          <label className="lbl">Google Maps Link</label>
          <input
            type="text"
            className="inp"
            value={formData.contactInfo.mapLink}
            placeholder="https://maps.google.com/..."
            onChange={(e) => updateSectionField("contactInfo", "mapLink", e.target.value)}
          />
        </div>
      </SectionCard>

      {/* Section 3: Social links */}
      <SectionCard
        id="sec-social"
        num={3}
        title="Social links"
        note="Empty links are hidden on the website"
      >
        <div className="row g-3">
          <div className="col-md-6">
            <div className="fld">
              <label className="lbl">LinkedIn URL</label>
              <input
                type="text"
                className="inp"
                value={formData.socialLinks.linkedin}
                placeholder="https://linkedin.com/company/waptco"
                onChange={(e) => updateSectionField("socialLinks", "linkedin", e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-6">
            <div className="fld">
              <label className="lbl">X (Twitter) URL</label>
              <input
                type="text"
                className="inp"
                value={formData.socialLinks.x}
                placeholder="https://x.com/waptco"
                onChange={(e) => updateSectionField("socialLinks", "x", e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-6">
            <div className="fld">
              <label className="lbl">Instagram URL</label>
              <input
                type="text"
                className="inp"
                value={formData.socialLinks.instagram}
                placeholder="https://instagram.com/waptco"
                onChange={(e) => updateSectionField("socialLinks", "instagram", e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-6">
            <div className="fld">
              <label className="lbl">YouTube URL</label>
              <input
                type="text"
                className="inp"
                value={formData.socialLinks.youtube}
                placeholder="https://youtube.com/@waptco"
                onChange={(e) => updateSectionField("socialLinks", "youtube", e.target.value)}
              />
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Section 4: Footer */}
      <SectionCard
        id="sec-footer"
        num={4}
        title="Footer"
        note="Global footer metadata and localized legal notice"
      >
        <BilingualTextarea
          label="Tagline *"
          req
          rows={2}
          value={formData.footer.tagline}
          placeholderEn="Engineered water and process technologies across Saudi Arabia."
          placeholderAr="حلول وهندسة معالجة المياه والعمليات في المملكة العربية السعودية."
          onChange={(val) => updateSectionField("footer", "tagline", val)}
        />

        <BilingualInput
          label="Enquiries Text"
          value={formData.footer.enquiriesText}
          placeholderEn="For tenders, technical queries, or commercial proposals:"
          placeholderAr="للمناقصات والاستفسارات الفنية أو العروض التجارية:"
          onChange={(val) => updateSectionField("footer", "enquiriesText", val)}
        />

        <BilingualInput
          label="Copyright Notice *"
          req
          value={formData.footer.copyright}
          placeholderEn="© {year} Water & Process Technologies Co. All rights reserved."
          placeholderAr="© {year} شركة تقنيات المياه والعمليات. جميع الحقوق محفوظة."
          onChange={(val) => updateSectionField("footer", "copyright", val)}
        />
      </SectionCard>

      {/* Section 5: Enquiry types */}
      <SectionCard
        id="sec-types"
        num={5}
        title="Enquiry types"
        note="Categories selectable by visitors in the contact form"
      >
        <RepeatingGroup
          label="Website Enquiry Types"
          items={formData.enquiryTypes}
          minItems={1}
          maxItems={8}
          addButtonLabel={locale === "ar" ? "+ إضافة نوع استفسار" : "+ Add enquiry type"}
          onChange={(items) => {
            setFormData((prev) => ({ ...prev, enquiryTypes: items }));
            setIsDirty(true);
          }}
          onAdd={() => {
            setFormData((prev) => ({
              ...prev,
              enquiryTypes: [
                ...prev.enquiryTypes,
                {
                  slug: "",
                  name: { en: "", ar: "" },
                  description: { en: "", ar: "" },
                },
              ],
            }));
            setIsDirty(true);
          }}
          renderItem={(item, index, onChangeItem) => (
            <div className="d-flex flex-column gap-3 w-100">
              <div className="fld">
                <label className="lbl">Type Slug / Code *</label>
                <input
                  type="text"
                  className="inp"
                  value={item.slug}
                  placeholder="e.g. general-enquiry"
                  onChange={(e) => onChangeItem({ ...item, slug: e.target.value })}
                />
              </div>

              <BilingualInput
                label="Type Display Name *"
                req
                value={item.name}
                placeholderEn="e.g. Treatment Chemical Supply"
                placeholderAr="مثال: توريد كيماويات المعالجة"
                onChange={(val) => onChangeItem({ ...item, name: val })}
              />

              <BilingualTextarea
                label="Helper Description"
                rows={2}
                value={item.description}
                placeholderEn="Explain when visitors should select this option"
                placeholderAr="توضيح متى يجب على الزائر اختيار هذا البند"
                onChange={(val) => onChangeItem({ ...item, description: val })}
              />
            </div>
          )}
        />
      </SectionCard>

      {/* Section 6: Notifications */}
      <SectionCard
        id="sec-notifications"
        num={6}
        title="Notifications"
        note="Email addresses that receive notifications when an enquiry is submitted."
      >
        <RepeatingGroup
          label={locale === "ar" ? "مستلمو إشعارات البريد الإلكتروني" : "Dispatch Email Recipients"}
          items={formData.notifications.emails}
          minItems={1}
          maxItems={5}
          hint={
            locale === "ar"
              ? "أضف من مستلم واحد إلى 5 مستلمين للإشعارات الآلية."
              : "Add between 1 and 5 recipients for automated enquiry notifications."
          }
          addButtonLabel={locale === "ar" ? "+ إضافة مستلم" : "+ Add recipient"}
          onChange={(items) => {
            setFormData((prev) => ({
              ...prev,
              notifications: { emails: items },
            }));
            setIsDirty(true);
          }}
          onAdd={() => {
            setFormData((prev) => ({
              ...prev,
              notifications: { emails: [...prev.notifications.emails, ""] },
            }));
            setIsDirty(true);
          }}
          renderItem={(email, index, onChangeItem) => (
            <div className="fld mb-0">
              <label className="lbl">
                {locale === "ar" ? `البريد الإلكتروني ${index + 1}` : `Email recipient ${index + 1}`}
              </label>
              <input
                type="email"
                className="inp"
                value={email || ""}
                placeholder="enquiries@waptco.com.sa"
                onChange={(event) => onChangeItem(event.target.value)}
              />
            </div>
          )}
        />
      </SectionCard>
    </EditorLayout>
  );
}
