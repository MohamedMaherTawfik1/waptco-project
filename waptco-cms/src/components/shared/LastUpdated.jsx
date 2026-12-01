"use client";

import { useI18n } from "@/hooks/useI18n";
import { formatDateTime } from "@/utils/formatters";

export default function LastUpdated({ value, compact = false, className = "" }) {
  const { t, locale } = useI18n();
  const label = t("common.lastUpdated", "Last Updated");
  const display = formatDateTime(value, locale);
  const dateTime = value && !Number.isNaN(new Date(value).getTime())
    ? new Date(value).toISOString()
    : undefined;

  if (compact) {
    return (
      <time
        className={`fsz-12 text-muted ${className}`.trim()}
        dateTime={dateTime}
        dir="ltr"
        title={`${label}: ${display} (${locale === "ar" ? "توقيت السعودية" : "KSA time"})`}
      >
        {display}
      </time>
    );
  }

  return (
    <div className={`d-flex align-items-center gap-2 text-muted fsz-12 ${className}`.trim()}>
      <span>{label}:</span>
      <time dateTime={dateTime} dir="ltr">
        {display}
      </time>
      <span>({locale === "ar" ? "توقيت السعودية" : "KSA time"})</span>
    </div>
  );
}
