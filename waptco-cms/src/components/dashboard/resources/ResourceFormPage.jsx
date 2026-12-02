"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import ProtoIcon from "@/components/common/ProtoIcon";
import EditorLayout from "@/components/editor/EditorLayout";
import SectionCard from "@/components/editor/SectionCard";
import BilingualInput from "@/components/editor/BilingualInput";
import BilingualTextarea from "@/components/editor/BilingualTextarea";
import PdfUploadField from "@/components/editor/PdfUploadField";
import {
  RESOURCE_FORMATS,
  RESOURCE_STATUSES,
  getResourceCategoryLabel,
  normalizeResourceCategories,
  useResourceNextOrder,
  useCreateResource,
  useUpdateResource,
  useResourceCategories,
  useResources,
} from "@/hooks/useResources";
import { useI18n } from "@/hooks/useI18n";
import { toast } from "react-hot-toast";

export default function ResourceFormPage({ initialData = null, isNew = false }) {
  const router = useRouter();
  const { locale } = useI18n();
  const { data: nextOrder = 1 } = useResourceNextOrder();
  const { data: categoriesData } = useResourceCategories();
  const { data: resourcesData } = useResources({});
  const createResource = useCreateResource();
  const updateResource = useUpdateResource();

  const categories = useMemo(
    () => normalizeResourceCategories(categoriesData),
    [categoriesData]
  );
  const defaultCategoryId = categories[0]?.id || "";
  const featuredCount = resourcesData?.meta?.featured ?? 0;

  const [form, setForm] = useState({
    title: { en: "", ar: "" },
    categoryId: "",
    format: "PDF",
    description: { en: "", ar: "" },
    status: "Published",
    featured: false,
    order: nextOrder,
    fileEn: "",
    fileAr: "",
  });

  const [fileEnUpload, setFileEnUpload] = useState(null);
  const [fileArUpload, setFileArUpload] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const canFeature = Boolean(form.featured) || (resourcesData && featuredCount < 3);

  useEffect(() => {
    if (initialData) {
      setForm({
        title: { en: initialData.title?.en || "", ar: initialData.title?.ar || "" },
        categoryId: initialData.categoryId || initialData.category?.id || defaultCategoryId,
        format: initialData.format || "PDF",
        description: { en: initialData.description?.en || "", ar: initialData.description?.ar || "" },
        status: initialData.status || "Published",
        featured: Boolean(initialData.featured),
        order: initialData.order || 1,
        fileEn: initialData.fileUrlEn || initialData.fileEn || "",
        fileAr: initialData.fileUrlAr || initialData.fileAr || "",
      });
      setFileEnUpload(null);
      setFileArUpload(null);
      setIsDirty(false);
    } else if (isNew) {
      setForm((prev) => {
        const nextCatId = prev.categoryId || defaultCategoryId;
        const nextOrd = prev.order === nextOrder ? prev.order : nextOrder;
        if (prev.order === nextOrd && prev.categoryId === nextCatId) {
          return prev;
        }
        return {
          ...prev,
          order: nextOrd,
          categoryId: nextCatId,
        };
      });
    }
  }, [initialData, isNew, nextOrder, defaultCategoryId]);

  const updateField = (field, val) => {
    setForm((prev) => ({ ...prev, [field]: val }));
    setIsDirty(true);
  };

  const handleDiscard = () => {
    if (initialData) {
      setForm({
        title: { en: initialData.title?.en || "", ar: initialData.title?.ar || "" },
        categoryId: initialData.categoryId || initialData.category?.id || defaultCategoryId,
        format: initialData.format || "PDF",
        description: { en: initialData.description?.en || "", ar: initialData.description?.ar || "" },
        status: initialData.status || "Published",
        featured: Boolean(initialData.featured),
        order: initialData.order || 1,
        fileEn: initialData.fileUrlEn || initialData.fileEn || "",
        fileAr: initialData.fileUrlAr || initialData.fileAr || "",
      });
      setFileEnUpload(null);
      setFileArUpload(null);
      setIsDirty(false);
      toast.success(locale === "ar" ? "تم التراجع عن التعديلات" : "Changes discarded");
    } else {
      router.push("/dashboard/resources");
    }
  };

  const handleSave = async () => {
    if (!form.title.en?.trim()) {
      toast.error(locale === "ar" ? "عنوان المورد بالإنجليزية مطلوب" : "English title is required");
      return;
    }
    if (!form.title.ar?.trim()) {
      toast.error(locale === "ar" ? "عنوان المورد بالعربية مطلوب" : "Arabic title is required");
      return;
    }
    if (!form.categoryId) {
      toast.error(locale === "ar" ? "يرجى اختيار تصنيف المورد" : "Please select a resource category");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        title: {
          en: form.title.en.trim(),
          ar: form.title.ar.trim(),
        },
        categoryId: form.categoryId,
        format: form.format,
        description: {
          en: form.description?.en?.trim() || "",
          ar: form.description?.ar?.trim() || "",
        },
        status: form.status,
        featured: Boolean(form.featured),
        order: Number(form.order) || 1,
      };

      const files = {};
      if (fileEnUpload) files.fileEn = fileEnUpload;
      if (fileArUpload) files.fileAr = fileArUpload;

      if (isNew) {
        await createResource.mutateAsync({ payload, files });
      } else {
        await updateResource.mutateAsync({ id: initialData.id, payload, files });
      }

      setIsDirty(false);
      router.push("/dashboard/resources");
    } catch (e) {
      // Handled in onError
    } finally {
      setIsSaving(false);
    }
  };

  const sectionsList = useMemo(() => [
    { id: "sec-details", title: locale === "ar" ? "تفاصيل المورد والتصنيف" : "Resource Details", missingAr: form.title.en && !form.title.ar ? 1 : 0 },
    { id: "sec-files", title: locale === "ar" ? "ملفات PDF المرفقة" : "Attached PDF Files", missingAr: 0 },
    { id: "sec-publish", title: locale === "ar" ? "خيارات النشر والترتيب" : "Publishing & Order", missingAr: 0 },
  ], [form.title, locale]);

  const missingArCount = useMemo(() => {
    let count = 0;
    if (form.title.en && !form.title.ar) count++;
    if (form.description.en && !form.description.ar) count++;
    return count;
  }, [form]);

  return (
    <EditorLayout
      title={
        isNew
          ? locale === "ar" ? "إضافة مورد جديد" : "Add New Resource"
          : `${locale === "ar" ? "تعديل المورد —" : "Resource —"} ${form.title.en || "Document"}`
      }
      lastUpdatedAt={initialData?.updatedAt}
      subtitle={
        isNew
          ? locale === "ar" ? "رفع مستند فني أو كتيب مواصفات جديد" : "Upload a new technical brochure or corporate specification"
          : `Resource ID: ${initialData?.id} • Order #${form.order}`
      }
      backUrl="/dashboard/resources"
      backLabel={locale === "ar" ? "العودة للموارد" : "Back to resources"}
      sections={sectionsList}
      missingArCount={missingArCount}
      isDirty={isDirty}
      isSaving={isSaving}
      onSave={handleSave}
      onDiscard={handleDiscard}
    >
      {/* Section 1: Details & Category */}
      <SectionCard
        id="sec-details"
        num={1}
        title={locale === "ar" ? "تفاصيل المورد والتصنيف" : "Resource Details & Classification"}
        note="Document title, category, format type, and overview description"
      >
        <BilingualInput
          label={locale === "ar" ? "عنوان المورد" : "Resource Document Title"}
          req
          placeholderEn="e.g. Reverse Osmosis Technical Specification Sheet"
          placeholderAr="مثال: كتيب المواصفات الفنية لأنظمة التناضح العكسي"
          value={form.title}
          onChange={(val) => updateField("title", val)}
        />

        <div className="row g-3">
          <div className="col-md-6">
            <div className="fld">
              <label className="lbl">{locale === "ar" ? "التصنيف" : "Resource Category"} *</label>
              <select
                className="inp"
                value={form.categoryId}
                onChange={(e) => updateField("categoryId", e.target.value)}
              >
                <option value="">
                  {locale === "ar" ? "اختر التصنيف..." : "Select category..."}
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getResourceCategoryLabel(c, locale)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="col-md-6">
            <div className="fld">
              <label className="lbl">{locale === "ar" ? "الصيغة" : "Format"}</label>
              <select
                className="inp"
                value={form.format}
                onChange={(e) => updateField("format", e.target.value)}
              >
                {RESOURCE_FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <BilingualTextarea
          label={locale === "ar" ? "الوصف التفصيلي للمستند" : "Resource Description"}
          rows={3}
          value={form.description}
          onChange={(val) => updateField("description", val)}
        />
      </SectionCard>

      {/* Section 2: PDF Files */}
      <SectionCard
        id="sec-files"
        num={2}
        title={locale === "ar" ? "ملفات PDF المرفقة" : "Attached Document Files"}
        note="English PDF is primary; Arabic PDF is optional for localized download"
      >
        <PdfUploadField
          label={locale === "ar" ? "الملف الإنجليزي (الرئيسي)" : "English Document (Primary)"}
          lang="EN"
          value={form.fileEn}
          onFileSelect={(file) => {
            setFileEnUpload(file);
            setIsDirty(true);
          }}
        />

        <PdfUploadField
          label={locale === "ar" ? "الملف العربي (اختياري)" : "Arabic Document (Optional)"}
          lang="AR"
          value={form.fileAr}
          onFileSelect={(file) => {
            setFileArUpload(file);
            setIsDirty(true);
          }}
        />
      </SectionCard>

      {/* Section 3: Publishing & Order */}
      <SectionCard
        id="sec-publish"
        num={3}
        title={locale === "ar" ? "خيارات النشر والترتيب" : "Publishing & Order"}
        note="Visibility status, featured highlight toggle, and order index"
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
              <label className="lbl">{locale === "ar" ? "حالة النشر" : "Publication Status"}</label>
              <select
                className="inp"
                value={form.status}
                onChange={(e) => updateField("status", e.target.value)}
              >
                {RESOURCE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="col-md-4">
            <div className="fld">
              <label className="lbl">{locale === "ar" ? "تمييز في الصفحة الرئيسية" : "Featured Resource"}</label>
              <div className="togrow mt-2">
                <label className="tog">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    disabled={!canFeature}
                    onChange={(e) => {
                      if (e.target.checked && (!resourcesData || featuredCount >= 3)) return;
                      updateField("featured", e.target.checked);
                    }}
                  />
                  <span />
                </label>
                <span className="small fw-semibold">
                  {form.featured
                    ? locale === "ar" ? "مميّز (بحد أقصى 3)" : "Featured (max 3 slots)"
                    : !canFeature
                      ? !resourcesData
                        ? locale === "ar" ? "جارٍ التحقق من المساحات المميزة..." : "Checking featured slots..."
                        : locale === "ar" ? "اكتمل الحد الأقصى (3)" : "Maximum of 3 featured items reached"
                      : locale === "ar" ? "غير مميّز" : "Standard list"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </SectionCard>
    </EditorLayout>
  );
}
