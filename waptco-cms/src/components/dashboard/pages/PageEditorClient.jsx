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
import { usePageHome, useUpdatePageHome } from "@/hooks/usePagesHome";
import { useI18n } from "@/hooks/useI18n";
import { toast } from "react-hot-toast";
import {
  missingArabicPaths,
  normalizePageContent,
  PAGE_SCHEMAS,
} from "./pageSchemas";

export default function PageEditorClient() {
  const params = useParams();
  const router = useRouter();
  const { locale } = useI18n();
  const pageKey = params?.id || "home";

  const { data: pageData, isLoading } = usePageHome(pageKey);
  const updatePage = useUpdatePageHome();

  const [content, setContent] = useState(null);
  const [initialContent, setInitialContent] = useState(null);
  const [imageFiles, setImageFiles] = useState({});
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (pageData?.content) {
      const cloned = normalizePageContent(
        pageKey,
        JSON.parse(JSON.stringify(pageData.content))
      );
      setContent(cloned);
      setInitialContent(JSON.parse(JSON.stringify(cloned)));
      setImageFiles({});
      setIsDirty(false);
    }
  }, [pageData, pageKey]);

  // Deep update helper
  const updateField = (path, value) => {
    setContent((prev) => {
      const copy = JSON.parse(JSON.stringify(prev || {}));
      let target = copy;
      for (let i = 0; i < path.length - 1; i++) {
        const seg = path[i];
        if (target[seg] == null || typeof target[seg] !== "object") {
          target[seg] = {};
        }
        target = target[seg];
      }
      target[path[path.length - 1]] = value;
      return copy;
    });
    setIsDirty(true);
  };

  const handleImageFileChange = (fieldPathStr, file) => {
    setImageFiles((prev) => {
      const next = { ...prev };
      if (file) {
        next[fieldPathStr] = file;
      } else {
        delete next[fieldPathStr];
      }
      return next;
    });
    setIsDirty(true);
  };

  const handleDiscard = () => {
    if (initialContent) {
      setContent(JSON.parse(JSON.stringify(initialContent)));
      setImageFiles({});
      setIsDirty(false);
      toast.success(locale === "ar" ? "تم التراجع عن التغييرات" : "Changes discarded");
    }
  };

  const handleSave = async () => {
    if (!content) return;
    setIsSaving(true);
    try {
      const payload = {
        lastUpdatedAt: pageData?.lastUpdatedAt || null,
        content,
      };
      await updatePage.mutateAsync({
        key: pageKey,
        payload,
        files: imageFiles,
      });
      setIsDirty(false);
      setImageFiles({});
    } catch (err) {
      // Error handled by hook
    } finally {
      setIsSaving(false);
    }
  };

  // Sections navigation structure
  const sectionsList = useMemo(() => {
    if (!pageData?.sections) return [];
    return pageData.sections.map((s, idx) => {
      const secContent = content?.[s.key] ?? s.content ?? {};
      const sectionSchema =
        PAGE_SCHEMAS[pageKey]?.[s.key] ||
        (s.sharedBlock && PAGE_SCHEMAS["shared-blocks"]?.[s.sharedBlock]) ||
        s.fields || {};
      const missingAr = missingArabicPaths(
        secContent,
        { kind: "object", fields: sectionSchema },
        `content.${s.key}`
      ).length;

      return {
        id: `sec-${s.key}`,
        key: s.key,
        title: s.name,
        missingAr,
      };
    });
  }, [pageData?.sections, content, pageKey]);

  const totalMissingAr = useMemo(() => {
    return sectionsList.reduce((acc, s) => acc + s.missingAr, 0);
  }, [sectionsList]);

  // Helper to format friendly labels
  const formatLabel = (key) => {
    return key
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (str) => str.toUpperCase())
      .trim();
  };

  // Render a specific field
  const renderField = (fKey, fieldSchema, fPath, fieldVal, pathStr) => {
    const kind = fieldSchema?.kind;
    const isLong =
      (fieldSchema?.max && fieldSchema?.max > 120) ||
      fKey.toLowerCase().includes("summary") ||
      fKey.toLowerCase().includes("desc") ||
      fKey.toLowerCase().includes("statement") ||
      fKey.toLowerCase().includes("intro") ||
      fKey.toLowerCase().includes("text") ||
      fKey.toLowerCase().includes("paragraph");

    // Case 1: Bilingual text
    if (kind === "text" || (fieldVal && typeof fieldVal === "object" && "en" in fieldVal && "ar" in fieldVal)) {
      const InputComponent = isLong ? BilingualTextarea : BilingualInput;
      return (
        <InputComponent
          key={fKey}
          label={formatLabel(fKey)}
          req={fieldSchema?.required}
          trackRequiredArabic
          maxLength={fieldSchema?.max}
          value={fieldVal || { en: "", ar: "" }}
          onChange={(val) => updateField(fPath, val)}
        />
      );
    }

    // Case 2: Image
    if (
      kind === "image" ||
      (typeof fieldVal === "string" &&
        (fKey.toLowerCase().includes("image") ||
          fKey.toLowerCase().includes("logo") ||
          fKey.toLowerCase().includes("banner") ||
          fKey.toLowerCase().includes("photo")))
    ) {
      return (
        <ImageUploadField
          key={fKey}
          label={formatLabel(fKey)}
          req={fieldSchema?.required}
          value={typeof fieldVal === "string" ? fieldVal : ""}
          onChange={(file) => handleImageFileChange(pathStr, file)}
          isLogo={fieldSchema?.groupLogo || fKey.toLowerCase().includes("logo")}
        />
      );
    }

    // Case 3: Button Link (object with label & link)
    if (
      (kind === "object" && fieldSchema?.fields?.link) ||
      (fieldVal && typeof fieldVal === "object" && "link" in fieldVal && "label" in fieldVal)
    ) {
      const linkVal = fieldVal || { label: { en: "", ar: "" }, link: "" };
      return (
        <div key={fKey} className="fld p-3 rounded-3" style={{ background: "rgba(10,25,63,0.02)", border: "1px solid var(--bd)" }}>
          <div className="fw-semibold small text-muted mb-2 text-uppercase">
            {formatLabel(fKey)} ({locale === "ar" ? "زر / رابط" : "Button Link"})
          </div>
          <BilingualInput
            label={locale === "ar" ? "نص الزر" : "Button Label"}
            req={fieldSchema?.fields?.label?.required}
            trackRequiredArabic
            maxLength={fieldSchema?.fields?.label?.max}
            value={linkVal.label || { en: "", ar: "" }}
            onChange={(label) => updateField([...fPath, "label"], label)}
          />
          <div className="mt-2">
            <label className="lbl">{locale === "ar" ? "رابط الوجهة" : "Target URL"}</label>
            <input
              type="text"
              className="inp"
              value={linkVal.link || ""}
              onChange={(e) => updateField([...fPath, "link"], e.target.value)}
              placeholder="/contact/ or https://..."
            />
          </div>
        </div>
      );
    }

    // Case 4: Repeating list of bilingual strings
    if (
      (kind === "array" && fieldSchema?.item?.kind === "text") ||
      (Array.isArray(fieldVal) && fieldVal.length > 0 && typeof fieldVal[0] === "object" && "en" in fieldVal[0])
    ) {
      const itemsVal = Array.isArray(fieldVal) ? fieldVal : [];
      return (
        <RepeatingList
          key={fKey}
          label={formatLabel(fKey)}
          items={itemsVal}
          requiredItem={fieldSchema?.item?.required}
          minItems={fieldSchema?.count ?? fieldSchema?.min ?? 0}
          maxItems={fieldSchema?.count ?? fieldSchema?.maxItems}
          onChange={(items) => updateField(fPath, items)}
        />
      );
    }

    // Case 5: Repeating group of objects
    if (
      (kind === "array" && (fieldSchema?.item?.kind === "object" || !fieldSchema?.item)) ||
      (Array.isArray(fieldVal) && fieldVal.length > 0 && typeof fieldVal[0] === "object")
    ) {
      const itemsVal = Array.isArray(fieldVal) ? fieldVal : [];
      const subFields = fieldSchema?.item?.fields || (itemsVal[0] ? Object.keys(itemsVal[0]) : {});

      return (
        <RepeatingGroup
          key={fKey}
          label={formatLabel(fKey)}
          items={itemsVal}
          minItems={fieldSchema?.count ?? fieldSchema?.min ?? 0}
          maxItems={fieldSchema?.count ?? fieldSchema?.maxItems}
          onChange={(items) => updateField(fPath, items)}
          onAdd={() => {
            const newObj = {};
            if (fieldSchema?.item?.fields) {
              Object.entries(fieldSchema.item.fields).forEach(([sk, sf]) => {
                newObj[sk] = sf.kind === "text" ? { en: "", ar: "" } : sf.kind === "boolean" ? false : "";
              });
            } else if (itemsVal[0]) {
              Object.keys(itemsVal[0]).forEach((k) => {
                newObj[k] = typeof itemsVal[0][k] === "object" ? { en: "", ar: "" } : "";
              });
            }
            updateField(fPath, [...itemsVal, newObj]);
          }}
          renderItem={(item, itemIdx, onItemChange) => {
            const itemKeys = fieldSchema?.item?.fields ? Object.keys(fieldSchema.item.fields) : Object.keys(item);
            return (
              <div className="d-flex flex-column gap-2">
                {itemKeys.map((subK) => {
                  const subVal = item[subK];
                  const subF = fieldSchema?.item?.fields?.[subK];

                  if (
                    subF?.kind === "text" ||
                    (subVal && typeof subVal === "object" && "en" in subVal)
                  ) {
                    return (
                      <BilingualInput
                        key={subK}
                        label={formatLabel(subK)}
                        req={subF?.required}
                        trackRequiredArabic
                        value={subVal || { en: "", ar: "" }}
                        onChange={(val) => onItemChange({ ...item, [subK]: val })}
                      />
                    );
                  }

                  if (subF?.kind === "boolean" || typeof subVal === "boolean") {
                    return (
                      <label key={subK} className="d-flex align-items-center gap-2 small fw-medium mt-1">
                        <input
                          type="checkbox"
                          checked={Boolean(subVal)}
                          onChange={(e) => onItemChange({ ...item, [subK]: e.target.checked })}
                        />
                        <span>{formatLabel(subK)}</span>
                      </label>
                    );
                  }

                  return (
                    <div key={subK} className="fld mb-2">
                      <label className="lbl">{formatLabel(subK)}</label>
                      <input
                        type="text"
                        className="inp"
                        value={typeof subVal === "string" ? subVal : ""}
                        onChange={(e) => onItemChange({ ...item, [subK]: e.target.value })}
                      />
                    </div>
                  );
                })}
              </div>
            );
          }}
        />
      );
    }

    // Case 6: Standard string / input
    if (typeof fieldVal === "string" || kind === "string") {
      return (
        <div key={fKey} className="fld">
          <label className="lbl">{formatLabel(fKey)}</label>
          <input
            type="text"
            className="inp"
            value={typeof fieldVal === "string" ? fieldVal : ""}
            onChange={(e) => updateField(fPath, e.target.value)}
          />
        </div>
      );
    }

    // Case 7: Simple boolean
    if (typeof fieldVal === "boolean" || kind === "boolean") {
      return (
        <label key={fKey} className="d-flex align-items-center gap-2 small fw-medium mb-3">
          <input
            type="checkbox"
            checked={Boolean(fieldVal)}
            onChange={(e) => updateField(fPath, e.target.checked)}
          />
          <span>{formatLabel(fKey)}</span>
        </label>
      );
    }

    return null;
  };

  if (isLoading || !content) {
    return (
      <div className="empty py-5">
        <ProtoIcon name="file" size={32} />
        <div className="mt-3">{locale === "ar" ? "جارٍ تحميل محرر الصفحة..." : "Loading page editor..."}</div>
      </div>
    );
  }

  return (
    <EditorLayout
      title={`${locale === "ar" ? "تعديل محتوى" : "Pages & Home —"} ${pageData?.name || pageKey}`}
      subtitle={`Fixed key: ${pageKey}${pageData?.path ? ` • Public route: ${pageData.path}` : " • Global blocks"}`}
      lastUpdatedAt={pageData?.updatedAt || pageData?.lastUpdatedAt}
      backUrl="/dashboard/pages"
      backLabel={locale === "ar" ? "العودة لقائمة الصفحات" : "Back to pages"}
      sections={sectionsList}
      missingArCount={totalMissingAr}
      isDirty={isDirty}
      isSaving={isSaving}
      onSave={handleSave}
      onDiscard={handleDiscard}
      extraHeaderActions={
        pageData?.path && (
          <a
            href={`https://gamal.inspire-sa.com/waptco${pageData.path}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn sm ghost"
            title="Preview on live site"
          >
            <ProtoIcon name="ext" size={14} />
            <span>{locale === "ar" ? "معاينة الصفحة" : "Preview page"}</span>
          </a>
        )
      }
    >
      {pageData?.sections?.map((sec, secIdx) => {
        const secContent = content[sec.key] || {};
        const secNav = sectionsList[secIdx];
        const knownSchema = PAGE_SCHEMAS[pageKey]?.[sec.key] || sec.fields || {};

        // Merge keys from schema and actual content
        const allFieldKeys = Array.from(
          new Set([...Object.keys(knownSchema), ...Object.keys(secContent)])
        );

        const isLinked = Boolean(sec.sharedBlock || sec.source);

        return (
          <SectionCard
            key={sec.key}
            id={`sec-${sec.key}`}
            num={secIdx + 1}
            title={sec.name}
            note={
              sec.sharedBlock
                ? `Shared component: ${sec.sharedBlock}`
                : sec.source
                ? `Fed from module: ${sec.source}`
                : `Key: ${sec.key}`
            }
            missingArCount={secNav?.missingAr || 0}
          >
            {/* If section is a shared block or external module source, show informative banner */}
            {sec.sharedBlock && (
              <div
                className="p-3 rounded-3 mb-3"
                style={{
                  background: "rgba(75, 190, 223, 0.08)",
                  border: "1px dashed var(--cyan)",
                }}
              >
                <div className="d-flex align-items-center gap-2 mb-1">
                  <ProtoIcon name="link" size={16} />
                  <strong style={{ color: "var(--navy)" }}>
                    {locale === "ar" ? "كتلة مشتركة موحدة" : "Shared Global Block"}
                  </strong>
                </div>
                <p className="text-muted small mb-2">
                  {locale === "ar"
                    ? `يتم سحب هذا القسم تلقائياً من الكتلة المشتركة (${sec.sharedBlock}). أي تعديل هناك ينعكس على هذه الصفحة وكافة الصفحات فوراً.`
                    : `This section is populated globally from the "${sec.sharedBlock}" shared block. Modifications made there reflect across all linked pages automatically.`}
                </p>
                <a
                  href="/dashboard/pages/shared-blocks"
                  className="btn sm outline"
                  style={{ display: "inline-flex" }}
                >
                  <ProtoIcon name="edit" size={13} />
                  <span>{locale === "ar" ? "تعديل الكتل المشتركة" : "Edit Shared Blocks"}</span>
                </a>
              </div>
            )}

            {sec.source && !sec.sharedBlock && (
              <div
                className="p-3 rounded-3 mb-3"
                style={{
                  background: "rgba(36, 70, 176, 0.06)",
                  border: "1px dashed var(--blue)",
                }}
              >
                <div className="d-flex align-items-center gap-2 mb-1">
                  <ProtoIcon name="refresh" size={16} />
                  <strong style={{ color: "var(--navy)" }}>
                    {locale === "ar" ? "محتوى ديناميكي مرتبط" : "Dynamic Linked Module"}
                  </strong>
                </div>
                <p className="text-muted small mb-2">
                  {locale === "ar"
                    ? `يتم تغذية محتوى هذا القسم ديناميكياً من وحدة (${sec.source}).`
                    : `This section is fed dynamically from the ${sec.source} module.`}
                </p>
                <a
                  href={`/dashboard/${sec.source}`}
                  className="btn sm outline"
                  style={{ display: "inline-flex" }}
                >
                  <span>{locale === "ar" ? "الانتقال إلى الوحدة" : `Go to ${sec.source}`}</span>
                </a>
              </div>
            )}

            {/* Render editable fields */}
            {allFieldKeys.map((fKey) => {
              const fieldSchema = knownSchema[fKey];
              const fieldVal = secContent[fKey];
              const fPath = [sec.key, fKey];
              const pathStr = `content.${sec.key}.${fKey}`;

              return renderField(fKey, fieldSchema, fPath, fieldVal, pathStr);
            })}
          </SectionCard>
        );
      })}
    </EditorLayout>
  );
}
