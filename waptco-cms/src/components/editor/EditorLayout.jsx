"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useI18n } from "@/hooks/useI18n";
import { confirmAction } from "@/utils/confirm";
import LastUpdated from "@/components/shared/LastUpdated";

export default function EditorLayout({
  title,
  subtitle,
  lastUpdatedAt,
  backUrl,
  backLabel,
  sections = [],
  missingArCount = 0,
  isDirty = false,
  isSaving = false,
  onSave,
  onDiscard,
  extraHeaderActions,
  children,
}) {
  const { locale } = useI18n();
  const [activeSection, setActiveSection] = useState(sections[0]?.id || "");

  // Prevent accidental navigation when form is dirty
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // Scroll spy for active section
  useEffect(() => {
    if (!sections.length) return;
    const handleScroll = () => {
      const scrollPos = window.scrollY + 120;
      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i].id);
        if (el && el.offsetTop <= scrollPos) {
          setActiveSection(sections[i].id);
          break;
        }
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [sections]);

  const scrollToSection = (e, id) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveSection(id);
    }
  };

  const handleDiscardClick = () => {
    confirmAction({
      title: locale === "ar" ? "تجاهل التغييرات؟" : "Discard unsaved changes?",
      message:
        locale === "ar"
          ? "هل أنت متأكد من رغبتك في تجاهل جميع التعديلات غير المحفوظة؟"
          : "Are you sure you want to revert all changes made since the last save?",
      confirmLabel: locale === "ar" ? "تجاهل التعديلات" : "Discard changes",
      onConfirm: () => {
        if (onDiscard) onDiscard();
      },
    });
  };

  return (
    <div className="editor-page">
      {/* Page Header */}
      <div className="ph">
        <div>
          {backUrl && (
            <div className="mb-2">
              <Link
                href={backUrl}
                className="btn sm ghost px-0 text-muted d-inline-flex align-items-center gap-1"
              >
                <ProtoIcon
                  name={locale === "ar" ? "chevronRight" : "chevronLeft"}
                  size={15}
                />
                <span>{backLabel || (locale === "ar" ? "العودة للقائمة" : "Back")}</span>
              </Link>
            </div>
          )}
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
          {lastUpdatedAt && <LastUpdated value={lastUpdatedAt} />}
        </div>

        <div className="sp" />

        <div className="d-flex align-items-center gap-2 flex-wrap">
          {/* Missing Arabic counter badge */}
          {missingArCount > 0 ? (
            <span
              className="badge warn"
              title={`${missingArCount} fields are missing Arabic translation`}
            >
              <ProtoIcon name="alert" size={14} />
              <span>
                {missingArCount}{" "}
                {locale === "ar" ? "حقول تحتاج ترجمة عربية" : "missing Arabic"}
              </span>
            </span>
          ) : (
            <span className="badge ok">
              <ProtoIcon name="check" size={14} />
              <span>{locale === "ar" ? "العربية مكتملة" : "Arabic complete"}</span>
            </span>
          )}

          {extraHeaderActions}
        </div>
      </div>

      {/* Editor Body Grid */}
      <div className="edit">
        {/* Sticky Section Navigation */}
        <aside className="secnav" aria-label="Section navigation">
          {sections.map((sec, idx) => {
            const isActive = activeSection === sec.id;
            const hasMissing = sec.missingAr > 0;
            const hasError = sec.hasError;
            return (
              <button
                key={sec.id || idx}
                type="button"
                className={`secnav-link ${isActive ? "active" : ""}`}
                onClick={(e) => scrollToSection(e, sec.id)}
              >
                <span className="n">{idx + 1}</span>
                <span className="text-truncate">{sec.title}</span>
                {hasError ? (
                  <span className="dot e" title="Validation error" />
                ) : hasMissing ? (
                  <span className="dot" title="Missing Arabic translation" />
                ) : null}
              </button>
            );
          })}
        </aside>

        {/* Section Cards Container */}
        <div className="secs">
          {children}

          {/* Sticky Bottom Save Bar */}
          <div className="savebar">
            {isDirty ? (
              <div className="st dirty">
                <ProtoIcon name="alert" size={16} />
                <span>{locale === "ar" ? "توجد تعديلات غير محفوظة" : "Unsaved changes"}</span>
              </div>
            ) : (
              <div className="st">
                <ProtoIcon name="check" size={16} />
                <span>{locale === "ar" ? "جميع التعديلات محفوظة" : "All changes saved"}</span>
              </div>
            )}

            <div className="sp" />

            <button
              type="button"
              className="btn sm ghost"
              onClick={handleDiscardClick}
              disabled={!isDirty || isSaving}
            >
              {locale === "ar" ? "تراجع" : "Discard"}
            </button>

            <button
              type="button"
              className="btn sm pri"
              onClick={onSave}
              disabled={isSaving}
            >
              <ProtoIcon name="check" size={15} />
              <span>
                {isSaving
                  ? locale === "ar"
                    ? "جارٍ الحفظ..."
                    : "Saving..."
                  : locale === "ar"
                  ? "حفظ التغييرات"
                  : "Save changes"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
