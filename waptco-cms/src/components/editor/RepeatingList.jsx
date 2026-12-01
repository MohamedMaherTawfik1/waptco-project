"use client";

import React from "react";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useI18n } from "@/hooks/useI18n";

export default function RepeatingList({
  label,
  hint,
  items = [],
  onChange,
  addButtonLabel,
  placeholderEn = "Item title in English...",
  placeholderAr = "عنوان البند بالعربية...",
  fieldPath,
  fieldErrors = {},
  maxLength,
  enforceMaxLength = true,
  requiredItem = false,
  minItems = 0,
  maxItems,
}) {
  const { locale } = useI18n();
  const canAdd = maxItems === undefined || items.length < maxItems;
  const canRemove = items.length > minItems;

  const handleItemChange = (index, field, value) => {
    const updated = items.map((it, idx) => {
      if (idx !== index) return it;
      return {
        ...it,
        [field]: value,
      };
    });
    onChange?.(updated, fieldPath ? `${fieldPath}.${index}.${field}` : undefined);
  };

  const handleAdd = () => {
    if (!canAdd) return;
    onChange?.([...items, { en: "", ar: "" }], fieldPath);
  };

  const handleRemove = (index) => {
    if (!canRemove) return;
    onChange?.(items.filter((_, idx) => idx !== index), fieldPath);
  };

  const handleMoveUp = (index) => {
    if (index === 0) return;
    const updated = [...items];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    onChange?.(updated, fieldPath);
  };

  const handleMoveDown = (index) => {
    if (index === items.length - 1) return;
    const updated = [...items];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    onChange?.(updated, fieldPath);
  };

  const collectionError = fieldPath ? fieldErrors[fieldPath] : null;

  return (
    <div className="fld" data-validation-path={fieldPath || undefined}>
      {label && (
        <div className="lbl justify-content-between">
          <span>{label}</span>
          <span className="badge">
            {items.length}{maxItems !== undefined ? ` / ${maxItems}` : ""} items
          </span>
        </div>
      )}

      <div className="items">
        {items.map((item, idx) => {
          const isMissingAr = Boolean(
            (requiredItem || item.en?.trim()) && !item.ar?.trim()
          );
          const enPath = fieldPath ? `${fieldPath}.${idx}.en` : undefined;
          const arPath = fieldPath ? `${fieldPath}.${idx}.ar` : undefined;
          const enError = enPath ? fieldErrors[enPath] : null;
          const arError = arPath ? fieldErrors[arPath] : null;
          const pathId = fieldPath?.replace(/[^a-zA-Z0-9_-]/g, "-");
          return (
            <div key={idx} className="item">
              <div className="item-h">
                <span>#{idx + 1}</span>
                {isMissingAr && (
                  <span className="miss ms-2">
                    {locale === "ar" ? "غير مترجم" : "Missing AR"}
                  </span>
                )}
                <div className="sp" />
                <button
                  type="button"
                  className="ib"
                  onClick={() => handleMoveUp(idx)}
                  disabled={idx === 0}
                  title="Move up"
                >
                  <ProtoIcon name="up" size={14} />
                </button>
                <button
                  type="button"
                  className="ib"
                  onClick={() => handleMoveDown(idx)}
                  disabled={idx === items.length - 1}
                  title="Move down"
                >
                  <ProtoIcon name="down" size={14} />
                </button>
                {canRemove && (
                  <button
                    type="button"
                    className="ib text-danger"
                    onClick={() => handleRemove(idx)}
                    title="Delete item"
                  >
                    <ProtoIcon name="trash" size={14} />
                  </button>
                )}
              </div>

              <div className="item-b">
                <div className="loc">
                  <div className={enError ? "has-err" : ""}>
                    <span className="lang">
                      ENGLISH
                      {maxLength && (
                        <span className={`cc ${item.en?.length > maxLength ? "over" : ""}`}>
                          {item.en?.length || 0} / {maxLength}
                        </span>
                      )}
                    </span>
                    <input
                      type="text"
                      dir="ltr"
                      className="inp"
                      placeholder={placeholderEn}
                      value={item.en || ""}
                      onChange={(e) => handleItemChange(idx, "en", e.target.value)}
                      maxLength={enforceMaxLength ? maxLength : undefined}
                      aria-invalid={enError ? "true" : undefined}
                      aria-describedby={enError && pathId ? `${pathId}-${idx}-en-error` : undefined}
                      data-validation-path={enPath}
                    />
                    {enError && (
                      <div id={`${pathId}-${idx}-en-error`} className="err-msg" role="alert">
                        <ProtoIcon name="alert" size={14} />
                        <span>{enError}</span>
                      </div>
                    )}
                  </div>
                  <div className={arError ? "has-err" : ""}>
                    <span className="lang">
                      العربية
                      {maxLength && (
                        <span className={`cc ${item.ar?.length > maxLength ? "over" : ""}`}>
                          {item.ar?.length || 0} / {maxLength}
                        </span>
                      )}
                    </span>
                    <input
                      type="text"
                      dir="rtl"
                      className="inp"
                      placeholder={placeholderAr}
                      value={item.ar || ""}
                      onChange={(e) => handleItemChange(idx, "ar", e.target.value)}
                      maxLength={enforceMaxLength ? maxLength : undefined}
                      aria-invalid={arError ? "true" : undefined}
                      aria-describedby={arError && pathId ? `${pathId}-${idx}-ar-error` : undefined}
                      data-validation-path={arPath}
                    />
                    {arError && (
                      <div id={`${pathId}-${idx}-ar-error`} className="err-msg" role="alert">
                        <ProtoIcon name="alert" size={14} />
                        <span>{arError}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {collectionError && (
        <div className="err-msg" role="alert">
          <ProtoIcon name="alert" size={14} />
          <span>{collectionError}</span>
        </div>
      )}

      {canAdd && (
        <button type="button" className="add" onClick={handleAdd} data-validation-path={collectionError ? fieldPath : undefined}>
          <ProtoIcon name="plus" size={14} />
          <span>{addButtonLabel || (locale === "ar" ? "+ إضافة عنصر جديد" : "+ Add item")}</span>
        </button>
      )}

      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}
