"use client";

import React from "react";
import Link from "next/link";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useChemicalCatalogue, useDeleteChemicalRow } from "@/hooks/useChemicalCatalogue";
import { useI18n } from "@/hooks/useI18n";
import { confirmAction } from "@/utils/confirm";
import LastUpdated from "@/components/shared/LastUpdated";

export default function ChemicalCatalogueListPage() {
  const { locale } = useI18n();
  const { data, isLoading } = useChemicalCatalogue();
  const deleteRow = useDeleteChemicalRow();

  const rows = [...(data?.data || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
  const meta = data?.meta || {};

  const handleDelete = (row) => {
    confirmAction({
      title: locale === "ar" ? "حذف فئة الكيماويات" : "Delete chemical row",
      message:
        locale === "ar"
          ? `هل أنت متأكد من رغبتك في حذف "${row.category?.[locale] || row.category?.en}"؟`
          : `Are you sure you want to delete "${row.category?.en}"?`,
      confirmLabel: locale === "ar" ? "حذف" : "Delete",
      isDestructive: true,
      onConfirm: async () => {
        await deleteRow.mutateAsync(row.id);
      },
    });
  };

  const updatedMonthEn = meta.updatedMonth?.en || "Oct 2026";
  const updatedMonthAr = meta.updatedMonth?.ar || "أكتوبر 2026";

  return (
    <div className="chemical-catalogue-page">
      {/* Page Header */}
      <div className="ph">
        <div>
          <h1>{locale === "ar" ? "كتالوج الكيماويات" : "Chemical Catalogue"}</h1>
          <p>
            {locale === "ar"
              ? "صفوف جدول الكتالوج في صفحة الحلول."
              : "Rows of the catalogue table on the Solutions page."}
          </p>
        </div>

        <div className="sp" />

        <Link href="/dashboard/chemical-catalogue/new" className="btn pri text-decoration-none">
          <ProtoIcon name="plus" size={16} />
          <span>{locale === "ar" ? "إضافة صف" : "Add row"}</span>
        </Link>
      </div>

      {/* Main Table Card */}
      <div className="card">
        <div className="small muted" style={{ padding: "16px 20px 8px 20px" }}>
          {locale === "ar"
            ? `يظهر على الموقع بصيغة "Updated: ${updatedMonthEn}" / "آخر تحديث: ${updatedMonthAr}" — يتم ضبطه تلقائياً عند إضافة صف أو تعديله أو حذفه.`
            : `Shown on the website as "Updated: ${updatedMonthEn}" / "آخر تحديث: ${updatedMonthAr}" — set automatically when a row is added, edited or deleted.`}
        </div>

        <div className="tbl-wrap">
          {isLoading ? (
            <div className="empty">
              {locale === "ar" ? "جارٍ التحميل..." : "Loading chemical catalogue..."}
            </div>
          ) : rows.length === 0 ? (
            <div className="empty">
              {locale === "ar" ? "لا توجد عناصر" : "No chemical catalogue items found"}
            </div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: "40px" }}>#</th>
                  <th>{locale === "ar" ? "الفئة" : "Category"}</th>
                  <th>{locale === "ar" ? "العائلات الكيميائية" : "Chemical families"}</th>
                  <th>{locale === "ar" ? "التوافر" : "Availability"}</th>
                  <th>{locale === "ar" ? "العربية" : "Arabic"}</th>
                  <th>{locale === "ar" ? "آخر تعديل" : "Last Updated"}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const availCode = typeof r.availability === "object" ? r.availability.code : r.availability;
                  const availAr =
                    availCode === "In stock"
                      ? "متوفر"
                      : availCode === "Custom"
                      ? "حسب الطلب"
                      : "عند الطلب";
                  const availBadgeClass =
                    availCode === "In stock"
                      ? "badge ok"
                      : availCode === "Custom"
                      ? "badge blue"
                      : "badge";

                  const familiesList = (r.families || []).map((f) => f.en || f).join(", ");
                  const missingAr =
                    (!r.category?.ar ? 1 : 0) +
                    (r.families?.some((f) => !f.ar) ? 1 : 0);

                  return (
                    <tr key={r.id} className="click">
                      <td className="muted">{i + 1}</td>
                      <td>
                        <Link href={`/dashboard/chemical-catalogue/edit/?id=${encodeURIComponent(r.id)}`} className="text-decoration-none">
                          <b>{r.category?.en}</b>
                        </Link>
                      </td>
                      <td className="small">{familiesList}</td>
                      <td>
                        <span className={availBadgeClass}>{availCode || "On enquiry"}</span>
                        <div className="small muted ar" style={{ marginTop: "2px" }}>
                          {availAr}
                        </div>
                      </td>
                      <td>
                        {missingAr > 0 ? (
                          <span className="badge warn">{missingAr} missing</span>
                        ) : (
                          <span className="badge ok">Complete</span>
                        )}
                      </td>
                      <td><LastUpdated value={r.updatedAt} compact /></td>
                      <td className="act">
                        <div className="d-inline-flex align-items-center gap-1">
                          <Link
                            href={`/dashboard/chemical-catalogue/edit/?id=${encodeURIComponent(r.id)}`}
                            className="ib"
                            aria-label="Edit"
                          >
                            <ProtoIcon name="edit" size={16} />
                          </Link>
                          <button
                            type="button"
                            className="ib text-danger"
                            onClick={() => handleDelete(r)}
                            aria-label="Delete"
                          >
                            <ProtoIcon name="trash" size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
