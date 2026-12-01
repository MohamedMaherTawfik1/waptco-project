"use client";

import Link from "next/link";
import { useI18n } from "@/hooks/useI18n";

export default function StatsCards({ cards, loading }) {
  const { t } = useI18n();

  if (loading) {
    return (
      <div className="statics-sec pt-0">
        <div className="statics">
          <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-5 g-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div className="col" key={i}>
                <div className="item placeholder-glow p-3">
                  <div className="placeholder col-6 mb-2"></div>
                  <div className="placeholder col-4 py-3 mb-2"></div>
                  <div className="placeholder col-8"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const statItems = [
    {
      title: t("overview.newEnquiries") || "New Enquiries",
      value: cards?.newEnquiries ?? 0,
      detail: t("overview.requiresAction") || "Pending review",
      link: "/dashboard/enquiries?status=New",
      badgeColor: "bg-warning text-dark",
      icon: "fal fa-envelope",
    },
    {
      title: t("overview.enquiriesLast30Days") || "Enquiries (30 Days)",
      value: cards?.enquiriesLast30Days ?? 0,
      detail: cards?.enquiriesSince
        ? `${t("overview.since") || "Since"} ${cards.enquiriesSince}`
        : t("overview.last30Days") || "Last 30 calendar days",
      link: "/dashboard/enquiries",
      badgeColor: "bg-primary text-white",
      icon: "fal fa-calendar-alt",
    },
    {
      title: t("overview.publishedResources") || "Published Resources",
      value: cards?.publishedResources ?? 0,
      detail:
        cards?.resourcesWithoutEnglishFile > 0
          ? `${cards.resourcesWithoutEnglishFile} ${t("overview.withoutEnFile") || "missing English PDF"}`
          : t("overview.allWithPdf") || "Technical documents",
      link: "/dashboard/resources",
      badgeColor: "bg-info text-dark",
      icon: "fal fa-file-pdf",
    },
    {
      title: t("overview.publishedPartners") || "Published Partners",
      value: cards?.publishedPartners ?? 0,
      detail: t("overview.partnersDetail") || "Active partnerships",
      link: "/dashboard/partners",
      badgeColor: "bg-success text-white",
      icon: "fal fa-handshake",
    },
    {
      title: t("overview.techCategories") || "Tech Categories",
      value: cards?.technologyCategories ?? 0,
      detail: t("overview.categoriesDetail") || "Partner sectors",
      link: "/dashboard/partners",
      badgeColor: "bg-secondary text-white",
      icon: "fal fa-folder-tree",
    },
  ];

  return (
    <div className="statics-sec pt-0">
      <div className="statics">
        <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-5 g-3">
          {statItems.map((item, idx) => (
            <div className="col" key={idx}>
              <Link href={item.link} className="text-decoration-none">
                <div className="item h-100 transition-hover">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <div className="stat-label text-muted fsz-13">{item.title}</div>
                    <i className={`${item.icon} text-muted opacity-50`}></i>
                  </div>
                  <h4 className="stat-value my-1 fw-bold text-dark">{item.value}</h4>
                  <div className="stat-detail text-muted fsz-12 mt-1">{item.detail}</div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
