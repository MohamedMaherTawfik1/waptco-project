"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { confirmAction } from "@/utils/confirm";
import { useAuth } from "@/providers/AuthProvider";
import { getLocale, setLocale } from "@/lib/locale";
import { useI18n } from "@/hooks/useI18n";
import ProtoIcon from "@/components/common/ProtoIcon";

const ROUTE_LABELS = {
  dashboard: { en: "Dashboard", ar: "لوحة التحكم" },
  pages: { en: "Pages & Home", ar: "الصفحات والرئيسية" },
  solutions: { en: "Solutions", ar: "الحلول" },
  "chemical-catalogue": { en: "Chemical Catalogue", ar: "كتالوج الكيماويات" },
  industries: { en: "Industries & Applications", ar: "القطاعات والتطبيقات" },
  partners: { en: "Partners & Technologies", ar: "الشركاء والتقنيات" },
  resources: { en: "Resources", ar: "الموارد والملفات" },
  enquiries: { en: "Enquiries", ar: "الاستفسارات" },
  seo: { en: "SEO", ar: "تهيئة محركات البحث" },
  settings: { en: "Settings", ar: "الإعدادات العامة" },
  users: { en: "Admins", ar: "المشرفون" },
  "activity-log": { en: "Activity log", ar: "سجل العمليات" },
  trash: { en: "Trash", ar: "سلة المحذوفات" },
  new: { en: "New", ar: "إضافة جديد" },
};

export default function Navbar() {
  const pathname = usePathname() || "";
  const router = useRouter();
  const { user: authUser, logout } = useAuth();
  const { t, locale } = useI18n();
  const [localeState, setLocaleState] = useState(locale || "en");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    setLocaleState(getLocale());
    const onChange = (e) => setLocaleState(e.detail || getLocale());
    window.addEventListener("cms-locale-change", onChange);
    return () => window.removeEventListener("cms-locale-change", onChange);
  }, []);

  // Close user menu on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleLocaleChange = (next) => {
    setLocale(next);
    setLocaleState(next);
  };

  const handleToggleSidebar = () => {
    window.dispatchEvent(new CustomEvent("waptco-toggle-sidebar"));
  };

  const handleLogout = () => {
    setMenuOpen(false);
    confirmAction({
      title: locale === "ar" ? "تسجيل الخروج" : "Sign Out",
      message:
        locale === "ar"
          ? "هل أنت متأكد من رغبتك في تسجيل الخروج من لوحة التحكم؟"
          : "Are you sure you want to log out of the control panel?",
      confirmLabel: locale === "ar" ? "تسجيل الخروج" : "Log out",
      onConfirm: async () => {
        await logout();
        router.replace("/login");
      },
    });
  };

  // Generate breadcrumbs from pathname matching prototype: "WAPTCO CMS / [Module]"
  const segments = pathname.split("/").filter(Boolean);
  const crumbs = [
    { label: "WAPTCO CMS", href: "/dashboard", isLast: segments.length === 0 },
  ];
  if (segments.length > 0 && segments[0] === "dashboard") {
    if (segments.length === 1) {
      crumbs[0].isLast = false;
      crumbs.push({
        label: locale === "ar" ? "لوحة التحكم" : "Dashboard",
        href: "/dashboard",
        isLast: true,
      });
    } else {
      crumbs[0].isLast = false;
      for (let i = 1; i < segments.length; i++) {
        const seg = segments[i];
        const isLast = i === segments.length - 1;
        const href = "/" + segments.slice(0, i + 1).join("/");
        const label =
          ROUTE_LABELS[seg]?.[localeState] ||
          seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, " ");
        crumbs.push({ label, href, isLast });
      }
    }
  }

  // Get admin initials
  const adminName = authUser?.name || "WAPTCO Admin";
  const initials = adminName
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "WA";

  return (
    <header className="top">
      {/* Mobile Burger Toggle */}
      <button
        type="button"
        className="burger ib"
        onClick={handleToggleSidebar}
        aria-label="Toggle navigation"
      >
        <ProtoIcon name="menu" size={20} />
      </button>

      {/* Dynamic Breadcrumbs */}
      <nav className="crumb" aria-label="Breadcrumb">
        {crumbs.map((c, idx) => (
          <span key={idx} className="d-inline-flex align-items-center gap-1">
            {idx > 0 && <span className="sep text-muted">/</span>}
            {c.isLast ? (
              <b>{c.label}</b>
            ) : (
              <Link href={c.href}>{c.label}</Link>
            )}
          </span>
        ))}
      </nav>

      <div className="sp" />

      {/* View Public Website */}
      <a
        href="https://gamal.inspire-sa.com/waptco/en"
        target="_blank"
        rel="noopener noreferrer"
        className="btn sm ghost d-none d-sm-inline-flex"
        title="View public website"
      >
        <ProtoIcon name="ext" size={14} />
        <span>{locale === "ar" ? "الموقع الإلكتروني" : "View website"}</span>
      </a>

      {/* Language Switcher */}
      <div className="d-flex align-items-center gap-1">
        <button
          type="button"
          className="btn sm ghost px-2"
          onClick={() => handleLocaleChange(localeState === "en" ? "ar" : "en")}
          title={localeState === "en" ? "تبديل إلى العربية" : "Switch to English"}
        >
          <ProtoIcon name="lang" size={16} />
          <span className="fw-semibold ms-1 text-uppercase">
            {localeState === "en" ? "العربية" : "English"}
          </span>
        </button>
      </div>

      {/* Admin Avatar & Dropdown */}
      <div className="me" ref={menuRef}>
        <button
          type="button"
          className="av border-0"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="true"
          title={adminName}
        >
          {initials}
        </button>

        {menuOpen && (
          <div className="menu">
            <div className="menu-header">
              <div className="menu-name">{adminName}</div>
              <div className="menu-email">{authUser?.email || "waptco@gmail.com"}</div>
            </div>
            <Link
              href="/dashboard/users"
              onClick={() => setMenuOpen(false)}
            >
              <ProtoIcon name="users" size={15} />
              <span>{locale === "ar" ? "إدارة المشرفين" : "Admin Users"}</span>
            </Link>
            <Link
              href="/dashboard/settings"
              onClick={() => setMenuOpen(false)}
            >
              <ProtoIcon name="cog" size={15} />
              <span>{locale === "ar" ? "الإعدادات العامة" : "Settings"}</span>
            </Link>
            <button
              type="button"
              className="text-danger"
              onClick={handleLogout}
            >
              <ProtoIcon name="out" size={15} />
              <span>{locale === "ar" ? "تسجيل الخروج" : "Sign Out"}</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
