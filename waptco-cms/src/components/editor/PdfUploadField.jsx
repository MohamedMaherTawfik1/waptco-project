"use client";

import React, { useRef, useState } from "react";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useI18n } from "@/hooks/useI18n";
import { resolveUploadUrl } from "@/utils/publicPath";

export default function PdfUploadField({
  label,
  lang = "EN",
  req = false,
  value,
  onChange,
  onFileSelect,
  error,
}) {
  const { locale } = useI18n();
  const fileInputRef = useRef(null);
  const [localFile, setLocalFile] = useState(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setLocalFile(file);
      if (onFileSelect) {
        onFileSelect(file);
      } else if (onChange) {
        onChange(file);
      }
    }
  };

  const handleRemove = () => {
    setLocalFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (onChange) onChange(null);
  };

  const fileName = localFile?.name || (typeof value === "string" ? value.split("/").pop() : null);
  const fileUrl = localFile ? null : (typeof value === "string" ? resolveUploadUrl(value) : null);

  return (
    <div className={`fld ${error ? "has-err" : ""}`}>
      {label && (
        <label className="lbl">
          <span>{label}</span>
          {req && <span className="req">*</span>}
          <span className="badge ms-2">{lang}</span>
        </label>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        className="d-none"
        onChange={handleFileChange}
      />

      <div className={`file ${!fileName ? "none" : ""}`}>
        <div className="ico">PDF</div>
        <div className="flex-grow-1 overflow-hidden">
          <div className="fw-semibold text-truncate" style={{ fontSize: "13px" }}>
            {fileName || (locale === "ar" ? "لم يتم رفع ملف PDF بعد" : "No PDF file attached")}
          </div>
          <div className="text-muted small">
            {fileName
              ? localFile
                ? `${(localFile.size / 1024 / 1024).toFixed(2)} MB • Ready to save`
                : "Uploaded document"
              : "PDF format, max 25MB"}
          </div>
        </div>

        <div className="d-flex align-items-center gap-1">
          {fileUrl && (
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn sm ghost"
              title="Download/View PDF"
            >
              <ProtoIcon name="ext" size={14} />
            </a>
          )}

          <button
            type="button"
            className="btn sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <ProtoIcon name="upload" size={14} />
            <span>
              {fileName
                ? locale === "ar"
                  ? "استبدال"
                  : "Replace"
                : locale === "ar"
                ? "اختيار ملف"
                : "Choose file"}
            </span>
          </button>

          {fileName && (
            <button
              type="button"
              className="btn sm dan ghost"
              onClick={handleRemove}
              title="Remove file"
            >
              <ProtoIcon name="trash" size={14} />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="err-msg">
          <ProtoIcon name="alert" size={14} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
