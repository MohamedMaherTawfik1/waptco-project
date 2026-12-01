"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import ProtoIcon from "@/components/common/ProtoIcon";
import EditorLayout from "@/components/editor/EditorLayout";
import SectionCard from "@/components/editor/SectionCard";
import BilingualInput from "@/components/editor/BilingualInput";
import RepeatingList from "@/components/editor/RepeatingList";
import {
  AVAILABILITY_OPTIONS,
  useChemicalCatalogueNextOrder,
  useCreateChemicalRow,
  useUpdateChemicalRow,
} from "@/hooks/useChemicalCatalogue";
import { useI18n } from "@/hooks/useI18n";
import { toast } from "react-hot-toast";

export default function ChemicalFormPage({ initialData = null, isNew = false }) {
  const router = useRouter();
  const { locale } = useI18n();
  const { data: nextOrder = 1 } = useChemicalCatalogueNextOrder();
  const createRow = useCreateChemicalRow();
  const updateRow = useUpdateChemicalRow();

  const [category, setCategory] = useState({ en: "", ar: "" });
  const [families, setFamilies] = useState([{ en: "", ar: "" }]);
  const [availability, setAvailability] = useState("On enquiry");
  const [order, setOrder] = useState(1);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (initialData) {
      setCategory({
        en: initialData.category?.en || "",
        ar: initialData.category?.ar || "",
      });
      setFamilies(
        initialData.families && initialData.families.length > 0
          ? initialData.families.map((f) => ({ en: f.en || "", ar: f.ar || "" }))
          : [{ en: "", ar: "" }]
      );
      setAvailability(
        typeof initialData.availability === "object"
          ? initialData.availability.code || "On enquiry"
          : initialData.availability || "On enquiry"
      );
      setOrder(initialData.order || 1);
      setIsDirty(false);
    } else if (isNew) {
      setOrder(nextOrder);
    }
  }, [initialData, isNew, nextOrder]);

  const handleDiscard = () => {
    if (initialData) {
      setCategory({ en: initialData.category?.en || "", ar: initialData.category?.ar || "" });
      setFamilies(initialData.families || [{ en: "", ar: "" }]);
      setAvailability(
        typeof initialData.availability === "object"
          ? initialData.availability.code || "On enquiry"
          : initialData.availability || "On enquiry"
      );
      setOrder(initialData.order || 1);
      setIsDirty(false);
    } else {
      router.push("/dashboard/chemical-catalogue");
    }
  };

  const handleSave = async () => {
    if (!category.en.trim()) {
      toast.error(locale === "ar" ? "يرجى إدخال اسم الفئة بالإنجليزية" : "English category name is required");
      return;
    }
    if (!category.ar.trim()) {
      toast.error(locale === "ar" ? "يرجى إدخال اسم الفئة بالعربية" : "Arabic category name is required");
      return;
    }

    const validFamilies = families
      .map((f) => ({ en: f.en.trim(), ar: f.ar.trim() }))
      .filter((f) => f.en || f.ar);

    if (validFamilies.length === 0) {
      toast.error(locale === "ar" ? "يجب إضافة عائلة كيميائية واحدة على الأقل" : "At least one product family is required");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        category,
        families: validFamilies,
        availability,
        order: Number(order) || 1,
      };

      if (isNew) {
        await createRow.mutateAsync(payload);
      } else {
        await updateRow.mutateAsync({ id: initialData.id, payload });
      }

      setIsDirty(false);
      router.push("/dashboard/chemical-catalogue");
    } catch (e) {
      // Handled in hook
    } finally {
      setIsSaving(false);
    }
  };

  const sectionsList = useMemo(() => [
    { id: "sec-cat", title: locale === "ar" ? "الفئة الكيميائية" : "Category Details", missingAr: !category.ar ? 1 : 0 },
    { id: "sec-fam", title: locale === "ar" ? "العائلات الكيميائية" : "Product Families", missingAr: families.filter(f => f.en && !f.ar).length },
    { id: "sec-pub", title: locale === "ar" ? "التوافر والترتيب" : "Availability & Order", missingAr: 0 },
  ], [category, families, locale]);

  const missingArCount = useMemo(() => {
    let count = 0;
    if (category.en && !category.ar) count++;
    families.forEach((f) => {
      if (f.en && !f.ar) count++;
    });
    return count;
  }, [category, families]);

  return (
    <EditorLayout
      title={
        isNew
          ? locale === "ar" ? "إضافة فئة كيميائية جديدة" : "Add Chemical Catalogue Item"
          : `${locale === "ar" ? "تعديل فئة" : "Chemical Category —"} ${category.en || "Item"}`
      }
      lastUpdatedAt={initialData?.updatedAt}
      subtitle={
        isNew
          ? locale === "ar" ? "إضافة فئة وعائلات كيميائية لكتالوج الكيماويات" : "Create a new category and product families for Solutions"
          : `Item ID: ${initialData?.id} • Order #${order}`
      }
      backUrl="/dashboard/chemical-catalogue"
      backLabel={locale === "ar" ? "العودة للكتالوج" : "Back to catalogue"}
      sections={sectionsList}
      missingArCount={missingArCount}
      isDirty={isDirty}
      isSaving={isSaving}
      onSave={handleSave}
      onDiscard={handleDiscard}
    >
      {/* Section 1: Category */}
      <SectionCard
        id="sec-cat"
        num={1}
        title={locale === "ar" ? "اسم الفئة الكيميائية" : "Chemical Category Name"}
        note="Primary heading displayed in the chemical solutions table"
        missingArCount={category.en && !category.ar ? 1 : 0}
      >
        <BilingualInput
          label={locale === "ar" ? "اسم الفئة" : "Category Name"}
          req
          placeholderEn="e.g. Reverse Osmosis (RO) Chemicals"
          placeholderAr="مثال: كيماويات التناضح العكسي (RO)"
          value={category}
          onChange={(val) => {
            setCategory(val);
            setIsDirty(true);
          }}
        />
      </SectionCard>

      {/* Section 2: Product Families */}
      <SectionCard
        id="sec-fam"
        num={2}
        title={locale === "ar" ? "العائلات الكيميائية والمنتجات" : "Product Families"}
        note="List of specific chemical types or formulations belonging to this category"
        missingArCount={families.filter(f => f.en && !f.ar).length}
      >
        <RepeatingList
          label={locale === "ar" ? "العائلات الكيميائية" : "Families List"}
          items={families}
          minItems={1}
          onChange={(items) => {
            setFamilies(items);
            setIsDirty(true);
          }}
          addButtonLabel={locale === "ar" ? "+ إضافة عائلة كيميائية" : "+ Add chemical family"}
          placeholderEn="e.g. Antiscalants, Biocides, Cleaners"
          placeholderAr="مثال: مانعات الترسيب، مبيدات حيوية، منظفات"
        />
      </SectionCard>

      {/* Section 3: Availability & Order */}
      <SectionCard
        id="sec-pub"
        num={3}
        title={locale === "ar" ? "حالة التوافر والترتيب" : "Availability & Display Order"}
        note="Stock status badge and numerical sort position"
      >
        <div className="row g-3">
          <div className="col-md-6">
            <div className="fld">
              <label className="lbl">{locale === "ar" ? "حالة التوافر" : "Availability Status"}</label>
              <select
                className="inp"
                value={availability}
                onChange={(e) => {
                  setAvailability(e.target.value);
                  setIsDirty(true);
                }}
              >
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {locale === "ar" ? opt.ar : opt.en} ({opt.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="col-md-6">
            <div className="fld">
              <label className="lbl">{locale === "ar" ? "رقم الترتيب" : "Display Order"}</label>
              <input
                type="number"
                className="inp"
                min={1}
                value={order}
                onChange={(e) => {
                  setOrder(parseInt(e.target.value) || 1);
                  setIsDirty(true);
                }}
              />
            </div>
          </div>
        </div>
      </SectionCard>
    </EditorLayout>
  );
}
