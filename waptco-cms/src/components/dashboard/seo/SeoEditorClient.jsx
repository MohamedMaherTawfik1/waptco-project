"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import ProtoIcon from "@/components/common/ProtoIcon";
import EditorLayout from "@/components/editor/EditorLayout";
import SectionCard from "@/components/editor/SectionCard";
import BilingualInput from "@/components/editor/BilingualInput";
import BilingualTextarea from "@/components/editor/BilingualTextarea";
import ImageUploadField from "@/components/editor/ImageUploadField";
import { useSeoPage, useUpdateSeoPage, TITLE_MAX, DESC_MAX, computeSeoHealth, getSeoPagePath } from "@/hooks/useSeo";
import { useI18n } from "@/hooks/useI18n";
import { toast } from "react-hot-toast";

export default function SeoEditorClient() {
  const params = useParams();
  const router = useRouter();
  const { locale } = useI18n();
  const pageKey = params?.pageKey || "home";

  const { data: seoData, isLoading, refetch } = useSeoPage(pageKey);
  const updateSeo = useUpdateSeoPage();

  const [form, setForm] = useState({
    metaTitle: { en: "", ar: "" },
    metaDescription: { en: "", ar: "" },
    image: null,
  });

  const [imageFile, setImageFile] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (seoData) {
      setForm({
        metaTitle: { en: seoData.metaTitle?.en || "", ar: seoData.metaTitle?.ar || "" },
        metaDescription: { en: seoData.metaDescription?.en || "", ar: seoData.metaDescription?.ar || "" },
        image: seoData.image ?? null,
      });
      setImageFile(null);
      setIsDirty(false);
    }
  }, [seoData]);

  const updateField = (field, val) => {
    setForm((prev) => ({ ...prev, [field]: val }));
    setIsDirty(true);
  };

  const handleDiscard = () => {
    if (seoData) {
      setForm({
        metaTitle: { en: seoData.metaTitle?.en || "", ar: seoData.metaTitle?.ar || "" },
        metaDescription: { en: seoData.metaDescription?.en || "", ar: seoData.metaDescription?.ar || "" },
        image: seoData.image ?? null,
      });
      setImageFile(null);
      setIsDirty(false);
      toast.success(locale === "ar" ? "تم التراجع عن التعديلات" : "Changes discarded");
    } else {
      router.push("/dashboard/seo");
    }
  };

  const handleSave = async () => {
    const titleEn = form.metaTitle?.en?.trim() || "";
    const titleAr = form.metaTitle?.ar?.trim() || "";
    const descEn = form.metaDescription?.en?.trim() || "";
    const descAr = form.metaDescription?.ar?.trim() || "";

    if (!titleEn) {
      toast.error(locale === "ar" ? "عنوان البحث بالإنجليزية مطلوب" : "English meta title is required");
      return;
    }
    if (titleEn.length > TITLE_MAX) {
      toast.error(`English meta title must not exceed ${TITLE_MAX} characters`);
      return;
    }
    if (!titleAr) {
      toast.error(locale === "ar" ? "عنوان البحث بالعربية مطلوب" : "Arabic meta title is required");
      return;
    }
    if (titleAr.length > TITLE_MAX) {
      toast.error(`Arabic meta title must not exceed ${TITLE_MAX} characters`);
      return;
    }

    if (!descEn) {
      toast.error(locale === "ar" ? "الوصف التعريفي بالإنجليزية مطلوب" : "English meta description is required");
      return;
    }
    if (descEn.length > DESC_MAX) {
      toast.error(`English meta description must not exceed ${DESC_MAX} characters`);
      return;
    }
    if (!descAr) {
      toast.error(locale === "ar" ? "الوصف التعريفي بالعربية مطلوب" : "Arabic meta description is required");
      return;
    }
    if (descAr.length > DESC_MAX) {
      toast.error(`Arabic meta description must not exceed ${DESC_MAX} characters`);
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        metaTitle: { en: titleEn, ar: titleAr },
        metaDescription: { en: descEn, ar: descAr },
        image: imageFile ? undefined : form.image,
      };

      await updateSeo.mutateAsync({
        key: pageKey,
        payload,
        imageFile,
      });

      setIsDirty(false);
      setImageFile(null);
      await refetch();
    } catch {
      // Handled in onError
    } finally {
      setIsSaving(false);
    }
  };

  const pageName = seoData?.name || pageKey.charAt(0).toUpperCase() + pageKey.slice(1);
  const publicPathEn = getSeoPagePath(seoData || { key: pageKey }, "en");
  const publicPathAr = getSeoPagePath(seoData || { key: pageKey }, "ar");

  const sectionsList = useMemo(() => [
    { id: "sec-seo", title: "SEO", missingAr: (!form.metaTitle.ar || !form.metaDescription.ar) ? 1 : 0 },
    { id: "sec-preview", title: locale === "ar" ? "معاينة نتائج جوجل" : "SERP Snippet Preview", missingAr: 0 },
  ], [form.metaTitle, form.metaDescription, locale]);

  const missingArCount = useMemo(() => {
    let count = 0;
    if (!form.metaTitle.ar) count++;
    if (!form.metaDescription.ar) count++;
    return count;
  }, [form]);

  if (isLoading) {
    return (
      <div className="empty py-5">
        <ProtoIcon name="globe" size={32} />
        <div className="mt-3">{locale === "ar" ? "جارٍ تحميل إعدادات SEO..." : "Loading SEO editor..."}</div>
      </div>
    );
  }

  const enHealth = computeSeoHealth(form.metaTitle.en, form.metaDescription.en);

  return (
    <EditorLayout
      title={`SEO — ${pageName}`}
      subtitle={`Search and social-share text for the ${pageName} page (${publicPathEn} · ${publicPathAr}).`}
      lastUpdatedAt={seoData?.updatedAt || seoData?.lastUpdatedAt}
      backUrl="/dashboard/seo"
      backLabel={locale === "ar" ? "العودة لقائمة SEO" : "Back to SEO"}
      sections={sectionsList}
      missingArCount={missingArCount}
      isDirty={isDirty}
      isSaving={isSaving}
      onSave={handleSave}
      onDiscard={handleDiscard}
    >
      {/* Section 1: SEO */}
      <SectionCard
        id="sec-seo"
        num={1}
        title="SEO"
        note="Search and social-share text in English and Arabic."
        missingArCount={(!form.metaTitle.ar || !form.metaDescription.ar) ? 1 : 0}
      >
        <BilingualInput
          label="Meta title"
          req
          maxLength={TITLE_MAX}
          placeholderEn="e.g. Water Treatment Technologies & Chemicals"
          placeholderAr="مثال: تقنيات وكيماويات معالجة المياه"
          hint="“ | WAPTCO” is added automatically at the end, so the full title stays within 60 characters."
          value={form.metaTitle}
          onChange={(val) => updateField("metaTitle", val)}
        />

        <BilingualTextarea
          label="Meta description"
          req
          rows={3}
          maxLength={DESC_MAX}
          placeholderEn="e.g. Water treatment technologies, industrial and potable-water treatment chemicals..."
          placeholderAr="مثال: تقنيات معالجة المياه وكيماويات المعالجة الصناعية..."
          hint={`Recommended: 120-160 characters. Max ${DESC_MAX} characters.`}
          value={form.metaDescription}
          onChange={(val) => updateField("metaDescription", val)}
        />

        <ImageUploadField
          label="Share image (OG)"
          value={form.image}
          onFileSelect={(file) => {
            setImageFile(file);
            setIsDirty(true);
          }}
          onRemove={() => {
            setImageFile(null);
            updateField("image", null);
          }}
          hint="Recommended: 1200 × 630 px, JPG/PNG/WebP/SVG, max 5 MB. Optional; if empty, the Default share image from Settings → Branding is used."
        />
      </SectionCard>

      {/* Section 2: SERP Google Preview */}
      <SectionCard
        id="sec-preview"
        num={2}
        title={locale === "ar" ? "معاينة نتائج بحث جوجل" : "SERP Google Search Snippet Preview"}
        note="Real-time simulation of how your page appears on Google search results"
      >
        <div className="card p-3 bg-light border">
          <div className="d-flex align-items-center gap-2 mb-2">
            <span className="badge cy">Google Search Simulation</span>
            <span className={`badge ${enHealth === "Good" ? "ok" : enHealth === "Warning" ? "warn" : "err"}`}>
              Score: {enHealth}
            </span>
          </div>

          <div
            style={{
              background: "#ffffff",
              padding: "16px 20px",
              borderRadius: "8px",
              border: "1px solid #E2E8F0",
              fontFamily: "Arial, sans-serif",
            }}
          >
            <div style={{ fontSize: "12px", color: "#202124", marginBottom: "4px" }}>
              https://waptco.com{publicPathEn}
            </div>
            <div
              style={{
                fontSize: "18px",
                color: "#1a0dab",
                fontWeight: "400",
                lineHeight: "1.3",
                marginBottom: "4px",
                cursor: "pointer",
              }}
            >
              {form.metaTitle.en ? `${form.metaTitle.en} | WAPTCO` : "WAPTCO — Water & Process Technologies Co."}
            </div>
            <div style={{ fontSize: "13px", color: "#4d5156", lineHeight: "1.5" }}>
              {form.metaDescription.en ||
                "WAPTCO delivers engineered water treatment systems, specialty process chemicals, and technical field services across Saudi Arabia and the Middle East."}
            </div>
          </div>
        </div>
      </SectionCard>
    </EditorLayout>
  );
}
