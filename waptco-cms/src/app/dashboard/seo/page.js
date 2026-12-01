"use client";

import React from "react";
import Link from "next/link";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useSeoPages, countMissingSeoArabic, getSeoPagePath } from "@/hooks/useSeo";
import { useI18n } from "@/hooks/useI18n";
import LastUpdated from "@/components/shared/LastUpdated";

export default function SeoListPage() {
  const { locale } = useI18n();
  const { data, isLoading } = useSeoPages();

  const pages = data?.data || [];

  return (
    <div className="seo-page">
      {/* Page Header */}
      <div className="ph">
        <div>
          <h1>{locale === "ar" ? "تهيئة محركات البحث (SEO)" : "SEO"}</h1>
          <p>
            {locale === "ar"
              ? "نصوص البحث والمشاركة الاجتماعية لكل صفحة، باللغتين الإنجليزية والعربية. تضاف \" | WAPTCO\" تلقائياً إلى كل عنوان."
              : 'Search and social-share text for each page, in English and Arabic. " | WAPTCO" is added to every title automatically.'}
          </p>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="card">
        <div className="tbl-wrap">
          {isLoading ? (
            <div className="empty">{locale === "ar" ? "جارٍ التحميل..." : "Loading SEO data..."}</div>
          ) : pages.length === 0 ? (
            <div className="empty">{locale === "ar" ? "لا توجد نتائج" : "No SEO records found"}</div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>{locale === "ar" ? "الصفحة" : "Page"}</th>
                  <th>{locale === "ar" ? "عنوان البحث (EN) — كما يظهر" : "Meta title (EN) — as shown"}</th>
                  <th>{locale === "ar" ? "الوصف (EN)" : "Meta description (EN)"}</th>
                  <th>{locale === "ar" ? "صورة المشاركة" : "Share image"}</th>
                  <th>{locale === "ar" ? "العربية" : "Arabic"}</th>
                  <th>{locale === "ar" ? "آخر تعديل" : "Last Updated"}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pages.map((p) => {
                  const pageKey = p.key;
                  const pageName = p.name || pageKey;
                  const pathUrl = getSeoPagePath(p, "en");
                  const metaTitleEn = p.metaTitle?.en || "";
                  const fullTitleDisplay = metaTitleEn ? `${metaTitleEn} | WAPTCO` : "";
                  const fullTitleLength = fullTitleDisplay.length;
                  const metaDescEn = p.metaDescription?.en || "";
                  const hasOwnImage = Boolean(p.image);
                  const missingAr =
                    p.metaTitle || p.metaDescription
                      ? countMissingSeoArabic(p)
                      : (p.missingArabic ?? 0);

                  return (
                    <tr key={pageKey} className="click">
                      <td>
                        <Link href={`/dashboard/seo/${pageKey}`} className="text-decoration-none">
                          <b>{pageName}</b>
                          <div className="small muted">{pathUrl}</div>
                        </Link>
                      </td>
                      <td>
                        {metaTitleEn ? (
                          <>
                            {metaTitleEn}
                            <span className="muted"> | WAPTCO</span>{" "}
                            <span className="small muted">({fullTitleLength})</span>
                          </>
                        ) : (
                          <span className="badge err">Not set</span>
                        )}
                      </td>
                      <td className="small muted" style={{ maxWidth: "340px" }}>
                        {metaDescEn || "—"}
                      </td>
                      <td>
                        {hasOwnImage ? (
                          <span className="badge ok">Own image</span>
                        ) : (
                          <span className="badge">Default</span>
                        )}
                      </td>
                      <td>
                        {missingAr > 0 ? (
                          <span className="badge warn">
                            {missingAr} {locale === "ar" ? "ناقص" : "missing"}
                          </span>
                        ) : (
                          <span className="badge ok">
                            {locale === "ar" ? "مكتمل" : "Complete"}
                          </span>
                        )}
                      </td>
                      <td><LastUpdated value={p.updatedAt} compact /></td>
                      <td className="act">
                        <Link
                          href={`/dashboard/seo/${pageKey}`}
                          className="ib"
                          aria-label={`Edit SEO for ${pageName}`}
                        >
                          <ProtoIcon name="edit" size={16} />
                        </Link>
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
