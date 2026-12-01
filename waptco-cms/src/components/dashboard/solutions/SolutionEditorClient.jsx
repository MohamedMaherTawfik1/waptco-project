"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useParams } from "next/navigation";
import ProtoIcon from "@/components/common/ProtoIcon";
import EditorLayout from "@/components/editor/EditorLayout";
import SectionCard from "@/components/editor/SectionCard";
import BilingualInput from "@/components/editor/BilingualInput";
import BilingualTextarea from "@/components/editor/BilingualTextarea";
import ImageUploadField from "@/components/editor/ImageUploadField";
import RepeatingList from "@/components/editor/RepeatingList";
import RepeatingGroup from "@/components/editor/RepeatingGroup";
import { useSolution, useUpdateSolution } from "@/hooks/useSolutions";
import { useI18n } from "@/hooks/useI18n";
import { getApiFieldErrors } from "@/app/api/api";
import {
  localizeSolutionValidationErrors,
  SOLUTION_LIMITS,
  validateSolutionForm,
} from "@/components/dashboard/solutions/solutionValidation";
import { toast } from "react-hot-toast";

export default function SolutionEditorClient() {
  const params = useParams();
  const { locale, t } = useI18n();
  const solutionKey = params?.key || "technologies";

  const { data: solution, isLoading, refetch } = useSolution(solutionKey);
  const updateSolution = useUpdateSolution();

  const [form, setForm] = useState(null);
  const [initialForm, setInitialForm] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [validationAttempted, setValidationAttempted] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const firstInvalidPath = useRef(null);

  const fieldErrors = useMemo(
    () => localizeSolutionValidationErrors(validationErrors, t),
    [validationErrors, t]
  );

  useEffect(() => {
    if (solution) {
      const data = {
        name: { en: solution.name?.en || "", ar: solution.name?.ar || "" },
        shortName: { en: solution.shortName?.en || "", ar: solution.shortName?.ar || "" },
        menuLabel: { en: solution.menuLabel?.en || "", ar: solution.menuLabel?.ar || "" },
        cardTag: { en: solution.cardTag?.en || "", ar: solution.cardTag?.ar || "" },
        shortDescription: { en: solution.shortDescription?.en || "", ar: solution.shortDescription?.ar || "" },
        sectionHeading: { en: solution.sectionHeading?.en || "", ar: solution.sectionHeading?.ar || "" },
        fullDescription: { en: solution.fullDescription?.en || "", ar: solution.fullDescription?.ar || "" },
        note: { en: solution.note?.en || "", ar: solution.note?.ar || "" },
        imageUrl: solution.imageUrl || solution.image || "",
        imageBadge: {
          title: { en: solution.imageBadge?.title?.en || "", ar: solution.imageBadge?.title?.ar || "" },
          subtitle: { en: solution.imageBadge?.subtitle?.en || "", ar: solution.imageBadge?.subtitle?.ar || "" },
        },
        buttons: solution.buttons?.map((b) => ({
          label: { en: b.label?.en || "", ar: b.label?.ar || "" },
          link: b.link || "",
        })) || [],
        homeCardLinks: solution.homeCardLinks?.map((h) => ({
          label: { en: h.label?.en || "", ar: h.label?.ar || "" },
          link: h.link || "",
        })) || [],
        technologies: solution.technologies?.map((item) => ({
          en: item.en || "",
          ar: item.ar || "",
        })) || [],
        productCategories: solution.productCategories?.map((cat) => ({
          name: { en: cat.name?.en || "", ar: cat.name?.ar || "" },
          subTypes: cat.subTypes?.map((st) => ({
            en: st.en || "",
            ar: st.ar || "",
          })) || [],
        })) || [],
        supportSteps: solution.supportSteps?.map((st) => ({
          stepNumber: st.stepNumber || 1,
          title: { en: st.title?.en || "", ar: st.title?.ar || "" },
          description: { en: st.description?.en || "", ar: st.description?.ar || "" },
        })) || [],
      };

      setForm(data);
      setInitialForm(JSON.parse(JSON.stringify(data)));
      setImageFile(null);
      setIsDirty(false);
      setValidationAttempted(false);
      setValidationErrors({});
    }
  }, [solution]);

  useEffect(() => {
    const path = firstInvalidPath.current;
    if (!path) return;

    const scrollAndFocus = () => {
      const anchors = Array.from(document.querySelectorAll("[data-validation-path]"));
      const anchor = anchors.find((element) => element.dataset.validationPath === path);
      if (!anchor) return;
      const controls = [
        ...(anchor.matches("input, textarea, select, button, [tabindex]") ? [anchor] : []),
        ...anchor.querySelectorAll("input, textarea, select, button, [tabindex]"),
      ];
      const focusTarget = controls.find(
        (element) => !element.disabled && element.getClientRects().length > 0
      );
      anchor.scrollIntoView({ behavior: "smooth", block: "center" });
      if (focusTarget) {
        window.setTimeout(() => focusTarget.focus({ preventScroll: true }), 350);
      }
    };

    window.requestAnimationFrame(scrollAndFocus);
    firstInvalidPath.current = null;
  }, [fieldErrors]);

  const overlapsPath = (left, right) =>
    left === right || left.startsWith(`${right}.`) || right.startsWith(`${left}.`);

  const firstMessage = (message) => Array.isArray(message) ? message[0] : message;

  const updateField = (field, val, changedPath = field) => {
    const nextForm = { ...form, [field]: val };
    setForm(nextForm);
    setIsDirty(true);
    if (validationAttempted) {
      const currentErrors = validateSolutionForm(nextForm, solutionKey, imageFile);
      setValidationErrors((previous) => {
        const nextErrors = { ...previous };
        for (const path of Object.keys(nextErrors)) {
          if (overlapsPath(path, changedPath)) delete nextErrors[path];
        }
        for (const [path, message] of Object.entries(currentErrors)) {
          if (overlapsPath(path, changedPath)) nextErrors[path] = firstMessage(message);
        }
        return nextErrors;
      });
    }
  };

  const updateImageFile = (file) => {
    setImageFile(file);
    setIsDirty(true);
    if (validationAttempted) {
      const currentErrors = validateSolutionForm(form, solutionKey, file);
      setValidationErrors((previous) => {
        const nextErrors = { ...previous };
        delete nextErrors.image;
        if (currentErrors.image) nextErrors.image = firstMessage(currentErrors.image);
        return nextErrors;
      });
    }
  };

  const handleDiscard = () => {
    if (initialForm) {
      setForm(JSON.parse(JSON.stringify(initialForm)));
      setImageFile(null);
      setIsDirty(false);
      setValidationAttempted(false);
      setValidationErrors({});
      toast.success(locale === "ar" ? "تم التراجع عن التغييرات" : "Changes discarded");
    }
  };

  const handleSave = async () => {
    if (!form) return;

    const localErrors = validateSolutionForm(form, solutionKey, imageFile);
    setValidationAttempted(true);
    if (Object.keys(localErrors).length) {
      const normalized = Object.fromEntries(
        Object.entries(localErrors).map(([path, messages]) => [path, firstMessage(messages)])
      );
      firstInvalidPath.current = Object.keys(normalized).find((path) => path !== "_form") || null;
      setValidationErrors(normalized);
      toast.error(t("solutions.validation.fixFields", "Please review the highlighted fields."));
      return;
    }

    setValidationErrors({});
    setIsSaving(true);
    try {
      const payload = {
        lastUpdatedAt: solution?.lastUpdatedAt || null,
        name: form.name,
        shortName: form.shortName,
        menuLabel: form.menuLabel,
        cardTag: form.cardTag,
        shortDescription: form.shortDescription,
        sectionHeading: form.sectionHeading,
        fullDescription: form.fullDescription,
        note: form.note,
        image: form.imageUrl || null,
        imageBadge: form.imageBadge,
        buttons: form.buttons,
        homeCardLinks: form.homeCardLinks,
      };

      if (solutionKey === "technologies") {
        payload.technologies = form.technologies;
      } else if (solutionKey === "chemicals") {
        payload.productCategories = form.productCategories;
      } else if (solutionKey === "support") {
        payload.supportSteps = form.supportSteps;
      }

      await updateSolution.mutateAsync({
        key: solutionKey,
        payload,
        imageFile,
      });

      setIsDirty(false);
      setImageFile(null);
      setValidationAttempted(false);
      setValidationErrors({});
      await refetch();
    } catch (err) {
      const serverErrors = getApiFieldErrors(err);
      if (Object.keys(serverErrors).length) {
        firstInvalidPath.current = Object.keys(serverErrors).find((path) => path !== "_form") || null;
        setValidationErrors(serverErrors);
        toast.error(t("solutions.validation.fixFields", "Please review the highlighted fields."));
      }
    } finally {
      setIsSaving(false);
    }
  };

  const sectionsList = useMemo(() => {
    const hasError = (...prefixes) => Object.keys(validationErrors).some((path) =>
      prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}.`))
    );
    const list = [
      {
        id: "sec-identity",
        title: locale === "ar" ? "الهوية والبطاقة" : "Card & Identity",
        missingAr: 0,
        hasError: hasError("name", "shortName", "menuLabel", "cardTag", "shortDescription"),
      },
      {
        id: "sec-overview",
        title: locale === "ar" ? "الشرح والصورة" : "Overview & Image",
        missingAr: 0,
        hasError: hasError("sectionHeading", "fullDescription", "note", "imageBadge", "image"),
      },
      {
        id: "sec-links",
        title: locale === "ar" ? "الأزرار والروابط" : "Buttons & Links",
        missingAr: 0,
        hasError: hasError("buttons", "homeCardLinks"),
      },
    ];
    if (solutionKey === "technologies") {
      list.push({
        id: "sec-tech",
        title: locale === "ar" ? "قائمة التقنيات" : "Technologies List",
        missingAr: 0,
        hasError: hasError("technologies"),
      });
    } else if (solutionKey === "chemicals") {
      list.push({
        id: "sec-chem",
        title: locale === "ar" ? "فئات المنتجات" : "Product Categories",
        missingAr: 0,
        hasError: hasError("productCategories"),
      });
    } else if (solutionKey === "support") {
      list.push({
        id: "sec-steps",
        title: locale === "ar" ? "خطوات الدعم" : "Support Steps",
        missingAr: 0,
        hasError: hasError("supportSteps"),
      });
    }
    return list;
  }, [solutionKey, locale, validationErrors]);

  if (isLoading || !form) {
    return (
      <div className="empty py-5">
        <ProtoIcon name="layers" size={32} />
        <div className="mt-3">{locale === "ar" ? "جارٍ تحميل محرر الحل..." : "Loading solution editor..."}</div>
      </div>
    );
  }

  return (
    <EditorLayout
      title={`${locale === "ar" ? "تعديل ركيزة" : "Solution —"} ${form.name?.en || solutionKey}`}
      subtitle={`Fixed pillar: ${solutionKey} • Public route /solutions/#${solutionKey}`}
      lastUpdatedAt={solution?.updatedAt || solution?.lastUpdatedAt}
      backUrl="/dashboard/solutions"
      backLabel={locale === "ar" ? "العودة للحلول" : "Back to solutions"}
      sections={sectionsList}
      isDirty={isDirty}
      isSaving={isSaving}
      onSave={handleSave}
      onDiscard={handleDiscard}
    >
      {/* Section 1: Card & Identity */}
      <SectionCard
        id="sec-identity"
        num={1}
        title={locale === "ar" ? "الهوية وبطاقة الصفحة الرئيسية" : "Card & Identity"}
        note="Primary titles, labels, and tags displayed in menus and cards"
      >
        <BilingualInput
          label={locale === "ar" ? "الاسم الكامل للحل" : "Full Solution Name"}
          req
          maxLength={SOLUTION_LIMITS.name}
          enforceMaxLength={false}
          fieldPath="name"
          fieldErrors={fieldErrors}
          value={form.name}
          onChange={(val) => updateField("name", val)}
        />

        <div className="row g-3">
          <div className="col-md-6">
            <BilingualInput
              label={locale === "ar" ? "الاسم المختصر" : "Short Name"}
              maxLength={SOLUTION_LIMITS.shortName}
              enforceMaxLength={false}
              fieldPath="shortName"
              fieldErrors={fieldErrors}
              value={form.shortName}
              onChange={(val) => updateField("shortName", val)}
            />
          </div>
          <div className="col-md-6">
            <BilingualInput
              label={locale === "ar" ? "عنوان القائمة العلوية" : "Menu Label"}
              maxLength={SOLUTION_LIMITS.menuLabel}
              enforceMaxLength={false}
              fieldPath="menuLabel"
              fieldErrors={fieldErrors}
              value={form.menuLabel}
              onChange={(val) => updateField("menuLabel", val)}
            />
          </div>
        </div>

        <BilingualInput
          label={locale === "ar" ? "وسم البطاقة" : "Card Tag"}
          maxLength={SOLUTION_LIMITS.cardTag}
          enforceMaxLength={false}
          fieldPath="cardTag"
          fieldErrors={fieldErrors}
          placeholderEn="e.g. Pillar 01, Engineered Systems"
          placeholderAr="مثال: الركيزة 01، أنظمة هندسية"
          value={form.cardTag}
          onChange={(val) => updateField("cardTag", val)}
        />

        <BilingualTextarea
          label={locale === "ar" ? "الوصف المختصر للبطاقة" : "Short Description (Card)"}
          req
          maxLength={SOLUTION_LIMITS.shortDescription}
          enforceMaxLength={false}
          fieldPath="shortDescription"
          fieldErrors={fieldErrors}
          value={form.shortDescription}
          onChange={(val) => updateField("shortDescription", val)}
        />
      </SectionCard>

      {/* Section 2: Detailed Overview & Media */}
      <SectionCard
        id="sec-overview"
        num={2}
        title={locale === "ar" ? "التفاصيل والصورة التوضيحية" : "Detailed Overview & Image"}
        note="Hero section heading, extensive description, side badge, and image"
      >
        <BilingualInput
          label={locale === "ar" ? "عنوان القسم الرئيسي" : "Section Heading"}
          maxLength={SOLUTION_LIMITS.sectionHeading}
          enforceMaxLength={false}
          fieldPath="sectionHeading"
          fieldErrors={fieldErrors}
          value={form.sectionHeading}
          onChange={(val) => updateField("sectionHeading", val)}
        />

        <BilingualTextarea
          label={locale === "ar" ? "الوصف الكامل والموسع" : "Full Description"}
          rows={5}
          maxLength={SOLUTION_LIMITS.fullDescription}
          enforceMaxLength={false}
          fieldPath="fullDescription"
          fieldErrors={fieldErrors}
          value={form.fullDescription}
          onChange={(val) => updateField("fullDescription", val)}
        />

        <BilingualInput
          label={locale === "ar" ? "ملاحظة توضيحية / اقتباس" : "Footnote / Callout"}
          maxLength={SOLUTION_LIMITS.note}
          enforceMaxLength={false}
          fieldPath="note"
          fieldErrors={fieldErrors}
          value={form.note}
          onChange={(val) => updateField("note", val)}
        />

        <ImageUploadField
          label={locale === "ar" ? "صورة الحل" : "Solution Banner Image"}
          value={form.imageUrl}
          error={fieldErrors.image}
          fieldPath="image"
          onFileSelect={updateImageFile}
          hint="Recommended: 1200 × 800 px, JPG/PNG/WebP/SVG, max 5 MB"
        />

        <div className="border p-3 rounded-3 bg-light mt-3">
          <div className="fw-semibold small text-muted mb-2 text-uppercase">
            {locale === "ar" ? "شارة الصورة الجانبية" : "Image Floating Badge"}
          </div>
          <BilingualInput
            label={locale === "ar" ? "عنوان الشارة" : "Badge Title"}
            maxLength={SOLUTION_LIMITS.imageBadgeTitle}
            enforceMaxLength={false}
            fieldPath="imageBadge.title"
            fieldErrors={fieldErrors}
            value={form.imageBadge?.title}
            onChange={(val) => updateField("imageBadge", { ...form.imageBadge, title: val })}
          />
          <BilingualInput
            label={locale === "ar" ? "نص الشارة الفرعي" : "Badge Subtitle"}
            maxLength={SOLUTION_LIMITS.imageBadgeSubtitle}
            enforceMaxLength={false}
            fieldPath="imageBadge.subtitle"
            fieldErrors={fieldErrors}
            value={form.imageBadge?.subtitle}
            onChange={(val) => updateField("imageBadge", { ...form.imageBadge, subtitle: val })}
          />
        </div>
      </SectionCard>

      {/* Section 3: Buttons & Links */}
      <SectionCard
        id="sec-links"
        num={3}
        title={locale === "ar" ? "الأزرار والروابط السريعة" : "Buttons & Quick Links"}
        note="Call to action buttons and quick links on the home page card"
      >
        <RepeatingGroup
          label={locale === "ar" ? "أزرار الإجراء (CTA Buttons)" : "Call to Action Buttons"}
          items={form.buttons}
          fieldPath="buttons"
          fieldErrors={fieldErrors}
          maxItems={2}
          onChange={(items, changedPath) => updateField("buttons", items, changedPath || "buttons")}
          onAdd={() => updateField("buttons", [...form.buttons, { label: { en: "", ar: "" }, link: "" }])}
          renderItem={(item, idx, onItemChange) => (
            <div>
              <BilingualInput
                label={locale === "ar" ? "نص الزر" : "Button Label"}
                maxLength={SOLUTION_LIMITS.linkLabel}
                enforceMaxLength={false}
                fieldPath={`buttons.${idx}.label`}
                fieldErrors={fieldErrors}
                value={item.label}
                onChange={(l) => onItemChange({ ...item, label: l }, `buttons.${idx}.label`)}
              />
              <div className={`fld mb-0 mt-2 ${fieldErrors[`buttons.${idx}.link`] ? "has-err" : ""}`}>
                <label className="lbl">{locale === "ar" ? "الرابط" : "Link Target"}</label>
                <input
                  type="text"
                  className="inp"
                  value={item.link || ""}
                  onChange={(e) => onItemChange({ ...item, link: e.target.value }, `buttons.${idx}.link`)}
                  placeholder="/contact/ or /enquiries/"
                  aria-invalid={fieldErrors[`buttons.${idx}.link`] ? "true" : undefined}
                  aria-describedby={fieldErrors[`buttons.${idx}.link`] ? `buttons-${idx}-link-error` : undefined}
                  data-validation-path={`buttons.${idx}.link`}
                />
                {fieldErrors[`buttons.${idx}.link`] && (
                  <div id={`buttons-${idx}-link-error`} className="err-msg" role="alert">
                    <ProtoIcon name="alert" size={14} />
                    <span>{fieldErrors[`buttons.${idx}.link`]}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        />

        <RepeatingGroup
          label={locale === "ar" ? "روابط بطاقة الرئيسية (Home Card Links)" : "Home Card Quick Links"}
          items={form.homeCardLinks}
          fieldPath="homeCardLinks"
          fieldErrors={fieldErrors}
          maxItems={2}
          onChange={(items, changedPath) => updateField("homeCardLinks", items, changedPath || "homeCardLinks")}
          onAdd={() => updateField("homeCardLinks", [...form.homeCardLinks, { label: { en: "", ar: "" }, link: "" }])}
          renderItem={(item, idx, onItemChange) => (
            <div>
              <BilingualInput
                label={locale === "ar" ? "نص الرابط" : "Link Label"}
                maxLength={SOLUTION_LIMITS.linkLabel}
                enforceMaxLength={false}
                fieldPath={`homeCardLinks.${idx}.label`}
                fieldErrors={fieldErrors}
                value={item.label}
                onChange={(l) => onItemChange({ ...item, label: l }, `homeCardLinks.${idx}.label`)}
              />
              <div className={`fld mb-0 mt-2 ${fieldErrors[`homeCardLinks.${idx}.link`] ? "has-err" : ""}`}>
                <label className="lbl">{locale === "ar" ? "المسار" : "Path"}</label>
                <input
                  type="text"
                  className="inp"
                  value={item.link || ""}
                  onChange={(e) => onItemChange({ ...item, link: e.target.value }, `homeCardLinks.${idx}.link`)}
                  aria-invalid={fieldErrors[`homeCardLinks.${idx}.link`] ? "true" : undefined}
                  aria-describedby={fieldErrors[`homeCardLinks.${idx}.link`] ? `homeCardLinks-${idx}-link-error` : undefined}
                  data-validation-path={`homeCardLinks.${idx}.link`}
                />
                {fieldErrors[`homeCardLinks.${idx}.link`] && (
                  <div id={`homeCardLinks-${idx}-link-error`} className="err-msg" role="alert">
                    <ProtoIcon name="alert" size={14} />
                    <span>{fieldErrors[`homeCardLinks.${idx}.link`]}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        />
      </SectionCard>

      {/* Section 4: Pillar Specific Content */}
      {solutionKey === "technologies" && (
        <SectionCard
          id="sec-tech"
          num={4}
          title={locale === "ar" ? "قائمة التقنيات والأنظمة" : "Technologies List"}
          note="Bullet points and technical equipment capabilities"
        >
          <RepeatingList
            label={locale === "ar" ? "عناصر التقنيات" : "Technology Items"}
            items={form.technologies}
            fieldPath="technologies"
            fieldErrors={fieldErrors}
            minItems={1}
            maxLength={SOLUTION_LIMITS.technology}
            enforceMaxLength={false}
            onChange={(items, changedPath) => updateField("technologies", items, changedPath || "technologies")}
            placeholderEn="e.g. Reverse Osmosis (RO) Desalination Units"
            placeholderAr="مثال: وحدات تحلية بالتناضح العكسي"
          />
        </SectionCard>
      )}

      {solutionKey === "chemicals" && (
        <SectionCard
          id="sec-chem"
          num={4}
          title={locale === "ar" ? "فئات الكيماويات والأنواع الفرعية" : "Product Categories & Subtypes"}
          note="Groupings of specialty and commodity treatment chemicals"
        >
          <RepeatingGroup
            label={locale === "ar" ? "فئات المنتجات الكيميائية" : "Chemical Categories"}
            items={form.productCategories}
            fieldPath="productCategories"
            fieldErrors={fieldErrors}
            minItems={1}
            onChange={(items, changedPath) => updateField("productCategories", items, changedPath || "productCategories")}
            onAdd={() =>
              updateField("productCategories", [
                ...form.productCategories,
                { name: { en: "", ar: "" }, subTypes: [] },
              ])
            }
            renderItem={(cat, catIdx, onCatChange) => (
              <div>
                <BilingualInput
                  label={locale === "ar" ? "اسم الفئة" : "Category Name"}
                  maxLength={SOLUTION_LIMITS.productCategory}
                  enforceMaxLength={false}
                  fieldPath={`productCategories.${catIdx}.name`}
                  fieldErrors={fieldErrors}
                  value={cat.name}
                  onChange={(name) => onCatChange({ ...cat, name }, `productCategories.${catIdx}.name`)}
                />
                <RepeatingList
                  label={locale === "ar" ? "الأنواع الفرعية" : "Sub-types"}
                  items={cat.subTypes || []}
                  fieldPath={`productCategories.${catIdx}.subTypes`}
                  fieldErrors={fieldErrors}
                  minItems={1}
                  maxLength={SOLUTION_LIMITS.subType}
                  enforceMaxLength={false}
                  onChange={(subTypes, changedPath) => onCatChange({ ...cat, subTypes }, changedPath || `productCategories.${catIdx}.subTypes`)}
                  placeholderEn="e.g. Scale Inhibitors, Biocides"
                  placeholderAr="مثال: مانعات الترسيب، مبيدات حيوية"
                />
              </div>
            )}
          />
        </SectionCard>
      )}

      {solutionKey === "support" && (
        <SectionCard
          id="sec-steps"
          num={4}
          title={locale === "ar" ? "خطوات الدعم الفني" : "Technical Support Steps"}
          note="Sequential service methodology steps (Survey, Design, Commissioning, Maintenance)"
        >
          <RepeatingGroup
            label={locale === "ar" ? "خطوات الدعم والخدمات" : "Support Steps"}
            items={form.supportSteps}
            fieldPath="supportSteps"
            fieldErrors={fieldErrors}
            minItems={0}
            onChange={(items, changedPath) => updateField("supportSteps", items, changedPath || "supportSteps")}
            onAdd={() =>
              updateField("supportSteps", [
                ...form.supportSteps,
                { stepNumber: form.supportSteps.length + 1, title: { en: "", ar: "" }, description: { en: "", ar: "" } },
              ])
            }
            renderItem={(st, stIdx, onStChange) => (
              <div>
                <div className="mb-2">
                  <label className="lbl">{locale === "ar" ? "رقم الخطوة" : "Step Number"}</label>
                  <input
                    type="number"
                    className="inp"
                    style={{ width: "120px" }}
                    value={st.stepNumber || stIdx + 1}
                    onChange={(e) => onStChange({ ...st, stepNumber: parseInt(e.target.value) || stIdx + 1 }, `supportSteps.${stIdx}.stepNumber`)}
                  />
                </div>
                <BilingualInput
                  label={locale === "ar" ? "عنوان الخطوة" : "Step Title"}
                  maxLength={SOLUTION_LIMITS.supportTitle}
                  enforceMaxLength={false}
                  fieldPath={`supportSteps.${stIdx}.title`}
                  fieldErrors={fieldErrors}
                  value={st.title}
                  onChange={(t) => onStChange({ ...st, title: t }, `supportSteps.${stIdx}.title`)}
                />
                <BilingualTextarea
                  label={locale === "ar" ? "شرح تفاصيل الخطوة" : "Step Description"}
                  maxLength={SOLUTION_LIMITS.supportDescription}
                  enforceMaxLength={false}
                  fieldPath={`supportSteps.${stIdx}.description`}
                  fieldErrors={fieldErrors}
                  value={st.description}
                  onChange={(d) => onStChange({ ...st, description: d }, `supportSteps.${stIdx}.description`)}
                />
              </div>
            )}
          />
        </SectionCard>
      )}
    </EditorLayout>
  );
}
