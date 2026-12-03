"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useI18n } from "@/hooks/useI18n";
import { resolveUploadUrl } from "@/utils/publicPath";

export default function ImageUploadField({
  label,
  req = false,
  hint = "Recommended size: 1920 × 1080 px, JPG/PNG/WebP/SVG, max 5 MB",
  value,
  fallbackSrc = null,
  fallbackBadge = "",
  onChange,
  onFileSelect,
  onRemove,
  deferClearOnRemove = false,
  isRemoving = false,
  isLogo = false,
  error,
  fieldPath,
  accept = "image/png,image/jpeg,image/webp,image/svg+xml",
  maxFileSizeBytes = 5 * 1024 * 1024,
  allowGenericMimeExtensions = [],
  validateFileType,
}) {
  const { locale } = useI18n();
  const fileInputRef = useRef(null);
  const [localPreview, setLocalPreview] = useState(null);
  const [fileName, setFileName] = useState("");
  const [selectionError, setSelectionError] = useState("");

  useEffect(() => {
    setLocalPreview(null);
    setFileName("");
    setSelectionError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [value]);

  const clearLocalSelection = () => {
    setLocalPreview(null);
    setFileName("");
    setSelectionError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = accept.split(",").map((type) => type.trim());
    const genericMime = !file.type || file.type === "application/octet-stream";
    const extension = file.name.toLowerCase().match(/\.[^.]+$/)?.[0];
    const accepted = validateFileType
      ? validateFileType(file)
      : allowedTypes.includes(file.type) || (genericMime && allowGenericMimeExtensions.includes(extension));
    if (!accepted) {
      setSelectionError(locale === "ar" ? "يرجى اختيار صورة بصيغة مدعومة." : "Please choose a supported image format.");
      e.target.value = "";
      return;
    }
    if (file.size > maxFileSizeBytes) {
      setSelectionError(locale === "ar" ? "يجب ألا يتجاوز حجم الصورة 5 ميجابايت." : "Image must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setSelectionError("");
    setFileName(file.name);
    const objectUrl = URL.createObjectURL(file);
    setLocalPreview(objectUrl);
    if (onFileSelect) {
      onFileSelect(file);
    } else if (onChange) {
      onChange(file);
    }
  };

  const handleRemove = () => {
    if (onRemove) {
      if (deferClearOnRemove) {
        onRemove(clearLocalSelection);
        return;
      }
      clearLocalSelection();
      onRemove();
      return;
    }
    clearLocalSelection();
    if (onChange) onChange(null);
  };

  const hasCustomImage = Boolean(localPreview || value);
  const resolvedFallback = !hasCustomImage && fallbackSrc ? resolveUploadUrl(fallbackSrc) : null;
  const currentSrc = localPreview || (value ? resolveUploadUrl(value) : null) || resolvedFallback;
  const isShowingFallback = !hasCustomImage && Boolean(resolvedFallback);
  const errorId = fieldPath?.replace(/[^a-zA-Z0-9_-]/g, "-");

  return (
    <div className={`fld ${error ? "has-err" : ""}`} data-validation-path={fieldPath || undefined}>
      {label && (
        <label className="lbl">
          <span>{label}</span>
          {req && <span className="req">*</span>}
        </label>
      )}

      <div className="img">
        {/* Preview Thumbnail */}
        <div
          className={`thumb ${!currentSrc ? "empty" : ""} ${isLogo ? "logo" : ""}`}
        >
          {currentSrc ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentSrc}
                alt="Preview"
                style={{ width: "100%", height: "100%", objectFit: isLogo ? "contain" : "cover" }}
              />
              {fileName && <span className="fn">{fileName}</span>}
              {isShowingFallback && fallbackBadge && <span className="fn">{fallbackBadge}</span>}
            </>
          ) : (
            <div className="ph-content">
              <ProtoIcon name="image" size={isLogo ? 18 : 22} />
              <span className="ph-text">
                {isLogo ? (locale === "ar" ? "بدون شعار" : "No logo") : (locale === "ar" ? "بدون صورة" : "No image")}
              </span>
            </div>
          )}
        </div>

        {/* Upload Controls */}
        <div className="d-flex flex-column gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            className="d-none"
            onChange={handleFileChange}
          />
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn sm"
              onClick={() => fileInputRef.current?.click()}
              data-validation-path={error ? fieldPath : undefined}
              aria-describedby={error && errorId ? `${errorId}-error` : undefined}
              style={error ? { outline: "2px solid var(--err)", outlineOffset: "2px" } : undefined}
            >
              <ProtoIcon name="upload" size={14} />
              <span>
                {hasCustomImage
                  ? locale === "ar"
                    ? "تغيير الصورة"
                    : "Change image"
                  : locale === "ar"
                  ? "رفع صورة"
                  : "Upload image"}
              </span>
            </button>

            {hasCustomImage && (
              <button
                type="button"
                className="btn sm dan ghost"
                onClick={handleRemove}
                disabled={isRemoving}
                title="Remove image"
              >
                <ProtoIcon name="trash" size={14} />
                <span>{locale === "ar" ? "حذف" : "Remove"}</span>
              </button>
            )}
          </div>

          {hint && <span className="hint mt-0">{hint}</span>}
        </div>
      </div>

      {error && (
        <div id={errorId ? `${errorId}-error` : undefined} className="err-msg" role="alert">
          <ProtoIcon name="alert" size={14} />
          <span>{error}</span>
        </div>
      )}
      {selectionError && <div className="err-msg" role="alert">{selectionError}</div>}
    </div>
  );
}
