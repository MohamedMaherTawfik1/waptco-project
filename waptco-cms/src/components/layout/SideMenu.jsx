"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { publicPath } from "@/utils/publicPath";
import { useI18n } from "@/hooks/useI18n";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useEnquiryNewCount } from "@/hooks/useEnquiries";

export default function SideMenu() {
  const pathname = usePathname();
  const { t, locale } = useI18n();
  const [isOpen, setIsOpen] = useState(false);

  // Fetch new enquiries count for badge
  const { data: newCount = 0 } = useEnquiryNewCount();

  useEffect(() => {
    const handleToggle = () => setIsOpen((prev) => !prev);
    const handleClose = () => setIsOpen(false);

    window.addEventListener("waptco-toggle-sidebar", handleToggle);
    window.addEventListener("waptco-close-sidebar", handleClose);
    return () => {
      window.removeEventListener("waptco-toggle-sidebar", handleToggle);
      window.removeEventListener("waptco-close-sidebar", handleClose);
    };
  }, []);

  // Close sidebar on path change on mobile
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  const isActive = (path) => {
    if (!pathname) return false;
    if (pathname === path || pathname === `${path}/`) return true;
    if (path !== "/dashboard" && pathname.startsWith(`${path}/`)) return true;
    return false;
  };

  const navGroups = [
    {
      group: locale === "ar" ? "نظرة عامة" : "OVERVIEW",
      items: [
        { path: "/dashboard", label: locale === "ar" ? "لوحة التحكم" : "Dashboard", icon: "grid" },
      ],
    },
    {
      group: locale === "ar" ? "المحتوى" : "CONTENT",
      items: [
        { path: "/dashboard/pages", label: locale === "ar" ? "الصفحات والرئيسية" : "Pages & Home", icon: "file" },
        { path: "/dashboard/solutions", label: locale === "ar" ? "الحلول" : "Solutions", icon: "layers" },
        { path: "/dashboard/chemical-catalogue", label: locale === "ar" ? "كتالوج الكيماويات" : "Chemical Catalogue", icon: "table" },
        { path: "/dashboard/industries", label: locale === "ar" ? "القطاعات والتطبيقات" : "Industries & Applications", icon: "factory" },
        { path: "/dashboard/partners", label: locale === "ar" ? "الشركاء والتقنيات" : "Partners & Technologies", icon: "link" },
        { path: "/dashboard/resources", label: locale === "ar" ? "الموارد والملفات" : "Resources", icon: "folder" },
      ],
    },
    {
      group: locale === "ar" ? "الوارد" : "INBOX",
      items: [
        {
          path: "/dashboard/enquiries",
          label: locale === "ar" ? "الاستفسارات" : "Enquiries",
          icon: "inbox",
          badge: newCount > 0 ? newCount : null,
        },
      ],
    },
    {
      group: locale === "ar" ? "النظام" : "SYSTEM",
      items: [
        { path: "/dashboard/seo", label: locale === "ar" ? "تهيئة محركات البحث" : "SEO", icon: "globe" },
        { path: "/dashboard/settings", label: locale === "ar" ? "الإعدادات العامة" : "Settings", icon: "cog" },
        { path: "/dashboard/users", label: locale === "ar" ? "المشرفون" : "Admins", icon: "users" },
        { path: "/dashboard/activity-log", label: locale === "ar" ? "سجل العمليات" : "Activity log", icon: "list" },
        { path: "/dashboard/trash", label: locale === "ar" ? "سلة المحذوفات" : "Trash", icon: "trash" },
      ],
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 25, 63, 0.45)",
            zIndex: 45,
          }}
          onClick={() => setIsOpen(false)}
        />
      )}
      <aside className={`side ${isOpen ? "open" : ""}`}>
        <div className="brand">
          <Link href="/dashboard" className="d-flex align-items-center gap-2 text-decoration-none">
            <Image
              src={publicPath("/images/logo.png")}
              alt="WAPTCO"
              width={38}
              height={38}
              className="brand-logo-img"
              priority
            />
            <div className="brand-info">
              <span className="brand-title">WAPTCO</span>
              <small>{locale === "ar" ? "لوحة الإدارة" : "Control Panel"}</small>
            </div>
          </Link>
        </div>

        <nav className="nav">
          {navGroups.map((g, gi) => (
            <div key={gi} className="nav-group">
              <div className="grp">{g.group}</div>
              {g.items.map((item, ii) => {
                const on = isActive(item.path);
                return (
                  <Link
                    key={ii}
                    href={item.path}
                    className={on ? "on" : ""}
                    onClick={() => setIsOpen(false)}
                  >
                    <ProtoIcon name={item.icon} size={18} />
                    <span>{item.label}</span>
                    {item.badge && <span className="cnt">{item.badge}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="side-foot">
          <span>WAPTCO &bull; v1.0.0</span>
        </div>
      </aside>
    </>
  );
}
