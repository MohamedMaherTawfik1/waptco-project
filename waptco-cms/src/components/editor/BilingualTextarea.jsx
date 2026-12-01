"use client";

import React from "react";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useI18n } from "@/hooks/useI18n";

export default function BilingualTextarea({
  label,
  req = false,
  hint,
  value = { en: "", ar: "" },
  onChange,
  maxLength,
  enforceMaxLength = true,
  fieldPath,
  fieldErrors,
  placeholderEn = "",
  placeholderAr = "",
  rows = 3,
  error,
  disabled = false,
  trackRequiredArabic = false,
}) {
  const { locale } = useI18n();
  const enVal = value?.en ?? "";
  const arVal = value?.ar ?? "";

  const isMissingAr = Boolean(
    ((trackRequiredArabic && req) || enVal?.trim()) && !arVal?.trim()
  );
  const enError = fieldPath ? fieldErrors?.[`${fieldPath}.en`] : null;
  const arError = fieldPath ? fieldErrors?.[`${fieldPath}.ar`] : null;
  const pathId = fieldPath?.replace(/[^a-zA-Z0-9_-]/g, "-");

  const handleEnChange = (e) => {
    onChange?.({ en: e.target.value, ar: arVal });
  };

  const handleArChange = (e) => {
    onChange?.({ en: enVal, ar: e.target.value });
  };

  return (
    <div className={`fld ${error ? "has-err" : ""}`} data-validation-path={fieldPath || undefined}>
      {label && (
        <label className="lbl">
          <span>{label}</span>
          {req && <span className="req">*</span>}
        </label>
      )}

      <div className="loc">
        {/* English Textarea */}
          <div className={enError ? "has-err" : ""}>
          <div className="lang">
            <span>ENGLISH</span>
            {maxLength && (
              <span className={`cc ${enVal.length > maxLength ? "over" : ""}`}>
                {enVal.length} / {maxLength}
              </span>
            )}
          </div>
          <textarea
            dir="ltr"
            rows={rows}
            className="inp"
            value={enVal}
            onChange={handleEnChange}
            placeholder={placeholderEn || "Enter in English..."}
            maxLength={enforceMaxLength ? maxLength : undefined}
            disabled={disabled}
            aria-invalid={enError ? "true" : undefined}
            aria-describedby={enError && pathId ? `${pathId}-en-error` : undefined}
            data-validation-path={fieldPath ? `${fieldPath}.en` : undefined}
          />
          {enError && (
            <div id={`${pathId}-en-error`} className="err-msg" role="alert">
              <ProtoIcon name="alert" size={14} />
              <span>{enError}</span>
            </div>
          )}
        </div>

        {/* Arabic Textarea */}
          <div className={arError ? "has-err" : ""}>
          <div className="lang">
            <span>العربية (ARABIC)</span>
            <div className="d-flex align-items-center gap-2">
              {isMissingAr && (
                <span className="miss">
                  {locale === "ar" ? "غير مترجم" : "Missing"}
                </span>
              )}
              {maxLength && (
                <span className={`cc ${arVal.length > maxLength ? "over" : ""}`}>
                  {arVal.length} / {maxLength}
                </span>
              )}
            </div>
          </div>
          <textarea
            dir="rtl"
            rows={rows}
            className="inp"
            value={arVal}
            onChange={handleArChange}
            placeholder={placeholderAr || "أدخل النص بالعربية..."}
            maxLength={enforceMaxLength ? maxLength : undefined}
            disabled={disabled}
            aria-invalid={arError ? "true" : undefined}
            aria-describedby={arError && pathId ? `${pathId}-ar-error` : undefined}
            data-validation-path={fieldPath ? `${fieldPath}.ar` : undefined}
          />
          {arError && (
            <div id={`${pathId}-ar-error`} className="err-msg" role="alert">
              <ProtoIcon name="alert" size={14} />
              <span>{arError}</span>
            </div>
          )}
        </div>
      </div>

      {hint && <div className="hint">{hint}</div>}
      {error && (
        <div className="err-msg">
          <ProtoIcon name="alert" size={14} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
