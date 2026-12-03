"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import ProtoIcon from "@/components/common/ProtoIcon";
import EditorLayout from "@/components/editor/EditorLayout";
import SectionCard from "@/components/editor/SectionCard";
import BilingualInput from "@/components/editor/BilingualInput";
import BilingualTextarea from "@/components/editor/BilingualTextarea";
import ImageUploadField from "@/components/editor/ImageUploadField";
import { isPartnerLogoFile, PARTNER_LOGO_ACCEPT } from "./partnerLogo";
import {
  RELATIONSHIP_TYPES,
  RELATIONSHIP_TYPE_LABEL_KEYS,
  usePartnerNextOrder,
  useCreatePartner,
  useUpdatePartner,
  usePartners,
} from "@/hooks/usePartnersTechnologies";
import { useI18n } from "@/hooks/useI18n";
import { toast } from "react-hot-toast";

export default function PartnerFormPage({ initialData = null, isNew = false }) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const { data: nextOrder = 1 } = usePartnerNextOrder();
  const { data: partnersData } = usePartners({});
  const createPartner = useCreatePartner();
  const updatePartner = useUpdatePartner();
  const heroCount = partnersData
    ? (partnersData.data || []).filter((partner) => partner.showInHero).length
    : undefined;

  const [form, setForm] = useState({
    name: { en: "", ar: "" },
    relationshipType: "Group company",
    sector: { en: "", ar: "" },
    description: { en: "", ar: "" },
    group: { en: "", ar: "" },
    basedIn: { en: "", ar: "" },
    linkLabel: { en: "", ar: "" },
    sourceNote: { en: "", ar: "" },
    externalLink: "",
    order: nextOrder,
    published: true,
    showInHero: false,
    logo: "",
  });

  const [logoFile, setLogoFile] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const canShowInHero = Boolean(form.showInHero) || (heroCount !== undefined && heroCount < 3);

  useEffect(() => {
    if (initialData) {
      setForm({
        name: { en: initialData.name?.en || "", ar: initialData.name?.ar || "" },
        relationshipType: initialData.relationshipType || "Group company",
        sector: { en: initialData.sector?.en || "", ar: initialData.sector?.ar || "" },
        description: { en: initialData.description?.en || "", ar: initialData.description?.ar || "" },
        group: { en: initialData.group?.en || "", ar: initialData.group?.ar || "" },
        basedIn: { en: initialData.basedIn?.en || "", ar: initialData.basedIn?.ar || "" },
        linkLabel: { en: initialData.linkLabel?.en || "", ar: initialData.linkLabel?.ar || "" },
        sourceNote: { en: initialData.sourceNote?.en || "", ar: initialData.sourceNote?.ar || "" },
        externalLink: initialData.externalLink || "",
        order: initialData.order || 1,
        published: initialData.published !== undefined ? Boolean(initialData.published) : true,
        showInHero: Boolean(initialData.showInHero),
        logo: initialData.logo || "",
      });
      setLogoFile(null);
      setIsDirty(false);
    } else if (isNew) {
      setForm((prev) =>
        prev.order === nextOrder ? prev : { ...prev, order: nextOrder }
      );
    }
  }, [initialData, isNew, nextOrder]);

  const updateField = (field, val) => {
    setForm((prev) => ({ ...prev, [field]: val }));
    setIsDirty(true);
  };

  const handleDiscard = () => {
    if (initialData) {
      setForm({
        name: { en: initialData.name?.en || "", ar: initialData.name?.ar || "" },
        relationshipType: initialData.relationshipType || "Group company",
        sector: { en: initialData.sector?.en || "", ar: initialData.sector?.ar || "" },
        description: { en: initialData.description?.en || "", ar: initialData.description?.ar || "" },
        group: { en: initialData.group?.en || "", ar: initialData.group?.ar || "" },
        basedIn: { en: initialData.basedIn?.en || "", ar: initialData.basedIn?.ar || "" },
        linkLabel: { en: initialData.linkLabel?.en || "", ar: initialData.linkLabel?.ar || "" },
        sourceNote: { en: initialData.sourceNote?.en || "", ar: initialData.sourceNote?.ar || "" },
        externalLink: initialData.externalLink || "",
        order: initialData.order || 1,
        published: initialData.published !== undefined ? Boolean(initialData.published) : true,
        showInHero: Boolean(initialData.showInHero),
        logo: initialData.logo || "",
      });
      setLogoFile(null);
      setIsDirty(false);
      toast.success(locale === "ar" ? "تم التراجع عن التعديلات" : "Changes discarded");
    } else {
      router.push("/dashboard/partners");
    }
  };

  const handleSave = async () => {
    if (!form.name.en?.trim()) {
      toast.error(locale === "ar" ? "اسم الشريك بالإنجليزية مطلوب" : "English partner name is required");
      return;
    }
    if (!logoFile && !form.logo) {
      toast.error(locale === "ar" ? "يرجى اختيار شعار للشريك" : "Please choose a partner logo");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        name: form.name,
        relationshipType: form.relationshipType,
        sector: form.sector,
        description: form.description,
        group: form.group,
        basedIn: form.basedIn,
        linkLabel: form.linkLabel,
        sourceNote: form.sourceNote,
        externalLink: form.externalLink,
        order: Number(form.order) || 1,
        published: Boolean(form.published),
        showInHero: Boolean(form.showInHero),
      };

      if (isNew) {
        await createPartner.mutateAsync({ payload, logoFile });
      } else {
        await updatePartner.mutateAsync({ id: initialData.id, payload, logoFile });
      }

      setIsDirty(false);
      router.push("/dashboard/partners");
    } catch (e) {
      // Handled in onError
    } finally {
      setIsSaving(false);
    }
  };

  const sectionsList = useMemo(() => [
    { id: "sec-identity", title: locale === "ar" ? "هوية الشريك والشعار" : "Identity & Logo", missingAr: form.name.en && !form.name.ar ? 1 : 0 },
    { id: "sec-details", title: locale === "ar" ? "القطاع والوصف والمقر" : "Details & Profile", missingAr: 0 },
    { id: "sec-publish", title: locale === "ar" ? "النشر وترتيب العرض" : "Publishing & Order", missingAr: 0 },
  ], [form.name, locale]);

  const missingArCount = useMemo(() => {
    let count = 0;
    if (form.name.en && !form.name.ar) count++;
    if (form.sector.en && !form.sector.ar) count++;
    if (form.description.en && !form.description.ar) count++;
    if (form.basedIn.en && !form.basedIn.ar) count++;
    return count;
  }, [form]);

  return (
    <EditorLayout
      title={
        isNew
          ? locale === "ar" ? "إضافة شريك جديد" : "Add New Partner"
          : `${locale === "ar" ? "تعديل الشريك —" : "Partner —"} ${form.name.en || "Partner"}`
      }
      lastUpdatedAt={initialData?.updatedAt}
      subtitle={
        isNew
          ? locale === "ar" ? "إضافة شريك تقني أو شركة شقيقة للمجموعة" : "Create a new technology alliance or group company"
          : `Partner ID: ${initialData?.id} • Order #${form.order}`
      }
      backUrl="/dashboard/partners"
      backLabel={locale === "ar" ? "العودة للشركاء" : "Back to partners"}
      sections={sectionsList}
      missingArCount={missingArCount}
      isDirty={isDirty}
      isSaving={isSaving}
      onSave={handleSave}
      onDiscard={handleDiscard}
    >
      {/* Section 1: Identity & Logo */}
      <SectionCard
        id="sec-identity"
        num={1}
        title={locale === "ar" ? "هوية الشريك والشعار" : "Partner Identity & Logo"}
        note="Brand name, relationship categorization, and corporate vector/raster logo"
      >
        <BilingualInput
          label={locale === "ar" ? "اسم الشريك / الشركة" : "Partner / Company Name"}
          req
          placeholderEn="e.g. Kurita Water Industries"
          placeholderAr="مثال: شركة كوريتا لمعالجة المياه"
          value={form.name}
          onChange={(val) => updateField("name", val)}
        />

        <div className="fld">
          <label className="lbl">{locale === "ar" ? "نوع العلاقة" : "Relationship Type"} *</label>
          <select
            className="inp"
            value={form.relationshipType}
            onChange={(e) => updateField("relationshipType", e.target.value)}
          >
            {RELATIONSHIP_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(RELATIONSHIP_TYPE_LABEL_KEYS[type], type)}
              </option>
            ))}
          </select>
        </div>

        <ImageUploadField
          label={locale === "ar" ? "شعار الشريك" : "Partner Logo"}
          value={form.logo}
          isLogo={true}
          accept={PARTNER_LOGO_ACCEPT}
          validateFileType={isPartnerLogoFile}
          onFileSelect={(file) => {
            setLogoFile(file);
            setIsDirty(true);
          }}
          onRemove={() => {
            setLogoFile(null);
            updateField("logo", "");
          }}
          hint={locale === "ar" ? "PNG أو JPEG أو JFIF أو WebP أو SVG، عرض 400 بكسل على الأقل، الحد الأقصى 5 ميجابايت" : "PNG, JPEG, JFIF, WebP or SVG, minimum width 400 px, max 5 MB"}
        />
      </SectionCard>

      {/* Section 2: Details & Profile */}
      <SectionCard
        id="sec-details"
        num={2}
        title={locale === "ar" ? "الملف التعريفي والقطاع والمقر" : "Profile & Geographical Details"}
        note="Sector focus, business summary, headquarters, and web link"
      >
        <BilingualInput
          label={locale === "ar" ? "قطاع التخصص" : "Industry / Specialization Sector"}
          req
          placeholderEn="e.g. Specialty Water Chemicals & Membrane Filtration"
          placeholderAr="مثال: كيماويات المياه المتخصصة وترشيح الأغشية"
          value={form.sector}
          onChange={(val) => updateField("sector", val)}
        />

        <BilingualTextarea
          label={locale === "ar" ? "نبذة تعريفية مختصرة" : "Partner Description"}
          req
          rows={4}
          value={form.description}
          onChange={(val) => updateField("description", val)}
        />

        <div className="row g-3">
          <div className="col-md-6">
            <BilingualInput
              label={locale === "ar" ? "مقر الشركة / الدولة" : "Based In / Country"}
              placeholderEn="e.g. Tokyo, Japan"
              placeholderAr="مثال: طوكيو، اليابان"
              value={form.basedIn}
              onChange={(val) => updateField("basedIn", val)}
            />
          </div>
          <div className="col-md-6">
            <BilingualInput
              label={locale === "ar" ? "المجموعة الأم" : "Corporate Group"}
              placeholderEn="e.g. Inspire Holding Group"
              placeholderAr="مثال: مجموعة إنسباير القابضة"
              value={form.group}
              onChange={(val) => updateField("group", val)}
            />
          </div>
        </div>

        <div className="row g-3 mt-1">
          <div className="col-md-6">
            <div className="fld">
              <label className="lbl">{locale === "ar" ? "الموقع الإلكتروني الرسمي" : "External Website URL"}</label>
              <input
                type="url"
                className="inp"
                placeholder="https://..."
                value={form.externalLink}
                onChange={(e) => updateField("externalLink", e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-6">
            <BilingualInput
              label={locale === "ar" ? "نص رابط الموقع" : "Link Label"}
              placeholderEn="e.g. Visit Kurita Official Website"
              placeholderAr="مثال: زيارة الموقع الرسمي لكوريتا"
              value={form.linkLabel}
              onChange={(val) => updateField("linkLabel", val)}
            />
          </div>
        </div>

        <BilingualInput
          label={locale === "ar" ? "ملاحظة المصدر" : "Source Note"}
          placeholderEn="e.g. Strategic alliance partner since 2018"
          placeholderAr="مثال: شريك تحالف استراتيجي منذ عام 2018"
          value={form.sourceNote}
          onChange={(val) => updateField("sourceNote", val)}
        />
      </SectionCard>

      {/* Section 3: Publishing & Order */}
      <SectionCard
        id="sec-publish"
        num={3}
        title={locale === "ar" ? "خيارات النشر والترتيب" : "Publishing & Order"}
        note="Visibility toggles, hero slots assignment, and sort order"
      >
        <div className="row g-3">
          <div className="col-md-4">
            <div className="fld">
              <label className="lbl">{locale === "ar" ? "ترتيب العرض" : "Display Order"}</label>
              <input
                type="number"
                className="inp"
                min={1}
                value={form.order}
                onChange={(e) => updateField("order", parseInt(e.target.value) || 1)}
              />
            </div>
          </div>

          <div className="col-md-4">
            <div className="fld">
              <label className="lbl">{locale === "ar" ? "حالة النشر" : "Published Status"}</label>
              <div className="togrow mt-2">
                <label className="tog">
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => updateField("published", e.target.checked)}
                  />
                  <span />
                </label>
                <span className="small fw-semibold">
                  {form.published
                    ? locale === "ar" ? "منشور في الموقع" : "Live on site"
                    : locale === "ar" ? "مسودة غير منشورة" : "Draft (hidden)"}
                </span>
              </div>
            </div>
          </div>

          <div className="col-md-4">
            <div className="fld">
              <label className="lbl">{locale === "ar" ? "العرض في البانر الرئيسي" : "Show in Home Hero"}</label>
              <div className="togrow mt-2">
                <label className="tog">
                  <input
                    type="checkbox"
                    checked={form.showInHero}
                    disabled={!canShowInHero}
                    onChange={(e) => {
                      if (e.target.checked && (heroCount === undefined || heroCount >= 3)) return;
                      updateField("showInHero", e.target.checked);
                    }}
                  />
                  <span />
                </label>
                <span className="small fw-semibold">
                  {form.showInHero
                    ? locale === "ar" ? `معروض في البانر (${heroCount ?? "…"}/3)` : `Active in hero (${heroCount ?? "…"}/3)`
                    : !canShowInHero
                      ? heroCount === undefined
                        ? locale === "ar" ? "جارٍ التحقق من أماكن البانر..." : "Checking hero slots..."
                        : locale === "ar" ? "اكتمل الحد الأقصى (3)" : "Maximum of 3 hero partners reached"
                      : locale === "ar" ? "غير معروض" : "Standard list only"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </SectionCard>
    </EditorLayout>
  );
}
