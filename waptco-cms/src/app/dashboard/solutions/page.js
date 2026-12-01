"use client";

import React from "react";
import Link from "next/link";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useSolutions } from "@/hooks/useSolutions";
import { useI18n } from "@/hooks/useI18n";
import { resolveUploadUrl } from "@/utils/publicPath";
import LastUpdated from "@/components/shared/LastUpdated";

export default function SolutionsListPage() {
  const { locale } = useI18n();
  const { data, isLoading } = useSolutions();

  const solutions = data?.data || [];

  return (
    <div className="solutions-list-page">
      {/* Page Header */}
      <div className="ph">
        <div>
          <h1>{locale === "ar" ? "الحلول" : "Solutions"}</h1>
          <p>
            {locale === "ar"
              ? "مجالات حلول WAPTCO الثلاثة. سجلات ثابتة — تعديل فقط. تُستخدم في صفحة الحلول والصفحة الرئيسية والقائمة والتذييل."
              : 'The three WAPTCO solution areas. Fixed records — edit only. Used on the Solutions page, Home "Core Areas", the menu and the footer.'}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="empty py-5">
          <ProtoIcon name="layers" size={32} />
          <div className="mt-3">{locale === "ar" ? "جارٍ تحميل الحلول..." : "Loading solutions..."}</div>
        </div>
      ) : (
        <div className="cards3">
          {solutions.map((sol, idx) => {
            const num = String(idx + 1).padStart(2, "0");
            const name = sol.name?.[locale] || sol.name?.en || sol.title?.en || sol.key;
            const desc = sol.shortDescription?.[locale] || sol.shortDescription?.en || sol.intro?.en || "";
            const missingAr = sol.missingArabicCount || sol.missingArabic || 0;
            const imgSrc = sol.imageUrl ? resolveUploadUrl(sol.imageUrl) : null;
            const filename = sol.image || sol.imageUrl?.split("/").pop() || `${sol.key}.webp`;

            // Extra summary line
            let extraText = "";
            if (sol.key === "technologies" || idx === 0) {
              const count = sol.technologies?.length || 4;
              extraText = `${count} technologies list`;
            } else if (sol.key === "chemicals" || idx === 1) {
              const count = sol.categories?.length || 4;
              extraText = `${count} product categories`;
            } else {
              const count = sol.steps?.length || 3;
              extraText = `${count} support steps`;
            }

            return (
              <div key={sol.key} className="card rcard">
                <div className="thumb">
                  {imgSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imgSrc} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    <ProtoIcon name="image" size={28} />
                  )}
                  <span className="fn">{filename}</span>
                </div>

                <div className="b">
                  <span className="badge" style={{ alignSelf: "flex-start" }}>
                    {num} / 03
                  </span>
                  <h3>{name}</h3>
                  <p>{desc}</p>
                  <div className="small muted">{extraText}</div>
                  <div className="small mt-2"><LastUpdated value={sol.updatedAt} compact /></div>
                </div>

                <div className="f">
                  {missingAr > 0 ? (
                    <span className="badge warn">{missingAr} AR missing</span>
                  ) : (
                    <span className="badge ok">EN + AR</span>
                  )}
                  <span style={{ flex: 1 }} />
                  <Link href={`/dashboard/solutions/${sol.key}`} className="btn sm">
                    <ProtoIcon name="edit" size={15} />
                    <span>{locale === "ar" ? "تعديل" : "Edit"}</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
