"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useDashboardData } from "@/hooks/useDashboard";
import { getEnquiryDetailUrl } from "@/hooks/useEnquiries";
import { useI18n } from "@/hooks/useI18n";
import { formatDate } from "@/utils/formatters";
import LastUpdated from "@/components/shared/LastUpdated";

export default function DashboardPage() {
  const router = useRouter();
  const { locale } = useI18n();
  const { data, isLoading, error } = useDashboardData();

  const cards = data?.cards || {
    newEnquiries: 0,
    enquiriesLast30Days: 0,
    enquiriesSince: null,
    publishedResources: 0,
    resourcesWithoutEnglishFile: 0,
    publishedPartners: 0,
    technologyCategories: 0,
  };

  const latestEnquiries = data?.latestEnquiries || [];
  const recentActivity = data?.recentActivity || [];

  const arabicModules = useMemo(() => {
    const raw = data?.arabic || {};
    return [
      { key: "pagesHome", titleEn: "Pages & Home", titleAr: "الصفحات والرئيسية", href: "/dashboard/pages", missing: raw.pagesHome?.missing ?? 0 },
      { key: "solutions", titleEn: "Solutions", titleAr: "الحلول والتقنيات", href: "/dashboard/solutions", missing: raw.solutions?.missing ?? 0 },
      { key: "industriesApplications", titleEn: "Industries & Applications", titleAr: "القطاعات والتطبيقات", href: "/dashboard/industries", missing: raw.industriesApplications?.missing ?? 0 },
      { key: "chemicalCatalogue", titleEn: "Chemical Catalogue", titleAr: "كتالوج الكيماويات", href: "/dashboard/chemical-catalogue", missing: raw.chemicalCatalogue?.missing ?? 0 },
      { key: "partnersTechnologies", titleEn: "Partners & Technologies", titleAr: "الشركاء والتقنيات", href: "/dashboard/partners", missing: raw.partnersTechnologies?.missing ?? 0 },
      { key: "resources", titleEn: "Resources", titleAr: "الموارد والملفات", href: "/dashboard/resources", missing: raw.resources?.missing ?? 0 },
      { key: "seo", titleEn: "SEO", titleAr: "تهيئة محركات البحث", href: "/dashboard/seo", missing: raw.seo?.missing ?? 0 },
      { key: "settings", titleEn: "Settings", titleAr: "الإعدادات العامة", href: "/dashboard/settings", missing: raw.settings?.missing ?? 0 },
    ];
  }, [data?.arabic]);

  return (
    <div className="dashboard-overview">
      {/* Page Header */}
      <div className="ph">
        <div>
          <h1>{locale === "ar" ? "أهلاً بك مجدداً" : "Welcome back"}</h1>
          <p>
            {locale === "ar"
              ? "نظرة عامة على محتوى موقع WAPTCO والاستفسارات الواردة."
              : "Overview of the WAPTCO website content and incoming enquiries."}
          </p>
        </div>
      </div>

      {error && (
        <div className="badge err mb-3 p-3 w-100 d-flex align-items-center gap-2">
          <ProtoIcon name="alert" size={16} />
          <span>{error.message || "Failed to load dashboard metrics. Check API connection."}</span>
        </div>
      )}

      {/* 4 KPIs Grid */}
      <div className="kpis">
        <Link className="card kpi" href="/dashboard/enquiries" style={{ color: "inherit", textDecoration: "none" }}>
          <div className="k">
            <ProtoIcon name="inbox" size={16} />
            <span>{locale === "ar" ? "استفسارات جديدة" : "New enquiries"}</span>
          </div>
          <div className="v">{isLoading ? "—" : cards.newEnquiries ?? 0}</div>
          <div className="d">{locale === "ar" ? "في انتظار المراجعة" : "Waiting for review"}</div>
        </Link>

        <Link className="card kpi" href="/dashboard/enquiries" style={{ color: "inherit", textDecoration: "none" }}>
          <div className="k">
            <ProtoIcon name="mail" size={16} />
            <span>{locale === "ar" ? "الاستفسارات (آخر 30 يوم)" : "Enquiries (last 30 days)"}</span>
          </div>
          <div className="v">{isLoading ? "—" : cards.enquiriesLast30Days ?? 0}</div>
          <div className="d">
            {locale === "ar"
              ? `منذ ${cards.enquiriesSince ? formatDate(cards.enquiriesSince) : "24 Oct 2026"} • بتوقيت السعودية`
              : `Since ${cards.enquiriesSince ? formatDate(cards.enquiriesSince) : "24 Oct 2026"} · KSA time`}
          </div>
        </Link>

        <Link className="card kpi" href="/dashboard/resources" style={{ color: "inherit", textDecoration: "none" }}>
          <div className="k">
            <ProtoIcon name="folder" size={16} />
            <span>{locale === "ar" ? "الموارد المنشورة" : "Published resources"}</span>
          </div>
          <div className="v">{isLoading ? "—" : cards.publishedResources ?? 0}</div>
          <div className="d">
            {cards.resourcesWithoutEnglishFile ?? 0}{" "}
            {locale === "ar" ? "بدون ملف مرفق بعد" : "without a file yet"}
          </div>
        </Link>

        <Link className="card kpi" href="/dashboard/partners" style={{ color: "inherit", textDecoration: "none" }}>
          <div className="k">
            <ProtoIcon name="link" size={16} />
            <span>{locale === "ar" ? "الشركاء المنشورون" : "Published partners"}</span>
          </div>
          <div className="v">{isLoading ? "—" : cards.publishedPartners ?? 0}</div>
          <div className="d">
            {cards.technologyCategories ?? 4}{" "}
            {locale === "ar" ? "فئات التقنيات" : "technology categories"}
          </div>
        </Link>
      </div>

      {/* 2-Column Grid */}
      <div className="grid2">
        {/* Latest Enquiries */}
        <div className="card">
          <div className="card-h">
            <h2>{locale === "ar" ? "أحدث الاستفسارات" : "Latest enquiries"}</h2>
            <span className="sp" />
            <Link href="/dashboard/enquiries" className="small fw-semibold text-decoration-none">
              {locale === "ar" ? "عرض الكل ←" : "View all →"}
            </Link>
          </div>

          <div className="tbl-wrap">
            {latestEnquiries.length === 0 ? (
              <div className="empty">
                {isLoading
                  ? (locale === "ar" ? "جارٍ التحميل..." : "Loading enquiries...")
                  : (locale === "ar" ? "لا توجد استفسارات بعد" : "No enquiries yet")}
              </div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>{locale === "ar" ? "التاريخ" : "Date"}</th>
                    <th>{locale === "ar" ? "آخر تعديل" : "Last Updated"}</th>
                    <th>{locale === "ar" ? "الاسم" : "Name"}</th>
                    <th>{locale === "ar" ? "المنظمة" : "Organisation"}</th>
                    <th>{locale === "ar" ? "النوع" : "Type"}</th>
                    <th>{locale === "ar" ? "الحالة" : "Status"}</th>
                  </tr>
                </thead>
                <tbody>
                  {latestEnquiries.map((enq) => {
                    const status = enq.status || "New";
                    const badgeClass =
                      status === "New"
                        ? "badge blue"
                        : status === "Reviewed"
                        ? "badge cy"
                        : "badge";
                    return (
                      <tr
                        key={enq.reference || enq.id}
                        className="click"
                        onClick={() => router.push(getEnquiryDetailUrl(enq.reference || enq.id))}
                      >
                        <td className="muted">{formatDate(enq.receivedAt || enq.createdAt)}</td>
                        <td><LastUpdated value={enq.updatedAt} compact /></td>
                        <td>
                          <b>{enq.fullName}</b>
                        </td>
                        <td>{enq.organisation || enq.company || "—"}</td>
                        <td>{typeof enq.typeName === "object" ? enq.typeName[locale] || enq.typeName.en : enq.type}</td>
                        <td>
                          <span className={badgeClass}>{status}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right column: Arabic content + Recent activity */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Arabic content */}
          <div className="card">
            <div className="card-h">
              <h2>{locale === "ar" ? "المحتوى العربي" : "Arabic content"}</h2>
              <span className="sp" />
              <span className="small muted">{locale === "ar" ? "النصوص العربية المفقودة" : "Missing AR texts"}</span>
            </div>
            <div className="card-b health" style={{ paddingTop: "6px", paddingBottom: "6px" }}>
              {arabicModules.map((m) => {
                const isComplete = (m.missing ?? 0) === 0;
                return (
                  <Link key={m.key} href={m.href} className="text-decoration-none">
                    <span>{locale === "ar" ? m.titleAr : m.titleEn}</span>
                    <span className="sp" />
                    {isComplete ? (
                      <span className="badge ok">
                        <ProtoIcon name="check" size={12} /> Complete
                      </span>
                    ) : (
                      <span className="badge warn">
                        {m.missing} missing
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Recent activity */}
          <div className="card">
            <div className="card-h">
              <h2>{locale === "ar" ? "النشاط الأخير" : "Recent activity"}</h2>
              <span className="sp" />
              <Link href="/dashboard/activity-log" className="small fw-semibold text-decoration-none">
                {locale === "ar" ? "عرض الكل ←" : "View all →"}
              </Link>
            </div>
            <div className="card-b" style={{ paddingTop: "6px", paddingBottom: "6px" }}>
              {recentActivity.length === 0 ? (
                <div className="empty" style={{ padding: "24px 0" }}>
                  {locale === "ar" ? "لا يوجد نشاط بعد" : "No activity yet"}
                </div>
              ) : (
                recentActivity.slice(0, 5).map((act, i) => {
                  const name = act.adminName || act.who || "Admin";
                  const initials = name
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <div key={act.id || i} className="act-i">
                      <span className="av" style={{ width: "28px", height: "28px", fontSize: "11px", flex: "none" }}>
                        {initials}
                      </span>
                      <div>
                        <div>{act.description || act.what}</div>
                        <div className="t">
                          {name} · {formatDate(act.occurredAt || act.t)}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
