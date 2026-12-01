"use client";

import React from "react";
import ProtoIcon from "@/components/common/ProtoIcon";
import { useI18n } from "@/hooks/useI18n";

export default function RepeatingGroup({
  label,
  hint,
  items = [],
  onChange,
  onAdd,
  addButtonLabel,
  renderItem,
  fieldPath,
  fieldErrors = {},
  minItems = 0,
  maxItems,
}) {
  const { locale } = useI18n();
  const canAdd = Boolean(onAdd) && (maxItems === undefined || items.length < maxItems);
  const canRemove = items.length > minItems;

  const handleRemove = (index) => {
    if (!canRemove) return;
    onChange?.(items.filter((_, idx) => idx !== index), fieldPath);
  };

  const handleAdd = () => {
    if (!canAdd) return;
    onAdd?.();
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
        {items.map((item, idx) => (
          <div key={idx} className="item">
            <div className="item-h">
              <span>#{idx + 1}</span>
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
              {renderItem(item, idx, (updatedItem, changedPath) => {
                const nextItems = items.map((it, i) => (i === idx ? updatedItem : it));
                onChange?.(nextItems, changedPath || fieldPath);
              })}
            </div>
          </div>
        ))}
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
