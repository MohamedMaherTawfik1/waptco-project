"use client";

import React from "react";
import Link from "next/link";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useIndustries } from "@/hooks/useIndustries";
import { useI18n } from "@/hooks/useI18n";
import { resolveUploadUrl } from "@/utils/publicPath";
import LastUpdated from "@/components/shared/LastUpdated";

export default function IndustriesListPage() {
  const { locale } = useI18n();
  const { data, isLoading } = useIndustries();

  const industries = data?.data || [];

  return (
    <div className="industries-list-page">
      {/* Page Header */}
      <div className="ph">
        <div>
          <h1>{locale === "ar" ? "القطاعات والتطبيقات" : "Industries & Applications"}</h1>
          <p>
            {locale === "ar"
              ? "مجالات التطبيق الثلاثة. سجلات ثابتة — تعديل فقط. تُستخدم في صفحة القطاعات وعلامات تبويب الصفحة الرئيسية."
              : "The three application areas. Fixed records — edit only. Used on the Industries page and the Home tabs."}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="empty py-5">
          <ProtoIcon name="factory" size={32} />
          <div className="mt-3">{locale === "ar" ? "جارٍ تحميل القطاعات..." : "Loading industries..."}</div>
        </div>
      ) : (
        <div className="cards3">
          {industries.map((ind, idx) => {
            const num = String(idx + 1).padStart(2, "0");
            const name = ind.name?.[locale] || ind.name?.en || ind.title?.en || ind.key;
            const desc = ind.shortDescription?.[locale] || ind.shortDescription?.en || ind.intro?.en || "";
            const missingAr = ind.missingArabicCount || ind.missingArabic || 0;
            const imgSrc = ind.image ? resolveUploadUrl(ind.image) : null;
            const filename = ind.image || `${ind.key}.webp`;

            const bulletsCount = ind.bullets?.length || 3;
            const highlightsCount = ind.highlights?.length ?? (idx === 0 ? 1 : idx === 1 ? 2 : 0);
            const extraText = `${bulletsCount} bullets · ${highlightsCount} highlight${highlightsCount === 1 ? "" : "s"}`;

            return (
              <div key={ind.key} className="card rcard">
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
                  <div className="small mt-2"><LastUpdated value={ind.updatedAt} compact /></div>
                </div>

                <div className="f">
                  {missingAr > 0 ? (
                    <span className="badge warn">{missingAr} AR missing</span>
                  ) : (
                    <span className="badge ok">EN + AR</span>
                  )}
                  <span style={{ flex: 1 }} />
                  <Link href={`/dashboard/industries/${ind.key}`} className="btn sm">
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
