"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ProtoIcon from "@/components/common/ProtoIcon";
import { usePagesHome } from "@/hooks/usePagesHome";
import { useI18n } from "@/hooks/useI18n";
import LastUpdated from "@/components/shared/LastUpdated";

export default function PagesListPage() {
  const router = useRouter();
  const { locale } = useI18n();
  const { data, isLoading } = usePagesHome();

  const pages = data?.data || [];

  return (
    <div className="pages-list-page">
      {/* Page Header */}
      <div className="ph">
        <div>
          <h1>{locale === "ar" ? "الصفحات والرئيسية" : "Pages & Home"}</h1>
          <p>
            {locale === "ar"
              ? "تعديل المحتوى الثابت لكل صفحة من صفحات الموقع. لا يمكن إعادة ترتيب الأقسام أو إخفاؤها."
              : "Edit the fixed content of each website page. Sections can’t be reordered or hidden."}
          </p>
        </div>
      </div>

      {/* Pages Card Table */}
      <div className="card">
        <div className="tbl-wrap">
          {isLoading ? (
            <div className="empty">
              {locale === "ar" ? "جارٍ تحميل الصفحات..." : "Loading pages..."}
            </div>
          ) : pages.length === 0 ? (
            <div className="empty">
              {locale === "ar" ? "لا توجد صفحات" : "No pages found"}
            </div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>{locale === "ar" ? "الصفحة" : "Page"}</th>
                  <th>{locale === "ar" ? "الرابط" : "URL"}</th>
                  <th>{locale === "ar" ? "الأقسام" : "Sections"}</th>
                  <th>{locale === "ar" ? "العربية" : "Arabic"}</th>
                  <th>{locale === "ar" ? "آخر تعديل" : "Last Updated"}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pages.map((p) => {
                  const isShared = p.key === "shared" || p.isShared;
                  const missingAr = p.missingArabic ?? 0;
                  const urlDisplay = isShared ? "—" : `/en${p.path || (p.key === "home" ? "/" : `/${p.key}/`)}`;
                  const sectionsCount = p.sectionsCount || (p.sections ? p.sections.length : (p.key === "home" ? 9 : isShared ? 2 : 6));
                  const lastUpdatedDisplay = p.updatedAt || p.lastUpdatedAt;

                  const editHref = `/dashboard/pages/${p.key}`;

                  return (
                    <tr
                      key={p.key}
                      className="click"
                      onClick={(event) => {
                        if (event.target.closest("a, button")) return;
                        router.push(editHref);
                      }}
                    >
                      <td>
                        <Link href={editHref} className="text-decoration-none">
                          <b>{p.name}</b>
                        </Link>
                        {isShared && (
                          <div className="small muted">
                            Reused blocks: Contact CTA, Discuss Your Application
                          </div>
                        )}
                      </td>
                      <td className="muted">{urlDisplay}</td>
                      <td>{sectionsCount}</td>
                      <td>
                        {missingAr > 0 ? (
                          <span className="badge warn">{missingAr} missing</span>
                        ) : (
                          <span className="badge ok">Complete</span>
                        )}
                      </td>
                      <td className="muted"><LastUpdated value={lastUpdatedDisplay} compact /></td>
                      <td className="act">
                        <Link href={editHref} className="btn sm">
                          <ProtoIcon name="edit" size={15} />
                          <span>{locale === "ar" ? "تعديل" : "Edit"}</span>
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
