"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import ProtoIcon from "@/components/common/ProtoIcon";
import EditorLayout from "@/components/editor/EditorLayout";
import SectionCard from "@/components/editor/SectionCard";
import BilingualInput from "@/components/editor/BilingualInput";
import BilingualTextarea from "@/components/editor/BilingualTextarea";
import ImageUploadField from "@/components/editor/ImageUploadField";
import RepeatingList from "@/components/editor/RepeatingList";
import RepeatingGroup from "@/components/editor/RepeatingGroup";
import { useIndustry, useUpdateIndustry, INDUSTRY_ICONS } from "@/hooks/useIndustries";
import { useI18n } from "@/hooks/useI18n";
import { toast } from "react-hot-toast";

export default function IndustryEditorClient() {
  const params = useParams();
  const router = useRouter();
  const { locale } = useI18n();
  const industryKey = params?.key || "industrial";

  const { data: industry, isLoading, refetch } = useIndustry(industryKey);
  const updateIndustry = useUpdateIndustry();

  const [form, setForm] = useState(null);
  const [initialForm, setInitialForm] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (industry) {
      const data = {
        name: { en: industry.name?.en || "", ar: industry.name?.ar || "" },
        shortName: { en: industry.shortName?.en || "", ar: industry.shortName?.ar || "" },
        shortDescription: { en: industry.shortDescription?.en || "", ar: industry.shortDescription?.ar || "" },
        sectionHeading: { en: industry.sectionHeading?.en || "", ar: industry.sectionHeading?.ar || "" },
        fullDescription: { en: industry.fullDescription?.en || "", ar: industry.fullDescription?.ar || "" },
        bullets:
          Array.isArray(industry.bullets) && industry.bullets.length > 0
            ? industry.bullets.map((b) => ({ en: b?.en || "", ar: b?.ar || "" }))
            : [{ en: "", ar: "" }],
        tagIcon: industry.tagIcon || "No icon",
        tag: { en: industry.tag?.en || "", ar: industry.tag?.ar || "" },
        tagSubtitle: { en: industry.tagSubtitle?.en || "", ar: industry.tagSubtitle?.ar || "" },
        highlights: Array.isArray(industry.highlights)
          ? industry.highlights.map((h) => ({
              icon: h?.icon || "No icon",
              value: { en: h?.value?.en || "", ar: h?.value?.ar || "" },
              label: { en: h?.label?.en || "", ar: h?.label?.ar || "" },
            }))
          : [],
        linkLabel: { en: industry.linkLabel?.en || "", ar: industry.linkLabel?.ar || "" },
        buttonLink: industry.buttonLink || `/industries/#${industryKey}`,
        image: industry.image || "",
      };

      setForm(data);
      setInitialForm(JSON.parse(JSON.stringify(data)));
      setImageFile(null);
      setIsDirty(false);
    }
  }, [industry, industryKey]);

  const updateField = (field, val) => {
    setForm((prev) => ({ ...prev, [field]: val }));
    setIsDirty(true);
  };

  const handleDiscard = () => {
    if (initialForm) {
      setForm(JSON.parse(JSON.stringify(initialForm)));
      setImageFile(null);
      setIsDirty(false);
      toast.success(locale === "ar" ? "تم التراجع عن التغييرات" : "Changes discarded");
    }
  };

  const handleSave = async () => {
    if (!form) return;
    setIsSaving(true);
    try {
      const payload = {
        lastUpdatedAt: industry?.lastUpdatedAt || null,
        name: form.name,
        shortName: form.shortName,
        shortDescription: form.shortDescription,
        sectionHeading: form.sectionHeading,
        fullDescription: form.fullDescription,
        bullets: form.bullets.filter((b) => b.en?.trim() || b.ar?.trim()),
        tagIcon: form.tagIcon,
        tag: form.tag,
        tagSubtitle: form.tagSubtitle,
        highlights: form.highlights,
        linkLabel: form.linkLabel,
        buttonLink: form.buttonLink,
        image: imageFile ? null : form.image,
      };

      await updateIndustry.mutateAsync({
        key: industryKey,
        payload,
        imageFile,
      });

      setIsDirty(false);
      setImageFile(null);
      await refetch();
    } catch (err) {
      // Handled in onError
    } finally {
      setIsSaving(false);
    }
  };

  const sectionsList = useMemo(() => [
    { id: "sec-identity", title: locale === "ar" ? "الهوية والبطاقة" : "Identity & Card", missingAr: 0 },
    { id: "sec-overview", title: locale === "ar" ? "التفاصيل والصورة" : "Overview & Banner", missingAr: 0 },
    { id: "sec-highlights", title: locale === "ar" ? "الوسم والإحصائيات" : "Tag & Highlights", missingAr: 0 },
    { id: "sec-cta", title: locale === "ar" ? "روابط الإجراء" : "CTA & Links", missingAr: 0 },
  ], [locale]);

  if (isLoading || !form) {
    return (
      <div className="empty py-5">
        <ProtoIcon name="factory" size={32} />
        <div className="mt-3">{locale === "ar" ? "جارٍ تحميل محرر القطاع..." : "Loading industry editor..."}</div>
      </div>
    );
  }

  return (
    <EditorLayout
      title={`${locale === "ar" ? "تعديل قطاع" : "Industry —"} ${form.name?.en || industryKey}`}
      subtitle={`Fixed sector: ${industryKey} • Public route /industries/#${industryKey}`}
      lastUpdatedAt={industry?.updatedAt || industry?.lastUpdatedAt}
      backUrl="/dashboard/industries"
      backLabel={locale === "ar" ? "العودة للقطاعات" : "Back to industries"}
      sections={sectionsList}
      isDirty={isDirty}
      isSaving={isSaving}
      onSave={handleSave}
      onDiscard={handleDiscard}
    >
      {/* Section 1: Identity & Card */}
      <SectionCard
        id="sec-identity"
        num={1}
        title={locale === "ar" ? "هوية القطاع وبطاقة العرض" : "Industry Identity & Card"}
        note="Primary sector title, short name, and summary card description"
      >
        <BilingualInput
          label={locale === "ar" ? "اسم القطاع الكامل" : "Full Industry Name"}
          req
          value={form.name}
          onChange={(val) => updateField("name", val)}
        />

        <BilingualInput
          label={locale === "ar" ? "الاسم المختصر" : "Short Name"}
          value={form.shortName}
          onChange={(val) => updateField("shortName", val)}
        />

        <BilingualTextarea
          label={locale === "ar" ? "الوصف المختصر للبطاقة" : "Short Description (Card)"}
          req
          maxLength={300}
          value={form.shortDescription}
          onChange={(val) => updateField("shortDescription", val)}
        />
      </SectionCard>

      {/* Section 2: Detailed Overview & Banner */}
      <SectionCard
        id="sec-overview"
        num={2}
        title={locale === "ar" ? "الشرح التفصيلي والصورة الرئيسية" : "Detailed Overview & Banner"}
        note="Section heading, comprehensive description, bullet points, and image"
      >
        <BilingualInput
          label={locale === "ar" ? "عنوان القسم الرئيسي" : "Section Heading"}
          value={form.sectionHeading}
          onChange={(val) => updateField("sectionHeading", val)}
        />

        <BilingualTextarea
          label={locale === "ar" ? "الوصف الموسع والتفصيلي" : "Full Description"}
          rows={5}
          value={form.fullDescription}
          onChange={(val) => updateField("fullDescription", val)}
        />

        <RepeatingList
          label={locale === "ar" ? "النقاط الرئيسية والتطبيقات" : "Key Application Bullets"}
          items={form.bullets}
          minItems={1}
          onChange={(items) => updateField("bullets", items)}
          placeholderEn="e.g. Boiler feedwater treatment and cooling water loops"
          placeholderAr="مثال: معالجة مياه تغذية الغلايات ودورات مياه التبريد"
        />

        <ImageUploadField
          label={locale === "ar" ? "صورة القطاع الرئيسية" : "Industry Hero Image"}
          value={form.image}
          onFileSelect={(file) => {
            setImageFile(file);
            setIsDirty(true);
          }}
          onChange={(value) => {
            if (value === null) {
              setImageFile(null);
              updateField("image", "");
            }
          }}
          hint="Recommended: 1200 × 800 px, JPG/PNG/WebP/SVG, max 5 MB"
        />
      </SectionCard>

      {/* Section 3: Tag & Highlights */}
      <SectionCard
        id="sec-highlights"
        num={3}
        title={locale === "ar" ? "الوسم والإحصائيات البارزة" : "Tag & Numeric Highlights"}
        note="Visual badge, subtitle, and metric highlight callouts"
      >
        <div className="row g-3">
          <div className="col-md-6">
            <div className="fld">
              <label className="lbl">{locale === "ar" ? "أيقونة الوسم" : "Tag Icon"}</label>
              <select
                className="inp"
                value={form.tagIcon}
                onChange={(e) => updateField("tagIcon", e.target.value)}
              >
                {INDUSTRY_ICONS.map((ico) => (
                  <option key={ico} value={ico}>
                    {ico}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="col-md-6">
            <BilingualInput
              label={locale === "ar" ? "نص الوسم" : "Tag Text"}
              value={form.tag}
              onChange={(val) => updateField("tag", val)}
            />
          </div>
        </div>

        <BilingualInput
          label={locale === "ar" ? "عنوان الوسم الفرعي" : "Tag Subtitle"}
          value={form.tagSubtitle}
          onChange={(val) => updateField("tagSubtitle", val)}
        />

        <RepeatingGroup
          label={locale === "ar" ? "بطاقات الإحصائيات البارزة" : "Highlight Metric Cards"}
          items={form.highlights}
          maxItems={2}
          onChange={(items) => updateField("highlights", items)}
          onAdd={() =>
            updateField("highlights", [
              ...form.highlights,
              { icon: "Drop", value: { en: "", ar: "" }, label: { en: "", ar: "" } },
            ])
          }
          renderItem={(hl, idx, onHlChange) => (
            <div>
              <div className="mb-2">
                <label className="lbl">{locale === "ar" ? "الأيقونة" : "Icon"}</label>
                <select
                  className="inp"
                  value={hl.icon || "No icon"}
                  onChange={(e) => onHlChange({ ...hl, icon: e.target.value })}
                >
                  {INDUSTRY_ICONS.map((ico) => (
                    <option key={ico} value={ico}>
                      {ico}
                    </option>
                  ))}
                </select>
              </div>
              <BilingualInput
                label={locale === "ar" ? "القيمة الرقمية / الإحصائية" : "Metric Value"}
                placeholderEn="e.g. 99.8% or 24/7"
                placeholderAr="مثال: 99.8% أو 24/7"
                value={hl.value}
                onChange={(v) => onHlChange({ ...hl, value: v })}
              />
              <BilingualInput
                label={locale === "ar" ? "وصف الإحصائية" : "Metric Label"}
                placeholderEn="e.g. System Uptime"
                placeholderAr="مثال: جاهزية النظام التشغيلية"
                value={hl.label}
                onChange={(l) => onHlChange({ ...hl, label: l })}
              />
            </div>
          )}
        />
      </SectionCard>

      {/* Section 4: CTA & Links */}
      <SectionCard
        id="sec-cta"
        num={4}
        title={locale === "ar" ? "رابط الإجراء والوجهة" : "Call to Action Link"}
        note="Action button label and anchor/URL destination"
      >
        <BilingualInput
          label={locale === "ar" ? "نص زر الإجراء" : "CTA Button Label"}
          value={form.linkLabel}
          onChange={(val) => updateField("linkLabel", val)}
        />

        <div className="fld">
          <label className="lbl">{locale === "ar" ? "رابط الوجهة" : "Target URL"}</label>
          <input
            type="text"
            className="inp"
            value={form.buttonLink || ""}
            onChange={(e) => updateField("buttonLink", e.target.value)}
          />
        </div>
      </SectionCard>
    </EditorLayout>
  );
}
